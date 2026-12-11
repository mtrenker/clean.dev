package main

import (
	"net"
	"net/http"
	"net/netip"
	"sync"
	"time"
)

// Limiter bounds accidental or casual inflation. It is not spoof-proof.
//
// Per client: a fixed one-minute window keyed by address (IPv6 by /64).
// The key map is cleared every window and capped, so memory is bounded and
// no address outlives a minute. Addresses are never logged or persisted.
// Globally: at most globalPerSecond accepted writes per second.
type Limiter struct {
	mu              sync.Mutex
	perClient       int
	maxKeys         int
	globalPerSecond int
	window          time.Time
	counts          map[netip.Addr]int
	second          time.Time
	secondCount     int
}

func NewLimiter(perClientPerMinute, maxKeys, globalPerSecond int) *Limiter {
	return &Limiter{
		perClient:       perClientPerMinute,
		maxKeys:         maxKeys,
		globalPerSecond: globalPerSecond,
		counts:          make(map[netip.Addr]int),
	}
}

func (l *Limiter) Allow(key netip.Addr, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	if minute := now.Truncate(time.Minute); !minute.Equal(l.window) {
		l.window = minute
		clear(l.counts)
	}
	if second := now.Truncate(time.Second); !second.Equal(l.second) {
		l.second = second
		l.secondCount = 0
	}
	if l.secondCount >= l.globalPerSecond {
		return false
	}

	if key.IsValid() {
		count, known := l.counts[key]
		switch {
		case known && count >= l.perClient:
			return false
		case known || len(l.counts) < l.maxKeys:
			l.counts[key] = count + 1
		default:
			// Map full this minute: only the global ceiling applies to new keys.
		}
	}
	l.secondCount++
	return true
}

// Expire drops the address map once its minute has passed, even when no
// request arrives to trigger the reset. main calls it every few seconds, so
// no address stays in memory for much more than a minute.
func (l *Limiter) Expire(now time.Time) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if !now.Truncate(time.Minute).Equal(l.window) {
		clear(l.counts)
	}
}

func (l *Limiter) trackedKeys() int {
	l.mu.Lock()
	defer l.mu.Unlock()
	return len(l.counts)
}

// clientKey picks the address to rate-limit by. The configured header is
// believed only when the TCP peer is a trusted proxy (the ingress controller);
// otherwise anyone could choose their own key. Without trusted proxies, every
// request behind the ingress shares the ingress address, and the per-client
// limit effectively becomes a second global limit.
func clientKey(r *http.Request, cfg Config) netip.Addr {
	peer := parseAddr(r.RemoteAddr)
	if peer.IsValid() && cfg.ClientIPHeader != "" {
		for _, trusted := range cfg.TrustedProxies {
			if trusted.Contains(peer) {
				if forwarded := parseAddr(r.Header.Get(cfg.ClientIPHeader)); forwarded.IsValid() {
					return groupKey(forwarded)
				}
				break
			}
		}
	}
	return groupKey(peer)
}

func parseAddr(raw string) netip.Addr {
	if host, _, err := net.SplitHostPort(raw); err == nil {
		raw = host
	}
	addr, err := netip.ParseAddr(raw)
	if err != nil {
		return netip.Addr{}
	}
	return addr.Unmap()
}

func groupKey(addr netip.Addr) netip.Addr {
	if !addr.IsValid() || addr.Is4() {
		return addr
	}
	prefix, err := addr.Prefix(64)
	if err != nil {
		return addr
	}
	return prefix.Addr()
}
