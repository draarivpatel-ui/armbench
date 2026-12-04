# ArmBench Devpost Submission

- [Open the live demo](https://aariv.xyz/armbench/)
- [Watch the local demo video](video/demo.mp4)
- [Read the source](https://github.com/draarivpatel-ui/armbench)

## 30 second judge walkthrough

Open the live demo and press the 1-click **Run 30s Judge Demo** button above the fold. It runs the seeded all-size workload bench against the real timing engine, then fills the live proof card with the measured row count, a 1024 px kernel throughput, the labeled cloud projection and the run stability verdict. The comparison, telemetry, audit and report panels below use the same rows.

## Inspiration

Benchmark results often arrive as one mean with no visible machine, dispersion or assumptions. The project began with a constraint: no AWS Graviton instance was available. Rather than imply otherwise, ArmBench measures what this local Arm machine can run and labels every cloud figure as an estimate with its arithmetic exposed.

## What it does

ArmBench times five image kernels and a synthetic eight frame video pipeline in the browser. It reports mean, median, throughput, population standard deviation, coefficient of variation, 95th percentile and trimmed mean from live samples. Seven panels cover the workload run, estimate comparison, timing telemetry, an optimization lab, audit exports, the host environment and a reproducible report. Solid results are measurements, and cloud cells carry an Estimate badge.

## How we built it

The app is a static HTML, CSS and JavaScript page with zero runtime dependencies. Seeded pixel buffers, plain JavaScript kernels and a monotonic clock are shared between the browser and a Node runner. The estimate model applies documented clock, memory and core factors to local measurements. The lab compares reference and optimized variants for exactness, the audit panel exports canonical evidence with a SHA-256 tamper detection digest, and strict URL hashes restore run controls.

AI-assisted development tools were used during implementation and documentation. Aariv Patel directed the project, reviewed the output and made the final decisions.

## Challenges

The hardest part was keeping the evidence honest without making the page unusable. Timings can be noisy, so dispersion has to be visible rather than averaged away. A cancelled run must not leave a partial report. Missing sizes cannot produce scaling ratios. Optimized variants must be checked for bit exactness instead of being described as correct by intention alone. The cloud column also had to remain useful while never looking measured.

## Accomplishments

ArmBench separates measured, estimated and arithmetic projection labels throughout the interface. It exposes the machine being measured, clamps work inside a pixel budget, supports cancellation and keyboard operation, exports reports and evidence, and documents the exact command for rerunning the same suite on a Graviton instance.

## What we learned

A mean without dispersion can hide an unstable run. Honest benchmarking is as much interface design as kernel implementation: badges, empty states and report language determine whether a reader understands the evidence. Sharing one deterministic core between the browser, Node and tests also reduced the gap between what the page shows and what the suite checks.

## What's next

Run the same suite on an EC2 Graviton instance so the estimate column can be replaced with cloud measurements, add multi core kernel variants where the comparison is meaningful, and repeat the interface audit on more browsers, devices and window sizes.
