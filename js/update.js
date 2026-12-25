// Tells players when a newer version is online. tools/release.mjs writes the same number to js/version.js and version.json.
import { VERSION } from './version.js';
const newest = async () => { try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? String((await r.json()).version) : null; } catch { return null; } };
// The browser may keep old files for 10 minutes, so fetch every game file fresh before reloading.
async function freshen() {
  const own = performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => u.startsWith(new URL('.', location.href).href) && !/version\.json|\/vendor\/|\/fonts\/|\/icons\//.test(u));
  const all = Promise.allSettled([location.href.split('#')[0], ...new Set(own)].map(u => fetch(u, { cache: 'reload' })));
  await Promise.race([all, new Promise(r => setTimeout(r, 15000))]);
}
// onReady(update): called once when a newer version is out. isIdle(): true while it is safe to update without asking.
export function watchUpdates({ onReady, isIdle, beforeReload }) {
  let busy = false, told = false, last = 0;
  const update = async () => { if (busy) return; busy = true; await freshen(); beforeReload(); location.reload(); };
  const check = async () => {
    if (busy || document.visibilityState !== 'visible' || Date.now() - last < 5000) return; last = Date.now();
    const v = await newest(); if (!v || v === VERSION) return;
    let tried = null; try { tried = sessionStorage.getItem('egg-updated-to'); } catch {}
    // On the title screen just take it, once per version, so a slow server can never cause a reload loop.
    if (isIdle() && tried !== v) { try { sessionStorage.setItem('egg-updated-to', v); if (sessionStorage.getItem('egg-updated-to') === v) return update(); } catch {} }
    if (!told) { told = true; onReady(update); }
  };
  check(); setInterval(check, 60000); document.addEventListener('visibilitychange', check);
}
