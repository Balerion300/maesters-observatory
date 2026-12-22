"""Independent, level-horizon examples. Standard Python 3.10+ and catalogue.js.
Run python -B sky.py. Time is local solar time, angles in degrees. The dates
are trial labels. No scenery, masks, extinction, refraction or parallax.
"""
from pathlib import Path
from math import tan, sqrt, cos, sin, degrees, radians, atan2, asin, acos, floor
import re
import struct
import base64

YEAR = 365.25
N = 360 / YEAR
RATE = .25 * 1.0027379
ZERO = 53                       # model day for the night beginning 1 September
CATALOGUE = Path(__file__).resolve().parents[2] / 'dome' / 'catalogue.js'
DATA = base64.b64decode(re.search(r'stars:\s*"([^"]+)"',CATALOGUE.read_text(encoding='utf-8')).group(1))


def dot(a,b):
    return sum(x*y for x,y in zip(a,b))


def cross(a,b):
    x,y,z = a
    X,Y,Z = b
    return (y*Z-z*Y,z*X-x*Z,x*Y-y*X)


def scale(a,f):
    return tuple(x*f for x in a)


def add(a,b):
    return tuple(x+y for x,y in zip(a,b))


def unit(a):
    return scale(a,1/sqrt(dot(a,a)))


def xyz(ra,dec):
    a,d = map(radians,(ra,dec))
    return (cos(a)*cos(d),sin(a)*cos(d),sin(d))


def track(a,b,t):
    return add(scale(a,cos(radians(t))),scale(b,sin(radians(t))))


def orbit(longitude,node=0,inclination=0):
    h = radians(23.44)
    x,y,z = track(xyz(node,0),xyz(node+90,inclination),longitude-node)
    return (x,y*cos(h)-z*sin(h),y*sin(h)+z*cos(h))


def star(key):
    ra,dec = struct.unpack_from('<Hh',DATA,12+8*key)
    return xyz(ra*360/65535,dec*90/32767)


MAID = tuple(map(star,(14,248,262,271,559,620,795)))
EYE = star(46)


def edges(points):
    # Oriented great circles bounding a polygon smaller than a hemisphere.
    for i,a in enumerate(points):
        for b in points[:i]:
            p = cross(a,b)
            signs = [dot(v,p) for v in points]
            if min(signs)>=-1e-10:
                yield p
            if max(signs)<=1e-10:
                yield scale(p,-1)


SIDES = list(edges(MAID))


class Evening:
    def __init__(self,day,decl,lat=66,lon=12):
        self.day,self.decl,self.lat = day,decl,lat
        self.half = 720-4*degrees(acos(-tan(radians(lat))*tan(radians(decl))))
        self.zero = -self.half-4*lon
        p = radians(N*day)
        ra = degrees(atan2(cos(radians(23.44))*sin(p),cos(p)))
        self.meridian = ra+180+self.zero*RATE+lon
        self.start = day+16*YEAR-280/N+self.zero/1440

    def time(self,m):
        minute = floor(m-self.half+.5)%1440
        return f'{minute//60:02}:{minute%60:02}'

    def altitude(self,v,m):
        return degrees(asin(dot(xyz(self.meridian+RATE*m,self.lat),v)))

    def bearing(self,v,m):
        a = self.meridian+RATE*m
        return degrees(atan2(dot(v,xyz(a+90,0)),dot(v,xyz(a,self.lat+90))))%360

    def sun(self,m):
        return xyz(self.meridian+RATE*m-180-(m-self.half)*.25,self.decl)

    def thief(self,m):
        t = self.start+m/1440
        planet = orbit(160.89+t*360/686.98,49.56,1.85)
        return unit(add(scale(planet,1.5237),orbit(280+t*N)))


class Autumn:
    """One free lunar plane through a trial conjunction. The Sun has a
    separate, changing declination. Compute light from the actual directions.
    """
    def __init__(self,first=8,period=29.5,tilt=28.6,offset=0):
        self.first,self.period,self.offset = first,period,offset
        start = Evening(ZERO,first,39,9)
        self.a = start.sun(-start.zero+1440*offset)
        ra = degrees(atan2(self.a[1],self.a[0]))
        k = cos(radians(tilt))/cos(radians(first))
        self.b = add(scale(xyz(ra+90,0),k),scale(xyz(ra,first+90),-sqrt(1-k*k)))
        assert abs(dot(self.a,self.b))<1e-10

    def night(self,days,lat=66):
        return Evening(ZERO+days,self.first-(self.first+20)*min(1,max(0,days/91)),lat)

    def moon(self,n,m):
        t = n.day-ZERO-self.offset+(n.zero+m)/1440
        return track(self.a,self.b,(360/self.period+N)*t)

    def read(self,n,m):
        v = self.moon(n,m)
        alt = n.altitude(v,m)
        return (50*(1-dot(v,n.sun(m))),alt,n.altitude(self.moon(n,m+1),m+1)>alt)

    def together(self,n,m):
        if n.altitude(n.sun(m),m)>-12:
            return False
        lit,alt,rising = self.read(n,m)
        red = n.thief(m)
        return (alt>0 and rising and lit>=60 and n.altitude(red,m)>0 and
                all(dot(normal,red)>=-1e-10 for normal in SIDES) and
                all(n.altitude(star,m)>0 for star in MAID))

    def window(self,days):
        n = self.night(days)
        times = [m for m in range(floor(n.half)+1) if self.together(n,m)]
        if not times:
            return 'none', False
        assert times==list(range(times[0],times[-1]+1))
        return (n.time(times[0])+'-'+n.time(times[-1]),
                any(self.read(n,m+120)[1]>0 for m in times))


def pursuit():
    a = Autumn()
    assert [a.window(i) for i in range(10,15)] == [
        ('none',False),('20:57-21:01',False),('20:52-21:52',True),
        ('20:48-22:40',True),('20:45-23:25',True)]
    for i in range(10,15):
        print('September',i+1,'joint window, Moon up two hours later',a.window(i))
    n = a.night(12)
    for m in (n.half-180,n.half-60):
        print('13 September',n.time(m),'lit %.1f%%, altitude %.1f, rising %s'%a.read(n,m))
    n = a.night(15)
    rise = next(m for m in range(-90,180) if a.read(n,m)[1]>=0)
    print('16 September',n.time(rise),'moonrise, sunset',n.time(0))
    print('23 September at sunset',a.read(a.night(22),0))
    print('23 September after 144 min',a.read(a.night(22),144))
    n = a.night(91,62)
    print('1 December, highest Moon',round(max(a.read(n,m)[1] for m in range(round(2*n.half)+1)),2))
    b = Autumn(0,30.4375,20,-1)
    print('22 September, later trial',b.window(21))
    print('8 October, later trial after 144 min',b.read(b.night(37),144))

def crown():
    # The target is a point in the drawing. The novel does not specify it.
    target = orbit(187.1,137,5.145)
    normal = unit(cross(orbit(0,300,5.145),orbit(90,300,5.145)))
    floor_angle = degrees(asin(abs(dot(normal,target))))
    print('Least possible miss on the original plane',round(floor_angle,3))
    assert round(floor_angle,3)==8.677
    n = Evening(279,-20,24,17)
    m = (139.208219-n.meridian)%360/RATE
    moon = orbit(295+(n.start+m/1440)*360/27.32166-4.53925111,137,5.145)
    miss = degrees(acos(min(1,dot(target,moon))))
    print('New plane, day 279 (older clock)',n.time(m),'azimuth',n.bearing(moon,m),
          'altitude',n.altitude(moon,m),'miss',miss,'lit',50*(1-dot(moon,n.sun(m))))
    assert miss<.001 and n.time(m)=='02:55'


if __name__ == '__main__':
    pursuit()
    crown()
