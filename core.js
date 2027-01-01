// State and navigation.
import { $, $$, me, phone, anim, rect, fly, face, ic, calm, buzz, hush } from './ui.js';
import { PEOPLE, TRIPS } from './data.js';
export const S = { first: '', last: '', birth: '', gender: '', city: '', budget: '', pace: '', stay: '', picks: new Set(), age: [20, 32], size: [4, 7], who: '', langs: [], rules: new Set(), sample: false, verified: false, saved: new Set(['goa']), sent: [], met: new Set(['ishaan', 'mia', 'jiya', 'zoya', 'rohan']), active: ['jaipur', 'g7'], mine: null, inbox: [], unread: 2, chats: { g7: [['mia', 'I know a beach shack with the best prawns'], ['you', 'Sold. Booking my flight tonight'], ['vikram', 'Landing at 11, who wants to share a cab?']] }, votes: null, filter: null, hideVerify: false, hidePhoto: false, askedPhoto: false, about: '' };
export const you = () => ({ ...PEOPLE.you, name: S.first || PEOPLE.you.name, last: S.first ? S.last : PEOPLE.you.last, city: S.city || PEOPLE.you.city, picks: S.picks.size ? [...S.picks] : PEOPLE.you.picks });
// Start sign-up from a blank page.
export function fresh() { Object.assign(S, { first: '', last: '', birth: '', gender: '', city: '', budget: '', pace: '', stay: '', picks: new Set(), age: [20, 32], size: [4, 7], who: '', langs: [], rules: new Set(), about: '', verified: false, filter: null, sample: false, hidePhoto: false, hideVerify: false, askedPhoto: false }); me.up = null; }
me.who = () => `${S.first} ${S.last}`.trim() || 'Dev Singhal';
export const person = id => id === 'you' ? you() : PEOPLE[id];
// Why a trip suits you, counted from real overlaps rather than a bare percentage.
export function why(t) { const mine = you().picks, crew = t.crew.filter(i => i !== 'you'); return mine.map(k => ({ k, n: crew.filter(i => PEOPLE[i].picks.includes(k)).length })).filter(q => q.n).sort((a, b) => b.n - a.n)[0]; }
export const screens = {}; export const stack = []; let busy = false;
const TABS = [['explore', 'Explore', 'search'], ['messages', 'Messages', 'chat'], ['profile', 'Profile', 'user']];
export function drawTabs() {
  const c = stack.at(-1)?.name, bar = $('#tabs'); if (!bar.firstChild) { bar.innerHTML = TABS.map(([n, l, i]) => `<button type="button" data-t="${n}" aria-label="${l}">${n === 'profile' ? face('you', 26) : ic(i)}<span>${l}</span></button>`).join(''); $$('button', bar).forEach(b => { b.onclick = () => { if (b.dataset.t !== stack.at(-1)?.name) go(b.dataset.t, null, { how: 'root' }); else $('.body', stack.at(-1).el)?.scrollTo({ top: 0, behavior: 'smooth' }); }; }); }
  $$('button', bar).forEach(b => { const n = b.dataset.t, d = (n === 'messages' && S.unread && c !== n) || (n === 'profile' && !me.has && c !== n); b.setAttribute('aria-current', n === c); const had = $('.dot', b); if (d && !had) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>'); else if (!d) had?.remove(); if (n === 'profile') { const im = $('img', b); if (im.getAttribute('src') !== me.face) im.src = me.face; } });
}
function settle() { const c = stack.at(-1); phone.classList.toggle('lite', !!c.def.lite); $('#tabs').classList.toggle('off', !c.def.tab); drawTabs(); stack.forEach((q, i) => { q.el.inert = i !== stack.length - 1; q.el.style.visibility = i >= stack.length - 1 ? '' : 'hidden'; }); marks.forEach(f => f(c)); }
export const marks = [];
function make(name, arg) { const def = screens[name](arg ?? undefined), el = document.createElement('div'); el.className = 'scr ' + (def.tab ? 'tabbed ' : '') + 's-' + name; el.innerHTML = def.html; $('#stack').append(el); const q = { name, arg, def, el }; el.addEventListener('scroll', e => { if (e.target.classList.contains('body')) el.classList.toggle('down', e.target.scrollTop > 4); }, true); def.on?.(el, q); return q; }
export async function go(name, arg, { how = 'push', from } = {}) {
  if (busy) return; busy = true; hush(); const old = stack.at(-1); document.activeElement?.blur?.(); const im = from && $('img', from) || from, r0 = im && rect(im), q = make(name, arg); stack.push(q); q.el.inert = false; if (q.def.tab) drawTabs(); $('#tabs').classList.toggle('off', !q.def.tab); phone.classList.toggle('lite', !!q.def.lite);
  const hero = how === 'morph' && $('[data-hero]', q.el);
  if (hero && r0) { const r1 = rect(hero), body = $$('[data-rise]', q.el); hero.style.opacity = 0; q.el.style.background = 'transparent'; const gone = anim(old.el, [{ opacity: 1 }, { opacity: 0 }], { duration: 240 }); body.forEach((b, i) => anim(b, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: calm.matches ? 0 : 90 + i * 45 })); im.style.visibility = 'hidden'; const g = await fly(im.currentSrc || im.src, r0, r1, { r0: getComputedStyle(from).borderRadius || '24px', r1: getComputedStyle(hero).borderRadius, lift: 0, ms: 420, pos: getComputedStyle(im).objectPosition, under: q.el }); hero.style.opacity = ''; q.el.style.background = ''; g.remove(); im.style.visibility = ''; q.settled = () => gone.cancel(); }
  else if (how === 'root' || how === 'fade' || how === 'fadein' || !old) { anim(q.el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: old ? 260 : 1 }); await new Promise(r => setTimeout(r, old && !calm.matches ? 200 : 0)); }
  else if (how === 'up') { anim(old.el, [{ transform: 'none' }, { transform: 'scale(.94)' }], { duration: 420 }); await anim(q.el, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 480 }).finished; q.up = true; }
  else { anim(old.el, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateX(-28%)', filter: 'brightness(.86)' }], { duration: 380 }); await anim(q.el, [{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 400 }).finished; }
  if (how === 'root') { stack.splice(0, stack.length - 1).forEach(o => { o.def.off?.(); o.el.remove(); }); } if (how === 'fade' && old) { stack.splice(-2, 1); old.def.off?.(); old.el.remove(); }
  q.el.getAnimations().forEach(a => a.cancel()); q.settled?.(); busy = false; settle(); q.def.ready?.(q.el);
}
export async function back(n = 1) {
  if (busy) return; if (stack.length < 2) return go('explore', null, { how: 'root' }); busy = true; hush(); const q = stack.pop(); while (--n > 0 && stack.length > 1) { const m = stack.pop(); m.def.off?.(); m.el.remove(); } const p = stack.at(-1); p.el.style.visibility = ''; if (p.def.tab) drawTabs(); p.def.again?.(p.el, p); phone.classList.toggle('lite', !!p.def.lite); $('#tabs').classList.toggle('off', !p.def.tab);
  if (q.up) { anim(p.el, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 380 }); await anim(q.el, [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 360, easing: 'cubic-bezier(.4,0,.8,.4)' }).finished; } else { anim(p.el, [{ transform: 'translateX(-28%)', filter: 'brightness(.86)' }, { transform: 'none', filter: 'brightness(1)' }], { duration: 340 }); await anim(q.el, [{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 340 }).finished; }
  q.def.off?.(); q.el.remove(); p.el.getAnimations().forEach(a => a.cancel()); busy = false; settle();
}
export const bar = (title = '', right = '', left = 'back') => `<header class="top"><button type="button" class="ib" data-back aria-label="Back">${ic(left)}</button><b>${title}</b>${right || '<span class="ib"></span>'}</header>`;
export const onBack = (el, f = back) => { const b = $('[data-back]', el); if (b) b.onclick = () => f(); };
export const tap = (el, sel, f) => $$(sel, el).forEach(b => { b.addEventListener('click', e => f(b, e)); });
export const isActive = id => S.active.includes(id);
// Calls are only for people you share a group with, have travelled with, or who are on either side of an open request.
export const canCall = id => S.met.has(id) || S.inbox.includes(id) || !!S.mine?.crew.includes(id) || [...S.active, ...S.sent].some(t => TRIPS[t].crew.includes(id));
export const tripOf = id => id === 'mine' ? S.mine : TRIPS[id];
export { buzz };
