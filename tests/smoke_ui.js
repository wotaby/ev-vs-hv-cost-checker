// 390px mobile smoke test. Usage: node tests/smoke_ui.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  const fail = [];
  const t = async s => (await p.textContent(s)) || '';
  if (!(await t('#winner')).includes('ガソリン車')) fail.push('default winner should be ガソリン車');
  if (await p.evaluate(() => document.documentElement.scrollWidth > 390)) fail.push('horizontal overflow at 390px');
  await p.fill('#homeChargeRatio', '0');
  if (!(await t('#alerts')).includes('燃料単価逆転')) fail.push('fuel reversal alert missing');
  await p.fill('#years', '3'); await p.check('#cevActive');
  if (!(await t('#alerts')).includes('保有義務')) fail.push('clawback alert missing');
  await p.selectOption('#preset', 'compact_kei');
  if ((await p.inputValue('#evPrice')) !== '2600000') fail.push('preset not applied');
  await p.reload(); if ((await p.inputValue('#evPrice')) !== '2600000') fail.push('localStorage not persisted');
  await p.click('#reset'); if ((await p.inputValue('#evPrice')) !== '4800000') fail.push('reset failed');
  await p.fill('#annualKm', '0'); if (!(await t('#perkm')).includes('0')) fail.push('zero km render');
  await p.click('#copy'); await p.waitForTimeout(300);
  if (!(await t('#copied')).length) fail.push('copy feedback missing');
  if (errs.length) fail.push('console errors: ' + errs.join(' | '));
  await b.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS smoke_ui'); process.exit(fail.length ? 1 : 0);
})();
