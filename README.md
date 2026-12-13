<div align="center">

# 🕷️ WebCrawler Spider

**A zero-dependency procedural spider that crawls your webpage, reads the text it walks over, and scans words with cyber-tech bounding boxes.**

![License](https://img.shields.io/badge/license-All%20Rights%20Reserved-red?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Canvas](https://img.shields.io/badge/HTML5-Canvas-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-00f0ff?style=for-the-badge)

![Shadow DOM](https://img.shields.io/badge/Shadow%20DOM-isolated-8A2BE2?style=flat-square)
![Offline](https://img.shields.io/badge/works-offline-2dffa8?style=flat-square)
![Reduced Motion](https://img.shields.io/badge/a11y-reduced%20motion-38bdf8?style=flat-square)
![Status](https://img.shields.io/badge/status-active%20development-ffb627?style=flat-square)
![Stars](https://img.shields.io/github/stars/Adityaraj-Gupta-JI/webcrawler-spider?style=flat-square)
![Last Commit](https://img.shields.io/github/last-commit/Adityaraj-Gupta-JI/webcrawler-spider?style=flat-square)

</div>

---

## ✨ Overview

WebCrawler Spider is a reusable UI/UX addon. An 8-legged wireframe spider walks across your page, stops at words and short phrases, draws a scan box around them, and grips the box corners with its front legs. It is built with vanilla JavaScript, Canvas and Shadow DOM. There are no dependencies and no build step, and it runs offline.

## 🚀 Features

| | Feature | Details |
| --- | --- | --- |
| 🦿 | **Procedural IK legs** | Analytic 2-bone inverse kinematics (Law of Cosines), no sprites or keyframes |
| 🚶 | **Tetrapod gait** | Two alternating leg groups, with lifted step arcs |
| 📖 | **DOM-aware reading** | TreeWalker + Range word mapping, without modifying your markup |
| 🔲 | **Scan boxes** | Corner brackets, pulse, scan line, and the word redrawn in the accent colour |
| 🤏 | **Leg gripping** | Front tarsi snap onto the active box corners |
| 📜 | **Full-page crawling** | Lives in document space, and rappels or scurries back after fast scrolls |
| 🧵 | **Silk dragline** | 60-point ring-buffer trail behind the abdomen |
| 🛡️ | **Safe embedding** | Shadow DOM with `pointer-events: none`, so it never blocks clicks or selection |
| ♿ | **Accessible** | Respects `prefers-reduced-motion` |

## 📦 Project Structure

```
webcrawler-spider/
├── index.html                  Showcase site
├── css/site.css                Site styles
├── js/main.js                  Inspector pill wiring
└── webcrawler/
    ├── text-index.js           Non-destructive word indexer
    ├── webcrawler.js           Spider, IK rig, gait, scan box
    └── webcrawler.bundle.js    Single drop-in file
```

## ⚡ Quick Start

> ⚠️ This project is **All Rights Reserved**. Contact the owner before using it in any project (see [License](#-license)).

Run the showcase locally:

```bash
git clone https://github.com/Adityaraj-Gupta-JI/webcrawler-spider.git
cd webcrawler-spider
# open index.html in your browser, no server needed
```

Basic usage, once you have permission:

```html
<script src="webcrawler/webcrawler.bundle.js"></script>
<script>
  const crawler = new WebCrawler({ accent: 'cyan', speed: 1 });
  crawler.start();
</script>
```

## 🧩 API

| Method | Description |
| --- | --- |
| `new WebCrawler(options)` | Creates the crawler |
| `.start({ force })` | Starts animating (`force` overrides reduced motion) |
| `.pause()` | Pauses the animation |
| `.setConfig(opts)` | Updates options live |
| `.destroy()` | Removes listeners, observers and the DOM host |

### Options

| Option | Default | Description |
| --- | --- | --- |
| `mode` | `'autonomous'` | `'autonomous'` or `'cursor-steer'` |
| `speed` | `1` | Movement and gait speed multiplier |
| `accent` | `'cyan'` | `'cyan'`, `'emerald'` or `'amber'` |
| `scan` | `1` | Scan box intensity (0–1.5) |
| `trail` | `60` | Silk trail length in points |
| `inset` | `{ top: 90, bottom: 30 }` | Viewport margins used when picking words |
| `respectReducedMotion` | `true` | Honour the OS reduced-motion setting |

Add `data-crawler-ignore` to any element the spider should skip. Fixed and sticky elements are skipped automatically.

## 🛠️ Rebuild the Bundle

```bash
cat webcrawler/text-index.js webcrawler/webcrawler.js > webcrawler/webcrawler.bundle.js
```

## 🗺️ Roadmap

- [ ] Higher top speed and more randomised movement
- [ ] Whole-page crawling with multiple highlighted words
- [ ] Polished cursor interaction (`cursor-steer` mode)
- [ ] Live demo via GitHub Pages
- [ ] npm package

## 📄 License

Copyright © 2026 Adityaraj Gupta. **All Rights Reserved.**

You may not use, copy, modify or distribute this software without prior written permission. To request permission, contact the owner first: [@Adityaraj-Gupta-JI](https://github.com/Adityaraj-Gupta-JI). See [LICENSE](LICENSE) for details.

---

<div align="center">

Made with 🕸️ by [Adityaraj Gupta](https://github.com/Adityaraj-Gupta-JI)

</div>