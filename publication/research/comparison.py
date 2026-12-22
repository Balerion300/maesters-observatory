"""Compare possible skies without attaching a different orbit to each witness.

python -B comparison.py           # five controls and the backwards experiment
python -B comparison.py --all     # 73,049 starting dates, 1900 to 2099

Use the versions listed in methods.md. No network, staging data or novel text.
The screen interpolates daily positions. Individual readings call GeoVector.
Angles are degrees. Time of night is local solar time relative to midnight.
"""
import argparse
import astronomy as ae
import numpy as np
import stellar as S
from sky import MAID
from moon import prepare, records, BOOKS
from stellar import (SITES, N, eq, vec, gap, dot, cos, asin, wrap, height, low, hor, body,
                     stamp, day0, at, inside, place, tw, lunar, mars, core, grid,
                     exact, crown, sword, horse, ship, star, SHIP)


def ut(y, m, d):
    return ae.Time.Make(y,m,d,0,0,0).ut


JON = ut(2067,11,15)
# The attractive scene is on night +248, compared with +158 on the worksheet.
ARIANNE = JON + (248-158)
CHOICES = ((S.EPOCH,S.TURN), (ut(1956,9,26),-139), (ut(1988,10,21),-159),
           (ut(1956,11,22),-161), (JON,-172), (ARIANNE,-172))


def interval(first,stop):
    S.FIRST, S.STOP = first, stop
    S.tables.cache_clear()


def phase_scores(t,phase,first,slack=2,mode='reference'):
    # Evaluate a common change for all rows in a group.
    groups,bybook=prepare(records(),mode)
    all_ix=(t-first).astype(int)
    start,end=all_ix.min(),all_ix.max()
    ix=np.arange(start-slack,end+slack+1)
    nights,books={},{}
    for key,rows in groups.items():
        valid=np.ones(len(ix),bool)
        for opts,windows in rows:
            valid &= np.logical_or.reduce([abs(wrap(phase[ix+day-10]-12*m))<=12*w
                for day in opts for m,w in windows])
        nights[key]=np.stack([valid[all_ix-start+slack+d] for d in range(-slack,slack+1)])
    out={}
    for k in range(slack+1):
        yes={key:np.logical_or.reduce(a[slack-k:slack+k+1]) for key,a in nights.items()}
        for name,ids in bybook.items():books[name,k]=sum(yes[i] for i in ids)
        out[k]=sum(yes.values())
    return out,books,{key:a[slack] for key,a in nights.items()}


def phases(days):
    # The observations extend to both sides of the proposed capture.
    first,last=days.min()-850,days.max()+360
    p=np.asarray([ae.MoonPhase(ae.Time(d)) for d in np.arange(first,last+1)])
    return phase_scores(days,p,first)


def overlay(t,r,site='skirling'):
    h=np.arange(-9,0.001,1/12)
    u,l,s=place(t[:,None],r[:,None],site,h)
    ma=vec(*at('Mars',u,r[:,None]))
    z,p,_=lunar(t[:,None],r[:,None],h,site)
    view=(s<=-12)&low('Moonmaid',l,site)&inside(ma)&(height(ma,l,site)>0)
    up=view&(z>0)&(np.gradient(z,axis=1)>0)
    a=np.where(up,p,-1).max(1)
    return np.where(view.any(1),a,-2)


def candidates(days):
    # Keep a generous one-degree margin round the whole plate's bounding
    # rectangle for the evening before midnight. The actual tests use the
    # spherical hull at the same instant as the rising Moon.
    a,d=np.array([eq(k) for k in MAID]).T
    ra,dec=at('Mars',days)
    keep=(dec>=d.min()-1)&(dec<=d.max()+1)
    n=int(np.ceil(a.max()-a.min()+2))+1
    r=wrap(np.floor(a.min()-ra[keep]-1)[:,None]+np.arange(n+1)[None,:]).ravel()
    t=np.repeat(days[keep],n+1)
    x,y,z,d,w=core(t,r)
    size=8*x+4*y+2*z+1*(d&w)
    sel=np.isin(size,[15,7,11,13,14])
    t,r=t[sel],r[sel]
    lvl=np.concatenate([overlay(t[j:j+2000],r[j:j+2000]) for j in range(0,len(t),2000)])
    return t,r,size[sel],lvl


P=MAID[3]   # Porrima, the eye
M=MAID[2]   # Minelauva, the hair
SPAN=gap(P,M)

def head_metrics(t,r,h):
    u,l,s=place(t,r,'shandystone',h)
    m=vec(*at('Moon',u,r))
    z=height(m,l,'shandystone')
    a=height(P,l,'shandystone')
    b=height(M,l,'shandystone')
    anchors=sum(height(k,l,'shandystone')>0 for k in MAID)
    g1=gap(m,P)
    g2=gap(m,M)
    near=np.minimum(g1,g2)
    # Project onto the horizontal tangent at each star. The cross product
    # of the zenith and star is tangent to the circle of constant altitude.
    w=vec(l,24)
    def side(v,y):
        x1,x2,x3=w;q1,q2,q3=v
        return asin(dot((x2*q3-x3*q2,x3*q1-x1*q3,x1*q2-x2*q1),m)/np.maximum(cos(y),1e-10))
    dx,dy=side(P,a),side(M,b)
    edge=np.where(dx*dy<=0,0,np.minimum(abs(dx),abs(dy)))
    return s,z,a,b,anchors,g1,g2,near,edge

def window(t,r,ride=3.,step=5,twilight=-6.):
    # Night of departure, solar clock, positive after midnight.
    dawn=tw(t,r,'shandystone',0,True)[0]
    dusk=tw(t,r,'shandystone',twilight)[0]
    # The Moon has to come up after stars begin to appear.
    initial=lunar(t,r,dusk,'shandystone')[0]
    h=dawn[:,None]-ride-np.arange(0,12.001,step/60)
    s,z,a,b,n,g1,g2,near,edge=head_metrics(t[:,None],r[:,None],h)
    observed=(h>=dusk[:,None])&(s<=twilight)&(initial[:,None]<0)&(z>0)
    either=observed&(((a>0)&(z>a)&(g1<=2*SPAN))|((b>0)&(z>b)&(g2<=2*SPAN)))
    higher=observed&(np.minimum(a,b)>0)&(z>np.maximum(a,b))
    # Three nested readings. Last also constrains lateral displacement.
    broad=higher&(near<=2*SPAN)
    loose=broad&(n>=4)
    best=broad&(n==7)&(edge<=SPAN/2)&(near<=SPAN)
    return (either,broad,loose,best),h,(s,z,a,b,n,g1,g2,near,edge)


def intervals(shifts,valid):
    a=shifts[valid]
    if not len(a):return []
    return [(int(q[0]),int(q[-1])) for q in np.split(a,np.nonzero(np.diff(a)>1)[0]+1)]


def backwards():
    # Keep the actual Dorne moment fixed. Move one other observation at
    # a time, then the four stellar observations together with capture.
    shifts=np.arange(-365,366)
    t=ARIANNE+shifts
    r=np.full_like(t,-172)
    a,b,c,d,w=core(t,r)
    v=overlay(t,r)
    together=a&b&c&d&w
    print('Shifts in nights relative to the Arianne anchor')
    for name,q in [('Pass, Mars and stars',v>=-1),('Crown',b),('Sword',a),
                   ('Stallion',c),('Dragonstone',d&w),('All four',together),
                   ('All four with the Thief',together&(v>=-1)),
                   ('Above and rising Moon at least half lit',together&(v>=50)),
                   ('Mars north of west for Sam',ship(t+193,r)<90)]:
        print(name,intervals(shifts,q))
    assert intervals(shifts,together&(v>=-1))==[(-100,-90)]
    assert intervals(shifts,together&(v>=50))==[(-90,-90)]
    # Check every rotation at the new origin, without moving the date.
    r=np.arange(-180,180)
    t=np.full_like(r,ARIANNE,dtype=float)
    a,b,c,d,w=core(t,r)
    v=overlay(t,r)
    print('All four, four and pass, all with rising Moon, rotations at fixed origin',
          *[int(np.sum(q)) for q in [a&b&c&d&w,a&b&c&d&w&(v>=-1),a&b&c&d&w&(v>=50)]])


def dorne(t,r,d,h):
    case=exact(t+d,r,'shandystone',h)
    z=case[3]
    l=case[-1]
    aa,dd=body('Moon',t+d+h/24-SITES['shandystone'][1]/360)
    q=vec(aa+r,dd)
    def mark(k):
        a,b=hor(*eq(k),l,24)
        return b,z-b,asin(cos(z)*S.sin(case[2]-a)),gap(q,k)
    remain=tw(t+d,r,'shandystone',0,True)[0]-h
    angles=[height(k,l,'shandystone') for k in MAID]
    print(stamp(t),r,d,stamp(t+d),'h, ride, count, Moon, Porrima and Minelauva')
    print(np.round([h,remain,sum(x>0 for x in angles),z,*mark(P),*mark(M)],3))


def print_points(t,r,d,h):
    # Stereographic offsets in units of one degree at field centre. These
    # numbers are typeset as a comparison plate in the printable edition.
    q=exact(t+d,r,'shandystone',h)
    points=[hor(*eq(v),q[-1],24) for v in MAID]+[(q[2],q[3])]
    az=np.mean([v[0] for v in points[2:4]])
    alt=np.mean([v[1] for v in points[2:4]])-5
    def point(a,b):
        x=S.cos(b)*S.sin(a-az)
        y=S.cos(alt)*S.sin(b)-S.sin(alt)*S.cos(b)*S.cos(a-az)
        z=S.sin(alt)*S.sin(b)+S.cos(alt)*S.cos(b)*S.cos(a-az)
        return tuple(float(round(np.degrees(f*2/(1+z)),3)) for f in (x,y))
    print('Plate', [point(a,b) for a,b in points])
    print('Horizon', [point(az+da,0) for da in (-29,-15,0,15,29)])


def cases():
    # Use a short interval for each year to keep the default run light.
    for t0,angle in CHOICES:
        interval(t0-8,t0+330)
        counts,book,ids=phases(np.array([t0]))
        print('Start',stamp(t0),angle,'lunar at 0,1,2',
              [int(counts[d][0]) for d in range(3)],
              [int(book[k,0][0]) for k in BOOKS],sorted(k for k in ids if ids[k][0]))
        t=np.array([t0]);r=np.array([angle])
        info=core(t,r)
        print('Sword, Crown, Stallion, Davos, Dubhe west',*[int(x[0]) for x in info])
        print('Pass, maximum illumination while rising, Spica gap',
              round(overlay(t,r)[0],2),round(mars(t,r)[1][0],2))
        h,dec=crown(t0+56,angle)
        c=exact(t0+56,angle,'road',h)
        print('Crown time, Sun, lit, Sword azimuth, Stallion count',
              np.round([c[0],c[1],c[4],sword(t0+81,angle)[0],horse(t0+98,angle)],2))
        hh,l=tw(t0+98,angle,'wildwood',-8)
        gain=[height(k,l+(15+N/24)*.5,'wildwood')-height(k,l,'wildwood') for k in S.HORSE]
        print('Stallion gains in 30 minutes',np.round(gain,2))
        latest=tw(t0+115,angle,'dragonstone',0)[0]+1.6
        davos=exact(t0+115,angle,'dragonstone',latest)
        print('Davos lit, lowest Galley star, Dubhe azimuth, Sam best angle from north',
              np.round([davos[4],min(height(k,davos[-1],'dragonstone') for k in SHIP),
                        hor(*eq(star(36)),davos[-1],37)[0],ship(t+193,r)[0]],2))
        print('Daylight at latitude 65',np.round([S.horizon(65,at('Sun',t0+d)[1])*2/15
                    for d in (146,160,174,183,197,211,257)],2))
    interval(JON-400,JON+810)
    backwards()
    print('Each star gives height, Moon above it, lateral offset and angular gap')
    print('Distance between the head stars',SPAN)
    for d,h in ((158,2.25),(166,4.55),(193,2+20/60),(220,2.25),(221,2.25),(248,2.25)):
        dorne(JON,-172,d,h)
    dorne(ARIANNE,-172,158,2.25)
    print_points(JON,-172,248,2.25)
    other=ut(1956,11,22)
    interval(other-1,other+220)
    dorne(other,-161,182,2.35)
    print_points(other,-161,182,2.35)
    dorne(other,-161,182,3.35)


def sweep_dorne(t,r):
    # Nights 150 to 190 inclusive. Tywin dies at +149 on the proposed
    # calendar. By +192 Cersei has news of Sylva's match. Travel not tested.
    shifts=np.arange(150,191)
    tt=(t[:,None]+shifts).ravel()
    rr=np.repeat(r,len(shifts))
    first=np.full(4,999)
    counts=np.zeros(4,dtype=int)
    for j in range(0,len(tt),1000):
        use=slice(j,j+1000)
        flags,_,_=window(tt[use],rr[use],3.,5)
        for k,m in enumerate(flags):
            valid=m.any(1)
            counts[k]+=valid.sum()
            if valid.any():
                ds=shifts[(np.nonzero(valid)[0]+j)%len(shifts)]
                first[k]=min(first[k],int(ds.min()))
    print('Dorne cases and earliest night per definition, dash means none',
          counts.tolist(),[str(k) if k<999 else '-' for k in first])


def all_years():
    days=np.arange(day0(1900)+.5,day0(2100)+.5)
    assert len(days)==73049
    interval(days.min()-2,days.max()+550)
    hits,_,_=phases(days)
    def report(name,q):
        ref=(q-days[0]).astype(int)
        score=[int(max(hits[j][ref])) for j in range(3)]
        winners=np.unique(q[hits[0][ref]==score[0]])
        print(name,len(q),'pairs on',len(np.unique(q)),'dates',
              'maxima',score,'unmoved leaders',len(winners),[stamp(d) for d in winners[:4]],flush=True)
        return score
    assert report('No stellar constraint',days)==[18,22,24]
    # Ordinary orientation, the closest analogue to entering just a date
    # and a site into a terrestrial planetarium. No fitted rotation.
    a,b,c,d,w=core(days,np.zeros_like(days))
    counts=[int(q.sum()) for q in (a,b,c,d&w,a&b,a&c,a&b&c&d&w)]
    print('Ordinary orientation. Sword, Crown, Stallion, Davos, Sword with Crown,'
          ' Sword with Stallion, all four',counts)
    assert counts==[2308,28064,11807,31618,0,0,0]
    # A weaker reading of "overhead" cannot fix the twilight at capture
    # or reverse the apparent direction of the Stallion on the adopted dates.
    matches=days[a]
    labels=[stamp(t)[5:] for t in matches]
    sun=place(matches,0,'skirling',0)[2]
    _,setting=tw(matches+98,0,'wildwood',0)
    loss=np.array([height(v,setting,'wildwood')-height(v,setting+(15+N/24)*.5,'wildwood')
                   for v in S.HORSE])
    print('Ordinary Sword matches, capture dates, midnight Sun, minimum half-hour fall at sunset',
          min(labels),max(labels),sun.min(),sun.max(),loss.min())
    assert (min(labels),max(labels))==('06-29','07-11')
    assert sun.min()>-2 and sun.max()<0 and loss.min()>.8 and np.all(d[a]&w[a])
    t,r=grid(200,1900)
    assert report('Four stellar scenes',t)==[16,22,24]
    t,r,s,l=candidates(days)
    mask=s==15
    midnight=mars(t,r)[0]
    assert [int(sum(mask&midnight&q)) for q in (l>=-2,l>=-1,l>=60)]==[1439,1438,569]
    for cut in (60,55,50):
        print('Rising Moon threshold',cut)
        fixed=report('Four scenes and capture',t[mask&(l>=cut)])
        loose=report('At least three and capture',t[l>=cut])
        if cut==60:
            assert fixed==[13,18,21] and loose==[13,19,21]
        else:
            assert fixed==loose==[15,21,24]
    # How different is it to ask that all seven gain altitude over half an hour?
    _,lst=tw(t+98,r,'wildwood',-8)
    gain=np.logical_and.reduce([height(v,lst+(15+N/24)*.5,'wildwood')>
                                height(v,lst,'wildwood') for v in S.HORSE])
    report('All four with a half-hour gain and 55%',t[mask&(l>=55)&gain])
    for sel in (mask,~mask):
        q=sel&(l>=55)
        print('Dorne with',int(sum(q)),'calibrations')
        sweep_dorne(t[q],r[q])


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--all',action='store_true')
    options=parser.parse_args()
    cases()
    if options.all:
        all_years()
