package main

// Everything Luna asks of Windows itself: its window, its taskbar button, and opening a headline.

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	user32  = windows.NewLazySystemDLL("user32.dll")
	shell32 = windows.NewLazySystemDLL("shell32.dll")

	pEnumWindows    = user32.NewProc("EnumWindows")
	pIsVisible      = user32.NewProc("IsWindowVisible")
	pGetClassName   = user32.NewProc("GetClassNameW")
	pGetWindowText  = user32.NewProc("GetWindowTextW")
	pIsIconic       = user32.NewProc("IsIconic")
	pShowWindow     = user32.NewProc("ShowWindow")
	pSetForeground  = user32.NewProc("SetForegroundWindow")
	pGetWindowLong  = user32.NewProc("GetWindowLongPtrW")
	pSetWindowPos   = user32.NewProc("SetWindowPos")
	pSendMessage    = user32.NewProc("SendMessageTimeoutW")
	pPostMessage    = user32.NewProc("PostMessageW")
	pLoadImage      = user32.NewProc("LoadImageW")
	pGetDpi         = user32.NewProc("GetDpiForWindow")
	pChangeNotify   = shell32.NewProc("SHChangeNotify")
	pPropertyStore  = shell32.NewProc("SHGetPropertyStoreForWindow")
	pCoInitializeEx = windows.NewLazySystemDLL("ole32.dll").NewProc("CoInitializeEx")
)

func openInBrowser(address string) error {
	t, err := windows.UTF16PtrFromString(address)
	if err != nil {
		return err
	}
	verb, _ := windows.UTF16PtrFromString("open")
	return windows.ShellExecute(0, verb, t, nil, nil, windows.SW_SHOWNORMAL)
}

func placeFile(profile, name string) string { return filepath.Join(filepath.Dir(profile), name) }

// openWindow opens Edge (or Chrome) without its toolbars, with a profile of its own. The profile
// keeps Luna's settings.
func openWindow(address, profile string) error {
	args := []string{"--app=" + address, "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check",
		"--disable-sync", "--disable-extensions", "--disable-default-apps", "--no-pings", "--disable-breakpad", "--disable-component-update", "--disable-background-networking", "--disable-domain-reliability", "--disable-component-extensions-with-background-pages", "--disable-background-mode",
		"--disable-features=SpareRendererForSitePerProcess,MediaRouter,Translate,OptimizationHints,AutofillServerCommunication,msEdgeShopping,msUndersideButton,EdgeCollections,msEdgeSidebarV2"}
	// no --window-size: the browser would give it to every window, the settings too. tendWindows sees to that
	for _, base := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), os.Getenv("LOCALAPPDATA")} {
		for _, rel := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
			p := filepath.Join(base, rel)
			if _, err := os.Stat(p); base == "" || err != nil {
				continue
			}
			cmd := exec.Command(p, args...)
			if cmd.Start() == nil {
				go cmd.Wait()
				return nil
			}
		}
	}
	return errors.New("no browser")
}

func box(msg string, icon uint32) {
	m, _ := windows.UTF16PtrFromString(msg)
	t, _ := windows.UTF16PtrFromString("Luna")
	windows.MessageBox(0, m, t, icon|windows.MB_SETFOREGROUND)
}

func showError(msg string) { box(msg, windows.MB_ICONERROR) }
func showNote(msg string)  { box(msg, windows.MB_ICONINFORMATION) }

// One shared callback: Windows only allows a program so many of them.
var (
	enumMu    sync.Mutex
	enumVisit func(uintptr)
	enumCB    = syscall.NewCallback(func(h, _ uintptr) uintptr { enumVisit(h); return 1 })
)

// eachWindow visits Luna's own windows: the clock, and the settings when they're open.
func eachWindow(fn func(hwnd uintptr, settings bool)) {
	enumMu.Lock()
	defer enumMu.Unlock()
	enumVisit = func(h uintptr) {
		if v, _, _ := pIsVisible.Call(h); v == 0 {
			return
		}
		b := make([]uint16, 512)
		pGetClassName.Call(h, uintptr(unsafe.Pointer(&b[0])), 64)
		if windows.UTF16ToString(b) != "Chrome_WidgetWin_1" {
			return
		}
		n, _, _ := pGetWindowText.Call(h, uintptr(unsafe.Pointer(&b[0])), 512)
		if t := windows.UTF16ToString(b[:n]); t == "Luna" || strings.Contains(t, "Settings · Luna") { // as in web/settings.html
			fn(h, t != "Luna")
		}
	}
	pEnumWindows.Call(enumCB, 0)
}

func bringForward() (found bool) {
	eachWindow(func(h uintptr, settings bool) {
		if settings {
			return
		}
		found = true
		if r, _, _ := pIsIconic.Call(h); r != 0 {
			pShowWindow.Call(h, 9)
		}
		pSetForeground.Call(h)
	})
	return found
}

type guid struct {
	a    uint32
	b, c uint16
	d    [8]byte
}
type propKey struct {
	set guid
	id  uint32
}
type propVariant struct {
	vt         uint16
	r1, r2, r3 uint16
	val, pad   uintptr
}

var (
	iidPropertyStore = guid{0x886d8eeb, 0x8cf2, 0x4446, [8]byte{0x8d, 0x02, 0xcd, 0xba, 0x1d, 0xbd, 0xcf, 0x99}}
	fmtAppUserModel  = guid{0x9F4C2855, 0x9F79, 0x4B39, [8]byte{0xA8, 0xD0, 0xE1, 0xD4, 0x2D, 0xE1, 0xD5, 0xF3}}
)

// tendWindows looks after Luna's windows for as long as Luna runs. It gives them their own taskbar
// button and icon; otherwise Windows would count them as Edge, or group them with another app made
// the same way. It keeps them above other programs when that's switched on, and remembers their size.
func tendWindows(wantsTop func() *bool, profile string) {
	exe, err := os.Executable()
	if err != nil {
		return
	}
	runtime.LockOSThread()
	pCoInitializeEx.Call(0, 2)
	if pThreadDpiAware.Find() == nil {
		pThreadDpiAware.Call(^uintptr(3)) // see the screens' own dots, each screen by itself
	}
	clock := placer{file: placeFile(profile, "place.json"), first: place{W: 420, H: 480, Dpi: 96}, known: map[uintptr]time.Time{}}
	settings := placer{file: placeFile(profile, "settings-place.json"), first: place{W: 500, H: 780, Dpi: 96}, known: map[uintptr]time.Time{}}
	done := map[uintptr]bool{}
	for i := 1; ; i++ {
		top := wantsTop()
		eachWindow(func(h uintptr, isSettings bool) {
			if isSettings {
				settings.tend(h)
			} else {
				clock.tend(h)
			}
			if i%4 == 1 {
				giveIcon(h, !done[h])
				if !done[h] && tag(h, exe) {
					done[h] = true
				}
			}
			if top != nil {
				keepOnTop(h, *top)
			}
		})
		if i%800 == 0 {
			done = map[uintptr]bool{} // forget closed ones
		}
		time.Sleep(250 * time.Millisecond)
	}
}

var icons = map[int]uintptr{} // by size; only tendWindows uses it

// giveIcon puts Luna's own icon on a window and its taskbar button. The browser would show the one
// it remembers for the page, which can be an older one, and may put that back later.
func giveIcon(h uintptr, first bool) {
	const getIcon, setIcon, abortIfHung = 0x7F, 0x80, 2
	dpi := uintptr(96)
	if pGetDpi.Find() == nil {
		if d, _, _ := pGetDpi.Call(h); d != 0 {
			dpi = d
		}
	}
	for which, size := range []int{16, 32} { // the small one, then the big one
		size = size * int(dpi) / 96
		icon := icons[size]
		if icon == 0 {
			var self windows.Handle
			windows.GetModuleHandleEx(0, nil, &self)
			icon, _, _ = pLoadImage.Call(uintptr(self), 1, 1, uintptr(size), uintptr(size), 0)
			if icon == 0 {
				return
			}
			icons[size] = icon
		}
		var now uintptr
		ok, _, _ := pSendMessage.Call(h, getIcon, uintptr(which), 0, abortIfHung, 200, uintptr(unsafe.Pointer(&now)))
		if first || ok != 0 && uint32(now) != uint32(icon) {
			pPostMessage.Call(h, setIcon, uintptr(which), icon)
		}
	}
}

// refreshIcons asks Windows to forget the icons it remembers, so that shortcuts and pinned buttons
// show the one in this version.
func refreshIcons() {
	if exe, err := os.Executable(); err == nil {
		if p, err := windows.UTF16PtrFromString(exe); err == nil {
			pChangeNotify.Call(0x2000, 0x5, uintptr(unsafe.Pointer(p)), 0) // this file has changed
		}
	}
	pChangeNotify.Call(0x08000000, 0, 0, 0)
}

func keepOnTop(h uintptr, on bool) {
	const exStyle, topmost = -20, 0x8
	index := exStyle
	style, _, _ := pGetWindowLong.Call(h, uintptr(index))
	if (style&topmost != 0) == on {
		return
	}
	after := -2 // HWND_NOTOPMOST
	if on {
		after = -1 // HWND_TOPMOST
	}
	pSetWindowPos.Call(h, uintptr(after), 0, 0, 0, 0, 0x1|0x2|0x10) // no new size or place, and don't take the keyboard
}

func tag(h uintptr, exe string) bool {
	var obj *struct{ vtbl *[8]uintptr }
	if r, _, _ := pPropertyStore.Call(h, uintptr(unsafe.Pointer(&iidPropertyStore)), uintptr(unsafe.Pointer(&obj))); r != 0 || obj == nil {
		return false
	}
	vt, self := obj.vtbl, uintptr(unsafe.Pointer(obj))
	defer syscall.SyscallN(vt[2], self) // Release
	set := func(id uint32, s string) {
		p, _ := windows.UTF16PtrFromString(s)
		k, v := propKey{fmtAppUserModel, id}, propVariant{vt: 31, val: uintptr(unsafe.Pointer(p))}
		syscall.SyscallN(vt[6], self, uintptr(unsafe.Pointer(&k)), uintptr(unsafe.Pointer(&v)))
		runtime.KeepAlive(p)
	}
	set(2, `"`+exe+`"`) // the name, command and icon first: Windows reads them when the ID changes
	set(4, "Luna")
	set(3, exe+",0")
	set(5, "Luna.Desktop")
	return true
}
