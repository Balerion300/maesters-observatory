"""Seasonal sensitivity test for A sky for Westeros. Run beside stellar.py.
Uses the same dependencies as comparison.py. Positive angles run east.
No lunar data, refraction or terrain. The changing orbit is imposed geometrically.
"""
from functools import lru_cache
import numpy as np
import stellar as s
import comparison as c

ae=s.ae
epoch=c.ut(1956,10,20)
tilt=23.44
@lru_cache(None)
def helio(name,d):
    v=ae.HelioVector(getattr(ae.Body,name),ae.Time(epoch+d))
    return np.array([v.x,v.y,v.z])
def rz(v,t):
    x,y,z=v
    return np.array([s.cos(t)*x-s.sin(t)*y,s.sin(t)*x+s.cos(t)*y,z])
def rx(v,t):
    x,y,z=v
    return np.array([x,s.cos(t)*y-s.sin(t)*z,s.sin(t)*y+s.cos(t)*z])
def advance(d):
    def longitude(day):
        return s.eq(rx(-helio('Earth',day),-tilt))[0]
    mean=360*d/365.256
    return mean+s.wrap(longitude(d)-longitude(0)-mean)

# Nights relative to 11 September 299. Raven dates are proxies.
A, W = -223, 290
summer = 10*365.25 + 2*29.53 + 16
phi0 = s.eq(rx(-helio('Earth',0),-tilt))[0]

def position(d, arc):
    # A cubic summer reaching 180 degrees at A gives speed 270/summer.
    # Preserve that speed at the join and accelerate uniformly until W.
    x = (d-A)/(W-A)
    phase = 180 + arc*x*x + 270*(W-A)/summer*x*(1-x)
    node = advance(d) + phi0 - phase
    initial = rx(helio('Earth',d),-tilt)
    return rz(rx(rz(initial,-node),tilt),node-135)

def sun(d,rate):
    return s.eq(-position(d,rate))
def sky(day,h,site,rate):
    lat,lon=s.SITES[site]
    d=day+h/24-lon/360
    a,b=sun(d,rate)
    mer=a+180+15*h
    return mer,s.hor(a,b,mer,lat)[1],d
def twilight(day,site,rate,limit,morning):
    h=6 if morning else -6
    for _ in range(5):
        _,dec=sun(day+h/24-s.SITES[site][1]/360,rate)
        h=(180-s.horizon(s.SITES[site][0],dec,limit))/15*(1 if morning else -1)
    return h
def hours(day,rate):
    return 2*s.horizon(65,sun(day,rate)[1])/15
def mars(d,rate,turn=-135):
    return s.vec(*s.eq(rz(helio('Mars',d),turn)-position(d,rate)))

def check(model):
    h=-5
    for _ in range(5):
        l,u,d=sky(56,h,'road',model)
        h+=s.wrap(s.eq(s.star(1913))[0]-l)/15
    jaime=u<=-12 and sum(s.height(v,l,'road')>0 for v in s.ROAD)==29
    timings=[]
    for day,lim in [(81,-6),(98,-8)]:
        h=twilight(day,'wildwood',model,lim,day==81)
        valid=[]
        for m in range(-60,61,5):
            l,u,d=sky(day,h+m/60,'wildwood',model)
            az=s.hor(*s.eq(s.star(6)),l,62)[0]
            if day==81:
                ok=-12<=u<=-3 and abs(az-180)<=22.5 and s.low('Sword',l,'wildwood')
            else:
                ok=-12<=u<=-6 and s.low('Stallion',l,'wildwood') and all(s.wrap(l-s.eq(v)[0])<0 for v in s.HORSE)
            if ok:valid.append(m)
            if not m and day==81: bearing=az
        timings.append(valid)
    h=twilight(115,'dragonstone',model,0,False)+1.6
    l,u,d=sky(115,h,'dragonstone',model)
    davos=u<-6 and all(s.low(k,l,'dragonstone') for k in ('Galley','Lantern','Eye')) and s.hor(*s.eq(s.star(36)),l,37)[0]>180
    passed=bool(jaime and davos and all(timings))
    return jaime, bool(timings[0]), bool(timings[1]), davos, round(bearing,2)


def report(arc):
    mer, sun_alt, d = sky(0,-3,'skirling',arc)
    v = mars(d,arc)
    thief = (sun_alt <= -12 and s.low('Moonmaid',mer,'skirling')
             and s.inside(v) and s.height(v,mer,'skirling') > 0)
    h = twilight(193,'blackbird',arc,0,False)+3
    mer, _, d = sky(193,h,'blackbird',arc)
    sam = s.hor(*s.eq(mars(d,arc)),mer,55)[0]
    print('Autumn arc',arc,'Daylight at +160, +197, +290',
          [round(hours(day,arc),3) for day in (160,197,W)])
    print('Jaime, Sword, Stallion, Davos, hilt bearing',check(arc))
    print('Thief at 21:00',bool(thief),'Sam bearing',round(sam,2))

if __name__ == '__main__':
    dec = -np.degrees(np.arctan(s.cos(7.5*7.5)/np.tan(np.radians(65))))
    report(90)
    report(np.degrees(np.arcsin(-s.sin(dec)/s.sin(tilt))))
