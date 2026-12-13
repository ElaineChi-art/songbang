/* 送棒雲端版 — 前端（單頁應用程式，原生 JavaScript，不連外部 CDN）
 * 由 tools/build_app.py 從本機 PHP 版的 app.js 產生：畫面一樣，但 api() 改成呼叫瀏覽器內的 SBServer
 * （server.js：產品動作；platform.js：2009 Facebook 平台模擬），網址改成 #/路徑，資料存在這台裝置。 */
(() => {
'use strict';
const SB = window.SB;
const CATS = SB.cats; const CAT = Object.fromEntries(CATS.map(c => [c.key, c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
let ME = SB.me && SB.me.user ? SB.me : null;
let pageStats = null; let pageToken = 0; const timers = [];

/* ---------------- 圖示 ---------------- */
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  user: 'M20 21a8 8 0 0 0-16 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  live: 'M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  heart: 'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z',
  comment: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 1 1 21 11.5z',
  share: 'M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
  x: 'M18 6 6 18M6 6l12 12', check: 'M20 6 9 17l-5-5', chevR: 'm9 18 6-6-6-6', chevL: 'm15 18-6-6 6-6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  monitor: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 21h8M12 17v4',
  plus: 'M12 5v14M5 12h14',
  sparkle: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  userPlus: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V21h16',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
  bolt: 'M13 2 3 14h9l-1 8 10-12h-9z', globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  wall: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 9h18M9 21V9',
  map: 'M9 3 3 6v15l6-3 6 3 6-3V3l-6 3zM9 3v15M15 6v15', external: 'M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
  copy: 'M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
};
const ic = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const catIcon = (key, size = 48, r = 14) => {
  const c = CAT[key] || CATS[0]; const id = 'g' + key + Math.random().toString(36).slice(2, 7);
  return `<svg class="cat-ico" width="${size}" height="${size}" viewBox="0 0 48 48" role="img" aria-label="${esc(c.zh)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.c1}"/><stop offset="1" stop-color="${c.c2}"/></linearGradient></defs><rect width="48" height="48" rx="${r}" fill="url(#${id})"/><g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${c.svg}</g></svg>`;
};
const brand = (s = 28) => `<svg class="brand-mark" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="bm${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1877F2"/><stop offset="1" stop-color="#7C3AED"/></linearGradient></defs><rect width="48" height="48" rx="14" fill="url(#bm${s})"/><path d="M24 9.5l3.6 9.2 9.4 3.8-9.4 3.8L24 35.5l-3.6-9.2-9.4-3.8 9.4-3.8z" fill="#fff"/><path d="M35.5 30.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#fff" opacity=".85"/></svg>`;
const av = (p, cls = '') => p ? `<span class="av ${cls}" style="--h:${p.hue}" aria-hidden="true">${esc(p.ini)}</span>` : `<span class="av ${cls}" aria-hidden="true">?</span>`;
const emptyArt = (k = 'friend', icon = 'sparkle') => `<svg class="art" viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="62" fill="${CAT[k].c1}" opacity=".10"/><circle cx="66" cy="66" r="44" fill="${CAT[k].c1}" opacity=".12"/><g transform="translate(42 42)">${catIcon(k, 48, 16).replace('<svg ', '<svg x="0" y="0" ')}</g><circle cx="104" cy="34" r="5" fill="${CAT[k].c2}" opacity=".5"/><circle cx="26" cy="98" r="4" fill="${CAT[k].c1}" opacity=".45"/><circle cx="108" cy="96" r="3" fill="${CAT[k].c1}" opacity=".35"/></svg>`;

/* ---------------- 工具 ---------------- */
function ago(ts) {
  const d = Math.floor(Date.now() / 1000) - ts;
  if (d < 45) return '剛剛';
  if (d < 3600) return `${Math.max(1, Math.round(d / 60))} 分鐘前`;
  if (d < 86400) return `${Math.floor(d / 3600)} 小時前`;
  const dt = new Date(ts * 1000), now = new Date();
  const day0 = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day0(now) - day0(dt)) / 86400000);
  const hm = `${dt.getHours()}:${String(dt.getMinutes()).padStart(2, '0')}`;
  if (days <= 0) return `${Math.floor(d / 3600)} 小時前`;
  if (days === 1) return `昨天 ${hm}`;
  if (days < 7) return `${days} 天前`;
  return `${dt.getMonth() + 1} 月 ${dt.getDate()} 日${dt.getFullYear() !== now.getFullYear() ? `, ${dt.getFullYear()}` : ''}`;
}
async function api(path, data, opts = {}) {
  const method = data !== undefined ? 'POST' : 'GET';
  let res;
  try { res = await window.SBServer.handle(path, data); }
  catch (e) { const err = new Error('資料讀寫失敗：' + e.message); err.net = true; throw err; }
  const j = res.body;
  if (j._api && pageStats && !opts.silent) { const a = j._api; pageStats.req++; pageStats.http += a.http; pageStats.methods += a.methods; pageStats.batches += a.batches; pageStats.batched += a.batched; pageStats.ms += a.ms; pageStats.log.push(`${method} api/${path.split('?')[0]}` + (a.log.length ? '\n  ' + a.log.join('\n  ') : '\n  （只讀送棒自己的資料）')); renderDevbar(); }
  if (res.status >= 400) { const err = new Error(j.error || '發生錯誤'); err.status = res.status; if (res.status === 401) { ME = null; go('/', true); } throw err; }
  return j;
}
function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.innerHTML = (kind === 'err' ? ic('info') : ic('check')) + `<span>${esc(msg)}</span>`;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, kind === 'err' ? 4200 : 2600);
}
function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spin" aria-hidden="true"></span>${label ? `<span>${esc(label)}</span>` : ''}`; }
  else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
}
const skeleton = (n = 3) => Array.from({ length: n }, () => `<div class="skel" aria-hidden="true"><div class="row"><div class="sk" style="width:44px;height:44px;border-radius:50%"></div><div class="grow"><div class="sk" style="height:13px;width:55%"></div><div class="sk" style="height:11px;width:30%;margin-top:8px"></div></div></div><div class="sk" style="height:84px;margin-top:14px;border-radius:14px"></div><div class="sk" style="height:12px;width:40%;margin-top:14px"></div></div>`).join('');
const errorBox = (e, retry = true) => `<div class="card err-box"><h3>載入失敗</h3><p>${esc(e.message)}</p>${retry ? '<button class="btn btn-secondary" data-act="retry">重新載入</button>' : ''}</div>`;

/* ---------------- 路由 ---------------- */
const routes = [
  [/^\/$/, viewHome, 'home'], [/^\/send$/, viewSend, 'send'], [/^\/notifications$/, viewNotifs, 'notifs'], [/^\/me$/, viewMe, 'me'],
  [/^\/u\/(\d+)$/, viewUser, 'me'], [/^\/friends$/, viewFriends, 'friends'], [/^\/leaders$/, viewLeaders, 'leaders'], [/^\/live$/, viewLive, 'live'],
  [/^\/insights$/, viewInsights, 'insights'], [/^\/about$/, viewAbout, 'about'], [/^\/c\/(\d+)$/, viewDetail, 'home'], [/^\/platform$/, viewPlatform, 'me'],
];
const hashPath = () => { const h = location.hash.replace(/^#/, ''); return h.startsWith('/') ? h : '/'; };
const curPath = () => hashPath().split('?')[0] || '/';
const qsNow = () => new URLSearchParams(hashPath().split('?')[1] || '');
const curSearch = () => { const q = hashPath().split('?')[1]; return q ? '?' + q : ''; };
const BASE = location.origin + location.pathname.replace(/[^/]*$/, '');
function go(path, replace = false) {
  const url = location.pathname + '#' + (path.startsWith('/') ? path : '/' + path);
  if (replace) history.replaceState({}, '', url); else history.pushState({}, '', url);
  render();
}
window.addEventListener('popstate', render);
window.addEventListener('hashchange', render);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || a.hasAttribute('download')) return;
  const href = a.getAttribute('href');
  if (/^(https?:|mailto:|tel:|\/|\?)/i.test(href)) return;
  e.preventDefault();
  let p = href.startsWith('#') ? href.slice(1) : href.replace(/^\.\//, '');
  if (!p.startsWith('/')) p = '/' + p;
  go(p);
});

function render() {
  timers.splice(0).forEach(clearInterval);
  document.querySelectorAll('.scrim,.celebrate,.confetti').forEach(x => x.remove());
  document.body.style.overflow = '';
  pageToken++;
  document.body.classList.remove('share-body');
  pageStats = { req: 0, http: 0, methods: 0, batches: 0, batched: 0, ms: 0, log: [], open: false };
  const top = new URLSearchParams(location.search); const qs = qsNow();
  const ref = qs.get('ref') || top.get('ref'); if (ref) try { localStorage.setItem('sb_ref', ref); } catch (e) {}
  if (qs.get('sbn')) window.SBServer.trackSbn(qs.get('sbn'));
  if (top.get('c') && (!ME || top.get('view') === 'public')) { viewPublicCard(top.get('c'), top.get('d')); return; }
  if (top.get('c') && ME) { history.replaceState({}, '', location.pathname + '#/c/' + top.get('c')); }
  if (!ME) { viewLanding(); return; }
  const p = curPath();
  for (const [re, fn, nav] of routes) { const m = p.match(re); if (m) { fn(m, nav); window.scrollTo(0, 0); return; } }
  frame('home', '找不到頁面', `<div class="card empty">${emptyArt('relax')}<h3>找不到這個頁面</h3><p>網址可能打錯了。</p><a class="btn btn-primary" href="./">回首頁</a></div>`);
}

/* ---------------- 外框：桌機側邊欄＋手機底部分頁列 ---------------- */
function frame(nav, title, inner, opts = {}) {
  const u = ME.user; const unread = ME.unread || 0;
  const navs = [['home', './', 'home', '首頁'], ['notifs', 'notifications', 'bell', '通知'], ['friends', 'friends', 'users', '朋友'], ['leaders', 'leaders', 'trophy', '排行榜'],
    ['live', 'live', 'live', '即時'], ...(ME.dev ? [['insights', 'insights', 'chart', 'Insights']] : []), ['about', 'about', 'info', '關於送棒']];
  const side = `<nav class="sidebar" aria-label="主要選單"><a class="brand" href="./">${brand(32)}<span>送棒</span></a>
    ${navs.map(([k, h, i, l]) => `<a class="nav-item ${nav === k ? 'active' : ''}" href="${h}" ${nav === k ? 'aria-current="page"' : ''} title="${l}">${ic(i)}<span class="nav-label">${l}</span>${k === 'notifs' && unread ? `<span class="nav-badge num">${unread > 99 ? '99+' : unread}</span><span class="dot"></span>` : ''}</a>`).join('')}
    <div class="send-cta"><a class="btn btn-primary btn-lg" href="send" title="送棒">${ic('sparkle')}<span>送棒</span></a></div>
    <div class="spacer"></div>
    <a class="me-card ${nav === 'me' ? 'active' : ''}" href="me" title="我的">${av(u, 'av-40')}<div class="me-text grow"><div class="ellipsis" style="font-weight:700">${esc(u.name)}</div><div class="tiny faint">查看個人頁</div></div></a></nav>`;
  const tabs = `<nav class="tabbar" aria-label="分頁">${[['home', './', 'home', '首頁'], ['send', 'send', 'sparkle', '送棒'], ['notifs', 'notifications', 'bell', '通知'], ['me', 'me', 'user', '我的']].map(([k, h, i, l]) =>
    `<a class="tab ${k === 'send' ? 'tab-send' : ''} ${nav === k ? 'active' : ''}" href="${h}" ${nav === k ? 'aria-current="page"' : ''}>${k === 'send' ? `<span class="send-dot">${ic(i)}</span>` : ic(i)}<span>${l}</span>${k === 'notifs' && unread ? `<span class="badge num" aria-label="${unread} 則未讀">${unread > 99 ? '99+' : unread}</span>` : ''}</a>`).join('')}</nav>`;
  const top = `<header class="topbar mobile-only">${opts.back ? `<button class="btn btn-icon btn-ghost" data-act="back" aria-label="返回">${ic('chevL')}</button>` : ''}${opts.back ? `<div class="title ellipsis">${esc(title)}</div>` : `<a class="brand grow" href="./">${brand(30)}<span>${nav === 'home' ? '送棒' : esc(title)}</span></a>`}
    ${opts.back ? '' : `<a class="btn btn-icon btn-ghost" href="live" aria-label="即時">${ic('live')}</a><a class="btn btn-icon btn-ghost" href="leaders" aria-label="排行榜">${ic('trophy')}</a>`}</header>`;
  app.innerHTML = `<div class="layout ${opts.rail ? 'has-rail' : ''}">${side}<div class="col">${top}<main class="main ${opts.wide ? 'wide' : ''}" id="main">${opts.head === false ? '' : `<div class="page-head">${opts.back === 'always' ? `<button class="btn btn-icon btn-ghost" data-act="back" aria-label="返回">${ic('chevL')}</button>` : ''}<h1>${esc(title)}</h1>${opts.headExtra || ''}</div>`}<div id="view">${inner}</div><div id="devbar"></div></main></div>${opts.rail ? `<aside class="rail" id="rail" aria-label="側欄">${opts.rail}</aside>` : ''}</div>${tabs}`;
  document.title = (title && nav !== 'home' ? title + ' — ' : '') + '送棒';
  renderDevbar();
  const tb = $('.topbar');
  if (tb) { const on = () => tb.classList.toggle('scrolled', scrollY > 4); on(); window.onscroll = on; }
  return $('#view');
}
function renderDevbar() {
  const el = $('#devbar'); if (!el || !pageStats) return;
  const s = pageStats;
  if (!s.req) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="devbar"><button data-act="devlog" aria-expanded="${s.open}">${ic('bolt', 'ico-xs')}這頁呼叫平台 API ${s.http} 次${s.batches ? `（含 ${s.batches} 次批次，共 ${s.batched} 個方法）` : ''} · ${s.ms} ms</button></div>${s.open ? `<div class="devlog">${esc(s.log.join('\n'))}</div>` : ''}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'reset') { confirmReset(); return; }
  const a = b.dataset.act;
  if (a === 'devlog') { pageStats.open = !pageStats.open; renderDevbar(); }
  else if (a === 'back') { if (history.length > 1) history.back(); else go('/'); }
  else if (a === 'retry') render();
});

/* ---------------- 棒卡片 ---------------- */
function card(c, o = {}) {
  const cat = CAT[c.cat];
  const likers = c.likes ? (c.liked ? (c.likes === 1 ? '你說讚' : `你和其他 ${c.likes - 1} 人說讚`) : (c.likers.length ? `${esc(c.likers.slice(0, 2).join('、'))}${c.likes > 2 ? ` 和其他 ${c.likes - 2} 人` : ''} 說讚` : '')) : '';
  return `<article class="cc" data-cid="${c.id}" style="--c1:${cat.c1};--c2:${cat.c2}">
    <header class="cc-head"><div class="cc-pair">${av(c.from, 'av-40')}${av(c.to)}</div>
      <div class="grow"><div class="cc-who"><a href="u/${c.from.uid}">${esc(c.from.name)}</a> 送給 <a href="u/${c.to.uid}">${esc(c.to.name)}</a></div>
      <div class="cc-meta"><time datetime="${new Date(c.ts * 1000).toISOString()}">${ago(c.ts)}</time>${c.demo ? '<span class="demo-tag" title="內建的示範資料（assets/seed.json）">示範</span>' : ''}</div></div></header>
    <div class="cc-body" data-open="${c.id}" role="link" tabindex="0" aria-label="開啟這張卡片">${catIcon(c.cat, 52, 16)}<div class="grow"><div class="cc-cat">${esc(cat.zh)}<small>${esc(cat.en)}</small></div><p class="cc-reason">${esc(c.reason)}</p></div></div>
    ${likers ? `<div class="cc-likers"><svg class="ico ico-xs heart-mini" viewBox="0 0 24 24" aria-hidden="true"><path d="${P.heart}"/></svg>${likers}</div>` : ''}
    <div class="cc-actions"><button class="act ${c.liked ? 'liked' : ''}" data-like="${c.id}" aria-pressed="${c.liked}" aria-label="讚">${ic('heart')}<span class="num">${c.likes || '讚'}</span></button>
      <button class="act" data-comments="${c.id}" aria-label="留言">${ic('comment')}<span class="num">${c.comments || '留言'}</span></button>
      <button class="act act-share" data-share="${c.id}" aria-label="分享">${ic('share')}<span>分享</span></button></div>
    ${!o.noLast && c.lastComment ? `<div class="cc-last">${av(c.lastComment.who, 'av-28')}<div class="bubble"><b>${esc(c.lastComment.who.first)}</b>${esc(c.lastComment.text)}</div></div>${c.comments > 1 ? `<button class="cc-more" data-comments="${c.id}">查看全部 ${c.comments} 則留言</button>` : ''}` : (o.noLast ? '' : '<div style="height:6px"></div>')}
  </article>`;
}
const cardCache = new Map();
function remember(list) { list.forEach(c => cardCache.set(c.id, c)); return list; }
document.addEventListener('click', async e => {
  const like = e.target.closest('[data-like]');
  if (like) {
    const id = like.dataset.like; const c = cardCache.get(id);
    const was = like.classList.contains('liked');
    like.classList.toggle('liked', !was); like.setAttribute('aria-pressed', String(!was));
    const n = $('.num', like); const cur = parseInt(n.textContent) || 0; const nn = cur + (was ? -1 : 1); n.textContent = nn || '讚';
    try { const r = await api('like', { id }); if (c) { c.liked = r.liked; c.likes = r.likes; } like.classList.toggle('liked', r.liked); $('.num', like).textContent = r.likes || '讚'; }
    catch (err) { like.classList.toggle('liked', was); n.textContent = cur || '讚'; toast(err.message, 'err'); }
    return;
  }
  const cm = e.target.closest('[data-comments]'); if (cm) { openComments(cm.dataset.comments); return; }
  const sh = e.target.closest('[data-share]'); if (sh) { openShare(sh.dataset.share); return; }
  const op = e.target.closest('[data-open]'); if (op && !e.target.closest('a')) { go('/c/' + op.dataset.open); return; }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-open]')) go('/c/' + e.target.dataset.open); if (e.key === 'Escape') closeSheet(); });

/* ---------------- 抽屜／對話框 ---------------- */
function sheet(title, body, foot = '', opts = {}) {
  closeSheet();
  const s = document.createElement('div');
  s.className = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-grab"></div><div class="sheet-head"><h2>${esc(title)}</h2><button class="btn btn-icon btn-ghost" data-close aria-label="關閉">${ic('x')}</button></div><div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
  s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) closeSheet(); });
  document.body.append(s); document.body.style.overflow = 'hidden';
  if (opts.focus) setTimeout(() => { const f = $(opts.focus, s); if (f && matchMedia('(min-width: 768px)').matches) f.focus(); }, 60);
  return s;
}
function closeSheet() { $$('.scrim').forEach(x => x.remove()); document.body.style.overflow = ''; }

function commentRow(c) {
  return `<li class="row" style="align-items:flex-start;padding:6px 0" data-cmid="${c.id}">${av(c.who, 'av-32')}<div class="grow"><div class="bubble" style="display:inline-block;max-width:100%"><b>${esc(c.who.name)}</b>${esc(c.text)}</div>
    <div class="tiny faint" style="margin:3px 0 0 12px">${ago(c.ts)}${c.mine ? ` · <button class="link-btn tiny" style="min-height:24px;color:var(--text-3)" data-delcm="${c.id}">刪除</button>` : ''}</div></div></li>`;
}
async function openComments(id) {
  const s = sheet('留言', `<ul class="list" id="cmlist">${skeletonLines(3)}</ul>`,
    `<form class="composer" id="cmform">${av(ME.user, 'av-32')}<label class="sr-only" for="cmtext">留言</label><input class="input grow" id="cmtext" maxlength="300" placeholder="寫一則留言…" autocomplete="off"><button class="btn btn-primary btn-icon" aria-label="送出留言">${ic('send', 'ico-sm')}</button></form>`, { focus: '#cmtext' });
  const list = $('#cmlist', s);
  try {
    const r = await api('comments?id=' + id);
    list.innerHTML = r.comments.length ? r.comments.map(commentRow).join('') : `<li class="faint small" style="padding:18px 4px;text-align:center" id="cmempty">還沒有人留言，當第一個吧！</li>`;
    list.lastElementChild && list.lastElementChild.scrollIntoView({ block: 'end' });
  } catch (e) { list.innerHTML = `<li class="faint" style="padding:16px">${esc(e.message)}</li>`; }
  $('#cmform', s).addEventListener('submit', async e => {
    e.preventDefault();
    const inp = $('#cmtext', s); const text = inp.value.trim(); if (!text) return;
    const btn = $('button', e.target); busy(btn, true);
    try {
      const r = await api('comment', { id, text });
      $('#cmempty', s)?.remove();
      list.insertAdjacentHTML('beforeend', commentRow(r.comment)); list.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' });
      inp.value = '';
      updateCommentCount(id, r.count, r.comment);
    } catch (err) { toast(err.message, 'err'); }
    busy(btn, false); inp.focus();
  });
  list.addEventListener('click', async e => {
    const d = e.target.closest('[data-delcm]'); if (!d) return;
    try { const r = await api('comment/delete', { cid: d.dataset.delcm }); d.closest('li').remove(); updateCommentCount(id, r.count); toast('留言已刪除'); } catch (err) { toast(err.message, 'err'); }
  });
}
const skeletonLines = n => Array.from({ length: n }, () => `<li class="row" style="padding:8px 0"><div class="sk" style="width:32px;height:32px;border-radius:50%"></div><div class="grow"><div class="sk" style="height:34px;width:70%;border-radius:16px"></div></div></li>`).join('');
function updateCommentCount(id, n, last) {
  const c = cardCache.get(id); if (c) { c.comments = n; if (last) c.lastComment = last; }
  $$(`[data-comments="${id}"].act .num`).forEach(x => x.textContent = n || '留言');
}

async function openShare(id) {
  let c = cardCache.get(id);
  if (!c) { try { c = (await api('compliment?id=' + id)).item; cardCache.set(id, c); } catch (e) { toast(e.message, 'err'); return; } }
  const url = shareURL(c);
  const canShare = !!navigator.share;
  const canWall = (ME.perms || []).includes('publish_stream');
  const s = sheet('分享這張卡片', `
    <div class="cc" style="margin:4px 0 14px;box-shadow:none;--c1:${CAT[c.cat].c1};--c2:${CAT[c.cat].c2}"><div class="cc-body" style="margin:12px;cursor:default">${catIcon(c.cat, 44, 14)}<div class="grow"><div class="cc-cat">${esc(CAT[c.cat].zh)}</div><p class="cc-reason small">${esc(c.from.first)} → ${esc(c.to.first)}：${esc(c.reason)}</p></div></div></div>
    <ul class="list card" style="overflow:hidden">
      ${canShare ? `<li><button class="list-row" data-sh="native"><span class="menu-ico" style="background:#0EA5E9">${ic('share', 'ico-sm')}</span><div class="grow"><b>傳送給…</b><div class="tiny muted">用手機的分享選單（訊息、LINE…）</div></div>${ic('chevR', 'chev ico-sm')}</button></li>` : ''}
      <li><button class="list-row" data-sh="copy"><span class="menu-ico" style="background:#64748B">${ic('link', 'ico-sm')}</span><div class="grow"><b>複製連結</b><div class="tiny muted ellipsis">${esc(url)}</div></div>${ic('copy', 'chev ico-sm')}</button></li>
      <li><button class="list-row" data-sh="stream"><span class="menu-ico" style="background:#1877F2">${ic('wall', 'ico-sm')}</span><div class="grow"><b>分享到你的塗鴉牆</b><div class="tiny muted">${canWall ? '2009 平台 · stream.publish' : '需要在授權時允許「發佈到塗鴉牆」'}</div></div>${ic('chevR', 'chev ico-sm')}</button></li>
      <li><a class="list-row" href="${esc(shareURL(c) + '&view=public')}" target="_blank" rel="noopener"><span class="menu-ico" style="background:#7C3AED">${ic('external', 'ico-sm')}</span><div class="grow"><b>開啟公開分享頁</b><div class="tiny muted">沒登入的人看到的樣子</div></div>${ic('chevR', 'chev ico-sm')}</a></li>
    </ul>`);
  s.addEventListener('click', async e => {
    const b = e.target.closest('[data-sh]'); if (!b) return;
    const k = b.dataset.sh;
    if (k === 'native') {
      try { await navigator.share({ title: `${c.from.name} 送給 ${c.to.name} 一個「${CAT[c.cat].zh}」棒`, text: `「${c.reason}」`, url }); api('share', { id, channel: 'native' }, { silent: true }).catch(() => {}); closeSheet(); toast('已分享'); } catch (err) { /* 使用者取消 */ }
    } else if (k === 'copy') {
      const ok = await copyText(url);
      api('share', { id, channel: 'link' }, { silent: true }).catch(() => {});
      closeSheet(); toast(ok ? '連結已複製' : '請手動複製：' + url, ok ? '' : 'err');
    } else if (k === 'stream') {
      if (!canWall) { toast('你在授權時沒有允許「發佈到塗鴉牆」，到「我的 → 重新授權」就能開啟', 'err'); return; }
      const body = $('.sheet-body', s);
      body.innerHTML = `<p class="muted small" style="margin-bottom:10px">會用 2009 平台的 <code>stream.publish</code> 貼到你的塗鴉牆，你的 2009 朋友會在動態消息看到。</p>
        <label class="field"><span class="sr-only">想說的話</span><textarea class="textarea" id="shmsg" maxlength="200" placeholder="想說點什麼？（可以不填）"></textarea></label>
        <button class="btn btn-primary btn-block" style="margin-top:12px" id="shgo">${ic('wall', 'ico-sm')}發佈到塗鴉牆</button>`;
      $('#shgo', s).onclick = async ev => {
        busy(ev.currentTarget, true, '發佈中…');
        try { await api('share', { id, channel: 'stream', message: $('#shmsg', s).value }); closeSheet(); toast('已分享到你的塗鴉牆'); }
        catch (err) { busy(ev.currentTarget, false); toast(err.message, 'err'); }
      };
    }
  });
}
async function copyText(t) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return true; } } catch (e) {}
  const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(ta); ta.select(); ta.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove(); return ok;
}

/* ---------------- 登入（模擬平台）＋授權同意 ---------------- */
function viewLanding() {
  document.title = '送棒 — 稱讚你的朋友';
  app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    <div class="hero-ico">${brand(64)}</div>
    <h1>送棒</h1>
    <p class="lead">用一個棒，讓朋友知道你看見了他的好。</p>
    <div class="orbit" aria-hidden="true">${CATS.map(c => `<div>${catIcon(c.key, 48, 15)}</div>`).join('')}</div>
    <button class="btn btn-fb" id="fbgo"><span class="f" aria-hidden="true">f</span>以 Facebook 帳號繼續</button>
    <p class="sim-note"><span class="sim-pill">${ic('shield', 'ico-xs')}模擬平台</span><br>不會連到真的 Facebook，也不需要密碼：<br>登入的是《Facebook 程式開發經典》範例的示範帳號。<br>資料只存在這台裝置的瀏覽器，不會上傳。</p>
  </div></div>`;
  $('#fbgo').onclick = openAccounts;
}
async function openAccounts() {
  const s = sheet('選擇測試帳號', `<p class="small muted" style="margin:0 4px 10px">示範帳號（不需要密碼）。同一台裝置可以隨時切換，看看朋友收到的棒與邀請。</p><div id="accts">${skeletonLines(5)}</div>`);
  try {
    const r = await api('accounts');
    $('#accts', s).innerHTML = r.accounts.map(a => `<button class="acct" data-uid="${a.uid}">${av(a, 'av-48')}<div class="grow"><div style="font-weight:700">${esc(a.name)}</div>
      <div class="tags">${a.dev ? '<span class="tag blue">開發人員</span>' : ''}${a.member ? '<span class="tag green">已加入送棒</span>' : '<span class="tag">新用戶</span>'}${a.city ? `<span class="tag">${esc(a.city)}</span>` : ''}</div></div>${ic('chevR', 'chev ico-sm')}</button>`).join('');
    $('#accts', s).onclick = e => { const b = e.target.closest('[data-uid]'); if (b) { closeSheet(); viewConsent(b.dataset.uid); } };
  } catch (e) { $('#accts', s).innerHTML = `<p class="faint">${esc(e.message)}</p>`; }
}
async function viewConsent(uid) {
  app.innerHTML = `<div class="auth-wrap"><div class="auth-card consent-card" id="cc">${skeletonLines(4)}</div></div>`;
  let r; try { r = await api('login/preview', { uid }); } catch (e) { $('#cc').innerHTML = errorBox(e, false) + '<button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="location.reload()">返回</button>'; return; }
  const u = r.user;
  const perm = (icon, title, desc, key, req, on = true) => `<div class="perm"><div class="pi">${ic(icon, 'ico-sm')}</div><div class="pt"><b>${title}</b><span>${desc}</span></div>${req ? '<span class="req">必要</span>' : `<label class="switch"><input type="checkbox" data-perm="${key}" ${on ? 'checked' : ''} aria-label="${title}"><span></span></label>`}</div>`;
  $('#cc').innerHTML = `<div class="consent-pair">${av(u, 'av-56')}<div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>${brand(56)}</div>
    <h1>${r.authorized ? `歡迎回來，${esc(u.first)}` : `<span style="white-space:nowrap">${esc(u.first)}</span>，送棒想要使用你的 Facebook 帳號`}</h1>
    <p class="lead">${r.authorized ? '你已經授權過送棒，可以調整分享的權限：' : '送棒會取得以下資訊與權限。可選的項目隨時可以在「我的」重新設定。'}</p>
    ${r.invites ? `<div class="banner" style="margin-bottom:6px">${ic('userPlus')}<div class="small"><b>${esc(r.inviters.join('、'))}</b> 邀請你加入送棒</div></div>` : ''}
    <div>${perm('user', '基本資料', '名字與大頭貼（users.getInfo）', '', true)}
    ${perm('users', '朋友清單', '才能送棒給朋友（friends.get）', '', true)}
    ${perm('wall', '發佈到你的塗鴉牆', '貼到對方塗鴉牆、分享卡片（publish_stream）', 'publish_stream', false)}
    ${perm('mail', 'Email 通知', '有人送你棒時寄信給你（email）', 'email', false)}</div>
    <div class="consent-actions"><button class="btn btn-primary btn-lg" id="allow">以 ${esc(u.first)} 的身分繼續</button><button class="btn btn-ghost" id="deny">取消</button></div>
    <p class="flow-note">模擬的授權流程（書第 6、13 章）：<br>auth.createToken → sim.approveToken（模擬捷徑）→ auth.getSession</p>`;
  $('#deny').onclick = () => { viewLanding(); };
  $('#allow').onclick = async ev => {
    const perms = $$('[data-perm]').filter(x => x.checked).map(x => x.dataset.perm);
    let ref = 'direct'; try { ref = localStorage.getItem('sb_ref') || 'direct'; } catch (e) {}
    busy(ev.currentTarget, true, '授權中…');
    try {
      const res = await api('login/approve', { uid, perms, ref });
      try { localStorage.removeItem('sb_ref'); } catch (e) {}
      ME = await api('me');
      toast(res.new ? `歡迎加入送棒，${u.first}！` : `歡迎回來，${u.first}`);
      const p = curPath(); go(p === '/' || /^\/(login)?$/.test(p) ? '/' : p + curSearch(), true);
    } catch (e) { busy(ev.currentTarget, false); toast(e.message, 'err'); }
  };
}

/* ---------------- 首頁（動態牆） ---------------- */
async function viewHome() {
  const tok = pageToken;
  const rail = railHTML();
  frame('home', '首頁', `<div id="home-top"></div><div class="feed" id="feed">${skeleton(3)}</div><div id="more"></div>`, { rail, head: false });
  loadRail();
  let r;
  try { r = await api('home'); } catch (e) { if (tok === pageToken) $('#feed').innerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  remember(r.feed);
  const top = [];
  r.invites.forEach(i => top.push(`<div class="banner" data-inv="${i.id}">${av(i.from, 'av-40')}<div class="grow small"><b>${esc(i.from.name)}</b> 邀請你一起用送棒<div class="tiny muted">${ago(i.ts)}</div></div><button class="btn btn-sm btn-primary" data-invok="${i.id}">接受</button><button class="btn btn-sm btn-ghost" data-invno="${i.id}" aria-label="略過">${ic('x', 'ico-sm')}</button></div>`));
  top.push(`<a class="card card-pad row" href="send" style="margin-bottom:14px;color:var(--text);text-decoration:none">${av(ME.user, 'av-40')}<div class="grow muted">想稱讚誰？送一個棒吧</div><span class="btn btn-sm btn-soft">${ic('sparkle', 'ico-sm')}送棒</span></a>`);
  $('#home-top').innerHTML = top.join('');
  $('#home-top').onclick = async e => {
    const ok = e.target.closest('[data-invok]'), no = e.target.closest('[data-invno]');
    if (!ok && !no) return;
    const id = (ok || no).dataset[ok ? 'invok' : 'invno'];
    try { const x = await api('invite/respond', { id, accept: !!ok }); $(`[data-inv="${id}"]`).remove(); toast(ok ? `已接受，${x.from.first} 會收到通知` : '已略過'); } catch (err) { toast(err.message, 'err'); }
  };
  const feed = $('#feed');
  if (!r.feed.length) {
    feed.innerHTML = `<div class="card empty">${emptyArt('friend')}<h3>這裡還很安靜</h3><p>你和朋友都還沒送出任何棒。挑一位朋友，送出第一個吧！</p><a class="btn btn-primary" href="send">${ic('sparkle', 'ico-sm')}送第一個棒</a></div>`;
    return;
  }
  feed.innerHTML = r.feed.map(c => card(c)).join('');
  setupMore(r.next);
}
function setupMore(next) {
  const more = $('#more'); if (!more) return;
  if (!next) { more.innerHTML = `<p class="faint small" style="text-align:center;padding:22px 0 0">已經看到最舊的棒了</p>`; return; }
  more.innerHTML = `<div style="text-align:center;padding:16px 0 0"><button class="btn btn-secondary" id="loadmore">載入更多</button></div>`;
  const btn = $('#loadmore'); const tok = pageToken;
  const load = async () => {
    if (btn.disabled) return; busy(btn, true, '載入中…');
    try { const r = await api('feed?before=' + next); if (tok !== pageToken) return; remember(r.feed); $('#feed').insertAdjacentHTML('beforeend', r.feed.map(c => card(c)).join('')); io.disconnect(); setupMore(r.next); }
    catch (e) { busy(btn, false); toast(e.message, 'err'); }
  };
  btn.onclick = load;
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) load(); }, { rootMargin: '400px' });
  io.observe(btn);
}
function railHTML() {
  return `<div class="rail-card"><h3>${ic('trophy', 'ico-sm')}本週收到最多棒<a href="leaders">全部</a></h3><div id="rail-rank">${skeletonLines(3)}</div></div>
    <div class="rail-card"><h3>${ic('userPlus', 'ico-sm')}邀請朋友</h3><p class="small muted" id="rail-inv">邀請還沒加入的朋友一起送棒。</p><a class="btn btn-sm btn-soft" href="friends?f=invite" style="margin-top:10px">選擇朋友</a></div>
    <div class="rail-card"><h3>${ic('monitor', 'ico-sm')}在 2009 平台上看 <span class="tag" style="margin-left:auto">模擬</span></h3>
      <ul class="list small">${[['wall', '我的塗鴉牆'], ['boxes', '我的送棒方塊'], ['notifications', '通知收件匣'], ['email', 'Email 收件匣']].map(([k, l]) => `<li><a class="row" style="min-height:34px" href="${esc(ME.platformLinks[k])}">${l}${ic('chevR', 'ico-xs')}</a></li>`).join('')}</ul></div>
    <p class="rail-foot"><a href="about">關於送棒</a> · 雲端版 · 模擬平台，不是真的 Facebook</p>`;
}
async function loadRail() {
  if (!matchMedia('(min-width: 1280px)').matches) return;
  try {
    const r = await api('leaders?period=week'); const el = $('#rail-rank'); if (!el) return;
    el.innerHTML = r.rows.slice(0, 5).map(x => `<a class="mini-rank" href="u/${x.user.uid}" style="color:var(--text)"><span class="rk">${x.rank}</span>${av(x.user, 'av-32')}<span class="grow ellipsis">${esc(x.user.name)}</span><b class="num">${x.n}</b></a>`).join('') || '<p class="small faint">這週還沒有人收到棒</p>';
  } catch (e) { const el = $('#rail-rank'); if (el) el.innerHTML = '<p class="small faint">暫時無法載入</p>'; }
}

/* ---------------- 單一卡片（含留言） ---------------- */
async function viewDetail(m) {
  const id = m[1]; const tok = pageToken;
  frame('home', '棒', skeleton(1), { back: 'always' });
  let r, cm;
  try { [r, cm] = await Promise.all([api('compliment?id=' + id), api('comments?id=' + id)]); } catch (e) { if (tok === pageToken) $('#view').innerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  remember([r.item]);
  const c = r.item;
  $('#view').innerHTML = card(c, { noLast: true }) + `<div class="card card-pad" style="margin-top:14px"><h3 style="font-size:15px;margin-bottom:6px">留言 <span class="faint num" id="dcount">${cm.comments.length}</span></h3>
    <ul class="list" id="dlist">${cm.comments.length ? cm.comments.map(commentRow).join('') : '<li class="faint small" id="dempty" style="padding:10px 0">還沒有人留言。</li>'}</ul>
    <form class="composer" id="dform" style="margin-top:10px">${av(ME.user, 'av-32')}<label class="sr-only" for="dtext">留言</label><input class="input grow" id="dtext" maxlength="300" placeholder="寫一則留言…" autocomplete="off"><button class="btn btn-primary btn-icon" aria-label="送出留言">${ic('send', 'ico-sm')}</button></form>
    <p class="tiny faint" style="margin-top:10px">留言存在 2009 平台的留言盒（comments.add／comments.get，xid = ${esc(cm.xid)}）</p></div>
    <div class="row wrap" style="margin-top:14px;gap:8px"><a class="btn btn-secondary btn-sm" href="send?to=${c.to.uid === ME.user.uid ? c.from.uid : c.to.uid}">${ic('sparkle', 'ico-sm')}也送 ${esc(c.to.uid === ME.user.uid ? c.from.first : c.to.first)} 一個棒</a><a class="btn btn-ghost btn-sm" href="c/${c.id}?view=public" target="_blank" rel="noopener">${ic('external', 'ico-sm')}公開分享頁</a></div>`;
  $('#dform').onsubmit = async e => {
    e.preventDefault(); const inp = $('#dtext'); const text = inp.value.trim(); if (!text) return;
    const btn = $('button', e.target); busy(btn, true);
    try { const x = await api('comment', { id, text }); $('#dempty')?.remove(); $('#dlist').insertAdjacentHTML('beforeend', commentRow(x.comment)); $('#dcount').textContent = x.count; inp.value = ''; updateCommentCount(id, x.count, x.comment); }
    catch (err) { toast(err.message, 'err'); }
    busy(btn, false);
  };
  $('#dlist').onclick = async e => {
    const d = e.target.closest('[data-delcm]'); if (!d) return;
    try { const x = await api('comment/delete', { cid: d.dataset.delcm }); d.closest('li').remove(); $('#dcount').textContent = x.count; updateCommentCount(id, x.count); toast('留言已刪除'); } catch (err) { toast(err.message, 'err'); }
  };
}

/* ---------------- 送棒 ---------------- */
const PROMPTS = {
  friend: ['總是在我需要的時候出現', '願意聽我把話說完', '記得我隨口提過的小事'],
  life: ['笑聲可以把整間辦公室點亮', '每天都有用不完的元氣', '讓週一變得沒那麼可怕'],
  relax: ['跟你聊天壓力都不見了', '說話的節奏讓人很安心', '總能把緊張的場面變輕鬆'],
  cook: ['做的菜有家的味道', '隨便煮一碗麵都好好吃', '週末的料理讓大家吃到停不下來'],
  magic: ['總有辦法把不可能變成可能', '一句話就讓我想通了', '準備的驚喜讓人超感動'],
  driven: ['說到做到，從不放棄', '自律到讓人佩服', '想做的事一件一件完成'],
};
async function viewSend() {
  const qs = qsNow();
  const st = { to: qs.get('to') || null, cat: qs.get('cat') && CAT[qs.get('cat')] ? qs.get('cat') : null, reason: '', people: [], recent: [], q: '' };
  const tok = pageToken;
  frame('send', '送棒', `<div class="send-grid"><div>
      <section class="step" id="s1"><div class="step-h"><span class="step-n" id="n1">1</span><h2>送給誰？</h2></div><div id="who">${skeletonLines(3)}</div></section>
      <section class="step" id="s2"><div class="step-h"><span class="step-n" id="n2">2</span><h2>選一種棒</h2></div>
        <div class="cat-grid" role="radiogroup" aria-label="棒的類別">${CATS.map(c => `<button class="cat-tile" role="radio" aria-checked="${st.cat === c.key}" data-cat="${c.key}" style="--c1:${c.c1};--c2:${c.c2}"><span class="check">${ic('check')}</span>${catIcon(c.key, 50, 16)}<span class="zh">${esc(c.zh)}</span><span class="en">${esc(c.en)}</span></button>`).join('')}</div></section>
      <section class="step" id="s3"><div class="step-h"><span class="step-n" id="n3">3</span><h2>為什麼？</h2></div>
        <label class="field"><span class="sr-only">理由</span><textarea class="textarea" id="reason" maxlength="160" placeholder="寫一句具體的理由，對方會更開心。例如：上週幫我搬家，還請大家吃宵夜。"></textarea></label>
        <div class="row" style="margin-top:6px;align-items:flex-start"><div class="chips grow" id="prompts"></div><div class="counter" id="cnt">0 / 140</div></div></section>
    </div>
    <aside class="send-preview"><div class="preview-label">預覽</div><div id="preview"></div>
      <div class="send-bar"><button class="btn btn-primary btn-lg" id="sendbtn" disabled>${ic('send', 'ico-sm')}送出棒</button></div>
      <p class="tiny faint" style="text-align:center;margin-top:10px">送出後會：發佈塗鴉牆記事、通知對方、更新對方的個人檔案方塊（若對方允許，也會寄 email）</p></aside></div>`, { wide: true });
  const upd = () => {
    const p = st.people.find(x => x.uid === st.to);
    $('#n1').classList.toggle('done', !!p); $('#n1').innerHTML = p ? ic('check', 'ico-xs') : '1';
    $('#n2').classList.toggle('done', !!st.cat); $('#n2').innerHTML = st.cat ? ic('check', 'ico-xs') : '2';
    const len = [...st.reason.trim()].length;
    $('#n3').classList.toggle('done', len >= 2 && len <= 140); $('#n3').innerHTML = len >= 2 && len <= 140 ? ic('check', 'ico-xs') : '3';
    const cnt = $('#cnt'); cnt.textContent = `${len} / 140`; cnt.classList.toggle('over', len > 140);
    $('#sendbtn').disabled = !(p && st.cat && len >= 2 && len <= 140);
    $('#sendbtn').innerHTML = `${ic('send', 'ico-sm')}${p ? `送棒給 ${esc(p.first)}` : '送出棒'}`;
    $('#prompts').innerHTML = (PROMPTS[st.cat] || []).map(t => `<button class="chip" data-prompt="${esc(t)}">${esc(t)}</button>`).join('');
    const prev = $('#preview');
    if (!p && !st.cat && !st.reason) { prev.innerHTML = `<div class="ghost-card">${ic('sparkle')}<p class="small" style="margin-top:8px">選好朋友、類別、寫下理由，這裡會出現卡片預覽</p></div>`; prev.querySelector('.ico').style.margin = '0 auto'; return; }
    const cat = CAT[st.cat || 'friend'];
    prev.innerHTML = `<article class="cc" style="--c1:${cat.c1};--c2:${cat.c2};animation:none"><header class="cc-head"><div class="cc-pair">${av(ME.user, 'av-40')}${p ? av(p) : '<span class="av" style="--h:220;filter:grayscale(1);opacity:.4">?</span>'}</div><div class="grow"><div class="cc-who"><b>${esc(ME.user.name)}</b> 送給 <b>${p ? esc(p.name) : '…'}</b></div><div class="cc-meta">剛剛</div></div></header>
      <div class="cc-body" style="margin-bottom:14px;cursor:default;${st.cat ? '' : 'filter:grayscale(1);opacity:.55'}">${catIcon(st.cat || 'friend', 52, 16)}<div class="grow"><div class="cc-cat">${st.cat ? esc(cat.zh) : '選一種棒'}<small>${st.cat ? esc(cat.en) : ''}</small></div><p class="cc-reason">${st.reason.trim() ? esc(st.reason.trim()) : '<span class="faint">理由會出現在這裡</span>'}</p></div></div></article>`;
  };
  const whoList = () => {
    const p = st.people.find(x => x.uid === st.to);
    if (p) { $('#who').innerHTML = `<div class="picked">${av(p, 'av-48')}<div class="grow"><b>${esc(p.name)}</b><div class="tiny muted">${p.member ? '已在用送棒' : '還沒加入：會收到通知，加入後就能看到'}</div></div><button class="btn btn-sm btn-ghost" id="chg">更換</button></div>`; $('#chg').onclick = () => { st.to = null; whoList(); upd(); }; return; }
    const q = st.q.trim().toLowerCase();
    const list = st.people.filter(x => !q || x.name.toLowerCase().includes(q));
    const rec = st.recent.map(u => st.people.find(x => x.uid === u)).filter(Boolean);
    $('#who').innerHTML = `<div class="search">${ic('search')}<label class="sr-only" for="fq">搜尋朋友</label><input class="input" id="fq" placeholder="搜尋朋友" value="${esc(st.q)}" autocomplete="off"></div>
      ${!q && rec.length ? `<div class="tiny faint" style="margin:12px 4px 2px;font-weight:700">最近送過</div><div class="recent">${rec.map(x => `<button data-pick="${x.uid}">${av(x, 'av-48')}<span class="n">${esc(x.first)}</span></button>`).join('')}</div>` : ''}
      <div class="pick-list" role="listbox" aria-label="朋友">${list.length ? list.map(x => `<button class="pick-row" role="option" data-pick="${x.uid}">${av(x, 'av-40')}<div class="grow"><div style="font-weight:650">${esc(x.name)}</div><div class="tag-line tiny faint">${x.member ? '已在用送棒' : '還沒加入送棒'}</div></div></button>`).join('') : `<p class="faint small" style="padding:14px 8px">找不到「${esc(st.q)}」</p>`}</div>`;
    const inp = $('#fq'); inp.oninput = () => { st.q = inp.value; const pos = inp.selectionStart; whoList(); const n = $('#fq'); n.focus(); n.setSelectionRange(pos, pos); };
  };
  $('#who').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { st.to = b.dataset.pick; st.q = ''; whoList(); upd(); if (!st.cat) $('#s2').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
  $('.cat-grid').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; st.cat = b.dataset.cat; $$('.cat-tile').forEach(x => x.setAttribute('aria-checked', String(x === b))); upd(); });
  const ta = $('#reason'); ta.oninput = () => { st.reason = ta.value; upd(); };
  $('#prompts').addEventListener('click', e => { const b = e.target.closest('[data-prompt]'); if (!b) return; ta.value = b.dataset.prompt; st.reason = ta.value; ta.focus(); upd(); });
  $('#sendbtn').onclick = async ev => {
    const btn = ev.currentTarget; busy(btn, true, '送出中…');
    try {
      const r = await api('send', { to: st.to, cat: st.cat, reason: st.reason });
      remember([r.item]); celebrate(r);
    } catch (e) { busy(btn, false); toast(e.message, 'err'); }
  };
  upd();
  try { const r = await api('people'); if (tok !== pageToken) return; st.people = r.people; st.recent = r.recent; if (st.to && !st.people.find(x => x.uid === st.to)) st.to = null; whoList(); upd(); }
  catch (e) { $('#who').innerHTML = `<p class="faint">${esc(e.message)}</p>`; }
}
function celebrate(r) {
  const c = r.item; const cat = CAT[c.cat];
  const labels = { feed: ['發佈到你的塗鴉牆', 'feed.publishUserAction', '已登錄的範本套組'], wall: ['貼到對方塗鴉牆', 'stream.publish', '你沒有開啟「發佈到塗鴉牆」'], notify: ['通知對方', 'notifications.send', '今天的通知額度用完了'],
    email: ['寄 email 給對方', 'notifications.sendEmail', '對方沒有開啟 email 通知'], profile: ['更新對方的送棒方塊', 'profile.setFBML', '對方還沒加入送棒'] };
  const steps = Object.entries(r.steps).map(([k, v]) => { const L = labels[k]; const cls = v.ok === true ? '' : (v.ok === null ? 'skip' : 'bad');
    return `<li><span class="ok ${cls}">${v.ok === true ? ic('check') : (v.ok === null ? '<span style="font-weight:800;font-size:12px">–</span>' : ic('x'))}</span><span class="grow">${esc(L[0])}${v.ok === null ? `<div class="tiny faint">略過：${esc(v.why || L[2])}</div>` : (v.ok === false ? `<div class="tiny" style="color:var(--danger)">${esc(v.msg)}</div>` : '')}</span><span class="api">${L[1]}</span></li>`; }).join('');
  const el = document.createElement('div'); el.className = 'celebrate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '送出成功');
  el.innerHTML = `<div class="cel-inner"><div class="cel-ico">${catIcon(c.cat, 120, 36)}</div><h2>送出了！</h2><p>${esc(c.to.first)} 收到了你的「${esc(cat.zh)}」棒</p>
    <ul class="list card cel-steps">${steps}</ul>
    <div class="cel-btns"><a class="btn btn-primary btn-lg" href="c/${c.id}">看看這張卡片</a><button class="btn btn-secondary" id="again">再送一個</button><a class="btn btn-ghost" href="./">回首頁</a></div></div>`;
  document.body.append(el);
  const conf = document.createElement('div'); conf.className = 'confetti'; conf.setAttribute('aria-hidden', 'true');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const cols = [cat.c1, cat.c2, '#FACC15', '#38BDF8', '#F472B6'];
    conf.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % cols.length]};--dx:${(Math.random() * 160 - 80).toFixed(0)}px;--rot:${(Math.random() * 720 - 360).toFixed(0)}deg;animation-duration:${(1.8 + Math.random() * 1.6).toFixed(2)}s;animation-delay:${(Math.random() * .4).toFixed(2)}s;width:${6 + Math.random() * 6}px"></i>`).join('');
    document.body.append(conf); setTimeout(() => conf.remove(), 4200);
  }
  el.addEventListener('click', e => { if (e.target.closest('a')) { el.remove(); conf.remove(); } });
  $('#again').onclick = () => { el.remove(); conf.remove(); go('/send'); };
}

/* ---------------- 通知中心 ---------------- */
const NK = { compliment: ['sparkle', '#1877F2'], comment: ['comment', '#0EA5E9'], like: ['heart', '#F43F5E'], invite_accepted: ['userPlus', '#16A34A'] };
async function viewNotifs() {
  const tok = pageToken;
  frame('notifs', '通知', `<div class="card" id="nlist" style="overflow:hidden">${skeletonLines(5).replace(/<li/g, '<div style="padding:10px 14px"').replace(/<\/li>/g, '</div>')}</div>`,
    { headExtra: `<button class="btn btn-sm btn-ghost" id="readall" style="display:none">全部標為已讀</button>` });
  let r; try { r = await api('notifications'); } catch (e) { if (tok === pageToken) $('#nlist').outerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  ME.unread = r.unread; refreshBadges();
  const items = r.items;
  if (!items.length) { $('#nlist').outerHTML = `<div class="card empty">${emptyArt('relax')}<h3>還沒有通知</h3><p>有人送你棒、在你的棒留言或說讚，都會出現在這裡。</p><a class="btn btn-primary" href="send">先送一個棒給朋友</a></div>`; return; }
  const mob = $('.topbar .title') || null;
  const rb = $('#readall'); if (r.unread) rb.style.display = '';
  if (!matchMedia('(min-width: 768px)').matches && r.unread) $('#view').insertAdjacentHTML('afterbegin', `<div class="row" style="justify-content:space-between;margin:0 4px 10px"><span class="small muted">${r.unread} 則未讀</span><button class="link-btn small" id="readall2">全部標為已讀</button></div>`);
  const groups = [['今天', x => Date.now() / 1000 - x.ts < 86400], ['這週', x => Date.now() / 1000 - x.ts < 7 * 86400], ['更早', () => true]];
  const used = new Set(); let html = '';
  for (const [g, f] of groups) { const gi = items.filter(x => !used.has(x.id) && f(x)); gi.forEach(x => used.add(x.id)); if (gi.length) html += `<div class="section-title" style="margin:14px 16px 4px">${g}</div>` + gi.map(nrow).join(''); }
  $('#nlist').innerHTML = html;
  const markAll = async () => { try { await api('notifications/read', { all: 1 }); $$('.notif.unread').forEach(x => x.classList.remove('unread')); ME.unread = 0; refreshBadges(); rb.style.display = 'none'; $('#readall2')?.closest('.row').remove(); toast('全部標為已讀'); } catch (e) { toast(e.message, 'err'); } };
  rb.onclick = markAll; $('#readall2') && ($('#readall2').onclick = markAll);
  $('#nlist').onclick = async e => {
    const b = e.target.closest('.notif'); if (!b) return;
    const id = b.dataset.nid; const it = items.find(x => x.id === id);
    if (b.classList.contains('unread')) { b.classList.remove('unread'); ME.unread = Math.max(0, (ME.unread || 1) - 1); refreshBadges(); }
    api('notifications/read', { ids: [id], click: 1 }).catch(() => {});
    if (it.cid) go('/c/' + it.cid); else if (it.actor) go('/u/' + it.actor.uid);
  };
}
function nrow(n) {
  const k = NK[n.kind] || NK.compliment;
  const mini = n.kind === 'compliment' && n.cat ? `<span class="mini">${catIcon(n.cat, 22, 11)}</span>` : `<span class="mini mini-ico" style="background:${k[1]}">${ic(k[0])}</span>`;
  return `<button class="notif ${n.unread ? 'unread' : ''}" data-nid="${n.id}"><span class="who">${av(n.actor, 'av-48')}${mini}</span><span class="txt"><b>${esc(n.actor?.name || '有人')}</b> ${esc(n.body)}<div class="t">${ago(n.ts)}${n.platform ? ' · 也在 2009 平台通知' : ''}</div></span><span class="sr-only">${n.unread ? '未讀' : '已讀'}</span></button>`;
}
function refreshBadges() {
  const n = ME.unread || 0; const txt = n > 99 ? '99+' : n;
  $$('.tab .badge, .nav-badge, .nav-item .dot').forEach(x => x.remove());
  if (!n) return;
  const tab = $('.tab[href="notifications"]'); if (tab) tab.insertAdjacentHTML('beforeend', `<span class="badge num">${txt}</span>`);
  const ni = $('.nav-item[href="notifications"]'); if (ni) ni.insertAdjacentHTML('beforeend', `<span class="nav-badge num">${txt}</span><span class="dot"></span>`);
}
setInterval(async () => { if (!ME || document.hidden) return; try { const m = await api('me', undefined, { silent: true }); if (m.user) { const ch = m.unread !== ME.unread; ME = m; if (ch) refreshBadges(); } } catch (e) {} }, 30000);

/* ---------------- 個人頁 ---------------- */
function viewMe() { return viewProfile(ME.user.uid, true); }
function viewUser(m) { if (m[1] === ME.user.uid) { history.replaceState({}, '', location.pathname + '#/me'); return viewProfile(m[1], true); } return viewProfile(m[1], false); }
async function viewProfile(uid, mine) {
  const tok = pageToken;
  frame('me', mine ? '我的' : '個人頁', `<div class="card profile-card"><div class="cover" style="--h:210"></div><div class="profile-top"><div class="sk" style="width:88px;height:88px;border-radius:50%"></div><div class="sk" style="height:20px;width:50%;margin-top:14px"></div></div></div>`, { back: mine ? false : 'always' });
  let r; try { r = await api('profile?uid=' + uid); } catch (e) { if (tok === pageToken) $('#view').innerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  const u = r.user; remember(r.received); remember(r.sent);
  if (!mine) { const t = $('.topbar .title'); if (t) t.textContent = u.name; document.title = u.name + ' — 送棒'; }
  const joined = u.joined ? `${new Date(u.joined * 1000).getFullYear()} 年 ${new Date(u.joined * 1000).getMonth() + 1} 月加入` : '還沒加入送棒';
  const tabsState = { t: 'received' };
  $('#view').innerHTML = `<div class="card profile-card"><div class="cover" style="--h:${u.hue}"></div><div class="profile-top">
      <div class="row" style="align-items:flex-end;justify-content:space-between">${av(u, 'av-88')}
      ${mine ? '' : (r.isFriend ? `<a class="btn btn-primary" href="send?to=${u.uid}">${ic('sparkle', 'ico-sm')}送棒給 ${esc(u.first)}</a>` : '')}</div>
      <h1>${esc(u.name)}</h1><p class="muted small">${[u.city, joined].filter(Boolean).map(esc).join(' · ')}</p>
      <div class="stats"><div class="stat"><b>${r.counts.received}</b><span>收到的棒</span></div><div class="stat"><b>${r.counts.sent}</b><span>送出的棒</span></div><div class="stat"><b>${r.counts.likes}</b><span>獲得的讚</span></div></div></div></div>
    <div class="section-title">徽章</div>
    <div class="badges">${CATS.map(c => `<div class="badge-item ${r.badges[c.key] ? '' : 'zero'}" title="${esc(c.line)}">${catIcon(c.key, 40, 13)}<b>${esc(c.zh)}</b><span class="cnt">${r.badges[c.key] ? '×' + r.badges[c.key] : '還沒有'}</span></div>`).join('')}</div>
    <div class="row" style="margin:22px 0 12px"><div class="seg" role="group" aria-label="切換"><button aria-pressed="true" data-pt="received">收到的棒</button><button aria-pressed="false" data-pt="sent">送出的棒</button></div></div>
    <div class="feed" id="pfeed"></div>
    ${mine ? meMenu(r) : `<div class="section-title">在 2009 平台上看 <span class="tag">模擬</span></div><div class="card"><a class="list-row" href="${esc(r.platform.profile)}"><span class="menu-ico" style="background:#3b5998">${ic('monitor', 'ico-sm')}</span><div class="grow"><b>${esc(u.first)} 的 2009 個人檔案</b><div class="tiny muted">塗鴉牆與送棒方塊</div></div>${ic('chevR', 'chev ico-sm')}</a></div>`}`;
  const showTab = () => {
    const all = r[tabsState.t]; const list = tabsState.more ? all : all.slice(0, 5);
    $('#pfeed').innerHTML = list.length ? list.map(c => card(c)).join('') + (all.length > list.length ? `<button class="btn btn-secondary" id="pmore" style="align-self:center">顯示更多（共 ${tabsState.t === 'received' ? r.counts.received : r.counts.sent} 個${all.length < (tabsState.t === 'received' ? r.counts.received : r.counts.sent) ? `，顯示最近 ${all.length} 個` : ''}）</button>` : '') : `<div class="card empty">${emptyArt(tabsState.t === 'received' ? 'magic' : 'driven')}<h3>${tabsState.t === 'received' ? (mine ? '還沒收到棒' : `${esc(u.first)} 還沒收到棒`) : (mine ? '你還沒送出棒' : `${esc(u.first)} 還沒送出棒`)}</h3><p>${mine ? '送棒給朋友，他們也會想回送你一個。' : '當第一個稱讚他的人吧。'}</p>${!mine && r.isFriend ? `<a class="btn btn-primary" href="send?to=${u.uid}">送棒給 ${esc(u.first)}</a>` : (mine ? '<a class="btn btn-primary" href="send">送一個棒</a>' : '')}</div>`;
  };
  $('#pfeed').addEventListener('click', e => { if (e.target.closest('#pmore')) { tabsState.more = true; showTab(); } });
  $('.seg').onclick = e => { const b = e.target.closest('[data-pt]'); if (!b) return; tabsState.t = b.dataset.pt; tabsState.more = false; $$('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); showTab(); };
  showTab();
  if (mine) bindMeMenu();
}
function meMenu(r) {
  const L = ME.platformLinks; const perms = r.perms || [];
  const row = (href, icon, color, title, sub, ext) => `<li><a class="list-row" href="${esc(href)}" ${ext ? 'target="_blank" rel="noopener"' : ''}><span class="menu-ico" style="background:${color}">${ic(icon, 'ico-sm')}</span><div class="grow"><b>${title}</b>${sub ? `<div class="tiny muted">${sub}</div>` : ''}</div>${ic(ext ? 'external' : 'chevR', 'chev ico-sm')}</a></li>`;
  return `<div class="more-menu"><div class="section-title">更多</div><ul class="list card" style="overflow:hidden">
      ${row('friends', 'users', '#0EA5E9', '朋友', '搜尋朋友、邀請還沒加入的朋友')}
      ${row('leaders', 'trophy', '#F59E0B', '排行榜', '本週收到最多棒的朋友')}
      ${row('live', 'live', '#EF4444', '即時', '全站最新的棒與留言')}
      ${ME.dev ? row('insights', 'chart', '#7C3AED', 'Insights', '開發人員才看得到的數據') : ''}
      ${row('about', 'info', '#64748B', '關於送棒', '每個功能對應書中哪一章')}
</ul></div>
    <div class="section-title">在 2009 平台上看 <span class="tag">模擬</span></div><ul class="list card" style="overflow:hidden">
      ${row(L.wall, 'wall', '#3b5998', '我的塗鴉牆', 'feed.publishUserAction、stream.publish 貼到這裡')}
      ${row(L.boxes, 'monitor', '#3b5998', '我的送棒方塊', 'profile.setFBML 畫的方塊')}
      ${row(L.notifications, 'bell', '#3b5998', '2009 通知收件匣', 'notifications.send 送到這裡')}
      ${row(L.email, 'mail', '#3b5998', '2009 模擬信箱', 'notifications.sendEmail 寄到這裡')}</ul>
    <div class="section-title">資料</div><ul class="list card" style="overflow:hidden">
      <li><button class="list-row" data-me="reset"><span class="menu-ico" style="background:#F59E0B">${ic('bolt', 'ico-sm')}</span><div class="grow"><b>重設示範資料</b><div class="tiny muted">清掉這台裝置上的所有變更，回到 30 天的示範資料</div></div>${ic('chevR', 'chev ico-sm')}</button></li></ul>
    <div class="section-title">設定與隱私</div>
    <div class="card card-pad"><div class="perm" style="padding-top:0"><div class="pi">${ic('wall', 'ico-sm')}</div><div class="pt"><b>發佈到塗鴉牆</b><span>publish_stream</span></div><span class="tag ${perms.includes('publish_stream') ? 'green' : ''}">${perms.includes('publish_stream') ? '已允許' : '未允許'}</span></div>
      <div class="perm"><div class="pi">${ic('mail', 'ico-sm')}</div><div class="pt"><b>Email 通知</b><span>email</span></div><span class="tag ${perms.includes('email') ? 'green' : ''}">${perms.includes('email') ? '已允許' : '未允許'}</span></div>
      <button class="btn btn-secondary btn-block" style="margin-top:10px" data-me="reauth">重新設定權限</button></div>
    <div class="card" style="margin-top:14px;overflow:hidden"><button class="list-row" data-me="logout"><span class="menu-ico" style="background:#475569">${ic('logout', 'ico-sm')}</span><div class="grow"><b>登出</b><div class="tiny muted">auth.expireSession</div></div></button>
      <button class="list-row" data-me="revoke"><span class="menu-ico" style="background:var(--danger)">${ic('trash', 'ico-sm')}</span><div class="grow"><b style="color:var(--danger)">移除送棒</b><div class="tiny muted">撤銷授權（auth.revokeAuthorization），你送出的棒會保留</div></div></button></div>
    <p class="tiny faint" style="text-align:center;margin-top:18px">送棒 1.0 雲端版 · 資料只存在這台裝置 · 模擬平台，不是真的 Facebook</p>`;
}
function bindMeMenu() {
  $('#view').addEventListener('click', async e => {
    const b = e.target.closest('[data-me]'); if (!b) return;
    const a = b.dataset.me;
    if (a === 'logout') { busy(b, true); try { await api('logout', {}); } catch (x) {} ME = null; toast('已登出'); go('/', true); }
    else if (a === 'reauth') { viewConsent(ME.user.uid); }
    else if (a === 'reset') { confirmReset(); }
    else if (a === 'revoke') {
      const s = sheet('移除送棒？', `<p class="muted">會撤銷送棒對你 Facebook 帳號的授權（<code>auth.revokeAuthorization</code>），也會讓你登出。你送出與收到的棒會保留，之後重新授權就能繼續使用。</p>`,
        `<div style="display:grid;gap:8px"><button class="btn btn-danger btn-block" id="rv">移除送棒</button><button class="btn btn-ghost btn-block" data-close>取消</button></div>`);
      $('#rv', s).onclick = async ev => { busy(ev.currentTarget, true); try { await api('revoke', {}); closeSheet(); ME = null; toast('已移除送棒'); go('/', true); } catch (x) { busy(ev.currentTarget, false); toast(x.message, 'err'); } };
    }
  });
}

/* ---------------- 朋友＋邀請 ---------------- */
async function viewFriends() {
  const tok = pageToken; const qs = qsNow();
  const st = { f: qs.get('f') === 'invite' ? 'invite' : 'all', q: '', sel: new Set(), list: [] };
  frame('friends', '朋友', `<div class="search">${ic('search')}<label class="sr-only" for="fsq">搜尋朋友</label><input class="input" id="fsq" placeholder="搜尋朋友" autocomplete="off"></div>
    <div class="row" style="margin:12px 0"><div class="seg" role="group" aria-label="篩選">${[['all', '全部'], ['member', '已在用'], ['invite', '可邀請']].map(([k, l]) => `<button data-f="${k}" aria-pressed="${st.f === k}">${l}</button>`).join('')}</div><span class="grow"></span><span class="small faint num" id="fcount"></span></div>
    <div class="card" id="flist" style="overflow:hidden">${skeletonLines(6).replace(/<li/g, '<div style="padding:10px 14px"').replace(/<\/li>/g, '</div>')}</div><div id="invbar"></div>`, { back: true });
  let r; try { r = await api('friends'); } catch (e) { if (tok === pageToken) $('#flist').outerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  st.list = r.friends;
  const draw = () => {
    const q = st.q.toLowerCase();
    const list = st.list.filter(x => (!q || x.name.toLowerCase().includes(q)) && (st.f === 'all' || (st.f === 'member' ? x.member : !x.member)));
    $('#fcount').textContent = `${list.length} 位`;
    $('#flist').innerHTML = list.length ? `<ul class="list">${list.map(x => `<li class="list-row">${av(x, 'av-48')}<a class="grow" href="u/${x.uid}" style="color:var(--text);text-decoration:none"><div style="font-weight:700" class="ellipsis">${esc(x.name)}</div><div class="tiny faint">${x.member ? '已在用送棒' + (x.sentByMe ? ` · 你送過 ${x.sentByMe} 個棒` : '') : (x.invited === 'pending' ? '已邀請，等待回覆' : (x.invited === 'accepted' ? '已接受邀請' : '還沒加入送棒'))}</div></a>
      ${x.member ? `<a class="btn btn-sm btn-soft" href="send?to=${x.uid}">送棒</a>` : (x.invited === 'pending' ? '<span class="tag">已邀請</span>' : `<button class="btn btn-sm ${st.sel.has(x.uid) ? 'btn-primary' : 'btn-outline'}" data-inv="${x.uid}" aria-pressed="${st.sel.has(x.uid)}">${st.sel.has(x.uid) ? ic('check', 'ico-xs') + '已選' : '邀請'}</button>`)}</li>`).join('')}</ul>`
      : `<div class="empty">${emptyArt('friend')}<h3>${st.f === 'invite' ? '朋友都加入了' : '沒有符合的朋友'}</h3><p>${st.f === 'invite' ? '你的朋友都已經在用送棒了，太棒了！' : '換個關鍵字試試看。'}</p></div>`;
    $('#invbar').innerHTML = st.sel.size ? `<div class="send-bar"><button class="btn btn-primary btn-lg" id="invgo">${ic('userPlus', 'ico-sm')}邀請 ${st.sel.size} 位朋友</button></div>` : '';
    if (st.sel.size) $('#invgo').onclick = async ev => {
      busy(ev.currentTarget, true, '送出邀請…');
      try { const x = await api('invite', { uids: [...st.sel] }); st.list.forEach(p => { if (st.sel.has(p.uid)) p.invited = 'pending'; }); st.sel.clear(); draw(); toast(`已邀請 ${x.sent} 位朋友${x.notified ? '，他們會收到通知' : ''}`); }
      catch (e) { busy(ev.currentTarget, false); toast(e.message, 'err'); }
    };
  };
  $('#fsq').oninput = e => { st.q = e.target.value; draw(); };
  $('.seg').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; st.f = b.dataset.f; $$('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
  $('#flist').onclick = e => { const b = e.target.closest('[data-inv]'); if (!b) return; const u = b.dataset.inv; st.sel.has(u) ? st.sel.delete(u) : st.sel.add(u); draw(); };
  draw();
}

/* ---------------- 排行榜 ---------------- */
async function viewLeaders() {
  const st = { period: 'week' };
  frame('leaders', '排行榜', `<div class="row" style="margin-bottom:6px"><div class="seg" role="group" aria-label="期間">${[['week', '本週'], ['month', '本月'], ['all', '全部']].map(([k, l]) => `<button data-p="${k}" aria-pressed="${k === st.period}">${l}</button>`).join('')}</div></div><div id="lb"></div>`, { back: true });
  const load = async () => {
    const tok = pageToken;
    $('#lb').innerHTML = `<div class="podium">${[1, 2, 3].map(() => '<div class="pod"><div class="sk" style="width:48px;height:48px;border-radius:50%;margin:0 auto"></div><div class="sk" style="height:12px;width:60%;margin:12px auto 0"></div></div>').join('')}</div>`;
    let r; try { r = await api('leaders?period=' + st.period); } catch (e) { $('#lb').innerHTML = errorBox(e); return; }
    if (tok !== pageToken) return;
    if (!r.rows.length) { $('#lb').innerHTML = `<div class="card empty">${emptyArt('life')}<h3>這段期間還沒有人收到棒</h3><p>送一個棒，讓你的朋友登上排行榜。</p><a class="btn btn-primary" href="send">送棒</a></div>`; return; }
    const top = r.rows.slice(0, 3); const order = [top[1], top[0], top[2]];
    const medal = ['#F59E0B', '#94A3B8', '#D97706'];
    $('#lb').innerHTML = `<div class="podium">${order.map((x, i) => x ? `<a class="pod ${x === top[0] ? 'first' : ''}" href="u/${x.user.uid}" style="color:var(--text);text-decoration:none"><div class="medal" style="background:${medal[x.rank - 1] || '#94A3B8'}">${x.rank}</div>${av(x.user, x === top[0] ? 'av-56' : 'av-48')}<div class="nm ellipsis">${esc(x.user.first)}</div><div class="cnt">${x.n}</div><div class="unit">個棒</div></a>` : '<div></div>').join('')}</div>
      <ul class="list card" style="overflow:hidden">${r.rows.map(x => `<li><a class="list-row rank-row ${x.me ? 'me' : ''}" href="u/${x.user.uid}"><span class="rk">${x.rank}</span>${av(x.user, 'av-40')}<div class="grow"><div style="font-weight:700" class="ellipsis">${esc(x.user.name)}${x.me ? '（你）' : ''}</div><div class="tiny faint">${x.top ? '最常收到「' + esc(CAT[x.top].zh) + '」' : ''}</div></div>${x.top ? catIcon(x.top, 26, 8) : ''}<span class="n">${x.n}</span></a></li>`).join('')}</ul>
      <p class="tiny faint" style="margin:12px 4px">朋友名單與資料用一次 <code>fql.multiquery</code> 取得（#circle → #people），再配上送棒資料庫的收到數。</p>`;
  };
  $('.seg').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; st.period = b.dataset.p; $$('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); load(); };
  load();
}

/* ---------------- 即時 ---------------- */
async function viewLive() {
  const tok = pageToken; let since = 0; const seen = new Set();
  frame('live', '即時', `<div class="card card-pad" style="margin-bottom:14px"><div class="row" style="margin-bottom:10px"><span class="live-dot" aria-hidden="true"></span><b>正在發生</b><span class="small faint" id="online"></span></div>
      <form class="composer" id="lform">${av(ME.user, 'av-32')}<label class="sr-only" for="ltext">即時訊息</label><input class="input grow" id="ltext" maxlength="200" placeholder="跟大家說點什麼…" autocomplete="off"><button class="btn btn-primary btn-icon" aria-label="送出">${ic('send', 'ico-sm')}</button></form></div>
    <div class="card" id="lstream" style="overflow:hidden">${skeletonLines(5).replace(/<li/g, '<div style="padding:10px 14px"').replace(/<\/li>/g, '</div>')}</div>
    <p class="tiny faint" style="margin:12px 4px">每 4 秒自動更新。即時訊息用 2009 平台的留言盒（comments.add，xid = songbang_live）保存，概念來自書第 13 章的 Live Stream。</p>`, { back: true });
  const row = x => {
    let body;
    if (x.t === 'compliment') body = `<b>${esc(x.from.name)}</b> 送給 <b>${esc(x.to.name)}</b> 一個「${esc(x.catName)}」棒：${esc(x.text)}`;
    else if (x.t === 'comment') body = `<b>${esc(x.who.name)}</b> ${x.who.uid === x.to.uid ? '在自己收到的棒留言' : `在 ${esc(x.to.first)} 收到的棒留言`}：${esc(x.text)}`;
    else body = `<b>${esc(x.who.name)}</b>：${esc(x.text)}`;
    const lead = x.t === 'compliment' ? catIcon(x.cat, 36, 11) : av(x.who, 'av-36');
    return `<div class="live-item" data-lid="${x.id}">${lead}<div class="txt">${x.cid ? `<a href="c/${x.cid}" style="color:inherit;text-decoration:none">${body}</a>` : body}<div class="t">${x.t === 'msg' ? '即時訊息 · ' : (x.t === 'comment' ? '留言 · ' : '')}${ago(x.ts)}</div></div></div>`;
  };
  const poll = async (first) => {
    try {
      const r = await api('live' + (since ? '?since=' + since : ''), undefined, { silent: !first });
      if (tok !== pageToken) return;
      $('#online').textContent = `· ${r.online} 人在線上`;
      const fresh = r.items.filter(x => !seen.has(x.id));
      fresh.forEach(x => seen.add(x.id));
      if (r.items.length) since = Math.max(since, ...r.items.map(x => x.ts));
      const box = $('#lstream');
      if (first) box.innerHTML = fresh.length ? fresh.map(row).join('') : `<div class="empty"><h3>現在很安靜</h3><p>送個棒或發一則訊息，讓這裡熱鬧起來。</p></div>`;
      else if (fresh.length) { $('.empty', box)?.remove(); box.insertAdjacentHTML('afterbegin', fresh.map(row).join('')); fresh.forEach(x => $(`[data-lid="${x.id}"]`, box)?.classList.add('fresh')); }
    } catch (e) { if (first) $('#lstream').innerHTML = errorBox(e); }
  };
  await poll(true);
  timers.push(setInterval(() => { if (!document.hidden) poll(false); }, 4000));
  $('#lform').onsubmit = async e => {
    e.preventDefault(); const inp = $('#ltext'); const text = inp.value.trim(); if (!text) return;
    const btn = $('button', e.target); busy(btn, true);
    try { await api('live/post', { text }); inp.value = ''; await poll(false); } catch (err) { toast(err.message, 'err'); }
    busy(btn, false); inp.focus();
  };
}

/* ---------------- Insights（開發人員） ---------------- */
function lineChart(days, series, opts = {}) {
  const W = 380, H = 190, pl = 26, pr = 8, pt = 10, pb = 24; const n = days.length;
  const max = Math.max(4, ...series.flatMap(s => s.data)); const nice = Math.ceil(max / 4) * 4;
  const x = i => pl + (W - pl - pr) * i / (n - 1); const y = v => pt + (H - pt - pb) * (1 - v / nice);
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = nice * k / 4; g += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`; }
  days.forEach((d, i) => { if (i % 7 === 2 || i === n - 1) { const dt = new Date(d * 1000); g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${dt.getMonth() + 1}/${dt.getDate()}</text>`; } });
  series.forEach(s => {
    if (opts.bars && s.bars) { const bw = (W - pl - pr) / n * .62; s.data.forEach((v, i) => { g += `<rect x="${x(i) - bw / 2}" y="${y(v)}" width="${bw}" height="${Math.max(0, H - pb - y(v))}" rx="3" fill="${s.color}" opacity=".85"><title>${new Date(days[i] * 1000).getMonth() + 1}/${new Date(days[i] * 1000).getDate()}：${v}</title></rect>`; }); return; }
    const pts = s.data.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    g += `<polygon points="${x(0)},${H - pb} ${pts} ${x(n - 1)},${H - pb}" fill="${s.color}" opacity=".10"/><polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.data.forEach((v, i) => { g += `<circle cx="${x(i)}" cy="${y(v)}" r="${i === n - 1 ? 4 : 2.2}" fill="${s.color}"><title>${new Date(days[i] * 1000).getMonth() + 1}/${new Date(days[i] * 1000).getDate()}：${v}</title></circle>`; });
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || '')}">${g}</svg>`;
}
async function viewInsights() {
  const tok = pageToken;
  frame('insights', 'Insights', `<div class="kpis">${[1, 2, 3, 4].map(() => '<div class="kpi"><div class="sk" style="height:12px;width:60%"></div><div class="sk" style="height:26px;width:40%;margin-top:10px"></div></div>').join('')}</div>`, { back: true });
  if (!ME.dev) { $('#view').innerHTML = `<div class="card empty">${emptyArt('magic')}<h3>只有開發人員看得到</h3><p>Insights 只開放給送棒的開發人員（John Mercer、Casey Park，雲端版的虛構示範人物），就像書第 14 章的 Facebook Insights。</p></div>`; return; }
  let r; try { r = await api('insights'); } catch (e) { if (tok === pageToken) $('#view').innerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const d = r.demo; const ab = r.ab; const v1 = ab.v[1], v2 = ab.v[2];
  const maxCat = Math.max(1, ...r.cats.map(c => c.n)); const maxSrc = Math.max(1, ...r.sources.map(s => s.n));
  $('#view').innerHTML = `<div class="banner warn">${ic('info')}<div class="small"><b>含示範資料</b>：棒 ${pct(d.compliments[0], d.compliments[1])}%、活動紀錄 ${pct(d.events[0], d.events[1])}%、A/B 通知 ${pct(d.notifs[0], d.notifs[1])}%、邀請 ${pct(d.invites[0], d.invites[1])}% 來自內建的示範資料（<code>assets/seed.json</code>，虛構人物）；其餘是你在這台裝置上真的操作產生的。</div></div>
    <div class="kpis"><div class="kpi"><div class="l">今日活躍</div><div class="v">${r.kpi.dauToday}</div><div class="s">DAU</div></div><div class="kpi"><div class="l">7 日活躍</div><div class="v">${r.kpi.wau}</div><div class="s">WAU · 30 日 ${r.kpi.mau}</div></div>
      <div class="kpi"><div class="l">30 天送出</div><div class="v">${r.kpi.sends30}</div><div class="s">每位活躍用戶 ${r.kpi.perActive} 個</div></div><div class="kpi"><div class="l">用戶</div><div class="v">${r.kpi.members}</div><div class="s">黏著度 DAU/MAU ${r.kpi.stickiness}%</div></div></div>
    <div class="grid-2" style="margin-top:14px"><div class="card chart-card"><h3>每日活躍用戶</h3><div class="sub">最近 30 天 · 有任何動作（瀏覽、送棒、留言…）的用戶數</div>${lineChart(r.days, [{ data: r.dau, color: '#1877F2' }], { label: '每日活躍用戶' })}</div>
      <div class="card chart-card"><h3>每日送出的棒</h3><div class="sub">最近 30 天</div>${lineChart(r.days, [{ data: r.sends, color: '#7C3AED', bars: true }], { bars: true, label: '每日送出量' })}</div></div>
    <div class="grid-2" style="margin-top:14px"><div class="card chart-card"><h3>類別分佈</h3><div class="sub">最近 30 天，共 ${r.catTotal} 個</div><div class="bars-h" style="margin-top:12px">${r.cats.map(c => `<div class="bar-row"><span class="row" style="gap:8px">${catIcon(c.key, 22, 7)}${esc(c.name)}</span><div class="track"><div class="fill" style="width:${c.n / maxCat * 100}%;background:${c.c1}"></div></div><span class="val">${pct(c.n, r.catTotal)}%</span></div>`).join('')}</div></div>
      <div class="card chart-card"><h3>安裝來源</h3><div class="sub">用戶第一次授權時從哪裡來（書 R384 app_ref 的概念）</div><div class="bars-h" style="margin-top:12px">${r.sources.map(s => `<div class="bar-row"><span>${esc(s.name)}</span><div class="track"><div class="fill" style="width:${s.n / maxSrc * 100}%;background:#0EA5E9"></div></div><span class="val">${s.n}</span></div>`).join('')}</div></div></div>
    <div class="card chart-card" style="margin-top:14px"><h3>通知文案 A/B 測試</h3><div class="sub">收到棒的通知隨機指派兩種文案（書第 14 章 程式 14.1），點開通知算一次點擊</div>
      <div class="ab">${[1, 2].map(k => { const v = ab.v[k]; return `<div class="ab-v ${ab.winner === k && ab.sig ? 'win' : ''}">${ab.winner === k && ab.sig ? '<span class="crown">勝出</span>' : ''}<div class="lbl">文案 ${k === 1 ? 'A' : 'B'}</div><div class="copy">${esc(ab.copy[k])}</div><div class="rate">${(v.rate * 100).toFixed(1)}%</div><div class="det">${v.clicks} 次點擊 / ${v.sent} 則通知</div></div>`; }).join('')}</div>
      <div class="verdict ${ab.sig ? 'ok' : 'no'}">${ab.chi === null ? '資料還不夠，無法計算。' : `<b>${ab.sig ? `有顯著差異：文案 ${ab.winner === 1 ? 'A' : 'B'} 的點擊率比較高` : '還沒有顯著差異，需要更多資料'}</b><br>Pearson 卡方 χ² = ${ab.chi.toFixed(3)}，p ≈ ${ab.p.toFixed(4)}（自由度 1，臨界值 3.841，α = 0.05）${ab.minE !== null && ab.minE < 5 ? `<br>最小期望值 ${ab.minE.toFixed(2)} &lt; 5，卡方近似不可靠` : ''}`}</div>
      <div class="formula">書上的簡化算法（R385–R386）：N = 點擊總數 = ${ab.book.N}；D = (A 點擊 − B 點擊) ÷ 2 = ${ab.book.D}；D² = ${ab.book.D2}<br>${ab.book.sig ? `D² ＞ N → 有差異` : `D² ≤ N → 還不能下結論`}（這個算法假設兩組通知數差不多）</div></div>
    <div class="grid-2" style="margin-top:14px"><div class="card chart-card"><h3>k 因素</h3><div class="sub">最近 30 天的病毒式成長（書 R382）</div>
      <div class="row" style="margin-top:10px;align-items:flex-end"><div class="big-k">${r.k.k.toFixed(2)}</div><div class="small muted" style="padding-bottom:10px">${r.k.k >= 1 ? '大於 1：每位用戶平均帶進超過 1 位新用戶' : '小於 1：還需要其他管道帶進新用戶'}</div></div>
      <div class="formula">k = 平均每位用戶送出的邀請數 × 邀請接受率<br>  = (${r.k.invites} ÷ ${r.k.members}) × (${r.k.accepted} ÷ ${r.k.invites || 0})<br>  = ${r.k.perUser} × ${(r.k.accRate * 100).toFixed(1)}% = ${r.k.k.toFixed(2)}</div></div>
      <div class="card chart-card"><h3>平台 admin.getMetrics</h3><div class="sub">書 程式 14.2：模擬平台依 API 使用紀錄算出的數字（不含示範資料）</div>
      ${Array.isArray(r.platform) ? `<table class="tbl" style="margin-top:8px"><thead><tr><th>日期</th><th class="r">active_users</th><th class="r">api_calls</th></tr></thead><tbody>${r.platform.slice(-7).map(p => `<tr><td>${new Date(p.t * 1000).getMonth() + 1}/${new Date(p.t * 1000).getDate()}</td><td class="r">${p.active}</td><td class="r">${p.calls}</td></tr>`).join('')}</tbody></table>` : `<p class="small faint" style="margin-top:8px">${esc(r.platform?.error || '無資料')}</p>`}</div></div>`;
}

/* ---------------- 關於 ---------------- */
function viewAbout() {
  const F = [
    ['user', '#1877F2', '登入與授權同意', '第 6、13 章', 'auth.createToken → sim.approveToken（模擬捷徑）→ auth.getSession；登出 auth.expireSession；移除 auth.revokeAuthorization'],
    ['users', '#0EA5E9', '朋友清單、誰已在用送棒', '第 7、16 章', 'friends.get、friends.getAppUsers、fql.multiquery（friend＋user 表）'],
    ['sparkle', '#7C3AED', '送棒：選朋友、六種棒、寫理由', '第 6、7 章', 'friends.areFriends、users.isAppUser、users.hasAppPermission（一次 batch.run）'],
    ['wall', '#3b5998', '塗鴉牆記事', '第 9 章', 'feed.registerTemplateBundle（範本套組，失效自動重新登錄）、feed.publishUserAction；分享 stream.publish'],
    ['bell', '#F59E0B', '通知中心與 Email', '第 10 章', 'notifications.send、notifications.getList、notifications.markRead、notifications.sendEmail'],
    ['monitor', '#16A34A', '個人檔案的送棒方塊', '第 8 章', 'profile.setFBML（profile_main／profile）；到「我的 → 在 2009 平台上看」看方塊長什麼樣子'],
    ['userPlus', '#E11D48', '邀請還沒加入的朋友', '第 10、14 章', 'friends.getAppUsers 排除已加入者、notifications.send 送邀請、k 因素'],
    ['comment', '#0EA5E9', '讚、留言', '第 13 章', 'comments.add、comments.get、comments.remove（xid = songbang_<資料版本>_c<棒的 id>）'],
    ['live', '#EF4444', '即時串流', '第 13 章', '輪詢最新的棒與留言；即時訊息存在 comments.add（xid = songbang_live）'],
    ['trophy', '#F59E0B', '排行榜', '第 16 章', 'fql.multiquery（#circle → #people）＋送棒資料庫'],
    ['chart', '#7C3AED', 'Insights（開發人員）', '第 14 章', 'DAU、送出量、類別分佈、通知 A/B（卡方檢定）、k 因素、安裝來源、admin.getMetrics'],
    ['bolt', '#64748B', '每頁的 API 用量', '第 16 章', '頁尾「這頁呼叫平台 API N 次」：batch.run 把多個呼叫合成一次'],
  ];
  frame('about', '關於送棒', `<div class="card about-hero">${brand(72).replace('<svg ', '<svg style="margin:0 auto" ')}<h1>送棒 Compliments</h1>
      <p>《Facebook 程式開發經典》（John Maver、Cappy Popp 著，2009）全書的範例「送棒 Compliments」，把第 6–16 章教的能力整合成一個 2026 年風格的產品。</p>
      <div class="row wrap" style="justify-content:center;margin-top:16px;gap:8px"><a class="btn btn-primary" href="send">${ic('sparkle', 'ico-sm')}送一個棒</a><button class="btn btn-secondary" data-act="reset">${ic('bolt', 'ico-sm')}重設示範資料</button></div></div>
    <div class="banner warn" style="margin-top:14px">${ic('shield')}<div class="small"><b>雲端版：資料存在這支手機的瀏覽器，不會上傳。</b>這不是真的 Facebook：後端換成瀏覽器裡的「2009 年 Facebook 平台模擬」，帳號都是示範帳號、不需要密碼，也不連任何 Facebook 服務。書中的 REST API、FBML、通知、範本記事在真實世界都已停用。另有本機 PHP 版（Elaine 的 Mac 上），是《Facebook 程式開發經典》照書實作的學習地圖的一部分。</div></div>
    <div class="section-title">每個功能用到書中哪一章</div>
    <div class="card">${F.map(([i, c, t, ch, apiTxt]) => `<div class="feat"><span class="fi" style="background:${c}">${ic(i, 'ico-sm')}</span><div class="grow"><b>${t}</b><span class="ch">${ch}</span><div class="api">${esc(apiTxt)}</div></div></div>`).join('')}</div>
    <div class="section-title">架構</div>
    <div class="card card-pad small" style="line-height:1.75">雲端版是純靜態網站（GitHub Pages）：<code>server.js</code> 是搬進瀏覽器的「產品伺服器」（和本機版的 PHP 動作一一對應），<code>platform.js</code> 是瀏覽器裡的 2009 平台模擬，提供 users.getInfo、friends.get、feed.publishUserAction、stream.publish、notifications.send、profile.setFBML、comments.add、fql.multiquery、batch.run 等同名方法，所以「每頁 API 呼叫數」照樣算得出來。資料（棒、讚、留言、通知、邀請、A/B 指派、活動紀錄）存在這台裝置的 localStorage，目前約 <span id="kb">…</span> KB；加入主畫面後離線也能用。</div>
    <div class="section-title">資料</div><div class="card card-pad"><p class="small muted" style="margin:0 0 10px">想從頭再玩一次？重設會清掉這台裝置上的所有變更（送出的棒、留言、讚、邀請、登入狀態），回到 30 天的示範資料。</p><button class="btn btn-secondary btn-block" data-act="reset">${ic('bolt', 'ico-sm')}重設示範資料</button></div>`, { back: true });
  api('storage', undefined, { silent: true }).then(r => { const k = $('#kb'); if (k) k.textContent = r.kb; }).catch(() => {});
}

/* ---------------- 雲端版才有：分享連結、公開卡片頁、2009 平台檢視、重設示範資料 ---------------- */
// 資料只存在這台裝置，所以分享連結把卡片內容（名字、類別、理由、時間）一起放進 &d=，別人打開也看得到
const b64e = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0)));
function shareURL(c) {
  const d = b64e(JSON.stringify({ f: c.from.name, fu: c.from.uid, t: c.to.name, tu: c.to.uid, k: c.cat, r: c.reason, ts: c.ts }));
  return BASE + '?c=' + c.id + '&d=' + d;
}
function viewPublicCard(id, d) {
  document.title = '送棒 — 稱讚你的朋友';
  document.body.classList.add('share-body');
  let x = window.SBServer.shareData(id);
  let card = null;
  const pp = (name, uid) => { const parts = String(name).trim().split(/\s+/); return { uid, name, ini: ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase(), hue: (window.SBServer.person(uid) || {}).hue ?? 210 }; };
  if (d) { try { const j = JSON.parse(b64d(d)); if (CAT[j.k]) card = { from: pp(j.f, j.fu), to: pp(j.t, j.tu), cat: CAT[j.k], reason: j.r, ts: j.ts, likes: null, comments: [] }; } catch (e) {} }
  if (x && (!card || (x.r.reason === card.reason))) card = { from: x.from, to: x.to, cat: x.cat, reason: x.r.reason, ts: x.r.created, likes: x.likes, comments: x.comments };
  const home = location.pathname;
  if (!card) {
    app.innerHTML = `<main class="share-wrap"><div class="share-card empty-card" style="padding:40px 24px;text-align:center"><h1 style="font-size:22px">找不到這個棒</h1><p class="muted" style="margin:10px 0 18px">連結可能不完整，或這張卡片只存在送出它的那台裝置上。</p><a class="btn btn-primary" href="${home}">回到送棒</a></div></main>`;
    return;
  }
  const c = card.cat; const dt = new Date(card.ts * 1000);
  document.title = `${card.from.name} 送給 ${card.to.name} 一個「${c.zh}」棒 — 送棒`;
  app.innerHTML = `<header class="share-top"><a class="brand" href="${home}">${brand(28)}<span>送棒</span></a><a class="btn btn-sm btn-ghost" href="${home}?ref=share">${ME ? '回到送棒' : '登入'}</a></header>
    <main class="share-wrap"><article class="share-card" style="--c1:${c.c1};--c2:${c.c2}">
      <div class="share-hero"><div class="share-ico">${catIcon(c.key, 88, 26)}</div><div class="share-cat">${esc(c.zh)}</div><div class="share-en">${esc(c.en)}</div></div>
      <div class="share-body-inner"><div class="share-people">${av(card.from, 'av-48')}<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>${av(card.to, 'av-48')}</div>
        <p class="share-line"><b>${esc(card.from.name)}</b> 送給 <b>${esc(card.to.name)}</b></p>
        <blockquote class="share-quote">${esc(card.reason)}</blockquote>
        <p class="share-meta">${dt.getFullYear()} 年 ${dt.getMonth() + 1} 月 ${dt.getDate()} 日${card.likes != null ? ` · ${card.likes} 個讚 · ${card.comments.length} 則留言` : ''}</p>
        ${card.comments.length ? `<ul class="share-comments">${card.comments.map(m => `<li>${av(m.who, 'av-28')}<div class="bubble"><b>${esc(m.who.name)}</b> ${esc(m.text)}</div></li>`).join('')}</ul>` : ''}
      </div></article>
      <section class="share-cta"><h2>你也有想稱讚的人嗎？</h2><p>挑一位朋友、選一種棒、寫一句理由。三步驟，讓他知道你看見了他的好。</p>
        <a class="btn btn-primary btn-lg" href="${home}?ref=share">加入送棒，也送一個棒</a></section>
      <p class="share-foot">送棒是《Facebook 程式開發經典》範例 Compliments 的 2026 成品版，跑在模擬平台上，不是真的 Facebook。</p></main>`;
}

// 「2009 平台」上的樣子：塗鴉牆、送棒方塊（profile.setFBML）、通知收件匣、email 收件匣
function fbmlToSafe(html) {
  const named = String(html || '').replace(/<fb:name uid='(\d+)'([^>]*)\/>/g, (m, uid, rest) => { const p = window.SBServer.person(uid); if (!p) return '某人'; return esc(/firstnameonly='true'/.test(rest) ? p.first : p.name); });
  const doc = new DOMParser().parseFromString(`<div>${named}</div>`, 'text/html');
  const clean = node => {
    for (const el of [...node.children]) {
      if (!['DIV', 'SPAN', 'B', 'BR', 'A', 'BLOCKQUOTE', 'P'].includes(el.tagName)) { el.replaceWith(doc.createTextNode(el.textContent)); continue; }
      for (const at of [...el.attributes]) { if (at.name === 'style') continue; if (at.name === 'href' && /^#\//.test(at.value)) continue; el.removeAttribute(at.name); }
      clean(el);
    }
  };
  clean(doc.body.firstChild);
  return doc.body.firstChild.innerHTML;
}
async function viewPlatform() {
  const tok = pageToken; const qs = qsNow(); const tab = qs.get('tab') || 'wall'; const uid = qs.get('uid') || ME.user.uid;
  const tabs = [['wall', '塗鴉牆'], ['box', '送棒方塊'], ['notifications', '通知'], ['email', 'Email']];
  frame('me', '2009 平台', `<div class="banner" style="margin-bottom:12px">${ic('monitor')}<div class="small">這是瀏覽器裡的「2009 年 Facebook 平台」模擬：送棒用 REST 方法寫進去的東西都在這裡（雲端版沒有另外的平台網站）。</div></div>
    <div class="row" style="margin-bottom:12px"><div class="seg" role="group" aria-label="切換">${tabs.map(([k, l]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div></div><div id="pv">${skeletonLines(4)}</div>`, { back: 'always' });
  let r; try { r = await api('platform?uid=' + uid); } catch (e) { if (tok === pageToken) $('#pv').innerHTML = errorBox(e); return; }
  if (tok !== pageToken) return;
  const fbHead = sub => `<div class="fb09-head"><span class="fb09-logo">facebook</span><span class="fb09-sub">${esc(sub)}</span></div>`;
  const empty = t => `<div class="fb09-empty">${esc(t)}</div>`;
  const draw = t => {
    $$('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === t)));
    let body;
    if (t === 'wall') body = fbHead(`${r.user.name} 的塗鴉牆`) + (r.wall.length ? r.wall.map(s => `<div class="fb09-story">${av(s.actor, 'av-32')}<div class="grow"><div class="fb09-title">${s.kind === 'oneline' ? esc(s.title) : `<b>${esc(s.actor.name)}</b> ${esc(s.message || '')}`}</div>${s.kind === 'stream' ? `<div class="fb09-att"><b>${esc(s.title)}</b><div>${esc(s.body)}</div></div>` : ''}<div class="fb09-meta">${ago(s.ts)} · ${s.kind === 'oneline' ? 'feed.publishUserAction' : 'stream.publish'} · 透過 送棒</div></div></div>`).join('') : empty('塗鴉牆上還沒有送棒的記事。送一個棒，或在分享選單「分享到你的塗鴉牆」。'));
    else if (t === 'box') body = fbHead(`${r.user.name} 的送棒方塊（profile.setFBML）`) + (r.box ? `<div class="fb09-box"><div class="fb09-box-h">送棒 Compliments</div><div class="fb09-box-b">${fbmlToSafe(r.box)}</div></div>` : empty('還沒有送棒方塊。'));
    else if (t === 'notifications') body = fbHead('通知收件匣（notifications.send）') + (!r.isMe ? empty('只能看自己的通知。') : r.notifications.length ? r.notifications.map(n => `<div class="fb09-story ${n.unread ? 'fb09-unread' : ''}">${av(n.from, 'av-32')}<div class="grow"><div class="fb09-title"><b>${esc(n.from?.name || '')}</b> ${fbmlToSafe(n.html)}</div><div class="fb09-meta">${ago(n.ts)}${n.unread ? ' · 未讀' : ' · 已讀（notifications.markRead）'}</div></div></div>`).join('') : empty('還沒有平台通知。等朋友送你棒、留言或接受邀請。'));
    else body = fbHead('Email 收件匣（notifications.sendEmail）') + (!r.isMe ? empty('只能看自己的信箱。') : r.emails.length ? r.emails.map(m => `<div class="fb09-mail"><div class="fb09-title"><b>${esc(m.subject)}</b></div><pre>${esc(m.text)}</pre><div class="fb09-meta">${ago(m.ts)} · 寄件者：送棒 Compliments（模擬，不會真的寄出）</div></div>`).join('') : empty('信箱是空的。朋友送你棒時，如果你在授權時允許了 email，就會收到。'));
    $('#pv').innerHTML = `<div class="card fb09">${body}</div>`;
  };
  draw(tab);
  $('.seg').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; history.replaceState({}, '', location.pathname + '#/platform?tab=' + b.dataset.tab + (uid !== ME.user.uid ? '&uid=' + uid : '')); draw(b.dataset.tab); };
}
function confirmReset() {
  const s = sheet('重設示範資料？', `<p class="muted">會清掉這台裝置上的所有變更：你送出的棒、留言、讚、邀請、通知與登入狀態，回到 30 天的示範資料（時間會換算成最近 30 天）。這個動作不能復原。</p>`,
    `<div style="display:grid;gap:8px"><button class="btn btn-danger btn-block" id="rs">重設示範資料</button><button class="btn btn-ghost btn-block" data-close>取消</button></div>`);
  $('#rs', s).onclick = async ev => {
    busy(ev.currentTarget, true, '重設中…');
    try { await api('reset', {}); closeSheet(); ME = null; toast('已重設示範資料'); history.replaceState({}, '', location.pathname); render(); }
    catch (x) { busy(ev.currentTarget, false); toast(x.message, 'err'); }
  };
}

/* ---------------- 啟動 ---------------- */
render();
})();
