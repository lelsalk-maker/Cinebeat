/* Oberfläche: Zustand, Zeitleiste, Pult, Blätter, Protokoll, KI-Paket, Akte */
const MOB=()=>matchMedia('(max-width:899px),(hover:none) and (pointer:coarse)').matches;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const now=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const uid=()=>Math.random().toString(36).slice(2,9);
const IC={
  check:'<svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  x:'<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back:'<svg class="i" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  plus:'<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'
};

/* ---------- Zustand ---------- */
const KEY='vmitschrift-v1',APP_URL='https://lelsalk-maker.github.io/Cinebeat/mitschrift/';
let db={cases:[],cur:null,set:{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.cases)&&s.cases.length)db=s}catch(e){}
db.set=Object.assign({fs:'m',autoWho:true,times:false,notes:true,summary:true,team:[{k:'JA',n:'Jonas',g:'m'},{k:'JS',n:'Julius',g:'m'},{k:'AdM',n:'Antonio',g:'m'},{k:'JD',n:'Julia',g:'w'},{k:'LE',n:'Luca',g:'m'}],lastTeam:[]},db.set||{});
TEAM=db.set.team;
function samples(){
  const V={id:uid(),beispiel:true,gebiet:'vergabe',wir:'KL',gericht:'Vergabekammer Musterland',az:'VK 2-45/26',datum:today(),typ:'muendl',saal:'Sitzungssaal 3',gegenstand:'Unterhaltsreinigung Schulgebäude, Los 2 (EU-weites offenes Verfahren)',besetzung:'Vorsitzende Dr. Roth, hauptamtliche Beisitzerin Beck, ehrenamtlicher Beisitzer Kühn',gform:'vors',
    klName:'Hanse Gebäudedienste GmbH',kvName:'Rechtsanwältin Dr. Meyer',klPers:'der Geschäftsführer Herr Asmus',bkName:'Stadt Musterstadt',bvName:'Rechtsanwalt Vogt',bkDa:'Frau Lind von der Zentralen Vergabestelle',bgName:'Clean & Care Service GmbH',bgvName:'Rechtsanwältin Schulz',
    g:{},zeugen:[],kuerzel:'Kalk. = Kalkulation',qs:[{id:'q1',t:'Rechtzeitigkeit der Rüge (§ 160 Abs. 3 GWB)',done:false},{id:'q2',t:'Eignung / Referenzen',done:false},{id:'q3',t:'Akteneinsicht / Schwärzungen (§ 165 GWB)',done:false}],entries:[]};
  let E=(t,o)=>V.entries.push({id:uid(),t,...o});
  E('10:02',{kind:'ev',ev:'aufruf',d:{}});E('10:02',{kind:'ev',ev:'anw',d:{}});E('10:04',{kind:'ev',ev:'eroert',d:{}});
  E('10:06',{kind:'say',role:'G',act:'hinw',note:'die Rüge der ASt dürfte nicht verspätet sein'});
  E('10:08',{kind:'say',role:'BV',act:'erkl',note:'die Rüge ist erst 14 Tage nach der VorabI eingegangen'});
  E('10:11',{kind:'say',role:'G',act:'frage',note:'hat die AG das Ang. der BGl nach § 60 VgV aufgeklärt?'});
  E('10:12',{kind:'say',role:'BV',act:'erkl',note:'die Aufkl. ist mit Schreiben v. 3.11. erfolgt, die Kalk. war auskömmlich'});
  E('10:13',{kind:'say',role:'KV',act:'bestr',note:'die Auskömmlichkeit der Kalk. der BGl',imp:true});
  E('10:15',{kind:'say',role:'BGV',act:'erkl',note:'die BGl hat alle Mindestanf. erfüllt'});
  E('10:18',{kind:'ev',ev:'akte',d:{wer:'KL',umf:'den VV zur Angebotswertung'}});
  E('10:25',{kind:'ev',ev:'antrV',d:{ss:'2026-11-10',bl:'1 ff.',ag:'den Nachprüfungsantrag zurückzuweisen',bgl:'an',hinz:'ja'}});
  E('10:27',{kind:'say',role:'KV',act:'erkl',note:'sie wird zu den geschwärzten Passagen ergänzend vortragen',ask:true});
  E('10:28',{kind:'say',role:'KL',act:'notiz',note:'Frist § 167 GWB prüfen: 5 Wochen ab Eingang NPA'});
  const Z={id:uid(),beispiel:true,gebiet:'zivil',wir:'BK',gericht:'Landgericht Musterstadt',az:'2 O 318/26',datum:today(),typ:'haupt',saal:'112',besetzung:'Richterin am Landgericht Wolff als Einzelrichterin',gform:'gericht',
    klName:'Krüger Fliesen & Bau GmbH',kvName:'Rechtsanwalt Hoffmann',klPers:'der Geschäftsführer Herr Krüger',bkName:'Thomas Berger',bvName:'Rechtsanwältin Aydin',bkDaP:true,g:{},zeugen:[],kuerzel:'',entries:[]};
  E=(t,o)=>Z.entries.push({id:uid(),t,...o});
  E('13:30',{kind:'ev',ev:'aufruf',d:{}});E('13:30',{kind:'ev',ev:'anw',d:{}});E('13:32',{kind:'ev',ev:'eroert',d:{}});
  E('13:34',{kind:'say',role:'G',act:'hinw',note:'die Abn. dürfte durch Ingebrauchnahme erfolgt sein'});
  E('13:36',{kind:'say',role:'BV',act:'erkl',note:'die Fliesen im Bad hatten bei Einzug bereits Risse'});
  E('13:38',{kind:'say',role:'G',act:'frage',note:'wann ist die Mängelrüge erfolgt?'});
  E('13:38',{kind:'say',role:'BV',act:'erkl',note:'die Rüge ist per E-Mail v. 12.3. erfolgt'});
  E('13:39',{kind:'say',role:'KV',act:'bestr',note:'den Zugang der E-Mail',imp:true});
  E('13:41',{kind:'ev',ev:'anhoer',d:{wer:'BK'}});
  E('13:42',{kind:'say',role:'BK',act:'erkl',note:'ich habe die Mail am 12.3. abends an das Büro geschickt'});
  E('13:47',{kind:'ev',ev:'antr',d:{ss:'2026-09-02',bl:'1 ff.',bk:'die Klage abzuweisen'}});
  E('13:50',{kind:'say',role:'G',act:'vgl',note:'Zahlg von 6.500 EUR an die Kl., Kosten gegeneinander aufgehoben'});
  E('13:52',{kind:'say',role:'BV',act:'erkl',note:'der Bekl. will sich das bis Freitag überlegen',ask:true});
  E('13:53',{kind:'say',role:'BK',act:'notiz',note:'Mandant: Sendeprotokoll der E-Mail besorgen'});
  return[V,Z];
}
db.cases.forEach(c=>{if(!c.gebiet)c.gebiet='arbeit';c.entries=c.entries||[];c.zeugen=c.zeugen||[];c.g=c.g||{}});
if(!db.cases.length||db.cases.every(c=>c.beispiel)){const s=samples();db.cases=s;db.cur=s[0].id}
const C=()=>db.cases.find(c=>c.id===db.cur)||db.cases[0];
let saveWarned=false;
function save(){let j;try{j=JSON.stringify(db);localStorage.setItem(KEY,j)}catch(e){if(!saveWarned){saveWarned=true;toast('Speicher knapp – bitte unter „Vorbereiten“ eine Sicherung teilen')}}mirror(j)}
/* Zweite Kopie in IndexedDB: hilft, wenn localStorage geleert oder beschädigt wird */
const idb=()=>new Promise((res,rej)=>{try{const r=indexedDB.open('vmitschrift',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});
let mirT=0;
function mirror(j){clearTimeout(mirT);mirT=setTimeout(()=>{try{j=j||JSON.stringify(db);if(!db.cases.some(c=>!c.beispiel))return;idb().then(d=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(j,'db');t.oncomplete=()=>d.close()}).catch(()=>{})}catch(e){}},400)}
function idbGet(){return idb().then(d=>new Promise(res=>{const r=d.transaction('kv').objectStore('kv').get('db');r.onsuccess=()=>{d.close();res(r.result)};r.onerror=()=>{d.close();res(null)}})).catch(()=>null)}
function backupNow(){const real=db.cases.filter(c=>!c.beispiel);if(!real.length){toast('Noch keine eigene Verhandlung zum Sichern');return}
  db.set.lastBackup=Date.now();save();shareOrSave(`Mitschrift-Sicherung-${today()}.json`,'application/json',JSON.stringify({app:'vmitschrift',v:1,at:new Date().toISOString(),cases:real},null,1));if(st.tab==='akte')setTimeout(renderAkte,800)}
const inFrame=(()=>{try{return window.top!==window}catch(e){return true}})();
const standalone=()=>!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
function storeHint(){
  if(inFrame)return`<p class="hint"><b>Vorschau-Fenster:</b> Hier ist dauerhaftes Speichern nicht garantiert. Für die echte Arbeit die App über <b>${esc(APP_URL.replace('https://',''))}</b> in Safari öffnen und zum Home-Bildschirm hinzufügen.</p>`;
  if(/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)&&'ontouchend' in document&&!standalone())return`<p class="hint"><b>Tipp:</b> In Safari löscht iOS Website-Daten nach längerer Nichtnutzung. Über <b>Teilen → Zum Home-Bildschirm</b> bleiben sie dauerhaft. Achtung: Safari-Tab und Home-Bildschirm-App haben getrennte Speicher – immer dieselbe benutzen.</p>`;
  return''}
const st={tab:'cap',role:'G',act:'erkl',imp:false,ask:false,auto:false,goal:'prot',delArm:0};

/* ---------- Prüfliste ---------- */
function checks(c){
  const E=c.entries,V=isV(c),has=(...ev)=>E.some(e=>e.kind==='ev'&&ev.includes(e.ev)),act=a=>E.some(e=>e.kind==='say'&&e.act===a);
  const L=[],add=(t,ok,go)=>L.push({t,ok:!!ok,go});
  add(V?'Kopfdaten: Kammer, Az., Beteiligte, Auftrag':'Kopfdaten: Gericht, Az., Parteien',c.gericht&&c.az&&c.klName&&c.bkName&&(!V||c.gegenstand),'tab:akte');
  add('Aufruf mit Uhrzeit',has('aufruf'),'aufruf');
  add('Anwesenheit',has('anw'),'anw');
  add(V?'Sach- und Rechtslage erörtert':'Sach- und Streitstand erörtert',has('eroert')||act('hinw'),'eroert');
  if(V){
    if(!has('erledV','ruecknV'))add('Anträge (ASt, AG, Beigeladene)',has('antrV')||act('antr'),'antrV');
    add('Weiteres Verfahren: Entscheidung, Frist, Erledigung oder Rücknahme',has('entsch','fristv','erledV','ruecknV'),'entsch');
  }else{
    if(c.typ==='guete')add('Güteversuch: Ergebnis',has('guete','keine','vgl','rueckn','anerk','erled'),'guete');
    if(c.typ!=='guete'&&!has('vu','rueckn','anerk','erled','vgl'))add('Anträge gestellt',has('antr')||act('antr'),'antr');
  }
  (c.zeugen||[]).forEach((z,i)=>{const r='Z'+(i+1),n=z.name||('Zeuge '+(i+1));if(E.some(e=>e.role===r||(e.d&&e.d.z===r))){
    add(`${n}: belehrt`,E.some(e=>e.ev==='belehr'&&(e.d.z||'Z1')===r),'belehr:'+r);
    add(`${n}: entlassen`,E.some(e=>e.ev==='entl'&&(e.d.z||'Z1')===r),'entl:'+r)}});
  if(!V){
    const v=E.filter(e=>e.ev==='vgl');
    if(act('vgl')&&!v.length&&!has('keine'))add('Vergleichsvorschlag: Ergebnis festhalten',false,'vgl');
    v.forEach(e=>add('Vergleich: Widerrufsfrist '+(e.d.wid?dfmt(e.d.wid):'fehlt – gewollt?'),!!e.d.wid));
    add('Ergebnis: Vergleich, Verkündung, Beweisbeschluss, VU …',has('vgl','verk','keine','bb','vu','rueckn','anerk','erled'),'verk');
  }
  add('Sitzungsende mit Uhrzeit',has('ende'),'ende');
  const open=E.filter(e=>e.ask).length;if(open)add(`${open} Stelle${open>1?'n':''} zum Nachfragen markiert`,false);
  return L;
}
function checksHtml(L){return`<ul class="checks">${L.map(x=>`<li><span class="ck${x.ok?' ok':''}">${x.ok?IC.check:''}</span><span>${esc(x.t)}</span>${!x.ok&&x.go?`<button class="go" data-go="${x.go}">${x.go==='tab:akte'?'Ergänzen':'Eintragen'}</button>`:''}</li>`).join('')}</ul>`}

/* ---------- Kopfzeile ---------- */
function running(c){const a=c.entries.find(e=>e.ev==='aufruf'&&e.ts);if(!a||c.entries.some(e=>e.ev==='ende'))return'';const m=Math.floor((Date.now()-a.ts)/60000);if(m<0||m>720)return'';return m<60?m+' min':Math.floor(m/60)+':'+pad(m%60)+' h'}
function renderBar(){
  const c=C();
  $('#caseT').textContent=c.az?c.az+(c.gericht?' · '+c.gericht:''):(c.gericht||'Neue Verhandlung');
  const run=running(c);
  $('#caseS').innerHTML=(run?`<span class="live">● läuft seit ${esc(run)}</span> · `:'')+esc([typTitle(c),dfmt(c.datum),c.beispiel?'Beispiel':''].filter(Boolean).join(' · '));
  const L=checks(c),ok=L.filter(x=>x.ok).length;
  $('#ringArc').setAttribute('stroke-dasharray',`${(88*ok/Math.max(1,L.length)).toFixed(1)} 88`);
  $('#ringTxt').textContent=`${ok}/${L.length}`;
  $('#checkSide').innerHTML=`<h2>Prüfliste</h2><p class="small" style="margin:0 0 6px">${ok} von ${L.length} erledigt</p>${checksHtml(L)}`;
}

/* ---------- Zeitleiste ---------- */
function sideNames(c){const V=isV(c);return`${c.klName||cap(P('KL',c).bn)} ./. ${c.bkName||cap(P('BK',c).bn)}${V&&c.bgName?' · beigeladen: '+c.bgName:''}`}
function entHtml(e,c,i){
  const tx=textOf(e,c,i),note=e.kind==='say'&&e.act==='notiz';
  let meta;
  if(e.kind==='ev')meta=`<span class="dot" style="--c:${RC.EV}"></span><b>${esc(EV[e.ev]?EV[e.ev].l:'Ereignis')}</b>`;
  else if(note)meta=`<span class="dot" style="--c:${RC.EV}"></span><b>Notiz für mich</b>`;
  else meta=`<span class="dot" style="--c:${roleColor(e.role)}"></span><b>${esc(roleLabel(e.role,c))}</b><span>${isAnswer(e,c,i)?'Antwort':esc(ACTS[e.act].n)}</span>`;
  const fl=(e.imp?'<span class="flag imp">wichtig</span>':'')+(e.ask?'<span class="flag ask">nachfragen</span>':'')+(e.edited&&e.text?'<span class="flag own">eigener Wortlaut</span>':'');
  const showNote=e.kind==='say'&&!note&&e.act!=='woertl'&&e.note;
  return`<article class="ent${e.kind==='ev'?' ev':''}${note?' note':''}${e.imp?' imp':''}" data-edit="${e.id}" tabindex="0"><div class="m">${meta}${fl}<span class="tm">${esc(e.t)}</span></div><p class="s">${esc(tx)}</p>${showNote?`<p class="n">${esc(e.note)}</p>`:''}</article>`;
}
function renderTimeline(){
  const c=C(),missing=!(c.gericht&&c.az&&c.klName&&c.bkName);
  let h=`<div class="head-card"><div class="t">${esc(c.gericht||'Gericht noch offen')}${c.az?' · '+esc(c.az):''}</div><div class="s">${esc(sideNames(c))}</div>${c.gegenstand&&isV(c)?`<div class="s">${esc(c.gegenstand)}</div>`:''}${missing?'<button class="fix" data-go="tab:akte">Kopfdaten ergänzen →</button>':''}</div>`;
  if(!c.entries.length)h+=`<div class="empty"><b>Bereit.</b><ol><li>Unten <b>+</b> antippen und <b>Aufruf</b> wählen – die Uhrzeit setzt die App.</li><li><b>Sprecher</b> antippen, ein paar <b>Stichpunkte</b> tippen, Enter.</li><li>Die App formuliert den Satz – oben siehst du ihn, bevor er eingetragen wird.</li></ol></div>`;
  let lq=null;const qn=id=>((c.qs||[]).find(q=>q.id===id)||{}).t;
  h+=c.entries.map((e,i)=>{let d='';if(e.q&&e.q!==lq&&qn(e.q))d=`<div class="qdiv">Thema: ${esc(qn(e.q))}</div>`;if(e.q)lq=e.q;return d+entHtml(e,c,i)}).join('');
  $('#timeline').innerHTML=h;
}
function scrollEnd(){requestAnimationFrame(()=>{const t=$('#timeline');const last=t.lastElementChild;if(MOB())window.scrollTo(0,document.documentElement.scrollHeight);else if(last&&last.scrollIntoView)last.scrollIntoView({block:'nearest'})})}

/* ---------- Pult ---------- */
const AL={astv:'KV',agv:'BV',bglv:'BGV',ast:'KL',ag:'BK',bgl:'BG',vk:'G'};
function parseInput(){
  let x=$('#inp').value,role=st.role,act=st.act,imp=false;const c=C();
  let tm=TEAM.length?new RegExp('^('+TEAM.map(t=>reEsc(t.k)).join('|')+')(:\\s*|\\s+)').exec(x):null;
  if(!tm){const m2=/^([A-Za-z]{2,4}):\s*/.exec(x);const t=m2&&TEAM.find(t=>t.k.toLowerCase()===m2[1].toLowerCase());if(t)tm=[m2[0],t.k]}
  if(tm){role='W:'+tm[1];x=x.slice(tm[0].length)}
  const m=tm?null:/^(astv|agv|bglv|ast|ag|bgl|vk|g|kv|bv|kl|bk|sv|p|z\d)[:\s]\s*/i.exec(x);
  if(m){const lo=m[1].toLowerCase(),r=(isV(c)&&AL[lo])||lo.toUpperCase();if(roles(c).includes(r)){role=r;x=x.slice(m[0].length)}}
  const a=/^(bestr|antr|hinw|vgl|n|einr|unstr|zust|abl|besch)[:]\s*/i.exec(x);
  if(a){act={n:'notiz'}[a[1].toLowerCase()]||a[1].toLowerCase();x=x.slice(a[0].length)}
  if(act==='erkl'){const k=[[/^(bestreitet|bestreite|bestritten|bestr\.?)\s+/i,'bestr'],[/^(beantragt|beantrage|antrag|antr\.?)\s+/i,'antr'],[/^(räumt ein|eingeräumt|einr\.?)[:\s]\s*/i,'einr'],[/^(hinweis|hinw\.?)\s+/i,'hinw'],[/^(notiz|nb)[:\s]\s*/i,'notiz']].find(([re,k])=>re.test(x)&&(ACTS[k].only?ACTS[k].only===role:(k==='notiz'||role!=='G')));if(k){act=k[1];x=x.replace(k[0],'')}}
  if(c.vern&&act==='erkl'&&role!==c.vern.z&&!/^["„]/.test(x)&&x.trim())act='frage';
  if(/^["„]/.test(x))act='woertl';else if(/\?\s*$/.test(x)&&act==='erkl')act='frage';
  let ask=false;
  for(let k=0;k<2;k++){if(/^!\s*/.test(x)){imp=true;x=x.replace(/^!\s*/,'')}if(/^\?\s*/.test(x)){ask=true;x=x.replace(/^\?\s*/,'')}}
  if(ACTS[act].only&&ACTS[act].only!==role)act='erkl';
  return{role,act,note:x,imp,ask};
}
const HINT='Hier erscheint der fertige Satz.';
function preview(){
  const c=C(),q=parseInput(),el=$('#prev'),ok=!!q.note.trim()||['zust','abl'].includes(q.act);
  $('#send').disabled=!ok;
  $('#kindBtn').textContent=(q.act==='notiz'?'Notiz':ACTS[q.act].l)+' ▾';$('#kindBtn').classList.toggle('set',q.act!=='erkl');
  const typing=!!$('#inp').value.trim(),nx=$('#next'),tip=$('#tip');
  const qs=c.qs||[],cq=qs.find(x=>x.id===st.q);if(st.q&&!cq)st.q=null;
  let pre='';
  if(paused(c))pre+=`<button class="nx pause" data-pause="1">Für die Pause${pauseItems(c).n?' · '+pauseItems(c).n:''}</button>`;
  if(c.vern)pre+=`<button class="nx vern" data-vend="1" title="Befragung beenden">Befragung: ${esc(roleLabel(c.vern.z,c))} <b>✕</b></button>`;
  if(cq)pre+=`<button class="nx qon" data-qs="1">Thema: ${esc(cq.t)}</button><button class="nx x" data-qoff="1" aria-label="Thema lösen">✕</button>`;
  else if(qs.length)pre+=`<button class="nx qbtn" data-qs="1">Themen ${qs.filter(x=>x.done).length}/${qs.length}</button>`;
  const ti=typing?null:tipFor(c);tip.hidden=!ti;
  tip.innerHTML=ti?`<span class="tt">${esc(ti.t)}</span>${ti.go?`<button class="nx" ${ti.go==='qs'?'data-qs="1"':`data-ev="${ti.go}"`}>${esc(ti.gl||'Eintragen')}</button>`:''}<button class="tx" data-tipx="${ti.k}" aria-label="Ausblenden">✕</button>`:'';
  const sug=typing||cq?[]:suggestEv(c).slice(0,pre?1:2);nx.hidden=!sug.length&&!pre;
  nx.innerHTML=pre+sug.map(k=>`<button class="nx" data-ev="${k}">▸ ${esc(EV[k.split(':')[0]].l)}${k.includes(':')?' · '+esc(roleLabel(k.split(':')[1],c)):''}</button>`).join('');
  if(!ok){el.textContent=HINT;el.classList.remove('on');return}
  el.textContent=(q.act==='notiz'?'Notiz: ':'')+sentence(q,c,prevSay(c,c.entries.length));el.classList.add('on');
}
function renderComposer(){
  const c=C();
  if(!roles(c).includes(st.role))st.role='G';
  if(ACTS[st.act].only&&ACTS[st.act].only!==st.role)st.act='erkl';
  const pri=primaryRoles(c),inPri=pri.includes(st.role);
  const btn=(r,extra='')=>`<button class="wb${st.auto&&st.role===r?' auto':''}" style="--c:${roleColor(r)}" data-role="${r}" aria-pressed="${st.role===r}" title="${esc(cap(P(r,c).nom))}"><b>${esc(roleLabel(r,c))}</b><small>${roleSub(r,c)}</small>${extra}</button>`;
  const nb=pri.length+1;$('#who').style.gridTemplateColumns=`repeat(${nb<=6?nb:Math.ceil(nb/2)},minmax(0,1fr))`;
  $('#who').innerHTML=pri.map(r=>btn(r)).join('')+(inPri?'<button class="wb more" data-more="1"><b>Weitere</b><small>Partei, SV</small></button>':btn(st.role).replace('data-role=','data-more="1" data-r='));
  $('#acts').innerHTML=Object.entries(ACTS).filter(([k,a])=>!a.only||a.only===st.role).map(([k,a])=>`<button class="pill act" data-act="${k}" aria-pressed="${st.act===k}">${a.l}</button>`).join('');
  $('#inp').placeholder=cap(P(st.role,c).nom)+' …';
  $('#tImp').setAttribute('aria-pressed',st.imp);$('#tAsk').setAttribute('aria-pressed',st.ask);
  preview();
}
/* Feste Sprechertasten: Gericht, beide Vertreter, ggf. Beigeladene, aktueller Zeuge – Rest unter „Weitere“ */
function primaryRoles(c){const V=isV(c),R=roles(c),out=['G',...R.filter(isW),...['KV','BV'].filter(r=>R.includes(r))];if(V&&c.bgName&&R.includes('BGV'))out.push('BGV');
  const zs=zRoles(c);if(zs.length){const last=[...c.entries].reverse().find(e=>e.role&&e.role[0]==='Z'||e.ev==='belehr');let z=last?(last.role&&last.role[0]==='Z'?last.role:(last.d||{}).z):null;if(!zs.includes(z))z=zs[zs.length-1];out.push(z)}
  return out}
function roleSub(r,c){const V=isV(c);if(isW(r))return`<i>${esc(tFirst(teamOf(r)))}</i>`;if(c.wir&&(partyOf[r]===c.wir||r===c.wir))return'<i>wir</i>';const wir='';
  if(r==='G')return V?'Kammer':'Vorsitz';if(r[0]==='Z')return(P(r,c).w?'Zeugin':'Zeuge');
  return({KV:V?'Antragst.':'Kläger',BV:V?'Antragsg.':'Beklagter',BGV:'Beigel.',KL:V?'Partei':'Partei',BK:'Partei',BG:'Partei',SV:'Gutachten',P:'gemeinsam'}[r]||'')+wir}
function sheetWho(){const c=C(),pri=primaryRoles(c);
  openSheet(sh('Wer spricht?','Selten Gebrauchte – die wichtigsten liegen fest unten.')+`<div class="evgrid">${roles(c).filter(r=>!pri.includes(r)).map(r=>`<button class="evb" data-role="${r}"><b>${esc(roleLabel(r,c))}</b> <span class="muted">${esc(cap(P(r,c).nom))}</span></button>`).join('')}<button class="evb sug" data-addz="1">+ Zeuge hinzufügen</button></div>${c.wir&&TEAM.some(t=>!(c.team||[]).includes(t.k))?`<h3>Von uns dazuholen</h3><div class="evgrid">${TEAM.filter(t=>!(c.team||[]).includes(t.k)).map(t=>`<button class="evb" data-tadd="${esc(t.k)}"><b>${esc(t.k)}</b> <span class="muted">${esc(tName(t))}</span></button>`).join('')}</div>`:''}<h3>Befragung starten</h3><p class="small" style="margin:0 0 8px">Danach wechselt die App selbst: Frage → Antwort → nächste Frage.</p><div class="evgrid">${roles(c).filter(r=>r!=='G'&&r!=='P'&&!/V$/.test(r)&&!isW(r)).map(r=>`<button class="evb" data-vstart="${r}">${esc(cap(P(r,c).acc))} befragen</button>`).join('')}</div>`)}
function autoGrow(){const t=$('#inp');t.style.height='auto';t.style.height=Math.min(132,t.scrollHeight+2)+'px'}
function autoNext(e,c){
  st.auto=false;if(e.kind!=='say'||e.act==='notiz')return;
  if(c.vern){if(e.role===c.vern.z)st.role=c.vern.asker;else{c.vern.asker=e.role;st.role=c.vern.z}st.auto=true;return}
  if(!db.set.autoWho)return;
  const i=c.entries.indexOf(e);
  if(e.act==='frage'){const p=c.entries.slice(0,i).reverse().find(x=>x.kind==='say'&&x.act!=='notiz'&&x.role!==e.role);st.role=p?p.role:(e.role==='G'?(isV(c)?'KV':'KV'):'G');st.auto=true;return}
  if(isAnswer(e,c,i)){st.role=prevSay(c,i).role;st.auto=true}
}
function addEntry(){
  const c=C(),q=parseInput();
  if(!q.note.trim()&&!['zust','abl'].includes(q.act))return;
  const e={id:uid(),t:now(),ts:Date.now(),kind:'say',role:q.role,act:q.act,note:q.note.trim(),imp:q.imp||st.imp,ask:q.ask||st.ask};
  tagQ(c,e);
  if(isW(e.role)&&!(c.team||[]).includes(e.role.slice(2)))c.team=[...(c.team||[]),e.role.slice(2)];
  c.entries.push(e);c.beispiel=false;
  $('#inp').value='';autoGrow();st.imp=st.ask=false;st.act='erkl';st.role=q.role;
  autoNext(e,c);save();renderCap();scrollEnd();
  toast('Eingetragen',()=>{const k=c.entries.indexOf(e);if(k>=0)c.entries.splice(k,1);save();renderCap()});
}
function addEv(k,d){
  const c=C(),e={id:uid(),t:now(),ts:Date.now(),kind:'ev',ev:k,d:d||{}};tagQ(c,e);c.entries.push(e);c.beispiel=false;
  if(k==='belehr'){c.vern={z:(d&&d.z)||'Z1',asker:'G'};st.role='G'}
  if(k==='entl'||k==='ende')delete c.vern;
  save();renderCap();scrollEnd();
  if(k==='unterbr'&&pauseItems(c).n)setTimeout(sheetPause,350);
  if(k==='ende')setTimeout(()=>toast('Sitzung beendet – alles gespeichert',backupNow,'Sicherung teilen',9000),300);
  toast(EV[k].l+' eingetragen',()=>{const i=c.entries.indexOf(e);if(i>=0)c.entries.splice(i,1);save();renderCap()});
}
function renderCap(){renderBar();renderTimeline();renderComposer()}

/* ---------- Blätter ---------- */
function openSheet(html,mount){const w=$('#sheetWrap'),s=$('#sheet');if(!/class="sheet-head"/.test(html))html=sh('')+html;s.innerHTML='<div class="grab-zone" data-close="1" aria-hidden="true"><div class="grab"></div></div><div class="sh-body">'+html+'</div>';w.hidden=false;s.style.transform='';s.scrollTop=0;vvFix();try{if(mount)mount(s.querySelector('.sh-body'))}catch(e){console.error(e)}}
function closeSheet(){const w=$('#sheetWrap'),s=$('#sheet'),a=document.activeElement;if(a&&s.contains(a))a.blur();w.hidden=true;s.style.transform='';s.innerHTML=''}
const sh=(t,sub,back)=>`<div class="sheet-head">${back?`<button class="x" data-back="${back}" aria-label="Zurück">${IC.back}</button>`:''}<h2>${esc(t)}</h2><button class="x" data-close="1" aria-label="Schließen">${IC.x}</button></div>${sub?`<p class="sub">${esc(sub)}</p>`:''}`;
function evFields(def,c,d){
  return def.f.map(([k,l,ty,dv,o])=>{const v=d[k]??dv??'';let inp;
    if(ty==='zsel'){const zs=zSel(c);inp=zs.length?`<select data-f="${k}">${zs.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select>`:`<input data-newz="1" placeholder="Vor- und Nachname (z. B. Frau Petra Albers)">`}
    else if(ty==='party')inp=`<select data-f="${k}">${partyRoles(c).map(r=>`<option value="${r}"${r===v?' selected':''}>${esc(cap(P(r,c).bn))}</option>`).join('')}</select>`;
    else if(ty==='opt')inp=`<select data-f="${k}">${o.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
    else if(ty==='area')inp=`<textarea data-f="${k}">${esc(v)}</textarea>`;
    else inp=`<input data-f="${k}" type="${ty}" value="${esc(v)}">`;
    return`<label class="field">${esc(l)}${inp}</label>`}).join('');
}
function readF(root){const d={};root.querySelectorAll('[data-f]').forEach(el=>d[el.dataset.f]=el.value);const nz=root.querySelector('[data-newz]');if(nz&&nz.value.trim())d._newz=nz.value.trim();return d}
function applyNewZ(c,d){if(d._newz){c.zeugen.push({name:d._newz.replace(/^(Frau|Herr|Herrn)\s+/,''),g:genderOfName(d._newz)||''});d.z='Z'+c.zeugen.length;delete d._newz}}
function previewD(c,d){if(!d._newz)return d;const cc={...c,zeugen:[...c.zeugen,{name:d._newz,g:''}]};return{d:{...d,z:'Z'+cc.zeugen.length},c:cc}}
function suggestEv(c){const keys=new Set(evFor(c).map(([k])=>k));const out=[];for(const x of checks(c))if(!x.ok&&x.go&&!x.go.startsWith('tab:')){const k=x.go.split(':')[0];if(keys.has(k)&&!out.some(o=>o.split(':')[0]===k))out.push(x.go)}return out.slice(0,3)}
function sheetEvents(){
  const c=C(),list=evFor(c),sug=suggestEv(c);
  let h=sh('Ereignis eintragen','Ein Tipp genügt – Uhrzeit und Formulierung setzt die App.');
  if(sug.length)h+=`<h3>Als Nächstes</h3><div class="evgrid">${sug.map(k=>`<button class="evb sug" data-ev="${k}">▸ ${esc(EV[k.split(':')[0]].l)}${k.includes(':')?' · '+esc(roleLabel(k.split(':')[1],c)):''}</button>`).join('')}</div>`;
  for(const [g,gl] of EV_GROUPS){const ks=list.filter(([k])=>EVG[k]===g);if(ks.length)h+=`<h3>${gl}</h3><div class="evgrid">${ks.map(([k,e])=>`<button class="evb" data-ev="${k}">${esc(e.l)}${e.f.length?' …':''}</button>`).join('')}</div>`}
  openSheet(h);
}
function pickEv(key){
  const [k,z]=key.split(':'),def=EV[k];if(!def)return;
  if(!def.f.length){addEv(k,{});closeSheet();return}
  sheetEvForm(k,z?{z}:{});
}
function sheetEvForm(k,d){
  const c=C(),def=EV[k];
  openSheet(sh(def.l,'','events')+`<div class="fgrid">${evFields(def,c,d)}</div><div class="evprev" id="evPrev"></div><button class="btn pri wide" id="evOk">Eintragen</button>`,root=>{
    const upd=()=>{const dd=readF(root),p=previewD(C(),dd);root.querySelector('#evPrev').textContent=p.c?def.s(p.d,p.c,now()):def.s(dd,C(),now())};
    root.addEventListener('input',upd);root.addEventListener('change',upd);upd();
    root.querySelector('#evOk').onclick=()=>{const cc=C(),dd=readF(root);applyNewZ(cc,dd);addEv(k,dd);closeSheet()};
    const first=root.querySelector('[data-f],[data-newz]');if(first&&!MOB())first.focus();
  });
}
function sheetEdit(id){
  const c=C(),e=c.entries.find(x=>x.id===id);if(!e)return;const i=c.entries.indexOf(e);
  let h=sh('Eintrag bearbeiten')+`<div class="fgrid"><label class="field">Uhrzeit<input data-k="t" type="time" value="${esc(e.t)}"></label>`;
  if(e.kind==='say')h+=`<label class="field">Wer<select data-k="role">${roles(c).map(r=>`<option value="${r}"${r===e.role?' selected':''}>${esc(cap(P(r,c).nom))}</option>`).join('')}</select></label><label class="field">Art<select data-k="act">${Object.entries(ACTS).map(([k,a])=>`<option value="${k}"${k===e.act?' selected':''}>${a.l}</option>`).join('')}</select></label></div><label class="field" style="margin-top:12px">Stichpunkte<textarea data-k="note">${esc(e.note)}</textarea></label>`;
  else h+=`</div><div class="fgrid" style="margin-top:12px">${evFields(EV[e.ev],c,e.d||{})}</div>`;
  h+=`<div class="evprev" id="edPrev"></div><label class="field">Eigener Wortlaut (leer = automatisch)<textarea data-k="text" placeholder="Nur ausfüllen, wenn du den Satz selbst formulieren willst">${esc(e.edited?e.text:'')}</textarea></label>
  <div class="btns" style="margin:12px 0"><button class="tog imp" data-tg="imp" aria-pressed="${!!e.imp}">! Wichtig</button><button class="tog ask" data-tg="ask" aria-pressed="${!!e.ask}">? Nachfragen</button></div>
  <div class="btns"><button class="btn pri" id="edOk">Speichern</button><button class="btn danger" id="edDel">Löschen</button></div>`;
  openSheet(h,root=>{
    const val=k=>{const el=root.querySelector(`[data-k=${k}]`);return el?el.value:''};
    const tmp=()=>{const x={...e,t:val('t')||e.t};if(e.kind==='say'){x.role=val('role');x.act=val('act');x.note=val('note')}else x.d=readF(root);const own=val('text').trim();x.edited=!!own;x.text=own;return x};
    const upd=()=>{const x=tmp(),cc={...c,entries:c.entries.map(y=>y.id===e.id?x:y)};root.querySelector('#edPrev').textContent=textOf(x,cc,i)};
    root.addEventListener('input',upd);root.addEventListener('change',upd);upd();
    root.querySelectorAll('[data-tg]').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
    root.querySelector('#edOk').onclick=()=>{Object.assign(e,tmp(),{imp:root.querySelector('[data-tg=imp]').getAttribute('aria-pressed')==='true',ask:root.querySelector('[data-tg=ask]').getAttribute('aria-pressed')==='true'});save();closeSheet();renderAll()};
    root.querySelector('#edDel').onclick=()=>{const k=c.entries.indexOf(e);c.entries.splice(k,1);save();closeSheet();renderAll();toast('Eintrag gelöscht',()=>{c.entries.splice(k,0,e);save();renderAll()})};
  });
}
function sheetChecks(){const c=C(),L=checks(c);openSheet(sh('Prüfliste',`${L.filter(x=>x.ok).length} von ${L.length} erledigt – fehlende Punkte direkt eintragen.`)+checksHtml(L))}
function sheetCases(){
  const list=[...db.cases].sort((a,b)=>(b.datum||'').localeCompare(a.datum||''));
  openSheet(sh('Verhandlungen')+`<button class="btn pri wide" data-newcase="1" style="margin-bottom:12px">${IC.plus}Neue Verhandlung</button><div class="caselist">${list.map(c=>`<button class="caseitem${c.id===db.cur?' cur':''}" data-case="${c.id}"><span style="min-width:0"><span class="t">${esc(c.az||'ohne Az.')} · ${esc(c.gericht||'Gericht offen')}</span><span class="s" style="display:block">${esc(sideNames(c))}</span></span><span class="badge">${esc(dfmt(c.datum))}<br>${c.entries.length} Eintr.${c.beispiel?' · Beispiel':''}</span></button>`).join('')}</div>`);
}
const SIDE={zivil:['Kläger(in)','Beklagte(r)'],arbeit:['Kläger(in)','Beklagte(r)'],vergabe:['Antragstellerin','Antragsgegnerin / Auftraggeber']};
function sheetNewCase(){
  const cur=C(),courts=[...new Set(db.cases.map(c=>c.gericht).filter(Boolean))];
  const h=sh('Neue Verhandlung','Nur das Nötigste – alles andere später unter „Vorbereiten“ oder gar nicht.','cases')+`
  <div class="seg" id="ncG" style="margin-bottom:12px">${[['zivil','Zivilrecht'],['vergabe','Vergaberecht'],['arbeit','Arbeitsrecht']].map(([k,l])=>`<button data-g="${k}" aria-pressed="${(cur.gebiet||'zivil')===k}">${l}</button>`).join('')}</div>
  <div class="fgrid">
    <label class="field">Folgetermin von (übernimmt alle Angaben)<select id="ncFrom"><option value="">– neu –</option>${db.cases.filter(c=>!c.beispiel).map(c=>`<option value="${c.id}">${esc((c.az||'ohne Az.')+' · '+(c.gericht||''))}</option>`).join('')}</select></label>
    <label class="field" id="ncCourtL">Gericht<input id="ncCourt" list="courts" placeholder="z. B. Landgericht Köln"><datalist id="courts">${courts.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
    <label class="field">Aktenzeichen<input id="ncAz" placeholder="z. B. 2 O 318/26"></label>
    <label class="field" id="ncAL">Kläger(in)<input id="ncA" placeholder="Name oder Firma"></label>
    <label class="field" id="ncBL">Beklagte(r)<input id="ncB" placeholder="Name oder Firma"></label>
    <label class="field" id="ncCL" hidden>Beigeladene<input id="ncC" placeholder="optional"></label>
  </div>
  <h3>Wir vertreten</h3><div class="seg" id="ncW"></div>
  <h3>Von uns dabei</h3><div class="chips" id="ncT"></div>
  <label class="chk" style="margin-top:10px"><input type="checkbox" id="ncNow" checked> Sitzung beginnt jetzt – Aufruf mit Uhrzeit eintragen</label>
  <button class="btn pri wide" id="ncOk" style="margin-top:8px">Verhandlung anlegen</button>`;
  openSheet(h,root=>{
    let geb=cur.gebiet||'zivil',wir='',tm=(db.set.lastTeam||[]).filter(k=>TEAM.some(t=>t.k===k));
    const tl=()=>{root.querySelector('#ncT').innerHTML=TEAM.map(t=>`<button class="chipt" data-k="${esc(t.k)}" aria-pressed="${tm.includes(t.k)}"><b>${esc(t.k)}</b> ${esc(tFirst(t))}</button>`).join('')||'<span class="small">Team unter „Vorbereiten“ anlegen.</span>'};tl();
    root.querySelector('#ncT').onclick=ev=>{const b=ev.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;tm=tm.includes(k)?tm.filter(x=>x!==k):[...tm,k];tl()};
    const lab=()=>{const [a,b]=SIDE[geb];root.querySelector('#ncAL').firstChild.textContent=a;root.querySelector('#ncBL').firstChild.textContent=b;root.querySelector('#ncCL').hidden=geb!=='vergabe';root.querySelector('#ncCourtL').firstChild.textContent=geb==='vergabe'?'Vergabekammer / Vergabesenat':'Gericht';
      const opts=[['KL',a],['BK',b],...(geb==='vergabe'?[['BG','Beigeladene']]:[]),['','–']];root.querySelector('#ncW').innerHTML=opts.map(([k,l])=>`<button data-w="${k}" aria-pressed="${wir===k}">${esc(l.split(' /')[0])}</button>`).join('')};
    lab();
    root.querySelector('#ncG').onclick=ev=>{const b=ev.target.closest('[data-g]');if(!b)return;geb=b.dataset.g;root.querySelectorAll('#ncG button').forEach(x=>x.setAttribute('aria-pressed',x===b));lab()};
    root.querySelector('#ncW').onclick=ev=>{const b=ev.target.closest('[data-w]');if(!b)return;wir=b.dataset.w;lab()};
    root.querySelector('#ncFrom').onchange=ev=>{const f=db.cases.find(c=>c.id===ev.target.value);if(!f)return;geb=f.gebiet||'zivil';wir=f.wir||'';tm=(f.team||[]).slice();tl();root.querySelector('#ncCourt').value=f.gericht||'';root.querySelector('#ncAz').value=f.az||'';root.querySelector('#ncA').value=f.klName||'';root.querySelector('#ncB').value=f.bkName||'';root.querySelector('#ncC').value=f.bgName||'';root.querySelectorAll('#ncG button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.g===geb));lab()};
    root.querySelector('#ncOk').onclick=()=>{
      const f=db.cases.find(c=>c.id===root.querySelector('#ncFrom').value);
      const base=f?JSON.parse(JSON.stringify(f)):{g:{},zeugen:[],kuerzel:''};
      const c=Object.assign(base,{id:uid(),beispiel:false,gebiet:geb,wir,datum:today(),entries:[],gericht:root.querySelector('#ncCourt').value.trim(),az:root.querySelector('#ncAz').value.trim(),klName:root.querySelector('#ncA').value.trim(),bkName:root.querySelector('#ncB').value.trim(),bgName:root.querySelector('#ncC').value.trim()});
      if(!f){c.typ=geb==='vergabe'?'muendl':geb==='arbeit'?'kammer':'haupt';c.gform='vors'}
      c.team=tm.slice();db.set.lastTeam=tm.slice();
      db.cases=db.cases.filter(x=>!x.beispiel);db.cases.unshift(c);db.cur=c.id;
      if(root.querySelector('#ncNow').checked)c.entries.push({id:uid(),t:now(),ts:Date.now(),kind:'ev',ev:'aufruf',d:{}});
      st.role='G';st.act='erkl';save();closeSheet();go('cap');toast('Verhandlung angelegt');
    };
  });
}
function sheetAddZ(){
  openSheet(sh('Zeuge hinzufügen','„Frau“ oder „Herr“ vor dem Namen genügt für Zeuge/Zeugin.')+`<div class="fgrid"><label class="field">Name<input id="zN" placeholder="z. B. Frau Petra Albers"></label><label class="field">Bezeichnung<select id="zG"><option value="">automatisch</option><option value="w">Zeugin</option><option value="m">Zeuge</option></select></label></div><button class="btn pri wide" id="zOk" style="margin-top:12px">Hinzufügen und als Sprecher wählen</button>`,root=>{
    const n=root.querySelector('#zN');setTimeout(()=>n.focus(),50);
    const ok=()=>{const c=C(),name=n.value.trim().replace(/^(Frau|Herr|Herrn)\s+/,'');const g=root.querySelector('#zG').value||genderOfName(n.value)||'';c.zeugen.push({name:name||'Zeuge '+(c.zeugen.length+1),g});st.role='Z'+c.zeugen.length;st.auto=false;save();closeSheet();renderAll();$('#inp').focus()};
    root.querySelector('#zOk').onclick=ok;n.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok()}});
  });
}

/* ---------- Themen, Erinnerungen ---------- */
const Q_SUG_V=['Rechtzeitigkeit der Rüge (§ 160 Abs. 3 GWB)','Antragsbefugnis / drohender Schaden','Eignung / Referenzen','Ausschluss des Angebots','Wertung / Zuschlagskriterien','Ungewöhnlich niedriges Angebot (§ 60 VgV)','Dokumentation / Vergabevermerk','Akteneinsicht / Schwärzungen (§ 165 GWB)','Aufhebung / Zurückversetzung','Kosten / Hinzuziehung Bevollmächtigter'];
const Q_SUG_Z=['Zugang / Zeitpunkt','Höhe der Forderung','Mängel','Abnahme','Verjährung','Vergleichsbereitschaft'];
function addQ(c,t){t=t.trim();if(!t)return;c.qs=c.qs||[];if(!c.qs.some(q=>q.t===t))c.qs.push({id:uid(),t,done:false});c.beispiel=false}
function tagQ(c,e){const q=(c.qs||[]).find(x=>x.id===st.q);if(q){e.q=q.id;q.done=true}}
function sheetQs(){const c=C(),qs=c.qs||[];
  openSheet(sh('Thema wählen','Alles, was du danach einträgst, gehört zu diesem Thema.')+`<div class="evgrid">${[...qs.filter(q=>!q.done),...qs.filter(q=>q.done)].map(q=>`<button class="evb${st.q===q.id?' sug':''}" data-qpick="${q.id}">${q.done?'✓ ':''}${esc(q.t)}</button>`).join('')}<button class="evb" data-qpick="">Ohne Thema weiter</button></div><div class="in-row" style="margin-top:12px"><input class="inp" id="qNew2" placeholder="Neues Thema …"><button class="btn" id="qAdd2">Neu und wählen</button></div>`,root=>{
    const ok=()=>{const v=root.querySelector('#qNew2').value.trim();if(!v)return;addQ(c,v);st.q=c.qs.find(q=>q.t===v).id;save();closeSheet();renderCap();$('#inp').focus()};
    root.querySelector('#qAdd2').onclick=ok;root.querySelector('#qNew2').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok()}});
  })}
/* Dezente Erinnerungen: nie Text fürs Protokoll, nur ein Hinweis mit Abkürzung */
function tipFor(c){const E=c.entries,V=isV(c),off=c.tipOff||{},L=[];
  const txt=E.map(e=>e.kind==='say'?e.note||'':'').join(' \n ');
  const has=k=>E.some(e=>e.ev===k),said=re=>re.test(txt),G=E.filter(e=>e.kind==='say'&&e.role==='G');
  const add=(k,ok,t,go,gl)=>{if(ok&&!off[k])L.push({k,t,go,gl})};
  if(V){
    if(has('ende'))add('f167e',!has('fristv')&&!has('entsch')&&!has('ruecknV')&&!has('erledV'),'Wie geht es weiter? Entscheidung angekündigt oder Entscheidungsfrist (§ 167 GWB) verlängert?','entsch','Entscheidung');
    add('ruege',said(/rüge|gerügt|präklu|160/i)&&!said(/kenntnis|erkannt|vorabinf|\d{1,2}\.\s?\d{1,2}\./i),'Rüge: Wann gab es Kenntnis, wann wurde gerügt? Für § 160 Abs. 3 GWB zählen die Daten.');
    add('una',said(/niedrig|unauskömm|\bUNA\b|60 VgV|kalkul/i)&&!said(/aufkl/i),'Ungewöhnlich niedriges Angebot: Wurde aufgeklärt (§ 60 VgV)? Antwort der Antragsgegnerin festhalten.');
    add('bug',said(/schwärz|geschwärzt|geheimnis|BuG/i)&&!has('akte'),'Schwärzungen: Umfang festhalten, ggf. Akteneinsicht (§ 165 GWB) eintragen.','akte','Akteneinsicht');
    add('rueckn',G.some(e=>/rücknahme|zurückzunehmen|zurücknehm|erfolgsaussicht|keine aussicht/i.test(e.note||'')),'Hinweis zur Rücknahme: Bedenkzeit und Kostenfolge (§ 182 GWB) festhalten.');
    add('hfrist',G.some(e=>e.act==='hinw')&&!has('nachl')&&E.length>=4,'Zu den Hinweisen der Kammer eine Frist zur Stellungnahme erbitten?','nachl','Frist eintragen');
    add('f167',(has('ende')||said(/entscheidungsfrist|167|verlänger/i))&&!has('fristv')&&!has('entsch'),'Wie geht es weiter? Entscheidungsfrist (§ 167 GWB) verlängert oder Entscheidung angekündigt?','fristv','Frist verlängert');
  }else{
    const zs=[...new Set(E.filter(e=>e.kind==='say'&&e.role&&e.role[0]==='Z').map(e=>e.role))].filter(z=>!E.some(e=>e.ev==='belehr'&&((e.d||{}).z||'Z1')===z));
    if(zs.length)add('bel'+zs[0],true,`${cap(P(zs[0],c).nom)} – Belehrung noch nicht eingetragen.`,'belehr:'+zs[0],'Belehrung');
    add('hfristz',G.some(e=>e.act==='hinw')&&!has('nachl')&&E.length>=4,'Zu den Hinweisen des Gerichts Schriftsatzfrist beantragen (§ 139 Abs. 5 ZPO)?','nachl','Frist eintragen');
  }
  const open=(c.qs||[]).filter(q=>!q.done);
  add('qopen'+open.length,open.length&&(has('antr')||has('antrV')||has('ende')||E.length>=12),`Noch nicht angesprochen: ${open.slice(0,2).map(q=>q.t).join(', ')}${open.length>2?' …':''}`,'qs','Themen');
  return L[0]||null}

/* ---------- Für die Pause: Nachfragen, Wichtiges, offene Themen, Fristen ---------- */
function paused(c){const E=c.entries;let u=-1,f=-1;E.forEach((e,i)=>{if(e.ev==='unterbr')u=i;if(e.ev==='forts'||e.ev==='ende')f=i});return u>f}
function pauseItems(c){const E=c.entries,ask=[],imp=[];
  E.forEach((e,i)=>{if(e.kind!=='say')return;if(e.ask)ask.push([e,textOf(e,c,i)]);else if(e.imp)imp.push([e,textOf(e,c,i)])});
  const open=(c.qs||[]).filter(q=>!q.done).map(q=>q.t);
  const dl=E.filter(e=>e.kind==='ev'&&['nachl','vgl','fristv','entsch','verk'].includes(e.ev)).map(e=>textOf(e,c,E.indexOf(e)));
  return{ask,imp,open,dl,n:ask.length+open.length}}
function pauseText(c){const P0=pauseItems(c),L=[`Pause – ${c.az||''} ${c.gericht||''}`.trim(),''];
  const sec=(t,l)=>{if(l.length)L.push(t,...l.map(x=>'– '+x),'')};
  sec('Nachfragen',P0.ask.map(x=>x[1]));sec('Wichtig',P0.imp.map(x=>x[1]));sec('Noch nicht angesprochen',P0.open);sec('Fristen und Termine',P0.dl);
  return L.join('\n').trim()}
function sheetPause(){const c=C(),P0=pauseItems(c);
  const li=(l,done)=>`<ul class="plist">${l.map(([e,t])=>`<li><span>${esc(t)}</span>${done?`<button class="tx" data-pdone="${e.id}" aria-label="Erledigt" title="Erledigt">✓</button>`:''}</li>`).join('')}</ul>`;
  let h=sh('Für die Pause','Was du klären, abstimmen oder nachfragen wolltest.');
  if(P0.ask.length)h+=`<h3>Nachfragen (${P0.ask.length})</h3>${li(P0.ask,true)}`;
  if(P0.open.length)h+=`<h3>Noch nicht angesprochen</h3><ul class="plist">${P0.open.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ul>`;
  if(P0.imp.length)h+=`<h3>Als wichtig markiert</h3>${li(P0.imp,false)}`;
  if(P0.dl.length)h+=`<h3>Fristen und Termine bisher</h3><ul class="plist">${P0.dl.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ul>`;
  if(!P0.ask.length&&!P0.open.length&&!P0.imp.length&&!P0.dl.length)h+=`<p class="muted">Nichts offen. Mit <b>?</b> markierte Einträge und offene Themen erscheinen hier.</p>`;
  h+=`<div class="btns" style="margin-top:14px"><button class="btn" data-pcopy="1">Liste kopieren</button>${paused(c)?'<button class="btn pri" data-pforts="1">Sitzung wird fortgesetzt</button>':''}</div>`;
  openSheet(h)}

/* ---------- Protokoll ---------- */
/* Dokument: Kopf, Zusammenfassung nach Themen, Verlauf, Fristen, offene Punkte */
function protocol(c,o={}){
  const V=isV(c),kl=P('KL',c),bk=P('BK',c),out=[],E=c.entries;
  const sum=o.summary!==false;
  out.push(c.gericht||'[Gericht]',`Az.: ${c.az||'[Az.]'}`,'',`Mitschrift – ${typTitle(c)} vom ${dfmt(c.datum)}${c.saal?`, ${/saal|raum/i.test(c.saal)?'':'Saal '}${c.saal}`:''}`,'');
  if(V){out.push('In dem Nachprüfungsverfahren',`${c.klName||'[Antragstellerin]'} – ${rubrum('KL',c)} –`,'gegen',`${c.bkName||'[Antragsgegnerin]'} – ${rubrum('BK',c)} –`);if(c.bgName)out.push(`beigeladen: ${c.bgName} – ${rubrum('BG',c)} –`);if(c.gegenstand)out.push(`wegen: ${c.gegenstand}`)}
  else out.push('In dem Rechtsstreit',`${c.klName||'[Kläger]'} – ${rubrum('KL',c)} –`,'gegen',`${c.bkName||'[Beklagte]'} – ${rubrum('BK',c)} –`);
  out.push('');
  if(c.besetzung)out.push(`Gegenwärtig: ${c.besetzung}`);
  const a=E.find(e=>e.ev==='aufruf'),z=[...E].reverse().find(e=>e.ev==='ende');
  if(a||z)out.push(`Dauer: ${a?a.t:'…'} bis ${z?z.t:'…'} Uhr`);
  if(c.besetzung||a||z)out.push('');
  // Sammeln
  const T={hinw:[],antr:[],streit:[],unstr:[],beweis:[],vgl:[],ergebnis:[],weiter:[],wichtig:[]},notes=[],ask=[],dl=[];
  const verlauf=[],QS=c.qs||[],qT={};let lastQ=null;
  E.forEach((e,i)=>{const tx=textOf(e,c,i);
    if(e.kind==='say'&&e.act==='notiz'){notes.push(`${e.t} ${tx}`);return}
    const qq=e.q&&QS.find(q=>q.id===e.q);
    if(qq&&e.q!==lastQ)verlauf.push(`Zum Thema „${qq.t}“:`);if(e.q)lastQ=e.q;
    verlauf.push((o.times?e.t+'  ':'')+tx);
    if(qq&&e.kind==='say'&&!['hinw','rauff','besch','antr','vgl','zust','abl'].includes(e.act)){(qT[qq.id]=qT[qq.id]||[]).push(tx);if(e.ask)ask.push(`${e.t}: ${tx}`);return}
    if(e.ask)ask.push(`${e.t}: ${tx}`);
    const d=e.d||{};
    if(e.kind==='say'){
      if(e.act==='hinw'||e.act==='rauff'||e.act==='besch')T.hinw.push(tx);
      else if(e.act==='antr')T.antr.push(tx);
      else if(e.act==='bestr')T.streit.push(tx);
      else if(e.act==='unstr'||e.act==='einr')T.unstr.push(tx);
      else if(e.act==='vgl'||e.act==='zust'||e.act==='abl')T.vgl.push(tx);
      else if(e.role&&(e.role[0]==='Z'||e.role==='SV'))T.beweis.push(tx);
      else if(e.imp)T.wichtig.push(tx);
    }else{
      const g=EVG[e.ev];
      if(e.ev==='antr'||e.ev==='antrV')T.antr.push(tx);
      else if(['anhoer','belehr','entl','bb','akte'].includes(e.ev))T.beweis.push(tx);
      else if(['vgl','keine','guete'].includes(e.ev))T.vgl.push(tx);
      else if(['vu','rueckn','anerk','erled','erledV','ruecknV'].includes(e.ev))T.ergebnis.push(tx);
      else if(['verk','entsch','fristv','nachl','sw'].includes(e.ev))T.weiter.push(tx);
      void g;
    }
    if(e.ev==='vgl'&&d.wid)dl.push(`Widerruf des Vergleichs bis ${dfmt(d.wid)}`);
    if(e.ev==='nachl'&&d.bis)dl.push(`Stellungnahme ${P(d.wer||'BK',c).gen} bis ${dfmt(d.bis)}`);
    if(e.ev==='fristv'&&d.bis)dl.push(`Entscheidungsfrist der Vergabekammer bis ${dfmt(d.bis)}`);
    if(e.ev==='entsch'&&d.bis)dl.push(`Entscheidung der Vergabekammer erwartet bis ${dfmt(d.bis)}`);
    if(e.ev==='verk'&&d.dat)dl.push(`Verkündungstermin am ${dfmt(d.dat)}${d.uhr?', '+d.uhr+' Uhr':''}${d.saal?', Saal '+d.saal:''}`);
  });
  const sec=(t,l)=>{if(l.length)out.push(t,...l.map(x=>'– '+x),'')};
  let n=0;const H=t=>`${['I','II','III','IV','V','VI'][n++]}. ${t}`;
  if(sum){
    out.push(H('Zusammenfassung'),'');
    const blick=[];
    const has=k=>E.find(e=>e.ev===k);
    const zs=[...new Set(E.filter(e=>(e.role&&e.role[0]==='Z')||e.ev==='belehr').map(e=>P(e.role&&e.role[0]==='Z'?e.role:((e.d||{}).z||'Z1'),c).nom))];
    const tOn=teamOn(c);if(tOn.length)blick.push('Für uns: '+tOn.map(k=>tName(teamOf('W:'+k))).join(', '));
    const qsDone=(c.qs||[]).filter(q=>E.some(e=>e.q===q.id));if(qsDone.length)blick.push('Erörtert: '+qsDone.map(q=>q.t).join('; '));
    if(zs.length)blick.push('Vernommen: '+zs.join(', '));
    const nStreit=T.streit.length,nHinw=T.hinw.length;
    if(nHinw)blick.push(`${nHinw} Hinweis${nHinw>1?'e':''} ${V?'der Vergabekammer':'des Gerichts'}`);
    if(nStreit)blick.push(`${nStreit} ausdrücklich bestrittene${nStreit>1?' Punkte':'r Punkt'}`);
    let erg='';const vg=has('vgl');
    if(vg)erg='Vergleich geschlossen'+(vg.d&&vg.d.wid?`, widerruflich bis ${dfmt(vg.d.wid)}`:'');
    else if(has('vu'))erg='Antrag auf Erlass eines Versäumnisurteils';
    else if(has('rueckn')||has('ruecknV'))erg=V?'Nachprüfungsantrag zurückgenommen':'Klage zurückgenommen';
    else if(has('anerk'))erg='Anerkenntnis';
    else if(has('erled')||has('erledV'))erg='Erledigung erklärt';
    else if(has('fristv')&&(has('fristv').d||{}).bis)erg=`Entscheidungsfrist verlängert bis ${dfmt(has('fristv').d.bis)}`;
    else{const k=has('verk'),en=has('entsch');if(k&&k.d&&k.d.dat)erg=`Verkündungstermin am ${dfmt(k.d.dat)}`;else if(en)erg='Entscheidung ergeht schriftlich';else if(has('bb'))erg='Beweisbeschluss';}
    if(has('keine')&&!vg)erg=(erg?erg+'; ':'')+'keine Einigung';
    if(erg)blick.push('Ergebnis: '+erg);
    if(ask.length)blick.push(`${ask.length} Punkt${ask.length>1?'e':''} zum Nachfragen`);
    if(blick.length)out.push('Auf einen Blick',...blick.map(x=>'– '+x),'');
    const anw=E.find(e=>e.ev==='anw');if(anw)out.push(textOf(anw,c),'');
    for(const q of QS)if(qT[q.id])sec(`Zum Thema „${q.t}“`,qT[q.id]);
    const offen=QS.filter(q=>!E.some(e=>e.q===q.id)).map(q=>q.t);
    sec(V?'Hinweise der Vergabekammer':'Hinweise des Gerichts',T.hinw);
    sec('Anträge',T.antr);
    sec('Streitig',T.streit);
    sec('Unstreitig / eingeräumt',T.unstr);
    sec(V?'Akteneinsicht, Beweis und Anhörung':'Beweisaufnahme und Anhörung',T.beweis);
    sec('Besonders festgehalten',T.wichtig);
    sec(V?'Gespräche über eine Einigung':'Vergleichsgespräche',T.vgl);
    sec('Ergebnis',T.ergebnis);
    sec('Weiteres Verfahren',T.weiter);
    sec('Fristen und Termine',dl);
    sec('Offene Punkte / nachfragen',ask);
    sec('Vorbereitete Themen, nicht angesprochen',offen);
    const done=T.ergebnis.length||T.weiter.length||E.some(e=>e.ev==='vgl');
    if(!done)out.push('Ergebnis: [?] – in der Mitschrift ist noch kein Ergebnis und kein weiteres Verfahren festgehalten.','');
  }
  out.push(H('Verlauf der Sitzung'),'',...verlauf);
  if(!sum&&(dl.length||ask.length)){out.push('');sec('Fristen und Termine',dl);sec('Offene Punkte / nachfragen',ask)}
  if(o.notes&&notes.length){out.push('',H('Eigene Notizen (nicht Teil der Mitschrift)'),'',...notes.map(x=>'– '+x))}
  return out.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
const protOpts=()=>({times:db.set.times,notes:db.set.notes,summary:db.set.summary});
function renderProt(){$('#optSum').checked=db.set.summary;$('#optTimes').checked=db.set.times;$('#optNotes').checked=db.set.notes;$('#protOut').textContent=protocol(C(),protOpts())}

/* ---------- KI-Paket ---------- */
const GOALS={
  prot:'Formuliere aus der folgenden Mitschrift ein sprachlich sauberes, zusammenhängendes Verhandlungsprotokoll in juristisch üblicher Form (indirekte Rede, Präsens, sachlich).',
  mand:'Erstelle aus der folgenden Mitschrift einen verständlichen Bericht an die Mandantschaft über den Termin: Ablauf, Hinweise des Gerichts, Stand der Einigungsgespräche, Einschätzung der Lage nur soweit aus der Mitschrift ableitbar, nächste Schritte.',
  todo:'Erstelle aus der folgenden Mitschrift eine Liste: (1) Fristen und Termine mit Datum, (2) To-dos für die Kanzlei, (3) offene oder unklare Punkte.',
  kurz:'Fasse die folgende Mitschrift in höchstens acht Sätzen zusammen: Kernaussagen der Beteiligten, Hinweise des Gerichts, Ergebnis, nächste Schritte.'
};
function kiText(c,goal,ps){
  let body=protocol(c,{times:true,notes:true});if(ps)body=applyMap(body,pseudoMap(c));
  const law=isV(c)?'GWB, VgV, VOB/A, UVgO':c.gebiet==='arbeit'?'ZPO, ArbGG':'ZPO, BGB';
  return`${GOALS[goal]}
${c.wir?`\nWir vertreten: ${cap(P(c.wir,c).nom)}.\n`:''}
Regeln:
- Verwende ausschließlich die Informationen aus der Mitschrift. Füge keine Tatsachen, Aussagen, Daten oder Beträge hinzu.
- Lasse nichts Inhaltliches weg. Ordne jede Aussage der richtigen Person zu.
- Wörtliche Zitate in „…“ bleiben unverändert.
- Juristische Begriffe korrekt verwenden (${law}); Stichpunkt-Fragmente zu vollständigen Sätzen machen, ohne den Sinn zu ändern.
- Ist etwas unklar oder mehrdeutig, markiere es mit [?] statt zu raten.
- Platzhalter in eckigen Klammern (z. B. [KLÄGER]) unverändert übernehmen.
- „Eigene Notizen“ nicht ins Protokoll übernehmen, nur bei offenen Punkten berücksichtigen.
- Gib am Ende gesondert aus: Fristen/Termine, offene Punkte, alle Stellen mit [?].

Mitschrift:
${body}`;
}
function renderKi(){
  const c=C(),ps=$('#pseudo').checked;
  $$('#kiGoal button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.goal===st.goal));
  $('#kiOut').value=kiText(c,st.goal,ps);
  const m=pseudoMap(c),u=[...new Set(m.map(x=>x[1]))];
  $('#mapInfo').textContent=ps?(u.length?`${u.length} Platzhalter aktiv: ${u.join(', ')}`:'Noch keine Namen in der Akte – nichts zu ersetzen.'):'Ohne Platzhalter: echte Namen gehen mit.';
}

/* ---------- Akte ---------- */
function gsel(c,r,lab){
  const cur=(c.g||{})[r]||'',auto=P(r,{...c,g:{...c.g,[r]:''}}).nom,m=P(r,{...c,g:{...c.g,[r]:'m'}}).nom,w=P(r,{...c,g:{...c.g,[r]:'w'}}).nom;
  return`<div class="gsel">${esc(lab||'Im Text')}<select data-k="g.${r}"><option value=""${cur===''?' selected':''}>automatisch: ${esc(auto)}</option>${m!==w?`<option value="m"${cur==='m'?' selected':''}>${esc(m)}</option><option value="w"${cur==='w'?' selected':''}>${esc(w)}</option>`:''}</select></div>`;
}
const fld=(c,k,l,ty='text',ph='')=>`<label class="field">${esc(l)}<input data-k="${k}" type="${ty}" value="${esc(c[k]||'')}"${ph?` placeholder="${esc(ph)}"`:''}></label>`;
const chk=(c,k,l)=>`<label class="chk"><input type="checkbox" data-k="${k}"${c[k]?' checked':''}> ${esc(l)}</label>`;
function renderAkte(){
  const c=C(),V=isV(c),A=c.gebiet==='arbeit';
  const typ=V?[['muendl','Mündliche Verhandlung (§ 166 GWB)'],['olg','Beschwerde – Vergabesenat'],['sonst','Sonstiges']]:[['guete','Güteverhandlung'],[A?'kammer':'haupt',A?'Kammertermin':'Haupttermin / früher erster Termin'],['beweis','Beweisaufnahme'],['vgl','Vergleichsverhandlung'],['sonst','Sonstiges']];
  const sel=(k,l,opts)=>`<label class="field">${esc(l)}<select data-k="${k}">${opts.map(([a,b])=>`<option value="${a}"${(c[k]||'')===a?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  const [sa,sb]=SIDE[c.gebiet||'zivil'];
  const QS=c.qs||[],sugQ=(V?Q_SUG_V:Q_SUG_Z).filter(t=>!QS.some(q=>q.t===t));
  let h=`<div class="card span2"><h2>Themen & Fragen für den Termin</h2><p class="small" style="margin:2px 0 10px">Was willst du ansprechen oder geklärt haben? In der Verhandlung tippst du ein Thema an – alles danach wird ihm zugeordnet, und am Ende siehst du, was offen blieb.</p>
  ${QS.length?`<div class="qlist">${QS.map(q=>`<div class="qi${q.done?' done':''}"><span>${q.done?'✓ ':''}${esc(q.t)}</span><button class="tx" data-qdel="${q.id}" aria-label="Entfernen">✕</button></div>`).join('')}</div>`:''}
  <div class="in-row" style="margin-top:8px"><input class="inp" id="qNew" placeholder="Eigenes Thema oder Frage …" enterkeyhint="done"><button class="btn" id="qAdd">Hinzufügen</button></div>
  ${sugQ.length?`<p class="small" style="margin:12px 0 6px">Typische Themen${V?' vor der Vergabekammer':''} – antippen zum Übernehmen:</p><div class="chips">${sugQ.map(t=>`<button class="chipq" data-qsug="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>`:''}</div>`;
  const on=c.team||[];
  h+=`<div class="card span2"><h2>Unser Team</h2><p class="small" style="margin:2px 0 10px">Wer ist heute dabei? Die Gewählten erscheinen in der Verhandlung als eigene Sprechertasten${c.wir?'':' – wähle dafür unten bei „Wir vertreten“ eure Seite'}. Am Zeilenanfang wechselt auch <b>JA</b> oder <b>ja:</b> den Sprecher.</p>
  <div class="chips">${TEAM.map(t=>`<button class="chipt" data-tt="${esc(t.k)}" aria-pressed="${on.includes(t.k)}"><b>${esc(t.k)}</b> ${esc(tFirst(t))}</button>`).join('')}</div>
  <details style="margin-top:12px"><summary class="small">Team bearbeiten (gilt für alle Verhandlungen)</summary><div class="tgrid">${TEAM.map((t,i)=>`<div class="trow"><input class="inp" data-tk="${i}" data-tf="k" value="${esc(t.k)}" placeholder="Kürzel" style="width:76px"><input class="inp" data-tk="${i}" data-tf="n" value="${esc(t.n)}" placeholder="Name, z. B. Dr. Jonas Albrecht"><select data-tk="${i}" data-tf="g"><option value="m"${t.g!=='w'?' selected':''}>Rechtsanwalt</option><option value="w"${t.g==='w'?' selected':''}>Rechtsanwältin</option></select><button class="tx" data-tdel="${i}" aria-label="Entfernen">✕</button></div>`).join('')}</div><button class="btn" data-tnew="1" style="margin-top:8px">+ Person</button><p class="small" style="margin-top:8px">Im Protokoll steht z. B. „${esc(TEAM[0]?tName(TEAM[0]):'Rechtsanwalt …')} erklärt …“. Steht vor dem Namen schon ein Titel wie „Referendar“, wird er so übernommen.</p></details></div>`;
  h+=`<div class="card span2"><h2>Verfahren</h2><div class="seg" style="margin:10px 0 14px">${[['zivil','Zivilrecht'],['vergabe','Vergaberecht'],['arbeit','Arbeitsrecht']].map(([k,l])=>`<button data-gebiet="${k}" aria-pressed="${(c.gebiet||'zivil')===k}">${l}</button>`).join('')}</div>
  <div class="fgrid">${fld(c,'gericht',V?'Vergabekammer / Vergabesenat':'Gericht','text',V?'z. B. Vergabekammer Rheinland':'z. B. Landgericht Köln')}${fld(c,'az','Aktenzeichen')}${fld(c,'datum','Datum','date')}${fld(c,'saal','Saal / Raum')}${sel('typ','Art des Termins',typ)}${V?fld(c,'gegenstand','Vergabeverfahren / Auftrag','text','z. B. Los 2 Unterhaltsreinigung'):''}${fld(c,'besetzung','Besetzung','text','z. B. Vorsitzende Richterin am LG Dr. Hahn')}${sel('gform','Gericht im Text als',[['vors','die/der Vorsitzende'],['gericht','das Gericht'],['kammer','die Kammer']])}</div>${c.gform==='vors'||!c.gform?gsel(c,'G','Vorsitz im Text'):''}</div>`;
  h+=`<div class="card"><h2>${esc(sa)}</h2><div class="fgrid" style="margin-top:10px">${fld(c,'klName','Name / Firma')}</div>${gsel(c,'KL')}<div class="fgrid" style="margin-top:10px">${fld(c,'kvName','Vertretung','text','z. B. Rechtsanwältin Dr. Kraus')}</div>${gsel(c,'KV')}${!V?chk(c,'klDa','persönlich anwesend'):''}<div class="fgrid" style="margin-top:6px">${fld(c,'klPers','Außerdem anwesend','text','z. B. der Geschäftsführer Herr X')}</div></div>`;
  h+=`<div class="card"><h2>${esc(sb)}</h2><div class="fgrid" style="margin-top:10px">${fld(c,'bkName','Name / Firma')}</div>${gsel(c,'BK')}<div class="fgrid" style="margin-top:10px">${fld(c,'bvName','Vertretung','text','z. B. Rechtsanwalt Lenz')}</div>${gsel(c,'BV')}${!V?chk(c,'bkDaP','persönlich anwesend'):''}<div class="fgrid" style="margin-top:6px">${fld(c,'bkDa','Außerdem anwesend','text','z. B. Frau Y von der Vergabestelle')}</div></div>`;
  if(V)h+=`<div class="card"><h2>Beigeladene</h2><div class="fgrid" style="margin-top:10px">${fld(c,'bgName','Name / Firma')}</div>${gsel(c,'BG')}<div class="fgrid" style="margin-top:10px">${fld(c,'bgvName','Vertretung')}</div>${gsel(c,'BGV')}<div class="fgrid" style="margin-top:6px">${fld(c,'bgDa','Außerdem anwesend')}</div></div>`;
  h+=`<div class="card"><h2>Zeugen & Sachverständige</h2><p class="small" style="margin:2px 0 10px">Zeugen kannst du auch während der Sitzung über „+ Zeuge“ anlegen.</p>${(c.zeugen||[]).map((z,i)=>`<div class="zrow"><input class="inp" data-z="${i}" data-zk="name" value="${esc(z.name)}" placeholder="Vor- und Nachname"><select data-z="${i}" data-zk="g"><option value=""${!z.g?' selected':''}>auto</option><option value="w"${z.g==='w'?' selected':''}>Zeugin</option><option value="m"${z.g==='m'?' selected':''}>Zeuge</option></select><button class="x" data-zdel="${i}" aria-label="Entfernen">${IC.x}</button></div>`).join('')}<button class="btn" data-zadd="1">${IC.plus}Zeuge</button><div class="fgrid" style="margin-top:14px">${fld(c,'svName','Sachverständige(r)','text','z. B. Dipl.-Ing. Frau Brandt')}</div>${gsel(c,'SV')}</div>`;
  h+=`<div class="card"><h2>Wir vertreten</h2><p class="small" style="margin:2px 0 10px">Damit wird „Mandant“ in Notizen richtig zugeordnet und der Mandantenbericht passt.</p><div class="seg">${[['KL',sa],['BK',sb],...(V?[['BG','Beigeladene']]:[]),['','niemanden']].map(([k,l])=>`<button data-wir="${k}" aria-pressed="${(c.wir||'')===k}">${esc(l.split(' /')[0])}</button>`).join('')}</div></div>`;
  h+=`<div class="card"><h2>Eigene Kürzel</h2><p class="small" style="margin:2px 0 8px">Eine Zeile je Kürzel: <b>Kürzel = Text</b>. Platzhalter {KL} {BK} {KV} {BV} {G} setzen die Person grammatisch passend ein.</p><textarea class="code" data-k="kuerzel" style="min-height:110px" placeholder="Urlb = Urlaub">${esc(c.kuerzel||'')}</textarea><details style="margin-top:8px"><summary class="small">Eingebaute Kürzel (${builtin(c).length})</summary><p class="small">${esc(builtin(c).map(([a,b])=>a+' = '+b).join(' · '))}</p></details></div>`;
  h+=`<div class="card"><h2>Einstellungen</h2><h3>Schriftgröße</h3><div class="seg">${[['s','Klein'],['m','Normal'],['l','Groß']].map(([k,l])=>`<button data-fs="${k}" aria-pressed="${db.set.fs===k}">${l}</button>`).join('')}</div><label class="chk" style="margin-top:10px"><input type="checkbox" data-set="autoWho"${db.set.autoWho?' checked':''}> Sprecher automatisch vorschlagen (nach Frage → Antwortender, danach zurück)</label></div>`;
  h+=`<div class="card"><h2>App weitergeben</h2><p class="small" style="margin:2px 0 10px">Sendet nur den Link. Kolleginnen und Kollegen bekommen eine leere App – deine Verhandlungen und Notizen bleiben auf diesem Gerät.</p><div class="btns"><button class="btn pri" id="shareApp">Link senden</button></div></div>`;
  h+=`<div class="card"><h2>Daten & Sicherung</h2><p class="small" style="margin:2px 0 10px">Alles liegt nur auf diesem Gerät und wird bei jedem Eintrag sofort gespeichert. Eine Sicherung kannst du in „Dateien“ ablegen und auf einem anderen Gerät laden.</p>${storeHint()}<p class="small" style="margin:0 0 10px">Letzte Sicherung: <b>${db.set.lastBackup?esc(new Date(db.set.lastBackup).toLocaleDateString('de-DE'))+' '+esc(new Date(db.set.lastBackup).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})):'noch keine'}</b></p><div class="btns"><button class="btn" id="bkExp">Sicherung teilen</button><button class="btn" id="bkImp">Sicherung laden</button><button class="btn danger" id="delCase">Diese Verhandlung löschen</button></div></div>`;
  $('#akte').innerHTML=h;
}
function setF(c,k,v){if(k.startsWith('g.')){c.g=c.g||{};if(v)c.g[k.slice(2)]=v;else delete c.g[k.slice(2)]}else c[k]=v}

/* ---------- Toast, Kopieren, Teilen ---------- */
let tt;
function toast(msg,undo,label,ms){const b=$('#toastBox');b.innerHTML=`<div class="toast"><span>${esc(msg)}</span>${undo?`<button id="undo">${esc(label||'Rückgängig')}</button>`:''}</div>`;clearTimeout(tt);tt=setTimeout(()=>b.innerHTML='',ms||(undo?4500:2200));if(undo)$('#undo').onclick=()=>{undo();b.innerHTML=''}}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Kopiert')}catch(e){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Kopiert')}catch(_){toast('Kopieren nicht möglich')}ta.remove()}}
function download(name,type,data){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove()}catch(e){toast('Speichern nicht möglich – bitte kopieren')}}
async function shareOrSave(name,type,data){try{const f=new File([data],name,{type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}download(name,type,data)}
const fname=(c,ext)=>`Mitschrift_${(c.az||c.datum||'').replace(/[^\wäöüÄÖÜß-]+/g,'-')}.${ext}`;

/* ---------- Navigation ---------- */
function go(tab){
  if(tab==='prot'||tab==='ki'){st.post=tab;tab='post'}
  st.tab=tab;const view=tab==='post'?(st.post||'prot'):tab;
  ['cap','prot','ki','akte'].forEach(t=>$('#v-'+t).hidden=t!==view);
  $$('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));
  $$('[data-post]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.post===(st.post||'prot')));
  $('#main').classList.toggle('cap',tab==='cap');
  renderAll();
  if(tab==='cap')scrollEnd();else window.scrollTo(0,0);
}
function applyFs(){document.documentElement.style.setProperty('--fs',{s:'15px',m:'16px',l:'18px'}[db.set.fs]||'16px')}
function renderAll(){applyFs();renderBar();if(st.tab==='cap'){renderTimeline();renderComposer()}if(st.tab==='post'&&(st.post||'prot')==='prot')renderProt();if(st.tab==='post'&&st.post==='ki')renderKi();if(st.tab==='akte')renderAkte()}

/* ---------- Ereignisse ---------- */
document.addEventListener('click',ev=>{
  const t=ev.target.closest('button,[data-edit]');if(!t)return;const c=C(),d=t.dataset;
  if(d.close){closeSheet();return}
  if(d.back==='events'){sheetEvents();return}
  if(d.back==='cases'){sheetCases();return}
  if(d.tab){go(d.tab);return}
  if(d.go){closeSheet();if(d.go.startsWith('tab:'))go(d.go.slice(4));else pickEv(d.go);return}
  if(d.post){st.post=d.post;go('post');return}
  if(d.more){sheetWho();return}
  if(d.qs){sheetQs();return}
  if(d.pause){sheetPause();return}
  if(d.pdone){const e=c.entries.find(x=>x.id===d.pdone);if(e){e.ask=false;e.askDone=true;save();sheetPause();renderCap()}return}
  if(d.pforts){closeSheet();addEv('forts',{});return}
  if(d.pcopy){copy(pauseText(c));return}
  if(d.tadd){c.team=[...(c.team||[]),d.tadd];db.set.lastTeam=c.team.slice();st.role='W:'+d.tadd;st.auto=false;save();closeSheet();renderCap();$('#inp').focus();return}
  if(d.tt){const k=d.tt,on=c.team||[];c.team=on.includes(k)?on.filter(x=>x!==k):[...on,k];db.set.lastTeam=c.team.slice();save();renderAkte();return}
  if(d.tdel!=null){TEAM.splice(+d.tdel,1);save();renderAkte();return}
  if(d.tnew){TEAM.push({k:'',n:'',g:'m'});save();renderAkte();const ins=$$('#akte [data-tk][data-tf=k]');ins[ins.length-1].focus();return}
  if(d.qpick!=null){st.q=d.qpick||null;closeSheet();renderCap();$('#inp').focus();return}
  if(d.qoff){st.q=null;renderComposer();return}
  if(d.qdel){c.qs=(c.qs||[]).filter(q=>q.id!==d.qdel);save();renderAkte();return}
  if(d.qsug){addQ(c,d.qsug);save();renderAkte();return}
  if(d.tipx){c.tipOff=c.tipOff||{};c.tipOff[d.tipx]=1;save();renderComposer();return}
  if(d.vstart){c.vern={z:d.vstart,asker:st.role===d.vstart?'G':st.role};st.role=c.vern.asker;save();closeSheet();renderCap();$('#inp').focus();return}
  if(d.vend){delete c.vern;save();renderComposer();return}
  if(d.role){if(!$('#sheetWrap').hidden)closeSheet();st.role=d.role;st.auto=false;renderComposer();$('#inp').focus();return}
  if(d.act){st.act=d.act;$('#acts').hidden=true;$('#kindBtn').setAttribute('aria-expanded','false');renderComposer();$('#inp').focus();return}
  if(d.addz){sheetAddZ();return}
  if(d.ev){pickEv(d.ev);return}
  if(d.edit){sheetEdit(d.edit);return}
  if(d.case){db.cur=d.case;st.role='G';st.auto=false;save();closeSheet();go('cap');return}
  if(d.newcase){sheetNewCase();return}
  if(d.goal){st.goal=d.goal;renderKi();return}
  if(d.gebiet){c.gebiet=d.gebiet;if(isV(c)&&!['muendl','olg','sonst'].includes(c.typ))c.typ='muendl';if(!isV(c)&&['muendl','olg'].includes(c.typ))c.typ=c.gebiet==='arbeit'?'kammer':'haupt';c.beispiel=false;save();renderAll();return}
  if(d.wir!=null&&t.closest('#akte')){c.wir=d.wir;save();renderAkte();return}
  if(d.fs){db.set.fs=d.fs;save();renderAll();return}
  if(d.zadd){c.zeugen.push({name:'',g:''});save();renderAkte();const ins=$$('#akte [data-zk=name]');ins[ins.length-1].focus();return}
  if(d.zdel!=null){c.zeugen.splice(+d.zdel,1);save();renderAkte();return}
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){if(!$('#sheetWrap').hidden){closeSheet();return}if(!$('#acts').hidden){$('#acts').hidden=true;$('#kindBtn').setAttribute('aria-expanded','false');return}}
  if(ev.key==='Enter'&&ev.target.dataset&&ev.target.dataset.edit){sheetEdit(ev.target.dataset.edit)}
});
$('#caseBtn').onclick=sheetCases;
$('#ringBtn').onclick=()=>{if(!MOB()&&st.tab==='cap'){$('#checkSide').scrollIntoView({block:'nearest'});return}sheetChecks()};
$('#evBtn').onclick=sheetEvents;
$('#send').onclick=()=>{addEntry();$('#inp').focus()};
$('#kindBtn').onclick=()=>{const a=$('#acts');a.hidden=!a.hidden;$('#kindBtn').setAttribute('aria-expanded',!a.hidden)};
$('#tImp').onclick=()=>{st.imp=!st.imp;renderComposer()};
$('#tAsk').onclick=()=>{st.ask=!st.ask;renderComposer()};
const inp=$('#inp');
inp.addEventListener('input',()=>{autoGrow();preview()});
inp.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();addEntry();return}
  if(e.altKey&&/^Digit[1-9]$/.test(e.code)){const r=roles(C())[+e.code.slice(5)-1];if(r){e.preventDefault();st.role=r;st.auto=false;renderComposer()}}
});
$('#optTimes').onchange=e=>{db.set.times=e.target.checked;save();renderProt()};
$('#optNotes').onchange=e=>{db.set.notes=e.target.checked;save();renderProt()};
$('#optSum').onchange=e=>{db.set.summary=e.target.checked;save();renderProt()};
$('#cpProt').onclick=()=>copy(protocol(C(),protOpts()));
$('#shTxt').onclick=()=>shareOrSave(fname(C(),'txt'),'text/plain;charset=utf-8',protocol(C(),protOpts()));
$('#shDoc').onclick=()=>{const t=protocol(C(),protOpts());shareOrSave(fname(C(),'doc'),'application/msword',`<html><head><meta charset="utf-8"></head><body style="font-family:'Times New Roman';font-size:12pt">${t.split('\n').map(l=>/^(I|II|III|IV|V|VI)\. /.test(l)?`<h2 style="font-size:13pt;margin:12pt 0 6pt">${esc(l)}</h2>`:/^[A-ZÄÖÜ][^–.:]{2,60}$/.test(l)&&!/^(In dem|gegen|Az)/.test(l)?`<p style="margin:8pt 0 3pt"><b>${esc(l)}</b></p>`:`<p style="margin:0 0 6pt">${esc(l)||'&nbsp;'}</p>`).join('')}</body></html>`)};
$('#pseudo').onchange=renderKi;
$('#cpKi').onclick=()=>copy(kiText(C(),st.goal,$('#pseudo').checked));
$('#reins').onclick=()=>{let t=$('#kiBack').value;const seen=new Set();for(const [v,ph] of pseudoMap(C())){if(seen.has(ph))continue;seen.add(ph);t=t.split(ph).join(v)}$('#kiBack').value=t;copy(t)};
const akte=$('#akte');
akte.addEventListener('input',e=>{const t=e.target,c=C();
  if(t.dataset.k){setF(c,t.dataset.k,t.type==='checkbox'?t.checked:t.value);c.beispiel=false;save();renderBar();return}
  if(t.dataset.z!=null){c.zeugen[+t.dataset.z][t.dataset.zk]=t.value;save();return}
  if(t.dataset.tk!=null){const tt=TEAM[+t.dataset.tk],f=t.dataset.tf;if(f==='k'){const old=tt.k;tt.k=t.value.trim();for(const cc of db.cases)if(cc.team)cc.team=cc.team.map(x=>x===old?tt.k:x)}else tt[f]=t.value;save();return}
  if(t.dataset.set){db.set[t.dataset.set]=t.checked;save()}});
akte.addEventListener('keydown',e=>{if(e.target.id==='qNew'&&e.key==='Enter'){e.preventDefault();if(e.target.value.trim()){addQ(C(),e.target.value);save();renderAkte();$('#qNew').focus()}}});
let aktePending=false;
const akteSafe=()=>{setTimeout(()=>{const a=document.activeElement;if(a&&akte.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){aktePending=true;return}aktePending=false;renderAkte()},0)};
akte.addEventListener('change',e=>{const k=e.target.dataset.k||'';if(k.startsWith('g.')||k==='gform'||e.target.dataset.zk==='g'||e.target.dataset.tf==='g')renderAkte();else if(k.endsWith('Name')||e.target.dataset.tk!=null)akteSafe()});
akte.addEventListener('focusout',e=>{if(aktePending&&!(e.relatedTarget&&akte.contains(e.relatedTarget)))akteSafe()});
akte.addEventListener('click',e=>{const id=e.target.closest('button')&&e.target.closest('button').id;
  if(id==='bkExp')backupNow();
  if(id==='bkImp')$('#importFile').click();
  if(id==='qAdd'){const i=$('#qNew');if(i.value.trim()){addQ(C(),i.value);save();renderAkte();$('#qNew').focus()}}
  if(id==='shareApp'){const url=APP_URL,text='Mitschrift für Verhandlungen – läuft offline auf dem Gerät. Öffnen und in Safari über „Teilen → Zum Home-Bildschirm“ installieren.';if(navigator.share)navigator.share({title:'Mitschrift',text,url}).catch(()=>{});else copy(text+'\n'+url)}
  if(id==='delCase'){const b=e.target.closest('button');if(Date.now()-st.delArm>4000){st.delArm=Date.now();b.textContent='Wirklich löschen? Nochmal tippen';return}
    const c=C(),i=db.cases.indexOf(c);db.cases.splice(i,1);if(!db.cases.length)db.cases=samples();db.cur=db.cases[0].id;st.delArm=0;save();go('cap');toast('Verhandlung gelöscht',()=>{db.cases.splice(i,0,c);db.cur=c.id;save();go('cap')})}
});
$('#importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(!j||!Array.isArray(j.cases))throw 0;let n=0;for(const c of j.cases){if(!c||!c.id||!Array.isArray(c.entries))continue;const k=db.cases.findIndex(x=>x.id===c.id);if(k>=0)db.cases[k]=c;else db.cases.push(c);n++}db.cases=db.cases.filter(c=>!c.beispiel||db.cases.length===1);save();renderAll();toast(`${n} Verhandlung${n===1?'':'en'} geladen`)}catch(_){toast('Datei ist keine gültige Sicherung')}e.target.value=''};

/* ---------- iPhone: Tastatur, Pulthöhe, Netz ---------- */
const root=document.documentElement,vv=window.visualViewport;
function vvFix(){const kb=vv&&MOB()?Math.max(0,innerHeight-vv.height-vv.offsetTop):0;root.style.setProperty('--kb',(kb>60?kb:0)+'px');
  if(vv&&MOB()){root.style.setProperty('--vvt',Math.max(0,vv.offsetTop)+'px');root.style.setProperty('--vvh',vv.height+'px')}else{root.style.removeProperty('--vvt');root.style.removeProperty('--vvh')}}
vvFix();addEventListener('resize',vvFix);addEventListener('orientationchange',()=>setTimeout(vvFix,300));
/* Blätter: Tipp auf den Hintergrund, Wischen nach unten, Fehler blockieren nie */
$('#sheetWrap .scrim').addEventListener('click',e=>{e.preventDefault();closeSheet()});
$('#sheetWrap .scrim').addEventListener('touchend',e=>{e.preventDefault();closeSheet()},{passive:false});
(()=>{const s=$('#sheet');let y0=null,dy=0;
  s.addEventListener('touchstart',e=>{const t=e.target;if(t.closest('input,textarea,select'))return;if(t.closest('.grab-zone,.sheet-head')||s.scrollTop<=0){y0=e.touches[0].clientY;dy=0}},{passive:true});
  s.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0&&s.scrollTop<=0){s.style.transform=`translateY(${dy}px)`}else if(dy<0){y0=null;s.style.transform=''}},{passive:true});
  s.addEventListener('touchend',()=>{if(y0==null)return;y0=null;if(dy>90)closeSheet();else s.style.transform='';dy=0},{passive:true});
  s.addEventListener('touchcancel',()=>{y0=null;s.style.transform=''},{passive:true})})();
addEventListener('error',e=>{console.error(e.message);if(!$('#sheetWrap').hidden&&!$('#sheet .sheet-head'))closeSheet()});
/* Entwurf im Eingabefeld bleibt erhalten (auch bei Update/Neustart) */
const DKEY=KEY+'-draft';
function saveDraft(){try{const v=inp.value;if(v.trim())localStorage.setItem(DKEY,JSON.stringify({cur:db.cur,v}));else localStorage.removeItem(DKEY)}catch(e){}}
inp.addEventListener('input',saveDraft);inp.addEventListener('keydown',()=>setTimeout(saveDraft,0));$('#send').addEventListener('click',()=>setTimeout(saveDraft,0));
try{const d=JSON.parse(localStorage.getItem(DKEY)||'null');if(d&&d.v&&d.cur===db.cur&&!inp.value){inp.value=d.v;setTimeout(()=>{autoGrow();preview()},0)}}catch(e){}
addEventListener('pagehide',()=>{save();saveDraft()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){save();saveDraft()}});
if(vv){vv.addEventListener('resize',vvFix);vv.addEventListener('scroll',vvFix)}
inp.addEventListener('focus',()=>document.body.classList.add('kb'));
inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)document.body.classList.remove('kb')},120));
if(window.ResizeObserver)new ResizeObserver(()=>root.style.setProperty('--comp-h',(MOB()?$('#composer').offsetHeight:0)+'px')).observe($('#composer'));
const net=()=>{const on=navigator.onLine;$('#net').classList.toggle('off',!on);$('#net').title=on?'Online – trotzdem bleibt alles auf dem Gerät':'Offline – funktioniert weiter'};
addEventListener('online',net);addEventListener('offline',net);net();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
setInterval(renderBar,30000);
addEventListener('app-update',()=>toast('Neue Version bereit',()=>location.reload(),'Jetzt laden',15000));
go('cap');
if(!db.cases.some(c=>!c.beispiel))idbGet().then(j=>{try{const s=j&&JSON.parse(j);if(s&&Array.isArray(s.cases)&&s.cases.some(c=>!c.beispiel)&&!db.cases.some(c=>!c.beispiel)){s.set=Object.assign({},db.set,s.set||{});db=s;TEAM=db.set.team;save();renderAll();toast('Gespeicherte Verhandlungen wiederhergestellt')}}catch(e){}});
