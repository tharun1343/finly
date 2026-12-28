import { $, ICON } from './util.js';

/* Pull down from the top of any page, or tap the sync button: Finly's own loader.
   Four steps rise as you pull, walk while the data comes in, then a tick says it is updated. */
const NEED = 56, REST = 64;   // how far the page has to come down before letting go refreshes, and where it waits meanwhile
const SAY = { pull:'Pull to refresh', ready:'Let go to refresh', busy:'Updating…', done:'Updated just now',
  offline:'You\'re offline. Showing your saved data', slow:'Still updating. It will finish by itself', error:'Couldn\'t update. Please try again' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let root, refresh, offline, blocked, busy = false;

function state(s){
  const el = $('#ptr'); if(el.dataset.s === s) return; el.dataset.s = s;
  $('#ptrText').textContent = SAY[s] || '';
  $('#ptrIc').innerHTML = s === 'done' ? ICON.check : s === 'offline' || s === 'error' ? ICON.warn : '';
}
/** Moves the page down by `px`; the loader comes with it. */
function move(px, smooth){
  root.classList.toggle('ptr-smooth', !!smooth); $('#ptr').classList.toggle('ptr-smooth', !!smooth);
  for(const el of [root, $('#ptr')]){ el.style.setProperty('--pull', px + 'px'); el.style.setProperty('--near', Math.min(1, px / NEED).toFixed(3)); }
  root.classList.toggle('pulled', px > 0); $('#ptr').classList.toggle('show', px > 0);
}
export async function showRefresh(){
  if(busy || blocked()) return;
  busy = true; let r = 'offline';
  if(offline()){ state(r); move(REST, true); }
  else { state('busy'); move(REST, true); [r] = await Promise.all([refresh().catch(e => { console.warn('Refresh failed', e); return 'error'; }), wait(750)]); }   // long enough to be seen
  if(r !== 'gone'){ state(r); await wait(r === 'done' ? 1000 : 2200); }
  move(0, true); await wait(320); busy = false;
}
export function initRefresh(o){
  ({ root, refresh, offline, blocked } = o);
  let y0 = 0, x0 = 0, mode = '';   // '' = not ours, 'maybe' = finger down at the top, 'pull' = pulling
  let px = 0;
  const top = () => (document.scrollingElement || document.documentElement).scrollTop <= 0;
  root.addEventListener('touchstart', e => { mode = !busy && e.touches.length === 1 && top() && !blocked() ? 'maybe' : ''; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; px = 0; }, { passive:true });
  root.addEventListener('touchmove', e => {
    if(!mode) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if(mode === 'maybe'){
      if(Math.hypot(dx, dy) < 8) return;
      if(dy <= Math.abs(dx) * 1.3 || !top()){ mode = ''; return; }   // sideways (day strip, filters) or scrolling up the page
      mode = 'pull'; y0 = e.touches[0].clientY;
    }
    if(e.cancelable) e.preventDefault();
    px = Math.max(0, 118 * (1 - Math.exp(-(e.touches[0].clientY - y0) / 170)));   // gets heavier the further it goes
    state(px >= NEED ? 'ready' : 'pull'); move(px, false);
  }, { passive:false });
  const end = e => { if(mode === 'pull'){ mode = ''; if(px >= NEED && e.type === 'touchend') showRefresh(); else move(0, true); } mode = ''; };
  root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
}
