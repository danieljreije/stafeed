// Renders video.html to ../adfeed-skip-ad.mp4 with music.flac. Run: node render.mjs [second ...]  (seconds = only save those stills)
import { launch } from './cdp.mjs';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createServer } from 'node:http';
process.chdir(import.meta.dirname);
const FPS = 30, LEN = 22.1, stills = process.argv.slice(2).map(Number);
fs.mkdirSync('frames', { recursive: true });
for (const c of ['cat', 'mini', 'lamp']) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${c}.mp4`, '-q:v', '2', `frames/${c}%03d.jpg`]);
const srv = createServer((q, r) => fs.readFile('.' + path.posix.normalize(q.url), (e, d) => { r.writeHead(e ? 404 : 200, q.url.endsWith('html') ? { 'content-type': 'text/html' } : {}); r.end(d); })).listen(8740, '127.0.0.1');
const b = await launch(1080, 1350, 1, false, fs.mkdtempSync(path.join(os.tmpdir(), 'adfeed-')), 9340);
const loaded = new Promise(r => b.on['Page.loadEventFired'] = r);
await b.send('Page.navigate', { url: 'http://127.0.0.1:8740/video.html' }); await loaded; await b.ev('ready.then(()=>1)');
const shot = async (t, format) => { await b.ev(`(render(${t}),${t}>=11&&${t}<18.7?document.querySelector("#foot").decode():0)`); return Buffer.from((await b.send('Page.captureScreenshot', { format, ...(format === 'jpeg' && { quality: 97 }) })).data, 'base64'); };
if (stills.length) for (const t of stills) fs.writeFileSync(`still-${t}.png`, await shot(t, 'png'));
else {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-i', '-', '-i', 'music.flac', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '../adfeed-skip-ad.mp4'].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < FPS * LEN; i++) if (!ff.stdin.write(await shot(i / FPS, 'jpeg'))) await new Promise(r => ff.stdin.once('drain', r));
  ff.stdin.end(); const code = await new Promise(r => ff.on('close', r)); if (code) throw new Error('ffmpeg ' + code);
}
await b.close(); srv.close(); process.exit(0);
