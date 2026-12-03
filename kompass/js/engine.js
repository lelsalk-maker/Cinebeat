// Rechenkern von Kompass: Budget (Fixkosten → Sparen zuerst → Blöcke), Zeiträume ab Zahltag,
// Prognosen, Sparziele, Finanz-Score und Hinweise. Reine Logik, keine Oberfläche.
import { iso, parseIso, addDays, diffDays, daysInMonth, monthsBetween, clamp, sum, round5, round10, eur, pct, weekday, uid } from './util.js';

export const INTERVALS = {
  monthly: { label: 'monatlich', per: 1 },
  quarterly: { label: 'vierteljährlich', per: 3 },
  halfyear: { label: 'halbjährlich', per: 6 },
  yearly: { label: 'jährlich', per: 12 },
};

export const FIXED_CATS = {
  wohnen: { label: 'Wohnen', icon: '🏠' },
  energie: { label: 'Strom & Energie', icon: '⚡' },
  kommunikation: { label: 'Handy & Internet', icon: '📶' },
  versicherung: { label: 'Versicherung', icon: '🛡️' },
  mobilitaet: { label: 'Mobilität', icon: '🚗' },
  abo: { label: 'Abo & Streaming', icon: '🎬' },
  kredit: { label: 'Kredit & Raten', icon: '🏦' },
  sonstiges: { label: 'Sonstiges', icon: '📄' },
};

// Hinweise je Vertragsart (sachlich, ohne Anbieter-Werbung).
export const CAT_TIPS = {
  wohnen: 'Wohnkosten über einem Drittel des Nettoeinkommens gelten als hoch. Die Nebenkostenabrechnung lohnt einen genauen Blick – Fehler sind häufig.',
  energie: 'Strom und Gas einmal im Jahr vergleichen: Neukundenboni fallen im zweiten Jahr weg. Kündigungsfrist im Kalender notieren.',
  kommunikation: 'Nach der Mindestlaufzeit sind Handy- und Internetverträge meist monatlich kündbar. Bestandskunden zahlen oft mehr als Neukunden – nachfragen oder wechseln.',
  versicherung: 'Privathaftpflicht ist wichtig. Handy-, Glasbruch- oder Reisegepäckversicherungen halten Verbraucherschützer meist für verzichtbar. Kfz-Versicherung jährlich vergleichen (Stichtag meist 30.11.).',
  mobilitaet: 'Rechne einmal die echten Kosten pro Kilometer (Sprit, Versicherung, Steuer, Wertverlust) gegen ÖPNV oder Fahrrad.',
  abo: 'Faustregel: In den letzten 30 Tagen nicht genutzt → kündigen. Streamingdienste rotieren statt parallel bezahlen.',
  kredit: 'Teure Schulden (Dispo, Ratenkauf, Kreditkarte) zuerst tilgen – die Zinsen dort sind fast immer höher als jede Sparrendite.',
  sonstiges: 'Prüfe einmal im Jahr, ob du jeden Vertrag noch brauchst.',
};

export const FIXED_TEMPLATES = [
  { name: 'Miete (warm)', cat: 'wohnen' }, { name: 'Strom', cat: 'energie' }, { name: 'Internet', cat: 'kommunikation' },
  { name: 'Handyvertrag', cat: 'kommunikation' }, { name: 'Rundfunkbeitrag', cat: 'sonstiges', interval: 'quarterly' },
  { name: 'Haftpflicht', cat: 'versicherung', interval: 'yearly' }, { name: 'Hausrat', cat: 'versicherung', interval: 'yearly' },
  { name: 'Kfz-Versicherung', cat: 'versicherung', interval: 'yearly' }, { name: 'Kfz-Steuer', cat: 'mobilitaet', interval: 'yearly' },
  { name: 'Deutschlandticket', cat: 'mobilitaet', sub: true }, { name: 'Fitnessstudio', cat: 'abo', sub: true },
  { name: 'Netflix', cat: 'abo', sub: true }, { name: 'Spotify', cat: 'abo', sub: true }, { name: 'Amazon Prime', cat: 'abo', sub: true, interval: 'yearly' },
  { name: 'Cloud-Speicher', cat: 'abo', sub: true }, { name: 'Kreditrate', cat: 'kredit' },
];

// Startgewichte für den frei verfügbaren Teil (grob nach typischen Haushaltsausgaben).
export const DEFAULT_BLOCKS = [
  { key: 'lebensmittel', name: 'Lebensmittel', icon: '🛒', type: 'need', w: 34 },
  { key: 'auto', name: 'Auto & Tanken', icon: '⛽', type: 'need', w: 16 },
  { key: 'essen', name: 'Essen gehen', icon: '🍽️', type: 'want', w: 10 },
  { key: 'partner', name: 'Freundin & Dates', icon: '❤️', type: 'want', w: 9 },
  { key: 'freizeit', name: 'Freizeit & Hobby', icon: '🎉', type: 'want', w: 9 },
  { key: 'shopping', name: 'Shopping & Kleidung', icon: '🛍️', type: 'want', w: 8 },
  { key: 'drogerie', name: 'Drogerie & Gesundheit', icon: '🧴', type: 'need', w: 6 },
  { key: 'sonstiges', name: 'Sonstiges', icon: '📦', type: 'want', w: 8 },
];

export const EXTRA_BLOCKS = [
  { key: 'kaffee', name: 'Kaffee & Snacks', icon: '☕', type: 'want', w: 4 },
  { key: 'geschenke', name: 'Geschenke', icon: '🎁', type: 'want', w: 4 },
  { key: 'haustier', name: 'Haustier', icon: '🐾', type: 'need', w: 5 },
  { key: 'urlaub', name: 'Ausflüge & Reisen', icon: '✈️', type: 'want', w: 6 },
  { key: 'haushalt', name: 'Haushalt & Wohnen', icon: '🧺', type: 'need', w: 5 },
  { key: 'bildung', name: 'Bücher & Bildung', icon: '📚', type: 'want', w: 3 },
  { key: 'sport', name: 'Sport', icon: '🏃', type: 'want', w: 4 },
  { key: 'oepnv', name: 'Bahn & Taxi', icon: '🚆', type: 'need', w: 4 },
];

export function emptyState() {
  return {
    v: 1,
    profile: { name: '' },
    incomes: [],
    fixed: [],
    blocks: [],
    savings: 0,
    goals: [],
    tx: [],
    settings: { payday: 0, onboarded: false, lockAfter: 60 },
    lock: null,
    dismissed: {},
    created: iso(new Date()),
  };
}

// ---------- Monatswerte ----------
export const monthlyOf = f => (+f.amount || 0) / (INTERVALS[f.interval]?.per || 1);
export const incomeMonthly = s => sum(s.incomes, i => i.amount);
export const fixedMonthly = s => sum(s.fixed, monthlyOf);
export const subsMonthly = s => sum(s.fixed.filter(f => f.sub || f.cat === 'abo'), monthlyOf);
export const budgetTotal = s => sum(s.blocks, b => b.budget);

export function paydayOf(s) {
  if (s.settings?.payday) return clamp(+s.settings.payday, 1, 31);
  const main = [...s.incomes].sort((a, b) => b.amount - a.amount)[0];
  return main?.day ? clamp(+main.day, 1, 31) : 1;
}

export function overview(s) {
  const income = incomeMonthly(s);
  const fixed = fixedMonthly(s);
  const savings = +s.savings || 0;
  const blocks = budgetTotal(s);
  const free = income - fixed - savings;
  return { income, fixed, savings, blocks, free, unplanned: free - blocks, rate: income ? savings / income : 0, fixedRatio: income ? fixed / income : 0 };
}

// ---------- Sparziele ----------
export function goalNeed(g, ref) {
  const rest = Math.max(0, g.target - g.saved);
  if (!g.deadline || rest <= 0) return { rest, months: null, rate: 0 };
  const months = monthsBetween(ref, g.deadline);
  return { rest, months, rate: rest / Math.max(months, 1) };
}

// Monatliche Sparsumme auf Ziele verteilen: Ziele mit Termin bekommen ihre nötige Rate,
// der Rest geht an offene Ziele ohne Termin (Notgroschen bevorzugt).
export function allocate(s, ref = iso(new Date())) {
  const S = +s.savings || 0;
  const open = s.goals.filter(g => g.saved < g.target);
  const out = {};
  for (const g of s.goals) out[g.id] = 0;
  const dated = open.filter(g => g.deadline).map(g => ({ g, rate: goalNeed(g, ref).rate }));
  const req = sum(dated, d => d.rate);
  let left = S;
  if (req > 0) {
    const f = Math.min(1, S / req);
    for (const d of dated) { out[d.g.id] = d.rate * f; left -= d.rate * f; }
  }
  const free = open.filter(g => !g.deadline);
  if (left > 0.5 && free.length) {
    const em = free.find(g => g.emergency);
    const others = free.filter(g => g !== em);
    let emShare = em ? (others.length ? 0.6 : 1) : 0;
    if (em) { out[em.id] += left * emShare; }
    for (const g of others) out[g.id] += left * (1 - emShare) / others.length;
    left = 0;
  }
  return out;
}

export function goalStatus(s, g, ref = iso(new Date())) {
  const alloc = allocate(s, ref)[g.id] || 0;
  const recent = sum(s.tx.filter(t => t.kind === 'save' && t.goal === g.id && diffDays(t.date, ref) < 90), t => t.amount) / 3;
  const pace = Math.max(alloc, recent);
  const need = goalNeed(g, ref);
  const done = g.saved >= g.target;
  const progress = g.target ? clamp(g.saved / g.target, 0, 1) : 0;
  let eta = null;
  if (!done && pace > 0) eta = addDays(ref, Math.ceil(need.rest / pace * 30.44));
  let state = 'ok';
  if (done) state = 'done';
  else if (g.deadline) {
    if (diffDays(ref, g.deadline) < 0) state = 'late';
    else if (pace + 0.5 < need.rate) state = 'behind';
  }
  return { alloc, pace, need, done, progress, eta, state };
}

export function emergencyTarget(s) {
  // 3 Monatsausgaben (Fixkosten + Blöcke) – vorsichtige Untergrenze, Empfehlung 3–6.
  return round10(3 * (fixedMonthly(s) + budgetTotal(s)) || 3000);
}

// ---------- Budget-Vorschlag ----------
export function suggestSavings(s, ref = iso(new Date())) {
  const income = incomeMonthly(s);
  const rest = income - fixedMonthly(s);
  if (rest <= 0) return 0;
  const goalRates = sum(s.goals.filter(g => g.saved < g.target), g => goalNeed(g, ref).rate);
  let v = Math.max(goalRates, 0.2 * income);
  v = Math.min(v, 0.4 * rest);                       // genug zum Leben lassen
  v = Math.max(v, Math.min(0.1 * income, 0.3 * rest)); // aber Sparen zuerst
  return Math.max(0, round10(v));
}

export function distribute(s, free) {
  const ws = s.blocks.map(b => Math.max(0, +b.w || 1));
  const W = sum(ws) || 1;
  const res = {};
  s.blocks.forEach((b, i) => { res[b.id] = Math.max(0, round5(free * ws[i] / W)); });
  // Rundungsrest auf den größten Block
  const diff = round5(free) - sum(Object.values(res));
  if (s.blocks.length && Math.abs(diff) >= 5) {
    const big = s.blocks.reduce((a, b) => (res[b.id] > res[a.id] ? b : a));
    res[big.id] = Math.max(0, res[big.id] + diff);
  }
  return res;
}

export function applySuggestion(s, ref) {
  s.savings = suggestSavings(s, ref);
  const free = Math.max(0, incomeMonthly(s) - fixedMonthly(s) - s.savings);
  const res = distribute(s, free);
  for (const b of s.blocks) b.budget = res[b.id];
  return s;
}

export function makeBlock(def) {
  return { id: uid(), key: def.key || null, name: def.name, icon: def.icon || '📦', type: def.type || 'want', w: def.w || 5, budget: def.budget || 0 };
}

// ---------- Zeiträume ----------
export function periodOf(date, payday) {
  const d = parseIso(date);
  const y = d.getFullYear(), m = d.getMonth();
  const P = Math.min(payday, daysInMonth(y, m));
  let sy = y, sm = m;
  if (d.getDate() < P) { sm = m - 1; if (sm < 0) { sm = 11; sy--; } }
  const start = iso(new Date(sy, sm, Math.min(payday, daysInMonth(sy, sm)), 12));
  let ny = sy, nm = sm + 1; if (nm > 11) { nm = 0; ny++; }
  const next = iso(new Date(ny, nm, Math.min(payday, daysInMonth(ny, nm)), 12));
  const end = addDays(next, -1);
  return { start, end, days: diffDays(start, end) + 1, key: start };
}

const inRange = (t, p) => t.date >= p.start && t.date <= p.end;

export function periodStats(s, ref = iso(new Date())) {
  const P = periodOf(ref, paydayOf(s));
  const txs = s.tx.filter(t => inRange(t, P));
  const out = txs.filter(t => t.kind === 'out');
  const extraIn = sum(txs.filter(t => t.kind === 'in'), t => t.amount);
  const saved = sum(txs.filter(t => t.kind === 'save'), t => t.amount);
  const elapsed = diffDays(P.start, ref) + 1;
  const daysLeft = diffDays(ref, P.end) + 1;
  const spent = sum(out, t => t.amount);
  const spentToday = sum(out.filter(t => t.date === ref), t => t.amount);
  const total = budgetTotal(s) + extraIn;
  const dailyBase = (total - (spent - spentToday)) / daysLeft;
  const todayLeft = dailyBase - spentToday;
  const blocks = s.blocks.map(b => {
    const bs = sum(out.filter(t => t.block === b.id), t => t.amount);
    const budget = +b.budget || 0;
    const rate = elapsed >= 7 ? bs / elapsed : (bs + (budget / P.days) * (7 - elapsed)) / 7;
    const forecast = bs + rate * (daysLeft - 1);
    let status = 'ok';
    if (budget > 0 && bs > budget) status = 'over';
    else if (budget > 0 && forecast > budget * 1.05) status = 'warn';
    else if (budget === 0 && bs > 0) status = 'over';
    return { block: b, spent: bs, budget, left: budget - bs, forecast, status, perDay: Math.max(0, (budget - bs) / daysLeft) };
  });
  const unassigned = sum(out.filter(t => !s.blocks.some(b => b.id === t.block)), t => t.amount);
  const forecast = sum(blocks, b => b.forecast) + unassigned;
  return { period: P, elapsed, daysLeft, spent, spentToday, extraIn, saved, total, left: total - spent, dailyBase, todayLeft, blocks, forecast, unassigned, count: out.length };
}

export function history(s, n = 6, ref = iso(new Date())) {
  const pd = paydayOf(s);
  const res = [];
  let p = periodOf(ref, pd);
  for (let i = 0; i < n; i++) {
    const txs = s.tx.filter(t => inRange(t, p));
    const out = txs.filter(t => t.kind === 'out');
    const by = {};
    for (const t of out) by[t.block] = (by[t.block] || 0) + t.amount;
    res.unshift({ period: p, current: i === 0, spent: sum(out, t => t.amount), by, count: out.length, saved: sum(txs.filter(t => t.kind === 'save'), t => t.amount), extraIn: sum(txs.filter(t => t.kind === 'in'), t => t.amount) });
    p = periodOf(addDays(p.start, -1), pd);
  }
  return res;
}

// Fälligkeiten von Fixkosten im Fenster [from, to]
export function dueBetween(s, from, to) {
  const res = [];
  for (const f of s.fixed) {
    const day = clamp(+f.day || 1, 1, 31);
    const per = INTERVALS[f.interval]?.per || 1;
    const anchor = clamp(+f.month || 1, 1, 12) - 1;
    let d = parseIso(from); d.setDate(1);
    const end = parseIso(to);
    while (d <= end) {
      const y = d.getFullYear(), m = d.getMonth();
      if (per === 1 || ((m - anchor) % per + per) % per === 0) {
        const date = iso(new Date(y, m, Math.min(day, daysInMonth(y, m)), 12));
        if (date >= from && date <= to) res.push({ f, date, amount: +f.amount || 0 });
      }
      d = new Date(y, m + 1, 1, 12);
    }
  }
  return res.sort((a, b) => (a.date < b.date ? -1 : 1));
}

// ---------- Lernen aus echten Ausgaben ----------
export function learnBudgets(s, ref = iso(new Date())) {
  const done = history(s, 4, ref).filter(h => !h.current && h.count >= 5);
  if (done.length < 2) return { ready: false, months: done.length, list: [] };
  const list = [];
  for (const b of s.blocks) {
    const avg = sum(done, h => h.by[b.id] || 0) / done.length;
    const budget = +b.budget || 0;
    if (budget === 0 && avg < 5) continue;
    let to = null, why = '';
    if (avg < budget * 0.8 && budget - avg >= 15) { to = round5(Math.max(avg * 1.1, budget * 0.6)); why = 'Du brauchst hier regelmäßig weniger – das frei werdende Geld kann in deine Ziele.'; }
    else if (avg > budget * 1.15 && avg - budget >= 15) {
      to = b.type === 'need' ? round5(avg) : round5((avg + budget) / 2);
      why = b.type === 'need' ? 'Ein Grundbedarf, der realistisch mehr kostet – lieber ehrlich planen.' : 'Halbe Strecke: etwas mehr Spielraum, aber weiterhin ein bewusstes Limit.';
    }
    if (to !== null && to !== budget) list.push({ block: b, from: budget, to, avg, why });
  }
  return { ready: true, months: done.length, list };
}

// ---------- Finanz-Score ----------
export function score(s, ref = iso(new Date())) {
  const o = overview(s);
  const parts = [];
  const sr = clamp(o.rate / 0.2, 0, 1);
  parts.push({ key: 'sparen', label: 'Sparquote', pts: 30 * sr, max: 30, info: `${pct(o.rate)} vom Einkommen (Ziel: 20 %)` });

  const hs = history(s, 2, ref);
  const last = hs.find(h => !h.current && h.count >= 5);
  let adh;
  if (last) {
    const ok = s.blocks.filter(b => (last.by[b.id] || 0) <= (+b.budget || 0) * 1.02).length;
    adh = s.blocks.length ? ok / s.blocks.length : 1;
  } else {
    const st = periodStats(s, ref);
    adh = st.blocks.length ? st.blocks.filter(b => b.status !== 'over').length / st.blocks.length : 1;
  }
  parts.push({ key: 'budget', label: 'Budget eingehalten', pts: 30 * adh, max: 30, info: `${Math.round(adh * 100)} % deiner Blöcke im Rahmen` });

  const em = s.goals.find(g => g.emergency);
  const need = 3 * (o.fixed + o.blocks);
  const cov = em && need ? clamp(em.saved / need, 0, 1) : 0;
  const months = em && (o.fixed + o.blocks) ? em.saved / (o.fixed + o.blocks) : 0;
  parts.push({ key: 'reserve', label: 'Notgroschen', pts: 25 * cov, max: 25, info: em ? `deckt ${months.toFixed(1).replace('.', ',')} Monate (Ziel: 3)` : 'noch kein Notgroschen angelegt' });

  const fr = o.income ? clamp((0.7 - o.fixedRatio) / 0.2, 0, 1) : 0;
  parts.push({ key: 'fix', label: 'Fixkosten-Quote', pts: 15 * fr, max: 15, info: `${pct(o.fixedRatio)} vom Einkommen (gut: ≤ 50 %)` });

  const total = Math.round(sum(parts, p => p.pts));
  const grade = total >= 85 ? 'Ausgezeichnet' : total >= 70 ? 'Sehr gut' : total >= 55 ? 'Solide' : total >= 40 ? 'Ausbaufähig' : 'Achtung';
  return { total, grade, parts };
}

// ---------- Hinweise ----------
// tone: good | info | warn | bad ; prio: höher = wichtiger
export function insights(s, ref = iso(new Date())) {
  const o = overview(s);
  const st = periodStats(s, ref);
  const hs = history(s, 4, ref);
  const res = [];
  const add = (id, prio, tone, title, text, extra = {}) => res.push({ id, prio, tone, title, text, ...extra });

  if (o.income > 0 && o.free < 0) add('minus', 100, 'bad', 'Plan geht nicht auf', `Fixkosten und Sparrate übersteigen dein Einkommen um ${eur(-o.free)}. Senke die Sparrate oder prüfe deine Fixkosten.`);
  if (o.unplanned < -5) add('overplanned', 90, 'warn', 'Mehr verplant als vorhanden', `Deine Blöcke sind ${eur(-o.unplanned)} größer als dein freies Geld. Passe den Budget-Vorschlag an.`, { act: 'suggest' });
  else if (o.unplanned > 25) add('unplanned', 40, 'info', `${eur(o.unplanned)} unverplant`, 'Gib jedem Euro eine Aufgabe: als Puffer in einen Block oder zusätzlich in ein Sparziel.', { act: 'suggest' });

  // Blöcke im laufenden Zeitraum
  for (const b of st.blocks) {
    if (b.status === 'over') add('over-' + b.block.id, 80, 'bad', `${b.block.icon} ${b.block.name} überzogen`, `${eur(b.spent)} von ${eur(b.budget)} – ${eur(-b.left)} drüber. Gleiche es mit einem anderen Block aus.`);
    else if (b.status === 'warn' && st.elapsed >= 4) add('warn-' + b.block.id, 70, 'warn', `${b.block.icon} ${b.block.name} wird knapp`, `Bei deinem Tempo landest du bei etwa ${eur(b.forecast)} (Budget ${eur(b.budget)}). Ab jetzt ${eur(b.perDay)} pro Tag hält den Rahmen.`);
  }
  if (st.todayLeft < 0 && st.spentToday > 0) add('today', 75, 'warn', 'Tagesbudget überschritten', `Heute ${eur(-st.todayLeft)} über deinem Tagesrahmen – morgen etwas ruhiger, dann passt der Monat wieder.`);

  // Trend zum Vorzeitraum (nur fair: gleich viele Tage vergleichen)
  const prev = hs[hs.length - 2];
  if (prev && prev.count >= 5 && st.elapsed >= 7) {
    const pTx = s.tx.filter(t => t.kind === 'out' && t.date >= prev.period.start && t.date <= addDays(prev.period.start, st.elapsed - 1));
    for (const b of s.blocks) {
      const now = st.blocks.find(x => x.block.id === b.id)?.spent || 0;
      const was = sum(pTx.filter(t => t.block === b.id), t => t.amount);
      if (was >= 30 && now > was * 1.4 && now - was >= 25) add('trend-' + b.id, 55, 'warn', `${b.icon} ${b.name}: +${Math.round((now / was - 1) * 100)} %`, `Bis heute ${eur(now)} – im letzten Monat zur selben Zeit ${eur(was)}.`);
      else if (was >= 40 && now < was * 0.7) add('trendg-' + b.id, 30, 'good', `${b.icon} ${b.name}: −${Math.round((1 - now / was) * 100)} %`, `Stark! ${eur(was - now)} weniger als im letzten Monat zur selben Zeit.`);
    }
  }

  // Kleinbeträge ("Latte-Faktor") in den letzten 30 Tagen
  const last30 = s.tx.filter(t => t.kind === 'out' && diffDays(t.date, ref) < 30 && diffDays(t.date, ref) >= 0);
  const small = last30.filter(t => t.amount < 10);
  if (small.length >= 10 && sum(small, t => t.amount) >= 60) add('small', 45, 'info', 'Kleinvieh macht auch Mist', `${small.length} kleine Ausgaben unter 10 € in 30 Tagen – zusammen ${eur(sum(small, t => t.amount))}, aufs Jahr ≈ ${eur(sum(small, t => t.amount) * 12)}.`);

  // Wochentag mit den höchsten Ausgaben (≥ 6 Wochen Daten)
  const last60 = s.tx.filter(t => t.kind === 'out' && diffDays(t.date, ref) < 60 && diffDays(t.date, ref) >= 0);
  if (last60.length >= 25) {
    const wd = Array(7).fill(0);
    for (const t of last60) wd[parseIso(t.date).getDay()] += t.amount;
    const avg = sum(wd) / 7, max = Math.max(...wd), i = wd.indexOf(max);
    if (max > avg * 1.6) add('weekday', 35, 'info', `${weekday(i)} ist dein teuerster Tag`, `${pct(max / sum(wd))} deiner Ausgaben fallen auf ${weekday(i)}e. Plane dort bewusst – z. B. ein festes Limit für den Abend.`);
  }

  // Essen gehen vs. Lebensmittel
  const essen = st.blocks.find(b => b.block.key === 'essen');
  if (essen && essen.budget > 0 && essen.status !== 'ok') {
    const n = last30.filter(t => t.block === essen.block.id).length;
    const ticket = n ? sum(last30.filter(t => t.block === essen.block.id), t => t.amount) / n : 0;
    if (ticket > 0) add('essen', 50, 'info', 'Einmal weniger auswärts', `Ein Besuch kostet dich im Schnitt ${eur(ticket)}. Einmal pro Woche selbst kochen spart rund ${eur(ticket * 4.3 * 0.7)} im Monat.`);
  }

  // Sparquote
  if (o.income > 0) {
    if (o.rate >= 0.2) add('rate', 20, 'good', `Sparquote ${pct(o.rate)}`, 'Du legst mindestens 20 % zurück – das ist die Profi-Liga. Der Durchschnitt in Deutschland liegt bei gut 10 %.');
    else if (o.rate < 0.1 && o.free > 0) add('rate', 60, 'warn', `Sparquote nur ${pct(o.rate)}`, 'Ziel: mindestens 10 %, besser 20 %. Richte am Zahltag einen Dauerauftrag aufs Tagesgeld ein – was weg ist, wird nicht ausgegeben.');
  }
  if (o.fixedRatio > 0.5) add('fixratio', 58, 'warn', `Fixkosten bei ${pct(o.fixedRatio)}`, `Mehr als die Hälfte deines Einkommens ist fest gebunden. Schau in den Fixkosten-Check – dort steckt meist das größte Sparpotenzial.`, { act: 'fixed' });
  const wohnen = sum(s.fixed.filter(f => f.cat === 'wohnen'), monthlyOf);
  if (o.income > 0 && wohnen / o.income > 0.4) add('wohnen', 45, 'info', 'Wohnkosten hoch', `${pct(wohnen / o.income)} deines Einkommens gehen ins Wohnen (Richtwert: höchstens ⅓).`);

  // Abos
  const subs = s.fixed.filter(f => f.sub || f.cat === 'abo');
  if (subs.length >= 2) {
    const y = sum(subs, monthlyOf) * 12;
    const open = subs.filter(f => !f.review).length;
    add('subs', open ? 52 : 15, 'info', `Abos: ${eur(y)} im Jahr`, open ? `${subs.length} Abos laufen. ${open} davon hast du noch nicht geprüft – 1 Minute im Abo-Check.` : `${subs.length} Abos, alle geprüft.`, { act: 'fixed' });
  }
  const cancel = s.fixed.filter(f => f.review === 'cancel');
  if (cancel.length) add('cancel', 85, 'warn', 'Kündigen nicht vergessen', `${cancel.map(f => f.name).join(', ')} – zusammen ${eur(sum(cancel, monthlyOf) * 12)} im Jahr. Erledigt? Dann im Fixkosten-Check entfernen.`, { act: 'fixed' });

  // Jahreszahlungen
  const yearly = s.fixed.filter(f => f.interval !== 'monthly');
  if (yearly.length) {
    const r = sum(yearly, monthlyOf);
    add('reserve', 25, 'info', `Rücklage ${eur(r)}/Monat`, `Für ${yearly.length} Jahres- und Quartalszahlungen. Kompass rechnet das schon in deine Fixkosten ein – lege den Betrag am besten auf ein eigenes Unterkonto.`);
  }
  const soon = dueBetween(s, ref, addDays(ref, 10)).filter(d => d.f.interval !== 'monthly');
  for (const d of soon) add('due-' + d.f.id + d.date, 65, 'info', `${d.f.name} wird fällig`, `${eur(d.amount)} am ${parseIso(d.date).getDate()}.${parseIso(d.date).getMonth() + 1}. – das Geld aus der Rücklage ist dafür da.`);

  // Ziele
  const em = s.goals.find(g => g.emergency);
  if (!em) add('noem', 70, 'warn', 'Kein Notgroschen', `Lege zuerst 3 Monatsausgaben (≈ ${eur(emergencyTarget(s))}) auf ein Tagesgeldkonto. Er schützt deine anderen Ziele vor Überraschungen.`, { act: 'goals' });
  for (const g of s.goals) {
    const gs = goalStatus(s, g, ref);
    if (gs.state === 'behind') add('goal-' + g.id, 68, 'warn', `${g.icon} ${g.name} hängt hinterher`, `Für den Termin brauchst du ${eur(gs.need.rate)} im Monat, eingeplant sind ${eur(gs.pace)}. Termin verschieben oder Sparrate erhöhen.`, { act: 'goals' });
    else if (gs.state === 'late') add('goal-' + g.id, 66, 'warn', `${g.icon} ${g.name}: Termin vorbei`, `Es fehlen noch ${eur(gs.need.rest)}. Setze einen neuen, realistischen Termin.`, { act: 'goals' });
    else if (gs.state === 'done' && !g.celebrated) add('goaldone-' + g.id, 88, 'good', `${g.icon} ${g.name} erreicht!`, 'Ziel geschafft. Gönn dir einen Moment – und dann das nächste Ziel.', { act: 'goals' });
  }

  // Positiv
  if (st.elapsed >= 10 && st.blocks.length && st.blocks.every(b => b.status === 'ok')) add('allok', 22, 'good', 'Alles im grünen Bereich', `Tag ${st.elapsed} von ${st.period.days} und jeder Block liegt im Plan.`);
  if (!s.tx.length) add('first', 95, 'info', 'Erste Ausgabe eintragen', 'Tippe unten auf +. Zwei Tipps genügen: Betrag und Block. Je mehr du einträgst, desto klüger wird Kompass.', { act: 'add' });

  const dis = s.dismissed || {};
  return res.filter(x => !dis[x.id] || diffDays(dis[x.id], ref) > 14).sort((a, b) => b.prio - a.prio);
}

// Für die "Lerne"-Ansicht: Durchschnitt je Block über abgeschlossene Zeiträume
export function averages(s, ref = iso(new Date())) {
  const done = history(s, 6, ref).filter(h => !h.current && h.count >= 3);
  const res = {};
  for (const b of s.blocks) res[b.id] = done.length ? sum(done, h => h.by[b.id] || 0) / done.length : null;
  return { months: done.length, by: res };
}

// Häufigster Block zu dieser Tageszeit/diesem Wochentag – Vorauswahl beim Eintragen
export function guessBlock(s, now = new Date()) {
  const outs = s.tx.filter(t => t.kind === 'out' && t.block).slice(-200);
  if (!outs.length) return s.blocks[0]?.id || null;
  const h = now.getHours(), wd = now.getDay();
  const score = {};
  for (const t of outs) {
    let w = 1;
    if (t.h != null && Math.abs(t.h - h) <= 2) w += 2;
    if (parseIso(t.date).getDay() === wd) w += 1;
    score[t.block] = (score[t.block] || 0) + w;
  }
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return best && s.blocks.some(b => b.id === best[0]) ? best[0] : s.blocks[0]?.id || null;
}

export function blockOrder(s) {
  const cnt = {};
  for (const t of s.tx.slice(-300)) if (t.block) cnt[t.block] = (cnt[t.block] || 0) + 1;
  return [...s.blocks].sort((a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0));
}
