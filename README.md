# ThreeJSDottedPointCloudWalk

**Live demo:** https://pointcloudwalk-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A walk down a forest path that looks 3D-scanned, three million points of grey-white and green on black, where the far end of the path twists into a vortex and lets go, rendered live with three.js.

ThreeJSDottedPointCloudWalk is a single-page WebGL piece. A forest track, its trees, bushes, grass and leaf litter are all generated from fixed seeds and drawn only as points and thin scan rays, like a laser scan of a real place. The camera walks the path, the world ahead winds into a spiral and unwinds, then the view cuts to a tunnel with light at the end and a raised view from the verge. It is for anyone who wants to wander through a point cloud in a browser.

## Screenshots

![ThreeJSDottedPointCloudWalk screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSDottedPointCloudWalk screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSDottedPointCloudWalk screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSDottedPointCloudWalk screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSDottedPointCloudWalk screenshot 5](screenshots/screenshot-5.jpg)

## Overview

Nothing is modelled or loaded: the page builds about 3,000,000 points and 23,000 scan rays from code when it opens, in well under a second on a laptop. The forest layout comes from one seeded random generator, so every visit shows the same trees in the same places. The vortex is a shader effect: every point is twisted around the line from the camera to a spot 30 m ahead, more strongly the further away it is, so the ground at your feet stays still. A matching Python version draws the same forest in a terminal. There is no model, no npm install and no build step.

## Features

- About 3 million points in layers: the bright track with scan rows and sunlit patches, grass on the verges, leaf litter, bark-grooved trunks and branches, and lumpy foliage that turns green on the side facing the light.
- Dust motes hanging in the air, a few bright ones, and a field of stars above the canopy.
- Thin scan rays laid along the ground and through the air, like the sweep lines of a scanner.
- A 22-second loop of three shots with hard cuts: a low walk where the far path winds into a vortex and unwinds, a push down a leafy tunnel with light at the end, and a raised view from the verge.
- The scanner look: points fade into the dark with distance and thin out right at the walker's feet.
- Drag to look around; the view eases back to the path when you let go. `Space` pauses and `R` restarts.
- A hamburger button opens the settings: **Pause** and **Restart**, **Points** (Light, Medium, Full: about 1.1, 1.8 or 3 million), and sliders for **Walk speed** (0.25× to 2×) and **Vortex** (0 to 1.5×).
- Reduced-motion support: with `prefers-reduced-motion`, the vortex starts at 0. The walk still plays; `Space` pauses it.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSDottedPointCloudWalk.git
cd ThreeJSDottedPointCloudWalk
python3 -m http.server 8080
# open http://localhost:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN. Three million points is a lot for a phone; pick **Points: Light** on slower machines.

## How It Works

- **The path.** The track is a curve: its centre line sways as a sum of two sine waves, and the ground height adds two wheel ruts, raised verges and value noise that grows towards the sides. A position is given as metres along the track and metres to its right, then turned into world space.
- **The layout.** A seeded `mulberry32` generator (seed 1337) places trees on both sides, each a trunk with two levels of branches as quadratic Bézier tubes, plus foliage clumps, verge bushes and leafy walls that close the corridor into a tunnel. The same generator in the Python version gives the same 2430 tubes and 2460 clumps.
- **The points.** A second seeded generator (seed 9001) scatters points over that layout. Trunks are lit from the path side with grooves from 3D value noise; foliage is a shell of points with gaps where the noise is low and a green tint towards the light. **Points** changes only how many points are scattered, not where the trees are, and raises the scan brightness to make up for the thinner cloud.
- **Rendering.** Every point is a three.js `Points` vertex with its own colour and size, drawn with additive blending and no depth test, so dense areas glow. Size falls off with distance; points smaller than a pixel fade instead of vanishing. Fog is `exp(-(d / 40)²)`.
- **The vortex.** In the vertex shader, each point is rotated around the axis from the camera to the vanishing point 30 m ahead. The angle is `twist × w × (0.12 + 1.5 e^(-r²/0.16))`, where `r` is the distance from the axis over depth and `w` fades in from 2.5 m to 20 m deep, so the core turns fastest and the near ground never moves. At full twist the swirl also shrinks inwards and opens an empty eye in the middle.
- **The shots.** In the walk, the twist ramps from 0 at 2.5 s to 6.2 at 7.5 s, holds until 9.6 s and is back to 0 by 12.7 s, so every cut happens with the world untwisted. The tunnel shot brightens points near the vanishing point for the light at the end. Each loop starts 41 m further along the track (wrapping after 90 m), so 90 loops in a row never repeat a start.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- `Points`, `LineSegments` and `ShaderMaterial` with custom GLSL vertex shaders
- WebGL 2 and GLSL
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://pointcloudwalk-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-right corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `pointcloudwalk`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
