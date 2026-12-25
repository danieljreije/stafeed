import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
export { sleep };
export async function launch(w, h, dpr, mobile, profile, port) {
  const proc = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', ...(dpr > 1 ? ['--force-device-scale-factor=' + dpr] : []), `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 60 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(), on = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const p = wait.get(d.id); wait.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else on[d.method]?.(d.params); };
  const send = (method, params = {}) => new Promise((a, b) => { wait.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval'); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr > 1 ? 0 : dpr, mobile });
  return { send, ev, on, close: async () => { try { await send('Browser.close'); } catch {} proc.kill(); } };
}
