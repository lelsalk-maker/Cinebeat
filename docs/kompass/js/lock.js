// Sperre: 6-stelliger Code (PBKDF2-Hash, nie im Klartext) + Face ID über einen lokalen Passkey (WebAuthn).
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function hashPin(pin, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, 256);
  return b64(bits);
}

export async function makeLock(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iter = 150000;
  return { hash: await hashPin(pin, salt, iter), salt: b64(salt), iter, cred: null, fails: 0, until: 0 };
}

export async function checkPin(lock, pin) {
  const h = await hashPin(pin, unb64(lock.salt), lock.iter);
  // konstante Laufzeit beim Vergleich
  let d = h.length ^ lock.hash.length;
  for (let i = 0; i < Math.min(h.length, lock.hash.length); i++) d |= h.charCodeAt(i) ^ lock.hash.charCodeAt(i);
  return d === 0;
}

// Wartezeit nach Fehlversuchen: ab 5 Fehlern 30 s, dann verdoppelt (max. 15 min)
export function penalty(fails) {
  if (fails < 5) return 0;
  return Math.min(900, 30 * 2 ** (fails - 5)) * 1000;
}

export async function bioAvailable() {
  try {
    return !!(window.PublicKeyCredential && window.isSecureContext &&
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch { return false; }
}

export async function bioRegister(name = 'Kompass') {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Kompass', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: name || 'kompass', displayName: name || 'Kompass' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000,
      attestation: 'none',
    },
  });
  return b64(cred.rawId);
}

export async function bioUnlock(credId) {
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: unb64(credId), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60000,
    },
  });
  // Nur das Gerät selbst kann mit Face ID/Touch ID eine Antwort für diesen Schlüssel erzeugen.
  return !!res && b64(res.rawId) === credId && !!(new Uint8Array(res.response.authenticatorData)[32] & 0x04);
}
