import { $, $$, me } from './ui.js';
import { PEOPLE } from './data.js';
import { S, screens, go, stack, marks, fresh } from './core.js';
import './join.js'; import './find.js'; import './mine.js'; import './talk.js';
// A list to jump straight to any screen, for testing. Visitors don't see it: it needs ?test in the address.
if (new URLSearchParams(location.search).has('test') || 'test' in document.documentElement.dataset) document.documentElement.classList.add('test');
const seed = () => { if (!S.first || !S.budget) S.sample = true; S.first ||= 'Dev'; S.last ||= 'Singhal'; S.birth ||= '14/06/2002'; S.city ||= 'Gurgaon'; S.gender ||= 'Male'; if (!S.picks.size) ['food', 'nature', 'culture'].forEach(k => S.picks.add(k)); if (!S.langs.length) S.langs = ['English', 'Hindi']; if (!S.rules.size) S.rules.add(0); S.budget ||= 'Moderate'; S.pace ||= 'Balanced'; S.stay ||= 'Homestay'; S.who ||= 'Open to all'; if (!me.has && S.sample) { me.set('img/you.jpg', 'img/you-f.jpg'); PEOPLE.you.pos = '45% 22%'; } };
const JOIN = ['welcome', 'otp', 'about', 'vibe', 'crew'];
const MAP = [['Join', [['Welcome', 'welcome'], ['About you', 'about'], ['Your vibe', 'vibe', 1], ['Your crew', 'crew', 0], ['Our promise', 'promise']]], ['Find a trip', [['Explore', 'explore'], ['Goa groups', 'place', 'goa'], ['Trip and people', 'trip', 'dharamshala'], ['Verify', 'verify'], ['Create a trip', 'create', 0]]], ['Travel together', [['Messages', 'messages', 'active'], ['Group chat', 'chat', 'jaipur'], ['Group info', 'group', 'jaipur'], ['Someone’s profile', 'member', 'sameer'], ['Your profile', 'profile'], ['Edit profile', 'edit']]]];
$('#map').innerHTML = '<h1>TripMates</h1>' + MAP.map(([h, l]) => `<h2>${h}</h2>${l.map(([n, s, a]) => `<button type="button" data-s="${s}" data-a="${a ?? ''}">${n}</button>`).join('')}`).join('') + '<p>Everything in the phone is tappable. People, dates and prices are samples.</p>';
$$('#map button').forEach(b => { b.onclick = async () => { const s = b.dataset.s, a = b.dataset.a; if (!JOIN.includes(s)) seed(); else if (S.sample || !JOIN.includes(stack.at(-1)?.name)) fresh(); if (a === 'np') { me.up = null; S.hidePhoto = S.askedPhoto = false; } document.querySelectorAll('#over>*').forEach(x => x.remove()); await go(s, a === '' || a === 'np' ? null : /^\d$/.test(a) ? +a : a, { how: 'root' }); }; });
marks.push(c => $$('#map button').forEach(b => b.setAttribute('aria-current', b.dataset.s === c.name && (b.dataset.a === 'np') === (c.name === 'explore' && !me.has))));
window.__tm = { S, me, go, stack, seed, fresh };
// Keep the phone at its real proportions and scale it as one piece to fit the window.
const fit = () => document.querySelector('.dev').style.setProperty('--k', innerWidth < 500 ? 1 : Math.max(.55, Math.min(1, (innerHeight - 36) / 892, (innerWidth - 40) / 420)).toFixed(4));
addEventListener('resize', fit); fit();
// Back from allowing the camera, which can reload the page: pick up in the same chat with the camera open.
let cam; try { cam = JSON.parse(sessionStorage.getItem('tm_cam')); sessionStorage.removeItem('tm_cam'); } catch { cam = null; }
if (cam && Date.now() - cam.at < 120000) { const { picks, ...s } = cam.s; Object.assign(S, s); picks.forEach(k => S.picks.add(k)); if (cam.me) me.set('img/you.jpg', 'img/you-f.jpg'); await go('explore'); const id = S.active.includes(cam.id) ? cam.id : 'jaipur'; await go('chat', id, { how: 'root' }); stack.at(-1).def.cam?.(); } else go('splash');
