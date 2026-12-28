import { $ } from './util.js';
import { isNative, lockReady, nativeUnlock } from './native.js';

/* App lock: Finly opens only after the phone recognises you. The phone does the checking (fingerprint, face, or its own
   PIN as the fallback); Finly only hears yes or no. In the Android app that is Android's own prompt; in the browser or
   home-screen app it is a passkey kept on this device. The choice belongs to this device and account and is not synced. */
const KEY = 'finly-lock', AWAY = 60e3;   // back within a minute (sharing, picking a photo): no need to unlock again
const read = () => { try{ return JSON.parse(localStorage.getItem(KEY) || 'null'); }catch{ return null; } };
export const lockOn = uid => !!uid && read()?.uid === uid;
export const forgetLock = () => localStorage.removeItem(KEY);

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const random = n => crypto.getRandomValues(new Uint8Array(n));

/** 'ready', 'unset' (no fingerprint, face or screen lock on this device yet) or 'no' (this browser can't). */
export async function lockSupport(){
  if(isNative) return await lockReady() ? 'ready' : 'unset';
  if(!window.PublicKeyCredential || !navigator.credentials) return 'no';
  try{ return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable() ? 'ready' : 'unset'; }catch{ return 'no'; }
}
/** Asks the phone who is holding it. True only when it says yes. */
async function verify(signal){
  if(isNative) return nativeUnlock();
  const id = read()?.id; if(!id) return false;
  const challenge = random(32);
  const c = await navigator.credentials.get({ signal, publicKey:{ challenge, timeout:60000, userVerification:'required', allowCredentials:[{ type:'public-key', id:unb64(id), transports:['internal'] }] } });
  const said = JSON.parse(new TextDecoder().decode(c.response.clientDataJSON)).challenge.replace(/-/g, '+').replace(/_/g, '/');
  return said === b64(challenge).replace(/=+$/, '') && !!(new Uint8Array(c.response.authenticatorData)[32] & 4);   // our question, and the person was checked
}
export async function turnOnLock(uid){
  let id = null;
  if(isNative){ if(!await nativeUnlock()) return false; }
  else {
    const c = await navigator.credentials.create({ publicKey:{ challenge:random(32), rp:{ name:'Finly' }, user:{ id:random(16), name:'Finly app lock', displayName:'Finly app lock' }, timeout:60000,
      pubKeyCredParams:[{ type:'public-key', alg:-7 }, { type:'public-key', alg:-257 }], attestation:'none',
      authenticatorSelection:{ authenticatorAttachment:'platform', userVerification:'required', residentKey:'discouraged' } } });
    if(!c) return false; id = b64(c.rawId);
  }
  localStorage.setItem(KEY, JSON.stringify({ uid, id })); return true;
}
export async function turnOffLock(){ if(!await verify()) return false; forgetLock(); return true; }

/* ---------- the lock screen ---------- */
let locked = false, asking = null, done = null, hiddenAt = 0;
export const isLocked = () => locked;
function show(on, cover){
  const el = $('#lockScreen'); el.classList.toggle('hidden', !on); el.classList.toggle('cover', !!cover);
  for(const c of document.body.children) if(c !== el && c.id !== 'forceUpdate') c.inert = on;   // nothing behind it can be reached
}
function side(out){ $('#lkMain').classList.toggle('hidden', out); $('#lkOut').classList.toggle('hidden', !out); }
const say = t => { $('#lkText').textContent = t || 'Use your fingerprint, face or screen lock to open it.'; };
function finish(how){ locked = false; show(false); const d = done; done = null; d?.(how); }
async function ask(byTap){
  if(!locked || (asking && !byTap)) return;
  asking?.abort(); const me = asking = new AbortController();   // a tap means no prompt is up any more: start afresh
  let ok = false; try{ ok = await verify(me.signal); }catch(e){ if(me === asking) console.warn('Unlock:', e?.name || e); }
  if(me !== asking) return; asking = null;
  if(ok && locked) finish('open'); else if(locked && byTap) say('That didn\'t work. Tap Unlock to try again.');
}
/** Shows the lock and waits: 'open' once unlocked, 'out' if they chose to log out and sign in again. */
export function lockNow(){
  if(locked) return Promise.resolve('locked');
  locked = true; say(); side(false); show(true); $('#lockScreen').focus({ preventScroll:true });
  setTimeout(() => ask(false), 250);   // most phones let the prompt come up by itself; if not, the button is there
  return new Promise(r => { done = r; });
}
export function initLock({ uid, warn, out }){
  $('#lkGo').addEventListener('click', () => ask(true));
  $('#lkHelp').addEventListener('click', async () => { side(true); $('#lkOutText').textContent = 'You will get a code by email. Your data stays safe in your account.'; const w = await warn(); if(w) $('#lkOutText').textContent = w; });
  $('#lkBack').addEventListener('click', () => side(false));
  $('#lkOutGo').addEventListener('click', () => { finish('out'); });
  document.addEventListener('visibilitychange', () => {
    if(locked || !lockOn(uid())) return;
    if(document.hidden){ hiddenAt = Date.now(); show(true, true); }   // covered while away, so your figures don't flash up on the way back
    else if(Date.now() - hiddenAt < AWAY) show(false);
    else lockNow().then(how => { if(how === 'out') out(); });
  });
}
