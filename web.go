package main

// The window's side of things: the pages, the news feeds, and opening headlines in the browser.

import (
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"
)

//go:embed web
var webFS embed.FS

const (
	maxFeed   = 6 << 20
	keepFeed  = 2 * time.Minute
	startWait = 2 * time.Minute  // the browser can be slow to open the first time
	stayWait  = 10 * time.Second // after the last window closed (a reload is much quicker)
)

type feedCopy struct {
	body        []byte
	kind, final string
	at          time.Time
}

type App struct {
	mux    *http.ServeMux
	client *http.Client

	mu      sync.Mutex
	feeds   map[string]feedCopy
	windows map[chan []byte]bool
	leave   time.Time // when to stop, if no window is open
	update  *update
	onTop   *bool       // keep the window above other programs; nil until the window has said
	checks  bool        // looking for updates is switched on
	swap    chan string // an update is ready to take over
	opened  chan bool   // a window has just opened
	okFile  string      // written when a window has opened, for the version before this one
}

func newApp(okFile string) *App {
	a := &App{mux: http.NewServeMux(), client: &http.Client{Timeout: 20 * time.Second}, feeds: map[string]feedCopy{},
		windows: map[chan []byte]bool{}, leave: time.Now().Add(startWait), swap: make(chan string, 1), opened: make(chan bool, 1), okFile: okFile}
	pages, _ := fs.Sub(webFS, "web")
	files := http.FileServerFS(pages)
	a.mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Cache-Control", "no-cache")
		files.ServeHTTP(w, r)
	})
	a.mux.HandleFunc("GET /api/version", func(w http.ResponseWriter, r *http.Request) { fmt.Fprint(w, appVersion) })
	a.mux.HandleFunc("GET /api/stay", a.stay)
	a.mux.HandleFunc("GET /api/feed", a.feed)
	a.mux.HandleFunc("GET /api/towns", findTown)
	a.mux.HandleFunc("POST /api/open", openLink)
	a.mux.HandleFunc("POST /api/checks", a.setChecks)
	a.mux.HandleFunc("POST /api/top", a.setTop)
	a.mux.HandleFunc("POST /api/look", func(w http.ResponseWriter, r *http.Request) { answer(w, a.lookForUpdate(releasesAPI)) })
	a.mux.HandleFunc("POST /api/update", func(w http.ResponseWriter, r *http.Request) { answer(w, a.startUpdate()) })
	return a
}

// ServeHTTP lets only Luna's own window in. Any web page can send requests to this address, so Luna
// checks the name it was called by, and what the browser itself says about where a request came from.
func (a *App) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-Luna", appVersion)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	if r.Host != addr || (strings.HasPrefix(r.URL.Path, "/api/") && r.Header.Get("Sec-Fetch-Site") != "same-origin") {
		http.Error(w, "This is only for Luna's own window.", 403)
		return
	}
	a.mux.ServeHTTP(w, r)
}

func answer(w http.ResponseWriter, err error) {
	if err != nil {
		http.Error(w, err.Error(), 502)
		return
	}
	w.WriteHeader(204)
}

// stay is a request that lasts as long as the window does. It tells Luna the window is there, and
// brings the window news about updates.
func (a *App) stay(w http.ResponseWriter, r *http.Request) {
	out := make(chan []byte, 32)
	a.mu.Lock()
	a.windows[out] = true
	state := a.message("state", "")
	a.mu.Unlock()
	defer func() {
		a.mu.Lock()
		delete(a.windows, out)
		if len(a.windows) == 0 {
			a.leave = time.Now().Add(stayWait)
		}
		a.mu.Unlock()
	}()
	select {
	case a.opened <- true:
	default:
	}
	if a.okFile != "" {
		os.WriteFile(a.okFile, []byte(appVersion), 0o600)
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-store")
	flush := http.NewResponseController(w)
	for b := state; ; {
		if _, err := fmt.Fprintf(w, "data: %s\n\n", b); err != nil || flush.Flush() != nil {
			return
		}
		select {
		case b = <-out:
		case <-r.Context().Done():
			return
		}
	}
}

// alone: no window has been open for a while.
func (a *App) alone() bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	return len(a.windows) == 0 && time.Now().After(a.leave)
}

// message is what the windows are sent; the caller holds the lock.
func (a *App) message(kind, text string) []byte {
	b, _ := json.Marshal(map[string]any{"kind": kind, "text": text, "version": appVersion, "update": a.update})
	return b
}

func (a *App) tell(kind, text string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	b := a.message(kind, text)
	for c := range a.windows {
		select {
		case c <- b:
		default:
		}
	}
}

func (a *App) changed() { a.tell("state", "") }

func webAddress(s string) bool {
	u, err := url.Parse(s)
	return err == nil && (u.Scheme == "http" || u.Scheme == "https") && u.Hostname() != "" && u.User == nil
}

// feed fetches an address for the window, which reads the feed itself.
func (a *App) feed(w http.ResponseWriter, r *http.Request) {
	u := r.URL.Query().Get("u")
	if !webAddress(u) {
		http.Error(w, "That doesn't look like a web address.", 400)
		return
	}
	a.mu.Lock()
	c, ok := a.feeds[u]
	a.mu.Unlock()
	if !ok || time.Since(c.at) > keepFeed {
		fresh, err := a.get(r, u)
		if err != nil {
			http.Error(w, err.Error(), 502)
			return
		}
		c = fresh
		a.mu.Lock()
		for k, v := range a.feeds {
			if time.Since(v.at) > keepFeed {
				delete(a.feeds, k)
			}
		}
		a.feeds[u] = c
		a.mu.Unlock()
	}
	// never shown as a page: these are a stranger's words
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Kind", c.kind)
	w.Header().Set("X-Final", c.final)
	w.Write(c.body)
}

func (a *App) get(r *http.Request, u string) (feedCopy, error) {
	req, err := http.NewRequestWithContext(r.Context(), "GET", u, nil)
	if err != nil {
		return feedCopy{}, errors.New("That doesn't look like a web address.")
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; Luna/"+appVersion+"; feed reader)")
	req.Header.Set("Accept", "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, text/html;q=0.8, */*;q=0.5")
	res, err := a.client.Do(req)
	if err != nil {
		var slow net.Error
		if errors.As(err, &slow) && slow.Timeout() {
			return feedCopy{}, errors.New("The site took too long to answer.")
		}
		return feedCopy{}, errors.New("Couldn't reach that site.")
	}
	defer res.Body.Close()
	switch c := res.StatusCode; {
	case c == 200:
	case c == 401 || c == 403 || c == 429:
		return feedCopy{}, errors.New("That site turned Luna away.")
	case c == 404 || c == 410:
		return feedCopy{}, errors.New("That page doesn't exist.")
	default:
		return feedCopy{}, fmt.Errorf("The site has a problem right now (%d).", c)
	}
	b, err := io.ReadAll(io.LimitReader(res.Body, maxFeed))
	if err != nil {
		return feedCopy{}, errors.New("The site stopped answering part way.")
	}
	return feedCopy{b, res.Header.Get("Content-Type"), res.Request.URL.String(), time.Now()}, nil
}

func openLink(w http.ResponseWriter, r *http.Request) {
	b, _ := io.ReadAll(io.LimitReader(r.Body, 8192))
	s := strings.TrimSpace(string(b))
	if !webAddress(s) {
		http.Error(w, "That isn't a web address.", 400)
		return
	}
	answer(w, openInBrowser(s))
}

func (a *App) setChecks(w http.ResponseWriter, r *http.Request) {
	b, _ := io.ReadAll(io.LimitReader(r.Body, 16))
	a.mu.Lock()
	a.checks = string(b) == "on"
	a.mu.Unlock()
	w.WriteHeader(204)
}

func (a *App) setTop(w http.ResponseWriter, r *http.Request) {
	b, _ := io.ReadAll(io.LimitReader(r.Body, 16))
	on := string(b) == "on"
	a.mu.Lock()
	a.onTop = &on
	a.mu.Unlock()
	w.WriteHeader(204)
}

func (a *App) wantsTop() *bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.onTop
}
