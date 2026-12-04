// Renders the social preview card (docs/og-preview.png, 1200 x 630) with headless Chrome.
// Node stdlib only. Usage: node scripts/og-preview.mjs
// Env: CHROME_PATH points at a Chrome or Chromium binary when it is not in the default location.
// On macOS, keep the render off the foreground:
//   taskpolicy -c background nice -n 15 node scripts/og-preview.mjs
//
// The card markup below is served on 127.0.0.1, captured at 2x device scale and box filtered
// down to 1200 x 630, so the PNG depends only on this file, the installed fonts and the Chrome
// build. A throwaway Chrome profile in one temp folder is removed on exit, together with the
// local server, whether the run succeeds or fails.

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { inflateSync, deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUTPUT = join(ROOT, 'docs', 'og-preview.png');
const WIDTH = 1200;
const HEIGHT = 630;
const SCALE = 2;

const CARD = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>ArmBench preview card</title>
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { background: #17171b; color: #f2f1ed; font-family: "Helvetica Neue", Arial, system-ui, sans-serif; }
  .art { position: absolute; inset: 0; width: 1200px; height: 630px; }
  .card { position: relative; box-sizing: border-box; width: 1200px; height: 630px; padding: 66px 72px 56px; display: flex; flex-direction: column; }
  h1 { margin: 0; max-width: 630px; font-size: 106px; line-height: 0.99; font-weight: 800; letter-spacing: -0.05em; }
  h1 em { font-style: normal; color: #f2c14e; }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 36px; max-width: 620px; }
  .chip { padding: 10px 18px; border: 1.5px solid #474750; border-radius: 2px; background: #202026; color: #d8d8dd; font-size: 20px; font-weight: 650; }
  .brand { display: flex; align-items: center; gap: 16px; margin-top: auto; }
  .brand svg { display: block; }
  .brand .name { font-size: 35px; font-weight: 800; letter-spacing: -0.02em; }
  .url { margin-left: auto; font: 500 22px ui-monospace, "SF Mono", Menlo, Consolas, monospace; color: #a2a2aa; }
</style>
</head>
<body>
<svg class="art" viewBox="0 0 1200 630" aria-hidden="true">
  <rect x="704" y="72" width="424" height="486" rx="8" fill="#202026" stroke="#474750" stroke-width="2"/>
  <g stroke="#2c2c33" stroke-width="2">
    <path d="M744 72V558M784 72V558M824 72V558M864 72V558M904 72V558M944 72V558M984 72V558M1024 72V558M1064 72V558M1104 72V558"/>
    <path d="M704 116H1128M704 160H1128M704 204H1128M704 248H1128M704 292H1128M704 336H1128M704 380H1128M704 424H1128M704 468H1128M704 512H1128"/>
  </g>
  <g>
    <rect x="812" y="116" width="208" height="150" rx="8" fill="#17171b" stroke="#8a8a93" stroke-width="3"/>
    <rect x="858" y="150" width="116" height="82" fill="none" stroke="#f2c14e" stroke-width="4"/>
    <path d="M832 116V88M872 116V88M912 116V88M952 116V88M992 116V88M832 266V294M872 266V294M912 266V294M952 266V294M992 266V294M812 146H784M812 190H784M812 234H784M1020 146H1048M1020 190H1048M1020 234H1048" stroke="#8a8a93" stroke-width="4" stroke-linecap="round"/>
    <path d="M876 191H896L906 170L920 214L932 184H956" fill="none" stroke="#f2c14e" stroke-width="5" stroke-linejoin="round"/>
  </g>
  <g font-family="ui-monospace, SF Mono, Menlo, Consolas, monospace" font-size="17">
    <text x="748" y="326" fill="#8a8a93">KERNEL</text>
    <text x="1026" y="326" fill="#8a8a93">MS/MP</text>
    <text x="748" y="362" fill="#f2f1ed">resize</text>
    <rect x="836" y="346" width="139" height="14" fill="#f2c14e"/>
    <text x="1026" y="362" fill="#f2c14e">18.4</text>
    <text x="748" y="402" fill="#f2f1ed">blur</text>
    <rect x="836" y="386" width="101" height="14" fill="#d88f2d"/>
    <text x="1026" y="402" fill="#f2c14e">11.9</text>
    <text x="748" y="442" fill="#f2f1ed">encode</text>
    <rect x="836" y="426" width="174" height="14" fill="#f2c14e" opacity="0.86"/>
    <text x="1026" y="442" fill="#f2c14e">24.7</text>
    <text x="748" y="482" fill="#f2f1ed">decode</text>
    <rect x="836" y="466" width="120" height="14" fill="#d88f2d" opacity="0.9"/>
    <text x="1026" y="482" fill="#f2c14e">14.2</text>
  </g>
  <g>
    <rect x="744" y="502" width="344" height="34" rx="4" fill="#17171b" stroke="#474750" stroke-width="2"/>
    <path d="M758 519H792L800 510L810 528L820 514H854L862 519H896L904 507L916 531L926 516H960L968 519H1002L1010 511L1020 526L1030 519H1074" fill="none" stroke="#f2c14e" stroke-width="3" stroke-linejoin="round"/>
  </g>
</svg>
<main class="card">
  <h1>Arm<br><em>Bench</em></h1>
  <div class="chips">
    <span class="chip">Image kernels</span>
    <span class="chip">Video workloads</span>
    <span class="chip">Cloud compare</span>
  </div>
  <div class="brand">
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect width="48" height="48" rx="5" fill="#202026" stroke="#474750" stroke-width="2"/><rect x="12" y="12" width="24" height="24" fill="none" stroke="#8a8a93" stroke-width="2"/><rect x="20" y="20" width="8" height="8" fill="#f2c14e"/></svg>
    <span class="name">ArmBench</span>
    <span class="url">aariv.xyz/armbench</span>
  </div>
</main>
</body>
</html>`;

/* ---------- PNG codec (8 bit RGB and RGBA, no interlacing) ---------- */

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat = [];
  for (let offset = 8; offset + 12 <= buf.length;) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (crc32(buf.subarray(offset + 4, offset + 8 + length)) !== buf.readUInt32BE(offset + 8 + length)) {
      throw new Error(`corrupt ${type} chunk`);
    }
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const depth = data[8];
      const colorType = data[9];
      if (depth !== 8 || (colorType !== 2 && colorType !== 6)) throw new Error(`unsupported PNG format: depth ${depth}, type ${colorType}`);
      if (data[10] !== 0 || data[11] !== 0 || data[12] !== 0) throw new Error('unsupported PNG compression, filter or interlace');
      channels = colorType === 2 ? 3 : 4;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  let pos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const row = pixels.subarray(y * stride, (y + 1) * stride);
    const prior = y ? pixels.subarray((y - 1) * stride, y * stride) : null;
    raw.copy(row, 0, pos, pos + stride);
    pos += stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? row[x - channels] : 0;
      const up = prior ? prior[x] : 0;
      const corner = prior && x >= channels ? prior[x - channels] : 0;
      if (filter === 1) row[x] = (row[x] + left) & 0xff;
      else if (filter === 2) row[x] = (row[x] + up) & 0xff;
      else if (filter === 3) row[x] = (row[x] + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) row[x] = (row[x] + paeth(left, up, corner)) & 0xff;
      else if (filter !== 0) throw new Error(`unsupported PNG filter ${filter}`);
    }
  }
  return { width, height, channels, pixels };
}

function encodePng({ width, height, channels, pixels }) {
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 3 ? 2 : 6;
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* Averages each SCALE x SCALE block. Colors are weighted by alpha so transparent edges stay clean. */
function downsample(image) {
  const { channels, pixels } = image;
  const width = image.width / SCALE;
  const height = image.height / SCALE;
  const opaque = channels === 3 || !pixels.some((v, i) => i % 4 === 3 && v !== 255);
  const outChannels = opaque ? 3 : 4;
  const out = Buffer.alloc(width * height * outChannels);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let dy = 0; dy < SCALE; dy += 1) {
        for (let dx = 0; dx < SCALE; dx += 1) {
          const i = ((y * SCALE + dy) * image.width + x * SCALE + dx) * channels;
          const alpha = channels === 4 ? pixels[i + 3] : 255;
          r += pixels[i] * alpha;
          g += pixels[i + 1] * alpha;
          b += pixels[i + 2] * alpha;
          a += alpha;
        }
      }
      const o = (y * width + x) * outChannels;
      out[o] = Math.round(r / a);
      out[o + 1] = Math.round(g / a);
      out[o + 2] = Math.round(b / a);
      if (outChannels === 4) out[o + 3] = Math.round(a / (SCALE * SCALE));
    }
  }
  return { width, height, channels: outChannels, pixels: out };
}

/* ---------- Capture ---------- */

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome not found; set CHROME_PATH to a Chrome or Chromium binary');
  return found;
}

function serveCard(html) {
  const body = Buffer.from(html, 'utf8');
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-length': body.length });
    res.end(body);
  });
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolvePromise({ server, url: `http://127.0.0.1:${server.address().port}/` }));
  });
}

let activeChrome = null;

function capture(url, workDir) {
  const shot = join(workDir, 'capture.png');
  const args = [
    '--headless=new',
    `--user-data-dir=${join(workDir, 'profile')}`,
    `--screenshot=${shot}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    `--force-device-scale-factor=${SCALE}`,
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--metrics-recording-only',
    '--mute-audio',
    '--lang=en-US',
    '--virtual-time-budget=2000',
    '--run-all-compositor-stages-before-draw',
    url,
  ];
  return new Promise((resolvePromise, reject) => {
    const chrome = spawn(findChrome(), args, { stdio: 'ignore' });
    activeChrome = chrome;
    const timer = setTimeout(() => {
      chrome.kill('SIGKILL');
      reject(new Error('Chrome capture timed out'));
    }, 60000);
    chrome.once('error', (err) => {
      clearTimeout(timer);
      if (activeChrome === chrome) activeChrome = null;
      reject(err);
    });
    chrome.once('exit', (code) => {
      clearTimeout(timer);
      if (activeChrome === chrome) activeChrome = null;
      if (code === 0 && existsSync(shot)) resolvePromise(readFileSync(shot));
      else reject(new Error(`Chrome capture failed (exit ${code})`));
    });
  });
}

async function main() {
  const workDir = mkdtempSync(join(tmpdir(), 'og-preview-'));
  let handle = null;
  try {
    handle = await serveCard(CARD);
    const shot = await capture(handle.url, workDir);
    const image = decodePng(shot);
    if (image.width !== WIDTH * SCALE || image.height !== HEIGHT * SCALE) {
      throw new Error(`captured ${image.width}x${image.height}, expected ${WIDTH * SCALE}x${HEIGHT * SCALE}`);
    }
    const png = encodePng(downsample(image));
    mkdirSync(dirname(OUTPUT), { recursive: true });
    writeFileSync(OUTPUT, png);
    console.log(`${OUTPUT} ${WIDTH}x${HEIGHT} ${png.length} bytes sha256 ${createHash('sha256').update(png).digest('hex')}`);
  } finally {
    if (handle) {
      handle.server.closeAllConnections();
      await new Promise((done) => handle.server.close(done));
    }
    rmSync(workDir, { recursive: true, force: true });
  }
}

let shuttingDown = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (activeChrome) activeChrome.kill('SIGTERM');
    process.exitCode = 130;
  });
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = shuttingDown ? 130 : 1;
});
