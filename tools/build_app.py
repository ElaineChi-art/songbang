#!/usr/bin/env python3
"""從本機 PHP 版的前端（~/Projects/facebook-book/apps/app/assets/app.js、app.css）產生雲端版 assets/app.js、app.css。
兩版的畫面完全一樣；這裡只改「跟伺服器、網址、2009 平台連結」有關的地方（每一處都要剛好對到一次，不然就停下來）。
用法：/usr/bin/python3 tools/build_app.py"""
import os, re, sys
SRC = os.path.expanduser('~/Projects/facebook-book/apps/app/assets/')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = open(SRC + 'app.js', encoding='utf-8').read()
css = open(SRC + 'app.css', encoding='utf-8').read()


def rep(old, new, count=1):
    global js
    n = js.count(old)
    if n != count:
        sys.exit(f'對不到（{n} 次）：{old[:90]!r}')
    js = js.replace(old, new)


def rex(pat, new):
    global js
    js2, n = re.subn(pat, lambda m: new, js, flags=re.S)
    if n != 1:
        sys.exit(f'正規式對不到（{n} 次）：{pat[:90]!r}')
    js = js2


# 1. 檔頭
rep("""/* 送棒 — 前端（單頁應用程式，原生 JavaScript，不連外部 CDN）
 * 所有資料都走同一個來源的 /app/api/*（產品伺服器再用書中的 PHP 客戶端函式庫呼叫模擬平台 REST API）。 */""",
    """/* 送棒雲端版 — 前端（單頁應用程式，原生 JavaScript，不連外部 CDN）
 * 由 tools/build_app.py 從本機 PHP 版的 app.js 產生：畫面一樣，但 api() 改成呼叫瀏覽器內的 SBServer
 * （server.js：產品動作；platform.js：2009 Facebook 平台模擬），網址改成 #/路徑，資料存在這台裝置。 */""")

# 2. api()：改呼叫瀏覽器內的產品伺服器
rex(r"async function api\(path, data, opts = \{\}\) \{.*?\n\}\n", r"""async function api(path, data, opts = {}) {
  const method = data !== undefined ? 'POST' : 'GET';
  let res;
  try { res = await window.SBServer.handle(path, data); }
  catch (e) { const err = new Error('資料讀寫失敗：' + e.message); err.net = true; throw err; }
  const j = res.body;
  if (j._api && pageStats && !opts.silent) { const a = j._api; pageStats.req++; pageStats.http += a.http; pageStats.methods += a.methods; pageStats.batches += a.batches; pageStats.batched += a.batched; pageStats.ms += a.ms; pageStats.log.push(`${method} api/${path.split('?')[0]}` + (a.log.length ? '\n  ' + a.log.join('\n  ') : '\n  （只讀送棒自己的資料）')); renderDevbar(); }
  if (res.status >= 400) { const err = new Error(j.error || '發生錯誤'); err.status = res.status; if (res.status === 401) { ME = null; go('/', true); } throw err; }
  return j;
}
""")

# 3. 路由：#/路徑（GitHub Pages 是靜態網站，用 hash 路由，重新整理也不會 404）
rex(r"const curPath = \(\) => .*?\n\}\);\n", r"""const hashPath = () => { const h = location.hash.replace(/^#/, ''); return h.startsWith('/') ? h : '/'; };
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
""")

# 4. render()：?c=<id> 公開卡片頁、通知連結的 sbn 點擊紀錄、ref
rep("""  const qs = new URLSearchParams(location.search);
  if (qs.get('ref')) try { localStorage.setItem('sb_ref', qs.get('ref')); } catch (e) {}
  if (!ME) { viewLanding(); return; }""", """  const top = new URLSearchParams(location.search); const qs = qsNow();
  const ref = qs.get('ref') || top.get('ref'); if (ref) try { localStorage.setItem('sb_ref', ref); } catch (e) {}
  if (qs.get('sbn')) window.SBServer.trackSbn(qs.get('sbn'));
  if (top.get('c') && (!ME || top.get('view') === 'public')) { viewPublicCard(top.get('c'), top.get('d')); return; }
  if (top.get('c') && ME) { history.replaceState({}, '', location.pathname + '#/c/' + top.get('c')); }
  if (!ME) { viewLanding(); return; }""")

# 5. 分享：連結＝?c=<id>&d=<卡片內容>（資料只在這台裝置，所以把卡片內容一起放進連結，別人打開也看得到）
rep("const url = location.origin + '/app/c/' + id;", "const url = shareURL(c);")
rep('href="c/${id}?view=public" target="_blank" rel="noopener"', 'href="${esc(shareURL(c) + \'&view=public\')}" target="_blank" rel="noopener"')

# 6. 登入頁、同意頁的說明文字
rep("""    <p class="sim-note"><span class="sim-pill">${ic('shield', 'ico-xs')}本機模擬</span><br>不會連到真的 Facebook，也不需要密碼：<br>登入的是《Facebook 程式開發經典》模擬平台上的測試帳號。</p>
    <p class="sim-note" style="margin-top:10px"><a href="/">學習地圖（成果總覽）</a></p>""",
    """    <p class="sim-note"><span class="sim-pill">${ic('shield', 'ico-xs')}模擬平台</span><br>不會連到真的 Facebook，也不需要密碼：<br>登入的是虛構的示範帳號（模擬書中 2009 年的 Facebook 登入）。<br>資料只存在這台裝置的瀏覽器，不會上傳。</p>""")
rep('<button class="btn btn-fb" id="fbgo"><span class="f" aria-hidden="true">f</span>以 Facebook 帳號繼續</button>', '<button class="btn btn-fb" id="fbgo">${ic(\'user\')}選擇示範帳號登入</button>')
rep("""本機模擬平台上的帳號（不需要密碼）。""", """示範帳號（不需要密碼）。同一台裝置可以隨時切換，看看朋友收到的棒與邀請。""")
rep("""本機模擬的授權流程（書第 6、13 章）：<br>auth.createToken → sim.approveToken（本機捷徑）→ auth.getSession""",
    """模擬的授權流程（書第 6、13 章）：<br>auth.createToken → sim.approveToken（模擬捷徑）→ auth.getSession""")
rep("go(p === '/' || /^\\/(login)?$/.test(p) ? '/' : p + location.search, true);", "go(p === '/' || /^\\/(login)?$/.test(p) ? '/' : p + curSearch(), true);")

rep('/* ---------------- 登入（本機模擬）＋授權同意 ---------------- */', '/* ---------------- 登入（模擬平台）＋授權同意 ---------------- */')

# 7. 右欄：2009 平台連結改成 App 內的「2009 平台」檢視
rep("""在 2009 Facebook 上看 <span class="tag" style="margin-left:auto">電腦版</span></h3>""", """在 2009 平台上看 <span class="tag" style="margin-left:auto">模擬</span></h3>""")
rep("""[['wall', '我的塗鴉牆與送棒方塊'], ['home', '動態消息'], ['notifications', '通知收件匣'], ['canvas', '送棒的 2009 畫布頁']].map(([k, l]) => `<li><a class="row" style="min-height:34px" href="${esc(ME.platformLinks[k])}" target="_blank" rel="noopener">${l}${ic('external', 'ico-xs')}</a></li>`)""",
    """[['wall', '我的塗鴉牆'], ['boxes', '我的送棒方塊'], ['notifications', '通知收件匣'], ['email', 'Email 收件匣']].map(([k, l]) => `<li><a class="row" style="min-height:34px" href="${esc(ME.platformLinks[k])}">${l}${ic('chevR', 'ico-xs')}</a></li>`)""")
rep("""<p class="rail-foot"><a href="about">關於送棒</a> · <a href="/">學習地圖</a> · 本機模擬，不是真的 Facebook</p>""",
    """<p class="rail-foot"><a href="about">關於送棒</a> · 雲端版 · 模擬平台，不是真的 Facebook</p>""")

# 8. 讀網址參數
rep("const tok = pageToken; const qs = new URLSearchParams(location.search);", "const tok = pageToken; const qs = qsNow();")
rep("const qs = new URLSearchParams(location.search);", "const qs = qsNow();")
rep("""  pageToken++;
  pageStats""", """  pageToken++;
  document.body.classList.remove('share-body');
  pageStats""")
rep("history.replaceState({}, '', '/app/me');", "history.replaceState({}, '', location.pathname + '#/me');")

# 9. 別人的個人頁：2009 個人檔案 → App 內檢視
rep("""<div class="section-title">在 2009 Facebook 上看 <span class="tag">電腦版</span></div><div class="card"><a class="list-row" href="${esc(r.platform.profile)}" target="_blank" rel="noopener">""",
    """<div class="section-title">在 2009 平台上看 <span class="tag">模擬</span></div><div class="card"><a class="list-row" href="${esc(r.platform.profile)}">""")
rep("""塗鴉牆、送棒方塊與應用程式標籤頁</div></div>${ic('external', 'chev ico-sm')}""", """塗鴉牆與送棒方塊</div></div>${ic('chevR', 'chev ico-sm')}""")

# 10. 「我的」選單：學習地圖 → 重設示範資料；2009 連結 → App 內檢視
rep("""      ${row('/', 'map', '#16A34A', '學習地圖', '《Facebook 程式開發經典》成果總覽')}</ul></div>""", """</ul></div>""")
rep("""    <div class="section-title">在 2009 Facebook 上看 <span class="tag">電腦版</span></div><ul class="list card" style="overflow:hidden">
      ${row(L.wall, 'wall', '#3b5998', '我的塗鴉牆與送棒方塊', 'profile.setFBML 畫的方塊在這裡', true)}
      ${row(L.notifications, 'bell', '#3b5998', '2009 通知收件匣', 'notifications.send 送到這裡', true)}
      ${row(L.email, 'mail', '#3b5998', '2009 模擬信箱', 'notifications.sendEmail 寄到這裡', true)}
      ${row(L.canvas, 'globe', '#3b5998', '送棒的 2009 畫布頁', 'apps/songbang', true)}</ul>""",
    """    <div class="section-title">在 2009 平台上看 <span class="tag">模擬</span></div><ul class="list card" style="overflow:hidden">
      ${row(L.wall, 'wall', '#3b5998', '我的塗鴉牆', 'feed.publishUserAction、stream.publish 貼到這裡')}
      ${row(L.boxes, 'monitor', '#3b5998', '我的送棒方塊', 'profile.setFBML 畫的方塊')}
      ${row(L.notifications, 'bell', '#3b5998', '2009 通知收件匣', 'notifications.send 送到這裡')}
      ${row(L.email, 'mail', '#3b5998', '2009 模擬信箱', 'notifications.sendEmail 寄到這裡')}</ul>
    <div class="section-title">資料</div><ul class="list card" style="overflow:hidden">
      <li><button class="list-row" data-me="reset"><span class="menu-ico" style="background:#F59E0B">${ic('bolt', 'ico-sm')}</span><div class="grow"><b>重設示範資料</b><div class="tiny muted">清掉這台裝置上的所有變更，回到 30 天的示範資料</div></div>${ic('chevR', 'chev ico-sm')}</button></li></ul>""")
rep("""送棒 1.0 · 本機模擬，不是真的 Facebook""", """送棒 1.0 雲端版 · 資料只存在這台裝置 · 模擬平台，不是真的 Facebook""")
rep("""    else if (a === 'reauth') { viewConsent(ME.user.uid); }""", """    else if (a === 'reauth') { viewConsent(ME.user.uid); }
    else if (a === 'reset') { confirmReset(); }""")

# 11. 關於頁
rep("""['user', '#1877F2', '登入與授權同意', '第 6、13 章', 'auth.createToken → sim.approveToken（本機捷徑）→ auth.getSession；""",
    """['user', '#1877F2', '登入與授權同意', '第 6、13 章', 'auth.createToken → sim.approveToken（模擬捷徑）→ auth.getSession；""")
rex(r"""<div class="row wrap" style="justify-content:center;margin-top:16px;gap:8px"><a class="btn btn-primary" href="/">.*?</div></div>""",
    """<div class="row wrap" style="justify-content:center;margin-top:16px;gap:8px"><a class="btn btn-primary" href="send">${ic('sparkle', 'ico-sm')}送一個棒</a><button class="btn btn-secondary" data-act="reset">${ic('bolt', 'ico-sm')}重設示範資料</button></div></div>""")
rex(r"""<div class="banner warn" style="margin-top:14px">\$\{ic\('shield'\)\}<div class="small"><b>這是本機模擬，不是真的 Facebook。</b>.*?</div></div>""",
    """<div class="banner warn" style="margin-top:14px">${ic('shield')}<div class="small"><b>雲端版：資料存在這支手機的瀏覽器，不會上傳。</b>這不是真的 Facebook：後端換成瀏覽器裡的「2009 年 Facebook 平台模擬」，帳號都是示範帳號、不需要密碼，也不連任何 Facebook 服務。書中的 REST API、FBML、通知、範本記事在真實世界都已停用。本機 PHP 版是學習地圖：照《Facebook 程式開發經典》逐章實作，在作者自己的電腦上執行；這個雲端版是拿來用的版本。</div></div>""")
rex(r"""<div class="card card-pad small" style="line-height:1.75">瀏覽器只跟送棒的網址.*?</div>`, \{ back: true \}\);""",
    """<div class="card card-pad small" style="line-height:1.75">雲端版是純靜態網站（GitHub Pages）：<code>server.js</code> 是搬進瀏覽器的「產品伺服器」（和本機版的 PHP 動作一一對應），<code>platform.js</code> 是瀏覽器裡的 2009 平台模擬，提供 users.getInfo、friends.get、feed.publishUserAction、stream.publish、notifications.send、profile.setFBML、comments.add、fql.multiquery、batch.run 等同名方法，所以「每頁 API 呼叫數」照樣算得出來。資料（棒、讚、留言、通知、邀請、A/B 指派、活動紀錄）存在這台裝置的 localStorage，目前約 <span id="kb">…</span> KB；加入主畫面後離線也能用。</div>
    <div class="section-title">資料</div><div class="card card-pad"><p class="small muted" style="margin:0 0 10px">想從頭再玩一次？重設會清掉這台裝置上的所有變更（送出的棒、留言、讚、邀請、登入狀態），回到 30 天的示範資料。</p><button class="btn btn-secondary btn-block" data-act="reset">${ic('bolt', 'ico-sm')}重設示範資料</button></div>`, { back: true });
  api('storage', undefined, { silent: true }).then(r => { const k = $('#kb'); if (k) k.textContent = r.kb; }).catch(() => {});""")

rep("['monitor', '#16A34A', '個人檔案的送棒方塊與標籤頁', '第 8 章', 'profile.setFBML（profile_main／profile）、應用程式標籤頁 tab.php（FBML）'],",
    "['monitor', '#16A34A', '個人檔案的送棒方塊', '第 8 章', 'profile.setFBML（profile_main／profile）；到「我的 → 在 2009 平台上看」看方塊長什麼樣子'],")

# 12. 全域按鈕：data-act="reset"
rep("""  const b = e.target.closest('[data-act]'); if (!b) return;""", """  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'reset') { confirmReset(); return; }""")

# 13. 路由表加上「2009 平台」檢視
rep('title="tools/seed.php 產生的示範資料"', 'title="內建的示範資料（assets/seed.json）"')
rep('來自 <code>tools/seed.php</code> 產生的示範資料；其餘是真的在送棒裡操作產生的。', '來自內建的示範資料（<code>assets/seed.json</code>，虛構人物）；其餘是你在這台裝置上真的操作產生的。')
rep("sheet('選擇測試帳號'", "sheet('選擇示範帳號'")
rep('開發人員（John Maver、Cappy Popp）', '開發人員（John Mercer、Casey Park，雲端版的虛構示範人物）')
rep("""[/^\\/c\\/(\\d+)$/, viewDetail, 'home'],""", """[/^\\/c\\/(\\d+)$/, viewDetail, 'home'], [/^\\/platform$/, viewPlatform, 'me'],""")

# 14. 雲端版才有的畫面
EXTRA = open(os.path.join(ROOT, 'tools', 'cloud_extra.js'), encoding='utf-8').read()
rep("""/* ---------------- 啟動 ---------------- */
render();""", EXTRA + """
/* ---------------- 啟動 ---------------- */
render();""")

# 不應該再有本機網址
for bad in ('/app/', 'localhost', '127.0.0.1', '8960', '8961', '電腦版', '本機模擬'):
    if bad in js:
        i = js.index(bad)
        sys.exit(f'還有本機字樣 {bad!r}：…{js[max(0, i - 80):i + 60]}…')

open(os.path.join(ROOT, 'assets', 'app.js'), 'w', encoding='utf-8').write(js)
open(os.path.join(ROOT, 'assets', 'app.css'), 'w', encoding='utf-8').write(css + '\n' + open(os.path.join(ROOT, 'tools', 'cloud_extra.css'), encoding='utf-8').read())
print('app.js', len(js), 'app.css', len(css))
