//go:build !windows

package main

// Only so Luna can be built and tested away from Windows.

import (
	"fmt"
	"os"
)

func openWindow(url, profile string) error { fmt.Println(url); return nil }
func openInBrowser(s string) error         { fmt.Println("open", s); return nil }
func tendWindows(func() *bool, string)     {}
func bringForward() bool                   { return false }
func refreshIcons()                        {}
func showError(s string)                   { fmt.Fprintln(os.Stderr, s) }
func showNote(s string)                    { fmt.Fprintln(os.Stderr, s) }
