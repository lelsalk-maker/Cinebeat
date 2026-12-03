// Kompass – Oberfläche. Rendert per Template-Strings, Ereignisse über data-a / data-in.
import { iso, today, addDays, diffDays, parseIso, eur, num, pct, esc, uid, clamp, sum, parseAmount, dateLabel, dateShort, monthShort, monthLong, round10 } from './util.js';
import * as E from './engine.js';
import { load, save, flush, wipe, persist, exportBackup, importBackup, backupNeedsPassword } from './store.js';
import { makeLock, checkPin, penalty, bioAvailable, bioRegister, bioUnlock } from './lock.js';

let S = null;
const V = { tab: 'home', seg: 'blocks', locked: false, ob: 0, pin: '', pin1: null, lockMsg: '', bio: false, hiddenAt: 0, barSel: null };
const app = document.getElementById('app');
const sheetsEl = document.getElementById('sheets');
const T = () => today();

// ---------- Symbole ----------
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  home: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
  budget: svg('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 10h18M7 6V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V6"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  goals: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
  insights: svg('<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  back: svg('<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM12 9l6 6M18 9l-6 6"/>'),
  face: svg('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1.5M15 9v1.5M12 9v4h-1M9 16c1.7 1.3 4.3 1.3 6 0"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  chev: svg('<path d="m9 6 6 6-6 6"/>'),
};
const TIP_ICON = { good: '✓', info: 'i', warn: '!', bad: '!' };

// ---------- Helfer ----------
const css = o => ` data-css="${Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';')}"`;
function applyCss(root) {
  root.querySelectorAll('[data-st]').forEach(el => { el.style.cssText += ';' + el.dataset.st; });
  root.querySelectorAll('[data-css]').forEach(el => {
    for (const part of el.dataset.css.split(';')) {
      const i = part.indexOf(':');
      if (i > 0) el.style.setProperty(part.slice(0, i), part.slice(i + 1));
    }
  });
}
const blockById = id => S.blocks.find(b => b.id === id);
const goalById = id => S.goals.find(g => g.id === id);
function commit(opts = {}) { save(S); if (opts.render !== false) render(); }

function ring(frac, cls = '', r = 52, w = 11) {
  const c = 2 * Math.PI * r, f = clamp(frac, 0, 1);
  const vb = (r + w) * 2;
  return `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true"><circle class="ring-track" cx="${r + w}" cy="${r + w}" r="${r}" fill="none" stroke-width="${w}"/>` +
    (f > 0.001 ? `<circle class="ring-val ${cls}" cx="${r + w}" cy="${r + w}" r="${r}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}"/>` : '') + '</svg>';
}

let toastTimer = null;
function toast(msg, undo) {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button data-a="undo">Rückgängig</button>' : '');
  el.classList.add('show');
  V.undo = undo || null;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); V.undo = null; }, undo ? 5000 : 2600);
}

const statusLabel = { ok: 'Im Plan', warn: 'Wird knapp', over: 'Überzogen' };
const goalLabel = { ok: 'Auf Kurs', behind: 'Hinterher', late: 'Termin vorbei', done: 'Erreicht' };

// ---------- Render ----------
function render() {
  if (!S) return;
  if (V.locked) return renderLock();
  if (!S.settings.onboarded) return renderOnboarding();
  const y = V.lastTab === V.tab ? window.scrollY : 0;
  const screens = { home: homeHtml, budget: budgetHtml, goals: goalsHtml, insights: insightsHtml };
  app.innerHTML = `<main class="screen">${screens[V.tab]()}</main>` + tabbarHtml();
  applyCss(app);
  if (V.lastTab !== V.tab) window.scrollTo(0, 0); else window.scrollTo(0, y);
  V.lastTab = V.tab;
}

function tabbarHtml() {
  const b = (t, label, icon) => `<button data-a="tab" data-t="${t}" ${V.tab === t ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></button>`;
  return `<div class="tabbar"><nav aria-label="Navigation">${b('home', 'Übersicht', I.home)}${b('budget', 'Budget', I.budget)}<button class="plus" data-a="add" aria-label="Ausgabe eintragen">${I.plus}</button>${b('goals', 'Ziele', I.goals)}${b('insights', 'Analyse', I.insights)}</nav></div>`;
}

function greeting() {
  const h = new Date().getHours();
  const n = S.profile.name ? ', ' + esc(S.profile.name) : '';
  return (h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Gute Nacht') + n;
}

function tipHtml(t, dismiss = true) {
  const go = { suggest: 'Budget-Vorschlag ansehen', fixed: 'Zum Fixkosten-Check', goals: 'Zu den Zielen', add: 'Jetzt eintragen' }[t.act];
  return `<div class="card tip ${t.tone}"><div class="ti">${TIP_ICON[t.tone]}</div><div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p>${go ? `<button class="go" data-a="tipgo" data-act="${t.act}">${go} ›</button>` : ''}</div>` +
    (dismiss ? `<button class="x" data-a="dismiss" data-id="${esc(t.id)}" aria-label="Ausblenden">${I.close}</button>` : '<span></span>') + '</div>';
}

function blockRow(b, st, compact = false) {
  const frac = b.budget > 0 ? b.spent / b.budget : (b.spent > 0 ? 1 : 0);
  const pace = st.elapsed / st.period.days;
  const meta = b.status === 'over' ? `${eur(-b.left)} drüber` : b.budget > 0 ? `noch ${eur(b.left)} · ${eur(b.perDay)}/Tag` : 'kein Budget';
  return `<div class="card tap block" data-a="block" data-id="${b.block.id}" role="button" tabindex="0">
    <div class="emo">${esc(b.block.icon)}</div>
    <div class="grow"><div class="name">${esc(b.block.name)}</div><div class="meta">${meta}</div></div>
    <div class="right"><div class="num">${eur(b.spent)}</div><div class="dim num" data-st="font-size:13px">von ${eur(b.budget)}</div></div>
    <div class="bar ${b.status}"${css({ '--w': (clamp(frac, 0, 1) * 100).toFixed(1) + '%', '--p': (pace * 100).toFixed(1) + '%' })}><i></i><b></b></div>
    ${compact ? '' : `<div class="row between" data-st="grid-column:1/-1;margin-top:8px"><span class="badge ${b.status}">${statusLabel[b.status]}</span><span class="dim" data-st="font-size:13px">Prognose ${eur(b.forecast)}</span></div>`}
  </div>`;
}

// ---------- Übersicht ----------
function homeHtml() {
  const st = E.periodStats(S, T());
  const o = E.overview(S);
  const tips = E.insights(S, T()).slice(0, 2);
  const frac = st.dailyBase > 0 ? st.todayLeft / st.dailyBase : 0;
  const neg = st.todayLeft < 0;
  const p = st.period;
  const due = E.dueBetween(S, T(), addDays(T(), 14)).slice(0, 4);
  const recent = [...S.tx].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0))).slice(0, 8);
  const blocks = [...st.blocks].sort((a, b) => ({ over: 0, warn: 1, ok: 2 }[a.status] - { over: 0, warn: 1, ok: 2 }[b.status]) || b.spent - a.spent).slice(0, 4);

  return `
  <header class="top"><div><h1>${greeting()}</h1><div class="sub">${dateShort(p.start)} – ${dateShort(p.end)} · Tag ${st.elapsed} von ${p.days}</div></div>
    <div class="row"><button class="icon-btn" data-a="lock" aria-label="Sperren">${I.lock}</button><button class="icon-btn" data-a="settings" aria-label="Einstellungen">${I.gear}</button></div></header>

  <section class="card hero">
    <div class="row" data-st="gap:18px">
      <div class="grow">
        <div class="kicker">Heute noch frei</div>
        <div class="big${neg ? ' neg' : ''}">${eur(st.todayLeft)}</div>
        <div class="muted" data-st="font-size:14px;margin-top:4px">${st.dailyBase > 0 ? `Tagesrahmen ${eur(st.dailyBase)}` : 'Monatsbudget aufgebraucht'}${st.spentToday ? ` · heute ${eur(st.spentToday)} ausgegeben` : ''}</div>
      </div>
      <div class="ring-wrap">${ring(frac, neg ? 'bad' : '')}<div class="ring-center"><div><div class="ic">${neg ? '🫣' : frac > 0.66 ? '🌿' : frac > 0.33 ? '🙂' : '🤏'}</div><div class="pct">${neg ? 'drüber' : Math.round(clamp(frac, 0, 1) * 100) + ' %'}</div></div></div></div>
    </div>
    <div class="hero-meta">
      <div><div class="label">Monat frei</div><div class="v${st.left < 0 ? ' up' : ''}">${eur(st.left)}</div></div>
      <div><div class="label">Ausgegeben</div><div class="v">${eur(st.spent)}</div></div>
      <div><div class="label">Noch</div><div class="v">${st.daysLeft} ${st.daysLeft === 1 ? 'Tag' : 'Tage'}</div></div>
    </div>
    <div class="period-bar"${css({ '--w': (st.elapsed / p.days * 100).toFixed(1) + '%' })}><i></i></div>
  </section>

  ${tips.length ? `<div class="section-title"><h2>Für dich</h2><button data-a="tab" data-t="insights">Alle</button></div>${tips.map(t => tipHtml(t)).join('')}` : ''}

  <div class="section-title"><h2>Blöcke</h2><button data-a="tab" data-t="budget">Alle</button></div>
  ${blocks.length ? blocks.map(b => blockRow(b, st, true)).join('') : `<div class="card empty"><div class="e">🧩</div>Noch keine Blöcke angelegt.</div>`}

  <div class="section-title"><h2>Monatsplan</h2><button data-a="suggest">Anpassen</button></div>
  <div class="card">
    <div class="flow-row"><span>Einkommen</span><span class="num">${eur(o.income)}</span></div>
    <div class="flow-row"><span class="muted">− Fixkosten</span><span class="num muted">${eur(o.fixed)}</span></div>
    <div class="flow-row"><span class="muted">− Sparen zuerst</span><span class="num muted">${eur(o.savings)}</span></div>
    <div class="flow-row total"><span>Für deine Blöcke</span><span class="num">${eur(o.free)}</span></div>
    ${Math.abs(o.unplanned) >= 5 ? `<div class="hint">${o.unplanned > 0 ? `${eur(o.unplanned)} sind noch keinem Block zugeteilt.` : `Deine Blöcke sind ${eur(-o.unplanned)} größer als das freie Geld.`}</div>` : ''}
  </div>

  ${due.length ? `<div class="section-title"><h2>Demnächst fällig</h2></div><div class="card list">${due.map(d => `<div class="li"><div class="emo">${E.FIXED_CATS[d.f.cat]?.icon || '📄'}</div><div class="grow"><div class="t">${esc(d.f.name)}</div><div class="s">${dateLabel(d.date)} · ${E.INTERVALS[d.f.interval]?.label || ''}</div></div><div class="num">${eur(d.amount)}</div></div>`).join('')}</div>` : ''}

  <div class="section-title"><h2>Letzte Einträge</h2></div>
  ${recent.length ? `<div class="card list">${recent.map(txRow).join('')}</div>` : `<div class="card empty"><div class="e">✍️</div>Noch nichts eingetragen.<br><button class="link" data-a="add" data-st="margin-top:8px">Erste Ausgabe eintragen</button></div>`}
  `;
}

function txRow(t) {
  if (t.kind === 'save') {
    const g = goalById(t.goal);
    return `<div class="li"><div class="emo">${esc(g?.icon || '💰')}</div><div class="grow"><div class="t">${t.amount < 0 ? 'Entnommen' : 'Gespart'}: ${esc(g?.name || 'Ziel')}</div><div class="s">${dateLabel(t.date)}${t.note ? ' · ' + esc(t.note) : ''}</div></div><div class="num in">${eur(t.amount, true)}</div></div>`;
  }
  const b = blockById(t.block);
  const inc = t.kind === 'in';
  return `<div class="li tap" data-a="edittx" data-id="${t.id}" role="button" tabindex="0"><div class="emo">${inc ? '💶' : esc(b?.icon || '❔')}</div><div class="grow"><div class="t">${esc(t.note || (inc ? 'Einnahme' : b?.name || 'Ohne Block'))}</div><div class="s">${dateLabel(t.date)}${t.note && !inc ? ' · ' + esc(b?.name || '') : ''}</div></div><div class="num${inc ? ' in' : ''}">${inc ? '+' : '−'}${eur(t.amount, true).replace('−', '')}</div></div>`;
}

// ---------- Budget ----------
function budgetHtml() {
  const seg = `<div class="seg" role="group"><button data-a="seg" data-s="blocks" aria-pressed="${V.seg === 'blocks'}">Blöcke</button><button data-a="seg" data-s="fixed" aria-pressed="${V.seg === 'fixed'}">Fixkosten & Abos</button></div>`;
  return `<header class="top"><div><h1>Budget</h1><div class="sub">${V.seg === 'blocks' ? 'Dein Geld für den Alltag' : 'Was jeden Monat sicher abgeht'}</div></div></header>${seg}` + (V.seg === 'blocks' ? blocksView() : fixedView());
}

function blocksView() {
  const st = E.periodStats(S, T());
  const o = E.overview(S);
  const learn = E.learnBudgets(S, T());
  return `
  <div class="card">
    <div class="row between"><div><div class="label">Verplant</div><div class="num" data-st="font-size:24px;font-weight:750">${eur(o.blocks)} <span class="dim" data-st="font-size:15px;font-weight:600">von ${eur(o.free)}</span></div></div>
    <button class="btn small ghost" data-a="suggest">✨ Vorschlag</button></div>
    ${learn.ready && learn.list.length ? `<button class="go link" data-a="suggest" data-st="margin-top:10px;display:block">Kompass hat ${learn.list.length} Anpassung${learn.list.length > 1 ? 'en' : ''} aus deinen echten Ausgaben gelernt ›</button>` : ''}
  </div>
  <div class="section-title"><h2>Diesen Monat</h2><button data-a="blocknew">+ Block</button></div>
  ${st.blocks.map(b => blockRow(b, st)).join('')}
  ${st.unassigned > 0 ? `<div class="hint">${eur(st.unassigned)} ohne Block (gelöschter Block).</div>` : ''}
  <p class="hint">Der senkrechte Strich zeigt, wo du heute im Monat stehst. Liegt der Balken links davon, bist du im Plan.</p>`;
}

function fixedView() {
  const o = E.overview(S);
  const subs = S.fixed.filter(f => f.sub || f.cat === 'abo');
  const rest = S.fixed.filter(f => !(f.sub || f.cat === 'abo'));
  const cats = {};
  for (const f of rest) (cats[f.cat] = cats[f.cat] || []).push(f);
  const cancel = S.fixed.filter(f => f.review === 'cancel');
  const item = f => `<div class="li"><div class="emo">${E.FIXED_CATS[f.cat]?.icon || '📄'}</div><div class="grow"><div class="t">${esc(f.name)}</div><div class="s">${eur(f.amount, true)} ${E.INTERVALS[f.interval]?.label}${f.interval !== 'monthly' ? ` · ${eur(E.monthlyOf(f))}/Monat` : ''} · am ${f.day || 1}.</div>
    ${f.sub || f.cat === 'abo' ? `<div class="review"><button class="chip" data-a="review" data-id="${f.id}" data-r="keep" aria-pressed="${f.review === 'keep'}">Brauche ich</button><button class="chip" data-a="review" data-id="${f.id}" data-r="cancel" aria-pressed="${f.review === 'cancel'}">Kündigen</button></div>` : ''}</div>
    <div class="num">${eur(E.monthlyOf(f) * 12)}<div class="pill-note" data-st="text-align:right">pro Jahr</div></div></div>`;
  return `
  <div class="card">
    <div class="grid2">
      <div><div class="label">Pro Monat</div><div class="num" data-st="font-size:24px;font-weight:750">${eur(o.fixed)}</div></div>
      <div><div class="label">Pro Jahr</div><div class="num" data-st="font-size:24px;font-weight:750">${eur(o.fixed * 12)}</div></div>
    </div>
    <div class="bar ${o.fixedRatio > 0.6 ? 'over' : o.fixedRatio > 0.5 ? 'warn' : ''}"${css({ '--w': (clamp(o.fixedRatio, 0, 1) * 100).toFixed(1) + '%', '--p': '50%' })}><i></i><b></b></div>
    <div class="hint" data-st="margin-left:0">${pct(o.fixedRatio)} deines Einkommens. Gesund sind bis zu 50 % (Strich).</div>
    ${cancel.length ? `<div class="hint" data-st="margin-left:0;color:var(--text)">🗓️ Zum Kündigen vorgemerkt: <b>${eur(sum(cancel, E.monthlyOf) * 12)}/Jahr</b> Sparpotenzial.</div>` : ''}
  </div>
  <div class="btns"><button class="btn ghost" data-a="fixedmanage">Fixkosten bearbeiten</button></div>
  ${subs.length ? `<div class="section-title"><h2>Abo-Check</h2><span class="dim num" data-st="font-size:14px">${eur(E.subsMonthly(S))}/Monat</span></div>
  <div class="card list">${subs.map(item).join('')}</div>
  <p class="hint">Frag dich bei jedem Abo: Hätte ich es in den letzten 30 Tagen vermisst? ${esc(E.CAT_TIPS.abo.split('. ')[1] || '')}</p>` : ''}
  ${Object.keys(cats).map(c => `<div class="section-title"><h2>${E.FIXED_CATS[c]?.icon || ''} ${E.FIXED_CATS[c]?.label || c}</h2><span class="dim num" data-st="font-size:14px">${eur(sum(cats[c], E.monthlyOf))}/Monat</span></div>
  <div class="card list">${cats[c].map(item).join('')}<details class="more" data-st="padding-bottom:12px"><summary>💡 Spartipp</summary><p>${esc(E.CAT_TIPS[c] || E.CAT_TIPS.sonstiges)}</p></details></div>`).join('')}
  ${!S.fixed.length ? `<div class="card empty"><div class="e">📄</div>Noch keine Fixkosten erfasst.</div>` : ''}`;
}

// ---------- Ziele ----------
function goalsHtml() {
  const alloc = E.allocate(S, T());
  const total = sum(S.goals, g => g.saved);
  return `<header class="top"><div><h1>Ziele</h1><div class="sub">Sparen zuerst – dann ausgeben</div></div></header>
  <div class="card hero">
    <div class="row between"><div><div class="kicker">Gespart insgesamt</div><div class="big">${eur(total)}</div></div></div>
    <div class="hero-meta" data-st="grid-template-columns:1fr 1fr">
      <div><div class="label">Sparrate</div><div class="v">${eur(S.savings)}/Mon.</div></div>
      <div><div class="label">Sparquote</div><div class="v">${pct(E.overview(S).rate)}</div></div>
    </div>
    <div class="btns"><button class="btn small ghost" data-a="savings" data-st="width:100%">Sparrate anpassen</button></div>
  </div>
  <div class="section-title"><h2>Deine Ziele</h2><button data-a="goalnew">+ Ziel</button></div>
  ${S.goals.length ? S.goals.map(g => goalCard(g, alloc[g.id] || 0)).join('') : `<div class="card empty"><div class="e">🎯</div>Noch kein Ziel. Fang mit dem Notgroschen an.<br><button class="link" data-a="goalnew" data-st="margin-top:8px">Ziel anlegen</button></div>`}
  <p class="hint">Kompass verteilt deine Sparrate automatisch: Ziele mit Termin bekommen ihre nötige Rate, der Rest geht bevorzugt in den Notgroschen. Am besten richtest du am Zahltag einen Dauerauftrag in Höhe der Sparrate ein.</p>`;
}

function goalCard(g, alloc) {
  const gs = E.goalStatus(S, g, T());
  const cls = gs.state === 'done' ? '' : gs.state === 'ok' ? '' : 'warn';
  return `<div class="card">
    <div class="goal-top"><div class="goal-ring">${ring(gs.progress, cls, 26, 6)}<span>${esc(g.icon)}</span></div>
      <div class="grow"><div class="row between"><h3>${esc(g.name)}</h3><span class="badge ${gs.state}">${goalLabel[gs.state]}</span></div>
      <div class="num" data-st="font-size:20px;font-weight:750;margin-top:2px">${eur(g.saved)} <span class="dim" data-st="font-size:14px;font-weight:600">von ${eur(g.target)}</span></div></div></div>
    <div class="goal-stats">
      <div><div class="label">${g.deadline ? 'Bis' : 'Termin'}</div><div class="v">${g.deadline ? dateShort(g.deadline) + ' ' + String(parseIso(g.deadline).getFullYear()).slice(2) : 'offen'}</div></div>
      <div><div class="label">${g.deadline && !gs.done ? 'Nötig/Mon.' : 'Eingeplant'}</div><div class="v">${eur(g.deadline && !gs.done ? gs.need.rate : alloc)}</div></div>
      <div><div class="label">Fertig ca.</div><div class="v">${gs.done ? '✓' : gs.eta ? monthShort(parseIso(gs.eta).getMonth()) + ' ' + String(parseIso(gs.eta).getFullYear()).slice(2) : '–'}</div></div>
    </div>
    ${g.emergency ? `<div class="hint" data-st="margin-left:0">Deckt ${(g.saved / Math.max(1, E.fixedMonthly(S) + E.budgetTotal(S))).toFixed(1).replace('.', ',')} Monatsausgaben. Am besten auf einem Tagesgeldkonto, jederzeit verfügbar.</div>` : ''}
    <div class="btns two"><button class="btn small" data-a="deposit" data-id="${g.id}">Einzahlen</button><button class="btn small ghost" data-a="goaledit" data-id="${g.id}">Bearbeiten</button></div>
  </div>`;
}

// ---------- Analyse ----------
function insightsHtml() {
  const sc = E.score(S, T());
  const hist = E.history(S, 6, T());
  const st = E.periodStats(S, T());
  const o = E.overview(S);
  const tips = E.insights(S, T());
  const needs = o.fixed + sum(S.blocks.filter(b => b.type === 'need'), b => b.budget);
  const wants = sum(S.blocks.filter(b => b.type !== 'need'), b => b.budget);
  const inc = o.income || 1;
  const rule = (label, v, target, hint) => `<div class="rule-row"><div class="row between"><span>${label}</span><span class="num">${pct(v / inc)} <span class="dim">· Richtwert ${target} %</span></span></div>
    <div class="bar ${label === 'Sparen' ? (v / inc < target / 100 * 0.5 ? 'warn' : '') : (v / inc > target / 100 + 0.08 ? 'warn' : '')}"${css({ '--w': (clamp(v / inc, 0, 1) * 100).toFixed(1) + '%', '--p': target + '%' })}><i></i><b></b></div><div class="hint" data-st="margin-left:0">${hint}</div></div>`;
  const byBlock = [...st.blocks].filter(b => b.spent > 0).sort((a, b) => b.spent - a.spent);
  const maxB = Math.max(1, ...byBlock.map(b => b.spent));
  const learn = E.learnBudgets(S, T());

  return `<header class="top"><div><h1>Analyse</h1><div class="sub">Was deine Zahlen sagen</div></div></header>
  <div class="card score">
    <div class="ring-wrap">${ring(sc.total / 100, sc.total < 40 ? 'bad' : sc.total < 55 ? 'warn' : '')}<div><div><div class="num">${sc.total}</div><div class="dim" data-st="font-size:12px">von 100</div></div></div></div>
    <div><div class="kicker">Finanz-Score</div><div data-st="font-size:22px;font-weight:750;margin-top:2px">${sc.grade}</div><div class="muted" data-st="font-size:13px;margin-top:4px">Aus Sparquote, Budgettreue, Notgroschen und Fixkosten.</div></div>
  </div>
  <div class="card">${sc.parts.map(p => `<div class="part"><div class="row between"><span>${p.label}</span><span class="num dim">${Math.round(p.pts)}/${p.max}</span></div><div class="bar"${css({ '--w': (p.pts / p.max * 100).toFixed(1) + '%' })}><i></i></div><div class="hint" data-st="margin-left:0">${esc(p.info)}</div></div>`).join('')}</div>

  <div class="section-title"><h2>Ausgaben pro Monat</h2></div>
  <div class="card chart">${monthChart(hist)}<div class="tt" id="barTip">${barTip(hist, V.barSel ?? hist.length - 1)}</div></div>

  <div class="section-title"><h2>50 / 30 / 20</h2></div>
  <div class="card">
    ${rule('Bedarf', needs, 50, 'Fixkosten plus Grundbedarf wie Lebensmittel und Auto.')}
    ${rule('Wünsche', wants, 30, 'Essen gehen, Freizeit, Shopping, Dates.')}
    ${rule('Sparen', o.savings, 20, 'Deine Sparrate – zuerst, nicht was übrig bleibt.')}
  </div>

  ${byBlock.length ? `<div class="section-title"><h2>Wohin dein Geld geht</h2><span class="dim" data-st="font-size:14px">dieser Monat</span></div>
  <div class="card">${byBlock.map(b => `<div class="part"><div class="row between"><span>${esc(b.block.icon)} ${esc(b.block.name)}</span><span class="num">${eur(b.spent)} <span class="dim">${pct(b.spent / Math.max(1, st.spent))}</span></span></div><div class="bar"${css({ '--w': (b.spent / maxB * 100).toFixed(1) + '%' })}><i></i></div></div>`).join('')}</div>` : ''}

  <div class="section-title"><h2>Kompass lernt</h2></div>
  <div class="card">${learn.ready ? (learn.list.length ? `<p class="muted" data-st="margin:0 0 6px;font-size:14px">Aus ${learn.months} abgeschlossenen Monaten:</p>${learn.list.map(l => `<div class="li"><div class="emo">${esc(l.block.icon)}</div><div class="grow"><div class="t">${esc(l.block.name)}: ${eur(l.from)} → ${eur(l.to)}</div><div class="s" data-st="white-space:normal">Ø ${eur(l.avg)} · ${esc(l.why)}</div></div></div>`).join('')}<div class="btns"><button class="btn small" data-a="applylearn" data-st="width:100%">Übernehmen</button></div>` : '<p class="muted" data-st="margin:0;font-size:14px">✓ Deine Budgets passen zu deinen echten Ausgaben.</p>')
    : `<p class="muted" data-st="margin:0;font-size:14px">Nach zwei vollen Monaten mit Einträgen schlägt Kompass Budgets vor, die zu deinem echten Verhalten passen. Bisher: ${learn.months} von 2.</p>`}</div>

  <div class="section-title"><h2>Hinweise & Tipps</h2></div>
  ${tips.length ? tips.map(t => tipHtml(t)).join('') : '<div class="card empty"><div class="e">✨</div>Gerade gibt es nichts zu tun.</div>'}
  `;
}

function monthChart(hist) {
  const W = 340, H = 150, padL = 4, padB = 22, padT = 18;
  const n = hist.length, max = Math.max(50, ...hist.map(h => h.spent), E.budgetTotal(S));
  const step = (W - padL) / n, bw = Math.min(30, step * 0.5);
  const y = v => padT + (H - padT - padB) * (1 - v / max);
  const budget = E.budgetTotal(S);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ausgaben der letzten ${n} Monate">`;
  s += `<line class="gl" x1="0" x2="${W}" y1="${H - padB}" y2="${H - padB}"/>`;
  if (budget > 0) s += `<line class="gl" x1="0" x2="${W}" y1="${y(budget).toFixed(1)}" y2="${y(budget).toFixed(1)}" stroke-dasharray="4 4"/><text class="ax" x="${W}" y="${(y(budget) - 5).toFixed(1)}" text-anchor="end">Budget ${eur(budget)}</text>`;
  hist.forEach((h, i) => {
    const cx = padL + step * i + step / 2;
    const top = y(h.spent), hgt = Math.max(0, H - padB - top);
    const r = Math.min(4, bw / 2, hgt);
    if (hgt > 0) s += `<path class="b-path" d="M${cx - bw / 2},${H - padB} V${top + r} q0,-${r} ${r},-${r} H${cx + bw / 2 - r} q${r},0 ${r},${r} V${H - padB} Z" fill="${h.current ? 'rgba(52,211,153,.45)' : '#34d399'}"/>`;
    s += `<text class="ax" x="${cx}" y="${H - 6}" text-anchor="middle">${monthShort(parseIso(h.period.start).getMonth())}</text>`;
    if (i === (V.barSel ?? n - 1) && h.spent > 0) s += `<text class="bv" x="${cx}" y="${top - 5}" text-anchor="middle">${num(h.spent)}</text>`;
    s += `<rect class="hit" data-a="bar" data-i="${i}" x="${padL + step * i}" y="0" width="${step}" height="${H}"/>`;
  });
  return s + '</svg>';
}
function barTip(hist, i) {
  const h = hist[i]; if (!h) return '';
  const b = E.budgetTotal(S);
  if (!h.count && !h.current) return `${dateShort(h.period.start)} – ${dateShort(h.period.end)}: keine Einträge`;
  return `${dateShort(h.period.start)} – ${dateShort(h.period.end)}: <b>${eur(h.spent)}</b>${h.current ? ' (läuft)' : b ? ` · ${h.spent <= b ? `${eur(b - h.spent)} unter Budget ✓` : `${eur(h.spent - b)} über Budget`}` : ''}`;
}

// ---------- Sheets ----------
const stack = [];
function openSheet(title, renderFn, opts = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg" data-a="closesheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-a="closesheet" aria-label="Schließen">${I.close}</button></div><div class="sheet-body"></div></div>`;
  sheetsEl.appendChild(wrap);
  const sh = { wrap, body: wrap.querySelector('.sheet-body'), render: renderFn, onClose: opts.onClose, data: opts.data || {} };
  stack.push(sh);
  refreshSheet(sh);
  return sh;
}
function refreshSheet(sh = stack[stack.length - 1]) {
  if (!sh) return;
  const top = sh.body.scrollTop;
  sh.body.innerHTML = sh.render(sh.data, sh);
  applyCss(sh.body);
  sh.body.scrollTop = top;
}
function closeSheet(rerender = true) {
  const sh = stack.pop();
  if (!sh) return;
  sh.wrap.classList.add('closing');
  sh.wrap.querySelector('.sheet').classList.add('closing');
  setTimeout(() => sh.wrap.remove(), 210);
  sh.onClose?.();
  if (rerender) { render(); if (stack.length) refreshSheet(); }
}
const topSheet = () => stack[stack.length - 1];

function confirmBox(text, yes = 'Löschen', danger = true) {
  return new Promise(res => {
    const sh = openSheet('Bist du sicher?', () => `<p class="muted" data-st="margin:6px 0 4px;font-size:16px">${esc(text)}</p><div class="btns two"><button class="btn ghost" data-a="cfno">Abbrechen</button><button class="btn ${danger ? 'danger' : ''}" data-a="cfyes">${esc(yes)}</button></div>`, { onClose: () => res(sh.data.ok === true) });
  });
}

// ----- Eintragen -----
function openAdd(tx = null) {
  const d = { id: tx?.id || null, kind: tx?.kind || 'out', amt: tx ? String(tx.amount).replace('.', ',') : '', block: tx?.block || E.guessBlock(S), note: tx?.note || '', date: tx?.date || T() };
  openSheet(tx ? 'Eintrag bearbeiten' : 'Neuer Eintrag', addHtml, { data: d });
}
function addHtml(d) {
  const st = E.periodStats(S, T());
  const left = Object.fromEntries(st.blocks.map(b => [b.block.id, b.left]));
  const amt = d.amt || '0';
  const isY = d.date === addDays(T(), -1);
  return `
  <div class="seg" role="group"><button data-a="kind" data-k="out" aria-pressed="${d.kind === 'out'}">Ausgabe</button><button data-a="kind" data-k="in" aria-pressed="${d.kind === 'in'}">Einnahme extra</button></div>
  <div class="amount-view"><div class="amount${d.amt ? '' : ' zero'}" id="amtView">${esc(amt)}<small>€</small></div></div>
  ${d.kind === 'out' ? `<div class="block-pick">${E.blockOrder(S).map(b => `<button data-a="pickblock" data-id="${b.id}" aria-pressed="${d.block === b.id}" class="${left[b.id] < 0 ? 'low' : ''}"><span class="e">${esc(b.icon)}</span>${esc(b.name.split(' ')[0])}<span class="l">${left[b.id] != null ? eur(left[b.id]) : ''}</span></button>`).join('')}</div>` : '<p class="hint" data-st="text-align:center">Zusätzliches Geld (z. B. Rückzahlung, Verkauf) erhöht diesen Monat dein freies Budget.</p>'}
  <div class="datebar"><button class="chip" data-a="date" data-d="${T()}" aria-pressed="${d.date === T()}">Heute</button><button class="chip" data-a="date" data-d="${addDays(T(), -1)}" aria-pressed="${isY}">Gestern</button>
    <input type="date" class="chip" data-in="txdate" value="${d.date}" max="${T()}" aria-label="Datum" data-st="flex:1;min-width:0;color:var(--text-2)"></div>
  <input class="input" data-in="txnote" placeholder="Notiz (optional), z. B. Rewe" value="${esc(d.note)}" maxlength="60" data-st="margin-top:10px;height:46px" enterkeyhint="done">
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, ',', 0].map(k => `<button data-a="key" data-k="${k}">${k}</button>`).join('')}<button data-a="key" data-k="del" aria-label="Löschen">${I.back}</button></div>
  <div class="btns${d.id ? ' two' : ''}">${d.id ? `<button class="btn danger" data-a="deltx">Löschen</button>` : ''}<button class="btn" data-a="savetx" id="saveTx" ${parseAmount(d.amt) > 0 ? '' : 'disabled'}>${d.id ? 'Speichern' : 'Eintragen'}</button></div>`;
}
function keyPress(k) {
  const d = topSheet().data;
  let a = d.amt;
  if (k === 'del') a = a.slice(0, -1);
  else if (k === ',') { if (!a.includes(',')) a = (a || '0') + ','; }
  else {
    const [i, f] = a.split(',');
    if (f !== undefined && f.length >= 2) return;
    if (f === undefined && i.replace(/^0/, '').length >= 6) return;
    a = a === '0' ? String(k) : a + k;
  }
  d.amt = a;
  const v = document.getElementById('amtView');
  if (v) { v.innerHTML = esc(a || '0') + '<small>€</small>'; v.classList.toggle('zero', !a); }
  const b = document.getElementById('saveTx');
  if (b) b.disabled = !(parseAmount(a) > 0);
}
function saveTx() {
  const d = topSheet().data;
  const amount = parseAmount(d.amt);
  if (!(amount > 0)) return;
  if (d.kind === 'out' && !blockById(d.block)) { toast('Bitte einen Block wählen'); return; }
  if (d.id) {
    const t = S.tx.find(x => x.id === d.id);
    Object.assign(t, { amount, kind: d.kind, block: d.kind === 'out' ? d.block : null, note: d.note.trim(), date: d.date });
  } else {
    S.tx.push({ id: uid(), amount, kind: d.kind, block: d.kind === 'out' ? d.block : null, note: d.note.trim(), date: d.date, h: new Date().getHours(), ts: Date.now() });
  }
  closeSheet(false);
  commit();
  if (d.kind === 'out') {
    const st = E.periodStats(S, T());
    const b = st.blocks.find(x => x.block.id === d.block);
    toast(b ? (b.left >= 0 ? `${b.block.icon} Noch ${eur(b.left)} in ${b.block.name}` : `${b.block.icon} ${b.block.name}: ${eur(-b.left)} drüber`) : 'Eingetragen');
  } else toast('Einnahme eingetragen');
}

// ----- Block -----
const ICONS = ['🛒', '⛽', '🍽️', '❤️', '🎉', '🛍️', '🧴', '📦', '☕', '🎁', '🐾', '✈️', '🧺', '📚', '🏃', '🚆', '🍺', '🎮', '💇', '👶', '🏥', '🎵', '🏠', '💻'];
const GOAL_ICONS = ['🛟', '✈️', '🚗', '🏠', '💍', '📱', '🎓', '📈', '🎁', '🏝️', '🚲', '💻', '👶', '🐶', '🎸', '💰'];

function openBlock(id) {
  const b = blockById(id);
  if (!b) return;
  openSheet(b.name, blockHtml, { data: { id } });
}
function blockHtml(d) {
  const b = blockById(d.id);
  if (!b) return '';
  const st = E.periodStats(S, T());
  const bs = st.blocks.find(x => x.block.id === b.id);
  const avg = E.averages(S, T());
  const txs = S.tx.filter(t => t.block === b.id && t.date >= st.period.start && t.date <= st.period.end).sort((a, b2) => (a.date < b2.date ? 1 : -1));
  return `
  <div class="card"><div class="grid2">
    <div><div class="label">Ausgegeben</div><div class="num" data-st="font-size:24px;font-weight:750">${eur(bs.spent)}</div></div>
    <div><div class="label">Übrig</div><div class="num" data-st="font-size:24px;font-weight:750${bs.left < 0 ? ';color:var(--bad)' : ''}">${eur(bs.left)}</div></div>
  </div><div class="kv" data-st="margin-top:12px"><span class="muted">Pro Tag noch</span><span class="num">${eur(bs.perDay)}</span><span class="muted">Prognose Monatsende</span><span class="num">${eur(bs.forecast)}</span>${avg.by[b.id] != null ? `<span class="muted">Ø der letzten ${avg.months} Monate</span><span class="num">${eur(avg.by[b.id])}</span>` : ''}</div></div>
  <label class="field"><span>Monatsbudget</span><input class="input num" inputmode="decimal" data-in="bbudget" data-id="${b.id}" value="${b.budget || ''}" placeholder="0"></label>
  <label class="field"><span>Name</span><input class="input" data-in="bname" data-id="${b.id}" value="${esc(b.name)}" maxlength="28"></label>
  <div class="field"><span>Symbol</span><div class="chips">${ICONS.map(i => `<button class="chip" data-a="bicon" data-id="${b.id}" data-i="${i}" aria-pressed="${b.icon === i}" data-st="padding:7px 10px;font-size:19px">${i}</button>`).join('')}</div></div>
  <div class="field"><span>Art</span><div class="seg" data-st="margin:0"><button data-a="btype" data-id="${b.id}" data-t="need" aria-pressed="${b.type === 'need'}">Bedarf</button><button data-a="btype" data-id="${b.id}" data-t="want" aria-pressed="${b.type !== 'need'}">Wunsch</button></div></div>
  <div class="section-title"><h2>Einträge diesen Monat</h2></div>
  ${txs.length ? `<div class="card list">${txs.map(txRow).join('')}</div>` : '<p class="hint">Noch keine Einträge.</p>'}
  <div class="btns"><button class="btn danger" data-a="bdel" data-id="${b.id}">Block löschen</button></div>`;
}
function newBlock() {
  const used = new Set(S.blocks.map(b => b.key));
  const pres = [...E.DEFAULT_BLOCKS, ...E.EXTRA_BLOCKS].filter(p => !used.has(p.key));
  openSheet('Neuer Block', () => `
    <p class="muted" data-st="margin:4px 0 12px">Vorlage wählen oder eigenen Block anlegen.</p>
    <div class="chips">${pres.map(p => `<button class="chip" data-a="bpreset" data-k="${p.key}">${p.icon} ${esc(p.name)}</button>`).join('')}</div>
    <label class="field"><span>Eigener Block</span><input class="input" id="nbName" placeholder="z. B. Fußball" maxlength="28"></label>
    <label class="field"><span>Monatsbudget</span><input class="input num" id="nbBudget" inputmode="decimal" placeholder="0"></label>
    <div class="btns"><button class="btn" data-a="bcreate">Anlegen</button></div>`);
}

// ----- Fixkosten verwalten -----
function fixedItemHtml(f) {
  const months = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${(+f.month || 1) === i + 1 ? 'selected' : ''}>${monthLong(i)}</option>`).join('');
  return `<div class="edit-item" data-id="${f.id}">
    <div class="head"><input class="input grow" data-in="fx" data-id="${f.id}" data-f="name" value="${esc(f.name)}" placeholder="Bezeichnung" maxlength="40">
      <input class="input num" data-in="fx" data-id="${f.id}" data-f="amount" value="${f.amount || ''}" placeholder="€" inputmode="decimal" data-st="width:96px;flex:none">
      <button class="del" data-a="fxdel" data-id="${f.id}" aria-label="Entfernen">${I.trash}</button></div>
    <div class="opts">
      <select class="input" data-in="fx" data-id="${f.id}" data-f="interval" aria-label="Intervall">${Object.entries(E.INTERVALS).map(([k, v]) => `<option value="${k}" ${f.interval === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
      <select class="input" data-in="fx" data-id="${f.id}" data-f="cat" aria-label="Kategorie">${Object.entries(E.FIXED_CATS).map(([k, v]) => `<option value="${k}" ${f.cat === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}</select>
      <input class="input num" data-in="fx" data-id="${f.id}" data-f="day" value="${f.day || ''}" placeholder="Tag" inputmode="numeric" aria-label="Tag im Monat">
    </div>
    ${f.interval !== 'monthly' ? `<div class="row" data-st="margin-top:8px"><span class="dim" data-st="font-size:13px;white-space:nowrap">fällig im</span><select class="input" data-in="fx" data-id="${f.id}" data-f="month" data-st="height:40px;font-size:15px">${months}</select></div>` : ''}
  </div>`;
}
function fixedEditor(inOnboarding = false) {
  const used = new Set(S.fixed.map(f => f.name));
  return `<div class="chips">${E.FIXED_TEMPLATES.filter(t => !used.has(t.name)).map(t => `<button class="chip add" data-a="fxadd" data-n="${esc(t.name)}">+ ${esc(t.name)}</button>`).join('')}<button class="chip add" data-a="fxadd" data-n="">+ Eigene</button></div>
  <div id="fxList">${S.fixed.map(fixedItemHtml).join('')}</div>
  <div class="card" data-st="margin-top:14px"><div class="row between"><span class="muted">Summe pro Monat</span><span class="num" data-st="font-weight:750;font-size:18px" data-live="fixed">${eur(E.fixedMonthly(S))}</span></div></div>
  <p class="hint">Jahres- und Quartalsbeiträge rechnet Kompass auf den Monat um – so ist das Geld da, wenn die Rechnung kommt. ${inOnboarding ? 'Du kannst alles später ändern.' : ''}</p>`;
}

// ----- Einkommen -----
function incomeItemHtml(i) {
  return `<div class="edit-item">
    <div class="head"><input class="input grow" data-in="inc" data-id="${i.id}" data-f="name" value="${esc(i.name)}" placeholder="Quelle" maxlength="40">
      <input class="input num" data-in="inc" data-id="${i.id}" data-f="amount" value="${i.amount || ''}" placeholder="netto €" inputmode="decimal" data-st="width:110px;flex:none">
      <button class="del" data-a="incdel" data-id="${i.id}" aria-label="Entfernen">${I.trash}</button></div>
    <div class="row" data-st="margin-top:8px;gap:12px"><span class="dim" data-st="font-size:14px">kommt am</span><input class="input num" data-in="inc" data-id="${i.id}" data-f="day" value="${i.day || ''}" placeholder="Tag" inputmode="numeric" data-st="width:70px;height:40px"><span class="dim" data-st="font-size:14px">.</span>
      <span class="grow"></span><span class="dim" data-st="font-size:14px">schwankt</span><label class="switch"><input type="checkbox" data-in="inc" data-id="${i.id}" data-f="variable" ${i.variable ? 'checked' : ''} aria-label="Betrag schwankt"><i></i></label></div>
  </div>`;
}
function incomeEditor() {
  return `<div class="chips">${['Gehalt', 'Nebenjob', 'Kindergeld', 'Bonus/Provision', 'Sonstiges'].map(n => `<button class="chip add" data-a="incadd" data-n="${n}">+ ${n}</button>`).join('')}</div>
  <div>${S.incomes.map(incomeItemHtml).join('')}</div>
  <div class="card" data-st="margin-top:14px"><div class="row between"><span class="muted">Monatlich netto</span><span class="num" data-st="font-weight:750;font-size:18px" data-live="income">${eur(E.incomeMonthly(S))}</span></div></div>
  <p class="hint">Trage Nettobeträge ein. Bei schwankendem Einkommen einen vorsichtigen Wert (z. B. den Durchschnitt deiner schwächeren Monate) – Überschüsse kannst du als „Einnahme extra“ buchen. Der Budget-Monat beginnt am Tag deiner größten Einnahme.</p>`;
}

// ----- Ziele -----
const GOAL_PRESETS = [
  { name: 'Notgroschen', icon: '🛟', emergency: true }, { name: 'Urlaub', icon: '✈️' }, { name: 'Auto', icon: '🚗' },
  { name: 'Umzug / Kaution', icon: '🏠' }, { name: 'Neues Handy', icon: '📱' }, { name: 'Investieren (ETF)', icon: '📈' }, { name: 'Geschenke', icon: '🎁' },
];
function openGoal(id = null) {
  const g = id ? goalById(id) : null;
  const d = g ? { ...g } : { id: null, name: '', icon: '🎯', target: '', saved: '', deadline: '', emergency: false };
  openSheet(g ? 'Ziel bearbeiten' : 'Neues Ziel', goalFormHtml, { data: d });
}
function goalFormHtml(d) {
  const hasEm = S.goals.some(g => g.emergency && g.id !== d.id);
  const target = parseAmount(d.target), saved = parseAmount(d.saved);
  const need = d.deadline && target > saved ? (target - saved) / Math.max(1, (diffDays(T(), d.deadline)) / 30.44) : 0;
  return `${d.id ? '' : `<div class="chips">${GOAL_PRESETS.filter(p => !(p.emergency && hasEm)).map(p => `<button class="chip" data-a="gpreset" data-n="${esc(p.name)}">${p.icon} ${esc(p.name)}</button>`).join('')}</div>`}
  <label class="field"><span>Name</span><input class="input" data-in="gf" data-f="name" value="${esc(d.name)}" placeholder="z. B. Japan-Reise" maxlength="32"></label>
  <div class="field"><span>Symbol</span><div class="chips">${GOAL_ICONS.map(i => `<button class="chip" data-a="gicon" data-i="${i}" aria-pressed="${d.icon === i}" data-st="padding:7px 10px;font-size:19px">${i}</button>`).join('')}</div></div>
  <div class="grid2"><label class="field"><span>Zielbetrag</span><input class="input num" data-in="gf" data-f="target" value="${esc(d.target)}" inputmode="decimal" placeholder="€"></label>
  <label class="field"><span>Schon gespart</span><input class="input num" data-in="gf" data-f="saved" value="${esc(d.saved)}" inputmode="decimal" placeholder="0 €"></label></div>
  <label class="field"><span>Bis wann? (optional)</span><input class="input" type="date" data-in="gf" data-f="deadline" value="${esc(d.deadline || '')}" min="${addDays(T(), 1)}"></label>
  ${d.emergency ? `<p class="hint">Empfehlung: 3 bis 6 Monatsausgaben. Für dich sind 3 Monate ≈ ${eur(E.emergencyTarget(S))}.</p>` : ''}
  <div class="card" data-st="margin-top:12px"><div class="row between"><span class="muted">Nötige Rate</span><span class="num" data-st="font-weight:750" id="gNeed">${need ? eur(need) + ' / Monat' : '–'}</span></div></div>
  <div class="btns${d.id ? ' two' : ''}">${d.id ? `<button class="btn danger" data-a="gdel">Löschen</button>` : ''}<button class="btn" data-a="gsave">${d.id ? 'Speichern' : 'Ziel anlegen'}</button></div>`;
}
function openDeposit(id) {
  const g = goalById(id);
  const gs = E.goalStatus(S, g, T());
  openSheet(`${g.icon} ${g.name}`, d => `
    <div class="seg"><button data-a="dmode" data-m="in" aria-pressed="${d.mode === 'in'}">Einzahlen</button><button data-a="dmode" data-m="out" aria-pressed="${d.mode === 'out'}">Entnehmen</button></div>
    <label class="field"><span>Betrag</span><input class="input num" id="depAmt" inputmode="decimal" placeholder="€" value="${d.mode === 'in' && gs.alloc ? Math.round(gs.alloc) : ''}"></label>
    <p class="hint">${d.mode === 'in' ? `Eingeplant sind ${eur(gs.alloc)} pro Monat. Noch ${eur(gs.need.rest)} bis zum Ziel.` : 'Entnahmen sind okay – genau dafür ist das Geld da. Kompass rechnet den Plan neu.'}</p>
    <div class="btns"><button class="btn" data-a="depsave" data-id="${id}">${d.mode === 'in' ? 'Einzahlen' : 'Entnehmen'}</button></div>`, { data: { mode: 'in' } });
}

// ----- Sparrate & Vorschlag -----
function savingsHtml(d) {
  const o = E.overview(S);
  const rest = Math.max(0, o.income - o.fixed);
  const sug = E.suggestSavings(S, T());
  const v = d.v ?? S.savings;
  return `<div class="amount-view"><div class="amount" id="svView">${eur(v)}<small>/Mon.</small></div><div class="muted" id="svRate">${pct(o.income ? v / o.income : 0)} deines Einkommens</div></div>
  <input type="range" class="slider" min="0" max="${Math.max(10, round10(rest))}" step="10" value="${v}" data-in="svslider" aria-label="Sparrate">
  <div class="card" data-st="margin-top:12px"><div class="kv"><span class="muted">Nach Fixkosten frei</span><span class="num">${eur(rest)}</span><span class="muted">Bleibt für Blöcke</span><span class="num" id="svFree">${eur(rest - v)}</span><span class="muted">Empfehlung</span><span class="num">${eur(sug)}</span></div></div>
  <p class="hint">Die Empfehlung deckt die Raten deiner Ziele und peilt 20 % an, lässt dir aber genug zum Leben. Die Blöcke werden anschließend passend neu verteilt.</p>
  <div class="btns two"><button class="btn ghost" data-a="svsug">Empfehlung</button><button class="btn" data-a="svsave">Übernehmen</button></div>`;
}
function suggestHtml() {
  const draft = JSON.parse(JSON.stringify(S));
  E.applySuggestion(draft, T());
  const learn = E.learnBudgets(S, T());
  const o = E.overview(draft);
  return `<p class="muted" data-st="margin:4px 0 12px;font-size:15px">So würde Kompass dein Geld aufteilen: erst Fixkosten, dann Sparen, der Rest nach Gewichtung auf deine Blöcke.</p>
  <div class="card"><div class="flow-row"><span>Sparen zuerst</span><span class="num">${eur(draft.savings)} <span class="dim">(jetzt ${eur(S.savings)})</span></span></div>
  ${draft.blocks.map(b => { const old = blockById(b.id)?.budget || 0; return `<div class="flow-row"><span>${esc(b.icon)} ${esc(b.name)}</span><span class="num">${eur(b.budget)} <span class="dim">${old !== b.budget ? `(jetzt ${eur(old)})` : ''}</span></span></div>`; }).join('')}
  <div class="flow-row total"><span>Bleibt unverplant</span><span class="num">${eur(o.unplanned)}</span></div></div>
  <div class="btns"><button class="btn" data-a="applysug">Vorschlag übernehmen</button></div>
  ${learn.ready && learn.list.length ? `<div class="section-title"><h2>Aus deinen Ausgaben gelernt</h2></div><div class="card list">${learn.list.map(l => `<div class="li"><div class="emo">${esc(l.block.icon)}</div><div class="grow"><div class="t">${esc(l.block.name)}: ${eur(l.from)} → ${eur(l.to)}</div><div class="s" data-st="white-space:normal">Ø ${eur(l.avg)} · ${esc(l.why)}</div></div></div>`).join('')}</div><div class="btns"><button class="btn ghost" data-a="applylearn">Gelerntes übernehmen</button></div>` : ''}
  <p class="hint">Einzelne Budgets änderst du jederzeit, indem du auf einen Block tippst.</p>`;
}

// ----- Einstellungen -----
function settingsHtml() {
  const pd = E.paydayOf(S);
  return `
  <label class="field"><span>Dein Name</span><input class="input" data-in="pname" value="${esc(S.profile.name)}" maxlength="24" placeholder="optional"></label>
  <div class="section-title"><h2>Einkommen</h2></div>${incomeEditor()}
  <label class="field"><span>Budget-Monat beginnt am</span><select class="input" data-in="payday"><option value="0" ${!S.settings.payday ? 'selected' : ''}>Automatisch (Tag ${pd})</option>${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}" ${+S.settings.payday === i + 1 ? 'selected' : ''}>${i + 1}. des Monats</option>`).join('')}</select></label>
  <div class="section-title"><h2>Sicherheit</h2></div>
  <div class="card" data-st="padding:4px 16px">
    <div class="form-row"><span>Face ID</span>${V.bio ? `<label class="switch"><input type="checkbox" data-in="bio" ${S.lock?.cred ? 'checked' : ''} aria-label="Face ID"><i></i></label>` : '<span class="dim" data-st="font-size:14px">hier nicht verfügbar</span>'}</div>
    <div class="form-row"><span>Automatisch sperren</span><select class="input" data-in="lockafter" data-st="width:auto;height:38px;font-size:15px">${[[0, 'sofort'], [60, 'nach 1 Min.'], [300, 'nach 5 Min.'], [900, 'nach 15 Min.']].map(([v, l]) => `<option value="${v}" ${+S.settings.lockAfter === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="form-row"><span>Code ändern</span><button class="link" data-a="pinchange">Ändern ›</button></div>
  </div>
  <p class="hint">Kompass hat keine Internetverbindung: Eine Sicherheitsrichtlinie verbietet jeden Netzwerkzugriff. Deine Daten liegen nur in diesem App-Speicher auf deinem iPhone.</p>
  <div class="section-title"><h2>Sicherung</h2></div>
  <div class="card">
    <label class="field" data-st="margin-top:0"><span>Passwort für die Sicherung (empfohlen)</span><input class="input" type="password" id="bkPw" autocomplete="new-password" placeholder="optional"></label>
    <div class="btns two"><button class="btn ghost" data-a="export">Sichern</button><button class="btn ghost" data-a="import">Wiederherstellen</button></div>
    <input type="file" id="bkFile" accept=".json,.kompass,application/json" hidden>
    <p class="hint" data-st="margin-left:0">Die Sicherung landet als Datei in „Dateien“. Mit Passwort ist sie AES-256-verschlüsselt. Ohne Sicherung sind deine Daten weg, wenn du die App vom Home-Bildschirm löschst.</p>
  </div>
  <div class="btns"><button class="btn danger" data-a="wipe">Alle Daten löschen</button></div>
  <p class="hint" data-st="text-align:center;margin-top:18px">Kompass 1.0 · offline · keine Werbung, kein Tracking</p>`;
}

// ----- Code ändern / setzen -----
function pinPadHtml(title, sub, len) {
  return `<div data-st="text-align:center"><div data-st="font-size:19px;font-weight:700;margin-top:6px">${esc(title)}</div><p class="muted" id="pinSub" data-st="min-height:21px;margin:6px 0 18px">${esc(sub)}</p>
    <div class="dots" id="pinDots" data-st="justify-content:center">${Array.from({ length: 6 }, (_, i) => `<i class="${i < len ? 'on' : ''}"></i>`).join('')}</div></div>
    <div class="pad" data-st="max-width:320px;margin:0 auto">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="pin" data-k="${k}">${k}</button>`).join('')}<span></span><button data-a="pin" data-k="0">0</button><button data-a="pin" data-k="del" aria-label="Löschen">${I.back}</button></div>`;
}

// ---------- Onboarding ----------
const OB_STEPS = 7;
function renderOnboarding() {
  const st = V.ob;
  const steps = `<div class="ob-steps" aria-hidden="true">${Array.from({ length: OB_STEPS - 1 }, (_, i) => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</div>`;
  const back = st > 0 ? '<button class="btn ghost" data-a="obback">Zurück</button>' : '';
  let body = '', next = '', cls = '';
  if (st === 0) {
    body = `<div class="welcome-logo"></div><h1>Willkommen bei Kompass</h1><p class="lead">Dein persönlicher Finanz-Kompass: klarer Überblick, ein ehrliches Budget und deine Ziele im Blick.</p>
      <div class="promise"><div class="pi">🔒</div><div><b>Nur auf deinem iPhone</b><span>Kein Konto, kein Server, keine Internetverbindung.</span></div></div>
      <div class="promise"><div class="pi">🧭</div><div><b>Budget, das mitdenkt</b><span>Fixkosten, Sparen zuerst, Blöcke für den Alltag.</span></div></div>
      <div class="promise"><div class="pi">🎯</div><div><b>Ziele, die du erreichst</b><span>Mit Plan, Prognose und Tipps, die wirklich sparen.</span></div></div>
      <label class="field" data-st="margin-top:26px"><span>Wie dürfen wir dich nennen? (optional)</span><input class="input" data-in="pname" value="${esc(S.profile.name)}" maxlength="24" placeholder="Vorname"></label>`;
    next = '<button class="btn" data-a="obnext">Los geht’s</button>';
  } else if (st === 1) {
    body = `<h1>Was kommt rein?</h1><p class="lead">Alle Einnahmen pro Monat – netto. Grobe Werte reichen völlig.</p>${incomeEditor()}`;
    next = `<button class="btn" data-a="obnext" ${E.incomeMonthly(S) > 0 ? '' : 'disabled'} id="obNext">Weiter</button>`;
  } else if (st === 2) {
    body = `<h1>Was geht fest ab?</h1><p class="lead">Miete, Verträge, Versicherungen, Abos. Tippe an, was du hast, und trag den Betrag ein.</p>${fixedEditor(true)}`;
    next = '<button class="btn" data-a="obnext">Weiter</button>';
  } else if (st === 3) {
    const keys = new Set(S.blocks.map(b => b.key));
    body = `<h1>Deine Alltags-Blöcke</h1><p class="lead">Für alles, was nicht fest ist. Wähle, was zu deinem Leben passt – Kompass verteilt das Geld sinnvoll.</p>
      <div class="chips">${[...E.DEFAULT_BLOCKS, ...E.EXTRA_BLOCKS].map(p => `<button class="chip" data-a="obblock" data-k="${p.key}" aria-pressed="${keys.has(p.key)}">${p.icon} ${esc(p.name)}</button>`).join('')}</div>
      <p class="hint">Eigene Blöcke (z. B. „Fußball“) kannst du später unter Budget anlegen.</p>`;
    next = `<button class="btn" data-a="obnext" ${S.blocks.length ? '' : 'disabled'}>Weiter</button>`;
  } else if (st === 4) {
    const em = S.goals.find(g => g.emergency);
    body = `<h1>Deine Ziele</h1><p class="lead">Wofür sparst du? Ein Notgroschen kommt zuerst – er schützt alles andere.</p>
      ${S.goals.map(g => `<div class="card li" data-st="padding:12px 16px"><div class="emo">${esc(g.icon)}</div><div class="grow"><div class="t">${esc(g.name)}</div><div class="s">${eur(g.saved)} von ${eur(g.target)}${g.deadline ? ' · bis ' + dateShort(g.deadline) : ''}</div></div><button class="link" data-a="goaledit" data-id="${g.id}">Ändern</button></div>`).join('')}
      <div class="btns"><button class="btn ghost" data-a="goalnew">+ Ziel hinzufügen</button></div>
      ${!em ? `<p class="hint">Tipp: Lege zuerst einen Notgroschen an (≈ ${eur(E.emergencyTarget(S))}).</p>` : ''}`;
    next = '<button class="btn" data-a="obnext">Weiter</button>';
  } else if (st === 5) {
    const o = E.overview(S);
    body = `<h1>Dein Plan</h1><p class="lead">So sieht ein seriöses Budget für dich aus. Alles lässt sich anpassen.</p>
      <div class="card">
        <div class="flow-row"><span>Einkommen</span><span class="num">${eur(o.income)}</span></div>
        <div class="flow-row"><span class="muted">− Fixkosten</span><span class="num muted">${eur(o.fixed)}</span></div>
        <div class="flow-row"><span class="muted">− Sparen zuerst</span><span class="num muted">${eur(o.savings)} <button class="link" data-a="savings" data-st="margin-left:6px">ändern</button></span></div>
        <div class="flow-row total"><span>Für deine Blöcke</span><span class="num">${eur(o.free)}</span></div>
      </div>
      ${o.free < 0 ? '<div class="card tip bad" data-st="margin-top:12px"><div class="ti">!</div><div><h3>Das geht nicht auf</h3><p>Deine Fixkosten sind höher als dein Einkommen. Prüfe die Beträge – oder senke die Sparrate.</p></div><span></span></div>' : ''}
      <div class="section-title"><h2>Pro Monat</h2></div>
      <div class="card list">${S.blocks.map(b => `<div class="li"><div class="emo">${esc(b.icon)}</div><div class="grow"><div class="t">${esc(b.name)}</div><div class="s">${b.type === 'need' ? 'Bedarf' : 'Wunsch'} · ≈ ${eur(b.budget / 30.44 * 7)} pro Woche</div></div><input class="input num" data-in="obbudget" data-id="${b.id}" value="${b.budget}" inputmode="decimal" data-st="width:90px;height:40px;text-align:right"></div>`).join('')}</div>
      <div class="card" data-st="margin-top:12px"><div class="row between"><span class="muted">Unverplant</span><span class="num" data-live="unplanned" data-st="font-weight:750">${eur(o.unplanned)}</span></div></div>`;
    next = '<button class="btn" data-a="obnext">Passt so</button>';
  } else if (st === 6) {
    cls = ' center';
    if (V.pinStage === 'bio') {
      body = `<div data-st="text-align:center;margin-top:40px"><div data-st="font-size:64px">🔐</div><h1 data-st="margin-top:12px">Face ID aktivieren?</h1><p class="lead">Dann öffnest du Kompass mit einem Blick. Der Code bleibt als Ersatz.</p></div>`;
      next = `<button class="btn" data-a="obbio">Face ID aktivieren</button><button class="btn ghost" data-a="obfinish">Später</button>`;
    } else {
      body = `<h1>${V.pin1 ? 'Code bestätigen' : 'Code festlegen'}</h1><p class="lead">${V.pin1 ? 'Bitte noch einmal eingeben.' : '6 Ziffern, mit denen nur du Kompass öffnest.'}</p>${pinPadHtml('', V.lockMsg, V.pin.length)}`;
    }
  }
  app.innerHTML = `<div class="ob${cls}">${steps}<div class="ob-body">${body}</div><div class="ob-foot">${next}${st > 0 && !(st === 6 && V.pinStage === 'bio') ? back : ''}</div></div>`;
  applyCss(app);
}

async function obNext() {
  if (V.ob === 3 && S.blocks.length) E.applySuggestion(S, T());
  if (V.ob === 4) E.applySuggestion(S, T());
  if (V.ob === 1) {
    for (const i of S.incomes) if (!i.day) i.day = 1;
  }
  V.ob = Math.min(OB_STEPS - 1, V.ob + 1);
  if (V.ob === 3 && !S.blocks.length) S.blocks = E.DEFAULT_BLOCKS.map(E.makeBlock);
  V.pin = ''; V.pin1 = null; V.lockMsg = ''; V.pinStage = 'pin';
  commit();
  window.scrollTo(0, 0);
}

async function finishOnboarding() {
  S.settings.onboarded = true;
  commit();
  await save(S, true);
  persist();
  toast('Alles eingerichtet. Willkommen! 🎉');
}

// ---------- Sperre ----------
function renderLock() {
  const wait = S.lock ? Math.max(0, (S.lock.until || 0) - Date.now()) : 0;
  app.innerHTML = `<div class="lock"><div class="boot-logo"></div><h1>Kompass ist gesperrt</h1><p id="lockMsg">${esc(wait ? `Zu viele Versuche – bitte ${Math.ceil(wait / 1000)} s warten` : V.lockMsg || 'Code eingeben')}</p>
    <div class="dots" id="lockDots">${Array.from({ length: 6 }, (_, i) => `<i class="${i < V.pin.length ? 'on' : ''}"></i>`).join('')}</div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="unlock" data-k="${k}">${k}</button>`).join('')}
    ${S.lock?.cred && V.bio ? `<button class="plain" data-a="bio" aria-label="Mit Face ID entsperren">${I.face}</button>` : '<button class="plain" data-a="forgot">Vergessen?</button>'}
    <button data-a="unlock" data-k="0">0</button><button class="plain" data-a="unlock" data-k="del" aria-label="Löschen">${I.back}</button></div>
    ${S.lock?.cred && V.bio ? '<button class="link" data-a="forgot" data-st="margin-top:22px;font-size:14px;color:var(--text-3)">Code vergessen?</button>' : ''}</div>`;
  if (wait) setTimeout(() => V.locked && renderLock(), 1000);
}
function lockNow() {
  if (!S?.lock || V.locked) return;
  while (stack.length) { const sh = stack.pop(); sh.wrap.remove(); }
  V.locked = true; V.pin = ''; V.lockMsg = '';
  render();
}
async function unlockKey(k) {
  if (!S.lock || (S.lock.until || 0) > Date.now()) return;
  if (k === 'del') V.pin = V.pin.slice(0, -1);
  else if (V.pin.length < 6) V.pin += k;
  const dots = document.getElementById('lockDots');
  if (dots) dots.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < V.pin.length));
  if (V.pin.length === 6) {
    const ok = await checkPin(S.lock, V.pin);
    if (ok) { S.lock.fails = 0; S.lock.until = 0; save(S); unlocked(); }
    else {
      S.lock.fails = (S.lock.fails || 0) + 1;
      const p = penalty(S.lock.fails);
      S.lock.until = p ? Date.now() + p : 0;
      save(S, true);
      V.pin = '';
      V.lockMsg = S.lock.fails >= 3 && !p ? `Falscher Code (${S.lock.fails}/5)` : 'Falscher Code';
      renderLock();
      document.getElementById('lockDots')?.classList.add('shake');
    }
  }
}
function unlocked() {
  V.locked = false; V.pin = ''; V.lockMsg = '';
  render();
}
async function tryBio() {
  try {
    if (await bioUnlock(S.lock.cred)) unlocked();
  } catch (e) {
    V.lockMsg = 'Face ID abgebrochen – Code eingeben';
    renderLock();
  }
}

// ---------- Aktionen ----------
const A = {
  tab: el => { V.tab = el.dataset.t; render(); },
  seg: el => { V.seg = el.dataset.s; render(); },
  add: () => openAdd(),
  edittx: el => { const t = S.tx.find(x => x.id === el.dataset.id); if (t) openAdd(t); },
  closesheet: () => closeSheet(),
  undo: () => { if (V.undo) { V.undo(); V.undo = null; document.getElementById('toast').classList.remove('show'); } },
  lock: () => lockNow(),
  settings: () => openSheet('Einstellungen', settingsHtml, { onClose: () => commit() }),
  dismiss: el => { S.dismissed[el.dataset.id] = T(); commit(); },
  tipgo: el => {
    const a = el.dataset.act;
    if (a === 'suggest') A.suggest();
    else if (a === 'fixed') { V.tab = 'budget'; V.seg = 'fixed'; render(); }
    else if (a === 'goals') { V.tab = 'goals'; render(); }
    else if (a === 'add') openAdd();
  },
  bar: el => {
    V.barSel = +el.dataset.i;
    const hist = E.history(S, 6, T());
    const card = el.closest('.chart');
    card.innerHTML = monthChart(hist) + `<div class="tt" id="barTip">${barTip(hist, V.barSel)}</div>`;
  },

  // Eintragen
  kind: el => { topSheet().data.kind = el.dataset.k; refreshSheet(); },
  key: el => keyPress(el.dataset.k),
  pickblock: el => {
    topSheet().data.block = el.dataset.id;
    el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el));
  },
  date: el => { topSheet().data.date = el.dataset.d; refreshSheet(); },
  savetx: () => saveTx(),
  deltx: () => {
    const d = topSheet().data;
    const i = S.tx.findIndex(x => x.id === d.id);
    if (i < 0) return;
    const [t] = S.tx.splice(i, 1);
    closeSheet(false); commit();
    toast('Eintrag gelöscht', () => { S.tx.push(t); commit(); });
  },

  // Blöcke
  block: el => openBlock(el.dataset.id),
  bicon: el => { blockById(el.dataset.id).icon = el.dataset.i; save(S); refreshSheet(); },
  btype: el => { blockById(el.dataset.id).type = el.dataset.t; save(S); refreshSheet(); },
  bdel: async el => {
    const b = blockById(el.dataset.id);
    if (!(await confirmBox(`„${b.name}“ löschen? Bisherige Einträge bleiben in der Statistik erhalten.`))) return;
    S.blocks = S.blocks.filter(x => x !== b);
    closeSheet(false); commit(); toast('Block gelöscht');
  },
  blocknew: () => newBlock(),
  bpreset: el => {
    const p = [...E.DEFAULT_BLOCKS, ...E.EXTRA_BLOCKS].find(x => x.key === el.dataset.k);
    const free = Math.max(0, E.overview(S).unplanned);
    S.blocks.push(E.makeBlock({ ...p, budget: Math.min(free, 50) - (Math.min(free, 50) % 5) }));
    closeSheet(false); commit(); toast(`${p.icon} ${p.name} angelegt – Budget anpassen per Tipp`);
  },
  bcreate: () => {
    const name = document.getElementById('nbName').value.trim();
    if (!name) { toast('Bitte einen Namen eingeben'); return; }
    S.blocks.push(E.makeBlock({ name, icon: '📦', budget: parseAmount(document.getElementById('nbBudget').value) }));
    closeSheet(false); commit(); toast('Block angelegt');
  },

  // Fixkosten
  fixedmanage: () => openSheet('Fixkosten', () => fixedEditor(), { onClose: () => commit() }),
  fxadd: el => {
    const t = E.FIXED_TEMPLATES.find(x => x.name === el.dataset.n) || { name: '', cat: 'sonstiges' };
    S.fixed.push({ id: uid(), name: t.name, amount: 0, interval: t.interval || 'monthly', cat: t.cat, sub: !!t.sub, day: 1, month: new Date().getMonth() + 1, review: null });
    save(S);
    rerenderEditor();
    setTimeout(() => { const items = document.querySelectorAll('.edit-item'); const last = items[items.length - 1]; last?.querySelector(t.name ? '[data-f=amount]' : '[data-f=name]')?.focus(); }, 30);
  },
  fxdel: el => { S.fixed = S.fixed.filter(f => f.id !== el.dataset.id); save(S); rerenderEditor(); },
  review: el => { const f = S.fixed.find(x => x.id === el.dataset.id); f.review = f.review === el.dataset.r ? null : el.dataset.r; commit(); },

  // Einkommen
  incadd: el => { S.incomes.push({ id: uid(), name: el.dataset.n, amount: 0, day: 1, variable: el.dataset.n === 'Bonus/Provision' }); save(S); rerenderEditor(); setTimeout(() => { const items = document.querySelectorAll('[data-in=inc][data-f=amount]'); items[items.length - 1]?.focus(); }, 30); },
  incdel: el => { S.incomes = S.incomes.filter(i => i.id !== el.dataset.id); save(S); rerenderEditor(); },

  // Ziele
  goalnew: () => openGoal(),
  goaledit: el => openGoal(el.dataset.id),
  gpreset: el => {
    const p = GOAL_PRESETS.find(x => x.name === el.dataset.n);
    const d = topSheet().data;
    Object.assign(d, { name: p.name, icon: p.icon, emergency: !!p.emergency });
    if (p.emergency && !d.target) d.target = String(E.emergencyTarget(S));
    refreshSheet();
  },
  gicon: el => { topSheet().data.icon = el.dataset.i; refreshSheet(); },
  gsave: () => {
    const d = topSheet().data;
    const target = parseAmount(d.target), saved = parseAmount(d.saved);
    if (!d.name.trim()) { toast('Bitte einen Namen eingeben'); return; }
    if (!(target > 0)) { toast('Bitte einen Zielbetrag eingeben'); return; }
    const vals = { name: d.name.trim(), icon: d.icon, target, saved, deadline: d.deadline || null, emergency: !!d.emergency };
    if (d.id) Object.assign(goalById(d.id), vals);
    else S.goals.push({ id: uid(), created: T(), ...vals });
    if (!S.settings.onboarded) E.applySuggestion(S, T());
    closeSheet(false); commit(); toast(d.id ? 'Ziel gespeichert' : `${d.icon} Ziel angelegt`);
  },
  gdel: async () => {
    const d = topSheet().data;
    if (!(await confirmBox(`Ziel „${d.name}“ löschen?`))) return;
    S.goals = S.goals.filter(g => g.id !== d.id);
    closeSheet(false); commit(); toast('Ziel gelöscht');
  },
  deposit: el => openDeposit(el.dataset.id),
  dmode: el => { topSheet().data.mode = el.dataset.m; refreshSheet(); },
  depsave: el => {
    const g = goalById(el.dataset.id);
    const v = parseAmount(document.getElementById('depAmt').value);
    if (!(v > 0)) { toast('Bitte einen Betrag eingeben'); return; }
    const out = topSheet().data.mode === 'out';
    const amt = out ? -Math.min(v, g.saved) : v;
    const wasDone = g.saved >= g.target;
    g.saved = Math.max(0, Math.round((g.saved + amt) * 100) / 100);
    S.tx.push({ id: uid(), kind: 'save', goal: g.id, amount: amt, date: T(), note: '', ts: Date.now() });
    closeSheet(false); commit();
    toast(!wasDone && g.saved >= g.target ? `🎉 ${g.name} erreicht!` : out ? 'Entnommen' : `${eur(v)} gespart – stark!`);
  },

  // Sparrate / Vorschlag
  savings: () => openSheet('Sparrate', savingsHtml, { data: {} }),
  svsug: () => { topSheet().data.v = E.suggestSavings(S, T()); refreshSheet(); },
  svsave: () => {
    const v = topSheet().data.v ?? S.savings;
    S.savings = v;
    const free = Math.max(0, E.incomeMonthly(S) - E.fixedMonthly(S) - v);
    const res = E.distribute(S, free);
    for (const b of S.blocks) b.budget = res[b.id];
    closeSheet(false); commit(); toast('Sparrate übernommen, Blöcke neu verteilt');
  },
  suggest: () => openSheet('Budget-Vorschlag', suggestHtml),
  applysug: () => { E.applySuggestion(S, T()); closeSheet(false); commit(); toast('Vorschlag übernommen ✓'); },
  applylearn: () => {
    const l = E.learnBudgets(S, T());
    for (const x of l.list) x.block.budget = x.to;
    if (topSheet()) closeSheet(false);
    commit(); toast('Budgets angepasst ✓');
  },

  // Sicherheit / Daten
  pinchange: () => { V.pin = ''; V.pin1 = null; V.pinOld = !!S.lock; openSheet('Code ändern', () => pinPadHtml(V.pinOld ? 'Aktueller Code' : V.pin1 ? 'Neuen Code bestätigen' : 'Neuer Code', V.lockMsg, V.pin.length), { onClose: () => { V.pin = ''; V.pin1 = null; V.lockMsg = ''; } }); },
  pin: el => pinKey(el.dataset.k),
  unlock: el => unlockKey(el.dataset.k),
  bio: () => tryBio(),
  forgot: async () => {
    const ok = await confirmBox('Ohne Code gibt es keinen Zugang – das ist der Schutz. Du kannst Kompass zurücksetzen (alle Daten werden gelöscht) und danach eine Sicherung wiederherstellen.', 'Zurücksetzen');
    if (ok) { await wipe(); location.reload(); }
  },
  export: async () => {
    const pw = document.getElementById('bkPw')?.value || '';
    const text = await exportBackup(S, pw);
    const name = `kompass-sicherung-${T()}${pw ? '-verschluesselt' : ''}.json`;
    const file = new File([text], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Kompass-Sicherung' }); toast('Sicherung erstellt'); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Sicherung gespeichert');
  },
  import: () => document.getElementById('bkFile')?.click(),
  wipe: async () => {
    if (!(await confirmBox('Alle Einträge, Ziele und Einstellungen werden endgültig von diesem Gerät gelöscht.', 'Alles löschen'))) return;
    await wipe(); location.reload();
  },
  cfyes: () => { topSheet().data.ok = true; closeSheet(false); },
  cfno: () => closeSheet(false),

  // Onboarding
  obnext: () => obNext(),
  obback: () => { V.ob = Math.max(0, V.ob - 1); V.pin = ''; V.pin1 = null; V.lockMsg = ''; V.pinStage = 'pin'; render(); },
  obblock: el => {
    const k = el.dataset.k;
    const i = S.blocks.findIndex(b => b.key === k);
    if (i >= 0) S.blocks.splice(i, 1);
    else S.blocks.push(E.makeBlock([...E.DEFAULT_BLOCKS, ...E.EXTRA_BLOCKS].find(p => p.key === k)));
    save(S); render();
  },
  obbio: async () => {
    try { S.lock.cred = await bioRegister(S.profile.name); save(S); toast('Face ID aktiviert'); }
    catch (e) { toast('Face ID nicht eingerichtet – geht auch später'); }
    finishOnboarding();
  },
  obfinish: () => finishOnboarding(),
};

function rerenderEditor() {
  if (stack.length) refreshSheet(); else render();
}

async function pinKey(k) {
  if (k === 'del') V.pin = V.pin.slice(0, -1);
  else if (V.pin.length < 6) V.pin += k;
  const dots = document.getElementById('pinDots');
  if (dots) dots.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < V.pin.length));
  if (V.pin.length < 6) return;
  const pin = V.pin;
  V.pin = '';
  const inSheet = stack.length > 0;
  const redraw = () => (inSheet ? refreshSheet() : render());
  if (inSheet && V.pinOld) {
    if (await checkPin(S.lock, pin)) { V.pinOld = false; V.lockMsg = ''; }
    else V.lockMsg = 'Falscher Code';
    return redraw();
  }
  if (!V.pin1) { V.pin1 = pin; V.lockMsg = ''; return redraw(); }
  if (V.pin1 !== pin) { V.pin1 = null; V.lockMsg = 'Codes stimmen nicht überein – neu beginnen'; redraw(); document.getElementById('pinDots')?.classList.add('shake'); return; }
  const cred = S.lock?.cred || null;
  S.lock = await makeLock(pin);
  S.lock.cred = cred;
  V.pin1 = null; V.lockMsg = '';
  await save(S, true);
  if (inSheet) { closeSheet(false); toast('Code geändert'); return; }
  if (V.bio) { V.pinStage = 'bio'; render(); }
  else finishOnboarding();
}

// ---------- Eingaben ----------
function updateLive() {
  const o = E.overview(S);
  const map = { income: eur(o.income), fixed: eur(o.fixed), unplanned: eur(o.unplanned) };
  document.querySelectorAll('[data-live]').forEach(el => { el.textContent = map[el.dataset.live] ?? el.textContent; });
  const nb = document.getElementById('obNext');
  if (nb && V.ob === 1) nb.disabled = !(o.income > 0);
}

const IN = {
  pname: el => { S.profile.name = el.value.trim(); save(S); },
  txnote: el => { topSheet().data.note = el.value; },
  txdate: el => { if (el.value) { topSheet().data.date = el.value > T() ? T() : el.value; } },
  inc: el => {
    const i = S.incomes.find(x => x.id === el.dataset.id); if (!i) return;
    const f = el.dataset.f;
    i[f] = f === 'amount' ? parseAmount(el.value) : f === 'day' ? clamp(parseInt(el.value) || 1, 1, 31) : f === 'variable' ? el.checked : el.value;
    save(S); updateLive();
  },
  fx: el => {
    const x = S.fixed.find(y => y.id === el.dataset.id); if (!x) return;
    const f = el.dataset.f;
    x[f] = f === 'amount' ? parseAmount(el.value) : f === 'day' ? clamp(parseInt(el.value) || 1, 1, 31) : f === 'month' ? +el.value : el.value;
    if (f === 'cat') x.sub = el.value === 'abo';
    save(S); updateLive();
    if (f === 'interval') rerenderEditor();
  },
  bbudget: el => { blockById(el.dataset.id).budget = parseAmount(el.value); save(S); },
  bname: el => { const v = el.value.trim(); if (v) { blockById(el.dataset.id).name = v; save(S); } },
  obbudget: el => { blockById(el.dataset.id).budget = parseAmount(el.value); save(S); updateLive(); },
  gf: el => {
    topSheet().data[el.dataset.f] = el.value;
    const d = topSheet().data, t = parseAmount(d.target), s = parseAmount(d.saved);
    const need = d.deadline && t > s ? (t - s) / Math.max(1, diffDays(T(), d.deadline) / 30.44) : 0;
    const n = document.getElementById('gNeed'); if (n) n.textContent = need ? eur(need) + ' / Monat' : '–';
  },
  svslider: el => {
    const v = +el.value; topSheet().data.v = v;
    const o = E.overview(S), rest = o.income - o.fixed;
    document.getElementById('svView').innerHTML = eur(v) + '<small>/Mon.</small>';
    document.getElementById('svRate').textContent = pct(o.income ? v / o.income : 0) + ' deines Einkommens';
    document.getElementById('svFree').textContent = eur(rest - v);
  },
  payday: el => { S.settings.payday = +el.value; save(S); },
  lockafter: el => { S.settings.lockAfter = +el.value; save(S); },
  bio: async el => {
    if (el.checked) {
      try { S.lock.cred = await bioRegister(S.profile.name); toast('Face ID aktiviert'); }
      catch { el.checked = false; toast('Face ID konnte nicht eingerichtet werden'); }
    } else { S.lock.cred = null; toast('Face ID deaktiviert'); }
    save(S);
  },
};

// Blöcke: Bearbeiten im Sheet beim Schließen in die Übersicht übernehmen
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || t.disabled) return;
  const fn = A[t.dataset.a];
  if (fn) { e.preventDefault(); Promise.resolve(fn(t, e)).catch(err => { console.error(err); toast('Da ging etwas schief – bitte nochmal'); }); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-a]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.matches('input.input:not([type=date])')) e.target.blur();
  if (e.key === 'Escape' && stack.length) closeSheet();
});
const onInput = e => {
  const el = e.target.closest('[data-in]');
  if (!el) return;
  const k = el.dataset.in;
  // Text-/Zahlfelder bei jeder Eingabe, Auswahl/Schalter bei change
  if (e.type === 'input' && (el.type === 'checkbox' || el.tagName === 'SELECT' || k === 'bio')) return;
  if (e.type === 'change' && el.tagName === 'INPUT' && el.type !== 'checkbox' && el.type !== 'date' && el.type !== 'range') return;
  IN[k]?.(el);
};
document.addEventListener('input', onInput);
document.addEventListener('change', onInput);
document.addEventListener('change', async e => {
  if (e.target.id !== 'bkFile' || !e.target.files?.[0]) return;
  const text = await e.target.files[0].text();
  e.target.value = '';
  const pw = document.getElementById('bkPw')?.value || '';
  if (backupNeedsPassword(text) && !pw) { toast('Bitte zuerst das Passwort der Sicherung eingeben'); return; }
  try {
    const restored = await importBackup(text, pw);
    if (!(await confirmBox('Die Sicherung ersetzt alle aktuellen Daten auf diesem Gerät.', 'Wiederherstellen', false))) return;
    restored.lock = S.lock; restored.settings.onboarded = true;
    S = restored;
    await save(S, true);
    while (stack.length) closeSheet(false);
    render(); toast('Sicherung wiederhergestellt ✓');
  } catch (err) { toast(err.message || 'Wiederherstellen fehlgeschlagen'); }
});

// Datenschutz beim App-Wechsel + automatische Sperre
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    document.body.classList.add('hidden-app');
    V.hiddenAt = Date.now();
    flush();
  } else {
    document.body.classList.remove('hidden-app');
    if (S?.lock && S.settings.onboarded && Date.now() - V.hiddenAt >= (S.settings.lockAfter ?? 60) * 1000) lockNow();
    else if (S && !V.locked && S.settings.onboarded) render(); // neuer Tag → Zahlen aktualisieren
  }
});
window.addEventListener('pagehide', () => flush());

// ---------- Start ----------
async function boot() {
  S = await load();
  V.bio = await bioAvailable();
  if (S.lock && S.settings.onboarded) V.locked = true;
  else if (S.settings.onboarded && !S.lock) { V.ob = 6; S.settings.onboarded = false; } // Code fehlt → festlegen
  render();
  if (V.locked && S.lock?.cred && V.bio) setTimeout(() => { if (V.locked) tryBio(); }, 350);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.addEventListener('error', e => console.error('Kompass:', e.message));
boot();

// Für Tests
window.__kompass = { get S() { return S; }, V, E };
