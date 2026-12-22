"""Check the Observatory's working stellar chronology, independently of the browser.
Python 3.10+, numpy and astronomy-engine 2.1.19. No network or original texts.
Run stellar.py for the one-year control, the scenes and the lunar residuals.
Add --centuries for the 1900-2099 search, or --vectors for browser test data.
"""
import argparse
from functools import lru_cache
import json
import numpy as np
import astronomy as ae
from sky import N, star, orbit, MAID, EYE
from bearings import SWORD, HORSE, LANTERN, SHIP, ROAD
from moon import records, prepare, BOOKS

# Positive east from Oldtown. Independent reconstructions retain separate clocks.
SITES = dict(skirling=(66,12), road=(39,9), wildwood=(62,12), dragonstone=(37,18),
             shandystone=(24,17), blackbird=(55,23), roof=(36,12))
GROUPS = dict(Sword=SWORD, Stallion=HORSE, Lantern=LANTERN, Galley=SHIP,
              Eye=(EYE,), Moonmaid=MAID, Road=ROAD)
HAIR = orbit(187.1,137,5.145)
EPOCH = ae.Time.Make(2035,10,12,0,0,0).ut
TURN = -146
BODIES = ('Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Vesta')
POSITIONS = ((0,'skirling',-5),(0,'skirling',-3),(56,'road',-3-31/60),
             (81,'wildwood',8+16/60),(98,'wildwood',-7-33/60),
             (115,'dragonstone',-5-16/60),(115,'dragonstone',-4),
             (158,'shandystone',3+2/60),(193,'blackbird',-2.75))

# All angles in degrees. Midnight UT anchors the approximate hour angle.
# The sweep interpolates unwrapped daily positions. Individual readings and
# the Observatory itself evaluate the geocentric vectors at the requested instant.

def stars(group): return GROUPS[group]

def coords(v): return eq(v)

def cos(x):return np.cos(np.radians(x))

def sin(x):return np.sin(np.radians(x))

def asin(x):return np.degrees(np.arcsin(np.clip(x,-1,1)))

def angle(x,y):return np.degrees(np.arctan2(y,x))%360

def wrap(x):return (x+180)%360-180

def vec(a,b):
    return cos(a)*cos(b),sin(a)*cos(b),sin(b)

def eq(v):
    x,y,z=v
    return angle(x,y),np.degrees(np.arctan2(z,np.hypot(x,y)))

def dot(a,b):return sum(x*y for x,y in zip(a,b))

def gap(a,b):return 90-asin(dot(a,b))

def hor(ra,dec,lst,lat):
    h=lst-ra
    up=sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(h)
    return angle(cos(lat)*sin(dec)-sin(lat)*cos(dec)*cos(h),-cos(dec)*sin(h)),asin(up)

def horizon(lat,dec,h=0):
    return 90-asin((sin(h)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)))

def height(v,lst,site):return hor(*eq(v),lst,SITES[site][0])[1]

def low(g,lst,site,limit=0):
    return np.minimum.reduce([height(v,lst,site) for v in stars(g)])>=limit

def inside(v):
    a=np.array(stars('Moonmaid'))
    yes=dot(a.mean(axis=0),v)>0
    for i,x in enumerate(a):
        for y in a[:i]:
            p=np.cross(x,y);q=a@p
            if min(q)>-1e-10:yes &= dot(p,v)>=-1e-10
            if max(q)<1e-10:yes &= dot(p,v)<=1e-10
    return yes

FIRST, STOP = -5.5, 720.5

def body(name,t):
    v=ae.GeoVector(getattr(ae.Body,name),ae.Time(float(t)),True)
    return eq((v.x,v.y,v.z))

def stamp(t):
    return str(ae.Time(float(t)))[:10]

def day0(y):return int(ae.Time.Make(y,1,1,0,0,0).ut-.5)
@lru_cache(None)
def tables(name):
    t=np.arange(FIRST,STOP)
    p=np.asarray([body(name,u) for u in t])
    return np.unwrap(p[:,0],period=360),p[:,1]

def at(name,t,r=0):
    a,b=tables(name)
    # interpolate between adjacent 00 UT positions, unwrapping RA
    j=np.asarray(t)-FIRST;i=np.floor(j).astype(int);f=j-i
    assert i.min()>=0 and i.max()<len(a)-1
    return (a[i]*(1-f)+a[i+1]*f+r)%360,b[i]*(1-f)+b[i+1]*f

def tw(t,r,site,limit,am=False):
    a,b=at('Sun',t,r)
    lat=SITES[site][0]
    h=horizon(lat,b,limit)
    h=np.where((h>0)&(h<180),h,np.nan)
    hr=(180-h)/15 if am else (h-180)/15
    return hr,a+180+hr*(15+N/24)-SITES[site][1]*N/360

def place(t,r,site,h):
    a,b=at('Sun',t,r)
    u=t+h/24-SITES[site][1]/360
    l=a+180+h*(15+N/24)-SITES[site][1]*N/360
    return u,l,height(vec(*at('Sun',u,r)),l,site)

def crown(t,r):
    h=wrap(coords(star(1913))[0]-at('Sun',t,r)[0]-180+9*N/360)/(15+N/24)
    return h,place(t,r,'road',h)[2]

def sword(t,r,limit=-6):
    h,l=tw(t,r,'wildwood',limit,True)
    return hor(*coords(star(6)),l,62)[0],low('Sword',l,'wildwood')

def horse(t,r,limit=-8):
    h,l=tw(t,r,'wildwood',limit)
    return sum((wrap(l-coords(v)[0])<0)&(height(v,l,'wildwood')>0) for v in stars('Stallion'))

def dav(t,r):
    h=tw(t,r,'dragonstone',0)[0]+1.6
    u,l,s=place(t,r,'dragonstone',h)
    return (s<-6)&low('Galley',l,'dragonstone')&low('Lantern',l,'dragonstone')&low('Eye',l,'dragonstone'),hor(*coords(star(36)),l,37)[0]

def passnight(t,r):
    # whole Moonmaid visible at some time before midnight?
    h=np.arange(-9,0.01,.25)
    u,l,s=place(t[:,None],r[:,None],'skirling',h)
    return ((s<=-12)&low('Moonmaid',l,'skirling')).any(1)

def hair(t,r):
    h=tw(t,r,'shandystone',0,True)[0]-3
    u,l,s=place(t,r,'shandystone',h)
    return height(HAIR,l,'shandystone'),sum(height(v,l,'shandystone')>0 for v in stars('Moonmaid'))

def core(t,r):
    az,up=sword(t+81,r)
    ja=crown(t+56,r)[1]
    ho=horse(t+98,r)
    da,west=dav(t+115,r)
    return (abs(az-180)<=10)&up,ja<=-12,ho==7,da,west>180

def grid(n=40,start=2000):
    # At -6 a rising or setting southern hilt can be filtered by hour angle.
    # +/- 15 deg encloses the 10 degree azimuth band above the horizon at 62 N.
    days=np.arange(day0(start)+.5,day0(start+n)+.5)
    _,l=tw(days+81,0,'wildwood',-6,True)
    sel=np.isfinite(l)
    t=np.repeat(days[sel],31)
    r=wrap(np.round(coords(star(6))[0]-np.repeat(l[sel],31))+np.tile(np.arange(-15,16),sel.sum()))
    a,b,c,d,e=core(t,r)
    k=a&b&c&d&e
    return t[k],r[k]

def mars(t,r):
    a,b=at('Mars',t,r)
    return inside(vec(a,b)),gap(vec(a,b),star(14))

def lunar(t,r,h,site):
    u,l,s=place(t,r,site,h)
    v=vec(*at('Moon',u,r))
    return height(v,l,site),50*(1-dot(v,vec(*at('Sun',u,r)))),gap(v,HAIR)

def planet(t,r,site,h):
    u,l,s=place(t,r,site,h)
    az,z=hor(*at('Mars',u,r),l,SITES[site][0])
    return s,az,z

def valid(t,r):
    a,b,c,d,e=core(t,r)
    return a&b&c&d&e

def capture(t,r):
    h=np.arange(-9,0.001,1/12)
    u,l,s=place(t[:,None],r[:,None],'skirling',h)
    ma=vec(*at('Mars',u,r[:,None]))
    z,p,_=lunar(t[:,None],r[:,None],h,'skirling')
    view=(s<=-12)&low('Moonmaid',l,'skirling')&inside(ma)&(height(ma,l,'skirling')>0)
    good=view&(p>=60)&(z>0)&(np.gradient(z,axis=1)>0)
    return view.any(1),good.any(1)

def ship(t,r,drop=-9):
    h=tw(t,r,'blackbird',0)[0][:,None]+np.arange(0,3.01,.1)
    s,az,z=planet(t[:,None],r[:,None],'blackbird',h)
    return np.where((s<=drop)&(z>0),abs(wrap(az)),180).min(1)

def wall(t,r,drop=-9):
    h=np.arange(-8,8.01,.1)
    s,az,z=planet(t[:,None],r[:,None],'wildwood',h)
    return np.where(s<=drop,z,-90).max(1)

def exact(t,r,site,h):
    lat,lon=SITES[site]
    u=t+h/24-lon/360
    def pos(k):
        a,b=body(k,u)
        return a+r,b
    a,b=pos('Sun')
    # Advance meridian at sidereal rate from local reference midnight.
    l=body('Sun',t)[0]+r+180+h*(15+N/24)-lon*N/360
    v=vec(*pos('Moon'))
    p=vec(*pos('Mars'))
    return np.array([h%24,hor(a,b,l,lat)[1],*hor(*eq(v),l,lat),50*(1-dot(v,vec(a,b))),*hor(*eq(p),l,lat),gap(p,star(14)),inside(p),gap(v,HAIR),l%360])

def annual():
    dates=np.arange(day0(2000)+.5,day0(2001)+.5)
    assert len(dates)==366
    for angles in (np.array([0]), np.arange(-180,180)):
        t,r=map(np.ravel,np.meshgrid(dates,angles))
        a,b,c,d,w=core(t,r)
        # For this control, Jaime requires dark transit of the extra jewel.
        # The other 28 stars are a further check on our chosen scene.
        keep=a&b&c&d&w
        counts=[int(q.sum()) for q in (a,a&b,a&b&c,a&b&c&d,keep)]
        print(len(angles),'orientations. Sword / add Crown / add Stallion / add Davos / require Dubhe west',counts)
        print('Distinct initial nights',len(np.unique(t[keep])))
        skip=[int(q.sum()) for q in (b&c&d&w,a&c&d&w,a&b&d&w,a&b&c)]
        print('Omit only Sword / Crown / Stallion / Davos',skip)
        dates_changed=[int((a&(crown(t+i,r)[1]<=-12)&c&d&w).sum()) for i in [56,57,58]]
        print('Moving only Jaime to +56, +57 and +58',dates_changed)
        if len(angles)==1:
            assert counts==[12,0,0,0,0] and dates_changed==[0,0,0]
            continue
        assert counts==[6188,2325,1771,1771,1771] and len(np.unique(t[keep]))==109
        assert skip==[14710,1835,2325,1771] and dates_changed==[1771,1760,1749]
        for offset in (160,197):
            nights=t[keep]+offset
            # At 65 N and these declinations length increases monotonically
            # with solar declination. Test two actual intervals separately.
            count=int((at('Sun',nights-14)[1] < at('Sun',nights+14)[1]).sum())
            print('Longer days at 65 N across ±14 days about',offset,count)
            assert count==1771
        assert int(passnight(t[keep],r[keep]).sum())==1536

def residuals(t):
    # The September origin in moon.py is ten nights before the capture.
    groups,books=prepare(records(),'reference')
    def meets(nights,windows):
        for day in nights:
            age=ae.MoonPhase(ae.Time(t+day-10))/12
            if any(abs(wrap((age-mid)*12))<=12*width for mid,width in windows):
                return True
        return False
    ok={i for i,g in groups.items() if all(meets(n,w) for n,w in g)}
    n=[len(set(books[k])&ok) for k in BOOKS]
    print(stamp(t),'phase windows by book',n,'of 37 groups. Hits',sorted(ok))
    return n

def examples():
    # Sample actual scene hours, then compare Jaime on three successive nights.
    print('offset site hour Sun-alt Moon-az Moon-alt lit-% Mars-az Mars-alt gap-Spica inside gap-hair meridian')
    for day,place,h in POSITIONS:
        values=exact(EPOCH+day,TURN,place,h)
        print(day,place,*np.round(values,3))
    for day in (56,57,58):
        t=EPOCH+day
        h=wrap(coords(star(1913))[0]-body('Sun',t)[0]-TURN-180+9*N/360)/(15+N/24)
        v=exact(t,TURN,'road',h)
        visible=sum(height(k,v[-1],'road')>0 for k in ROAD)
        print('Crown at transit',day,visible,round(v[4],2),'% Moon')
        assert visible==29
    for k in (160,197,257):
        print('Daylight at 65 N',k,round(2*horizon(65,body('Sun',EPOCH+k)[1])/15,2),'hours')
    assert residuals(EPOCH)==[2,4,3,0,2]
    assert sum(residuals(ae.Time.Make(1956,9,26,0,0,0).ut))==12

def long_search():
    global FIRST,STOP
    FIRST, STOP = -37599.5, 37700
    tables.cache_clear()
    # Coarse preselection about the southern transit. The one-year check
    # above exhausts every angle independently of that shortcut.
    t,r=grid(200,1900)
    print('1900 through 2099. Four stellar constraints',len(t))
    assert len(t)==354203
    match=mars(t,r)[0]
    t,r=t[match],r[match]
    view,bright=capture(t,r)
    print('Mars inside at midnight, joint evening, with rising bright Moon',len(t),sum(view),sum(bright))
    assert [len(t),sum(view),sum(bright)]==[1439,1438,569]
    # The maximum at the chosen pre-dawn checkpoint, over every midnight match.
    highest=float(hair(t+158,r)[0].max())
    sea=np.min([ship(t+i,r) for i in range(181,206)],axis=0)
    angle=float(sea[view].min())
    print('Dorne maximum altitude at three hours to sunrise',round(highest,3))
    print('Closest to north in first three hours at sea',round(angle,3))
    assert highest<0 and 45<angle<47 and sum(view & (sea<90))==1438
    for limit in (-9,-6,-4):
        other=(wall(t+230,r,limit)>0)&(sea<90)
        years=sorted({stamp(date)[:4] for date in t[bright&other]})
        print('Sam and grove, Sun at most',limit,'deg',sum(view&other),sum(bright&other),years)
        if limit==-9:
            assert (sum(view&other),sum(bright&other),years)==(11,4,['1956'])

def vectors():
    # Supply compact cross-language test data, in AU. No generated table is
    # consumed by the running Observatory.
    result=[]
    for day,site,hour in POSITIONS:
        t=EPOCH+day+hour/24-SITES[site][1]/360
        vectors=[]
        for body_name in BODIES:
            if body_name=='Vesta':
                # Horizons solution 36, heliocentric elements at 2035-10-12 TDB.
                time=ae.Time(t)
                e=.0906992141924087
                M=np.radians(288.4159292210482+.2716619886421782*(time.tt-EPOCH))
                E=M
                for _ in range(7): E=M+e*np.sin(E)
                def rotate(v,axis,angle):
                    i,j,k=np.roll(np.arange(3),-axis)
                    a=np.radians(angle)
                    v[j],v[k]=np.cos(a)*v[j]-np.sin(a)*v[k],np.sin(a)*v[j]+np.cos(a)*v[k]
                xyz=2.361113144241816*np.array([np.cos(E)-e,np.sqrt(1-e*e)*np.sin(E),0])
                for axis,angle in [(2,151.0581096238156),(0,7.139676838155897),(2,103.6016956724077),(0,23.43929111)]:
                    rotate(xyz,axis,angle)
                earth=ae.HelioVector(ae.Body.Earth,time)
                v=ae.Vector(*(xyz-[earth.x,earth.y,earth.z]),time)
            else:
                v=ae.GeoVector(getattr(ae.Body,body_name),ae.Time(t),True)
            vectors.append([round(x,10) for x in (v.x*cos(TURN)-v.y*sin(TURN),
                                                v.x*sin(TURN)+v.y*cos(TURN),v.z)])
        result.append([round(t-EPOCH,12),vectors])
    print(json.dumps(result,separators=(',',':')))

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--centuries',action='store_true')
    args.add_argument('--vectors',action='store_true')
    options=args.parse_args()
    if options.vectors:
        vectors()
    else:
        annual()
        examples()
        if options.centuries:
            long_search()
