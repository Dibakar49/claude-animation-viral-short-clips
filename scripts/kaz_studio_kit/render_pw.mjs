#!/usr/bin/env node
/**
 * Local Playwright + /usr/bin/google-chrome renderer for kaz_studio_kit templates
 * (map_route & kurzgesagt). Supports `--snap t1,t2` and MP4 streaming via ffmpeg.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(import.meta.url);
const pwPath = [
  path.join(here, 'node_modules', 'playwright'),
  path.join(here, '..', 'kaz_map', 'node_modules', 'playwright'),
].find((p) => fs.existsSync(p));
if (!pwPath) {
  console.error('Playwright not found in kaz_studio_kit or kaz_map node_modules');
  process.exit(1);
}
const { chromium } = req(pwPath);

const args = process.argv.slice(2);
const flag = (n, d) => {
  const i = args.indexOf('--' + n);
  return i < 0 ? d : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true;
};

const workDir = path.resolve(args[0]);
const outPath = flag('out', path.join(workDir, 'out.mp4'));
const dur = +flag('dur', '4.0');
const fps = +flag('fps', '30');
const w = +flag('w', '1080');
const h = +flag('h', '1920');
const snapStr = flag('snap', null);
const noCaptions = !!flag('no-captions', false);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const srv = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = path.join(workDir, rel);
  if (!file.startsWith(workDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(r);
});

await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;

const chrome =
  process.env.CHROME_PATH ||
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const browser = await chromium.launch({
  ...(chrome ? { executablePath: chrome } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
await page.evaluate(async (hideCap) => {
  if (document.fonts) await document.fonts.ready;
  if (hideCap) {
    const st = document.createElement('style');
    st.textContent = '.cap, #c1, #c2, #c3, [id^="cap"] { opacity: 0 !important; visibility: hidden !important; }';
    document.head.appendChild(st);
  }
}, noCaptions);

const seek = (t) =>
  page.evaluate(async (sec) => {
    window.__hfThreeTime = sec;
    if (window.__timelines && window.__timelines.main) window.__timelines.main.seek(sec, false);
    window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: sec } }));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, t);

if (snapStr) {
  const snapDir = path.join(workDir, 'snapshots');
  fs.mkdirSync(snapDir, { recursive: true });
  const times = String(snapStr)
    .split(',')
    .map(Number)
    .filter((x) => !Number.isNaN(x));
  for (let i = 0; i < times.length; i++) {
    await seek(times[i]);
    await page.screenshot({ path: path.join(snapDir, `frame-${String(i).padStart(3, '0')}.png`), type: 'png' });
  }
} else {
  const frames = Math.round(dur * fps);
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  await new Promise((res, rej) => {
    const ff = spawn(
      'ffmpeg',
      ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', outPath],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`))));
    (async () => {
      for (let f = 0; f < frames; f++) {
        await seek(f / fps);
        const buf = await page.screenshot({ type: 'jpeg', quality: 92, animations: 'disabled' });
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      }
      ff.stdin.end();
    })().catch(rej);
  });
}

await browser.close();
srv.close();
