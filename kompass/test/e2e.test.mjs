// Ende-zu-Ende im nachgebildeten iPhone: Einrichtung, Eintragen, Ziele, Sperre, Sicherung, CSP.
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const SHOTS = process.env.SHOTS || '';
const srv = await serve();
const url = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 15 Pro'], acceptDownloads: true });
const page = await ctx.newPage();
page.setDefaultTimeout(6000);
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('request', r => { if (!r.url().startsWith(url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) errors.push('Netzwerk nach außen: ' + r.url()); });
await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => console.error('CSP: ' + e.violatedDirective + ' ' + e.blockedURI)));

let n = 0, fail = 0;
async function t(name, fn) { n++; if (process.env.V) console.log('…', name); try { await fn(); } catch (e) { fail++; console.log('✗', name, '\n ', process.env.V ? e.message.split('\n').slice(0,12).join('\n  ') : e.message.split('\n')[0]); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const shot = async name => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const S = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__kompass.S)));
const tap = sel => page.locator(sel).first().click();
const pin = async code => { for (const d of code) await page.locator(`[data-k="${d}"]`).first().click(); };

await page.goto(url);
await page.waitForSelector('.ob');

await t('Willkommen', async () => {
  await shot('01-welcome');
  await page.fill('[data-in=pname]', 'Alex');
  await tap('[data-a=obnext]');
  await page.waitForSelector('text=Was kommt rein?');
});

await t('Einkommen (mehrere Quellen)', async () => {
  ok(await page.locator('#obNext').isDisabled(), 'Weiter ohne Einkommen gesperrt');
  await tap('[data-a=incadd][data-n=Gehalt]');
  await page.locator('[data-in=inc][data-f=amount]').nth(0).fill('2800');
  await page.locator('[data-in=inc][data-f=day]').nth(0).fill('27');
  await tap('[data-a=incadd][data-n=Nebenjob]');
  await page.locator('[data-in=inc][data-f=amount]').nth(1).fill('450');
  await page.locator('[data-in=inc][data-f=day]').nth(1).fill('15');
  ok((await page.textContent('[data-live=income]')).includes('3.250'), 'Summe live');
  await shot('02-income');
  await tap('#obNext');
  await page.waitForSelector('text=Was geht fest ab?');
});

await t('Fixkosten', async () => {
  for (const [name, amt] of [['Miete (warm)', '950'], ['Handyvertrag', '25'], ['Netflix', '13,99'], ['Kfz-Versicherung', '540'], ['Fitnessstudio', '29,90']]) {
    await tap(`[data-a=fxadd][data-n="${name}"]`);
    await page.locator('[data-in=fx][data-f=amount]').last().fill(amt);
  }
  const txt = await page.textContent('[data-live=fixed]');
  ok(txt.includes('1.064') || txt.includes('1.063'), 'Summe Fixkosten ' + txt);
  await shot('03-fixed');
  await tap('[data-a=obnext]');
  await page.waitForSelector('text=Deine Alltags-Blöcke');
});

await t('Blöcke', async () => {
  const s = await S();
  ok(s.fixed.find(f => f.name === 'Kfz-Versicherung').interval === 'yearly', 'Vorlage jährlich');
  await tap('[data-a=obblock][data-k=kaffee]');
  await tap('[data-a=obblock][data-k=essen]');
  await tap('[data-a=obblock][data-k=essen]');
  ok((await S()).blocks.length === 9, 'Blöcke gewählt');
  await shot('04-blocks');
  await tap('[data-a=obnext]');
  await page.waitForSelector('text=Deine Ziele');
});

await t('Ziele', async () => {
  await tap('[data-a=goalnew]');
  await tap('[data-a=gpreset][data-n=Notgroschen]');
  await page.fill('[data-in=gf][data-f=saved]', '1200');
  await tap('[data-a=gsave]');
  await page.waitForTimeout(250);
  await tap('[data-a=goalnew]');
  await tap('[data-a=gpreset][data-n=Urlaub]');
  await page.fill('[data-in=gf][data-f=target]', '2000');
  await page.fill('[data-in=gf][data-f=deadline]', '2027-07-01');
  ok((await page.textContent('#gNeed')).includes('/ Monat'), 'nötige Rate');
  await shot('05-goal');
  await tap('[data-a=gsave]');
  await page.waitForTimeout(250);
  ok((await S()).goals.length === 2, 'zwei Ziele');
  await tap('[data-a=obnext]');
  await page.waitForSelector('text=Dein Plan');
});

await t('Plan', async () => {
  const s = await S();
  const o = await page.evaluate(() => window.__kompass.E.overview(window.__kompass.S));
  ok(s.savings > 0 && Math.abs(o.unplanned) < 5 && o.free > 0, 'Plan stimmig ' + JSON.stringify(o));
  await shot('06-plan');
  await tap('[data-a=obnext]');
  await page.waitForSelector('text=Code festlegen');
});

await t('Code festlegen', async () => {
  await pin('123456');
  await page.waitForSelector('text=Code bestätigen');
  await pin('654321');
  await page.waitForSelector('text=Codes stimmen nicht');
  await pin('123456'); await pin('123456');
  await page.waitForSelector('.tabbar');
  const s = await S();
  ok(s.settings.onboarded && s.lock?.hash && !JSON.stringify(s).includes('123456'), 'Code gehasht gespeichert');
});

await t('Übersicht', async () => {
  await page.waitForTimeout(400);
  ok(await page.isVisible('text=Heute noch frei'), 'Hero');
  await shot('07-home');
});

await t('Ausgabe eintragen', async () => {
  await tap('.tabbar .plus');
  await page.waitForSelector('.pad');
  ok(await page.locator('#saveTx').isDisabled(), 'leer gesperrt');
  await pin('12');
  await tap('[data-a=key][data-k=","]');
  await pin('5');
  ok((await page.textContent('#amtView')).startsWith('12,5'), 'Betragsanzeige');
  const leb = (await S()).blocks.find(b => b.key === 'lebensmittel');
  await tap(`[data-a=pickblock][data-id="${leb.id}"]`);
  await page.fill('[data-in=txnote]', 'Rewe');
  await shot('08-add');
  await tap('#saveTx');
  await page.waitForTimeout(350);
  const s = await S();
  ok(s.tx.length === 1 && s.tx[0].amount === 12.5 && s.tx[0].block === leb.id && s.tx[0].note === 'Rewe', 'Eintrag gespeichert');
  ok(await page.isVisible('#toast.show'), 'Rückmeldung');
});

await t('Mehr Einträge + Bearbeiten + Löschen/Rückgängig', async () => {
  const blocks = (await S()).blocks;
  const essen = blocks.find(b => b.key === 'essen');
  for (const amt of ['38', '9']) {
    await tap('.tabbar .plus'); await page.waitForSelector('.pad');
    await pin(amt); await tap(`[data-a=pickblock][data-id="${essen.id}"]`); await tap('#saveTx'); await page.waitForTimeout(300);
  }
  await tap('[data-a=edittx]');
  await page.waitForSelector('[data-a=deltx]');
  await tap('[data-a=key][data-k=del]');
  ok(await page.locator('#saveTx').isDisabled(), 'leer gesperrt');
  await pin('7');
  await tap('#saveTx'); await page.waitForTimeout(300);
  let s = await S();
  ok(s.tx.length === 3 && s.tx.some(x => x.amount === 7), 'drei Einträge, einer geändert');
  await tap('[data-a=edittx]'); await page.waitForSelector('[data-a=deltx]');
  await tap('[data-a=deltx]'); await page.waitForTimeout(300);
  ok((await S()).tx.length === 2, 'gelöscht');
  await tap('[data-a=undo]'); await page.waitForTimeout(200);
  ok((await S()).tx.length === 3, 'rückgängig');
});

await t('Budget-Ansicht & Block bearbeiten', async () => {
  await tap('[data-a=tab][data-t=budget]');
  await page.waitForSelector('.block');
  await shot('09-budget');
  await tap('.block');
  await page.waitForSelector('[data-in=bbudget]');
  await page.fill('[data-in=bbudget]', '333');
  await tap('.sheet [data-a=closesheet].icon-btn'); await page.waitForTimeout(300);
  ok((await S()).blocks.some(b => b.budget === 333), 'Budget geändert');
  await tap('[data-a=seg][data-s=fixed]');
  await page.waitForSelector('text=Abo-Check');
  await tap('[data-a=review][data-r=cancel]');
  ok((await S()).fixed.some(f => f.review === 'cancel'), 'Abo vorgemerkt');
  await shot('10-fixed');
  await tap('[data-a=seg][data-s=blocks]');
  await tap('[data-a=suggest]'); await page.waitForSelector('[data-a=applysug]');
  await tap('[data-a=applysug]'); await page.waitForTimeout(300);
  ok(!(await S()).blocks.some(b => b.budget === 333), 'Vorschlag übernommen');
});

await t('Ziele: Einzahlen', async () => {
  await tap('[data-a=tab][data-t=goals]');
  await page.waitForSelector('[data-a=deposit]');
  const before = (await S()).goals[0].saved;
  await tap('[data-a=deposit]');
  await page.fill('#depAmt', '100');
  await tap('[data-a=depsave]'); await page.waitForTimeout(300);
  ok((await S()).goals[0].saved === before + 100, 'eingezahlt');
  await shot('11-goals');
  await tap('[data-a=savings]'); await page.waitForSelector('.slider');
  await page.locator('.slider').fill('300');
  await tap('[data-a=svsave]'); await page.waitForTimeout(300);
  const o = await page.evaluate(() => window.__kompass.E.overview(window.__kompass.S));
  ok((await S()).savings === 300 && Math.abs(o.unplanned) < 5, 'Sparrate + neu verteilt');
});

await t('Analyse', async () => {
  await tap('[data-a=tab][data-t=insights]');
  await page.waitForSelector('text=Finanz-Score');
  await page.locator('rect.hit').last().click();
  ok((await page.textContent('#barTip')).includes('€'), 'Tooltip');
  await shot('12-insights');
});

let backupFile = null;
await t('Sicherung verschlüsselt exportieren', async () => {
  await tap('[data-a=tab][data-t=home]');
  await tap('[data-a=settings]');
  await page.waitForSelector('#bkPw');
  await shot('13-settings');
  await page.fill('#bkPw', 'geheim-pw');
  const [dl] = await Promise.all([page.waitForEvent('download'), tap('[data-a=export]')]);
  backupFile = await dl.path();
  const txt = fs.readFileSync(backupFile, 'utf8');
  ok(txt.includes('AES-GCM') && !txt.includes('Rewe') && !txt.includes('Notgroschen'), 'verschlüsselt, kein Klartext');
});

await t('Sicherung wiederherstellen', async () => {
  const s = await S();
  await page.evaluate(() => { window.__kompass.S.tx.length = 0; });
  await page.fill('#bkPw', 'falsch');
  await page.setInputFiles('#bkFile', backupFile);
  await page.waitForSelector('text=Passwort falsch');
  await page.fill('#bkPw', 'geheim-pw');
  await page.setInputFiles('#bkFile', backupFile);
  await page.waitForSelector('[data-a=cfyes]');
  await tap('[data-a=cfyes]'); await page.waitForTimeout(400);
  const r = await S();
  ok(r.tx.length === s.tx.length && r.lock?.hash === s.lock.hash, 'wiederhergestellt, Code bleibt');
});

await t('Sperre & Fehlversuche', async () => {
  await tap('[data-a=lock]');
  await page.waitForSelector('.lock');
  await shot('14-lock');
  ok(!(await page.isVisible('.tabbar')), 'Inhalt verborgen');
  for (let i = 0; i < 5; i++) { await pin('000000'); await page.waitForTimeout(150); }
  await page.waitForSelector('text=Zu viele Versuche');
  await page.evaluate(() => { window.__kompass.S.lock.until = 0; });
  await pin('123456');
  await page.waitForSelector('.tabbar');
  ok((await S()).lock.fails === 0, 'Zähler zurückgesetzt');
});

await t('Neu laden: Daten bleiben, startet gesperrt', async () => {
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector('.lock');
  await pin('123456');
  await page.waitForSelector('.tabbar');
  const c = (await S()).tx.length; ok(c === 4, 'persistiert: ' + c);
});

await t('Keine Fehler, keine CSP-Verstöße, kein Netzwerk', async () => {
  ok(!errors.length, errors.slice(0, 5).join(' | '));
});

await t('Breite: kein horizontales Scrollen (320 px)', async () => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const tab of ['home', 'budget', 'goals', 'insights']) {
    await tap(`[data-a=tab][data-t=${tab}]`); await page.waitForTimeout(150);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(w <= 320, `${tab}: ${w}px`);
  }
});

await browser.close(); srv.close();
console.log(fail ? `✗ App: ${fail} von ${n} fehlgeschlagen` : `✓ App: ${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
