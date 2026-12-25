package main

// Finds towns by name, so that Luna knows when the Sun and Moon rise where you are. The list is part of
// the program: nothing that's typed leaves this computer.

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"encoding/json"
	"errors"
	"io"
	"math"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

//go:embed towns.gz
var townsGz []byte // made by tools/towns.mjs, the biggest towns first

type town struct {
	name     string
	keys     []string // as it's searched for
	region   int
	lat, lon float64
}
type townList struct {
	regions [][]string // the state or province, the country, and both as they're searched for
	towns   []town
}

var (
	townsMu   sync.Mutex
	townsRead *townList
	townsDrop *time.Timer
)

// allTowns unpacks the list, and lets go of it when it hasn't been needed for a while.
func allTowns() (*townList, error) {
	townsMu.Lock()
	defer townsMu.Unlock()
	if townsRead == nil {
		z, err := gzip.NewReader(bytes.NewReader(townsGz))
		if err != nil {
			return nil, err
		}
		b, err := io.ReadAll(z)
		if err != nil {
			return nil, err
		}
		head, body, ok := strings.Cut(string(b), "\n\n")
		if !ok {
			return nil, errors.New("The list of towns can't be read.")
		}
		l := &townList{}
		for _, r := range strings.Split(head, "\n") {
			l.regions = append(l.regions, strings.Split(r, "\t"))
		}
		for line := range strings.SplitSeq(strings.TrimSpace(body), "\n") {
			f := strings.Split(line, "\t")
			t := town{name: f[0], keys: strings.Split(f[1], "|")}
			if f[1] == "" {
				t.keys[0] = strings.ToLower(f[0])
			}
			t.region, _ = strconv.Atoi(f[2])
			t.lat, _ = strconv.ParseFloat(f[3], 64)
			t.lon, _ = strconv.ParseFloat(f[4], 64)
			l.towns = append(l.towns, t)
		}
		townsRead = l
	}
	if townsDrop != nil {
		townsDrop.Stop()
	}
	townsDrop = time.AfterFunc(2*time.Minute, func() { townsMu.Lock(); townsRead = nil; townsMu.Unlock() })
	return townsRead, nil
}

// find gives the towns that fit what was typed: the start of a name, and after it, if you like, the
// starts of words from the state or country. Whole names come first, and then the bigger towns.
func (l *townList) find(q string, most int) []town {
	words := strings.Fields(q)
	if len(words) > 0 && (words[0] == "st" || words[0] == "saint") { // both are used
		words[0] = "saint"
	}
	names := make([]string, len(words)+1) // the first n words
	for n := range names {
		names[n] = strings.Join(words[:n], " ")
	}
	var whole, rest []town
	for _, t := range l.towns {
		fits, all := false, false
		for _, key := range t.keys {
			if strings.HasPrefix(key, "st ") {
				key = "saint " + key[3:]
			}
			for n := len(words); n > 0 && !all; n-- {
				if strings.HasPrefix(key, names[n]) && inRegion(l.regions[t.region][2], words[n:]) {
					fits, all = true, key == names[n]
				}
			}
		}
		if all {
			whole = append(whole, t)
		} else if fits && len(rest) < most {
			rest = append(rest, t)
		}
		if len(whole) == most {
			break
		}
	}
	return append(whole, rest...)[:min(most, len(whole)+len(rest))]
}

func inRegion(region string, words []string) bool {
	for _, w := range words {
		if !strings.HasPrefix(region, w) && !strings.Contains(region, " "+w) {
			return false
		}
	}
	return true
}

// near gives the closest town.
func (l *townList) near(lat, lon float64) town {
	best, far, wide := town{}, math.Inf(1), math.Cos(lat*math.Pi/180)
	for _, t := range l.towns {
		x := math.Remainder(t.lon-lon, 360) * wide
		if d := x*x + (t.lat-lat)*(t.lat-lat); d < far {
			best, far = t, d
		}
	}
	return best
}

// findTown answers /api/towns?q=name, or ?lat=..&lon=.. for the closest one.
func findTown(w http.ResponseWriter, r *http.Request) {
	l, err := allTowns()
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	v := r.URL.Query()
	var found []town
	if q := v.Get("q"); q != "" {
		found = l.find(q[:min(len(q), 100)], 8)
	} else {
		lat, err := strconv.ParseFloat(v.Get("lat"), 64)
		lon, err2 := strconv.ParseFloat(v.Get("lon"), 64)
		if err != nil || err2 != nil || !(math.Abs(lat) <= 90 && math.Abs(lon) <= 180) {
			http.Error(w, "That isn't a place.", 400)
			return
		}
		found = []town{l.near(lat, lon)}
	}
	type answer struct {
		Name   string     `json:"name"`
		Region string     `json:"region"`
		Place  [2]float64 `json:"place"`
	}
	out := []answer{}
	for _, t := range found {
		area := l.regions[t.region][1]
		if s := l.regions[t.region][0]; s != "" && s != t.name {
			area = s + ", " + area
		}
		out = append(out, answer{t.name, area, [2]float64{t.lat, t.lon}})
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(out)
}
