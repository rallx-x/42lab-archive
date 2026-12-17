"""변경 내역 만들기: 예전 데이터(git 기록) ↔ 새 데이터 비교 → data/<언어>/changelog/<날짜>.json (2026-12-17)

사용:
  python3 tools/changelog.py --date 2026-12-17 --from <예전 커밋> [--to <새 커밋, 빼면 지금 파일>] [--note "한 줄 설명"] [--lang ko]
  · 데이터를 갱신하기 「전」 커밋을 --from 으로 주면 됨 (예: git log 로 찾은 해시, 또는 origin/main)
  · 같은 날짜로 다시 돌리면 덮어씀. data/<언어>/changelog/index.json 에 날짜 목록이 쌓임
무엇을 비교하나 (화면 분류):
  인형(profiles) · 스킬(skills) · 스토리(episodes 대사) · 아이템 · 효과 · 함수 · 알고리즘 · 오아시스
  항목마다 글(문자열)만 펼쳐서 비교 → 바뀐 칸은 「변경 전 / 변경 후」, 새로 생긴 항목은 「추가」, 없어진 항목은 「삭제」
"""
import argparse, json, os, subprocess, sys, re, datetime

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MAX_FIELDS = 12        # 항목 하나에 보여 줄 바뀐 칸 수
MAX_ITEMS = 300        # 분류 하나에 담을 항목 수 (나머지는 개수만)
MAX_LEN = 600
SKIP_KEYS = {'icon', 'img', 'imgPath', 'cue', 'audio', 'dur', 'stageRaw', 'stage', 'uid', 'spans', 'rawText', 'units', 'vals', 'steps', 'faces', 'images', 'pos', 'posId', 'imgId'}


def git_show(ref, path):
    try:
        return subprocess.check_output(['git', '-C', REPO, 'show', '%s:%s' % (ref, path)], stderr=subprocess.DEVNULL).decode('utf-8')
    except subprocess.CalledProcessError:
        return None


def git_ls(ref, path):
    try:
        out = subprocess.check_output(['git', '-C', REPO, 'ls-tree', '--name-only', ref, path + '/'], stderr=subprocess.DEVNULL).decode('utf-8')
        return [x for x in out.split('\n') if x]
    except subprocess.CalledProcessError:
        return []


def read(ref, path):
    if ref is None:
        p = os.path.join(REPO, path)
        return open(p, encoding='utf-8').read() if os.path.exists(p) else None
    return git_show(ref, path)


def ls(ref, path):
    if ref is None:
        d = os.path.join(REPO, path)
        return [path + '/' + f for f in sorted(os.listdir(d))] if os.path.isdir(d) else []
    return git_ls(ref, path)


def load(ref, path):
    t = read(ref, path)
    try:
        return json.loads(t) if t else None
    except Exception:
        return None


TEXT_KEYS = {'name', 'desc', 'brief', 'detail', 'intro', 'long', 'quote', 'text', 'title', 'description', 'two', 'three', 'source', 'job', 'model',
             'label', 'oathTitle', 'oathDesc', 'likes', 'dislikes', 'lines', 'effect', 'fx', 'need', 'skins', 'projections', 'skinList', 'relations', 'voices', 'infoStories'}


def flat(o, pre='', key=None):
    """사람이 읽는 글만 {경로: 글} 로 펼치기 (가장 가까운 칸 이름이 TEXT_KEYS 에 있을 때만)"""
    out = {}
    if isinstance(o, dict):
        for k, v in o.items():
            if k in SKIP_KEYS:
                continue
            out.update(flat(v, pre + '.' + str(k) if pre else str(k), 'lines' if key == 'lines' else k))   # 가장 가까운 칸 이름 (대사 묶음 lines 아래는 전부 글)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            idx = v.get('id') if isinstance(v, dict) and 'id' in v else (v.get('key') if isinstance(v, dict) and 'key' in v else i)
            out.update(flat(v, '%s[%s]' % (pre, idx), key))
    elif isinstance(o, str) and o.strip() and key in TEXT_KEYS and not o.startswith(('http', 'buff/', 'fn/', 'xy/', 'grid/')):
        out[pre] = o
    return out


LABELS = {'name': '이름', 'desc': '설명', 'brief': '요약', 'detail': '상세', 'intro': '소개', 'long': '긴 설명', 'quote': '대사', 'text': '글', 'title': '제목',
          'description': '설명', 'two': '2세트', 'three': '3세트', 'source': '얻는 곳', 'displayText': '대사', 'job': '직업', 'model': '모델'}


def label(path):
    last = re.split(r'[.\[]', path)[-1].rstrip(']')
    return LABELS.get(last, path)


# 분류: (키, 화면 이름, 엔티티 읽기 함수) — 엔티티 = {id: {name, link, face, data}}
def ent_profiles(ref, lang):
    out = {}
    for p in ls(ref, 'data/%s/profiles' % lang):
        d = load(ref, p)
        if not isinstance(d, dict):
            continue
        k = d.get('voiceKey') or os.path.basename(p)[:-5]
        keep = {x: d.get(x) for x in ('name', 'model', 'job', 'quote', 'company', 'skins', 'projections', 'skinList', 'relations', 'likes', 'dislikes', 'oathTitle', 'oathDesc', 'voices', 'infoStories')}
        out[k] = {'name': d.get('name', k), 'link': '#doll/' + k, 'hero': d.get('heroId'), 'data': keep}
    return out


def ent_skills(ref, lang):
    d = load(ref, 'data/%s/skills.json' % lang) or {}
    names = {}
    di = load(ref, 'data/%s/doll_index.json' % lang) or {}
    for x in di.get('dolls', []):
        names[str(x.get('heroId'))] = (x.get('name'), x.get('voiceKey'))
    out = {}
    for hid, sk in (d.get('heroes') or {}).items():
        nm, key = names.get(str(hid), (str(hid), None))
        out[hid] = {'name': nm, 'link': '#doll/%s/skill' % key if key else '', 'hero': int(hid) if str(hid).isdigit() else None, 'data': sk}
    return out


def ent_episodes(ref, lang):
    out = {}
    for p in ls(ref, 'data/%s/episodes' % lang):
        d = load(ref, p)
        if not isinstance(d, dict):
            continue
        k = os.path.basename(p)[:-5]
        meta = d.get('meta') or {}
        lines = {}
        for bid, b in (d.get('blocks') or {}).items():
            t = ' '.join(u.get('displayText', '') for u in b.get('units', []) if u.get('displayText'))
            if t:
                sp = (b.get('speaker') or {}).get('name')
                lines[bid] = (sp + ': ' if sp else '') + t
        out[k] = {'name': meta.get('title') or k, 'link': '#ep/' + k, 'data': {'title': meta.get('title'), 'description': meta.get('description'), 'lines': lines}}
    return out


def ent_list(file, key, link):
    def f(ref, lang):
        d = load(ref, 'data/%s/%s' % (lang, file))
        L = d.get(key) if isinstance(d, dict) else d
        return {str(x.get('id')): {'name': x.get('name') or str(x.get('id')), 'link': link, 'icon': x.get('icon'), 'data': x} for x in (L or []) if isinstance(x, dict)}
    return f


CATS = [('dolls', '인형', ent_profiles), ('skills', '스킬', ent_skills), ('stories', '스토리', ent_episodes),
        ('items', '아이템', ent_list('items.json', 'items', '#items')), ('effects', '효과', ent_list('effects.json', 'effects', '#effects')),
        ('functions', '함수', ent_list('functions.json', 'functions', '#functions')), ('algorithms', '알고리즘', ent_list('algorithms.json', 'sets', '#algorithms')),
        ('oasis', '오아시스', ent_list('oasis.json', 'buildings', '#oasis/oasis'))]


def cut(s):
    return s if len(s) <= MAX_LEN else s[:MAX_LEN] + '…'


def compare(old, new):
    items = []
    for k in sorted(set(old) | set(new), key=str):
        a, b = old.get(k), new.get(k)
        base = b or a
        it = {'id': k, 'name': base['name'], 'link': base.get('link', '')}
        if base.get('hero'):
            it['hero'] = base['hero']
        if a is None:
            it['status'] = 'added'; items.append(it); continue
        if b is None:
            it['status'] = 'removed'; items.append(it); continue
        fa, fb = flat(a['data']), flat(b['data'])
        ch = []
        for p in sorted(set(fa) | set(fb)):
            if fa.get(p) != fb.get(p):
                ch.append({'label': label(p), 'path': p, 'before': cut(fa.get(p) or ''), 'after': cut(fb.get(p) or '')})
        if not ch:
            continue
        it['status'] = 'changed'; it['n'] = len(ch); it['changes'] = ch[:MAX_FIELDS]
        items.append(it)
    return items


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--date', default=datetime.date.today().isoformat())
    ap.add_argument('--from', dest='frm', required=True)
    ap.add_argument('--to', default=None)
    ap.add_argument('--note', default='')
    ap.add_argument('--lang', default='ko,ja,en,tw,zh')
    a = ap.parse_args()
    for lang in a.lang.split(','):
        cats = []
        for key, name, fn in CATS:
            items = compare(fn(a.frm, lang), fn(a.to, lang))
            if not items:
                continue
            cnt = {s: sum(1 for x in items if x['status'] == s) for s in ('changed', 'added', 'removed')}
            cats.append({'key': key, 'name': name, 'count': cnt, 'total': len(items), 'items': items[:MAX_ITEMS]})
        doc = {'date': a.date, 'note': a.note, 'from': a.frm, 'to': a.to or 'working-tree', 'cats': cats}
        outd = os.path.join(REPO, 'data', lang, 'changelog')
        os.makedirs(outd, exist_ok=True)
        json.dump(doc, open(os.path.join(outd, a.date + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        ip = os.path.join(outd, 'index.json')
        idx = json.load(open(ip, encoding='utf-8')) if os.path.exists(ip) else {'dates': []}
        idx['dates'] = [d for d in idx['dates'] if d['date'] != a.date] + [{'date': a.date, 'note': a.note, 'cats': {c['key']: c['total'] for c in cats}}]
        idx['dates'].sort(key=lambda d: d['date'], reverse=True)
        json.dump(idx, open(ip, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(lang, a.date, {c['key']: c['count'] for c in cats}, file=sys.stderr)


if __name__ == '__main__':
    main()
