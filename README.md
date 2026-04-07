# Contra Job Filter

A Tampermonkey script that hides non-job posts in the [Contra](https://contra.com) community feed, so you can actually find work without wading through portfolio flexes and vibe-coded landing pages.

Built by [Ivan Karaman](https://contra.com/ivankaraman) ([@ivan_karaman](https://x.com/ivan_karaman)), the guy who builds [physics simulations for space companies](https://veenie.space) and tracks [NewSpace intel at SpaceFOMO](https://spacefomo.com). Sometimes you just need to find a client.


[![Contra Job Filter demo](https://img.youtube.com/vi/YIaJshVEJE4/maxresdefault.jpg)](https://www.youtube.com/watch?v=YIaJshVEJE4)


<!-- ![Screenshot](screenshot.png) -->

---

## What it does

- **Jobs only mode** — collapses non-job posts to 1px, keeps the feed scrollable and infinite scroll intact
- **Collects job links** as you scroll, with title and rate
- **Dropdown panel** with copy / open / delete per job
- Persists collected jobs across sessions via Tampermonkey storage

---

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser
2. Click the Tampermonkey extension icon → **Create new script**
3. Paste the contents of [`hide-jobs.js`](./hide-jobs.js)
4. `Ctrl+S` to save
5. Go to [contra.com/community](https://contra.com/community) and scroll

The panel appears bottom-right. Toggle **Jobs only: ON** to filter. Collected job URLs show up in the dropdown as you scroll.

---

## Why this exists

Contra gates job listings behind a paid plan, but clients frequently share job links directly in the community feed. This script surfaces those links and clears the noise while you browse.

The code is ~300 lines of vanilla JS with a MutationObserver, GM storage, and a floating UI. Posted here as a work sample. Feel free to fork, improve, or just use it.

---

## Contact

Ivan Karaman · ivan@veenie.space