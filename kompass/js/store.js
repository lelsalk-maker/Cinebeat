// Speicher: IndexedDB (ein Datensatz), dauerhaft angefragt. Backups optional mit Passwort (AES-256-GCM).
import { emptyState } from './engine.js';

const DB = 'kompass', OS = 'kv', KEY = 'state';
let dbp = null;

function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(OS);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

async function idb(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction(OS, mode);
    const req = fn(tx.objectStore(OS));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}

export async function load() {
  let s = null;
  try { s = await idb('readonly', st => st.get(KEY)); } catch (e) { console.warn('IDB', e); }
  if (!s) {
    try { const ls = localStorage.getItem('kompass-state'); if (ls) s = JSON.parse(ls); } catch {}
  }
  return migrate(s || emptyState());
}

export function migrate(s) {
  const base = emptyState();
  const out = { ...base, ...s };
  out.settings = { ...base.settings, ...(s.settings || {}) };
  for (const k of ['incomes', 'fixed', 'blocks', 'goals', 'tx']) if (!Array.isArray(out[k])) out[k] = [];
  if (!out.dismissed || typeof out.dismissed !== 'object') out.dismissed = {};
  return out;
}

let timer = null, pending = null;
export function save(s, now = false) {
  pending = s;
  clearTimeout(timer);
  const run = async () => {
    const data = JSON.parse(JSON.stringify(pending));
    try { await idb('readwrite', st => st.put(data, KEY)); }
    catch (e) { try { localStorage.setItem('kompass-state', JSON.stringify(data)); } catch {} }
  };
  if (now) return run();
  timer = setTimeout(run, 150);
}
export function flush() { if (pending) { clearTimeout(timer); return save(pending, true); } }

export async function wipe() {
  try { await idb('readwrite', st => st.clear()); } catch {}
  try { localStorage.removeItem('kompass-state'); } catch {}
}

export async function persist() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch {}
}

// ---------- Backup ----------
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function keyFrom(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function exportBackup(s, password) {
  const data = { ...s, lock: null }; // PIN/Face-ID gehören zum Gerät
  const plain = JSON.stringify({ app: 'kompass', v: 1, at: new Date().toISOString(), data });
  if (!password) return plain;
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 310000;
  const key = await keyFrom(password, salt, iter);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain));
  return JSON.stringify({ app: 'kompass', enc: 'AES-GCM', kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}

export function backupNeedsPassword(text) {
  try { return JSON.parse(text).enc === 'AES-GCM'; } catch { return false; }
}

export async function importBackup(text, password) {
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('Das ist keine Kompass-Sicherung.'); }
  if (obj.enc === 'AES-GCM') {
    if (!password) throw new Error('Diese Sicherung ist mit einem Passwort geschützt.');
    try {
      const key = await keyFrom(password, unb64(obj.salt), obj.iter || 310000);
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, key, unb64(obj.ct));
      obj = JSON.parse(dec.decode(pt));
    } catch { throw new Error('Passwort falsch oder Datei beschädigt.'); }
  }
  if (obj.app !== 'kompass' || !obj.data) throw new Error('Das ist keine Kompass-Sicherung.');
  return migrate(obj.data);
}
