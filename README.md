# Backseat Driver

[Play on GitHub Pages](https://jakozaur.github.io/advent-of-slop-14-backseat-driver/) · [Advent of AI Slop, Day 14](https://advent-of-slop.quesma.com/day/14/)

Your San Francisco robotaxi drives itself. Shout when a red exclamation point appears to brake for a dog, a cat, a pedestrian, a cyclist, a rival robotaxi or a runaway bin. False alarms slow the taxi and reset your tip streak. Every 300 metres earns another $10 fare. Survive the fog and rain for as long as you can.

Any loud sound works. Allow microphone access and give the game a quiet second to measure background noise. Audio stays on the device and is never recorded. You can also press **Space** or tap the brake button. **Escape** pauses the ride. Your longest distance is saved in this browser.

## Local development

Run `pnpm install`, then `pnpm dev`. Run `pnpm build` to typecheck and produce the static site in `dist/`. The game needs WebGL 2. Microphone play needs HTTPS or localhost.

## Sources

- [Quesma's template](https://github.com/QuesmaOrg/advent-of-slop-template) supplies the Advent badge and Pages workflow.
- [Three.js](https://threejs.org/) renders the street. The models, skyline and rain are generated in code. The street is fictional. Sound effects use the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API).
- [Anton](https://fontsource.org/fonts/anton) and [Barlow](https://fontsource.org/fonts/barlow) are bundled locally via Fontsource.

## How it was made

Codex in T3 Code, running GPT-6.3 Astra, built this game with TypeScript and Vite. The built-in image generator illustrated the title screen. The share image is a 1200 by 630 screenshot of the running page.

Through the long-ride test, the session reported 1,813,046 tokens, including 1,733,248 cached input tokens and 23,373 output tokens. This includes repeated context and excludes image generation and final publishing checks.
