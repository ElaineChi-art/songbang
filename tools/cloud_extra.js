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
