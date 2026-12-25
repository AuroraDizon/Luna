package main

// The size and place of Luna's window. The browser remembers these too, but not always, and its
// first guess is a large one. So Luna opens small, and keeps note of what you change.

import (
	"encoding/json"
	"os"
	"unsafe"
)

const smallW, smallH = 420, 480 // on a screen at 100%

var (
	pGetWindowRect  = user32.NewProc("GetWindowRect")
	pIsZoomed       = user32.NewProc("IsZoomed")
	pIsArranged     = user32.NewProc("IsWindowArranged")
	pMonitorOfRect  = user32.NewProc("MonitorFromRect")
	pMonitorInfo    = user32.NewProc("GetMonitorInfoW")
	pThreadDpiAware = user32.NewProc("SetThreadDpiAwarenessContext")
)

type rect struct{ L, T, R, B int32 }

// place is where the window was, in the screen's own dots, and how large the screen showed things (96 is 100%).
type place struct{ X, Y, W, H, Dpi int32 }

func readPlace(file string) (p place, ok bool) {
	b, _ := os.ReadFile(file)
	ok = json.Unmarshal(b, &p) == nil && p.W >= 150 && p.H >= 150 && p.W < 20000 && p.H < 20000 && p.Dpi >= 48 && p.Dpi <= 960
	return p, ok
}

// sizeAt100 is the size to open the window with, which the browser takes as if the screen were at 100%.
func sizeAt100(file string) (w, h int32) {
	if p, ok := readPlace(file); ok {
		return p.W * 96 / p.Dpi, p.H * 96 / p.Dpi
	}
	return smallW, smallH
}

func dpiOf(h uintptr) int32 {
	if pGetDpi.Find() == nil {
		if d, _, _ := pGetDpi.Call(h); d != 0 {
			return int32(d)
		}
	}
	return 96
}

// screenOf finds the screen that shows most of r: all of it, and the part without the taskbar.
func screenOf(r rect, nearest bool) (all, work rect, ok bool) {
	how := uintptr(0)
	if nearest {
		how = 2
	}
	m, _, _ := pMonitorOfRect.Call(uintptr(unsafe.Pointer(&r)), how)
	if m == 0 {
		return
	}
	info := struct {
		size      uint32
		all, work rect
		flags     uint32
	}{size: 40}
	n, _, _ := pMonitorInfo.Call(m, uintptr(unsafe.Pointer(&info)))
	return info.all, info.work, n != 0
}

type placer struct {
	file        string
	known       map[uintptr]bool // windows that have been put in their place
	last, saved place
}

// tend puts a new window in its place, and notes when you move or resize one.
func (p *placer) tend(h uintptr) {
	if !p.known[h] {
		p.known[h] = true
		p.put(h)
		return
	}
	now, ok := normal(h)
	if ok && now == p.last && now != p.saved { // it has stopped moving
		if b, err := json.Marshal(now); err == nil && os.WriteFile(p.file, b, 0o600) == nil {
			p.saved = now
		}
	}
	p.last = now
}

func (p *placer) put(h uintptr) {
	const noSize, noMove, noZorder, noActivate = 0x1, 0x2, 0x4, 0x10
	if z, _, _ := pIsZoomed.Call(h); z != 0 {
		pShowWindow.Call(h, 9)
	}
	was, ok := readPlace(p.file)
	if ok {
		if _, _, seen := screenOf(rect{was.X, was.Y, was.X + was.W, was.Y + was.H}, false); seen { // that screen may be gone
			pSetWindowPos.Call(h, 0, uintptr(was.X), uintptr(was.Y), 0, 0, noSize|noZorder|noActivate)
		}
	} else {
		was = place{W: smallW, H: smallH, Dpi: 96}
	}
	dpi := dpiOf(h)
	w, t := was.W*dpi/was.Dpi, was.H*dpi/was.Dpi
	var r rect
	pGetWindowRect.Call(h, uintptr(unsafe.Pointer(&r)))
	if _, work, ok := screenOf(r, true); ok { // never larger than the screen, or hanging over its edge at first
		w, t = min(w, work.R-work.L), min(t, work.B-work.T)
		if r.L+w < work.L+60 || r.L > work.R-60 || r.T < work.T || r.T > work.B-60 {
			r.L, r.T = max(work.L, min(r.L, work.R-w)), max(work.T, min(r.T, work.B-t))
		}
	}
	pSetWindowPos.Call(h, 0, uintptr(r.L), uintptr(r.T), uintptr(w), uintptr(t), noZorder|noActivate)
}

// normal is where the window is, unless it's minimized, maximized, snapped to a side or full screen:
// those aren't how it should open the next time.
func normal(h uintptr) (p place, ok bool) {
	if v, _, _ := pIsIconic.Call(h); v != 0 {
		return
	}
	if v, _, _ := pIsZoomed.Call(h); v != 0 {
		return
	}
	if pIsArranged.Find() == nil {
		if v, _, _ := pIsArranged.Call(h); v != 0 {
			return
		}
	}
	var r rect
	if v, _, _ := pGetWindowRect.Call(h, uintptr(unsafe.Pointer(&r))); v == 0 {
		return
	}
	if all, _, found := screenOf(r, true); found && r.L <= all.L && r.T <= all.T && r.R >= all.R && r.B >= all.B {
		return
	}
	return place{r.L, r.T, r.R - r.L, r.B - r.T, dpiOf(h)}, true
}
