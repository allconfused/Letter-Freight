import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createGameServer } from '../serve.ts';

const server = createGameServer().listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(join(tmpdir(), 'freight-chrome-'));
const executable = process.env.CHROME_PATH ?? (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  : 'google-chrome');
const browser = spawn(executable, [
  '--headless', '--disable-gpu', '--disable-background-networking', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  'about:blank',
], { windowsHide: true, stdio: 'ignore' });
const browserExit = new Promise(resolve => {
  browser.once('exit', resolve);
  browser.once('error', resolve);
});
let socket;
let targetSession;
let sequence = 0;
const pending = new Map();
const requests = [];
const failures = [];

async function debugPort() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const info = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    if (info) return info.split(/\r?\n/)[0];
    await delay(100);
  }
  throw new Error('Chrome DevTools port did not open');
}

function call(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Chrome timed out on ${method}`));
    }, 8000);
    pending.set(id, ({ error, result }) => {
      clearTimeout(timeout);
      if (error) reject(new Error(error.message));
      else resolve(result);
    });
    socket.send(JSON.stringify({ id, method, params, sessionId: targetSession }));
  });
}

async function evaluate(expression) {
  const reply = await call('Runtime.evaluate', { expression, returnByValue: true });
  assert.equal(reply.exceptionDetails, undefined, JSON.stringify(reply.exceptionDetails));
  return reply.result.value;
}

async function click(selector) {
  const point = await evaluate(`(() => {
    const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  })()`);
  await call('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
  await call('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
}

async function key(keyName) {
  const keys = { Enter: 13, Escape: 27 };
  const info = { key: keyName, windowsVirtualKeyCode: keys[keyName] ?? keyName.charCodeAt(0) };
  await call('Input.dispatchKeyEvent', { type: 'keyDown', ...info });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', ...info });
}

async function read(selector) {
  return evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent.trim()`);
}

async function capture(name) {
  if (!process.argv.includes('--capture')) return;
  await delay(300);
  const { data } = await call('Page.captureScreenshot', { format: 'jpeg', quality: 91 });
  const bytes = Buffer.from(data, 'base64');
  assert.ok(bytes.length <= 262144, `${name} exceeds the screenshot cap`);
  await writeFile(new URL(`../screenshots/${name}`, import.meta.url), bytes);
  console.log(`${name}  ${bytes.length} bytes`);
}

async function selectPair([a, b]) {
  await key(String(a));
  await key(String(b));
}

async function completeRoutes(pairs) {
  for (const pair of pairs) {
    await selectPair(pair);
    await key('Enter');
    assert.equal(await evaluate('document.querySelector(".signal").dataset.tone'), 'success');
    await key('Enter');
  }
}

try {
  const port = await debugPort();
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  socket = new WebSocket(version.webSocketDebuggerUrl);
  await once(socket, 'open');
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
    if (message.method === 'Network.loadingFailed') failures.push(message.params.errorText);
    if (message.method === 'Runtime.exceptionThrown') failures.push(message.params.exceptionDetails.text);
  });
  const { targetInfos } = await call('Target.getTargets');
  const { sessionId } = await call('Target.attachToTarget', {
    targetId: targetInfos.find(target => target.type === 'page').targetId, flatten: true,
  });
  targetSession = sessionId;
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1200, height: 740, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: origin });
  for (let attempt = 0; attempt < 100 && !(await evaluate('Boolean(document.querySelector("#dispatch"))')); attempt += 1) await delay(50);
  assert.equal(await read('h1'), 'Letter Freight');
  assert.equal(await evaluate('document.documentElement.scrollHeight'), 740);
  await click('#help');
  assert.equal(await evaluate('document.querySelector("dialog").open'), true);
  await capture('2-field-manual.jpg');
  await key('Escape');
  assert.equal(await evaluate('document.querySelector("dialog").open'), false);
  await click('#sound');
  assert.equal(await read('#sound'), 'Sound on');
  await click('#sound');
  await click('[data-row="0"][data-slot="0"]');
  await click('[data-row="1"][data-slot="0"]');
  assert.equal(await read('#preview'), 'BOAT / CELL');
  await click('#dispatch');
  assert.match(await read('.signal'), /Clean seal/);
  await key('Enter');
  await completeRoutes([[1, 1]]);
  assert.match(await read('.signal'), /WING carried over/);
  await selectPair([1, 1]);
  assert.equal(await read('#preview'), 'SING / WAND');
  await capture('1-exchange-yard.jpg');
  await key('Escape');
  assert.equal(await read('#preview'), 'WING / SAND');
  await selectPair([3, 3]);
  await key('Enter');
  assert.match(await read('.signal'), /same letter/);
  await click('#hint');
  assert.equal(await evaluate('document.querySelectorAll(".is-hint").length'), 1);
  await key('Escape');
  await completeRoutes([[1, 1], [1, 1], [1, 1]]);
  assert.equal(await read('#report-title'), 'All freight delivered.');
  assert.equal(await read('.tally div:nth-child(2) strong'), '4/5');
  await capture('3-shift-report.jpg');
  await click('#next-shift');
  assert.match(await read('.shift-card'), /Twilight/);
  await completeRoutes([[1, 1], [1, 1], [2, 2], [1, 1], [2, 2]]);
  assert.equal(await read('.tally div:nth-child(2) strong'), '5/5');
  await click('#replay');
  assert.match(await read('#station-title'), /Harbor/);
  assert.match(await read('.shift-card'), /Twilight/);
  await call('Emulation.setDeviceMetricsOverride', { width: 375, height: 740, deviceScaleFactor: 1, mobile: true });
  assert.equal(await evaluate('document.documentElement.scrollWidth'), 375);
  assert.deepEqual(failures, []);
  assert.ok(requests.length >= 6);
  assert.ok(requests.every(url => url.startsWith(origin + '/') || url.startsWith('data:')), requests.join('\n'));
  console.log('Chrome passed both shifts, mouse and keyboard, hints, rejection, carry, replay, and local-only requests.');
} finally {
  socket?.close();
  browser.kill();
  await browserExit;
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }).catch(() => {});
}
