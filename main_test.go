package main

import (
	"crypto/ed25519"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func ask(a *App, method, path, host, site string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, path, strings.NewReader("javascript:alert(1)"))
	r.Host = host
	if site != "" {
		r.Header.Set("Sec-Fetch-Site", site)
	}
	w := httptest.NewRecorder()
	a.ServeHTTP(w, r)
	return w
}

func TestOnlyItsOwnWindow(t *testing.T) {
	a := newApp("")
	for _, c := range []struct {
		method, path, host, site string
		want                     int
	}{
		{"GET", "/", addr, "none", 200},
		{"GET", "/", "evil.example", "none", 403}, // a name pointed at this computer
		{"GET", "/api/version", addr, "same-origin", 200},
		{"GET", "/api/version", addr, "cross-site", 403},
		{"GET", "/api/version", addr, "same-site", 403},
		{"GET", "/api/version", addr, "", 403},
		{"GET", "/api/feed?u=file:///etc/passwd", addr, "same-origin", 400},
		{"POST", "/api/open", addr, "same-origin", 400},
		{"POST", "/api/open", addr, "cross-site", 403},
		{"GET", "/api/update", addr, "same-origin", 404},
	} {
		if w := ask(a, c.method, c.path, c.host, c.site); w.Code != c.want {
			t.Errorf("%+v: got %d", c, w.Code)
		}
	}
}

func TestFeed(t *testing.T) {
	asked := 0
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		asked++
		if r.URL.Path == "/no" {
			w.WriteHeader(403)
			return
		}
		w.Header().Set("Content-Type", "text/xml")
		fmt.Fprint(w, "<rss/>")
	}))
	defer s.Close()
	a := newApp("")
	for range 2 { // the second comes from memory
		if w := ask(a, "GET", "/api/feed?u="+s.URL, addr, "same-origin"); w.Code != 200 || w.Body.String() != "<rss/>" || w.Header().Get("X-Kind") != "text/xml" || w.Header().Get("Content-Type") != "application/octet-stream" {
			t.Fatal(w.Code, w.Body, w.Header())
		}
	}
	if asked != 1 {
		t.Error("asked", asked)
	}
	if w := ask(a, "GET", "/api/feed?u="+s.URL+"/no", addr, "same-origin"); w.Code != 502 || !strings.Contains(w.Body.String(), "turned Luna away") {
		t.Error(w.Code, w.Body)
	}
}

func TestStopsWhenAlone(t *testing.T) {
	a := newApp("")
	if a.alone() {
		t.Error("should wait for the first window")
	}
	a.leave = time.Now().Add(-time.Second)
	if !a.alone() {
		t.Error("should stop")
	}
	a.windows[make(chan []byte, 1)] = true
	if a.alone() {
		t.Error("a window is open")
	}
}

// TestUpdate finds a release, refuses anything not signed, and installs one that is.
func TestUpdate(t *testing.T) {
	pub, priv, _ := ed25519.GenerateKey(nil)
	key := base64.StdEncoding.EncodeToString(pub)
	exe := []byte("a new Luna")
	sum := sha256.Sum256(exe)
	list, _ := json.Marshal(map[string]any{"app": "luna", "version": "99.0.0", "files": map[string]string{updateAsset: hex.EncodeToString(sum[:])}})
	sig := base64.StdEncoding.EncodeToString(ed25519.Sign(priv, list))
	var s *httptest.Server
	s = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch filepath.Base(r.URL.Path) {
		case "latest":
			fmt.Fprintf(w, `{"tag_name":"v99.0.0","html_url":"x","assets":[{"name":%q,"browser_download_url":"%s/exe"},{"name":%q,"browser_download_url":"%s/list"},{"name":%q,"browser_download_url":"%s/sig"}]}`,
				updateAsset, s.URL, updateList, s.URL, updateList+".sig", s.URL)
		case "exe":
			w.Write(exe)
		case "list":
			w.Write(list)
		case "sig":
			fmt.Fprint(w, sig)
		}
	}))
	defer s.Close()
	a := newApp("")
	if err := a.lookForUpdate(s.URL); err != nil || a.update == nil || !a.update.Easy {
		t.Fatal(err, a.update)
	}
	own, _ := ownPath()
	defer os.Remove(own + ".new")
	if err := a.getUpdate(a.update, updateKey); err == nil {
		t.Error("took an update signed with another key")
	}
	if err := a.getUpdate(a.update, key); err != nil {
		t.Fatal(err)
	}
	if b, _ := os.ReadFile(own + ".new"); string(b) != string(exe) {
		t.Error("wrong file")
	}
	os.Remove(own + ".new")
	exe = []byte("something else")
	if err := a.getUpdate(a.update, key); err == nil {
		t.Error("took a changed program")
	}
	if _, err := os.Stat(own + ".new"); err == nil {
		t.Error("left the bad file behind")
	}
}

func TestSwap(t *testing.T) {
	sh, err := exec.LookPath("sh")
	if err != nil {
		t.Skip("needs sh")
	}
	d := t.TempDir()
	exe, ok := filepath.Join(d, "Luna.exe"), filepath.Join(d, "ok")
	script := func(p, s string) { os.WriteFile(p, []byte("#!"+sh+"\n"+s+"\n"), 0o755) }
	script(exe, "old")
	script(exe+".new", "echo hi > "+ok+"; sleep 1")
	if err := swapIn(exe, ok, nil, 5*time.Second); err != nil {
		t.Fatal(err)
	}
	script(exe, "the good one")
	script(exe+".new", "exit 1")
	if err := swapIn(exe, ok, nil, 5*time.Second); err == nil {
		t.Error("a broken update was kept")
	}
	if b, _ := os.ReadFile(exe); !strings.Contains(string(b), "the good one") {
		t.Error("the old one isn't back")
	}
}

// Browsers remember a page's icon by its address, so each version needs its own.
func TestIconAddress(t *testing.T) {
	if b, _ := webFS.ReadFile("web/index.html"); !strings.Contains(string(b), `href="icon.png?`+appVersion+`"`) {
		t.Error("put the version behind icon.png in web/index.html")
	}
}

func TestTowns(t *testing.T) {
	l, err := allTowns()
	if err != nil || len(l.towns) < 100000 {
		t.Fatal(err)
	}
	for q, want := range map[string]string{"chicago": "Illinois", "springfield il": "Illinois", "springfield mass": "Massachusetts", "paris": "Île-de-France", "paris texas": "Texas",
		"st louis": "Missouri", "saint louis mo": "Missouri", "munchen": "Bavaria", "portland maine": "Maine", "london": "England", "london canada": "Ontario", "new york": "New York"} {
		f := l.find(q, 8)
		if len(f) == 0 || l.regions[f[0].region][0] != want {
			t.Errorf("%s: %v", q, f)
		}
	}
	if f := l.find("zzzqx", 8); len(f) != 0 {
		t.Error(f)
	}
	if n := l.near(41.88, -87.63); l.regions[n.region][0] != "Illinois" {
		t.Error(n)
	}
}
