/* 送棒雲端版 — 瀏覽器內的「2009 Facebook 平台」模擬
 *
 * 本機 PHP 版的送棒是呼叫跑在 Mac 上的模擬平台（localhost:8960 的 REST API）。雲端版沒有伺服器，
 * 所以把同一組 REST 方法做成瀏覽器裡的小模組：方法名稱、參數、回傳形狀和配額都照本機平台
 * （例如 users.getInfo、friends.get、feed.publishUserAction、notifications.send、profile.setFBML、
 * comments.add、fql.multiquery、batch.run），資料存在這支手機的瀏覽器（localStorage），不會上傳。
 *
 * 這不是真的 Facebook，也不連任何 Facebook 服務。
 */
(function () {
  'use strict';
  const now = () => Math.floor(Date.now() / 1000);

  class FBError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
  const fail = (code, msg) => { throw new FBError(code, msg); };
  const ERR = { 2: 'Service temporarily unavailable', 100: 'Invalid parameter', 102: 'Session key invalid or no longer valid',
    200: 'Permissions error', 250: 'Updating status requires the extended permission status_update', 341: 'Feed action request limit reached',
    601: 'Error while parsing FQL statement', 1: 'An unknown error occurred' };

  /* ---------------- 平台資料（存在 SBStore.state.plat） ---------------- */
  // users: [{uid,name,first_name,sex,city,hue}]  friends: {uid:[uid...]}  apps: {uid:{perms:[], profile_fbml, profile_main, added}}
  // stories, notifications, emails, comments, bundles, tokens, sessions, usage
  function P() { return window.SBStore.state.plat; }
  function seq(name) { const p = P(); p.seq[name] = (p.seq[name] || 0) + 1; return p.seq[name]; }
  const user = uid => P().users.find(u => u.uid === String(uid)) || null;
  const appUser = uid => P().apps[String(uid)] || null;
  const areFriends = (a, b) => (P().friends[String(a)] || []).includes(String(b));
  const hasPerm = (uid, perm) => { const au = appUser(uid); return !!au && au.perms.includes(perm); };
  const list = v => Array.isArray(v) ? v.map(String) : String(v ?? '').split(',').map(s => s.trim()).filter(Boolean);

  function needSession(ctx) { if (!ctx.uid) fail(102, ERR[102]); return ctx.uid; }
  const uidOrSession = (p, ctx, k = 'uid') => (p[k] ? String(p[k]) : needSession(ctx));

  /* ---------------- REST 方法 ---------------- */
  const M = {};

  // 書第 6 章：授權流程
  M['auth.createToken'] = () => { const t = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); P().tokens[t] = { created: now(), uid: null, used: false }; return t; };
  // 本機模擬捷徑（真實 Facebook 沒有）：代替「使用者在 Facebook 登入頁按允許」
  M['sim.approveToken'] = (p) => {
    const t = P().tokens[p.auth_token]; if (!t || t.used || now() - t.created > 600) fail(100, 'Invalid auth_token');
    const uid = String(p.uid); if (!user(uid)) fail(100, 'Invalid uid');
    const perms = ['auto_publish_recent_activity', ...list(p.perms).filter(x => ['publish_stream', 'email', 'offline_access', 'read_stream'].includes(x))];
    const au = P().apps[uid] || (P().apps[uid] = { perms: [], profile_fbml: '', profile_main: '', added: now() });
    au.perms = perms; au.authorized = true;
    t.uid = uid; return true;
  };
  M['auth.getSession'] = (p) => {
    const t = P().tokens[p.auth_token]; if (!t || !t.uid || t.used) fail(100, 'Invalid auth_token');
    t.used = true;
    const key = Math.random().toString(16).slice(2) + '-' + t.uid;
    P().sessions[key] = { uid: t.uid, created: now() };
    return { session_key: key, uid: t.uid, expires: 0 };
  };
  M['auth.expireSession'] = (p, ctx) => { needSession(ctx); delete P().sessions[ctx.session_key]; return true; };
  M['auth.revokeAuthorization'] = (p) => { const uid = String(p.uid); delete P().apps[uid]; for (const [k, s] of Object.entries(P().sessions)) if (s.uid === uid) delete P().sessions[k]; return true; };

  // 書第 7 章：用戶與朋友
  M['users.getInfo'] = (p) => list(p.uids).map(user).filter(Boolean).map(u => {
    const f = list(p.fields); const o = { uid: u.uid };
    for (const k of f) {
      if (k === 'current_location') o.current_location = u.city ? { city: u.city } : null;
      else if (k === 'is_app_user') o.is_app_user = appUser(u.uid) ? 1 : 0;
      else if (k === 'pic_square') o.pic_square = '';
      else if (k in u) o[k] = u[k];
    }
    return o;
  });
  M['users.isAppUser'] = (p, ctx) => !!appUser(uidOrSession(p, ctx));
  M['users.hasAppPermission'] = (p, ctx) => hasPerm(uidOrSession(p, ctx), p.ext_perm);
  M['friends.get'] = (p, ctx) => [...(P().friends[needSession(ctx)] || [])];
  M['friends.getAppUsers'] = (p, ctx) => (P().friends[needSession(ctx)] || []).filter(u => appUser(u));
  M['friends.areFriends'] = (p) => { const a = list(p.uids1), b = list(p.uids2); return a.map((x, i) => ({ uid1: x, uid2: b[i], are_friends: areFriends(x, b[i]) })); };

  // 書第 9 章：範本套組與塗鴉牆記事
  M['feed.registerTemplateBundle'] = (p) => { const id = String(Date.now()) + seq('bundle'); P().bundles[id] = { one: p.one_line_story_templates, short: p.short_story_templates, created: now() }; return id; };
  M['feed.publishUserAction'] = (p, ctx) => {
    const uid = needSession(ctx);
    const b = P().bundles[String(p.template_bundle_id)]; if (!b) fail(100, 'Invalid template bundle id');
    const today = P().stories.filter(s => s.actor === uid && s.kind === 'oneline' && s.created > now() - 86400).length;
    if (today >= 100) fail(341, ERR[341]);
    const data = typeof p.template_data === 'string' ? JSON.parse(p.template_data) : (p.template_data || {});
    const targets = list(p.target_ids);
    const fill = t => String(t).replace(/\{\*(\w+)\*\}/g, (m, k) => k === 'actor' ? user(uid).name : k === 'target' ? targets.map(x => user(x)?.name).join('、') : (data[k] ?? ''));
    const tpl = (Array.isArray(b.one) ? b.one[0] : b.one) || '';
    P().stories.unshift({ id: seq('story'), actor: uid, wall: uid, kind: 'oneline', title: fill(tpl), body: '', message: '', created: now() });
    return true;
  };
  // 書第 9 章譯者註：stream.publish（貼到自己或朋友的塗鴉牆，需要 publish_stream）
  M['stream.publish'] = (p, ctx) => {
    const uid = needSession(ctx);
    if (!hasPerm(uid, 'publish_stream')) fail(200, 'The user hasn\'t authorized the application to perform this action');
    const target = p.target_id ? String(p.target_id) : uid;
    if (target !== uid && !areFriends(uid, target)) fail(200, 'Permissions error');
    const att = typeof p.attachment === 'string' ? JSON.parse(p.attachment || '{}') : (p.attachment || {});
    const id = seq('story');
    P().stories.unshift({ id, actor: uid, wall: target, kind: 'stream', title: att.name || '', body: att.description || '', href: att.href || '', message: p.message || '', created: now() });
    return uid + '_' + id;
  };

  // 書第 10 章：通知與 email（配額照書：user_to_user 每人每天 27 則、email 每位收件人每天 8 封）
  M['notifications.send'] = (p, ctx) => {
    const sender = ctx.uid; const type = p.type || 'user_to_user';
    if (type === 'user_to_user') needSession(ctx);
    const used = P().notifications.filter(n => n.sender === sender && n.type === type && n.created > now() - 86400).length;
    const limit = type === 'user_to_user' ? 27 : 3;
    const ok = [];
    for (const to of list(p.to_ids)) {
      if (!user(to)) continue;
      if (type === 'user_to_user' && !areFriends(sender, to) && !appUser(to)) continue;
      if (used + ok.length >= limit) break;
      ok.push(to);
      P().notifications.unshift({ id: seq('notif'), sender, recipient: to, type, html: String(p.notification || ''), read: false, created: now() });
    }
    return ok.join(',');
  };
  M['notifications.getList'] = (p, ctx) => {
    const uid = needSession(ctx);
    const items = P().notifications.filter(n => n.recipient === uid && (p.include_read || !n.read)).slice(0, 50);
    return { notifications: items.map(n => ({ notification_id: n.id, sender_id: n.sender, app_id: window.SBStore.APP_ID, title_html: n.html, is_unread: n.read ? 0 : 1, created_time: n.created })) };
  };
  M['notifications.markRead'] = (p, ctx) => { const uid = needSession(ctx); const ids = list(p.notification_ids).map(Number); P().notifications.forEach(n => { if (n.recipient === uid && ids.includes(n.id)) n.read = true; }); return true; };
  M['notifications.sendEmail'] = (p) => {
    const ok = [];
    for (const to of list(p.recipients)) {
      if (!hasPerm(to, 'email')) continue;
      if (P().emails.filter(e => e.recipient === to && e.created > now() - 86400).length >= 8) continue;
      P().emails.unshift({ id: seq('email'), recipient: to, subject: String(p.subject || ''), text: String(p.text || ''), created: now() });
      ok.push(to);
    }
    return ok.join(',');
  };

  // 書第 8 章：個人檔案設定方塊
  M['profile.setFBML'] = (p, ctx) => {
    const uid = p.uid ? String(p.uid) : needSession(ctx); const au = appUser(uid); if (!au) fail(200, 'User has not added the application');
    if (p.profile != null) au.profile_fbml = String(p.profile);
    if (p.profile_main != null) au.profile_main = String(p.profile_main);
    return true;
  };
  M['profile.getFBML'] = (p, ctx) => { const au = appUser(uidOrSession(p, ctx)); if (!au) fail(200, 'User has not added the application'); return Number(p.type) === 2 ? au.profile_main : au.profile_fbml; };

  // 書第 13 章：留言盒
  M['comments.add'] = (p, ctx) => {
    const uid = needSession(ctx); if (!String(p.text || '').trim()) fail(100, 'Invalid parameter (text)');
    const id = seq('comment'); P().comments.push({ id, xid: String(p.xid), uid, text: String(p.text), created: now() }); return id;
  };
  M['comments.get'] = (p) => P().comments.filter(c => c.xid === String(p.xid)).map(c => ({ xid: c.xid, fromid: c.uid, time: c.created, text: c.text, id: c.id }));
  M['comments.remove'] = (p) => { const i = P().comments.findIndex(c => c.xid === String(p.xid) && c.id === Number(p.comment_id)); if (i < 0) fail(100, 'Invalid comment id'); P().comments.splice(i, 1); return true; };

  // 書第 16 章：FQL（支援送棒會用到的寫法：friend 表、user 表、IN 子查詢與 #參照）
  function fql(query, ctx, named = {}) {
    const q = String(query).trim().replace(/\s+/g, ' ');
    const m = q.match(/^SELECT (.+?) FROM (\w+) WHERE (.+)$/i); if (!m) fail(601, ERR[601] + ': ' + q);
    const fields = m[1].split(',').map(s => s.trim()); const table = m[2].toLowerCase(); const where = m[3];
    let rows;
    if (table === 'friend') {
      const w = where.match(/^uid1 = (\d+)$/i); if (!w) fail(601, ERR[601]);
      if (w[1] !== ctx.uid) fail(200, 'Can only query your own friends');
      rows = (P().friends[w[1]] || []).map(u => ({ uid1: w[1], uid2: u }));
    } else if (table === 'user') {
      let ids;
      const sub = where.match(/^uid IN \(SELECT (\w+) FROM #(\w+)\)$/i);
      const lst = where.match(/^uid IN \(([\d, ]+)\)$/i); const eq = where.match(/^uid = (\d+)$/i);
      if (sub) { const src = named[sub[2]]; if (!src) fail(601, ERR[601] + ': #' + sub[2]); ids = src.map(r => String(r[sub[1]])); }
      else if (lst) ids = lst[1].split(',').map(s => s.trim());
      else if (eq) ids = [eq[1]];
      else fail(601, ERR[601]);
      rows = ids.map(user).filter(Boolean).map(u => ({ ...u, is_app_user: appUser(u.uid) ? 1 : 0, current_location: u.city ? { city: u.city } : null, pic_square: '' }));
    } else fail(601, ERR[601] + ': table ' + table);
    return rows.map(r => Object.fromEntries(fields.map(f => [f, r[f] ?? null])));
  }
  M['fql.query'] = (p, ctx) => fql(p.query, ctx);
  M['fql.multiquery'] = (p, ctx) => {
    const qs = typeof p.queries === 'string' ? JSON.parse(p.queries) : p.queries; const named = {}; const out = [];
    for (const [name, q] of Object.entries(qs)) { named[name] = fql(q, ctx, named); out.push({ name, fql_result_set: named[name] }); }
    return out;
  };

  // 書第 14 章：admin.getMetrics（依平台的 API 使用紀錄計算 active_users、api_calls）
  M['admin.getMetrics'] = (p) => {
    const start = Number(p.start_time), end = Number(p.end_time), period = Number(p.period) || 86400; const out = [];
    for (let t = start; t + period <= end + 1; t += period) {
      const u = P().usage.filter(x => x[1] >= t && x[1] < t + period);
      out.push({ end_time: t + period, active_users: new Set(u.filter(x => x[0]).map(x => x[0])).size, api_calls: u.length });
    }
    return out;
  };

  /* ---------------- 呼叫入口（像 restserver.php） ---------------- */
  function dispatch(method, params, session_key) {
    const name = method.replace(/^facebook\./, '');
    const fn = M[name]; if (!fn) fail(3, 'Unknown method: ' + name);
    let uid = null;
    if (session_key) { const s = P().sessions[session_key]; if (!s) fail(102, ERR[102]); uid = s.uid; }
    const ctx = { uid, session_key };
    const u = P().usage; u.push([uid, now(), name]); if (u.length > 3000) u.splice(0, u.length - 3000);
    return fn(params || {}, ctx);
  }
  M['batch.run'] = () => fail(100, 'batch.run 請用客戶端的 batch()');

  /* ---------------- 客戶端（對應書中的 FacebookRestClient，加上呼叫次數統計） ---------------- */
  const stats = { http: 0, methods: 0, batches: 0, batched: 0, ms: 0, log: [] };
  function resetStats() { Object.assign(stats, { http: 0, methods: 0, batches: 0, batched: 0, ms: 0, log: [] }); }
  class Client {
    constructor(session_key = null) { this.session_key = session_key; }
    call(method, params) {
      const t = performance.now();
      stats.http++; stats.methods++; stats.log.push(method);
      try { return dispatch(method, params, this.session_key); }
      finally { stats.ms += performance.now() - t; }
    }
    // 書第 16 章 begin_batch／end_batch：多個方法合成一次 batch.run 呼叫
    batch(calls) {
      const t = performance.now();
      stats.http++; stats.batches++; stats.log.push('batch.run（書第 16 章：以下合成一次 HTTP 呼叫）');
      try {
        return calls.map(([method, params]) => {
          stats.batched++; stats.log.push('  └ ' + method);
          try { return dispatch(method, params, this.session_key); } catch (e) { return { error_code: e.code || 1, error_msg: e.message }; }
        });
      } finally { stats.ms += performance.now() - t; }
    }
  }

  window.FB2009 = { Client, FBError, stats, resetStats, methods: Object.keys(M).sort() };
})();
