"""코레일 대경선 시각표 엑셀(.xlsx) → daegyeong.json

사용: python -I tools/daegyeong.py <시각표.xlsx> daegyeong.json
엑셀 구조: 시트 4개(평일_상, 평일_하, 휴일_상, 휴일_하), 2~4행 시발역/종착역/열차번호,
5행부터 역마다 2줄(윗줄 도착, 아랫줄 출발). 시각은 하루의 비율(0.25 = 06:00), 초 단위 30초가 섞여 있어 분 단위로 버림.
"""
import json, re, sys, zipfile, xml.etree.ElementTree as ET

M = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


def col(ref):
    n = 0
    for ch in re.match(r'[A-Z]+', ref).group():
        n = n * 26 + ord(ch) - 64
    return n - 1


def sheets(path):
    z = zipfile.ZipFile(path)
    ss = [''.join(t.text or '' for t in si.iter(M + 't'))
          for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(M + 'si')]
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    for sh in ET.fromstring(z.read('xl/workbook.xml')).iter(M + 'sheet'):
        tgt = rels[sh.get(R + 'id')].lstrip('/')
        tgt = tgt if tgt.startswith('xl/') else 'xl/' + tgt
        rows = []
        for row in ET.fromstring(z.read(tgt)).iter(M + 'row'):
            cells = {}
            for c in row.iter(M + 'c'):
                v = c.find(M + 'v')
                if v is not None:
                    cells[col(c.get('r'))] = (ss[int(v.text)] if c.get('t') == 's' else v.text).strip()
            rows.append(cells)
        yield sh.get('name').strip(), rows


def minutes(v):
    try:
        return int(float(v) * 1440 + 1e-6)  # 30초는 버림 (코레일 표기와 같음)
    except (TypeError, ValueError):
        return None


def convert(path):
    out = {}
    for name, rows in sheets(path):
        head = {r[0]: r for r in rows if r.get(0) in ('시발역', '종착역', '열차번호')}
        body = rows[[i for i, r in enumerate(rows) if r.get(0) == '열차번호'][0] + 1:]
        stations, times = [], []  # times[역] = [(도착, 출발) 열마다]
        pairs = [(body[i], body[i + 1]) for i in range(0, len(body) - 1, 2) if body[i].get(0)]
        for k, (arr, dep) in enumerate(pairs):
            # 도착 칸이 빈 중간 역(가천·고모·지천·신동·연화·약목)은 통과만 하는 역
            if 0 < k < len(pairs) - 1 and not any(v for c, v in arr.items() if c > 0):
                continue
            stations.append(arr[0])
            times.append((arr, dep))
        cols = sorted(k for k in head['열차번호'] if k > 0)
        trains = []
        for c in cols:
            a, d = [], []
            for arr, dep in times:
                x, y = minutes(arr.get(c)), minutes(dep.get(c))
                a.append(x if x is not None else y)  # 도착 (시발역은 출발 시각)
                d.append(y if y is not None else x)  # 출발 (종착역은 도착 시각)
            trains.append({'no': head['열차번호'][c], 'from': head['시발역'].get(c, ''), 'to': head['종착역'].get(c, ''), 'a': a, 'd': d})
        assert len(stations) >= 2 and trains, name
        out[name] = {'stations': stations, 'trains': trains}
    return out


if __name__ == '__main__':
    data = convert(sys.argv[1])
    assert set(data) == {'평일_상', '평일_하', '휴일_상', '휴일_하'}, list(data)
    for k, v in data.items():  # 검사를 다 통과한 뒤에만 파일을 바꿈
        assert len(v['stations']) == 8, (k, v['stations'])
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    for k, v in data.items():
        print(k, len(v['trains']), '편', ' → '.join(v['stations']))
