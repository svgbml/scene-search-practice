// node look.js    (needs Playwright, which is not part of the tool)
// Plays scenes in the finished program in a real browser and saves pictures in shots/.
// Fails on an error in the program, a refused connection, a page that is wider than the screen or a wrong score.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
(async () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const browser = await chromium.launch(), problems = [];
  const views = [['nl-NL', 'light', 1360, 850, false, ['W1-0001', 'K2-0002', 'H3-0003', 'G3-0004']], ['en-GB', 'dark', 1360, 850, false, ['H2-0005']], ['nl-NL', 'dark', 390, 844, true, ['W3-0006']], ['en-GB', 'light', 390, 844, true, ['K1-0007']], ['nl-NL', 'light', 1000, 760, false, ['G2-0008']]];
  await Promise.allSettled(views.map(async ([locale, colorScheme, width, height, touch, codes]) => {
    const name = `${locale.slice(0, 2)}-${colorScheme}-${width}`, check = (ok, why) => { if (!ok) problems.push(`${name}: ${why}`); };
    const context = await browser.newContext({ locale, colorScheme, viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1.5 });
    await context.route(/^https?:/, (r) => r.abort()); // no real requests during a test
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) problems.push(`${name}: ${m.text()}`); });
    await page.goto(`file://${__dirname}/dist/${TOOL.file}`);
    const shot = async (part, fullPage = false) => {
      const over = await page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, document.getElementById('panel').scrollWidth - document.getElementById('panel').clientWidth));
      check(over <= 0, `${part}: ${over} px too wide`);
      await page.screenshot({ path: `${__dirname}/shots/${name}-${part}.png`, fullPage });
    };
    const at = (p) => page.evaluate((q) => { const r = new DOMPoint(q.x, q.y).matrixTransform(document.getElementById('plan').getScreenCTM()); return [r.x, r.y]; }, p);
    const act = () => page.locator('#task .act').last().click();
    for (const code of codes) {
      await page.fill('#code', code); await page.press('#code', 'Enter');
      check(await page.inputValue('#code') === code, `${code} did not open`);
      const { traces, things, types } = await page.evaluate(() => ({ traces: ex.traces, things: ex.things, types: Object.fromEntries(Object.entries(Scene.TYPES)) }));
      const mark = async (p) => {
        const light = types[p.type]?.light ?? 'white';
        await page.locator(`#lights label:has([value=${light}])`).click();
        await page.evaluate(() => document.getElementById('plan').scrollIntoView({ block: 'nearest' }));
        const [x, y] = await at(p);
        if (touch) { await page.touchscreen.tap(x, y); await page.locator('#place').click(); } else { await page.mouse.move(x - 30, y); await page.mouse.move(x, y, { steps: 3 }); await page.mouse.click(x, y); }
      };
      const skip = code[1] === '3' ? 1 : 0; // on level 3 one trace is missed at first
      for (const [i, p] of traces.slice(skip).entries()) {
        await mark(p);
        if (i === 2 || types[p.type].light) { const [x, y] = await at(p); if (touch) await page.touchscreen.tap(x, y); await shot(`${code}-1-${types[p.type].light ?? 'white'}`); }
      }
      if (skip) await mark(things[0]);
      check(await page.locator('#plan .marker').count() === traces.length - skip + skip, `${code}: markers are missing`);
      await act();
      await shot(`${code}-1-checked`);
      check(await page.locator('#task .lost').count() === skip, `${code}: the ordinary thing was not reported`);
      if (skip && !touch) { // search again
        await page.locator('#task .row button').nth(1).click();
        await mark(traces[0]);
        await act();
        check(await page.locator('#task .lost').count() === 0 && await page.locator('#task .got').count() === traces.length, `${code}: the second search went wrong`);
      }
      await act();
      const pair = await page.evaluate(() => { for (const [i, a] of ex.points.entries()) for (const [j, b] of ex.points.entries()) if (i < j && Scene.measure(ex.traces[s.target], a, b).result === 'good') return [i, j]; });
      for (const i of pair) { const [x, y] = await at(await page.evaluate((k) => { const p = ex.points[k]; return { x: Math.max(3, Math.min(W - 3, p.x)), y: Math.max(3, Math.min(H - 3, p.y)) }; }, i)); await page.mouse.click(x, y); }
      await act();
      check(await page.locator('#task .good').count() === 1, `${code}: a good measurement was not accepted`);
      await shot(`${code}-2`);
      await act();
      const sequence = await page.evaluate(() => [...s.found].sort((a, b) => Scene.TYPES[ex.traces[a].type].rank - Scene.TYPES[ex.traces[b].type].rank).map((i) => s.found.indexOf(i) + 1));
      for (const n of sequence) await page.locator('#task .chips').first().locator('button', { has: page.locator(`.plate:text-is("${n}")`) }).click();
      await shot(`${code}-3`);
      await act();
      check(await page.locator('#task .good').count() === 1, `${code}: a right order was not accepted`);
      await shot(`${code}-3-done`, true);
      await act();
      for (let i = 0; i < sequence.length; i++) {
        const [how, pack, wrong] = await page.evaluate(() => { const T = Scene.TYPES[ex.traces[s.row[s.at]].type]; return [Scene.HOW.indexOf(T.how[0]), Scene.PACK.indexOf(T.pack[0]), Scene.HOW.findIndex((k) => !T.how.includes(k))]; });
        await page.locator('#task .answers').first().locator('button').nth(i === 1 ? wrong : how).click();
        await page.locator('#task .answers').nth(1).locator('button').nth(pack).click();
        if (i < 2) await shot(`${code}-4-${i}`, touch);
        await act();
      }
      await shot(`${code}-5`, true);
      const rows = await page.locator('#task .score td').allTextContents();
      check(rows.some((x) => x.startsWith(`${sequence.length - 1} `)), `${code}: the one mistake is not in the report: ${rows}`);
      check(await page.locator('#plan .miss').count() === (skip && touch ? 1 : 0), `${code}: missed traces in the plan`);
    }
    // The keyboard, a wrong code and the help.
    await page.fill('#code', 'W1-0001'); await page.press('#code', 'Enter');
    await page.focus('#plan'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
    check(await page.locator('#plan .marker').count() === 1, 'keyboard: no marker');
    await page.keyboard.press('Enter');
    check(await page.locator('#plan .marker').count() === 0, 'keyboard: the marker stayed');
    await page.selectOption('#pattern', 'spiral'); await shot('pattern');
    await page.fill('#code', 'X9'); await page.press('#code', 'Enter');
    check((await page.locator('#status').textContent()).includes('W2-4821'), 'no message for a bad code');
    await page.click('#help');
    await shot('help');
    check(await page.locator('#results tr').count() === 5, 'results are missing');
    await context.close();
  })).then((all) => all.forEach((r) => r.reason && problems.push(r.reason.message)));
  await browser.close();
  console.log(problems.length ? problems.join('\n') : 'No problems. Now look at the pictures in shots/.');
  process.exitCode = problems.length ? 1 : 0;
})();
