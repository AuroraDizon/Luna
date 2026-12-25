// Luna: a starry desk clock with a news feed, for Windows.
//
// Luna is a tiny web server that only this computer can reach (127.0.0.1), and a window onto it
// (Microsoft Edge or Google Chrome, without its toolbars). The server fetches the news feeds, which a
// page isn't allowed to do by itself, and stops a few seconds after the last window has closed.
package main

import (
	"flag"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

const appVersion = "2.4.0"

// The settings are kept by the window for this exact address, so changing it would lose them.
const addr = "127.0.0.1:47902"

func main() {
	dir := flag.String("data", "", "folder to keep Luna's things in")
	noWindow := flag.Bool("no-window", false, "don't open a window; print its address (for testing)")
	okFile := flag.String("updated", "", "written once the window is open (used by updates)")
	flag.Parse()
	ownDir := *dir != ""
	if !ownDir {
		c, err := os.UserConfigDir()
		if err != nil {
			stopWith("Luna couldn't find where Windows keeps settings. " + err.Error())
		}
		*dir = filepath.Join(c, "Luna")
	}
	if err := os.MkdirAll(*dir, 0o700); err != nil {
		stopWith("Luna couldn't make its settings folder. " + err.Error())
	}
	profile := filepath.Join(*dir, "window")
	url := "http://" + addr + "/"

	ln, err := net.Listen("tcp", addr)
	if err != nil {
		if alreadyRunning() {
			if !*noWindow && !bringForward() {
				openWindow(url, profile)
			}
			return
		}
		if ln = waitForOld(); ln == nil {
			stopWith("Luna couldn't start, because another program is using its place (" + addr + "). Restarting the computer usually helps.")
		}
	}

	a := newApp(*okFile)
	web := &http.Server{Handler: a, ReadHeaderTimeout: 10 * time.Second}
	go web.Serve(ln)
	go a.watchUpdates()
	if *noWindow {
		fmt.Println(url)
	} else {
		if err := openWindow(url, profile); err != nil {
			stopWith("Luna couldn't open its window. It needs Microsoft Edge (part of Windows) or Google Chrome.")
		}
		go tendWindows(a.wantsTop, profile)
		seen := filepath.Join(*dir, "last-version")
		if b, _ := os.ReadFile(seen); string(b) != appVersion {
			refreshIcons() // this version may have another icon
			os.WriteFile(seen, []byte(appVersion), 0o600)
		}
	}

	next := ""
	for next == "" {
		select {
		case next = <-a.swap:
			continue
		case <-time.After(time.Second):
		}
		if !*noWindow && a.alone() {
			return
		}
	}
	// an update is ready: the windows close themselves, then the new version takes over
	a.tell("bye", next)
	time.Sleep(1200 * time.Millisecond)
	web.Close()
	exe, err := ownPath()
	if err != nil {
		stopWith("The update couldn't be put in place. " + err.Error())
	}
	var args []string
	if ownDir {
		args = append(args, "-data", *dir)
	}
	if *noWindow {
		args = append(args, "-no-window")
	}
	ok := filepath.Join(*dir, "update-ok")
	if err := swapIn(exe, ok, append(args, "-updated", ok), 60*time.Second); err != nil {
		exec.Command(exe, args...).Start()
		showError("Luna " + next + " couldn't start (" + err.Error() + "), so the version you had is back.")
	}
	os.Remove(ok)
}

// alreadyRunning: is it this Luna that has the address?
func alreadyRunning() bool {
	req, _ := http.NewRequest("GET", "http://"+addr+"/api/version", nil)
	req.Header.Set("Sec-Fetch-Site", "same-origin")
	cl := &http.Client{Timeout: 3 * time.Second, Transport: &http.Transport{}}
	r, err := cl.Do(req)
	if err != nil {
		return false
	}
	r.Body.Close()
	return r.StatusCode == 200 && r.Header.Get("X-Luna") != ""
}

// waitForOld waits for a Luna from before 2.0, which stays for four minutes after its window closes.
func waitForOld() net.Listener {
	if ln := retry(3 * time.Second); ln != nil {
		return ln
	}
	showNote("An older Luna is still running. Close its window if it's open, then press OK.\n\n" +
		"The old one takes about four minutes to stop. This Luna will open by itself as soon as it has.")
	return retry(10 * time.Minute)
}

func retry(long time.Duration) net.Listener {
	for end := time.Now().Add(long); time.Now().Before(end); time.Sleep(500 * time.Millisecond) {
		if ln, err := net.Listen("tcp", addr); err == nil {
			return ln
		}
	}
	return nil
}

func stopWith(msg string) {
	showError(msg)
	os.Exit(1)
}
