// Logik-Tests für den Rechenkern (ohne Browser).
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { addDays, parseAmount } from '../js/util.js';

let n = 0, fail = 0;
const t = (name, fn) => { n++; try { fn(); } catch (e) { fail++; console.log('✗', name, '\n ', e.message); } };

function demo() {
  const s = E.emptyState();
  s.incomes = [{ id: 'i1', name: 'Gehalt', amount: 2800, day: 27 }, { id: 'i2', name: 'Nebenjob', amount: 400, day: 15, variable: true }];
  s.fixed = [
    { id: 'f1', name: 'Miete', amount: 950, interval: 'monthly', cat: 'wohnen', day: 1 },
    { id: 'f2', name: 'Kfz', amount: 600, interval: 'yearly', cat: 'versicherung', day: 1, month: 1 },
    { id: 'f3', name: 'Netflix', amount: 13.99, interval: 'monthly', cat: 'abo', sub: true, day: 5 },
    { id: 'f4', name: 'Rundfunk', amount: 55.08, interval: 'quarterly', cat: 'sonstiges', day: 15, month: 1 },
  ];
  s.blocks = E.DEFAULT_BLOCKS.map(b => E.makeBlock(b));
  s.goals = [{ id: 'g1', name: 'Notgroschen', icon: '🛟', target: 6000, saved: 1500, emergency: true, deadline: null }, { id: 'g2', name: 'Urlaub', icon: '✈️', target: 2000, saved: 200, deadline: '2027-07-01' }];
  E.applySuggestion(s, '2026-12-03');
  return s;
}

t('parseAmount', () => {
  assert.equal(parseAmount('12,50'), 12.5); assert.equal(parseAmount('1.234,5'), 1234.5); assert.equal(parseAmount('7.5'), 7.5);
  assert.equal(parseAmount(''), 0); assert.equal(parseAmount('abc'), 0); assert.equal(parseAmount('12,345'), 12.35);
});

t('Monatswerte', () => {
  const s = demo();
  assert.equal(E.incomeMonthly(s), 3200);
  assert.ok(Math.abs(E.fixedMonthly(s) - (950 + 50 + 13.99 + 18.36)) < 0.01);
  assert.equal(E.paydayOf(s), 27);
});

t('Vorschlag geht auf', () => {
  const s = demo();
  const o = E.overview(s);
  assert.ok(o.savings >= 0.1 * o.income && o.savings <= 0.4 * (o.income - o.fixed) + 10, 'Sparrate plausibel: ' + o.savings);
  assert.ok(Math.abs(o.unplanned) < 5, 'alles verteilt: ' + o.unplanned);
  assert.ok(s.blocks.every(b => b.budget % 5 === 0 && b.budget >= 0));
  const leb = s.blocks.find(b => b.key === 'lebensmittel'), essen = s.blocks.find(b => b.key === 'essen');
  assert.ok(leb.budget > essen.budget);
});

t('Vorschlag bei knappem Geld', () => {
  const s = demo(); s.incomes = [{ id: 'x', name: 'G', amount: 1200, day: 1 }];
  E.applySuggestion(s);
  const o = E.overview(s);
  assert.ok(o.free >= 0, 'nie negativ geplant');
  assert.ok(o.savings <= 0.4 * (1200 - o.fixed) + 10);
  s.incomes[0].amount = 900; E.applySuggestion(s);
  assert.equal(s.savings, 0); assert.ok(s.blocks.every(b => b.budget === 0));
});

t('Zeitraum ab Zahltag', () => {
  let p = E.periodOf('2026-12-03', 27);
  assert.deepEqual([p.start, p.end], ['2026-11-27', '2026-12-26']);
  p = E.periodOf('2026-12-27', 27); assert.deepEqual([p.start, p.end], ['2026-12-27', '2027-01-26']);
  p = E.periodOf('2027-02-28', 31); assert.deepEqual([p.start, p.end], ['2027-02-28', '2027-03-30']);
  p = E.periodOf('2027-02-27', 31); assert.deepEqual([p.start, p.end], ['2027-01-31', '2027-02-27']);
  p = E.periodOf('2026-01-01', 1); assert.deepEqual([p.start, p.end, p.days], ['2026-01-01', '2026-01-31', 31]);
  // lückenlos über zwei Jahre
  let d = '2026-01-01';
  for (let i = 0; i < 730; i++) { const a = E.periodOf(d, 30), b = E.periodOf(addDays(d, 1), 30); if (a.key !== b.key) assert.equal(addDays(a.end, 1), b.start); d = addDays(d, 1); }
});

t('Tagesbudget & Prognose', () => {
  const s = demo();
  const ref = '2026-12-03';
  const leb = s.blocks.find(b => b.key === 'lebensmittel');
  s.tx.push({ id: 'a', kind: 'out', amount: 60, block: leb.id, date: '2026-11-28' });
  s.tx.push({ id: 'b', kind: 'out', amount: 20, block: leb.id, date: ref });
  const st = E.periodStats(s, ref);
  assert.equal(st.spent, 80); assert.equal(st.spentToday, 20); assert.equal(st.elapsed, 7); assert.equal(st.daysLeft, 24);
  const base = (E.budgetTotal(s) - 60) / 24;
  assert.ok(Math.abs(st.dailyBase - base) < 1e-9); assert.ok(Math.abs(st.todayLeft - (base - 20)) < 1e-9);
  const b = st.blocks.find(x => x.block.id === leb.id);
  assert.equal(b.spent, 80); assert.ok(b.forecast > 80);
  // Überzogen
  s.tx.push({ id: 'c', kind: 'out', amount: leb.budget, block: leb.id, date: ref });
  assert.equal(E.periodStats(s, ref).blocks.find(x => x.block.id === leb.id).status, 'over');
  // Einnahme extra erhöht Rahmen
  const before = E.periodStats(s, ref).left;
  s.tx.push({ id: 'd', kind: 'in', amount: 100, date: ref });
  assert.equal(E.periodStats(s, ref).left, before + 100);
});

t('Ziele: Verteilung & Status', () => {
  const s = demo();
  const al = E.allocate(s, '2026-12-03');
  const need = E.goalNeed(s.goals[1], '2026-12-03').rate;
  assert.ok(Math.abs(al.g2 - Math.min(need, s.savings)) < 0.01);
  assert.ok(Math.abs(al.g1 + al.g2 - s.savings) < 0.01, 'Sparrate komplett verteilt');
  const gs = E.goalStatus(s, s.goals[1], '2026-12-03');
  assert.equal(gs.state, 'ok'); assert.ok(gs.eta && gs.eta <= '2027-07-05');
  s.savings = 50;
  assert.equal(E.goalStatus(s, s.goals[1], '2026-12-03').state, 'behind');
  s.goals[1].saved = 2000; assert.equal(E.goalStatus(s, s.goals[1]).state, 'done');
  assert.equal(E.goalStatus(s, { ...s.goals[0], id: 'zz', deadline: '2026-01-01', saved: 0 }, '2026-12-03').state, 'late');
});

t('Fälligkeiten', () => {
  const s = demo();
  const due = E.dueBetween(s, '2026-12-25', '2027-01-20');
  const names = due.map(d => d.f.name + '@' + d.date);
  assert.ok(names.includes('Kfz@2027-01-01')); assert.ok(names.includes('Rundfunk@2027-01-15'));
  assert.ok(names.includes('Miete@2027-01-01')); assert.ok(names.includes('Netflix@2027-01-05'));
  assert.ok(!names.some(x => x.startsWith('Kfz@2026')));
  const r2 = E.dueBetween(s, '2027-02-01', '2027-04-30').filter(d => d.f.name === 'Rundfunk').map(d => d.date);
  assert.deepEqual(r2, ['2027-04-15']);
});

t('Lernen aus Ausgaben', () => {
  const s = demo();
  const leb = s.blocks.find(b => b.key === 'lebensmittel'), essen = s.blocks.find(b => b.key === 'essen');
  leb.budget = 400; essen.budget = 150;
  assert.equal(E.learnBudgets(s, '2026-12-03').ready, false);
  for (const [start] of [['2026-09-27'], ['2026-10-27']]) {
    for (let i = 0; i < 10; i++) {
      s.tx.push({ id: 'l' + start + i, kind: 'out', amount: 52, block: leb.id, date: addDays(start, i * 2) });
      s.tx.push({ id: 'e' + start + i, kind: 'out', amount: 6, block: essen.id, date: addDays(start, i * 2 + 1) });
    }
  }
  const L = E.learnBudgets(s, '2026-12-03');
  assert.ok(L.ready);
  const l1 = L.list.find(x => x.block === leb), l2 = L.list.find(x => x.block === essen);
  assert.ok(l1 && l1.to === 520, 'Grundbedarf realistisch: ' + l1?.to);
  assert.ok(l2 && l2.to < 150 && l2.to >= 60, 'Wunsch gesenkt: ' + l2?.to);
});

t('Score & Hinweise', () => {
  const s = demo();
  const sc = E.score(s, '2026-12-03');
  assert.ok(sc.total >= 0 && sc.total <= 100);
  assert.equal(sc.parts.length, 4);
  const ins = E.insights(s, '2026-12-03');
  assert.ok(ins.some(i => i.id === 'first'));
  assert.ok(ins.some(i => i.id === 'reserve'));
  assert.ok(ins.every((x, i) => i === 0 || ins[i - 1].prio >= x.prio));
  s.dismissed.first = '2026-12-03';
  assert.ok(!E.insights(s, '2026-12-03').some(i => i.id === 'first'));
  const e = E.emptyState(); // leerer Zustand darf nicht abstürzen
  E.insights(e); E.score(e); E.periodStats(e); E.history(e); E.learnBudgets(e);
});

t('Kein Notgroschen → Hinweis; Plan geht nicht auf → Fehler', () => {
  const s = demo(); s.goals = s.goals.filter(g => !g.emergency);
  assert.ok(E.insights(s).some(i => i.id === 'noem'));
  s.savings = 5000;
  assert.equal(E.insights(s)[0].id, 'minus');
});

console.log(fail ? `✗ Logik: ${fail} von ${n} fehlgeschlagen` : `✓ Logik: ${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
