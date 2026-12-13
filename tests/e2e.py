#!/usr/bin/env python3
"""
送棒雲端版 — 端到端測試（可重跑）。

用法：
  ~/Projects/cv-book/.venv/bin/python tests/e2e.py                                   # 測線上 https://elainechi-art.github.io/songbang/
  ~/Projects/cv-book/.venv/bin/python tests/e2e.py http://127.0.0.1:8977/            # 測本機預覽
  加 --quick 只跑桌機 Chromium。

每個組合（iPhone 13 Chromium、iPhone 13 WebKit、桌機 Chromium）都是一台「全新的裝置」，完整走一次：
  登入（選示範帳號 → 授權同意）→ 動態牆與載入更多 → 送棒全流程（確認瀏覽器內 2009 平台真的有：塗鴉牆記事、
  對方塗鴉牆、通知、email、送棒方塊）→ 卡片頁讚、留言 → 分享（複製連結、分享到塗鴉牆）→ 留言抽屜 →
  朋友、排行榜、我的、別人的個人頁、關於、Insights、2009 平台檢視 → 即時訊息 → 邀請朋友 →
  登出並切換成 Daniel：看到通知、點了標為已讀（平台 markRead 同步）、看不到 Insights、2009 平台上看得到塗鴉牆／方塊／email →
  切換成被邀請的朋友：接受邀請 → 切回 John：收到「接受了你的邀請」→ 離線重開仍可用 →
  別的裝置打開分享連結（公開卡片頁）→ 重設示範資料。
規則：console 錯誤、頁面例外、HTTP 4xx/5xx 都算失敗。截圖存在 tests/_shots/（不 push）。
"""
import glob, json, os, sys, time
from playwright.sync_api import sync_playwright, expect

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, '_shots'); os.makedirs(SHOTS, exist_ok=True)
args = [a for a in sys.argv[1:] if not a.startswith('--')]
BASE = args[0] if args else 'https://elainechi-art.github.io/songbang/'
if not BASE.endswith('/'): BASE += '/'
JOHN, DANIEL = '698700806', '100000104'
OUTSIDERS = ['100000114', '100000120', '100000118']
results = []


def check(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('  PASS ' if cond else '  FAIL ') + name + (f' — {detail}' if detail and not cond else ''), flush=True)
    return bool(cond)


def chromium_exe():
    c = sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell')))
    return c[-1] if c else None


class Watch:
    def __init__(self, page):
        self.errs = []
        page.on('console', lambda m: self.errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: self.errs.append(f'pageerror: {e}'))
        page.on('response', lambda r: self.errs.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)


def shot(page, run, name):
    page.wait_for_timeout(400)
    path = os.path.join(SHOTS, f'{run}_{name}.png')
    try: page.screenshot(path=path, timeout=30000)
    except Exception: page.screenshot(path=path, timeout=30000, animations='disabled')


def plat(page, expr):
    """讀瀏覽器內 2009 平台的資料（等同本機版用 REST／平台資料庫驗證）。"""
    return page.evaluate(f'(() => {{ const P = window.SBStore.state.plat, D = window.SBStore.state.prod; return {expr}; }})()')


def login(page, uid, run=None, tag='', shots=False):
    page.goto(BASE + '#/')
    page.locator('#fbgo').wait_for()
    if shots: shot(page, run, 'landing')
    page.click('#fbgo')
    page.locator(f'.acct[data-uid="{uid}"]').wait_for()
    if shots: shot(page, run, 'accounts')
    page.click(f'.acct[data-uid="{uid}"]')
    page.locator('#allow').wait_for()
    if shots: shot(page, run, 'consent' + tag)
    page.click('#allow')
    page.locator('nav.tabbar').wait_for(state='attached')
    page.wait_for_function('document.querySelector("#feed .cc, #feed .empty")')


def logout(page):
    page.goto(BASE + '#/me')
    page.locator('[data-me="logout"]').click()
    page.locator('#fbgo').wait_for()


def run_suite(p, run, btype, device):
    print(f'\n=== {run}：{btype}，{device.get("viewport")}，{BASE}', flush=True)
    browser = p.webkit.launch() if btype == 'webkit' else p.chromium.launch(executable_path=chromium_exe())
    stamp = time.strftime('%H%M%S')
    reason = f'E2E {run} {stamp}：上週幫我把整個簡報重做一遍，還順手修好了投影機。'
    ctx = browser.new_context(**device); ctx.set_default_timeout(15000)
    page = ctx.new_page(); w = Watch(page)

    # 1. 登入
    login(page, JOHN, run, shots=True)
    check(f'[{run}] 第一次開啟載入示範資料（130 個以上的棒）', plat(page, 'D.compliments.length') >= 130)
    check(f'[{run}] 登入後是 John', page.evaluate("SBServer.handle('me').then(r => r.body.user.uid)") == JOHN)
    page.locator('#feed .cc').first.wait_for()
    check(f'[{run}] 動態牆有卡片', page.locator('#feed .cc').count() >= 5)
    check(f'[{run}] 顯示每頁 API 呼叫數（含批次）', '批次' in page.locator('#devbar').inner_text())
    shot(page, run, 'home')
    n0 = page.locator('#feed .cc').count()
    page.evaluate('window.scrollTo(0, document.body.scrollHeight)'); page.wait_for_timeout(300)
    page.wait_for_timeout(500)
    if page.locator('#feed .cc').count() <= n0 and page.locator('#loadmore').count():   # 捲到底通常會自動載入；沒有的話再按按鈕
        try: page.locator('#loadmore').click(timeout=4000)
        except Exception: pass
    page.wait_for_function(f'document.querySelectorAll("#feed .cc").length > {n0}')
    check(f'[{run}] 載入更多', page.locator('#feed .cc').count() > n0)

    # 2. 送棒
    page.goto(BASE + '#/send'); page.locator('#fq').wait_for()
    page.fill('#fq', 'Daniel'); page.locator(f'[data-pick="{DANIEL}"]').click()
    page.click('[data-cat="cook"]'); page.fill('#reason', reason)
    expect(page.locator('#sendbtn')).to_be_enabled()
    check(f'[{run}] 預覽卡片', reason[:10] in page.locator('#preview').inner_text())
    shot(page, run, 'send')
    page.click('#sendbtn'); page.locator('.cel-btns').wait_for()
    shot(page, run, 'celebrate')
    steps = page.locator('.cel-steps').inner_text()
    check(f'[{run}] 送出畫面列出 5 個 API 步驟', all(x in steps for x in ('feed.publishUserAction', 'stream.publish', 'notifications.send', 'notifications.sendEmail', 'profile.setFBML')), steps)
    check(f'[{run}] 5 個步驟都成功（沒有略過或失敗）', page.locator('.cel-steps .ok.skip, .cel-steps .ok.bad').count() == 0, steps)
    cid = plat(page, 'D.compliments[D.compliments.length - 1].id')
    check(f'[{run}] 平台：John 塗鴉牆有 feed.publishUserAction 記事', plat(page, f"P.stories.some(s => s.actor === '{JOHN}' && s.kind === 'oneline' && s.title.includes('好廚藝'))"))
    check(f'[{run}] 平台：Daniel 塗鴉牆有 stream.publish', plat(page, f"P.stories.some(s => s.wall === '{DANIEL}' && s.kind === 'stream' && s.body.includes({json.dumps(reason[:12])}))"))
    check(f'[{run}] 平台：Daniel 收到 notifications.send', plat(page, f"P.notifications.some(n => n.recipient === '{DANIEL}' && n.sender === '{JOHN}')"))
    check(f'[{run}] 平台：Daniel 收到 email', plat(page, f"P.emails.some(e => e.recipient === '{DANIEL}' && e.text.includes({json.dumps(reason[:12])}))"))
    check(f'[{run}] 平台：Daniel 的送棒方塊（profile.setFBML）有新理由', plat(page, f"(P.apps['{DANIEL}'].profile_main || '').includes({json.dumps(reason[:12])})"))

    # 3. 卡片頁：讚、留言
    page.click('.cel-btns a[href^="c/"]'); page.locator('#dform').wait_for()
    like = page.locator(f'.cc [data-like="{cid}"]'); like.click()
    expect(like).to_have_attribute('aria-pressed', 'true'); check(f'[{run}] 按讚', True)
    ctext = f'謝謝你！（{run} {stamp}）'
    page.fill('#dtext', ctext); page.press('#dtext', 'Enter')
    expect(page.locator('#dlist')).to_contain_text(ctext); check(f'[{run}] 留言', True)
    check(f'[{run}] 平台：comments.add 有存', plat(page, f"P.comments.some(c => c.text === {json.dumps(ctext)})"))
    shot(page, run, 'detail')
    # 4. 分享
    page.click(f'.cc [data-share="{cid}"]'); page.locator('.sheet [data-sh="copy"]').wait_for()
    shot(page, run, 'share_sheet')
    share_url = page.locator('.sheet [data-sh="copy"] .ellipsis').inner_text().strip()
    check(f'[{run}] 分享連結是公開卡片網址（?c=…&d=…）', share_url.startswith(BASE + '?c=') and '&d=' in share_url, share_url)
    page.click('.sheet [data-sh="copy"]'); page.locator('.toast').first.wait_for()
    check(f'[{run}] 複製連結', '連結' in page.locator('.toast').first.inner_text() or '複製' in page.locator('.toast').first.inner_text())
    page.click(f'.cc [data-share="{cid}"]'); page.click('.sheet [data-sh="stream"]')
    page.fill('#shmsg', f'分享一下（{stamp}）'); page.click('#shgo')
    page.wait_for_function(f"window.SBStore.state.plat.stories.some(s => (s.message || '').includes('{stamp}'))")
    check(f'[{run}] 分享到塗鴉牆（stream.publish）', True)
    # 留言抽屜
    page.goto(BASE + '#/'); page.locator('#feed .cc [data-comments]').first.click()
    page.locator('#cmtext').wait_for(); page.wait_for_function('!document.querySelector("#cmlist .sk")')
    shot(page, run, 'comments_sheet'); page.click('.sheet [data-close]')

    # 5. 其他頁面
    for path, sel, name in [('friends', '#flist .list-row', 'friends'), ('leaders', '#lb .podium, #lb .rank-row', 'leaders'), ('me', '#pfeed .cc', 'me'),
                            (f'u/{DANIEL}', '#pfeed .cc', 'user'), ('about', '.feat', 'about'), ('insights', 'svg.chart', 'insights'),
                            ('platform?tab=wall', '.fb09-story', 'platform_wall')]:
        page.goto(BASE + '#/' + path); page.locator(sel).first.wait_for()
        check(f'[{run}] 頁面 {path}', page.locator(sel).count() > 0); shot(page, run, name)
    page.goto(BASE + '#/insights'); page.locator('svg.chart').first.wait_for()
    txt = page.locator('#view').inner_text()
    check(f'[{run}] Insights：卡方檢定、k 因素、示範資料標示', '卡方' in txt and 'k 因素' in txt and '示範資料' in txt)
    page.goto(BASE + '#/leaders'); page.locator('#lb .rank-row').first.wait_for(); page.click('[data-p="all"]')
    expect(page.locator('[data-p="all"]')).to_have_attribute('aria-pressed', 'true'); check(f'[{run}] 排行榜切換期間', True)

    # 6. 即時
    page.goto(BASE + '#/live'); page.locator('#lstream .live-item').first.wait_for()
    msg = f'大家晚安～（{run} {stamp}）'; page.fill('#ltext', msg); page.press('#ltext', 'Enter')
    expect(page.locator('#lstream')).to_contain_text(msg); check(f'[{run}] 即時訊息', True); shot(page, run, 'live')

    # 7. 邀請
    page.goto(BASE + '#/friends?f=invite'); page.locator('#flist').wait_for(); page.wait_for_timeout(300)
    invitee = next((u for u in OUTSIDERS if page.locator(f'[data-inv="{u}"]').count()), None)
    check(f'[{run}] 有可邀請的朋友', invitee is not None)
    if invitee:
        page.click(f'[data-inv="{invitee}"]'); page.locator('#invgo').wait_for(); shot(page, run, 'invite')
        page.click('#invgo'); page.locator('.toast', has_text='已邀請').wait_for()
        check(f'[{run}] 邀請送出（平台通知）', plat(page, f"P.notifications.some(n => n.recipient === '{invitee}' && n.sender === '{JOHN}')"))

    # 8. 切換成 Daniel
    logout(page); check(f'[{run}] 登出', page.evaluate("SBServer.handle('me').then(r => r.body.user)") is None)
    login(page, DANIEL)
    page.goto(BASE + '#/notifications'); page.locator('.notif').first.wait_for(); shot(page, run, 'notifications')
    first = page.locator('.notif.unread').first
    check(f'[{run}] Daniel 看到 John 送的棒', 'John' in first.inner_text(), first.inner_text()[:80])
    nid = int(first.get_attribute('data-nid'))
    first.click(); page.wait_for_timeout(500)
    pn = plat(page, f"D.notifs.find(n => n.id === {nid}).platform_nid")
    check(f'[{run}] 點通知 → 產品已讀＋平台 notifications.markRead', plat(page, f"!!D.notifs.find(n => n.id === {nid}).read") and pn and plat(page, f"P.notifications.find(n => n.id === {pn}).read"), f'platform_nid={pn}')
    shot(page, run, 'notif_open')
    page.goto(BASE + '#/insights'); page.locator('#view .empty').wait_for()
    check(f'[{run}] 一般用戶看不到 Insights', '只有開發人員' in page.locator('#view').inner_text())
    for tab, sel, needle in [('wall', '.fb09-story', reason[:10]), ('box', '.fb09-box', reason[:10]), ('email', '.fb09-mail', reason[:10]), ('notifications', '.fb09-story', 'John')]:
        page.goto(BASE + f'#/platform?tab={tab}'); page.locator(sel).first.wait_for()
        check(f'[{run}] 2009 平台檢視（Daniel 的{tab}）', needle in page.locator('#pv').inner_text()); shot(page, run, f'platform_{tab}')

    # 9. 被邀請者接受邀請
    if invitee:
        logout(page); login(page, invitee, run, tag='_invited', shots=True)
        banner = page.locator('#home-top .banner', has_text='John').first; banner.wait_for(); shot(page, run, 'invited_home')
        banner.locator('[data-invok]').click(); page.locator('.toast', has_text='已接受').wait_for()
        check(f'[{run}] 接受邀請', plat(page, f"D.invites.some(i => i.from === '{JOHN}' && i.to === '{invitee}' && i.status === 'accepted')"))
        logout(page); login(page, JOHN)
        page.goto(BASE + '#/notifications'); page.locator('.notif').first.wait_for()
        check(f'[{run}] John 收到「接受了你的邀請」', '接受了你的邀請' in page.locator('#nlist').inner_text())

    # 10. 離線重開（Service Worker）
    page.goto(BASE + '#/'); page.locator('#feed .cc').first.wait_for()
    page.evaluate('navigator.serviceWorker.ready.then(() => true)')
    if not page.evaluate('!!navigator.serviceWorker.controller'):
        page.reload(); page.locator('#feed .cc').first.wait_for()
    ctx.set_offline(True)
    try:
        page.reload(); page.locator('#feed .cc').first.wait_for()
        check(f'[{run}] 離線重開仍可用（動態牆、資料都在）', reason[:10] in page.locator('#feed').inner_text())
        page.goto(BASE + '#/send'); page.locator('.cat-tile').first.wait_for(); check(f'[{run}] 離線切換頁面', True)
        shot(page, run, 'offline')
    finally:
        ctx.set_offline(False)
    errs = w.errs[:]
    errs = [e for e in errs if 'ERR_INTERNET_DISCONNECTED' not in e]
    mark = len(w.errs)

    # 11. 別的裝置打開分享連結
    ctx2 = browser.new_context(**device); ctx2.set_default_timeout(15000)
    p2 = ctx2.new_page(); w2 = Watch(p2)
    p2.goto(share_url); p2.locator('.share-card').wait_for()
    check(f'[{run}] 別的裝置打開分享連結看得到卡片', reason[:10] in p2.locator('.share-card').inner_text())
    shot(p2, run, 'share_public')
    p2.goto(BASE + '?c=5'); p2.locator('.share-card').wait_for(); p2.wait_for_timeout(300)
    check(f'[{run}] 示範卡片連結（?c=5）', p2.locator('.share-quote').count() == 1)
    p2.goto(BASE + '?c=999999'); p2.locator('.empty-card').wait_for()
    check(f'[{run}] 不存在的卡片顯示找不到', '找不到' in p2.locator('#app').inner_text())
    for f in ('manifest.webmanifest', 'robots.txt', 'sw.js', 'assets/apple-touch-icon.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/seed.json'):
        check(f'[{run}] {f} 可取得', p2.request.get(BASE + f).status == 200)
    html = p2.request.get(BASE).text()
    check(f'[{run}] noindex,nofollow', 'name="robots" content="noindex,nofollow"' in html)
    errs += w2.errs; ctx2.close()

    # 12. 重設示範資料
    page.goto(BASE + '#/me'); page.locator('[data-me="reset"]').click(); page.locator('#rs').click()
    page.locator('#fbgo').wait_for()
    check(f'[{run}] 重設示範資料：回到登入頁、測試資料清掉', plat(page, f"!D.compliments.some(c => c.reason.includes('{stamp}')) && D.session === null"))
    login(page, JOHN)
    check(f'[{run}] 重設後重新登入正常', page.locator('#feed .cc').count() >= 5)
    errs += w.errs[mark:]
    ctx.close(); browser.close()
    check(f'[{run}] 沒有 console 錯誤與 HTTP 4xx/5xx', not errs, '\n    '.join(errs))


def main():
    with sync_playwright() as p:
        iphone = {k: v for k, v in p.devices['iPhone 13'].items() if k != 'default_browser_type'}
        desk = dict(viewport={'width': 1440, 'height': 900})
        runs = [('desk', 'chromium', desk)] if '--quick' in sys.argv else [('iphone', 'chromium', iphone), ('webkit', 'webkit', iphone), ('desk', 'chromium', desk)]
        for r in runs:
            try: run_suite(p, *r)
            except Exception as e: check(f'[{r[0]}] 流程沒有中斷', False, f'{type(e).__name__}: {str(e)[:500]}')
    bad = [r for r in results if not r[1]]
    print(f'\n結果：{len(results) - len(bad)}/{len(results)} 通過' + ('' if not bad else '；失敗：\n  ' + '\n  '.join(f'{n} — {d}' for n, _, d in bad)))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
