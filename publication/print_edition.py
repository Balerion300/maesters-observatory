"""Typeset the review copy from the same paper and CSV files.
Requires reportlab and Pillow with WebP support. No network access.
Personal drafts and local file URLs never enter the PDF.
"""
from pathlib import Path
from html import escape
import argparse, csv, io, json, os, re, sys, math
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph

P=Path(__file__).resolve().parent
R=P/'research'
D=P.parent/'dome'
sys.path.insert(0,str(R))
import moon

data=json.loads((D/'guide/charts.js').read_text(encoding='utf-8').split('const chartFields = ')[1].strip().rstrip(';'))
for f,name in [('UncialAntiqua-Regular.ttf','Uncial'),('Marcellus-Regular.ttf','Marcellus')]:
    pdfmetrics.registerFont(TTFont(name,str(D/'fonts'/f)))
windows=Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'
georgia=[windows/('georgia'+s+'.ttf') for s in ('','b','i','z')]
if all(f.is_file() for f in georgia):
    fonts=['G','GB','GI','GZ']
    for name,file in zip(fonts,georgia): pdfmetrics.registerFont(TTFont(name,str(file)))
    pdfmetrics.registerFontFamily('G',normal='G',bold='GB',italic='GI',boldItalic='GZ')
else:
    fonts=['Times-Roman','Times-Bold','Times-Italic','Times-BoldItalic']
B,BOLD,I,BI=fonts
mark='Marcellus'
NAVY='#132338'
INK='#1b2837'
GOLD='#93662c'
CREAM='#f4ddaf'
GRAY='#425268'
LINE='#cbbd9e'
NIGHT='#03070d'
W,H=A4
LEFT=53
RIGHT=W-53
WIDTH=RIGHT-LEFT
read=lambda p:p.read_text(encoding='utf-8-sig')
raw=read(R/'paper.md')
parts={}
for v in re.split(r'^## ',raw,flags=re.M)[1:]:
    title,body=v.split('\n\n',1)
    key=title.split('{#')[1].strip('}')
    parts[key]=[title.split(' {')[0]]+body.strip().split('\n\n')
chapters=moon.records()
fits=moon.analysis(chapters)
gs='https://docs.google.com/spreadsheets/d/1ZsY3lcDDtTdBWp1Gx6mfkdtZT6-Gk0kdTGeSC_Dj7WM/edit?gid=8#gid=8&range='
rowlinks={'register.html#r'+e['id']:gs+'A'+e['sheet_row']+':I'+e['sheet_row'] for e in chapters}
def clean(s):
    return s.replace('–','-').replace('—','-').replace('‑','-').replace('−','-').replace('\u00a0',' ')
def face(s):
    return re.sub(r'\*([^*]+?)\*',r'<i>\1</i>',re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',escape(clean(s))))
def rich(s):
    out=[]
    prev=0
    for m in re.finditer(r'\[([^\]]+)\]\(([^)]+)\)',s):
        out.append(face(s[prev:m.start()]))
        label=face(m.group(1))
        href=rowlinks.get(m.group(2),m.group(2))
        if href.startswith('https://'):
            label=f'<a href="{escape(href,quote=True)}" color="#185172">{label}</a>'
        out.append(label)
        prev=m.end()
    out.append(face(s[prev:]))
    return ''.join(out)

def col(s):
    return HexColor(s)
def line(x,y,x1,y1,color=LINE,w=.55):
    c.setLineWidth(w);c.setStrokeColor(col(color));c.line(x,y,x1,y1)
def box(x,y,w,b,color):
    c.setFillColor(col(color));c.rect(x,y,w,b,fill=1,stroke=0)
def label(x,y,s,font=mark,pt=10,color=NAVY,align='left'):
    w=pdfmetrics.stringWidth(clean(s),font,pt)
    left=x if align=='left' else x-w if align=='right' else x-w/2
    assert left>=0 and left+w<W+1,(s,left,w)
    c.setFillColor(col(color));c.setFont(font,pt)
    c.drawString(left,y,clean(s))
    return w
def star(x,y,r,color=CREAM):
    c.setFillColor(col(color))
    c.circle(x,y,.23*r,fill=1,stroke=0)
    p=c.beginPath()
    p.moveTo(x,y+r)
    for dx,dy in ((.102,.1),(.89,0),(.102,-.1),(0,-1),(-.102,-.1),(-.89,0),(-.102,.1)):
        p.lineTo(x+r*dx,y+r*dy)
    p.close()
    c.drawPath(p,fill=1,stroke=0)
def chart(tag,index,l,b,w,z):
    # Draw the reference plate in the guide's tangent coordinates. Stars and
    # their crosses remain independent vector marks in the PDF.
    field=data[tag]
    name,what,pins,(x,y,ww,hh)=field['plates'][index]
    field={**field,**field.get('variants',{}).get(name,{})}
    k=min(w/field['w'],z/1000)
    mid=l+w/2
    f=lambda i:mid+(i-field['w']/2)*k
    g=lambda j:b+z/2+(500-j)*k
    im=ImageReader(str(D/'guide/figures'/(name+'.webp')))
    c.saveState()
    c.setBlendMode('Screen')
    c.drawImage(im,f(x),g(y+hh),ww*k,hh*k)
    c.restoreState()
    s=field['field']
    for a,t,m in zip(s[::3],s[1::3],s[2::3]):
        if not (l+4<f(a)<l+w-4 and b+5<g(t)<b+z-5): continue
        c.setFillColor(col('#65738a' if m>39 else '#9cabbd'))
        c.circle(f(a),g(t),max(.17,.57-.005*m),fill=1,stroke=0)
    for j,(a,t,m) in enumerate(field['stars'][:len(pins)]):
        star(f(a),g(t),max(2.9,(24-m*.26)*k),CREAM if j in (0,4) else '#e6f4ff')
    return f,g

def paragraph(s,font=B,pt=None,lead=None,color=INK,gap=None,left=LEFT,w=WIDTH):
    global top
    pt=pt or size
    lead=lead or pt*1.436
    p=Paragraph(rich(s),ParagraphStyle('copy',fontName=font,textColor=col(color),fontSize=pt,leading=lead,allowWidows=0,spaceAfter=0))
    _,height=p.wrap(w,H)
    p.drawOn(c,left,top-height)
    top-=height+(pt*.86 if gap is None else gap)

def h3(s):
    global top
    top-=5
    assert label(LEFT,top-16,s,mark,16.3,GOLD)<WIDTH+1
    top-=26
def head(n,slug,title,kicker,pt=11.4):
    global top,size,no
    no=n;size=pt
    c.bookmarkPage(slug)
    c.addOutlineEntry(clean(title),slug)
    label(LEFT,H-41,'WESTEROS.ORG',mark,9.3,GOLD)
    label(RIGHT,H-41,'THE MAESTER’S OBSERVATORY',mark,9,GRAY,'right')
    line(LEFT,H-51,RIGHT,H-51)
    label(LEFT,H-79,kicker.upper(),mark,10,GOLD)
    fs=min(28.3,WIDTH/pdfmetrics.stringWidth(clean(title),mark,1.0))
    label(LEFT,H-114,title,mark,fs,NAVY)
    top=H-136
def end(foot):
    line(LEFT,48,RIGHT,48)
    star(LEFT+5,31,5.4,GOLD)
    assert label(LEFT+19,27,foot,mark,8.5,GRAY)<WIDTH-55
    label(RIGHT,27,str(no),mark,11,GOLD,'right')
    print(no,'bottom margin',round(top,1))
    if top<55: low.append((no,round(top,1)))
    c.showPage()
def prose(key,*indices,**kwargs):
    for i in indices:
        v=parts[key][i]
        if v.startswith('### '):h3(v[4:])
        else:
            assert not v.startswith(('|','<!--')),v[:18]
            paragraph(v,**kwargs)
def tab(headers,rows,widths,rowh=23,fontsize=10.4):
    global top
    assert abs(sum(widths)-1)<.01
    top-=3
    for idx,row in enumerate([headers,*rows]):
        if idx==0:box(LEFT,top-rowh,WIDTH,rowh,NAVY)
        elif idx%2==1:box(LEFT,top-rowh,WIDTH,rowh,'#f1efe9')
        x=LEFT
        for item,frac in zip(row,widths):
            w=frac*WIDTH
            f=mark if not idx or len(str(item))>10 else B
            p=min(fontsize,(w-12)/max(1,pdfmetrics.stringWidth(clean(str(item)),f,1)))
            assert p>=8.25,(row,p)
            label(x+8,top-rowh/2-p*.34,str(item),f,p,CREAM if not idx else INK)
            x+=w
        top-=rowh
    line(LEFT,top,RIGHT,top)
    top-=12
def twin(first,second,cap1,cap2,height=173):
    global top
    top-=4
    box(LEFT,top-height,WIDTH,height,NAVY)
    line(W/2,top-height+13,W/2,top-13,'#384b62')
    for o,tag,cap in [(0,first,cap1),(1,second,cap2)]:
        x=LEFT+o*WIDTH/2
        chart(*tag,x+8,top-height+29,WIDTH/2-16,height-35)
        label(x+WIDTH/4,top-height+12,cap,mark,10.5,CREAM,'middle')
    top-=height+13

def santa_fe():
    global top
    rows=list(csv.DictReader(read(R/'santafe.csv').splitlines()))
    assert rows[42]['evening_mdt']=='1999-06-12'
    points=[(float(row['plate_x']),float(row['plate_y'])) for row in rows]
    height=178
    split=LEFT+148
    bottom=top-height
    box(LEFT,bottom,WIDTH,height,NAVY)
    f,g=chart('maid',0,LEFT+4,bottom+3,140,height-5)
    line(split,bottom+8,split,top-8,'#465770',.5)
    x,y=points[42]
    c.setFillColor(col('#ff9461'))
    c.circle(f(x),g(y),1.9,fill=1,stroke=0)
    # The same projection and image at higher magnification. Clip the plate
    # to the detail window, then draw the path above the underlying hand.
    k=.695
    X=lambda v:(split+RIGHT)/2+(v-419)*k
    Y=lambda v:top-79-(v-697)*k
    image,_,_,(a,b,w,h)=data['maid']['plates'][0]
    c.saveState()
    clip=c.beginPath()
    clip.rect(split+2,bottom+24,RIGHT-split-3,height-26)
    c.clipPath(clip,stroke=0)
    c.setBlendMode('Screen')
    c.setFillAlpha(.37)
    c.drawImage(ImageReader(str(D/'guide/figures'/(image+'.webp'))),X(a),Y(b+h),w*k,h*k)
    c.restoreState()
    for i,point in enumerate(points):
        xx,yy=point
        c.setFillColor(col('#dcb17d'))
        c.circle(X(xx),Y(yy),1.15 if i%5==0 else .58,fill=1,stroke=0)
    sx,sy=data['maid']['stars'][0][:2]
    star(X(sx),Y(sy),7,'#e1eeff')
    label(X(sx)+13,Y(sy)-3,'Spica',B,11,'#e1eeff')
    c.setFillColor(col('#ffc197'))
    c.circle(X(x),Y(y),3.7,fill=1,stroke=0)
    c.setFillColor(col('#f77b47'))
    c.circle(X(x),Y(y),2.6,fill=1,stroke=0)
    line(X(x)-7,Y(y),X(x)-32,Y(y),'#f8bc96',.6)
    label(X(x)-37,Y(y)-3,'Mars, 12 June',B,11,'#ffc29a','right')
    for day,title,offset,alignment in [(0,'1 May',-16,'right'),(-1,'30 June',16,'left')]:
        xx,yy=points[day]
        line(X(xx),Y(yy),X(xx)+offset*.74,Y(yy),'#aa9472',.5)
        label(X(xx)+offset,Y(yy)-3,title,mark,9.5,CREAM,alignment)
    label((split+RIGHT)/2,bottom+10,'61 evenings at the same hour     /     1.82° from Spica on 12 June',mark,8.5,'#c7d7e8','center')
    top-=height+13


def head_stars():
    # Coordinates reproduced by comparison.py, angular offsets near the
    # centre of a stereographic chart. Symbols for the Moon are enlarged.
    global top
    height=178
    box(LEFT,top-height,WIDTH,height,NAVY)
    line(W/2,top-height+10,W/2,top-10,'#384b62')
    for j,(points,title) in enumerate((
        ([(3.58, -9.666), (-6.141, -4.78), (-2.971, 5.311), (2.998, 4.887), (-8.471, -16.34), (-4.531, -18.424), (1.618, -3.162), (-2.989, 9.099)],'Night +248    /    02:15'),
        ([(7.352, -8.283), (-3.316, -6.138), (-2.938, 4.424), (2.928, 5.607), (-2.522, -17.893), (1.824, -18.872), (3.737, -2.525), (4.569, 10.722)],'Night +182    /    02:21'))):
        x0=LEFT+WIDTH*(.25+.5*j)
        def transform(x,y):return x0+x*4.3,top-62+4.3*y
        coords=[transform(*p) for p in points]
        if j==1:
            edge=[transform(*p) for p in [(-29.726, -6.122), (-15.135, -6.448), (0.0, -6.562), (15.135, -6.448), (29.726, -6.122)]]
            c.saveState()
            rect=c.beginPath()
            rect.rect(W/2+6,top-height+28,WIDTH/2-12,height-36)
            c.clipPath(rect,stroke=0)
            for x1,x2 in zip(edge,edge[1:]):line(*x1,*x2,'#ac9568',.52)
            c.restoreState()
            label(RIGHT-20,top-85,'Horizon',mark,8.5,CREAM,'right')
        for start,end in ((2,3),(3,6),(6,0),(6,1),(1,4),(4,5),(5,6)):
            dim=j and (start in (0,4,5) or end in (0,4,5))
            c.saveState()
            if dim:c.setDash(2,2)
            line(*coords[start],*coords[end],'#56738a' if dim else '#92abc5',.7)
            c.restoreState()
        for i,(x,y) in enumerate(coords[:7]):
            dim=j and i in (0,4,5)
            star(x,y,5.6 if i in (2,3) else 4.4,'#748ca5' if dim else CREAM if i in (2,3) else '#c6e4ff')
        x,y=coords[7]
        c.setFillColor(col(CREAM))
        c.circle(x,y,3.8,stroke=0,fill=1)
        label(x+12,y-2,'Moon',mark,9.1,CREAM)
        for i,name,sgn in ((2,'Minelauva',-1),(3,'Porrima',1)):
            x,y=coords[i]
            line(x+6*sgn,y-2,x+17*sgn,y-6,'#b19b7c',.5)
            label(x+20*sgn,y-9,name,mark,9.2,CREAM,'right' if sgn==-1 else 'left')
        label(x0,top-height+11,title,mark,10.4,'#d7e3ed','center')
    top-=height+10

def cover():
    c.bookmarkPage('cover')
    c.addOutlineEntry('A sky for Westeros','cover')
    box(0,0,W,H,'#081527')
    box(0,267,W,302,'#11233a')
    for y in (267,569):line(0,y,W,y,'#b79661',.5)
    line(W/2,283,W/2,550,'#516178',.38)
    label(W/2,H-68,'W E S T E R O S . O R G',mark,10,CREAM,'middle')
    star(W/2,H-99,14,CREAM)
    label(W/2,H-166,'A sky for Westeros','Uncial',43.8,'#ffeac6','middle')
    label(W/2,H-210,'Reconstructing a maester’s star chart from the books',I,14.4,'#e6eaf2','middle')
    label(W/2,H-232,'of A Song of Ice and Fire',I,14.4,'#e6eaf2','middle')
    for i,name in enumerate(('Jon’s Stallion','Ygritte’s Horned Lord')):
        chart('horse',i,19+i*W/2,306,W/2-38,250)
        label((i+.5)*W/2,285,name,mark,12.4,CREAM,'middle')
    label(W/2,218,'The same seven stars in Hercules carry both drawings.',I,13.2,CREAM,'middle')
    label(W/2,194,'The eye of the horse marks the point of the lord’s sword.',I,13.2,CREAM,'middle')
    line(W/2-37,153,W/2+37,153,'#a59272')
    label(W/2,104,'THE MAESTER’S OBSERVATORY',mark,11.8,CREAM,'middle')
    label(W/2,78,'Research paper for review     /     22 December 2026',mark,10.5,'#c3d1df','middle')
    c.showPage()

def body():
    global top
    head(2,'sky',parts['sky'][0],'I   /   The premise',10.87)
    prose('sky',1,2,3,4,5,6,7)
    twin(('cat',0),('sword',0),'Shadowcat','Sword of the Morning',136)
    paragraph('Eleven patterns, sixteen drawings, 86 stars and one possible extra jewel. The browser edition gives the Hipparcos identifier of every landmark.',pt=10.3,color=GRAY)
    end('The drawings in this edition are proposals for the Observatory.')

    head(3,'eye','Whose eye is it?','II   /   Navigation',11.9)
    prose('sky',11)
    twin(('ice',0),('ice',1),'The dragon’s eye','The rider’s eye',180)
    prose('sky',12)
    h3('One star, four latitudes')
    paragraph('Polaris is about 0.74° from the north celestial pole in our catalogue. To a good approximation its height above a level horizon gives the observer’s latitude. As one travels south the blue eye comes down with the rest of the northern sky.')
    tab(['Lookout','Latitude','Lowest altitude','Highest altitude'],[
        ['Skirling Pass','66° N','65.3°','66.7°'],['Winterfell','54° N','53.3°','54.7°'],
        ['Dragonstone','37° N','36.3°','37.7°'],['Oldtown','26° N','25.3°','26.7°']],(.28,.2,.26,.26))
    paragraph('The limits describe a complete turn of the sky at epoch J2000. Daylight and buildings will shorten the visible part of that turn.',I,10.5,color=GRAY)
    end('Compare A Clash of Kings, Bran V, and A Storm of Swords, Bran II.')

    head(4,'bearings',parts['bearings'][0],'III   /   Directions and hours',11.25)
    prose('bearings',1,2,3)
    tab(['Test','Long nights','Ordinary seasons'],[
        ['Sword at dawn',36,20],['Jaime’s four figures',184,139],['Davos at sea',308,313],['All three scenes',36,0]],(.43,.27,.3))
    paragraph('Possible starting positions out of 365. The last row requires all three observations on their respective nights.',I,10.3,color=GRAY)
    prose('bearings',5,6,7,8)
    end('Counting only stars above the geometric horizon. See bearings.py.')

    head(5,'moonmaid',parts['moonmaid'][0],'IV   /   The wandering lights',11.21)
    prose('moonmaid',1,2)
    height=178
    box(LEFT,top-height,WIDTH,height,NAVY)
    chart('maid',0,LEFT+27,top-height+8,137,height-16)
    points=data['maid']['labels']
    label(LEFT+198,top-33,'The Moonmaid in Virgo',mark,17,CREAM)
    for i,role in [(2,'Hair'),(3,'Eye'),(6,'Clasp'),(0,'Fingertips')]:
        j=[2,3,6,0].index(i)
        name,_,hip=points[i]
        if i==6:name='Theta Virginis'
        y=top-64-j*27
        label(LEFT+198,y,role,mark,10.2,'#b4cbe0')
        label(LEFT+270,y,name,B,10.4,'#f2eee6')
        label(RIGHT-20,y,'HIP '+str(hip),mark,9.5,'#c7d4e2','right')
        if j<3:line(LEFT+198,y-9,RIGHT-20,y-9,'#354861')
    top-=height+13
    prose('moonmaid',3,4,5,6)
    end('The illustrated target at Shandystone is one possible reading of The Queenmaker.')

    head(6,'year',parts['year'][0],'V   /   The working stellar chronology',11.24)
    prose('year',1,2)
    tab(['Night','Place','Solar time','The sky'],[
        ['0','Skirling Pass','19:00, 21:00','Mars is 3.7° from Spica'],
        ['+56','The road','20:29','All 29 stars are up'],
        ['+81','Beyond the Wall','08:16','Rigel bears 180.2°'],
        ['+98','Castle Black','16:27','All seven stars are climbing'],
        ['+115','Dragonstone','18:44, 20:00','Galley northwest, then Moon clear'],
        ['+158','Shandystone','03:02','Neither head star is up'],
        ['+193','The Blackbird','21:15','Mars is 12° north of west']],(.11,.25,.222,.418),21,10.05)
    paragraph('Count each night by its evening. The 2 December dawn belongs to the night of 1 December. Sam’s night is one example within the voyage.',I,10.25,color=GRAY)
    prose('year',5,6,7,8)
    end('The positions are geocentric. The model turns all nine bodies together and keeps the stars fixed.')

    head(7,'choices',parts['choices'][0],'VI   /   Two centuries of trials',10.94)
    prose('choices',1)
    tab(['Reference date','Turn','Stars','Fixed dates','Within one','Within two'],[
        ['26 Sept 1956','-139°','4 / 4',12,16,17],['21 Oct 1988','-159°','4 / 4',13,14,18],
        ['12 Oct 2035','-146°','4 / 4',11,15,17],['15 Nov 2067','-172°','4 / 4',15,21,24],
        ['13 Feb 2068','-172°','1 / 4',12,15,20]],(.223,.111,.111,.187,.18,.188),23)
    prose('choices',3,4,5,6,7,8)
    end('The four scenes are the Sword, the Crown, the rising Stallion and the stars at Dragonstone.')

    head(8,'dorne',parts['dorne'][0],'VII   /   A view from the ruins',10.97)
    prose('dorne',1,2)
    head_stars()
    paragraph('Left, the November 2067 model. Right, the later of our two 1956 starts. The Moon symbol is enlarged. Dashed lines descend below the horizon. Both charts have the same angular scale.',I,10.16,color=GRAY)
    prose('dorne',4,5,6,7)
    end('A Feast for Crows, The Queenmaker, Cersei V and The Princess in the Tower. See comparison.py.')

    head(9,'backwards',parts['backwards'][0],'VIII   /   The interval to Dorne',11.42)
    prose('backwards',1)
    tab(['Witness','Start with Jon','Start with Arianne'],[
        ['Jon in the pass','Mars in the Moonmaid','Outside, 40° from Spica'],
        ['Jaime','Overhead at 19:44','Overhead at 13:55 in daylight'],
        ['Jon at dawn','Hilt at 175.1°','Hilt at 190.9°'],
        ['Jon at dusk','Seven stars climbing','Sun never 8° down'],
        ['Davos','Galley up, Dubhe northwest','One star down, Dubhe northeast'],
        ['Sam','Mars north of west','Mars below horizon in test'],
        ['Bran (model)','Days lengthening','Days shortening']],(.225,.363,.412),23)
    prose('backwards',3,4,5,6,7)
    end('The same Shandystone sky falls on night +248 in one count and +158 in the other.')

    head(10,'pursuit',parts['pursuit'][0],'IX   /   A journey measured in nights',11.34)
    prose('pursuit',1)
    tab(['Event','Worksheet','Trial A','Trial B'],[
        ['Climb and capture','11 Sept','13 Sept','22 Sept'],['Death of Qhorin','28 Sept','24 Sept','9 Oct'],
        ['Meeting Mance','15 Oct','15 Oct','15 Oct'],['Attack on the Fist','1 Nov','1 Nov','1 Nov'],
        ['Intervals in days','17 / 17 / 17','11 / 21 / 17','17 / 6 / 17']],(.38,.22,.20,.20),26)
    paragraph('All four dates fall in 299 AC on the worksheet’s calendar. Compare the entries on rows 188, 198, 209 and 219. The date of the last fire is one day before the duel.',I,10.8,color=GRAY)
    prose('pursuit',3,4,5)
    h3('The lower bound')
    paragraph('Six days before Jon arrives with Rattleshirt, a hound attacks Ghost. That gives the journey to Mance a minimum duration. It gives the earlier pursuit no precise length. See *A Storm of Swords*, Jon I.')
    end('Timeline dates are counters in a reader reconstruction of the story.')

    head(11,'climb','How many nights on the run?','X   /   Testing the proposed dates',11.6)
    prose('pursuit',7)
    tab(['Evening','Shared view','Moon up two hours later','Days to duel'],[
        ['11 Sept','None','No',13],['12 Sept','20:57-21:01','No',12],['13 Sept','20:52-21:52','Yes',11],
        ['14 Sept','20:48-22:40','Yes',10],['15 Sept','20:45-23:25','Yes',9]],(.18,.23,.37,.22),23)
    paragraph('At Skirling Pass, 66° north. Require the Thief inside the Moonmaid, all seven stars in view, the Sun 12° down and a rising Moon at least 60% illuminated. Times are local solar time.',I,10.5,color=GRAY)
    prose('pursuit',8,9,10)
    paragraph(parts['pursuit'][11].split('[Reproduce')[0].strip(),color=GRAY,pt=10.8)
    end('The two autumn trials use different lunar planes. See sky.py.')

    head(12,'moon',parts['moon'][0],'XI   /   Comparing the five books',11.18)
    prose('moon',1,2)
    paragraph('For each book slide a 29½-day lunar calendar past the proposed dates. Allow about four days for a full moon and accept either half where the hour does not decide the issue. Find the best result for each column independently.')
    tab(['Book','Groups','Hits','Within one','Total days','Largest move'],
        [[name,v['n'],v['hits'],v['one'],v['total'],v['worst']] for name,v in
            zip(('Game','Clash','Storm','Feast','Dance'),fits['books'].values())],(.16,.14,.12,.19,.18,.21),22.5)
    paragraph('Hits count unchanged dates. Within one allows a one-day shift. Total days minimize combined movement. The last column minimizes the largest single move, in days.',I,10.2,color=GRAY)
    prose('moon',5,6,7)
    end('Each book receives a separate starting point. See moon.py.')

    head(13,'drafts','Before and after the split','XII   /   The composition of A Dance with Dragons',11.6)
    prose('drafts',1)
    paragraph(parts['drafts'][2].replace(' Moving one chapter past another viewpoint can leave the interval within the story untouched.', ''))
    tab(['Partial','First scene','Second scene','Between'],[
      ['October 2003','Tyrion, p. 583','Daenerys, p. 608','None'],
      ['January 2004','Daenerys, p. 720','Tyrion, p. 791','Two entries'],
      ['June 2004','Daenerys, p. 656','Tyrion, p. 816','Six entries']],(.238,.29,.28,.192),26)
    links=[target for target in re.findall(r'\]\((https:[^)]+)\)',parts['drafts'][3])]
    paragraph('Reader’s indexes of the Cushing partials. '+', '.join('['+date+']('+u+')' for date,u in zip(('October 2003','January 2004','June 2004'),links))+'.',I,10.6,color=GRAY)
    prose('drafts',4,5,6,7)
    end('The three full moons appear in Reek I, Tyrion IV and Daenerys III.')

    head(14,'decide','What would decide it?','XIII   /   A test for the archive',12)
    prose('drafts',9)
    h3('Compare these two passages')
    paragraph('The [October 2003 chapter index]('+links[0]+') gives two promising places to start. The page numbers below refer to that partial. The locations within the scenes come from the published novel.')
    for start,who,note in [
        ('583','Tyrion','Look at the very opening of the chapter on the Shy Maid. In print the Moon appears over the mast in the second sentence.'),
        ('608','Daenerys','Look for the transition from the feast to the terrace with Xaro. The published scene is partway through the chapter. Its opening page alone would tell us little.')]:
        y=top
        line(LEFT,y,RIGHT,y)
        label(LEFT+1,y-31,'p. '+start,mark,20,GOLD)
        label(LEFT+1,y-50,who,mark,11,GRAY)
        top-=13
        paragraph(note,pt=11.4,left=LEFT+111,w=WIDTH-111)
        top=min(top,y-69)
    line(LEFT,top,RIGHT,top)
    top-=16
    paragraph('Then compare both passages with the January and June 2004 partials and with print. The [Cushing catalogue]('+re.search(r'\[Cushing catalogue\]\((.*?)\)',parts['drafts'][10]).group(1)+') places these October pages in box 104, folder 4, reference US TxAM-C C000004-S0001-B0104-F0004. We consulted the indexes and catalogue. The manuscript pages remain to be checked.')
    h3('What would count as evidence?')
    paragraph('Look for a change in the interval **within the story** as well as a change in the order of the chapters. Moving a chapter past another viewpoint can leave the time between the events untouched.')
    prose('drafts',11)
    end('Cushing Memorial Library and Archives, Texas A&M University. Catalogue reference on this page.')

    head(15,'desktop',parts['desktop'][0],'XIV   /   Could a writer have checked?',11.42)
    prose('desktop',1,2,3)
    h3('Entering a date on Earth')
    prose('desktop',4)
    tab(['Test in the ordinary orientation','Starting dates'],[
        ['Sword at civil dawn',2308],['Crown overhead in darkness',28064],
        ['Stallion climbing at dusk',11807],['Stars in place for Davos',31618],
        ['Sword with the Crown',0],['Sword with the rising Stallion',0]],(.70,.30),23.5)
    prose('desktop',5)
    end('From 1 January 1900 to 31 December 2099. One midnight per date. No turn about the pole.')

    head(16,'writing',parts['writing'][0],'XV   /   Writing the novels',11.85)
    prose('writing',1,2,3,4,5,6,7)
    end('The comparison uses a 29½-day lunar cycle and the proposed dates in the Timeline.')

    head(17,'santafe',parts['santafe'][0],'XVI   /   12 June 1999',11.12)
    prose('santafe',1,2)
    santa_fe()
    prose('santafe',4,5,6,7)
    prose('santafe',8,pt=10.4,color=GRAY)
    end('The red point marks Mars on 12 June. The detail enlarges the area by the Moonmaid’s fingertips.')

    head(18,'checks','Testing the assumptions','Appendix   /   Reading the numbers',11.52)
    paragraph('The worksheet date is the starting label for a scene. For events before dawn, count the previous evening. In a chapter spanning several days we sometimes allow a range. Try an origin for the dark moon every three hours, then find the smallest whole-day movement, in either direction up to sixteen days, that would satisfy each date group.')
    h3('How much does the reading of a phase matter?')
    settings=[moon.analysis(chapters,*p) for p in moon.SETTINGS.values()]
    tab(['Days moved','Standard','Generous','Shape only','30 days','30.4375 days'],[
        [name]+[v['books'][key]['total'] for v in settings] for key,name in zip(moon.BOOKS,('Game','Clash','Storm','Feast','Dance'))],(.196,.155,.171,.16,.122,.196),24,10.05)
    paragraph('The first three columns use a 29½-day recurrence. The generous test adds 0.75 phase units to either end of each window and accepts either direction. The shape test accepts either direction at the original widths and drops three groups that rely on brightness or the direction of change. The last two tests change only the length of the cycle.',I,10.65,color=GRAY)
    paragraph('Count phase in thirtieths of a cycle from conjunction. Full covers 13 to 17, dark covers -2 to +2, and half covers either 5.5 to 9.5 or 20.5 to 24.5. A total measures absolute movement across multiple scenes. It does not measure extra days in the story.')
    h3('Could we separate all the early and late chapters?')
    paragraph('Fix the two indexed chapters in the early group. Provisionally assign three Theon chapters, The Windblown and the Epilogue to the later group. That leaves seven unplaced observations in *Dance*. Across all 128 ways of assigning them, splitting the calendar saves anywhere from zero to eighteen days. Choosing the most attractive answer after seeing the phases could create the pattern we hoped to discover.')
    paragraph('The full register, individual phase codes, assumptions about the skies, program files and further comparisons accompany the browser edition.',pt=10.6,color=GRAY)
    end('The calculations use the supplied passage and stellar data. No book files are needed.')

    head(19,'sources','Sources and acknowledgements','Reference   /   Westeros.org',11.02)
    prose('sources',2,3)
    h3('The chronology')
    prose('sources',6)
    paragraph('The page and chapter comparisons on pp. 13-14 refer to the October 2003, January 2004 and June 2004 partials. For Martin’s own accounts see [Chronology, 11 July 1999](https://www.westeros.org/Citadel/SSM/Entry/Chronology), [Stuff and Nonsense, 16 June 2010](https://georgerrmartin.com/notablog/2010/06/16/stuff-and-nonsense-2/) and [Talking About the Dance, 19 May 2011](https://georgerrmartin.com/notablog/2011/05/19/talking-about-the-dance/).')
    h3('Astronomy and cartography')
    prose('sources',8)
    h3('How this reconstruction was made')
    prose('sources',4)
    paragraph('This review copy draws on the illustrated working paper. The author’s personal foreword is reserved for a later edition. Links in blue lead to sources and worksheet rows. The companion edition includes the complete list of chapter references.',I,10.55,color=GRAY)
    end('The Maester’s Observatory     /     Research paper for review     /     22 December 2026')

if __name__=='__main__':
    dst=P/'output'/'pdf'/'a-sky-for-westeros.pdf'
    dst.parent.mkdir(parents=True,exist_ok=True)
    low=[]
    c=canvas.Canvas(str(dst),pagesize=A4,pageCompression=1,invariant=1)
    c.setTitle('A sky for Westeros')
    c.setAuthor('Westeros.org | Working paper')
    c.setSubject('Proposed constellations and chronology in A Song of Ice and Fire')
    cover()
    body()
    c.save()
    assert not low,low
