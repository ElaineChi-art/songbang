/* 送棒雲端版 — 「產品伺服器」搬進瀏覽器
 *
 * 本機 PHP 版的 apps/app/lib/actions.php：瀏覽器呼叫 /app/api/<動作>，伺服器再用書中的 PHP 客戶端函式庫
 * 呼叫模擬平台。雲端版把同一組動作改寫成 JavaScript，平台換成 platform.js（FB2009），
 * 回傳的 JSON 形狀完全一樣，所以前端畫面不用改；每頁的 API 呼叫數也照樣統計。
 */
(function () {
  'use strict';
  const FB = window.FB2009; const ST = window.SBStore;
  const now = () => Math.floor(Date.now() / 1000);
  const D = () => ST.state.prod;
  const DEVELOPERS = ['698700806', '714497440'];
  const TEST_ACCOUNTS = ['714497440', '698700806', '1161559271', ...Array.from({ length: 20 }, (_, i) => String(100000101 + i))];
  const BASE = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  // 公開卡片連結：資料只在這台裝置，所以把卡片內容一起放進 &d=（和前端 shareURL 相同格式）
  const b64e = str => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const cardURL = r => BASE() + '?c=' + r.id + '&d=' + b64e(JSON.stringify({ f: userRow(r.from)?.name, fu: r.from, t: userRow(r.to)?.name, tu: r.to, k: r.cat, r: r.reason, ts: r.created }));

  /* 書中 Compliments 的 6 種「棒」（書第 6–7 章；2009 年是 GIF 小圖，這裡改成 SVG 線條插畫） */
  const CATS = [
    { key: 'friend', zh: '好朋友', en: 'A Great Friend', c1: '#F43F5E', c2: '#FB923C', line: '永遠挺你的那種朋友', svg: '<path d="M24 39.5s-13.5-8.3-13.5-18.2A7.6 7.6 0 0 1 24 16.4a7.6 7.6 0 0 1 13.5 4.9c0 9.9-13.5 18.2-13.5 18.2z"/><path d="M36.5 8.5v5M34 11h5" />' },
    { key: 'life', zh: '充滿活力', en: 'Full of Life', c1: '#F59E0B', c2: '#F97316', line: '走到哪裡都帶著光', svg: '<circle cx="24" cy="24" r="7.5"/><path d="M24 6.5v4.5M24 37v4.5M6.5 24H11M37 24h4.5M11.6 11.6l3.2 3.2M33.2 33.2l3.2 3.2M11.6 36.4l3.2-3.2M33.2 14.8l3.2-3.2"/>' },
    { key: 'relax', zh: '讓人放鬆', en: 'Relaxing', c1: '#14B8A6', c2: '#0EA5E9', line: '待在旁邊就很安心', svg: '<path d="M28.5 9.5a14.5 14.5 0 1 0 10 24.6A12.2 12.2 0 0 1 28.5 9.5z"/><path d="M36 11.5v4M34 13.5h4M40.5 21v2.6M39.2 22.3h2.6"/>' },
    { key: 'cook', zh: '好廚藝', en: 'A Great Cook', c1: '#65A30D', c2: '#16A34A', line: '吃過一次就會想念', svg: '<path d="M15.5 29.5a7 7 0 0 1-.9-13.9A9.5 9.5 0 0 1 24 9.5a9.5 9.5 0 0 1 9.4 6.1 7 7 0 0 1-.9 13.9z"/><path d="M15.5 29.5V38h17v-8.5M15.5 33.5h17"/>' },
    { key: 'magic', zh: '有魔力', en: 'Magic', c1: '#8B5CF6', c2: '#D946EF', line: '總能讓事情變得不可思議', svg: '<path d="M11 37.5l17-17M25.5 23l2.5-2.5"/><path d="M33 7.5l1.7 4.3 4.3 1.7-4.3 1.7L33 19.5l-1.7-4.3-4.3-1.7 4.3-1.7z"/><path d="M17 10v4M15 12h4M38 27v4M36 29h4"/>' },
    { key: 'driven', zh: '有衝勁', en: 'Driven', c1: '#2563EB', c2: '#7C3AED', line: '想到就去做，做就做到好', svg: '<path d="M26.5 6.5L13 27h10l-2.5 14.5L35 20.5H25z"/>' },
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.key, c]));

  class UserError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
  const fail = (msg, status) => { throw new UserError(msg, status); };
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const strim = (s, n) => { const a = [...String(s)]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : String(s); };
  const len = s => [...String(s)].length;
  const nextId = t => (D().seq[t] = (D().seq[t] || 0) + 1);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- 共用 ---------------- */
  const fbApp = () => new FB.Client(null);
  const fbUser = key => new FB.Client(key);
  const sess = () => { const s = D().session; if (s && ST.state.plat.sessions[s.session_key]) return s; return null; };
  const needLogin = () => { const s = sess(); if (!s) fail('請先登入', 401); return s; };
  const userRow = uid => ST.state.plat.users.find(u => u.uid === String(uid));
  function person(uid) {
    const u = userRow(uid); if (!u) return null;
    const parts = u.name.trim().split(/\s+/);
    const ini = ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
    return { uid: u.uid, name: u.name, first: u.first_name || parts[0], ini, hue: u.hue };
  }
  const isDev = uid => DEVELOPERS.includes(String(uid));
  const isMember = uid => !!D().members[String(uid)];
  const event = (uid, kind, detail = '') => D().events.push({ id: nextId('events'), uid: String(uid), kind, detail: String(detail), created: now(), demo: 0 });
  const xid = id => 'songbang_' + D().epoch + '_c' + id;
  const comp = id => D().compliments.find(c => c.id === Number(id));
  const friendIds = s => { const k = 'friends:' + s.uid; const c = D().kv[k]; if (c && c.t > now() - 600) return c.ids; const ids = fbUser(s.session_key).call('friends.get', {}).map(String); D().kv[k] = { t: now(), ids }; return ids; };
  const hasPerm = (uid, p) => (D().members[String(uid)]?.perms || []).includes(p);

  /* 書第 9 章：範本套組；bundle id 存在產品資料；失效時自動重新登錄 */
  function registerBundle() {
    const id = fbApp().call('feed.registerTemplateBundle', {
      one_line_story_templates: ['{*actor*} 送給 {*target*} 一個「{*category*}」棒。'],
      short_story_templates: [{ template_title: '{*actor*} 送給 {*target*} 一個「{*category*}」棒', template_body: '「{*reason*}」 <a href="{*url*}">在送棒看這張卡片</a>' }],
      action_links: [{ text: '也送一個棒', href: '{*send_url*}' }] });
    D().kv.bundle_id = String(id); return String(id);
  }

  function complimentsOut(rows, viewer) {
    return rows.map(r => {
      const likes = D().likes.filter(l => l.cid === r.id);
      const cms = D().comments.filter(c => c.cid === r.id);
      const lc = cms.length ? cms.reduce((a, b) => (b.id > a.id ? b : a)) : null;
      const likers = [...likes].sort((a, b) => b.created - a.created).slice(0, 3).map(l => person(l.uid)?.first || '');
      return { id: String(r.id), from: person(r.from), to: person(r.to), cat: r.cat, catName: CAT[r.cat]?.zh || '', reason: r.reason, ts: r.created,
        likes: likes.length, liked: likes.some(l => l.uid === String(viewer)), likers, comments: cms.length,
        lastComment: lc ? { who: person(lc.uid), text: lc.text, ts: lc.created } : null, demo: !!r.demo };
    });
  }
  const byNew = (a, b) => b.created - a.created || b.id - a.id;

  /* 書第 8 章：個人檔案的送棒方塊（profile.setFBML） */
  function boxFBML(uid) {
    const rec = D().compliments.filter(c => c.to === String(uid)).sort(byNew);
    const cnt = {}; rec.forEach(c => { cnt[c.cat] = (cnt[c.cat] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const badge = top.length ? top.map(([k, n]) => CAT[k].zh + ' ×' + n).join('、') : '還沒有收到棒';
    const listH = rec.slice(0, 3).map(r => `<div style='padding:4px 0;border-top:1px solid #eee'><b>「${h(CAT[r.cat].zh)}」</b> 來自 <fb:name uid='${r.from}' /><br/><span style='color:#555'>${h(strim(r.reason, 60))}</span></div>`).join('');
    return `<div style='font-size:11px'><div style='font-size:13px;font-weight:bold;color:#3b5998'>收到 ${rec.length} 個棒</div><div style='color:#666'>${h(badge)}</div>${listH}<div style='padding-top:4px'><a href='#/send?to=${uid}&amp;ref=profile'>也送 <fb:name uid='${uid}' firstnameonly='true' /> 一個棒</a></div></div>`;
  }
  function updateBox(client, uid) { const f = boxFBML(uid); client.call('profile.setFBML', { uid, profile: f, profile_main: f }); }

  /* ====================================================================
   * 動作（和本機 PHP 版 actions.php 一一對應）
   * ==================================================================== */
  const A = {};

  A['accounts'] = () => {
    const info = fbApp().call('users.getInfo', { uids: TEST_ACCOUNTS, fields: ['name', 'first_name', 'sex', 'pic_square', 'current_location'] });
    return { accounts: info.map(u => ({ ...person(u.uid), city: u.current_location?.city || '', member: isMember(u.uid), dev: isDev(u.uid) })), _note: '示範帳號不需要密碼' };
  };
  A['login/preview'] = (a) => {
    const uid = String(a.uid); if (!TEST_ACCOUNTS.includes(uid)) fail('找不到這個示範帳號');
    const isApp = !!fbApp().call('users.isAppUser', { uid });
    const inv = D().invites.filter(i => i.to === uid && i.status === 'pending').sort((x, y) => y.created - x.created);
    return { user: person(uid), authorized: isApp, invites: inv.length, inviters: inv.slice(0, 3).map(i => person(i.from)?.name) };
  };
  A['login/approve'] = (a) => {
    const uid = String(a.uid); if (!TEST_ACCOUNTS.includes(uid)) fail('找不到這個示範帳號');
    const perms = (a.perms || []).filter(p => ['publish_stream', 'email'].includes(p));
    const ref = String(a.ref || 'direct').replace(/[^a-z_]/g, '') || 'direct';
    const c = fbApp();
    const token = c.call('auth.createToken', {});                                           // 書第 6 章
    c.call('sim.approveToken', { auth_token: token, uid, perms: perms.join(','), add_profile: 1 });   // 本機模擬捷徑（真實 Facebook 沒有）
    const s = c.call('auth.getSession', { auth_token: token });
    if (!s.session_key || String(s.uid) !== uid) fail('授權失敗，請再試一次', 500);
    if (D().session) { delete ST.state.plat.sessions[D().session.session_key]; }
    D().session = { uid, session_key: s.session_key, created: now() };
    const isNew = !isMember(uid);
    if (isNew) {
      const src = D().invites.some(i => i.to === uid && i.status === 'pending') && ref === 'direct' ? 'invite' : ref;
      D().members[uid] = { uid, joined: now(), source: src, perms, last_seen: now(), demo: 0 };
      event(uid, 'install', src);
    } else { Object.assign(D().members[uid], { perms, last_seen: now() }); }
    event(uid, 'login', ref);
    try { updateBox(fbUser(s.session_key), uid); } catch (e) {}
    return { ok: true, new: isNew };
  };
  A['logout'] = () => {
    const s = sess();
    if (s) { try { fbUser(s.session_key).call('auth.expireSession', {}); } catch (e) {} }
    D().session = null; return { ok: true };
  };
  A['revoke'] = () => {
    const s = needLogin();
    fbApp().call('auth.revokeAuthorization', { uid: s.uid });
    delete D().members[s.uid]; D().session = null; return { ok: true };
  };

  function feedRows(me, friends, before) {
    const circle = new Set([me, ...friends]);
    let rows = D().compliments.filter(c => (circle.has(c.from) || circle.has(c.to)) && (!before || c.id < before)).sort(byNew).slice(0, 11);
    let next = null; if (rows.length > 10) { rows.pop(); next = String(rows[rows.length - 1].id); }
    return { items: complimentsOut(rows, me), next };
  }
  A['home'] = (a) => {
    const s = needLogin(); const me = s.uid;
    // 書第 16 章：begin_batch／end_batch 把 3 個呼叫合成一次 batch.run
    const [friends, appUsers] = fbUser(s.session_key).batch([['friends.get', {}], ['friends.getAppUsers', {}], ['users.getInfo', { uids: [me], fields: ['name', 'first_name', 'sex', 'pic_square'] }]]);
    D().kv['friends:' + me] = { t: now(), ids: friends.map(String) };
    D().members[me] && (D().members[me].last_seen = now());
    event(me, 'view', 'home');
    const f = feedRows(me, friends.map(String), Number(a.before || 0));
    const inv = D().invites.filter(i => i.to === me && i.status === 'pending').sort((x, y) => y.created - x.created);
    const sug = shuffle(appUsers.map(String).filter(u => u !== me)).slice(0, 5);
    return { feed: f.items, next: f.next, invites: inv.map(i => ({ id: String(i.id), from: person(i.from), ts: i.created })),
      stats: { friends: friends.length, appFriends: appUsers.length, notJoined: friends.length - appUsers.length }, suggest: sug.map(person).filter(Boolean) };
  };
  A['feed'] = (a) => { const s = needLogin(); const f = feedRows(s.uid, friendIds(s), Number(a.before || 0)); return { feed: f.items, next: f.next }; };
  A['compliment'] = (a) => { const r = comp(a.id); if (!r) fail('找不到這個棒', 404); const s = sess(); return { item: complimentsOut([r], s ? s.uid : '0')[0] }; };

  // 書第 16 章 fql.multiquery：朋友＋資料＋是否已加入，一次取得
  A['friends'] = () => {
    const s = needLogin(); const me = s.uid;
    const q = { friends: 'SELECT uid2 FROM friend WHERE uid1 = ' + me, people: 'SELECT uid, name, first_name, sex, pic_square, is_app_user, current_location FROM user WHERE uid IN (SELECT uid2 FROM #friends)' };
    const res = fbUser(s.session_key).call('fql.multiquery', { queries: JSON.stringify(q) });
    const people = (res.find(x => x.name === 'people') || {}).fql_result_set || [];
    const sent = {}; D().invites.filter(i => i.from === me).forEach(i => { sent[i.to] = i.status; });
    const recv = {}; D().compliments.filter(c => c.from === me).forEach(c => { recv[c.to] = (recv[c.to] || 0) + 1; });
    const out = people.map(u => ({ ...person(u.uid), member: !!Number(u.is_app_user), city: u.current_location?.city || '', invited: sent[u.uid] || null, sentByMe: recv[u.uid] || 0 }));
    out.sort((x, y) => (y.member - x.member) || x.name.localeCompare(y.name));
    D().kv['friends:' + me] = { t: now(), ids: out.map(p => p.uid) };
    return { friends: out };
  };

  A['profile'] = (a) => {
    const s = needLogin(); const me = s.uid; const uid = String(a.uid || me);
    const [info, af, isApp] = fbUser(s.session_key).batch([['users.getInfo', { uids: [uid], fields: ['name', 'first_name', 'sex', 'current_location'] }], ['friends.areFriends', { uids1: [me], uids2: [uid] }], ['users.isAppUser', { uid }]]);
    if (!info || !info.length) fail('找不到這個人', 404);
    const recv = D().compliments.filter(c => c.to === uid).sort(byNew); const sent = D().compliments.filter(c => c.from === uid).sort(byNew);
    const badges = Object.fromEntries(CATS.map(c => [c.key, 0])); recv.forEach(c => { badges[c.cat]++; });
    const m = D().members[uid];
    event(me, 'view', 'profile');
    const recvIds = new Set(recv.map(c => c.id));
    return { user: { ...person(uid), city: info[0].current_location?.city || '', member: !!isApp, joined: m ? m.joined : null },
      isMe: uid === me, isFriend: uid !== me && !!af[0]?.are_friends,
      counts: { received: recv.length, sent: sent.length, likes: D().likes.filter(l => recvIds.has(l.cid)).length },
      badges, received: complimentsOut(recv.slice(0, 20), me), sent: complimentsOut(sent.slice(0, 20), me),
      perms: uid === me ? (D().members[me]?.perms || []) : null,
      platform: { profile: 'platform?tab=wall&uid=' + uid } };
  };

  const notifText = (v, zh, reason) => v === 1 ? `送給你一個「${zh}」棒：「${strim(reason, 40)}」` : `覺得你「${zh}」！點開看看寫了什麼 →`;
  function tryStep(fn) {
    try { const m = fn(); if (m && typeof m === 'object' && m.skip) return { ok: null, why: m.skip }; return m == null ? { ok: null } : { ok: true, msg: m }; }
    catch (e) { return { ok: false, msg: e.message }; }
  }

  // 送棒（書第 7 章表單、第 8 章設定方塊、第 9 章範本記事、第 10 章通知與 email、第 14 章 A/B）
  A['send'] = (a) => {
    const s = needLogin(); const me = s.uid; const to = String(a.to); const cat = String(a.cat || '');
    const reason = String(a.reason || '').replace(/\s+/g, ' ').trim();
    if (!CAT[cat]) fail('請選一種棒'); if (to === me) fail('不能送棒給自己喔');
    if (len(reason) < 2) fail('寫一句理由吧（至少 2 個字）'); if (len(reason) > 140) fail('理由最多 140 個字');
    const c = fbUser(s.session_key);
    const [af, toApp, toEmail] = c.batch([['friends.areFriends', { uids1: [me], uids2: [to] }], ['users.isAppUser', { uid: to }], ['users.hasAppPermission', { ext_perm: 'email', uid: to }]]);
    if (!af[0]?.are_friends) fail('只能送棒給朋友');
    const id = nextId('compliments');
    D().compliments.push({ id, from: me, to, cat, reason, created: now(), demo: 0 });
    event(me, 'send', cat);
    const url = cardURL(comp(id)); const zh = CAT[cat].zh; const steps = {};
    steps.feed = tryStep(() => {
      const data = { category: zh, reason, url, send_url: BASE() + '#/send?ref=feed' };
      const pub = bid => c.call('feed.publishUserAction', { template_bundle_id: bid, template_data: data, target_ids: [to], story_size: 1 });
      try { pub(D().kv.bundle_id || registerBundle()); }
      catch (e) { if (!/template bundle/i.test(e.message)) throw e; pub(registerBundle()); }
      return '已發佈到你的塗鴉牆';
    });
    steps.wall = tryStep(() => {
      if (!hasPerm(me, 'publish_stream')) return null;
      c.call('stream.publish', { message: '', attachment: { name: `送了一個「${zh}」棒`, href: url, caption: `{*actor*} 用送棒稱讚了 ${person(to).first}`, description: `「${reason}」` }, target_id: to });
      return '已貼到對方塗鴉牆';
    });
    const variant = Math.random() < 0.5 ? 1 : 2;
    const nid = nextId('notifs');
    const nrow = { id: nid, uid: to, kind: 'compliment', actor: me, cid: id, inv: null, body: notifText(variant, zh, reason), variant, created: now(), read: null, clicked: null, platform_nid: null, demo: 0 };
    D().notifs.push(nrow);
    steps.notify = tryStep(() => {
      const link = `#/c/${id}?sbn=${D().epoch}-${nid}&v=${variant}`;
      const fbml = variant === 1 ? `送給你一個「${h(zh)}」棒：<a href='${link}'>「${h(strim(reason, 40))}」</a>` : `覺得你「${h(zh)}」！<a href='${link}'>點開看看寫了什麼 →</a>`;
      const r = c.call('notifications.send', { to_ids: [to], notification: fbml, type: 'user_to_user' });
      if (!String(r).trim()) return { skip: '你今天送出的通知已達平台上限（每天 27 則）' };
      nrow.platform_nid = ST.state.plat.seq.notif; return '已通知對方';
    });
    steps.email = tryStep(() => {
      if (!toEmail || toEmail.error_code) return null;
      const from = person(me).name;
      const r = c.call('notifications.sendEmail', { recipients: [to], subject: `${from} 送給你一個「${zh}」棒`, text: `${from} 送給你一個「${zh}」棒：\n「${reason}」\n\n看看這張卡片：${url}` });
      return String(r).trim() ? '已寄 email 給對方' : { skip: '對方今天收到的送棒 email 已達平台上限' };
    });
    steps.profile = tryStep(() => { if (!toApp || toApp.error_code) return null; updateBox(c, to); return '已更新對方個人檔案的送棒方塊'; });
    return { item: complimentsOut([comp(id)], me)[0], steps };
  };

  A['like'] = (a) => {
    const s = needLogin(); const me = s.uid; const r = comp(a.id); if (!r) fail('找不到這個棒', 404);
    const i = D().likes.findIndex(l => l.cid === r.id && l.uid === me); let liked;
    if (i >= 0) { D().likes.splice(i, 1); liked = false; }
    else {
      D().likes.push({ cid: r.id, uid: me, created: now() }); liked = true; event(me, 'like', r.id);
      for (const u of new Set([r.to, r.from])) if (u !== me && !D().notifs.some(n => n.uid === u && n.kind === 'like' && n.actor === me && n.cid === r.id))
        D().notifs.push({ id: nextId('notifs'), uid: u, kind: 'like', actor: me, cid: r.id, inv: null, body: u === r.to ? '對你收到的棒說讚' : '對你送出的棒說讚', variant: null, created: now(), read: null, clicked: null, platform_nid: null, demo: 0 });
    }
    return { liked, likes: D().likes.filter(l => l.cid === r.id).length };
  };
  A['comments'] = (a) => {
    const s = sess(); const r = comp(a.id); if (!r) fail('找不到這個棒', 404);
    const plat = fbApp().call('comments.get', { xid: xid(r.id) }); const live = new Set(plat.map(p => p.id));
    const rows = D().comments.filter(c => c.cid === r.id && (!c.platform_id || live.has(c.platform_id))).sort((x, y) => x.created - y.created || x.id - y.id);
    return { comments: rows.map(c => ({ id: String(c.id), who: person(c.uid), text: c.text, ts: c.created, mine: !!s && c.uid === s.uid, source: c.platform_id ? 'comments.get' : '示範資料' })), xid: xid(r.id) };
  };
  A['comment'] = (a) => {
    const s = needLogin(); const me = s.uid; const r = comp(a.id); if (!r) fail('找不到這個棒', 404);
    const text = String(a.text || '').trim(); if (!text) fail('留言不能是空的'); if (len(text) > 300) fail('留言最多 300 個字');
    const c = fbUser(s.session_key);
    const pid = Number(c.call('comments.add', { xid: xid(r.id), text }));
    const id = nextId('comments');
    D().comments.push({ id, cid: r.id, uid: me, text, created: now(), platform_id: pid, demo: 0 });
    event(me, 'comment', r.id);
    for (const u of new Set([r.to, r.from])) {
      if (u === me) continue;
      const nid = nextId('notifs');
      D().notifs.push({ id: nid, uid: u, kind: 'comment', actor: me, cid: r.id, inv: null, body: (u === r.to ? '在你收到的棒留言：「' : '在你送出的棒留言：「') + strim(text, 40) + '」', variant: null, created: now(), read: null, clicked: null, platform_nid: null, demo: 0 });
      try { const ok = c.call('notifications.send', { to_ids: [u], notification: `在你的棒留言：<a href='#/c/${r.id}?sbn=${D().epoch}-${nid}'>「${h(strim(text, 40))}」</a>`, type: 'user_to_user' }); if (String(ok).trim()) D().notifs[D().notifs.length - 1].platform_nid = ST.state.plat.seq.notif; } catch (e) {}
    }
    return { comment: { id: String(id), who: person(me), text, ts: now(), mine: true, source: 'comments.add' }, count: D().comments.filter(x => x.cid === r.id).length };
  };
  A['comment/delete'] = (a) => {
    const s = needLogin(); const i = D().comments.findIndex(c => c.id === Number(a.cid));
    if (i < 0 || D().comments[i].uid !== s.uid) fail('只能刪除自己的留言', 403);
    const cm = D().comments[i];
    if (cm.platform_id) { try { fbApp().call('comments.remove', { xid: xid(cm.cid), comment_id: cm.platform_id }); } catch (e) {} }
    D().comments.splice(i, 1);
    return { ok: true, count: D().comments.filter(x => x.cid === cm.cid).length };
  };

  // 書第 10 章 notifications.getList／markRead（平台收件匣已讀 → 產品也標成已讀）
  A['notifications'] = () => {
    const s = needLogin(); const me = s.uid; let synced = true;
    try {
      const l = fbUser(s.session_key).call('notifications.getList', { include_read: 1 });
      for (const n of l.notifications) { if (n.is_unread) continue; const row = D().notifs.find(x => x.platform_nid === n.notification_id && x.uid === me); if (row && !row.read) row.read = now(); }
    } catch (e) { synced = false; }
    const rows = D().notifs.filter(n => n.uid === me).sort(byNew).slice(0, 60);
    return { items: rows.map(n => ({ id: String(n.id), kind: n.kind, actor: person(n.actor), body: n.body, cid: n.cid ? String(n.cid) : null, cat: n.cid ? comp(n.cid)?.cat || null : null,
      inviteId: n.inv ? String(n.inv) : null, ts: n.created, unread: !n.read, platform: !!n.platform_nid })), unread: D().notifs.filter(n => n.uid === me && !n.read).length, synced };
  };
  A['notifications/read'] = (a) => {
    const s = needLogin(); const me = s.uid; const ids = (a.ids || []).map(Number);
    const rows = a.all ? D().notifs.filter(n => n.uid === me && !n.read) : D().notifs.filter(n => n.uid === me && ids.includes(n.id));
    const pids = [];
    for (const r of rows) { r.read = r.read || now(); if (a.click) r.clicked = r.clicked || now(); if (r.platform_nid) pids.push(r.platform_nid); }
    if (a.click) event(me, 'notif_click', ids.join(','));
    let ok = null;
    if (pids.length) { try { fbUser(s.session_key).call('notifications.markRead', { notification_ids: pids.join(',') }); ok = true; } catch (e) { ok = false; } }
    return { ok: true, platformMarked: pids.length, platformOk: ok, unread: D().notifs.filter(n => n.uid === me && !n.read).length };
  };

  // 邀請（書第 10 章；第 14 章 k 因素）
  A['invite'] = (a) => {
    const s = needLogin(); const me = s.uid;
    const uids = [...new Set((a.uids || []).map(String))]; if (!uids.length) fail('請選擇要邀請的朋友'); if (uids.length > 20) fail('一次最多邀請 20 位');
    const c = fbUser(s.session_key); const app = c.call('friends.getAppUsers', {}).map(String); const friends = friendIds(s);
    let sent = 0, skipped = 0, notified = 0;
    for (const u of uids) {
      if (!friends.includes(u) || app.includes(u) || D().invites.some(i => i.from === me && i.to === u && i.status === 'pending')) { skipped++; continue; }
      const iid = nextId('invites'); D().invites.push({ id: iid, from: me, to: u, created: now(), status: 'pending', responded: null, demo: 0 }); sent++; event(me, 'invite', u);
      try { if (String(c.call('notifications.send', { to_ids: [u], notification: `邀請你一起用「送棒」稱讚朋友。<a href='?ref=invite&amp;inv=${iid}'>接受邀請</a>`, type: 'user_to_user' })).trim()) notified++; } catch (e) {}
    }
    return { sent, skipped, notified };
  };
  A['invite/respond'] = (a) => {
    const s = needLogin(); const me = s.uid; const inv = D().invites.find(i => i.id === Number(a.id) && i.to === me); if (!inv) fail('找不到這個邀請', 404);
    const accept = a.accept !== false; inv.status = accept ? 'accepted' : 'dismissed'; inv.responded = now();
    if (accept) {
      event(me, 'invite_accept', inv.from);
      const notify = i => { const nid = nextId('notifs'); D().notifs.push({ id: nid, uid: i.from, kind: 'invite_accepted', actor: me, cid: null, inv: i.id, body: '接受了你的邀請，加入送棒了！', variant: null, created: now(), read: null, clicked: null, platform_nid: null, demo: 0 }); return nid; };
      const nid = notify(inv);
      try { const ok = fbUser(s.session_key).call('notifications.send', { to_ids: [inv.from], notification: `接受了你的邀請，加入送棒了！<a href='#/u/${me}?sbn=${D().epoch}-${nid}'>送一個棒歡迎他</a>`, type: 'user_to_user' }); if (String(ok).trim()) D().notifs.find(n => n.id === nid).platform_nid = ST.state.plat.seq.notif; } catch (e) {}
      for (const o of D().invites.filter(i => i.to === me && i.status === 'pending')) { o.status = 'accepted'; o.responded = now(); notify(o); }
    }
    return { ok: true, from: person(inv.from) };
  };

  A['share'] = (a) => {
    const s = needLogin(); const me = s.uid; const r = comp(a.id); if (!r) fail('找不到這個棒', 404);
    const ch = String(a.channel || 'stream');
    if (ch !== 'stream') { D().shares.push({ id: nextId('shares'), cid: r.id, uid: me, channel: ch.replace(/[^a-z]/g, ''), created: now(), demo: 0 }); event(me, 'share', ch); return { ok: true }; }
    if (!hasPerm(me, 'publish_stream')) fail('你在授權時沒有允許「發佈到塗鴉牆」。到「我的 → 設定」重新授權就能分享。', 403);
    const post = fbUser(s.session_key).call('stream.publish', { message: String(a.message || '').trim(),
      attachment: { name: `${person(r.from).name} 送給 ${person(r.to).name} 一個「${CAT[r.cat].zh}」棒`, href: cardURL(r), caption: '來自 送棒 Compliments', description: `「${r.reason}」` } });
    D().shares.push({ id: nextId('shares'), cid: r.id, uid: me, channel: 'stream', created: now(), demo: 0 }); event(me, 'share', 'stream');
    return { ok: true, post_id: String(post) };
  };

  // 即時（書第 13 章 Live Stream 與留言盒的概念；即時訊息用 comments.add，xid = songbang_live）
  A['live'] = (a) => {
    const s = sess(); const since = Number(a.since || 0); const lim = since ? 50 : 30;
    const items = [];
    D().compliments.filter(c => c.created > since).forEach(r => items.push({ t: 'compliment', r, ts: r.created }));
    D().comments.filter(c => c.created > since).forEach(r => items.push({ t: 'comment', r, ts: r.created }));
    D().live.filter(c => c.created > since).forEach(r => items.push({ t: 'msg', r, ts: r.created }));
    items.sort((x, y) => y.ts - x.ts || y.r.id - x.r.id);
    const out = items.slice(0, lim).map(({ t, r, ts }) => {
      const o = { t, id: t + r.id, ts };
      if (t === 'compliment') Object.assign(o, { cid: String(r.id), from: person(r.from), to: person(r.to), cat: r.cat, catName: CAT[r.cat].zh, text: r.reason });
      else if (t === 'comment') { const c = comp(r.cid); Object.assign(o, { cid: String(r.cid), who: person(r.uid), to: person(c?.to), cat: c?.cat, text: r.text }); }
      else Object.assign(o, { who: person(r.uid), text: r.text });
      return o;
    });
    const online = new Set(D().events.filter(e => e.created > now() - 600).map(e => e.uid)).size;
    return { items: out, now: now(), online: Math.max(online, s ? 1 : 0) };
  };
  A['live/post'] = (a) => {
    const s = needLogin(); const text = String(a.text || '').trim(); if (!text) fail('訊息不能是空的'); if (len(text) > 200) fail('即時訊息最多 200 個字');
    const pid = fbUser(s.session_key).call('comments.add', { xid: 'songbang_live', text });
    D().live.push({ id: nextId('live'), uid: s.uid, text, created: now(), platform_id: pid, demo: 0 }); event(s.uid, 'live', '');
    return { ok: true };
  };

  // 排行榜（書第 16 章 fql.multiquery）
  A['leaders'] = (a) => {
    const s = needLogin(); const me = s.uid; const period = ['week', 'month', 'all'].includes(a.period) ? a.period : 'week';
    const since = { week: now() - 7 * 86400, month: now() - 30 * 86400, all: 0 }[period];
    const q = { circle: 'SELECT uid2 FROM friend WHERE uid1 = ' + me, people: 'SELECT uid, name, first_name, is_app_user FROM user WHERE uid IN (SELECT uid2 FROM #circle)' };
    const res = fbUser(s.session_key).call('fql.multiquery', { queries: JSON.stringify(q) });
    const ids = [...((res.find(x => x.name === 'people') || {}).fql_result_set || []).map(u => String(u.uid)), me];
    const counts = {}, cc = {};
    D().compliments.filter(c => ids.includes(c.to) && c.created >= since).forEach(c => { counts[c.to] = (counts[c.to] || 0) + 1; (cc[c.to] = cc[c.to] || {})[c.cat] = (cc[c.to][c.cat] || 0) + 1; });
    const rows = ids.filter(u => counts[u]).map(u => ({ user: person(u), n: counts[u], top: Object.entries(cc[u]).sort((x, y) => y[1] - x[1])[0][0], me: u === me }));
    rows.sort((x, y) => y.n - x.n || x.user.name.localeCompare(y.user.name));
    let rank = 0, prev = null; rows.forEach((r, i) => { if (r.n !== prev) { rank = i + 1; prev = r.n; } r.rank = rank; });
    return { rows: rows.slice(0, 30), period, fql: q };
  };

  // Insights（書第 14 章；只有開發人員看得到）
  function erfc(x) {
    const t = 1 / (1 + 0.5 * Math.abs(x));
    const y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? y : 2 - y;
  }
  A['insights'] = () => {
    const s = needLogin(); if (!isDev(s.uid)) fail('Insights 只有開發人員（John Mercer、Casey Park）看得到', 403);
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); const today0 = Math.floor(t0 / 1000);
    const days = Array.from({ length: 30 }, (_, i) => today0 - (29 - i) * 86400); const start = days[0];
    const seen = Array.from({ length: 30 }, () => new Set()); const sends = Array(30).fill(0);
    D().events.forEach(e => { const d = Math.floor((e.created - start) / 86400); if (d >= 0 && d < 30) seen[d].add(e.uid); });
    D().compliments.forEach(c => { const d = Math.floor((c.created - start) / 86400); if (d >= 0 && d < 30) sends[d]++; });
    const dau = seen.map(x => x.size);
    const cats = CATS.map(c => ({ key: c.key, name: c.zh, n: D().compliments.filter(x => x.cat === c.key && x.created >= start).length, c1: c.c1 })).sort((x, y) => y.n - x.n);
    const tot = cats.reduce((a, c) => a + c.n, 0);
    const ab = {}; [1, 2].forEach(v => { const r = D().notifs.filter(n => n.kind === 'compliment' && n.variant === v); const clk = r.filter(n => n.clicked).length; ab[v] = { sent: r.length, clicks: clk, rate: r.length ? clk / r.length : 0 }; });
    const A1 = ab[1].clicks, B1 = ab[1].sent - A1, C1 = ab[2].clicks, D1 = ab[2].sent - C1, N = A1 + B1 + C1 + D1;
    let chi = null, p = null, minE = null;
    if (N && (A1 + C1) && (B1 + D1) && ab[1].sent && ab[2].sent) {
      chi = N * (A1 * D1 - B1 * C1) ** 2 / ((A1 + B1) * (C1 + D1) * (A1 + C1) * (B1 + D1)); p = erfc(Math.sqrt(chi / 2));
      minE = Math.min((A1 + B1) * (A1 + C1), (A1 + B1) * (B1 + D1), (C1 + D1) * (A1 + C1), (C1 + D1) * (B1 + D1)) / N;
    }
    const bookN = A1 + C1, bookD = (A1 - C1) / 2;
    const members = Object.keys(D().members).length;
    const inv30 = D().invites.filter(i => i.created >= start); const acc = inv30.filter(i => i.status === 'accepted').length;
    const perUser = members ? inv30.length / members : 0; const accRate = inv30.length ? acc / inv30.length : 0;
    const srcNames = { direct: '直接開啟', invite: '朋友邀請', share: '分享連結', notification: '通知', feed: '塗鴉牆記事', profile: '個人檔案方塊', canvas: '2009 畫布頁', homescreen: '主畫面' };
    const sc = {}; Object.values(D().members).forEach(m => { sc[m.source] = (sc[m.source] || 0) + 1; });
    const sources = Object.entries(sc).sort((x, y) => y[1] - x[1]).map(([k, n]) => ({ key: k, name: srcNames[k] || k, n }));
    const wau = new Set(D().events.filter(e => e.created >= now() - 7 * 86400).map(e => e.uid)).size;
    const mau = new Set(D().events.filter(e => e.created >= start).map(e => e.uid)).size;
    const sends30 = sends.reduce((x, y) => x + y, 0);
    const dm = arr => [arr.filter(x => x.demo).length, arr.length];
    let plat;
    try { plat = fbApp().call('admin.getMetrics', { start_time: today0 - 6 * 86400, end_time: today0 + 86400, period: 86400, metrics: ['active_users', 'api_calls'] }).map(r => ({ t: r.end_time, active: r.active_users, calls: r.api_calls })); }
    catch (e) { plat = { error: e.message }; }
    return { days, dau, sends,
      kpi: { members, dauToday: dau[29], wau, mau, sends30, perActive: mau ? Math.round(sends30 / mau * 10) / 10 : 0, stickiness: mau ? Math.round(dau.reduce((x, y) => x + y, 0) / 30 / mau * 100) : 0 },
      cats, catTotal: tot,
      ab: { v: ab, chi, p, minE, sig: chi !== null && chi > 3.841, winner: ab[2].rate > ab[1].rate ? 2 : 1, book: { N: bookN, D: bookD, D2: bookD * bookD, sig: bookD * bookD > bookN },
        copy: { 1: '送給你一個「好朋友」棒：「理由…」', 2: '覺得你「好朋友」！點開看看寫了什麼 →' } },
      k: { invites: inv30.length, accepted: acc, members, inviters: new Set(inv30.map(i => i.from)).size, perUser: Math.round(perUser * 100) / 100, accRate: Math.round(accRate * 1000) / 1000, k: Math.round(perUser * accRate * 100) / 100 },
      sources, demo: { compliments: dm(D().compliments), events: dm(D().events), notifs: dm(D().notifs.filter(n => n.kind === 'compliment')), invites: dm(D().invites) }, platform: plat };
  };

  A['me'] = () => {
    const s = sess(); if (!s) return { user: null };
    const me = s.uid;
    return { user: person(me), dev: isDev(me), unread: D().notifs.filter(n => n.uid === me && !n.read).length,
      invites: D().invites.filter(i => i.to === me && i.status === 'pending').length, perms: D().members[me]?.perms || [],
      platformLinks: { wall: 'platform?tab=wall', boxes: 'platform?tab=box', notifications: 'platform?tab=notifications', email: 'platform?tab=email', home: 'platform?tab=wall', canvas: 'platform?tab=canvas' } };
  };
  A['people'] = () => {
    const s = needLogin(); const ids = friendIds(s);
    const recent = []; D().compliments.filter(c => c.from === s.uid).sort(byNew).forEach(c => { if (!recent.includes(c.to) && recent.length < 6) recent.push(c.to); });
    const out = ids.map(u => ({ ...person(u), member: isMember(u) })).filter(p => p.uid).sort((x, y) => x.name.localeCompare(y.name));
    return { people: out, recent: recent.filter(u => ids.includes(u)) };
  };

  // 雲端版才有：看「2009 平台」上的樣子（塗鴉牆、送棒方塊、通知收件匣、email 收件匣）
  A['platform'] = (a) => {
    const s = needLogin(); const uid = String(a.uid || s.uid); const P = ST.state.plat;
    const fbml = s.uid === uid ? (() => { try { return fbUser(s.session_key).call('profile.getFBML', { type: 2 }); } catch (e) { return ''; } })() : (P.apps[uid]?.profile_main || '');
    return { user: person(uid), isMe: uid === s.uid,
      wall: P.stories.filter(x => x.wall === uid).slice(0, 30).map(x => ({ id: x.id, actor: person(x.actor), kind: x.kind, title: x.title, body: x.body, message: x.message, ts: x.created })),
      box: fbml, notifications: uid === s.uid ? P.notifications.filter(n => n.recipient === uid).slice(0, 30).map(n => ({ id: n.id, from: person(n.sender), html: n.html, unread: !n.read, ts: n.created })) : [],
      emails: uid === s.uid ? P.emails.filter(e => e.recipient === uid).slice(0, 30).map(e => ({ id: e.id, subject: e.subject, text: e.text, ts: e.created })) : [] };
  };
  // 雲端版才有：重設示範資料
  A['reset'] = async () => { await ST.reset(); return { ok: true }; };
  A['storage'] = () => ({ kb: ST.sizeKB(), seededAt: D().seededAt, methods: FB.methods });

  /* ---------------- 入口：像 index.php 的路由，回傳 { status, body } ---------------- */
  async function handle(path, data) {
    const [name, qs] = path.split('?'); const args = Object.fromEntries(new URLSearchParams(qs || '')); Object.assign(args, data || {});
    FB.resetStats();
    let status = 200, body;
    try {
      const fn = A[name]; if (!fn) fail('沒有這個動作', 404);
      body = await fn(args);
    } catch (e) {
      if (e instanceof UserError) { status = e.status; body = { error: e.message }; }
      else if (e instanceof FB.FBError) { status = 502; body = { error: '模擬平台錯誤：' + e.message, code: e.code }; }
      else { status = 500; console.error(e); body = { error: '發生錯誤：' + e.message }; }
    }
    if (name !== 'reset') ST.save();
    const st = FB.stats;
    body._api = { http: st.http, methods: st.methods, batches: st.batches, batched: st.batched, ms: Math.round(st.ms), log: st.log.slice() };
    return { status, body: JSON.parse(JSON.stringify(body)) };
  }
  // 載入示範資料後：替每位已加入的用戶畫好送棒方塊（第 8 章），並記下 A/B 點擊
  function afterSeed() {
    const c = fbApp();
    for (const uid of Object.keys(D().members)) { try { updateBox(c, uid); } catch (e) {} }
  }
  function trackSbn(sbn) {
    const m = String(sbn || '').match(new RegExp('^' + D().epoch + '-(\\d+)$')); if (!m) return;
    const s = sess(); const row = D().notifs.find(n => n.id === Number(m[1])); if (!row || (s && s.uid !== row.uid)) return;
    row.clicked = row.clicked || now(); row.read = row.read || now(); ST.save();
  }
  function shareData(id) { const r = comp(id); if (!r) return null; return { r, from: person(r.from), to: person(r.to), cat: CAT[r.cat], likes: D().likes.filter(l => l.cid === r.id).length,
    comments: D().comments.filter(c => c.cid === r.id).sort((x, y) => x.created - y.created).slice(0, 6).map(c => ({ who: person(c.uid), text: c.text })) }; }

  window.SBServer = { handle, afterSeed, trackSbn, shareData, CATS, person, actions: Object.keys(A) };
})();
