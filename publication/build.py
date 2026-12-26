"""Build the three local reading pages. No network calls.
Requires Python 3.10+ and Markdown 3.7. The ephemeris scripts have separate dependencies.
"""
import csv
import json
import re
import sys
from html import escape as h
from pathlib import Path

import markdown

ROOT=Path(__file__).resolve().parent
R=ROOT/'research'
DOME=ROOT.parent/'dome'
sys.path.insert(0,str(R))
import moon

BOOKS=dict(AGOT='A Game of Thrones',ACOK='A Clash of Kings',ASOS='A Storm of Swords',
           AFFC='A Feast for Crows',ADWD='A Dance with Dragons')
SHORT=['Game','Clash','Storm','Feast','Dance']
URL='https://docs.google.com/spreadsheets/d/1ZsY3lcDDtTdBWp1Gx6mfkdtZT6-Gk0kdTGeSC_Dj7WM/edit?gid=8#gid=8&range='
VIEW=dict(cat='shadowcat',lord='horned-lord',ice='ice-dragon',ship='galley',maid='moonmaid')
WIND='<svg viewBox="0 0 70 70" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="35" cy="35" r="22.5"/><circle cx="35" cy="35" r="25" stroke-dasharray=".8 3.127"/><path d="M17 17l36 36m0-36L17 53"/><path fill="currentColor" d="M35 2l4.6 28.4L68 35l-28.4 4.6L35 68l-4.6-28.4L2 35l28.4-4.6Z"/><circle cx="35" cy="35" r="4" fill="#162137"/></svg>'
DOWNLOADS=''.join(f'<a href="{name}" download>{label}<i>{name.split(".")[-1].upper()}</i></a>' for name,label in [
    ('../output/pdf/a-sky-for-westeros.pdf','Illustrated paper'),('passages.csv','Passage register'),('stars.csv','Star assignments'),('references.bib','Bibliography'),
    ('moon.py','Lunar comparison'),('bearings.py','Stellar directions'),('sky.py','Two night skies'),('stellar.py','Stellar chronology'),('comparison.py','The 200-year search'),('santafe.py','Santa Fe calculations'),('santafe.csv','61 evenings'),('paper.md','Paper source')])
DOWNLOADS='<div class="downloads">'+DOWNLOADS+'</div>'

def read(path):
    return path.read_text(encoding='utf-8-sig')

def table(headers,rows,cls=''):
    heads=''.join(f'<th scope="col">{v}</th>' for v in headers)
    body=''.join('<tr>'+''.join(f'<th scope="row">{v}</th>' if i==0 else f'<td>{v}</td>' for i,v in enumerate(row))+'</tr>' for row in rows)
    return '<div class="table-wrap" tabindex="0" role="region" aria-label="Comparison table"><table class="'+cls+'"><thead><tr>'+heads+'</tr></thead><tbody>'+body+'</tbody></table></div>'

def fields():
    s=read(DOME/'guide'/'charts.js')
    return json.loads(s.split('const chartFields = ')[1].strip().rstrip(';'))

def assignments(charts):
    for d in charts.values():
        for k,label,roles,_ in d['plates']:
            drawing=d.get('variants',{}).get(k,d)
            assert len(roles)==len(drawing['labels']),k
            for j,(role,(name,region,hip)) in enumerate(zip(roles,drawing['labels']),1):
                yield (label,k,role,name,str(hip),region,str(j))

def check_drawings(charts):
    pins=moon.records(R/'stars.csv')
    rows=list(assignments(charts))
    assert rows==[tuple(r.values()) for r in pins]
    assert len(rows)==124 and len({r[4] for r in rows})==87
    assert len({r[4] for r in rows if r[1] not in ('high-crown','hanging-cradle')})==86
    return pins

def figure(charts,key,idx=0,interactive=False):
    d=charts[key]
    d={**d,**d.get('variants',{}).get(d['plates'][idx][0],{})}
    w=d['w']
    field=d['field']
    stars=[]
    for x,y,m in zip(field[::3],field[1::3],field[2::3]):
        if not (-30<x<w+30 and -30<y<1030): continue
        stars.append(f'<circle cx="{x}" cy="{y}" r="{max(1.05,3.8-.047*m):.2f}" opacity="{max(.24,1-m/93):.2f}"/>')
    layers=[]
    for i,(ident,name,labels,bounds) in enumerate(d['plates']):
        if idx!=i and not interactive:
            continue
        x,y,p,q=bounds
        layers.append(f'<image class="illustration layer-{ident}" x="{x}" y="{y}" width="{p}" height="{q}" preserveAspectRatio="none" href="../../dome/guide/figures/{ident}.webp"/>')
    groups=[]
    for i,(x,y,m) in enumerate(d['stars'][:len(d['plates'][idx][2])]):
        title,region,hip=d['labels'][i]
        hue='#ffd8a4' if i in (0,4) else '#e4efff'
        r=round(13.5-.16*m,1)
        groups.append(f'<g class="star" transform="translate({x} {y})"><title>{h(title)} · HIP {hip}</title><circle r="{r*5:.1f}" fill="url(#glow-{key})"/><path fill="{hue}" d="M0 -34 L2 -3 30 0 2 3 0 35 -2 3 -30 0 -2 -3Z"/><circle r="{r:.1f}" fill="{hue}"/><circle r="{r*.61:.1f}" fill="#fff"/></g>')
    title='Seven fixed stars in Hercules with two alternative readings' if interactive else d['plates'][idx][1]+' and the stars used in this reconstruction'
    return f'''<svg class="sky-chart" role="img" aria-label="{h(title)}" viewBox="0 0 {w} 1000">
      <defs><radialGradient id="glow-{key}"><stop stop-color="#fff5c9" stop-opacity=".85"/><stop offset=".18" stop-color="#ffd49d" stop-opacity=".29"/><stop offset="1" stop-color="#8797ca" stop-opacity="0"/></radialGradient></defs>
      <g fill="#e1edff">{''.join(stars)}</g>{''.join(layers)}{''.join(groups)}</svg>'''

def hero(charts):
    return f'''<div class="hero wrap">
      <div class="lead">
        <p class="rubric">A study in <i>A Song of Ice and Fire</i></p>
        <h1>A sky for <br>Westeros</h1>
        <p class="deck">The constellations and chronology of <i>A Song of Ice and Fire</i></p>
        <p class="abstract">Elio M. García, Jr. and Linda Antonsson · Westeros.org</p>
        <a class="read-on" href="#begin">Read the paper <span aria-hidden="true">↓</span></a>
      </div>
      <div class="folio" id="seven" data-pattern="stallion">
        <div class="astrolabe">{figure(charts,'horse',interactive=True)}</div>
        <div class="switch" role="group" aria-label="Show a reading of seven stars in Hercules">
          <button type="button" aria-pressed="true" data-show="stallion">Stallion</button>
          <button type="button" aria-pressed="false" data-show="stars">Stars only</button>
          <button type="button" aria-pressed="false" data-show="lord">Horned Lord</button>
        </div>
        <p class="caption" id="reading" aria-live="polite">Jon’s Stallion. The bright star at the eye is Eta Herculis.</p>
      </div>
    </div>'''

def intro(note):
    return ''

def mast(page,title,deck,charts):
    bar=''.join('<a '+('aria-current="page" ' if key==page else '')+f'href="{key}.html">{caption}</a>' for key,caption in [('index','Paper'),('register','Register'),('methods','Methods')])
    head=hero(charts) if page=='index' else f'<div class="minor-head wrap"><p class="rubric">A sky for Westeros</p><h1>{title}</h1><p>{deck}</p></div>'
    return f'''<header class="mast"><nav class="wrap" aria-label="Research">
      <a class="identity" href="index.html">{WIND}<span>Westeros.org</span></a><div class="pages">{bar}</div>
      <a class="dome" href="../../dome/visitor.html">Observatory <span aria-hidden="true">↗</span></a>
      </nav>{head}</header>'''

def foot():
    return '''<footer class="end"><div class="wrap"><a class="identity" href="https://www.westeros.org/">'''+WIND+'''<span>Westeros.org</span></a>
    <p>Research for <i>The Maester’s Observatory</i><br>Working paper · 22 December 2026</p>
    <a href="#top">Back to the top ↑</a></div></footer>'''

def page(key,title,deck,content,charts,note=False):
    edit=''
    return f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · The Maester’s Observatory</title>
<meta name="description" content="{h(deck)}">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#091428">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M32 0L37 27 64 32 37 37 32 64 27 37 0 32 27 27Z' fill='%23c99447'/%3E%3C/svg%3E">
<link rel="stylesheet" href="../../dome/fonts/faces.css">
<link rel="stylesheet" href="paper.css"><script defer src="paper.js"></script>{edit}
</head><body class="{key}" id="top"><a class="skip" href="#begin">Skip to text</a>
{mast(key,title,deck,charts)}<main id="begin">{content}</main>{foot()}</body></html>'''

def fit(results):
    names=['29½ days','Generous','Shape only','30 days','30.4375 days']
    selector='<label for="clock">Reading of the Moon</label><select id="clock">'+''.join(f'<option value="{key}">{t}</option>' for key,t in zip(results,names))+'</select>'
    panels=[]
    for k,res in results.items():
        rows=[]
        for label,(code,v) in zip(SHORT,res['books'].items()):
            rate=v['total']/v['n']
            rows.append([f'<i title="{BOOKS[code]}">{label}</i>',v['n'],v['hits'],v['one'],v['total'],v['worst'],
                      f'<span class="meter" style="--pct:{min(100,rate/4*100):.3f}%"></span>{rate:.2f}'])
        tab=table(('Book','Groups','Hits','Within one','Total','Largest','Days / group'),rows,'results')
        a=res['dance']
        b=res['middle']
        aside=f'''<p class="comparison"><b>Two clocks for <i>Dance</i></b> &nbsp; {a['left']} + {a['right']} days, against {a['common']} with one clock. Splitting saves {a['saved']} {'day' if a['saved']==1 else 'days'}.</p>'''
        attr=' hidden' if k!='reference' else ''
        panels.append(f'<div class="result" data-clock="{k}"{attr}>'+tab+aside+'</div>')
    return f'''<figure class="inset fit"><div class="controls">{selector}</div>
      <div aria-live="polite">{''.join(panels)}</div><figcaption>Each book starts afresh. <b>Hits</b> count dates that can stay where they are. <b>Total</b> is the least combined movement in days. <b>Largest</b> is the smallest possible worst move. Each column has its own optimum. The article discusses the 29½-day reference. <a href="methods.html#calendar">Definitions</a></figcaption></figure>'''

def santafe_plate(charts):
    # Reuse the exact guide image and the seven registered stars. The second
    # view enlarges the fingertip area, with the same orientation throughout.
    rows=list(csv.DictReader(read(R/'santafe.csv').splitlines()))
    nights=[[row['evening_mdt'],*[float(row[f]) for f in ('plate_x','plate_y','gap_spica_deg',
        'mars_az_deg','mars_alt_deg','lowest_star_deg','sun_alt_deg','moon_alt_deg','moon_lit_pct','moon_midnight_deg')],int(row['inside'])] for row in rows]
    assert len(nights)==61 and sum(r[-1] for r in nights)==47 and nights[42][0]=='1999-06-12'
    art=figure(charts,'maid').split('</defs>',1)
    defs=art[0].split('<defs>',1)[1]
    plate=art[1].split('</svg>',1)[0]
    detail=plate.split('<g class="star"',1)[0]
    pos=' '.join(f'{r[1]:.3f},{r[2]:.3f}' for r in nights)
    x,y=nights[42][1:3]
    return f'''<figure class="observing santa-fe" id="mars-in-1999" aria-label="Watch Mars in May and June 1999">
  <div class="topline">
    <div><span class="overline">Santa Fe &nbsp; · &nbsp; 22:00 MDT</span><strong id="sf-day">12 June 1999</strong></div>
    <div class="sf-actions" hidden>
      <button id="sf-play" type="button" aria-label="Play the passage of Mars">Play</button>
      <button id="sf-may" type="button">31 May</button>
      <button id="sf-back" type="button">12 June</button>
    </div>
  </div>
  <div class="sf-pair">
    <svg viewBox="-20 90 637 895" role="img" aria-label="The Moonmaid with Spica at her fingertips">
      <defs>{defs}</defs>
      {plate}
      <rect x="258" y="540" width="338" height="292" stroke="#dfb673" stroke-width="1.8" stroke-dasharray="7 7" fill="#709bbd" fill-opacity=".08"/>
      <circle id="sf-small" cx="{x}" cy="{y}" r="11" fill="#ff9564" stroke="#ffdeb4" stroke-width="2"/>
    </svg>
    <svg viewBox="258 540 338 292" role="img" aria-labelledby="sf-name" aria-describedby="sf-description">
      <title id="sf-name">Mars passes Spica, enlarged</title>
      <defs>
        <radialGradient id="sf-flare"><stop stop-color="#ffdec4"/><stop offset=".18" stop-color="#ff9358" stop-opacity=".85"/><stop offset="1" stop-color="#fa5323" stop-opacity="0"/></radialGradient>
      </defs>
      <g opacity=".42" style="mix-blend-mode:screen">{detail}</g>
      <g transform="translate(474 618)"><circle r="30" fill="url(#glow-maid)"/><path d="M0 -16L1 -1L15 0L1 1L0 16L-1 1L-14 0L-1 -1Z" fill="#cfe4ff"/><circle r="4" fill="#f3faff"/>
        <text x="17" y="5" fill="#daedff">Spica</text></g>
      <polyline points="{pos}" fill="none" stroke="#e7b779" stroke-width="1.1" opacity=".8" stroke-dasharray="2 2"/>
      <g id="sf-red" transform="translate({x} {y})">
        <circle r="24" fill="url(#sf-flare)"/><circle r="4.3" fill="#ffccb1" stroke="#ff8465" stroke-width="1.5"/>
        <path d="M-10 0H-27" stroke="#ffbb99" stroke-width=".95"/><text x="-33" y="5" text-anchor="end" fill="#ffcfac">Mars</text>
      </g>
    </svg>
  </div>
  <div class="plate-controls sf-night" hidden>
    <label for="sf-range"><span>1 May <b>Evening in Santa Fe</b> 30 June</span><input type="range" min="0" max="60" step="1" value="42" id="sf-range" aria-label="Evening in 1999" aria-valuetext="12 June 1999"></label>
  </div>
  <div class="plate-data">
    <div class="values"><span>From Spica <b id="sf-gap">1.82°</b></span><span>Altitude <b id="sf-alt">42.7°</b></span><span>Bearing <b id="sf-az">196.4°</b></span><span>Sun <b id="sf-sun">−16.9°</b></span></div>
    <p id="sf-description">Mars is inside the seven-star boundary. All seven stars are up. The Moon is below the horizon.</p>
    <span class="sr-plate" id="sf-status" role="status"></span>
  </div>
  <figcaption>The close view follows Mars by the Moonmaid’s fingertips. The drawing stays upright so you can watch the planet change direction. At each date we measure altitude and bearing from Santa Fe. <a href="santafe.csv" download>61 evenings</a> · <a href="methods.html#santafe-test">How to check</a></figcaption>
</figure>
<script type="application/json" id="sf-positions">{json.dumps(nights,separators=(',',':'))}</script>
<script defer src="santafe.js"></script>'''


def charts_and_tables(charts,results):
    plates=f'''<figure class="pair"><div class="diptych"><div>{figure(charts,'cat')}<span>Shadowcat</span></div><div>{figure(charts,'sword')}<span>Sword of the Morning</span></div></div><figcaption>The Shadowcat reaches into Virgo. The Sword reaches into Eridanus. Each drawing uses its own scale. <a href="register.html#drawings">Identify the stars</a></figcaption></figure>'''
    bearings=table(('Test','Fixed declination','Terrestrial variation'),[
        ('Jon’s Sword at dawn',36,20),('Jaime’s four figures',184,139),
        ('Davos’s three bearings',308,313),('All three scenes',36,0)])
    chase=table(('Event','Worksheet','Trial A','Trial B'),[
        (f'<a href="{URL}A{n}:I{n}">{title}</a>',col,a,b) for n,title,col,a,b in [
        (188,'Climb and capture','11 Sept','13 Sept','22 Sept'),(198,'Death of Qhorin','28 Sept','24 Sept','9 Oct'),
        (209,'Meeting Mance','15 Oct','15 Oct','15 Oct'),(219,'Attack on the Fist','1 Nov','1 Nov','1 Nov')]]+
        [('Intervals in days','17 · 17 · 17','11 · 21 · 17','17 · 6 · 17')])
    bands=table(('Code','Reading','Allowed phase units'),[(code,moon.CODES[code],' or '.join(f'{a} to {b}' for a,b in windows)) for code,windows in moon.BANDS.items()])
    omit=table(('After one omission','Groups left','Days per remaining group'),[(name,data['n']-1,' to '.join(f'{x:.2f}' for x in results['reference']['omit'][key])) for name,(key,data) in zip(SHORT,results['reference']['books'].items())])
    headstars='''<figure class="observing" id="headstars" aria-label="Test Arianne’s view of the Moonmaid">
  <div class="topline">
    <div><span class="overline">Shandystone &nbsp; · &nbsp; 24° N</span><strong>Above the Moonmaid</strong></div>
    <label><span class="sr-plate">Try a reading</span>
      <select id="example" aria-label="Choose a reading for Arianne">
        <option value="jon-late">2067 &nbsp;·&nbsp; Over the hair</option>
        <option value="arianne">2068 &nbsp;·&nbsp; Count back from Dorne</option>
        <option value="jon-sheet">2067 &nbsp;·&nbsp; Worksheet date</option>
        <option value="jon-early">2067 &nbsp;·&nbsp; Eight nights later</option>
        <option value="jon-march">2067 &nbsp;·&nbsp; Two head stars</option>
        <option value="jon-april">2067 &nbsp;·&nbsp; Above the eye</option>
        <option value="march">1956 &nbsp;·&nbsp; A March departure</option>
        <option value="current">2035 &nbsp;·&nbsp; Observatory</option>
        <option value="free" disabled>Choose another reading</option>
      </select>
    </label>
  </div>
  <div class="plate-frame"><canvas id="headmap" role="img" aria-label="The seven stars of the Moonmaid" aria-describedby="height-report"></canvas></div>
  <div class="plate-controls">
    <label><span>Night <b id="plate-day"></b></span><input aria-label="Nights after capture" id="shift" type="range" min="140" max="280" step="1" value="248"></label>
    <label><span>Hour <b id="plate-time"></b></span><input aria-label="Local solar time at Shandystone" id="instant" type="range" min="-300" max="330" step="1" value="135"></label>
  </div>
  <div class="plate-data" aria-live="polite">
    <div class="values"><span>Moon <b id="mz"></b></span><span>Porrima <b id="pz"></b></span><span>Minelauva <b id="hz"></b></span><span>Stars up <b id="up"></b></span></div>
    <p id="height-report"></p>
  </div>
  <figcaption><span id="origin"></span> Drag the controls to change the departure alone. Stars below a level horizon appear dimmed. The disc is enlarged. <a href="methods.html#orbits">How to read the angles</a></figcaption>
  <noscript>Choose a browser with JavaScript to move the sky. The principal readings are given below.</noscript>
</figure>
<script defer src="../../dome/astronomy.js"></script>
<script defer src="../../dome/catalogue.js"></script>
<script defer src="shandystone.js"></script>'''
    return dict(santafesky=santafe_plate(charts),headstars=headstars,plates=plates,fit=fit(results),bands=bands,omission=omit,downloads=DOWNLOADS,
        bearings='<figure class="inset">'+bearings+'<figcaption>Possible starting positions out of 365. The last row requires all three observations on their respective nights.</figcaption></figure>',
        pursuit='<figure class="inset">'+chase+'<figcaption>All dates fall in 299 AC on the worksheet’s calendar. The first interval is measured to the duel. The last fire belongs to the preceding evening.</figcaption></figure>',
        equation='<div class="equation">phase = 30 × fractional part of ((<i>d</i> + <i>t</i> + <i>s</i> − <i>E</i>) / <i>P</i>)</div>')

def essay(key,md,widgets,note=''):
    source=markdown.markdown(read(R/md),extensions=['attr_list','tables','fenced_code'])
    source=re.sub(r'<table>.*?</table>',lambda match:'<div class="table-wrap" role="region" aria-label="Source table" tabindex="0">'+match[0]+'</div>',source,flags=re.S)
    for k,widget in widgets.items():
        source=source.replace('<!-- '+k+' -->',widget)
    assert '<!-- ' not in source
    toc=[('foreword','Personal note')] if note else []
    toc.extend(re.findall(r'<h2 id="([^"]+)">(.*?)</h2>',source))
    shorter={'sky':'Constellations', 'bearings':'Stellar observations','moonmaid':'The Moonmaid','pursuit':'The Frostfangs',
             'year':'The Observatory', 'choices':'1900–2099', 'dorne':'Shandystone', 'backwards':'Relative dates',
             'desktop':'Planetarium software', 'writing':'Composition', 'santafe':'Santa Fe in 1999', 'orbits':'Shared orbits','moon':'Lunar chronology','drafts':'Manuscripts','sources':'Sources and methods',
             'evidence':'Evidence and dates','calendar':'Lunar calculation','composition':'Draft witnesses',
             'directions':'The geometry','repeat':'Reproduction'}
    anchors=''.join(f'<a href="#{tag}">{shorter.get(tag,name)}</a>' for tag,name in toc)
    section='<nav class="contents" aria-label="In this paper"><span>Contents</span>'+anchors+'<button type="button" class="print">Print this paper</button></nav>'
    return '<div class="paper wrap">'+section+'<article>'+intro(note)+source+'</article></div>'

def register(rows,pins):
    options=[('','All five books')]+list(BOOKS.items())
    select=''.join(f'<option value="{k}">{label}</option>' for k,label in options)
    entries=[]
    for e in rows:
        book=e['book']
        ix=e['id']
        r=e['sheet_row']
        day=e['sheet_date']
        p=e['phase']
        offset=e['evening_offset'].replace(':',' to ').replace('-','−')
        linked=' · group '+e['group'] if ix in ('15','47') else ''
        badge=f'{p} · {moon.CODES[p]}{linked}' if p else 'Context'
        entries.append(f'''<article class="entry" id="r{ix}" data-book="{book}" data-use="{int(bool(p))}">
          <div class="meta"><a href="#r{ix}" class="number">№ {int(ix):02}</a><span>{h(badge)}</span></div>
          <div><h3><span>{book}</span> {h(e['viewpoint'])}</h3>
          <p>{h(e['note'])}</p></div>
          <div class="anchor-date"><a href="{URL}A{r}:I{r}">Row {r} ↗</a><span>{day}</span><span>Evening {h(offset)}</span></div></article>''')
    drawings=[]
    for key in dict.fromkeys(r['key'] for r in pins):
        grp=[p for p in pins if p['key']==key]
        name=h(grp[0]['drawing'])
        url='../../dome/guide/index.html#'+VIEW.get(key,key)
        tab=table(('Landmark','Star','HIP','Region'),[[h(p[k]) for k in ('landmark','star','hip','region')] for p in grp])
        drawings.append(f'<section class="drawing" id="p-{key}"><div><a href="{url}"><img width="260" height="210" loading="lazy" src="../../dome/guide/figures/{key}.webp" alt="View {name} in the Observatory guide"></a></div><div><h3><a href="{url}">{name} ↗</a></h3>{tab}</div></section>')
    return f'''<div class="wrap register-page">
       <nav class="tabs" aria-label="Choose a register"><a href="#passages">99 passage notes</a><a href="#drawings">16 drawings</a><a href="methods.html">How to read the codes ↗</a></nav>
       <section id="passages"><div class="head-sub"><h2>Passage notes</h2><a href="passages.csv" download>Download CSV ↓</a></div>
         <p>Each note gives the English viewpoint, a link to the Timeline row, its proposed date in AC and the evening offset we used. Several notes can refer to one event. Entry 24 was a conjecture and has been left out.</p>
         <form class="filters" role="search">
           <label>Find a passage<input id="query" type="search" placeholder="Jon, Thief, moonrise…" autocomplete="off"></label>
           <label>Book<select id="book">{select}</select></label>
           <label>Evidence<select id="use"><option value="">All observations</option><option value="1">Used for phases</option><option value="0">Context only</option></select></label>
           <button type="reset">Show all</button>
         </form>
         <p id="count" aria-live="polite">99 notes</p>
         <div id="observations">{''.join(entries)}</div>
       </section>
       <section id="drawings">
         <div class="head-sub"><h2>Star assignments</h2><a href="stars.csv" download>Download CSV ↓</a></div>
         <p>Each landmark in the artwork is pinned to a catalogue star. HIP is the Hipparcos identifier. The panels link to the corresponding plates in the guide. The same seven stars can carry the Stallion and the Horned Lord, or the Ice Dragon with or without a rider.</p>
         <div class="jump-pins">{''.join(f'<a href="#p-{r["key"]}">{h(r["drawing"])}</a>' for r in pins if r["plate_order"]=="1")}</div>
         {''.join(drawings)}
       </section></div>'''

def firmament():
    # Wider field surrounding the seven stars. The precise positions of the
    # seven bright anchors belong to the switchable plate, kept separate.
    v=fields()['horse']['field']
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1280 -290 3400 1570" fill="#dbe4ff">'+''.join(
       f'<circle cx="{x}" cy="{y}" r="{max(1.05,4.7-m*.048):.2f}" opacity="{max(.2,.99-m*.011):.2f}"/>'
       for x,y,m in zip(v[::3],v[1::3],v[2::3]))+'</svg>'


def pages(note=''):
    charts=fields()
    rows=moon.records()
    pins=check_drawings(charts)
    results={name:moon.analysis(rows,*s) for name,s in moon.SETTINGS.items()}
    blocks=charts_and_tables(charts,results)
    return {
       'index.html':page('index','A sky for Westeros','A study of the stars and the Moon in A Song of Ice and Fire.',
           essay('paper','paper.md',blocks,note),charts,bool(note)),
       'methods.html':page('methods','Methods','How to repeat the calculations and test a different reading.',
           essay('methods','methods.md',blocks),charts),
       'register.html':page('register','The registers','Passage references from the five novels and the catalogue stars behind the drawings.',
           register(rows,pins),charts)
    }


if __name__=='__main__':
    if sys.argv[1:]==['--stars']:
        with (R/'stars.csv').open('w',encoding='utf-8',newline='') as stream:
            out=csv.writer(stream,lineterminator='\n')
            out.writerow(('drawing','key','landmark','star','hip','region','plate_order'))
            out.writerows(assignments(fields()))
        check_drawings(fields())
        print('Updated star assignments')
        sys.exit(0)
    note=''
    (R/'firmament.svg').write_text(firmament(),encoding='utf-8')
    for name,value in pages(note).items():
        (R/name).write_text(value,encoding='utf-8',newline='\n')
        print('Built',name)
