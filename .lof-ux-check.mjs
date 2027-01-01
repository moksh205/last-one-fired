import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { preview } from 'vite';

const require = createRequire(join(process.env.TEMP, 'lof-browser-check/package.json'));
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const balance = process.argv.includes('--balance'), port = balance ? 5195 : 5197;
const site = await preview({ preview: { host: '127.0.0.1', port, strictPort: true } });
if (!balance) PeerServer({ host: '127.0.0.1', port: 5198, path: '/' });
const url = `http://127.0.0.1:${port}/#dev`;
const problems = [];
const pageErrors = [];
let browser;

async function check(label, exercise) {
  try {
    await exercise();
    console.log(`PASS ${label}`);
  } catch (error) {
    problems.push(label);
    console.error(`FAIL ${label}`, error);
  }
}

async function pageFor(name, mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 568 } : { width: 900, height: 530 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  page.setDefaultTimeout(22000);
  page.on('pageerror', error => pageErrors.push(`${name}: ${error.message}`));
  await page.addInitScript(name => {
    if (!localStorage.getItem('lof1')) localStorage.setItem('lof1', JSON.stringify({ name, sound: false, gfx: 'low', hat: 0, xp: 118, coins: 500 }));
    window.__lofPeer = { host: '127.0.0.1', port: 5198, path: '/', secure: false, config: { iceServers: [] } };
  }, name);
  await page.goto(url);
  await page.waitForFunction(() => !!window.__lof);
  return page;
}

try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  if (balance) {
    const page = await pageFor('Race simulation');
    for (const [kind, seed] of [['race', 923], ['race', 16973], ['hill', 923], ['hill', 16973]]) {
      const outcome = await page.evaluate(({ kind, seed }) => {
        const { G, match } = __lof;
        const seats = [{ o: 'classic', h: 0, k: 0 }, ...Array.from({ length: 7 }, (_, b) => ({ b, o: '' }))];
        match.begin({ kind, place: 'office', seed, seats, cup: { n: 1, kinds: [kind, 'floor', 'brawl'], keep: [4, 2], out: {}, seats } });
        G.auto = true;
        G.state = 'play';
        for (let i = 0; i < 7260 && G.state === 'play'; i++) match.tick(1 / 60);
        G.auto = false;
        const result = { kind, seed, finished: G.finished, seconds: Math.round(G.t) };
        match.openMenu();
        return result;
      }, { kind, seed });
      console.log('AI qualifier simulation', outcome);
    }
    await page.context().close();
  } else {
  await check('All 15 modes load and can be paused, resumed, and exited from the built game', async () => {
    const page = await pageFor('Mode sweep');
    await page.clock.setFixedTime(new Date(1970, 0, 4, 12));
    try {
      const modes = await page.evaluate(() => Object.keys(__lof.RULES).concat('cup'));
      assert.equal(modes.length, 15);
      for (const mode of modes) {
        await page.locator('#modeButton').click();
        await page.locator(`#modes button.mode:has(img[src$="/${mode}.jpg"])`).click();
        await page.locator('#play').click();
        await page.waitForFunction(kind => __lof.getUi().screen === 'hud' && (kind === 'cup' ? !!__lof.G.cup : __lof.G.kind === kind), mode);
        // Advance the countdown so that each mode runs its normal active update loop.
        await page.evaluate(() => { __lof.G.clock = .001; __lof.match.tick(1 / 60); });
        await page.waitForFunction(() => __lof.G.state === 'play');
        if (mode === 'squad') await page.locator('#gearShop').getByRole('button', { name: 'Menu' }).click();
        else await page.locator('#pause').click();
        await page.getByRole('dialog', { name: 'Paused' }).waitFor();
        await page.locator('#resume').click();
        if (mode === 'hero' || mode === 'gold') {
          await page.locator('#radar').click();
          await page.getByRole('dialog', { name: 'City map' }).waitFor();
          await page.getByRole('button', { name: 'Close', exact: true }).click();
        }
        if (mode === 'squad') await page.locator('#gearShop').getByRole('button', { name: 'Menu' }).click();
        else await page.locator('#pause').click();
        await page.locator('#quit').click();
        await page.locator('#play').waitFor();
        console.log(`  ${mode}`);
      }
      await page.locator('#missionsButton').click();
      await page.locator('#dailyPlay').click();
      await page.waitForFunction(() => __lof.getUi().screen === 'hud' && __lof.G.assignment);
      assert.equal(await page.evaluate(() => __lof.save.kind), 'cup');
    } finally { await page.context().close(); }
  });

  await check('Small phone touch scrolling, offline cold reload, loss results, and unlocks', async () => {
    const phone = await pageFor('Phone', true);
    try {
      await phone.waitForFunction(() => !document.getElementById('app').classList.contains('side'));
      const box = await phone.locator('#play').boundingBox();
      assert.ok(box.y + box.height <= 568, 'Play solo is below the initial phone viewport');
      await phone.locator('#characters').tap();
      const list = await phone.locator('#goods').boundingBox();
      const cdp = await phone.context().newCDPSession(phone);
      const x = Math.round(list.x + list.width / 2), y = Math.round(list.y + list.height * .8);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let offset = 20; offset <= 120; offset += 20) await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x, y: y - offset }]
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await phone.waitForFunction(() => document.querySelector('#goods').scrollTop > 20);
      await phone.locator('#shopBack').tap();
      await phone.locator('#installButton').tap();
      await phone.getByText('Ready for offline solo play').waitFor();
      await phone.getByRole('button', { name: 'Done' }).tap();
      await phone.waitForFunction(() => !!navigator.serviceWorker.controller);
      const memo = await phone.evaluate(() => caches.match(new URL('modes/inbox.jpg', location.href).href).then(Boolean));
      assert.equal(memo, true);
      await phone.context().setOffline(true);
      await phone.reload();
      await phone.waitForFunction(() => !!window.__lof);
      assert.equal(await phone.locator('#friends').isDisabled(), true);
      await phone.locator('#play').tap();
      await phone.waitForFunction(() => document.getElementById('app').classList.contains('side'));
      assert.equal(await phone.locator('#pad').isVisible(), true);
      await phone.evaluate(() => {
        const { G, S, match } = __lof;
        G.state = 'play'; match.fired(S.me); G.wait = .01;
      });
      await phone.getByRole('heading', { name: '8th place' }).waitFor();
      await phone.getByText('Unlocked Party hat').waitFor();
      assert.equal(await phone.evaluate(() => __lof.save.hat), 0);
      await phone.waitForFunction(() => !document.getElementById('app').classList.contains('side'));
    } finally { await phone.context().close(); }
  });

  await check('Full Shift carries only qualifiers through its Inbox Panic semifinal', async () => {
    const page = await pageFor('Full Shift');
    await page.clock.setFixedTime(new Date(1970, 0, 4, 12));
    try {
      await page.locator('#modeButton').click();
      await page.getByRole('button', { name: /Full Shift · Deadline Dash/ }).click();
      await page.locator('#play').click();
      await page.waitForFunction(() => __lof.G.cup?.n === 1);
      await page.evaluate(() => {
        const { G, S, match, world } = __lof;
        G.state = 'play';
        S.all.slice(0, 4).forEach(fighter => { fighter.pos.y = world.course.stops.at(-1).y; fighter.pos.z = world.course.finish - 1; });
        match.tick(1 / 60); G.wait = .01;
      });
      await page.getByText('4 of 8 qualified.').waitFor();
      await page.evaluate(() => { __lof.G.wait = .01; });
      await page.waitForFunction(() => __lof.G.cup?.n === 2 && __lof.G.kind === 'inbox');
      assert.equal(await page.evaluate(() => __lof.S.all.filter(fighter => !fighter.empty).length), 4);
      await page.evaluate(() => {
        const { G, S, match } = __lof;
        G.state = 'play'; G.t = 55.99;
        S.me.kills = 2; S.all[1].kills = 1;
        match.tick(1 / 60); G.wait = .01;
      });
      await page.getByText('2 of 4 qualified.').waitFor();
      await page.evaluate(() => { __lof.G.wait = .01; });
      await page.waitForFunction(() => __lof.G.cup?.n === 3 && __lof.G.kind === 'duck');
      assert.deepEqual(await page.evaluate(() => __lof.S.all.flatMap((fighter, index) => fighter.empty ? [] : [index])), [0, 1]);
    } finally { await page.context().close(); }
  });

  await check('Two-player room, authoritative Inbox Panic score, and host handover', async () => {
    const host = await pageFor('Host', true), guest = await pageFor('Guest');
    try {
      await host.locator('#modeButton').click();
      await host.locator('#modes button.mode:has(img[src$="/inbox.jpg"])').click();
      await host.locator('#friends').tap();
      await host.locator('#make').tap();
      await host.locator('#code').waitFor();
      const code = await host.locator('#code').textContent();
      await guest.locator('#friends').click();
      await guest.locator('#roomCode').fill(code);
      await guest.locator('#joinRoom').click();
      await host.getByText('2 of 8 people').waitFor();
      await host.locator('#start').tap();
      await guest.waitForFunction(() => __lof.NET.live && __lof.G.kind === 'inbox');
      await host.waitForFunction(() => __lof.G.state === 'play');
      await host.evaluate(() => {
        const { G, S, RULES } = __lof, f = S.all[1];
        G.inbox.restock[0] = 0; f.pos.set(-9, 0, 0);
        RULES.inbox.tick(.016);
        const [x, z] = [[-8.5, -5.8], [8.5, -5.8], [8.5, 5.8], [-8.5, 5.8]][G.seed % 4];
        f.pos.set(x, 0, z); RULES.inbox.tick(.016);
      });
      await guest.waitForFunction(() => __lof.S.me.kills === 1 && __lof.getUi().info?.score === 1);
      await host.locator('#pause').tap();
      await host.locator('#quit').tap();
      await guest.waitForFunction(() => __lof.NET.role === 'host' && __lof.NET.live, null, { timeout: 35000 });
      assert.equal(await guest.evaluate(() => __lof.NET.code), code);
      assert.equal(await guest.evaluate(() => __lof.S.me.kills), 1);
    } finally { await host.context().close(); await guest.context().close(); }
  });
  }
  assert.deepEqual(pageErrors, []);
  assert.equal(problems.length, 0, problems.join(', '));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  site.httpServer.close();
  process.exit(process.exitCode);
}
