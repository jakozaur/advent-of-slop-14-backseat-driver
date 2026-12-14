# Backseat Driver

[Play on GitHub Pages](https://jakozaur.github.io/advent-of-slop-14-backseat-driver/) · [Advent of AI Slop, Day 14](https://advent-of-slop.quesma.com/day/14/)

Your San Francisco robotaxi steers itself. Green signs tell you which way it will turn. Shout when a red warning appears, before its yellow timer runs out. Some intersections are entirely clear. A false alarm slows the taxi and breaks your tip streak. A last-second save earns $2 extra. Every 300 metres earns another $10 fare.

The opening route has ten incidents. The taxi takes a corner too fast, a bin tumbles downhill, a robotaxi drifts into your lane, a cable car crosses, and a stalled pod appears in the fog. Watch for a corgi chasing a ball, a person pushing a cart, a sticker artist after your lidar, a cyclist avoiding cones and a cat leaping off a parked car. Later routes shuffle the incidents and mix in uneventful turns.

Any loud sound works. Allow microphone access and give the game a quiet second to measure background noise. Audio stays on the device and is never recorded. You can also press **Space** or tap the brake button. **Escape** pauses the ride. Your longest distance is saved in this browser.

## Local development

Run `pnpm install`, then `pnpm dev`. Run `pnpm build` to typecheck and produce the static site in `dist/`. The game needs WebGL 2. Microphone play needs HTTPS or localhost.

## Sources

- [Quesma's template](https://github.com/QuesmaOrg/advent-of-slop-template) supplies the Advent badge and Pages workflow.
- [Three.js](https://threejs.org/) renders the street. The models, skyline and rain are generated in code. The street is fictional. Sound effects use the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API).
- [Anton](https://fontsource.org/fonts/anton) and [Barlow](https://fontsource.org/fonts/barlow) are bundled locally via Fontsource.

## How it was made

Codex in T3 Code, running GPT-6.3 Astra, built this game with TypeScript and Vite. The built-in image generator illustrated the title screen. The share image is a 1200 by 630 screenshot of the running page.

Through the local street-grid playtest, the session reported 6,309,917 tokens, including 6,155,008 cached input tokens and 43,484 output tokens. This includes repeated context and excludes image generation and final packaging checks.
