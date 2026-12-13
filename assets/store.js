/* 送棒雲端版 — 資料存放
 * 全部資料（模擬平台＋送棒產品）存在這支手機瀏覽器的 localStorage，不會上傳到任何伺服器。
 * 第一次開啟時載入 assets/seed.json（示範資料；時間是「距今幾秒」，載入時換算成最近 30 天）。 */
(function () {
  'use strict';
  const KEY = 'songbang.data.v1';
  const now = () => Math.floor(Date.now() / 1000);
  const S = {
    APP_ID: '63560904120',
    state: null,
    async init() {
      try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw); if (j && j.v === 1) { S.state = j; return; } } } catch (e) {}
      await S.reset();
    },
    async reset() {
      const res = await fetch('assets/seed.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('示範資料載入失敗');
      S.state = S.fromSeed(await res.json());
      window.SBServer && window.SBServer.afterSeed();
      S.save();
    },
    fromSeed(d) {
      const base = now(); const t = x => (x == null ? null : base + x);
      const friends = {};
      for (const [a, b] of d.friends) { (friends[a] = friends[a] || []).push(b); (friends[b] = friends[b] || []).push(a); }
      const apps = {};
      for (const [uid, perms] of Object.entries(d.appUsers)) apps[uid] = { perms: String(perms).split(',').filter(Boolean), profile_fbml: '', profile_main: '', added: base, authorized: true };
      const maxId = a => a.reduce((m, x) => Math.max(m, x.id || 0), 0);
      const prod = {
        epoch: Math.random().toString(16).slice(2, 8), seededAt: base, session: null, kv: {},
        members: Object.fromEntries(d.members.map(m => [m.uid, { uid: m.uid, joined: t(m.joined), source: m.source, perms: m.perms ? m.perms.split(',') : [], last_seen: t(m.joined), demo: 1 }])),
        compliments: d.compliments.map(c => ({ ...c, created: t(c.created) })),
        likes: d.likes.map(l => ({ ...l, created: t(l.created) })),
        comments: d.comments.map(c => ({ ...c, created: t(c.created), platform_id: null })),
        notifs: d.notifs.map(n => ({ ...n, created: t(n.created), read: t(n.read), clicked: t(n.clicked), platform_nid: null })),
        invites: d.invites.map(i => ({ ...i, created: t(i.created), responded: t(i.responded) })),
        live: d.live.map(l => ({ ...l, created: t(l.created) })),
        events: d.events.map(([uid, kind, detail, c], i) => ({ id: i + 1, uid, kind, detail, created: t(c), demo: 1 })),
        shares: d.shares.map((s, i) => ({ id: i + 1, ...s, created: t(s.created) })),
      };
      prod.seq = { compliments: maxId(prod.compliments), comments: maxId(prod.comments), notifs: maxId(prod.notifs), invites: maxId(prod.invites), live: maxId(prod.live), events: prod.events.length, shares: prod.shares.length };
      const plat = { users: d.users, friends, apps, stories: [], notifications: [], emails: [], comments: [], bundles: {}, tokens: {}, sessions: {}, usage: [], seq: {} };
      return { v: 1, plat, prod };
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(S.state)); }
      catch (e) { console.warn('儲存失敗', e); }
    },
    sizeKB() { try { return Math.round((localStorage.getItem(KEY) || '').length / 1024); } catch (e) { return 0; } },
  };
  window.SBStore = S;
})();
