/* Sprach-Engine: Personen, Kürzel, Satzbau, Ereignisse. Läuft ohne Oberfläche (test/mitschrift.mjs). */
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const dfmt=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?`${m[3]}.${m[2]}.${m[1]}`:(s||'…')};

/* Geschlecht aus Namen: Rechtsanwältin/Frau/Firma → weiblich (die Klägerin), Rechtsanwalt/Herr → männlich */
const FIRM=/\b(GmbH|gGmbH|AG|KG|OHG|UG|SE|GbR|mbH|e\.\s?V\.|eG|Stadt|Gemeinde|Landkreis|Kreis|Land|Bund|Bundesrepublik|Freistaat|Firma|Anstalt|Körperschaft|Verband|Behörde|Amt|Universität|Hochschule|Klinikum|Stiftung|Gesellschaft|Kommune|Zweckverband|Bank|Sparkasse|Versicherung|Holding|Partnerschaft)\b/;
const MALE_FN=new Set('Uwe Ole Mike Luca Kai Jens Rene René Andre André Pierre Elias Noah Jonah Mustafa Joshua Nikita Sascha Dave Steve Bodo Arne Hauke Timo Heiko Ingo Hugo Otto Bruno Marco Mario Dario Enrico Luka Nico Niko Jakob Kevin'.split(' '));
function genderOfName(v){
  if(!v)return null;
  if(/\b(Rechtsanwältin|RAin|Frau|Richterin|Assessorin|Notarin|Geschäftsführerin|Prokuristin)\b/.test(v))return'w';
  if(/\b(Rechtsanwalt|RA|Herr|Herrn|Richter|Assessor|Notar|Geschäftsführer|Prokurist)\b/.test(v))return'm';
  if(FIRM.test(v))return'w';
  const fn=v.replace(/\b(Dr|Prof)\.\s*/g,'').trim().split(/\s+/)[0]||'';
  if(/^[A-ZÄÖÜ][a-zäöüß]{2,}$/.test(fn))return MALE_FN.has(fn)?'m':/(a|e|ine|in|ia|y)$/.test(fn)?'w':'m';
  return null;
}
function inferG(role,c){
  if(role==='G'){const b=(c.besetzung||'').split(',')[0];if(/Vorsitzende\b|Richterin/.test(b))return'w';return'm'}
  if(role[0]==='Z'){const z=(c.zeugen||[])[+role.slice(1)-1]||{};return z.g||genderOfName(z.name)||'m'}
  const src={KL:c.klName,BK:c.bkName,BG:c.bgName,KV:c.kvName,BV:c.bvName,BGV:c.bgvName,SV:c.svName}[role];
  return genderOfName(src)||(isV(c)&&/^(KL|BK|BG)$/.test(role)?'w':'m');
}
const RC={G:'#5b5bd6',KV:'#0d8a66',KL:'#34b48d',BV:'#d0601f',BK:'#e8975a',BGV:'#a03cbe',BG:'#c784dc',SV:'#64748b',P:'#4b5563',Z:'#0b8fd6',EV:'#9097a1'};
const roleColor=r=>r&&r.startsWith('W:')?'#2f5bea':r&&r[0]==='Z'?RC.Z:(RC[r]||RC.EV);

function P(role,c){
  if(isW(role)){const t=teamOf(role),n=tName(t),w=t.g==='w';return{nom:n,bn:n,bg:n,bd:n,gen:'von '+n,dat:n,acc:n,w,pl:false,pron:w?'sie':'er'}}
  const V=c.gebiet==='vergabe';
  const g=(c.g||{})[role]||inferG(role,c),w=g==='w';
  const mk=(art,bn,bg,bd,ex='')=>({nom:art+' '+bn+ex,bn:bn+ex,bg:bg+ex,bd:bd+ex,w,gen:(w?'der ':'des ')+bg+ex,dat:(w?'der ':'dem ')+bd+ex,acc:(w?'die '+bn:'den '+bd)+ex,pl:false,pron:w?'sie':'er'});
  if(role==='G'){
    if(c.gform==='gericht')return{nom:'das Gericht',bn:'Gericht',bg:'Gerichts',bd:'Gericht',gen:'des Gerichts',dat:'dem Gericht',acc:'das Gericht',pl:false,pron:'es'};
    if(c.gform==='kammer')return{nom:'die Kammer',bn:'Kammer',bg:'Kammer',bd:'Kammer',gen:'der Kammer',dat:'der Kammer',acc:'die Kammer',pl:false,pron:'sie',w:true};
    return w?mk('die','Vorsitzende','Vorsitzenden','Vorsitzenden'):mk('der','Vorsitzende','Vorsitzenden','Vorsitzenden');
  }
  if(V){
    if(role==='KL')return w?mk('die','Antragstellerin','Antragstellerin','Antragstellerin'):mk('der','Antragsteller','Antragstellers','Antragsteller');
    if(role==='BK')return w?mk('die','Antragsgegnerin','Antragsgegnerin','Antragsgegnerin'):mk('der','Antragsgegner','Antragsgegners','Antragsgegner');
    if(role==='BG')return w?mk('die','Beigeladene','Beigeladenen','Beigeladenen'):mk('der','Beigeladene','Beigeladenen','Beigeladenen');
    if(role==='KV'||role==='BV'||role==='BGV'){const of=' '+P(partyOf[role],c).gen;return w?mk('die','Vertreterin','Vertreterin','Vertreterin',of):mk('der','Vertreter','Vertreters','Vertreter',of)}
    if(role==='P')return{nom:'die Beteiligten',bn:'Beteiligten',bg:'Beteiligten',bd:'Beteiligten',gen:'der Beteiligten',dat:'den Beteiligten',acc:'die Beteiligten',pl:true,pron:'sie'};
  }
  if(role==='KL')return w?mk('die','Klägerin','Klägerin','Klägerin'):mk('der','Kläger','Klägers','Kläger');
  if(role==='BK')return w?mk('die','Beklagte','Beklagten','Beklagten'):mk('der','Beklagte','Beklagten','Beklagten');
  if(role==='KV')return w?mk('die','Klägervertreterin','Klägervertreterin','Klägervertreterin'):mk('der','Klägervertreter','Klägervertreters','Klägervertreter');
  if(role==='BV')return w?mk('die','Beklagtenvertreterin','Beklagtenvertreterin','Beklagtenvertreterin'):mk('der','Beklagtenvertreter','Beklagtenvertreters','Beklagtenvertreter');
  if(role==='SV')return w?mk('die','Sachverständige','Sachverständigen','Sachverständigen'):mk('der','Sachverständige','Sachverständigen','Sachverständigen');
  if(role==='P')return{nom:'die Parteien',bn:'Parteien',bg:'Parteien',bd:'Parteien',gen:'der Parteien',dat:'den Parteien',acc:'die Parteien',pl:true,pron:'sie'};
  if(role[0]==='Z'){const z=(c.zeugen||[])[+role.slice(1)-1]||{name:'',g:'m'};const n=z.name?' '+z.name.split(' ').pop():'';const zw=inferG(role,c)==='w';
    return zw?{...mk('die','Zeugin','Zeugin','Zeugin',n),w:true,pron:'sie',gen:'der Zeugin'+n,dat:'der Zeugin'+n,acc:'die Zeugin'+n}:{...mk('der','Zeuge','Zeugen','Zeugen',n),w:false,pron:'er',gen:'des Zeugen'+n,dat:'dem Zeugen'+n,acc:'den Zeugen'+n}}
  return{nom:'?',gen:'?',dat:'?',acc:'?',pl:false,pron:'er'};
}
const isV=c=>c.gebiet==='vergabe';
const zRoles=c=>(c.zeugen||[]).map((_,i)=>'Z'+(i+1));
const roles0=c=>isV(c)?['G','KV','BV','BGV','KL','BK','BG',...zRoles(c),'SV','P']:['G','KV','BV','KL','BK',...zRoles(c),'SV','P'];
const LBL={KV:'KV',BV:'BV',SV:'SV',P:'Parteien'},LBLV={KV:'ASt-V',BV:'AG-V',BGV:'BGl-V',KL:'ASt',BK:'AG',BG:'BGl',SV:'SV',P:'Beteiligte'};
const roles=c=>{const r=roles0(c),on=teamOn(c);if(c.wir&&on.length){const i=r.indexOf({KL:'KV',BK:'BV',BG:'BGV'}[c.wir]);if(i>=0)r.splice(i,1,...on.map(k=>'W:'+k))}return r};
const roleLabel=(r,c)=>{if(isW(r))return teamOf(r).k;if(r[0]==='Z')return(((c.zeugen||[])[+r.slice(1)-1]||{}).name||('Zeuge '+r.slice(1))).split(' ').pop();
  if(r==='G')return c.gform==='kammer'?'Kammer':isV(c)?'Vorsitz':'Gericht';
  if(isV(c))return LBLV[r];
  if(r==='KL')return P('KL',c).w?'Klägerin':'Kläger';if(r==='BK')return P('BK',c).w?'Beklagte':'Beklagter';return LBL[r]};
const partyOf={KV:'KL',BV:'BK',BGV:'BG'};
/* Eigenes Team: Sprecher „W:JA“ usw. – Liste kommt aus den Einstellungen */
let TEAM=[];
const isW=r=>typeof r==='string'&&r.startsWith('W:');
const teamOf=r=>TEAM.find(t=>'W:'+t.k===r)||{k:String(r).slice(2),n:String(r).slice(2),g:'m'};
const TITLE_RE=/^(RA\b|RAin\b|Rechtsanw|Dr\.|Prof|Herr\b|Frau\b|Ref|Wiss|Syndikus)/;
const tName=t=>TITLE_RE.test(t.n||'')?t.n:(t.g==='w'?'Rechtsanwältin ':'Rechtsanwalt ')+(t.n||t.k);
const tFirst=t=>(t.n||t.k).replace(/^(RA|RAin|Rechtsanwalt|Rechtsanwältin|Dr\.|Prof\.|Herr|Frau)\s+/g,'').split(' ')[0];
const pOf=(r,c)=>isW(r)?c.wir:partyOf[r];
const teamOn=c=>(c.team||[]).filter(k=>TEAM.some(t=>t.k===k));

/* ---------- Kürzel ---------- */
const K_COMMON=[['str.','streitig'],['Fdg','Forderung'],['Fdg.','Forderung'],['Werklohnfdg','Werklohnforderung'],['Mgl.','Mängel'],['unvollst.','unvollständig'],['mglw.','möglicherweise'],['wg.','wegen'],['Nachw.','Nachweis'],['Ang.','Angebot'],['LV','Leistungsverzeichnis'],['Vorabinfo','Vorabinformation'],['SS','Schriftsatz'],['v.','vom'],['d.A.','d. A.'],['Anl.','Anlage'],['unstr.','unstreitig'],['bestr.','bestritten'],['Vortr.','Vortrag'],['Beh.','Behauptung'],['Bew.','Beweis'],['BA','Beweisaufnahme'],['GA','Gutachten'],['Zg.','Zeuge'],['Zgn.','Zeugin'],['ggf.','gegebenenfalls'],['bzgl.','bezüglich'],['wg.','wegen'],['zw.','zwischen'],['u.','und'],['GF','Geschäftsführung'],['T€','Tsd. €'],['=>','daher'],['->','daraufhin']];
const K_PARTEI=[['Kl.','{KL}'],['Kl','{KL}'],['Bekl.','{BK}'],['Bekl','{BK}'],['Vgl','Vergleich'],['Vgl.','Vergleich'],['VglV','Vergleichsvorschlag'],['Wid.','Widerruf']];
const K={
  zivil:[...K_PARTEI,['KlErw','Klageerweiterung'],['KlRückn','Klagerücknahme'],['VU','Versäumnisurteil'],['BB','Beweisbeschluss'],['SW','Streitwert'],['Anerk.','Anerkenntnis'],['Erl.','Erledigung'],['Inaug.','Inaugenscheinnahme'],['SVG','Sachverständigengutachten'],['Zahlg','Zahlung'],['Rg.','Rechnung'],['SE','Schadensersatz'],['WL','Werklohn'],['Abn.','Abnahme'],['Nachb.','Nachbesserung'],['Mind.','Minderung'],['Rücktr.','Rücktritt'],['Verj.','Verjährung'],['Aufr.','Aufrechnung'],['ZBR','Zurückbehaltungsrecht'],['VZ','Verzug'],['SchmG','Schmerzensgeld'],['VKU','Verkehrsunfall']],
  arbeit:[...K_PARTEI,['Kdg.','Kündigung'],['Kdg','Kündigung'],['fristl.','fristlose'],['ordentl.','ordentliche'],['Abm','Abmahnung'],['Abm.','Abmahnung'],['AV','Arbeitsvertrag'],['ArbGeb','Arbeitgeber'],['ArbN','Arbeitnehmer'],['Abf','Abfindung'],['BMG','Bruttomonatsgehälter'],['Zug.','Zugang'],['BR','Betriebsrat']],
  vergabe:[['ASt','{KL}'],['AG','{BK}'],['Ag','{BK}'],['BGl','{BG}'],['Beigel.','{BG}'],['VK','Vergabekammer'],['NPA','Nachprüfungsantrag'],['VgA','Vergabeakte'],['VV','Vergabevermerk'],['VgU','Vergabeunterlagen'],['LV','Leistungsverzeichnis'],['ZK','Zuschlagskriterien'],['EK','Eignungskriterien'],['Zuschl.','Zuschlag'],['ZV','Zuschlagsverbot'],['Ang.','Angebot'],['AngW','Angebotswertung'],['Wertg','Wertung'],['Eign.','Eignung'],['Mindestanf.','Mindestanforderungen'],['Ref.','Referenzen'],['Gew.','Gewichtung'],['UNA','ungewöhnlich niedriges Angebot'],['Aufkl.','Aufklärung'],['Ausschl.','Ausschluss'],['Nachf.','Nachforderung'],['VorabI','Vorabinformation nach § 134 GWB'],['Präkl.','Präklusion'],['AE','Akteneinsicht'],['BuG','Betriebs- und Geschäftsgeheimnisse'],['Bek.','Bekanntmachung'],['EU-Bek.','EU-Bekanntmachung']]
};
const builtin=c=>[...(K[c.gebiet]||K.zivil),...K_COMMON];
const FIN=new Set('ist sind war waren hat haben hatte hatten habe wird werden wurde wurden kann können konnte konnten muss müssen musste mussten soll sollen sollte sollten will wollen wollte darf dürfen durfte dürfte könnte müsste möchte möchten sei seien gibt gab liegt lag liegen lagen geht ging kam kommt weiß wusste hätte wäre steht stand stehen fehlt fehlen fehlte gilt galt reicht reichte läuft lief trifft traf stimmt passt bestand besteht erfolgte erhielt erhielten zahlte zahlten lieferte rügte rügten sagte sagten bestätigte schickte sandte nahm bekam fand ließ wollten konnten mussten durften sollten gehört gehörte verlangt verlangte fordert forderte'.split(' '));
const KONJ={fehlt:'fehle',liegt:'liege',gibt:'gebe',geht:'gehe',kommt:'komme',besteht:'bestehe',steht:'stehe',gilt:'gelte',reicht:'reiche',passt:'passe',zahlt:'zahle',trifft:'treffe',bleibt:'bleibe',folgt:'folge',ergibt:'ergebe',hält:'halte',sieht:'sehe',macht:'mache',braucht:'brauche',enthält:'enthalte',liegen:'lägen',fehlte:['habe','gefehlt'],lag:['habe','gelegen'],lagen:['hätten','gelegen'],lag:['habe','gelegen'],gab:['habe','gegeben'],kam:['sei','gekommen'],kamen:['seien','gekommen'],wusste:['habe','gewusst'],ist:'sei',sind:'seien',bin:'sei',hat:'habe',haben:'hätten',kann:'könne',will:'wolle',muss:'müsse',soll:'solle',weiß:'wisse',wird:'werde',darf:'dürfe',war:['sei','gewesen'],waren:['seien','gewesen'],hatte:['habe','gehabt'],hatten:['hätten','gehabt'],wusste:['habe','gewusst']};
const DAT_P=new Set('mit von bei nach zu aus seit gegenüber gemäß laut entgegen'.split(' ')),ACC_P=new Set('für gegen durch ohne um wider'.split(' '));
const ARTS={des:'bg',dem:'bd',den:'bd',der:'w',die:'bn'};
function userK(c){return(c.kuerzel||'').split('\n').map(l=>l.split('=')).filter(a=>a.length>1&&a[0].trim()).map(a=>[a[0].trim(),a.slice(1).join('=').trim()])}
function expand(x,c,role){
  const list=[...userK(c),...builtin(c)].sort((a,b)=>b[0].length-a[0].length);
  const party=partyOf[role]||c.wir||'';
  if(party)x=x.replace(/(^|\s)(mein(e)?\s+)?(Mandant(in)?|Mdt\.?|Mdtin\.?)(?=$|[\s,.;:!?])/g,(m,a)=>a+'{'+party+'}');
  x=x.replace(/(^|\s)(ASt|AG|Ag|BGl|K|B)\s?(\d+)\b/g,'$1$2\u200b$3');
  for(const [k,v] of list){
    const re=new RegExp('(^|[\\s(„"])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[\\s,.;:!?)“"])','g');
    x=x.replace(re,(m,a)=>a+v);
  }
  x=x.replace(/\u200b/g,' ');
  x=x.replace(/^(Kammer|Vergabekammer|VK)\b/,m=>'die '+(m==='VK'?'Vergabekammer':m)).replace(/^Gericht\b/,'das Gericht');
  return x.replace(/((?:^|[^\wäöüÄÖÜß])([\wäöüÄÖÜß]+)\s+)?\{(KL|BK|KV|BV|BGV|BG|G|SV)\}/gi,(m,pre,w,r,off)=>{const p=P(r.toUpperCase(),c),lo=(w||'').toLowerCase();pre=pre||'';
    if(ARTS[lo]){const f=ARTS[lo]==='w'?(p.w?p.bd:p.bn):p[ARTS[lo]]||p.bn;return pre+f}
    if(/^(vom|zum|beim|im)$/.test(lo))return pre+(p.w?p.dat:p.bd);
    if(DAT_P.has(lo))return pre+p.dat;
    if(ACC_P.has(lo))return pre+p.acc;
    if(w&&/^[A-ZÄÖÜ][a-zäöüß]{2,}$/.test(w)&&!/^(heute|gestern|morgen|dann|danach|auch|aber|und|oder|dass|ob|nur|jetzt|damals|sodann|nein|ja|wenn|weil|als|so|nach|vor|seit)$/.test(lo))return pre+p.gen;
    return pre+p.nom}).replace(/(\d+)k\b/g,'$1.000');
}
const words=s=>s.split(/\s+/).filter(Boolean);
function moveVerb(x){
  const i=x.indexOf(', ');const head=i<0?x:x.slice(0,i),tail=i<0?'':x.slice(i);
  const w=words(head);const k=w.findIndex((t,j)=>FIN.has(t.toLowerCase()));
  if(k<0||k===w.length-1)return x;
  const v=w.splice(k,1)[0];w.push(v);return w.join(' ')+tail;
}
function indirect(x,p){
  const pr=p.pron,w=p.w;
  const pos=w?'ihr':'sein';
  return x.split(/(?<=,)\s+/).map(cl=>{let add='';
    let t=words(cl).map((tok,ti)=>{const m=/^(.*?)([,.;:!?]*)$/.exec(tok);let b=m[1],pu=m[2],lo=b.toLowerCase();
      if(lo==='ich')b=pr;else if(lo==='mich')b=w?'sie':'ihn';else if(lo==='mir')b=w?'ihr':'ihm';
      else if(/^mein(e|en|em|er|es)?$/.test(lo))b=pos+lo.slice(4);
      else if(p.pl&&lo==='wir')b='sie';else if(p.pl&&/^unser/.test(lo))b='ihr'+lo.slice(5);
      else if(KONJ[lo]&&(ti===0||!/^[A-ZÄÖÜ]/.test(b))){const k=KONJ[lo];if(Array.isArray(k)){b=k[0];add=k[1]}else b=k}
      return b+pu});
    if(add){const tok=t[t.length-1],date=/\d\.$/.test(tok)||/^\d{1,2}\.\d{1,2}$/.test(tok),last=date?tok.replace(/\.?$/,'.'):tok.replace(/[,.;:!?]+$/,''),pu=date?'':(/[,.;:!?]+$/.exec(tok)||[''])[0];
      if(/^(bei|vor|an|aus|zu|ein|mit|auf|ab|fest|nach|zurück|dar|her|hin|weg|vorbei|vorher)$/i.test(last)&&t.length>=2)t[t.length-1]=last.toLowerCase()+add+pu;
      else if(!/^ge|iert$|en$/.test(last)||t.length<3)t[t.length-1]=last+' '+add+pu}
    return t.join(' ')}).join(' ');
}
const hasVerb=x=>words(x).some((t,i)=>(i===0||!/^[A-ZÄÖÜ]/.test(t))&&FIN.has(t.toLowerCase().replace(/[,.;:!?]/g,'')));
const dassC=x=>/^dass\s/i.test(x)?'dass '+moveVerb(x.slice(5)):'dass '+moveVerb(x);
const WQ=/^(wann|wo|warum|weshalb|wieso|wie|was|wer|wen|wem|welche[rsmn]?|wodurch|womit|wohin|woher)\b/i;
const trimP=x=>x.trim().replace(/[.?!;]+$/,'');

const ACTS={
  erkl:{l:'erklärt',n:'Erklärung'},frage:{l:'fragt',n:'Frage'},hinw:{l:'Hinweis',n:'Hinweis',only:'G'},antr:{l:'beantragt',n:'Antrag'},bestr:{l:'bestreitet',n:'Bestreiten'},einr:{l:'räumt ein',n:'Zugeständnis'},
  woertl:{l:'wörtlich',n:'Wörtlich'},vgl:{l:'Vergleichsvorschlag',n:'Vergleichsvorschlag'},zust:{l:'stimmt zu',n:'Zustimmung'},abl:{l:'lehnt ab',n:'Ablehnung'},unstr:{l:'unstreitig',n:'Unstreitig'},
  rauff:{l:'Rechtsauffassung',n:'Rechtsauffassung',only:'G'},besch:{l:'Beschluss',n:'Beschluss',only:'G'},notiz:{l:'Notiz für mich',n:'Notiz'}
};

/* ---------- Stichpunkte → vollständige Sätze (nur Grammatik, kein neuer Inhalt) ---------- */
const NG={Preisprüfung:'f',Prüfung:'f',Schwärzung:'f',Einsicht:'f',Beanstandung:'f',Bedenken:'p',Entscheidung:'f',Rüge:'f',Rügen:'p',Angebot:'n',Angebote:'p',Zugang:'m',Vorabinformation:'f',Referenzen:'p',Referenz:'f',Zuschlag:'m',Wertung:'f',Eignung:'f',Nachweis:'m',Nachweise:'p',Frist:'f',Antrag:'m',Schriftsatz:'m',Vergabevermerk:'m',Akteneinsicht:'f',Mail:'f','E-Mail':'f',Rechnung:'f',Mängel:'p',Mangel:'m',Abnahme:'f',Vertrag:'m',Leistung:'f',Leistungen:'p',Zahlung:'f',Kündigung:'f',Ausschluss:'m',Aufklärung:'f',Preis:'m',Preise:'p',Kalkulation:'f',Unterlagen:'p',Nachforderung:'f',Auftrag:'m',Leistungsverzeichnis:'n',Gutachten:'n',Risse:'p',Riss:'m',Fotos:'p',Foto:'n',Klage:'f',Forderung:'f',Werklohnforderung:'f',Bekanntmachung:'f',Bewertung:'f',Präsentation:'f',Konzept:'n',Konzepte:'p',Zuschlagskriterien:'p',Eignungskriterien:'p',Vergabeunterlagen:'p',Vergabeakte:'f',Dokumentation:'f',Schwärzungen:'p',Rügefrist:'f',Rechtzeitigkeit:'f',Eigenerklärungen:'p',Eigenerklärung:'f',Unterschrift:'f',Wertungsmatrix:'f',Punktzahl:'f',Gewichtung:'f',Kriterien:'p',Kriterium:'n',Begründung:'f',Nachprüfungsantrag:'m',Beschwerde:'f',Vergleich:'m',Vorschlag:'m',Bauzeit:'f',Mehrkosten:'p',Kosten:'p',Schaden:'m',Betrag:'m',Summe:'f',Zinsen:'p',Werklohn:'m',Vortrag:'m',Beweisaufnahme:'f',Aussage:'f',Anlage:'f',Anlagen:'p',Markterkundung:'f',Kostenschätzung:'f',Losaufteilung:'f',Zuschlagsentscheidung:'f',Aufhebung:'f',Vergabeverfahren:'n',Zertifikat:'n',Zertifikate:'p',Bescheinigung:'f',Erklärungen:'p',Angaben:'p',Fristverlängerung:'f',Mitteilung:'f',Information:'f',Absage:'f',Bieterfrage:'f',Bieterfragen:'p',Bewertungsmatrix:'f',Teilnahmeantrag:'m',Nebenangebot:'n',Nachunternehmer:'m',Umsätze:'p',Umsatz:'m',Personal:'n',Ausschreibung:'f',Vorgabe:'f',Vorgaben:'p',Anforderung:'f',Anforderungen:'p',Mindestanforderungen:'p',Aufmaß:'n',Schlussrechnung:'f',Abschlagsrechnung:'f',Nachtrag:'m',Nachträge:'p',Bedenkenanzeige:'f',Behinderungsanzeige:'f',Mängelrüge:'f',Frist:'f',Kündigungserklärung:'f',Abmahnung:'f',Zeugnis:'n',Vergütung:'f'};
const ART={nom:{m:'der',f:'die',n:'das',p:'die'},acc:{m:'den',f:'die',n:'das',p:'die'},gen:{f:'der',p:'der'}};
const DETS=/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|keinen|keinem|keiner|keines|sein|seine|seinen|ihr|ihre|ihren|unser|unsere|dieser|diese|dieses|diesen|alle|beide|mehrere|einige|sämtliche|jede|jeder|jedes|welche)$/i;
const NOTNOUN=/^(schon|bereits|erst|nur|auch|nicht|wohl|eventuell|möglicherweise|jedenfalls|ggf\.?|gegebenenfalls|laut|nach|vor|bei|mit|per|am|im|in|an|auf|aus|für|von|vom|zum|zur|seit|bis|durch|ohne|wegen|trotz|zudem|außerdem|insoweit|daher|damit|dann|so|hier|dort|heute|gestern|damals|insgesamt|allerdings|jedoch|aber|und|oder|sowie|eher|ebenfalls|weiterhin|nein|ja|ok|okay|unklar)$/i;
const PRED=new RegExp('^('+['unstreitig','streitig','strittig','unbestritten','bestritten','verspätet','verfristet','rechtzeitig','fristgerecht','unvollständig','vollständig','ausreichend','unzureichend','zulässig','unzulässig','begründet','unbegründet','nachweisbar','belegbar','fehlerhaft','präkludiert','unklar','klar','offen','erforderlich','notwendig','zutreffend','unzutreffend','plausibel','unplausibel','nachvollziehbar','auskömmlich','unauskömmlich','sichtbar','erkennbar','erledigt','bekannt','unbekannt','falsch','richtig','korrekt','möglich','unmöglich','wirtschaftlich','unwirtschaftlich','angemessen','unangemessen','ungewöhnlich niedrig','zu niedrig','zu hoch','vergaberechtswidrig','rechtswidrig','rechtmäßig','wirksam','unwirksam','mangelhaft','mangelfrei','fällig','verjährt','gerechtfertigt','ungerechtfertigt','berechtigt','unberechtigt','geeignet','ungeeignet','ordnungsgemäß','vertretbar','unvertretbar','eindeutig','widersprüchlich','intransparent','transparent','dokumentiert','undokumentiert','gegeben','zuständig','unzuständig','vorhanden','erfüllt','unerfüllt','maßgeblich','unerheblich','erheblich','entscheidend','irrelevant','relevant','unstimmig','schlüssig','unschlüssig','substantiiert','unsubstantiiert','nötig','sinnvoll','denkbar','fraglich','zweifelhaft','problematisch','unproblematisch','zugegangen','ausgeschlossen'].join('|')+')$','i');
const PART=/^((ab|an|auf|aus|bei|ein|mit|nach|vor|zu|zurück|fest|dar|vorbei|weg|hin|her|nach|um|zusammen|weiter)?ge[a-zäöüß]{2,}(t|en)|(be|er|ver|ent|zer|über|unter|miss|hinter|ab|an|auf|aus|bei|ein|mit|nach|vor|zu)?[a-zäöüß]{2,}iert|(be|er|ver|ent|zer|über|unter|miss|hinter)[a-zäöüß]{2,}(t|en))$/;
const SEINP=/(gekommen|gegangen|getreten|gefallen|geblieben|gewesen|gewachsen|gelaufen|gefahren|geworden|geschehen|passiert|erschienen|entstanden|eingetreten|aufgetreten|eingegangen|ausgefallen|verstrichen|abgelaufen|zugegangen|angekommen|verstorben|gestiegen|gesunken|misslungen|gelungen|erfolgt|zurückgetreten|ausgeschieden|eingelangt|verblieben)$/;
const bare=w=>String(w||'').replace(/[,.;:!?]+$/,'');
const nounG=w=>NG[bare(w)];
/* Artikel ergänzen: am Satzanfang (auch nach „nur“) und zwischen zwei Sachbegriffen („Nachweis Referenzen“ → „Nachweis der Referenzen“) */
function artify(t,cas){t=t.slice();
  let i=0;if(t.length>1&&/^(nur|auch|lediglich|allein|insbesondere)$/i.test(t[0]))i=1;
  const g=nounG(t[i]);if(g&&/^[A-ZÄÖÜ]/.test(t[i])&&!(i>0&&DETS.test(t[i-1])))t.splice(i,0,ART[cas][g]);
  for(let j=1;j<t.length;j++){const a=nounG(t[j-1]),b=nounG(t[j]);if(a&&!/[,.;:]$/.test(t[j-1])&&b&&ART.gen[b]&&!DETS.test(t[j-1])){t.splice(j,0,ART.gen[b]);j++}}
  return t}
function isPlNP(np){const h=np.find(w=>/^[A-ZÄÖÜ]/.test(w)&&!DETS.test(w));const n=parseFloat((np[0]||'').replace(',','.'));
  if(n>1)return true;if(!h)return false;const g=nounG(h);if(g)return g==='p';return/[aeiou]s$/.test(bare(h))}
function npLen(t){let i=0;if(!t.length||NOTNOUN.test(bare(t[0])))return 0;
  if(DETS.test(t[0])||/^\d/.test(t[0]))i=1;
  while(i<t.length&&/^[a-zäöüß]/.test(t[i])&&!NOTNOUN.test(bare(t[i]))&&!PRED.test(bare(t[i]))&&i<4&&i>0)i++;
  if(!t[i]||!/^[A-ZÄÖÜ§]/.test(t[i])||/[,;:]$/.test(t[i-1]||''))return 0;i++;
  while(t[i]&&/^(Frau|Herr|Herrn|Dr\.)$/.test(t[i-1])&&/^[A-ZÄÖÜ]/.test(t[i]))i++;
  while(t[i]&&/^(der|des)$/.test(t[i])&&t[i+1]&&/^[A-ZÄÖÜ]/.test(t[i+1])){i+=2}
  return i}
function frag(cl){const t=words(cl);if(t.length<2)return null;
  const last=bare(t[t.length-1]),L=last.toLowerCase();
  if(PRED.test(bare(t[0]))&&t.length>1&&/^(nur|auch|lediglich|allein|insbesondere|der|die|das|[A-ZÄÖÜ])/.test(t[1])){const rest=artify(t.slice(1),'nom');return bare(t[0]).toLowerCase()+' '+(isPlNP(rest.filter(w=>!/^(nur|auch|lediglich|allein|insbesondere)$/i.test(w)))?'seien':'sei')+' '+rest.join(' ')}
  const two=t.length>2&&PRED.test(bare(t[t.length-2])+' '+L);
  const adj=/^[a-zäöüß]/.test(last),sfx=adj&&/(ig|lich|bar|sam|haft|isch|los|voll|reich|gemäß|mäßig|widrig|fähig|frei|wert|fest)$/.test(L)&&!/^(nicht|kaum|auch|noch|wohl)$/.test(L);
  const isP=(adj&&PRED.test(L))||two||sfx,isPart=!isP&&adj&&PART.test(L);
  if(!isP&&!isPart)return null;
  const body=artify(t.slice(0,two?-2:-1),'nom'),n=npLen(body);if(!n)return null;
  const np=body.slice(0,n),mid=body.slice(n),aux=isPlNP(np)?'seien':'sei',pred=two?bare(t[t.length-2])+' '+last:last;
  const w=isPart&&!SEINP.test(L)?['worden']:[];
  if(/^kein/i.test(np[0]))return['es',aux,...np,...mid,pred,...w].join(' ');
  if(!isPart&&mid.length&&mid.length<=4&&/^(mit|zu|zur|zum|über|für|gegen|von|vom)$/i.test(mid[0]))return[...np,...mid,aux,pred].join(' ');
  return[...np,aux,...mid,pred,...w].join(' ')}
/* Ganze Notiz in indirekte Rede: jede Teilaussage für sich; Fundstellen kommen in Klammern */
function smart(x,p){const parts=x.split(/,\s+/);const out=[];let conv=0;
  for(const cl of parts){
    if(/^(§|Art\.|Bl\.|Anl\.?|Anlage|vgl\.|S\.|Seite|Rn\.|ASt\s?\d|AG\s?\d|K\s?\d|B\s?\d)/.test(cl)&&out.length){out[out.length-1]+=` (${cl})`;continue}
    if(hasVerb(cl)){out.push(indirect(artify(words(cl),'nom').join(' '),p));continue}
    const f=frag(cl);if(f==null)return null;out.push(f);conv++}
  return conv||parts.length>1?out.join(', '):null}
const sideOf=(r,c)=>isW(r)?c.wir:partyOf[r]||(/^(KL|BK|BG)$/.test(r)?r:null);

function sentence(e,c,prev){
  const p=P(e.role,c),S=cap(p.nom),v=(a,b)=>p.pl?b:a;
  const raw=trimP(e.note||'');const x=trimP(expand(raw,c,e.role));
  switch(e.act){
    case'erkl':{const q=prev&&prev.act==='frage'&&prev.role!==e.role?P(prev.role,c):null;
      if(!x)return'';
      const yn=/^(nein|ja|jein)\b[,.!]?\s*/i.exec(x);
      if(q&&yn&&!/^jein/i.test(yn[1])){const rest=x.slice(yn[0].length).trim(),vb=/^n/i.test(yn[1])?v('verneint','verneinen'):v('bejaht','bejahen');
        const sm=rest&&(smart(rest,p)||(hasVerb(rest)?indirect(artify(words(rest),'nom').join(' '),p):null));
        return`Auf Frage ${q.gen} ${vb} ${p.nom} dies${rest?(sm?` und ${v('erklärt','erklären')}, ${sm}`:` und ${v('erklärt','erklären')}: ${cap(rest)}`):''}.`}
      const sm=smart(x,p),body=sm?', '+sm:hasVerb(x)?', '+indirect(artify(words(x),'nom').join(' '),p):': '+cap(x);
      let vb=v('erklärt','erklären');
      if(!q&&prev&&prev.kind==='say'&&['erkl','bestr','einr','woertl'].includes(prev.act)){if(prev.role===e.role)vb=v('ergänzt','ergänzen');else{const a=sideOf(prev.role,c),b=sideOf(e.role,c);if(a&&b&&a!==b)vb=v('erwidert','erwidern')}}
      return q?`Auf Frage ${q.gen} ${v('erklärt','erklären')} ${p.nom}${body}.`:`${S} ${vb}${body}.`}
    case'frage':return hasVerb(x)?`${S} ${v('fragt','fragen')}, ${WQ.test(x)?moveVerb(x):'ob '+moveVerb(x)}.`:`${S} ${v('fragt','fragen')}: ${cap(x)}?`;
    case'hinw':{if(/^auf\s/i.test(x))return`${S} weist ${x} hin.`;if(hasVerb(x)&&!/,/.test(x))return`${S} weist darauf hin, ${dassC(artify(words(x),'nom').join(' '))}.`;const sm=smart(x,p);return sm?`${S} weist darauf hin, ${sm}.`:hasVerb(x)?`${S} weist darauf hin, ${dassC(x)}.`:`${S} weist auf Folgendes hin: ${cap(x)}.`}
    case'rauff':{if(hasVerb(x)&&!/,/.test(x))return`${S} äußert die vorläufige Rechtsauffassung, ${dassC(artify(words(x),'nom').join(' '))}.`;const sm=smart(x,p);return sm?`${S} äußert die vorläufige Rechtsauffassung, ${sm}.`:hasVerb(x)?`${S} äußert die vorläufige Rechtsauffassung, ${dassC(x)}.`:`${S} äußert folgende vorläufige Rechtsauffassung: ${cap(x)}.`}
    case'antr':return /(\bzu\s+\w+en|\w+zu\w{2,}en)\b/.test(x)?`${S} ${v('beantragt','beantragen')}, ${x}.`:`${S} ${v('beantragt','beantragen')} ${x}.`;
    case'bestr':return hasVerb(x)?`${S} ${v('bestreitet','bestreiten')}, ${dassC(x)}.`:(/\b(nicht|kein\w*|nie)\b/i.test(x)?(smart(x,p)?`${S} ${v('bestreitet','bestreiten')} dies und ${v('trägt','tragen')} vor, ${smart(x,p)}.`:`${S} ${v('trägt','tragen')} bestreitend vor: ${cap(x)}.`):`${S} ${v('bestreitet','bestreiten')} ${artify(words(x),'acc').join(' ')}.`);
    case'einr':return hasVerb(x)?`${S} ${v('räumt','räumen')} ein, ${dassC(x)}.`:`${S} ${v('räumt','räumen')} ${artify(words(x),'acc').join(' ')} ein.`;
    case'unstr':return hasVerb(x)?`Unstreitig ist, ${dassC(x)}.`:`Unstreitig ist ${artify(words(x),'nom').join(' ')}.`;
    case'vgl':return`${S} ${v('unterbreitet','unterbreiten')} folgenden Vergleichsvorschlag: ${cap(x)}.`;
    case'zust':return`${S} ${v('stimmt','stimmen')} ${x||'dem Vorschlag'} zu.`;
    case'abl':return`${S} ${v('lehnt','lehnen')} ${x||'den Vorschlag'} ab.`;
    case'woertl':return`${S} ${v('erklärt','erklären')} wörtlich: „${raw.replace(/^["„]|["“]$/g,'')}“`;
    case'besch':return`Es ergeht folgender Beschluss: ${cap(x)}.`;
    case'notiz':return cap(expand((e.note||'').trim(),{...c,wir:''},'G'));
  }
  return x;
}

/* ---------- Ereignisse ---------- */
const zSel=c=>(c.zeugen||[]).map((z,i)=>['Z'+(i+1),z.name||('Zeuge '+(i+1))]);
const poss=p=>p.w?'ihren':'seinen';
const ex=(x,c)=>trimP(expand(x||'…',c,'G'));
const ZA=['zivil','arbeit'],VG=['vergabe'];
const EV={
  aufruf:{l:'Aufruf',f:[],s:(d,c,t)=>`Die Sache wird um ${t} Uhr aufgerufen.`},
  anw:{l:'Anwesenheit',f:[],s:(d,c)=>anwesend(c)},
  eroert:{l:'Erörterung',f:[],s:(d,c)=>isV(c)?'Die Sach- und Rechtslage wird mit den Beteiligten erörtert.':'Der Sach- und Streitstand wird mit den Erschienenen erörtert.'},
  guete:{l:'Güte erfolglos',m:ZA,f:[],s:()=>'Die Güteverhandlung bleibt erfolglos. Es wird unmittelbar in die streitige Verhandlung übergegangen.'},
  antr:{l:'Anträge',m:ZA,f:[['ss','Schriftsatz Klägerseite vom','date'],['bl','Bl. d. A.','text'],['bk','Beklagtenseite beantragt','text','die Klage abzuweisen']],s:(d,c)=>`${cap(P('KV',c).nom)} stellt den Antrag aus dem Schriftsatz vom ${dfmt(d.ss)}${d.bl?` (Bl. ${d.bl} d. A.)`:''}. ${cap(P('BV',c).nom)} beantragt, ${trimP(d.bk||'die Klage abzuweisen')}.`},
  antrV:{l:'Anträge',m:VG,f:[['ss','Nachprüfungsantrag vom','date'],['bl','Bl. d. A.','text'],['ag','Antragsgegnerseite beantragt','text','den Nachprüfungsantrag zurückzuweisen'],['bgl','Beigeladene','opt','an',[['an','schließt sich dem Antrag an'],['kein','stellt keinen Antrag'],['weg','nicht beteiligt / nicht vertreten']]],['hinz','Hinzuziehung Bevollmächtigter beantragt','opt','ja',[['ja','ja'],['nein','nein']]]],
    s:(d,c)=>{const bg=cap(P('BGV',c).nom);return`${cap(P('KV',c).nom)} stellt die Anträge aus dem Nachprüfungsantrag vom ${dfmt(d.ss)}${d.bl?` (Bl. ${d.bl} d. A.)`:''}${d.hinz==='ja'?' und beantragt zudem, die Hinzuziehung eines Verfahrensbevollmächtigten für notwendig zu erklären':''}. ${cap(P('BV',c).nom)} beantragt, ${trimP(d.ag||'den Nachprüfungsantrag zurückzuweisen')}.${d.bgl==='an'?` ${bg} schließt sich dem Antrag ${P('BK',c).gen} an.`:d.bgl==='kein'?` ${bg} stellt keinen eigenen Antrag.`:''}`}},
  akte:{l:'Akteneinsicht',m:VG,f:[['wer','Wem','party'],['umf','Worin (leer = die Vergabeakte)','text']],s:(d,c)=>`${cap(P(d.wer||'KL',c).dat)} wird Akteneinsicht in ${d.umf?ex(d.umf,c):'die Vergabeakte'} gewährt, soweit keine Betriebs- oder Geschäftsgeheimnisse entgegenstehen (§ 165 GWB).`},
  anhoer:{l:'Anhörung § 141',m:ZA,f:[['wer','Wer','party']],s:(d,c)=>`${cap(P(d.wer||'KL',c).nom)} wird persönlich angehört (§ 141 ZPO).`},
  belehr:{l:'Zeuge belehrt',f:[['z','Zeuge','zsel'],['pers','Angaben zur Person (optional)','text']],s:(d,c)=>{const p=P(d.z||'Z1',c);return`${cap(p.nom)} wird zur Wahrheit ermahnt und über die Möglichkeit der Beeidigung sowie die Strafbarkeit einer falschen Aussage belehrt.${d.pers?` Zur Person: ${trimP(d.pers)}.`:''}`}},
  entl:{l:'Zeuge entlassen',f:[['z','Zeuge','zsel']],s:(d,c)=>`${cap(P(d.z||'Z1',c).nom)} bleibt unvereidigt und wird im allseitigen Einverständnis entlassen.`},
  bb:{l:'Beweisbeschluss',m:ZA,f:[['wer','Behauptung von','party'],['thema','Beweisthema','text'],['mittel','Beweismittel','text','Einholung eines Sachverständigengutachtens']],s:(d,c)=>`Es ergeht folgender Beweisbeschluss: Es soll Beweis erhoben werden über die Behauptung ${P(d.wer||'KL',c).gen}, ${ex(d.thema,c)}, durch ${ex(d.mittel,c)}.`},
  vgl:{l:'Vergleich',m:ZA,f:[['txt','Vergleichstext (Stichpunkte)','area'],['wid','Widerruf bis (leer = ohne)','date']],s:(d,c)=>`Die Parteien schließen folgenden Vergleich: ${cap(trimP(expand(d.txt||'…',c,'P')))}. Der Vergleich wurde laut diktiert, vorgelesen und genehmigt.${d.wid?` Beiden Parteien bleibt vorbehalten, den Vergleich durch schriftliche Anzeige gegenüber dem Gericht bis zum ${dfmt(d.wid)} zu widerrufen.`:''}`},
  keine:{l:'Keine Einigung',m:ZA,f:[],s:()=>`Eine gütliche Einigung kommt nicht zustande.`},
  vu:{l:'Säumnis / VU',m:ZA,f:[['wer','Säumig','party']],s:(d,c)=>{const w=d.wer==='KL'?'KL':'BK';return`Für ${P(w,c).acc} erscheint trotz ordnungsgemäßer Ladung niemand. ${cap(P(w==='KL'?'BV':'KV',c).nom)} beantragt den Erlass eines Versäumnisurteils.`}},
  rueckn:{l:'Klagerücknahme',m:ZA,f:[['umf','Umfang (leer = vollständig)','text']],s:(d,c)=>`${cap(P('KV',c).nom)} nimmt die Klage${d.umf?' '+trimP(d.umf):''} zurück.`},
  anerk:{l:'Anerkenntnis',m:ZA,f:[['umf','Umfang (leer = vollständig)','text']],s:(d,c)=>`${cap(P('BV',c).nom)} erkennt den Klageanspruch${d.umf?' '+trimP(d.umf):''} an.`},
  erled:{l:'Erledigung',m:ZA,f:[],s:()=>'Die Parteien erklären den Rechtsstreit übereinstimmend in der Hauptsache für erledigt und stellen wechselseitige Kostenanträge.'},
  sw:{l:'Streitwert',m:ZA,f:[['betrag','Betrag in EUR','text'],['art','Festsetzung','opt','vorl',[['vorl','vorläufig'],['end','endgültig']]]],s:d=>`Der Streitwert wird ${d.art==='end'?'':'vorläufig '}auf ${d.betrag||'…'} EUR festgesetzt.`},
  erledV:{l:'Erledigung § 168 II',m:VG,f:[],s:(d,c)=>{const k=P('KL',c);return`${cap(P('KV',c).nom)} erklärt den Nachprüfungsantrag für erledigt und beantragt festzustellen, dass ${k.nom} in ${poss(k)} Rechten verletzt ist (§ 168 Abs. 2 Satz 2 GWB).`}},
  ruecknV:{l:'Rücknahme NPA',m:VG,f:[],s:(d,c)=>`${cap(P('KV',c).nom)} nimmt den Nachprüfungsantrag zurück.`},
  nachl:{l:'Schriftsatzfrist',f:[['wer','Wem','party'],['thema','Wozu (z. B. dem Ergebnis der Beweisaufnahme)','text'],['bis','Bis','date']],s:(d,c)=>isV(c)?`${cap(P(d.wer||'KL',c).dat)} wird Gelegenheit gegeben, ${d.thema?zuT(ex(d.thema,c)):''}bis zum ${dfmt(d.bis)} schriftsätzlich Stellung zu nehmen.`:`${cap(P(d.wer||'BK',c).dat)} wird nachgelassen, ${d.thema?zuT(ex(d.thema,c)):''}bis zum ${dfmt(d.bis)} Stellung zu nehmen (§ 283 ZPO).`},
  fristv:{l:'Entscheidungsfrist verlängert',m:VG,f:[['bis','Bis','date']],s:(d,c)=>`${cap(P('G',c).nom)} verlängert die Entscheidungsfrist bis zum ${dfmt(d.bis)} (§ 167 Abs. 1 Satz 2 GWB).`},
  entsch:{l:'Entscheidung angekündigt',m:VG,f:[['bis','Voraussichtlich bis (optional)','date']],s:(d,c)=>`${cap(P('G',c).nom)} erklärt, die Entscheidung der Vergabekammer ergehe schriftlich und werde den Beteiligten zugestellt${d.bis?`; sie sei bis zum ${dfmt(d.bis)} zu erwarten`:''}.`},
  verk:{l:'Verkündungstermin',m:ZA,f:[['dat','Datum','date'],['uhr','Uhrzeit','time'],['saal','Saal','text']],s:(d,c)=>`Termin zur Verkündung einer Entscheidung wird bestimmt auf den ${dfmt(d.dat)}${d.uhr?`, ${d.uhr} Uhr`:''}${d.saal?`, Saal ${d.saal}`:''}.`},
  unterbr:{l:'Unterbrechung',f:[],s:(d,c,t)=>`Die Sitzung wird um ${t} Uhr unterbrochen.`},
  forts:{l:'Fortsetzung',f:[],s:(d,c,t)=>`Die Sitzung wird um ${t} Uhr fortgesetzt.`},
  ende:{l:'Sitzungsende',f:[],s:(d,c,t)=>`Die Sitzung wird um ${t} Uhr geschlossen.`}
};
const EVG={aufruf:'ablauf',anw:'ablauf',eroert:'ablauf',unterbr:'ablauf',forts:'ablauf',ende:'ablauf',antr:'antrag',antrV:'antrag',akte:'antrag',rueckn:'antrag',anerk:'antrag',erled:'antrag',erledV:'antrag',ruecknV:'antrag',anhoer:'beweis',belehr:'beweis',entl:'beweis',bb:'beweis',guete:'ergebnis',vgl:'ergebnis',keine:'ergebnis',vu:'ergebnis',sw:'ergebnis',nachl:'ergebnis',fristv:'ergebnis',entsch:'ergebnis',verk:'ergebnis'};
const EV_GROUPS=[['ablauf','Ablauf'],['antrag','Anträge & Erklärungen'],['beweis','Beweis & Anhörung'],['ergebnis','Ergebnis, Fristen & Termine']];
const evFor=c=>Object.entries(EV).filter(([k,e])=>!e.m||e.m.includes(c.gebiet||'zivil'));
const partyRoles=c=>isV(c)?['KL','BK','BG','P']:['KL','BK','P'];
function anwesend(c){
  const V=isV(c),a=[],nm={KL:c.kvName,BK:c.bvName,BG:c.bgvName},ps={KL:c.klPers,BK:c.bkDa,BG:c.bgDa},on=teamOn(c),pl={};
  if(c.wir&&on.length){const ns=on.map(k=>tName(teamOf('W:'+k)));nm[c.wir]=ns.length>1?ns.slice(0,-1).join(', ')+' und '+ns[ns.length-1]:ns[0];pl[c.wir]=ns.length>1}
  for(const r of V?['KL','BK','BG']:['KL','BK']){const p=P(r,c);
    if(r==='BG'&&!c.bgName&&!nm.BG)continue;
    if(nm[r])a.push(`Für ${p.acc} ${pl[r]?'erscheinen':'erscheint'} ${nm[r]}.`);
    if(!V&&r==='KL'&&c.klDa)a.push(`${cap(p.nom)} ist persönlich anwesend.`);
    if(!V&&r==='BK'&&c.bkDaP)a.push(`${cap(p.nom)} ist persönlich anwesend.`);
    if(ps[r])a.push(`Für ${p.acc} ist ${ps[r]} anwesend.`);
  }
  return a.join(' ')||'Anwesend: [?] – Namen unter „Vorbereiten“ ergänzen, dann wird der Satz automatisch vollständig.';
}

const typTitle=c=>({guete:'Güteverhandlung',haupt:'Haupttermin',kammer:'Kammertermin',beweis:'Beweisaufnahme',vgl:'Vergleichsverhandlung',muendl:'Mündliche Verhandlung',olg:'Mündliche Verhandlung vor dem Vergabesenat',sonst:'Sitzung'})[c.typ]||'Sitzung';
function pseudoMap(c){
  const V=isV(c),m=[],sur=[];
  const add=(v,ph,person)=>{if(!v||v.trim().length<3)return;v=v.trim();m.push([v,ph]);
    if(person){const w=v.replace(/\b(Dr\.|Prof\.|Rechtsanwalt|Rechtsanwältin|RA|RAin|die|der|den|Frau|Herr|Herrn|von|vom|Geschäftsführer|Geschäftsführerin|Personalleiter|Personalleiterin)\b/g,' ').replace(/\(.*?\)/g,' ').trim().split(/\s+/).filter(x=>/^[A-ZÄÖÜ][a-zäöüß-]{3,}$/.test(x));w.forEach(x=>{if(x!==v)sur.push([x,ph])})}};
  const firm=v=>/\b(GmbH|AG|KG|UG|SE|e\.V\.|Stadt|Landkreis|Gemeinde|Land|Bund|Freistaat|mbH|Co\.)\b/.test(v||'');
  add(c.klName,V?'[ANTRAGSTELLERIN]':'[KLÄGER]',!firm(c.klName));add(c.bkName,V?'[ANTRAGSGEGNERIN]':'[BEKLAGTE]',!firm(c.bkName));
  add(c.bgName,'[BEIGELADENE]',!firm(c.bgName));add(c.gegenstand,'[AUFTRAG]');
  add(c.kvName,V?'[VERTRETUNG ASt]':'[KLÄGERVERTRETUNG]',true);add(c.bvName,V?'[VERTRETUNG AG]':'[BEKLAGTENVERTRETUNG]',true);add(c.bgvName,'[VERTRETUNG BGl]',true);
  add(c.klPers,'[PERSON KLÄGERSEITE]',true);add(c.bkDa,'[PERSON GEGENSEITE]',true);add(c.bgDa,'[PERSON BGl]',true);add(c.az,'[AZ]');add(c.besetzung,'[BESETZUNG]');
  (c.zeugen||[]).forEach((z,i)=>add(z.name,`[ZEUGE ${i+1}]`,true));
  TEAM.forEach(t=>{add(tName(t),`[KANZLEI ${t.k}]`,true);if((t.n||'').length>=3)add(t.n,`[KANZLEI ${t.k}]`,true)});add(c.svName,'[SACHVERSTÄNDIGE/R]',true);
  return[...m,...sur].sort((a,b)=>b[0].length-a[0].length);
}
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function applyMap(t,map){for(const [v,ph] of map)t=t.replace(new RegExp(reEsc(v),'g'),ph);return t}

/* Text eines Eintrags (eigener Wortlaut hat Vorrang) */
const prevSay=(c,i)=>c.entries.slice(0,i).reverse().find(x=>x.kind==='say'&&x.act!=='notiz');
function textOf(e,c,i){
  if(e.edited&&e.text)return e.text;
  if(e.kind==='ev')return EV[e.ev]?EV[e.ev].s(e.d||{},c,e.t):'';
  return sentence(e,c,prevSay(c,i==null?c.entries.indexOf(e):i));
}
const isAnswer=(e,c,i)=>{if(e.kind!=='say'||e.act!=='erkl')return false;const p=prevSay(c,i);return!!(p&&p.act==='frage'&&p.role!==e.role)};

/* Parteibezeichnung im Rubrum: – Kläger – / – Beklagter – / – Beigeladene – */
function rubrum(r,c){const p=P(r,c);return cap(p.w?p.bn:({BK:'Beklagter',BG:'Beigeladener'}[r]&&!isV(c)||r==='BG'?({BK:'Beklagter',BG:'Beigeladener'}[r]||p.bn):p.bn))}

/* „zu Beweisaufnahme“ → „zum Ergebnis der Beweisaufnahme“ bzw. „zum Thema …“ */
function zuT(t){t=t.trim();if(/^(zu|zum|zur)\s/i.test(t))return t+' ';if(/^(dem|der|den|einem|einer|seinem|ihrem|dessen|deren|diesem|dieser)\s/i.test(t))return 'zu '+t+' ';if(/^beweisaufnahme$/i.test(t))return 'zum Ergebnis der Beweisaufnahme ';if(/^(schriftsatz|hinweis)/i.test(t))return 'zum '+t+' ';return `zum Thema „${t}“ `}
