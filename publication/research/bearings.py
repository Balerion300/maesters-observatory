"""Test the dates separately from the Moon. Run python -B bearings.py.
The axes are local east, north and up. Only the geometric horizon matters.
"""
from math import acos, asin, atan2, cos, sin, degrees, radians
from itertools import product
from sky import N, orbit, dot, star, xyz, MAID, EYE

# Indices into the packed J2000 catalogue. See stars.csv for the HIP names.
# Date controls retain the original seven Swan and seven Galley stars.
SWORD = tuple(map(star,(6,316,126,122,29,72,8)))
CROWN = tuple(map(star,(605,343,67,433,1010,600,1547,1913)))
HORSE = tuple(map(star,(278,198,152,458,125,192,260)))
SWAN = tuple(map(star,(18,64,184,154,88,212,461)))
SHIP = tuple(map(star,(36,79,83,229,33,69,38)))
LANTERN = tuple(map(star,(237,110,573,157)))
ROAD = CROWN + HORSE + SWAN + MAID
BAY = SHIP + LANTERN + (EYE,)


def ra(v):
    return degrees(atan2(v[1],v[0]))%360


def sun(day,terrestrial):
    v = orbit(N*day)
    return ra(v),degrees(asin(v[2])) if terrestrial else -20.


def hours(lat,dec,height=0):
    p,d,h = map(radians,(lat,dec,height))
    arg = (sin(h)-sin(p)*sin(d))/(cos(p)*cos(d))
    return (180-degrees(acos(min(1,max(-1,arg)))))/15


def meridian(day,terrestrial,h,lat,lon):
    a,d = sun(day,terrestrial)
    now = a+N*(h/24-lon/360)
    angle = now+180+15*h
    light = degrees(asin(dot(xyz(now,d),xyz(angle,lat))))
    return angle,light


def visible(points,angle,lat):
    up = xyz(angle,lat)
    return all(dot(v,up)>=0 for v in points)


def sword(day,terrestrial):
    for height in range(-9,-2):
        t = hours(62,sun(day,terrestrial)[1],height)
        a,b = meridian(day,terrestrial,t,62,12)
        hilt = SWORD[0]
        az = degrees(atan2(dot(hilt,xyz(a+90,0)),dot(hilt,xyz(a,152))))%360
        if abs(az-180)<=10 and -9.01<=b<=-2.99 and visible(SWORD,a,62):
            return True
    return False


def road(day,terrestrial):
    offset = ra(CROWN[-1])-sun(day,terrestrial)[0]-180+9*N/360
    t = ((offset+180)%360-180)/(15+N/24)
    a,b = meridian(day,terrestrial,t,39,9)
    return b<=-12 and visible(ROAD,a,39)


def davos(day,terrestrial):
    start = -hours(37,sun(day,terrestrial)[1])
    for step in range(5,26):
        a,b = meridian(day,terrestrial,start+step/10,37,18)
        if b<=-6 and visible(BAY,a,37):
            return True
    return False


def sweep(terrestrial):
    # All dates are relative to the starting night. The road uses the
    # earliest of the three evenings allowed in entry 19, seven nights before the sheet label.
    possible = {d for d in range(365) if sword(d+81,terrestrial)}
    a = {d for d in range(-10,375) if road(d+56,terrestrial)}
    b = {d for d in range(-10,375) if davos(d+115,terrestrial)}
    counts = [sum(d+i in a and d+j in b for d in possible)
              for i,j in product(range(-10,11),repeat=2)]
    base = set(range(365))
    results = (len(possible),len(a&base),len(b&base),len(a&b&base),len(possible&a&b))
    print('Ordinary seasons' if terrestrial else 'Long nights','Sword, road, bay, road + bay, all',results)
    print(len(counts),'pairs of shifts. Surviving dates per pair',min(counts),'to',max(counts))
    assert results == ((20,139,313,112,0) if terrestrial else (36,184,308,155,36))
    assert min(counts)==max(counts)==results[-1]


if __name__ == '__main__':
    sweep(False)
    sweep(True)
    print('Upper transit, seven-star band and proposed extra jewel at 39 N')
    print([round(90-abs(39-degrees(asin(v[2]))),2) for v in CROWN])
