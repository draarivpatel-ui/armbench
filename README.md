# ArmBench

An image and video workload bench for Arm. It times real kernels on the local Arm CPU in your browser, then places those readings beside cloud figures that are always labeled as estimates. Built by Aariv Patel as an entry for the OpenCV computer vision competition 2026.

## Demo

- [Open the live demo](https://aariv.xyz/armbench/)
- [Watch the local demo video](video/demo.mp4)

## Honesty Statement, Read This First

AWS Graviton was not used. No cloud instance was contacted at any point. The local measurements in this repository were taken on an Apple Silicon Mac (Arm64, Armv8 and Armv9), which is a genuine Arm CPU but not the AWS Graviton target. Local Arm measurements stand in for cloud figures, every cloud figure is an arithmetic estimate carrying an Estimate badge with its assumptions listed, and no estimate is ever presented as a measurement. Section 3 of the Environment Card panel and the README section below document the exact plug in point for rerunning the identical suite on an EC2 Graviton instance.

## What It Is

A static single page app, `index.html` at the repo root, with seven panels:

1. **Workload Bench** runs real in browser timing of five image kernels (bilinear resize, grayscale, 3 by 3 box blur, Sobel edge detection, 256 bin histogram) plus a synthetic 8 frame video pipeline, across image sizes and iteration counts, using seeded deterministic pixel buffers and a monotonic clock. The host specs and the seeded test pattern are shown next to the results. A run can be cancelled between steps, and no partial report is produced from a cancelled run.
2. **Baseline Compare** sets the measured local numbers beside estimated Graviton figures in a table and a canvas chart. Solid cells are measurements. Hatched, dashed cells carry the Estimate badge and are projections from a documented model, never measurements.
3. **Timing Telemetry** reports population standard deviation, coefficient of variation, 95th percentile and trimmed mean for every timed pass, plus a stability verdict for the whole run and measured size to size scaling ratios. Every value here comes from the same live samples as the results table, and a noisy run says so instead of hiding behind a single mean.
4. **Optimization Lab** is a five config comparator and bottleneck analyzer per workload. Each workload ships a reference plus four real optimized variants, every one timed live on the same seeded input and scored for bit exactness against the reference on two probes (the grayscale bench input and a deterministic color probe). The panel reports exact performance, accuracy and efficiency deltas, the Pareto frontier over measured speed and measured accuracy, a roofline readout pairing live microbenchmark roofs with a documented op model (clearly labeled as a model), a bottleneck inference, a zero dependency SVG trade off chart with a bottleneck callout, and a worst case edge stress suite that runs every config over degenerate one pixel and sliver sizes plus a timed pass at the largest size.
5. **Audit And Verify** exports the accumulated evidence as canonical JSON, CSV or Markdown with a pure JavaScript FIPS 180-4 SHA-256 checksum, honestly described in the page as an unkeyed tamper detection digest that detects edits rather than proving authorship. Verify Digest recomputes the checksum in page, the CSV export quotes and defuses formula leading cells, a strict `#arm=` bookmark encodes the seed, sizes, iterations and lab controls and rejects malformed or out of range hashes, and a Run Self Tests button executes the invariant battery live in the browser.
6. **Environment Card** states plainly what machine was measured, what was not measured, and how to reproduce on Graviton.
7. **Report Export** generates a copyable and downloadable methodology block, including the honesty statement, the timing dispersion, the assumptions and the exact reproduction commands, so a judge can rerun everything.

Keyboard shortcuts are listed in an accessible dialog: `R` runs, `E` downloads the report, `G` generates it, `C` copies it, `?` opens the shortcut list, and `Esc` closes the dialog. Shortcuts are ignored while a form control has focus, so typing a seed never starts a run.

## Quick Start

The page uses module scripts, so it needs a static server rather than a double click:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Any static server works. There is no build step and nothing to install.

Run the same suite without a browser:

```sh
node scripts/run-bench.mjs                          # table, all sizes
node scripts/run-bench.mjs --seed 1337 --iterations 5 --all-sizes
node scripts/run-bench.mjs --size 512 --json        # machine readable with dispersion
node scripts/run-bench.mjs --lab blur               # five config optimization comparison
```

Run the tests (398 tests, Node 18 or newer, no packages, no network):

```sh
node --test
```

## Methodology

- **Input.** A deterministic grayscale pattern (diagonal gradient, lifted disc, seeded noise) generated by a Mulberry32 seeded PRNG. The same seed produces identical bytes in the browser, in Node and on any machine, so every run processes identical input.
- **Timing.** One warmup call per workload runs uncounted, then exactly the requested number of iterations is timed with `performance.now`. The page reports mean, median, throughput, standard deviation, coefficient of variation, 95th percentile and trimmed mean. The harness supports an injectable clock so tests verify every statistic deterministically.
- **Dispersion bands.** A coefficient of variation at or below 10 percent is steady, up to 25 percent is variable, and above that is noisy. These bands describe the samples, not the correctness of the kernels. A single timed sample reports unavailable, since one reading holds no dispersion evidence.
- **Measured scaling.** Throughput ratios between two image sizes are computed only from rows actually measured in the latest run. If a size was not run, the cell reads `not run` instead of inventing a value. An optional `projectPixelScaling` helper offers an arithmetic pixel count projection, but it is always flagged as a projection and is never used for the cloud estimate column.
- **Budget guard.** A timed pass never processes more than 12 million pixels. Iterations are clamped per workload and size, a size whose single timed call cannot fit the budget is refused rather than run, and iterations are also capped at 10,000 per step, so a full run stays under roughly ten seconds on a laptop Arm CPU.
- **Kernels.** Plain JavaScript loops over `Uint8ClampedArray` buffers, single threaded, one implementation shared by the browser and Node (`js/armbench-core.js`). The box blur replicates edges and divides by 9 on every window; Sobel runs on a luma plane with clamped borders; resize is bilinear with floor half dimensions.

## Estimate Model

Every cloud figure comes from this arithmetic, applied to a local measurement:

```text
estimate = local ops/sec x 0.8125 (clock) x 0.75 (memory) x 1.0 (cores)
```

- **Per core clock scaling:** 2.6 GHz Graviton3 public spec clock over an assumed 3.2 GHz Apple Silicon performance core gives 0.8125. The spec figure is approximate.
- **Memory bandwidth heuristic:** a per-core share of 0.75 reflects that socket bandwidth on a many-core server is divided across more cores than on an 8 to 16 core laptop. Heuristic, not measured.
- **Core count:** factor 1.0. The reference kernels are single threaded, so core count is deliberately not applied.
- **Known limits:** the estimates ignore microarchitecture, cache hierarchy, SIMD width, compiler flags, operating system and thermal behavior. They are order of magnitude planning figures only.

## Graviton Plug In Point

On any AWS Graviton instance (Amazon Linux 2023, c7g family, Node 18 or newer, zero packages to install):

```sh
node scripts/run-bench.mjs --seed 1337 --iterations 5 --json
```

The same command, the same kernels and the same seed produce the same table on the cloud CPU. Paste the local results and the Graviton output side by side; the honesty rules hold unchanged, because the Graviton numbers become measurements on that machine and everything else stays labeled exactly as before.

## Test Suites

| File | Coverage |
| --- | --- |
| `tests/kernels.test.mjs` | PRNG, every image kernel against independent references, alpha preservation, video pipeline |
| `tests/timing.test.mjs` | Injectable clock, exact mean, median, warmup exclusion, plan budget, execute integration |
| `tests/estimates-and-report.test.mjs` | Estimate factor, badges, basis labels, report sections and honesty statement |
| `tests/telemetry-and-scaling.test.mjs` | Population deviation, coefficient bands, projections, measured scaling, report dispersion, kernel regressions |
| `tests/dom-harness.mjs` | Dependency free DOM and canvas adapter that boots the real `js/app.js` in Node |
| `tests/ui-runtime.test.mjs` | Live run flow, rendered tables, badges, keyboard shortcuts, cancel, report copy and download, accessibility contracts |
| `tests/dom-smoke.test.js` | Markup, unique ids, label resolution, stylesheet guards, punctuation hygiene |
| `tests/hardening.test.mjs` | Hostile inputs, pixel budget on every step, CSP contract, single key shortcut switch, copy hygiene self scan |
| `tests/bench-lab.test.mjs` | Five config registry, exactness sweep, Pareto frontier, op model and roofs, scaling inference, edge stress, FIPS 180-4 SHA-256 vectors, canonical JSON, CSV injection defense, strict bookmark codec |
| `tests/ui-lab.test.mjs` | Live lab and audit panels in the DOM harness: comparison table, SVG chart, roofline readouts, stress table, export and verify, bookmark apply and reject, self test panel |
| `tests/revamp-regression.test.mjs` | November 2026 regression probes: budget parity, CLI flag precedence, bookmark range alignment, run mutual exclusion, keyboard chart access, stress CSV evidence |

## Project Structure

```text
index.html              the app, static and dependency free
css/tokens.css          design tokens, one source of truth for every value
css/style.css           the instrument panel stylesheet
js/armbench-core.js     kernels, PRNG, timing harness, dispersion, scaling, estimate model, report generator
js/bench-lab.js         optimization lab: config variants, comparator, Pareto frontier, op model and roofs, edge stress, pure JS SHA-256, audit exports, bookmark codec, self tests
js/app.js               browser wiring, chart drawing, telemetry, run flow
scripts/run-bench.mjs   the same bench from the command line, prints a table or JSON, plus --lab
scripts/headless-audit.mjs  real headless Chromium audit over the DevTools protocol
tests/                  398 node:test cases across twelve files
DEVPOST_UPGRADE.md      submission upgrade notes and verification numbers
NOTES.md                build notes, real measurements, honest caveats
```

## Constraints Honored

Static page, vanilla HTML, CSS and JavaScript, zero dependencies, GitHub Pages deployable. No network calls, no tracking, no analytics. Runs stay capped under about ten seconds. Headings are Title Case, copy contains no em dashes and no en dashes, there are no all-caps eyebrow kickers and no emoji. Semantic HTML, aria labels, visible focus and keyboard operable controls throughout. Author: Aariv Patel.
