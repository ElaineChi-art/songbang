#!/usr/bin/env python3
"""把本機 PHP 版送棒（~/Projects/facebook-book）的示範資料匯出成 assets/seed.json。
時間一律存成「距離匯出當下幾秒前」（負數），瀏覽器第一次載入時再加上當下時間，所以示範資料永遠是「最近 30 天」。
只匯出測試帳號（虛構人物）與產品示範資料；不含任何書頁內容。"""
import json, os, sqlite3, time, zlib
FB = os.path.expanduser('~/Projects/facebook-book')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'seed.json')
TEST = [714497440, 698700806, 1161559271] + list(range(100000101, 100000121))
APP = 63560904120
p = sqlite3.connect(os.path.join(FB, 'platform/data/platform.db')); p.row_factory = sqlite3.Row
s = sqlite3.connect(os.path.join(FB, 'apps/app/data/songbang.sqlite')); s.row_factory = sqlite3.Row
NOW = int(time.time())
rel = lambda t: None if t is None else int(t) - NOW
q = ','.join(map(str, TEST))
# 公開雲端版：本機平台的開發人員帳號用了書作者的名字，公開網站上改成虛構人物，避免把示範活動掛在真人名下
PERSONA = {'John Maver': ('John Mercer', 'John'), 'Cappy Popp': ('Casey Park', 'Casey'), 'Carlos Gac': ('Carlos Diaz', 'Carlos')}
users = []
for r in p.execute(f'SELECT uid,name,first_name,last_name,sex,city FROM users WHERE uid IN ({q}) ORDER BY uid'):
    nm, fn = PERSONA.get(r['name'], (r['name'], r['first_name']))
    users.append({'uid': str(r['uid']), 'name': nm, 'first_name': fn, 'sex': r['sex'] or '', 'city': r['city'] or '',
                  'hue': zlib.crc32(str(r['uid']).encode()) % 360})
friends = [[str(a), str(b)] for a, b in p.execute(f'SELECT uid1,uid2 FROM friends WHERE uid1 IN ({q}) AND uid2 IN ({q}) AND uid1<uid2')]
app_users = {str(r['uid']): r['ext_perms'] for r in p.execute('SELECT uid, ext_perms FROM app_users WHERE app_id=? AND authorized=1', (APP,)) if r['uid'] in TEST}
def rows(sql, conv):
    return [conv(r) for r in s.execute(sql)]
data = {
  'version': 1, 'exported': time.strftime('%Y-%m-%d'),
  'users': users, 'friends': friends, 'appUsers': app_users,
  'members': rows('SELECT * FROM members', lambda r: {'uid': str(r['uid']), 'joined': rel(r['joined']), 'source': r['source'], 'perms': r['perms'] or '', 'demo': 1}),
  'compliments': rows('SELECT * FROM compliments ORDER BY id', lambda r: {'id': r['id'], 'from': str(r['from_uid']), 'to': str(r['to_uid']), 'cat': r['category'], 'reason': r['reason'], 'created': rel(r['created']), 'demo': 1}),
  'likes': rows('SELECT * FROM likes', lambda r: {'cid': r['compliment_id'], 'uid': str(r['uid']), 'created': rel(r['created'])}),
  'comments': rows('SELECT * FROM comments ORDER BY id', lambda r: {'id': r['id'], 'cid': r['compliment_id'], 'uid': str(r['uid']), 'text': r['text'], 'created': rel(r['created']), 'demo': 1}),
  'notifs': rows('SELECT * FROM notifs ORDER BY id', lambda r: {'id': r['id'], 'uid': str(r['uid']), 'kind': r['kind'], 'actor': str(r['actor']) if r['actor'] else None, 'cid': r['compliment_id'], 'inv': r['invite_id'], 'body': r['body'], 'variant': r['variant'], 'created': rel(r['created']), 'read': rel(r['read_at']), 'clicked': rel(r['clicked_at']), 'demo': 1}),
  'invites': rows('SELECT * FROM invites ORDER BY id', lambda r: {'id': r['id'], 'from': str(r['from_uid']), 'to': str(r['to_uid']), 'created': rel(r['created']), 'status': r['status'], 'responded': rel(r['responded']), 'demo': 1}),
  'live': rows('SELECT * FROM live ORDER BY id', lambda r: {'id': r['id'], 'uid': str(r['uid']), 'text': r['text'], 'created': rel(r['created']), 'demo': 1}),
  'events': rows('SELECT * FROM events ORDER BY id', lambda r: [str(r['uid']), r['kind'], r['detail'] or '', rel(r['created'])]),
  'shares': rows('SELECT * FROM shares ORDER BY id', lambda r: {'cid': r['compliment_id'], 'uid': str(r['uid']), 'channel': r['channel'], 'created': rel(r['created']), 'demo': 1}),
}
open(OUT, 'w').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
print({k: len(v) for k, v in data.items() if isinstance(v, (list, dict))}, os.path.getsize(OUT), 'bytes')
