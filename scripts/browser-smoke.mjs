import { spawn } from 'node:child_process';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const browserPath = process.env.CHROME_PATH || 'C:/Users/nik-r/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe';
const output = resolve('output/flight-checks');
await mkdir(output, { recursive: true });
const browser = spawn(browserPath, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=9223', `--user-data-dir=${resolve('output/browser-profile')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  let tabs;
  for (let i = 0; i < 60; i++) {
    try { tabs = await (await fetch('http://127.0.0.1:9223/json')).json(); if (tabs.length) break; } catch {}
    await pause(200);
  }
  assert(tabs?.length, 'Browser debug endpoint unavailable');
  const tab = tabs.find(tab => tab.type === 'page');
  socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  let serial = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) { const job = pending.get(message.id); pending.delete(message.id); message.error ? job?.reject(message.error) : job?.resolve(message.result); }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++serial; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const shot = async name => { const { data } = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(resolve(output, `${name}.png`), Buffer.from(data, 'base64')); };
  const go = async index => { await evaluate(`window.scrollTo({top:document.querySelectorAll('.page')[${index}].offsetTop,behavior:'instant'})`); await pause(180); };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/' });
  for (let i = 0; i < 80; i++) { if (await evaluate('Boolean(window.__mcm?.ready)')) break; await pause(100); }
  assert.equal(await evaluate('window.__mcm?.ready'), true, 'Scene must load');
  assert.equal(await evaluate('document.querySelectorAll("[data-group]").length'), 4, 'Four whole material groups');
  assert.equal(await evaluate('document.querySelectorAll(".page").length'), 6, 'Six screens, no per-product pagination');
  assert.equal(await evaluate('document.querySelectorAll(".catalog-card").length'), 23, 'All 23 products represented');
  assert.deepEqual(await readFile('assets/metal-atlas.png'), await readFile('output/imagegen/pallet-concept-10-diagonal-ingots.png'), 'Original product raster is byte-for-byte unchanged');
  await go(1);
  const productLinks = await evaluate('[...document.querySelectorAll(".catalog-card a")].map(a=>a.href)');
  assert.equal(new Set(productLinks).size, 23, '23 unique catalog URLs');
  for (const url of productLinks) {
    const response = await fetch(url);
    assert.equal(response.status, 200, url);
    assert.match(await response.text(), /<h1>[^<]+<\/h1>/);
  }
  assert.equal(await evaluate('document.querySelectorAll("[data-animation-mode],.animation-switch").length'), 0, 'No animation switch');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("[data-group=brass]")).opacity'), '0', 'No products floating above pallet');
  const sourceCenters = await evaluate('[...document.querySelectorAll("#brass .catalog-picture svg")].map(el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})');
  const flightPallet = await evaluate('document.querySelector("[data-sprite=pallet]").getBoundingClientRect().toJSON()');
  await shot('flight-desktop-01-before');
  await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 600, y: 400, deltaY: 180, deltaX: 0 });
  await pause(280);
  assert.equal(await evaluate('window.__mcm.flying'), true, 'Transfer starts on wheel');
  assert.equal(await evaluate('window.__mcm.page'), 1, 'Catalog remains on screen during flight');
  assert.equal(await evaluate('document.querySelectorAll(".flight-item").length'), 6, 'All six nomenclature items fly together');
  assert.equal(await evaluate('document.querySelectorAll("#brass .is-in-flight").length'), 6, 'Source images depart from cards');
  const origins = await evaluate('[...document.querySelectorAll(".flight-item")].map(el=>[+el.dataset.startX,+el.dataset.startY])');
  assert.deepEqual(origins, sourceCenters, 'Each flight originates at its own catalog image');
  assert.equal(await evaluate('[...document.querySelectorAll(".flight-item")].every(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return Math.abs(m.a-m.d)<.0001&&m.b===0&&m.c===0})'), true, 'Uniform scaling only, no rotation or distortion');
  assert.equal(await evaluate('[...document.querySelectorAll(".flight-item")].every(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,sx=+el.dataset.startX,sy=+el.dataset.startY,ex=+el.dataset.endX,ey=+el.dataset.endY,t=(x-sx)/(ex-sx);return x>sx&&x<ex&&y<sy+(ey-sy)*t-10})'), true, 'All items move left to right along raised arcs');
  await shot('flight-desktop-02-in-air');
  await pause(1900);
  assert.equal(await evaluate('window.__mcm.page'), 2, 'Next material opens after landing');
  assert.equal(await evaluate('window.__mcm.completed'), 1);
  assert.equal(await evaluate('document.querySelectorAll(".flight-item,.is-in-flight").length'), 0, 'No stale flight images or hidden cards');
  assert.deepEqual(await evaluate('document.querySelector("[data-sprite=pallet]").getBoundingClientRect().toJSON()'), flightPallet, 'Pallet stays stationary during catalog transfer');
  await shot('flight-desktop-03-landed');

  await go(3);
  await evaluate('document.querySelector("#next").click()');
  await pause(150);
  assert.equal(await evaluate('document.querySelectorAll(".flight-item").length'), 5, 'Copper flight excludes ingot');
  await pause(2100);

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await pause(200);
  await go(1);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: 420 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 190, y: 310 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pause(300);
  assert.equal(await evaluate('window.__mcm.flying'), true, 'Swipe triggers catalog flight on mobile');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  await shot('flight-mobile-in-air');
  await pause(2000);
  assert.equal(await evaluate('window.__mcm.page'), 2);
  await shot('flight-mobile-landed');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate('document.querySelector("#next").click()');
  await pause(150);
  assert.equal(await evaluate('window.__mcm.page'), 3, 'Reduced motion skips flight');
  assert.equal(await evaluate('document.querySelectorAll(".flight-item").length'), 0);
  for (const [width, height] of [[320,568], [375,667], [390,640], [430,740], [430,932], [600,700], [844,390]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await pause(220);
    for (let index = 0; index < 6; index++) {
      await go(index);
      const bounds = await evaluate(`(() => {
        const copy = document.querySelectorAll('.page-copy')[${index}].getBoundingClientRect();
        const scene = document.querySelector('.scene-area').getBoundingClientRect();
        const nav = document.querySelector('.material-nav').getBoundingClientRect();
        return {copy:copy.toJSON(),scene:scene.toJSON(),nav:nav.toJSON(),horizontal:document.documentElement.scrollWidth<=innerWidth};
      })()`);
      assert.equal(bounds.horizontal, true, `No horizontal overflow ${width}x${height} page ${index}`);
      assert(bounds.scene.width > 80, `Pallet remains visible at ${width}x${height}`);
      if (width <= 700) {
        assert(bounds.scene.top >= bounds.copy.bottom + 5, `Scene overlaps content at ${width}x${height} page ${index}: ${JSON.stringify(bounds)}`);
        assert(bounds.scene.bottom <= bounds.nav.top, `Scene overlaps material navigation at ${width}x${height}`);
      } else {
        assert(bounds.scene.left >= bounds.copy.right, `Landscape scene overlaps content at ${width}x${height}`);
      }
      if (index === 1) await shot(`mobile-layout-${width}x${height}`);
    }
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/catalog/latun/prutok/' });
  await pause(500);
  assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Латунный пруток');
  assert.equal(await evaluate('document.querySelectorAll("form,.request-list").length'), 0, 'Catalog contains only reference information');
  await shot('catalog-product-mobile');
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/catalog/bronza/prutok/' });
  await pause(500);
  assert.equal(await evaluate('document.querySelectorAll(".parameter-table").length >= 2'), true, 'Specifications and grade tables remain');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  await pause(200);
  await shot('catalog-product-desktop');
  assert.deepEqual(errors, [], 'No browser runtime errors');
  console.log(JSON.stringify({ passed: true, groups: 4, screens: 6, checks: ['catalog origins', 'simultaneous individual flights', 'left-to-right arcs', 'proportions preserved', 'stationary pallet', 'navigation after landing', 'copper inventory', 'mobile swipe', 'reduced motion', 'no runtime errors'], screenshots: output }, null, 2));
} finally {
  socket?.close();
  browser.kill();
}
