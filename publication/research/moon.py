"""Reproduce the phase comparison with standard Python 3.10+ and passages.csv.
All input is local. No network calls, excerpts, ephemerides or file writes.
Periods refer to phase recurrence. Older stellar trials use a different clock.
"""
import argparse
import csv
from collections import defaultdict
from datetime import date
from math import ceil
from pathlib import Path

HERE = Path(__file__).resolve().parent
ZERO = date(299, 9, 1)
BOOKS = ('AGOT', 'ACOK', 'ASOS', 'AFFC', 'ADWD')
# Endpoints are inclusive in a cycle normalised to 30 phase units.
BANDS = {
    'H': ((5.5, 9.5), (20.5, 24.5)), 'Q': ((5.5, 9.5),), 'L': ((20.5, 24.5),),
    'B': ((-2, 2),), 'F': ((13, 17),), 'A': ((11.5, 18.5),), 'G': ((7.5, 15),),
    'C': ((1, 6), (24, 29)), 'W': ((1, 6),), 'T': ((1, 4), (26, 29)),
    'Y': ((1, 4),), 'R': ((26, 29),), 'V': ((15, 29),), 'J': ((8.5, 21.5),)
}
CODES = dict(H='half', Q='first quarter', L='last quarter', B='dark', F='full',
             A='nearly full', G='filling', C='crescent', W='young crescent',
             T='thin crescent', Y='thin young crescent', R='thin old crescent',
             V='waning', J='bright')
EITHER = dict(Q='H', L='H', W='C', Y='T', R='T')
SETTINGS = {
    'reference': (29.5, 'reference'), 'generous': (29.5, 'generous'),
    'shape': (29.5, 'shape'), 'thirty': (30, 'reference'),
    'long': (30.4375, 'reference')
}
STEPS = sorted(range(-16, 17), key=abs)
PAIR = (28, 29)
LATER = (37, 39, 50, 31, 41)


def records(path=HERE / 'passages.csv'):
    with Path(path).open(encoding='utf-8-sig', newline='') as stream:
        return list(csv.DictReader(stream))


def prepare(rows, mode):
    groups = defaultdict(list)
    bybook = defaultdict(list)
    for row in rows:
        kind = row['phase']
        if not kind or (mode == 'shape' and kind in ('J', 'V', 'G')):
            continue
        if mode in ('generous', 'shape'):
            kind = EITHER.get(kind, kind)
        margin = .75 if mode == 'generous' else 0
        windows = [((a+b)/2, (b-a)/2+margin+1e-8) for a,b in BANDS[kind]]
        key = int(row['group'])
        start = (date(*map(int,row['sheet_date'].split('-'))) - ZERO).days
        bounds = [int(x) for x in row['evening_offset'].split(':')]
        nights = tuple(start+j for j in range(bounds[0], bounds[-1]+1))
        if not groups[key]:
            bybook[row['book']].append(key)
        groups[key].append((nights,windows))
    return groups, bybook


def closest(group, origin, period):
    # All observations in a linked group must share the same signed shift.
    for move in STEPS:
        for nights,bands in group:
            matched = False
            for night in nights:
                age = ((night + move - origin) / period * 30) % 30
                if any(abs((age-mid+15)%30-15) <= width for mid,width in bands):
                    matched = True
                    break
            if not matched:
                break
        else:
            return abs(move)
    raise ValueError('Group has no allowed translation within sixteen days')


def costs(rows, period=29.5, mode='reference'):
    groups, books = prepare(rows, mode)
    E = [i/8 for i in range(ceil(8*period))]
    return {k:[closest(g,e,period) for e in E] for k,g in groups.items()}, books


def column(table, ids):
    return [sum(c) for c in zip(*(table[i] for i in ids))]


def summary(table, ids):
    # Three separate optima. No requirement that they occur at the same origin.
    lines = list(zip(*(table[i] for i in ids)))
    totals = list(map(sum,lines))
    return dict(n=len(ids), hits=max(c.count(0) for c in lines),
                one=max(sum(x<=1 for x in c) for c in lines),
                total=min(totals), worst=min(map(max,lines)),
                origins=[j for j,t in enumerate(totals) if t==min(totals)])


def disjoint(table, left, right):
    assert not set(left).intersection(right)
    a,b = (summary(table,ids) for ids in (left,right))
    joint = summary(table,list(left)+list(right))
    return dict(left=a['total'], right=b['total'], common=joint['total'],
                saved=joint['total']-a['total']-b['total'],
                hits=joint['hits'], separate_hits=a['hits']+b['hits'],
                cap=joint['worst'], separate_cap=max(a['worst'],b['worst']))


def analysis(rows, period=29.5, mode='reference'):
    table,books = costs(rows,period,mode)
    totals = {book:summary(table,books[book]) for book in BOOKS}
    dance = books['ADWD']
    split = disjoint(table,PAIR,[i for i in dance if i not in PAIR])
    overlap = disjoint(table,books['ACOK'],books['ASOS'])
    transfer = [sum(table[k][n]==0 for k in books['ASOS'])
                for n in totals['ACOK']['origins']]
    omit = {}
    for book,ids in books.items():
        s = column(table,ids)
        best = [min(a-b for a,b in zip(s,table[i]))/(len(ids)-1) for i in ids]
        omit[book] = [round(min(best),3),round(max(best),3)]
    for v in totals.values():
        del v['origins']
    return dict(books=totals, dance=split, middle=overlap,
                transfer=[min(transfer),max(transfer)], omit=omit,
                later_pair=summary(table,[50,41])['total'],
                all_books=summary(table,list(table))['total'])


def uncertain(rows):
    # Fix the conjectured five late witnesses and enumerate assignments of
    # the seven unplaced chapters. The resulting range is descriptive only.
    table,bybook = costs(rows)
    pool = sorted(set(bybook['ADWD'])-set(PAIR)-set(LATER))
    baseline = min(column(table,bybook['ADWD']))
    saved = []
    for mask in range(2**len(pool)):
        first,second = list(PAIR),list(LATER)
        for j,key in enumerate(pool):
            (first if mask>>j&1 else second).append(key)
        saved.append(baseline-min(column(table,first))-min(column(table,second)))
    return len(saved), min(saved), max(saved)

def validate(rows):
    assert len(rows)==len(set(int(r['id']) for r in rows))==99
    assert len([r for r in rows if r['phase']])==38
    expected=[(7,3,18,5),(7,4,5,1),(6,5,3,2),(3,2,10,5),(14,6,48,8)]
    a = analysis(rows)
    assert [(b['n'], b['hits'], b['total'], b['worst']) for b in a['books'].values()]==expected
    assert a['dance']==dict(left=7,right=41,common=48,saved=0,hits=6,
                            separate_hits=7,cap=8,separate_cap=8)
    assert a['all_books']==120 and a['later_pair']==7 and a['middle']['common']==8
    assert a['transfer']==[4,5] and uncertain(rows)==(128,0,18)
    assert analysis(rows,29.5,'generous')['dance']['saved']==3
    assert analysis(rows,29.5,'shape')['books']['ADWD']['total']==33
    assert analysis(rows,30.4375)['books']['ADWD']['total']==51
    print('Reference results verified.')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--check',action='store_true')
    args.add_argument('--input',type=Path,default=HERE/'passages.csv')
    args.add_argument('--period',type=float,default=29.5)
    args.add_argument('--mode',choices=('reference','generous','shape'),default='reference')
    a = args.parse_args()
    if not 27<=a.period<=31:
        args.error('Use a recurrence of 27 to 31 days for this search window.')
    data = records(a.input)
    if a.check:
        validate(data)
    result = analysis(data,a.period,a.mode)
    print('Book    Groups   Hits   Within one   Total days   Largest move')
    for book,v in result['books'].items():
        print(f"{book:6}  {v['n']:>6} {v['hits']:>6} {v['one']:>12} {v['total']:>12} {v['worst']:>14}")
    print('Two middle books',result['middle'])
    print('Two indexed Dance chapters and the remainder',result['dance'])
    print('Unshifted Storm groups across best Clash origins',result['transfer'])
    print('Omit one group, mean days per remaining group',result['omit'])
    print('All five books on one origin',result['all_books'])
