"""An ordinary Earth sky in 1999. No rotated or fitted orbits.

Run with --check to verify the 61 evenings in santafe.csv, or --write to
regenerate the table. Requires the same astronomy-engine and NumPy as stellar.py.
The position angle of the guide plate is artistic. Distances are spherical.
"""
import argparse
import csv
from datetime import date, timedelta
import io
import json
from pathlib import Path
import numpy as np
import astronomy as ae
from stellar import MAID, gap, inside, vec, body, star

HERE = Path(__file__).resolve().parent
SAMPLE = HERE / 'santafe.csv'
START = date(1999, 5, 1)
END = date(1999, 6, 30)
REFERENCE = date(1999, 6, 12)
CITY = ae.Observer(35.68, -105.95, 2100)
# The shared Moonmaid plate in guide/charts.js, from mapFor('maid') in
# workshop/guide.cjs. Reuse its exact gnomonic centre, rotation and crop.
CENTRE = np.array([-.9244421778518868, -.37291669796937477, -.0796228370762977])
WEST = np.cross(CENTRE, [0., 0., 1.])
WEST /= np.linalg.norm(WEST)
SOUTH = np.cross(CENTRE, WEST)
ANGLE = .9749129762833052
L, U, SCALE = -.21708007281761582, -.3611965359889024, .6742384457182129


def plate(v):
    x, y = np.dot(v, WEST) / np.dot(v, CENTRE), np.dot(v, SOUTH) / np.dot(v, CENTRE)
    c, s = np.cos(ANGLE), np.sin(ANGLE)
    return 1000 * (x*c + y*s - L) / SCALE, 1000 * (y*c - x*s - U) / SCALE


def check_pins():
    src = (HERE.parent.parent / 'dome/guide/charts.js').read_text(encoding='utf-8')
    data = json.loads(src.split('const chartFields = ')[1].strip().rstrip(';'))
    assert data['maid']['labels'][0][2] == 65474
    for v, (x, y, _) in zip(MAID, data['maid']['stars']):
        assert tuple(round(i) for i in plate(v)) == (x,y)


def observe(evening):
    # All dates in this window were on Mountain Daylight Time, UTC minus six.
    utc = evening + timedelta(days=1)
    z = ae.Time.Make(utc.year, utc.month, utc.day, 4, 0, 0)
    rotation = ae.Rotation_EQJ_EQD(z)
    def horizon_of(p):
        return ae.Horizon(z, CITY, p.ra, p.dec, ae.Refraction.Airless)
    def position(b):
        return ae.Equator(b, z, CITY, True, True)
    def observer_vector(p):
        return np.array([p.vec.x,p.vec.y,p.vec.z])
    def anchor(v):
        q = ae.RotateVector(rotation, ae.Vector(*v, z))
        return horizon_of(ae.EquatorFromVector(q)).altitude
    a, b, d = map(position, [ae.Body.Sun, ae.Body.Mars, ae.Body.Moon])
    sun, mars, moon = map(horizon_of,(a,b,d))
    m, s = observer_vector(d), observer_vector(a)
    lit = 50 * (1 + np.dot(m,m-s)/(np.linalg.norm(m)*np.linalg.norm(m-s)))
    midnight = z.AddDays(2/24)
    later = ae.Equator(ae.Body.Moon,midnight,CITY,True,True)
    high = ae.Horizon(midnight,CITY,later.ra,later.dec,ae.Refraction.Airless).altitude
    heights = [anchor(v) for v in MAID]
    # Geocentric apparent direction in the J2000 frame for comparison with
    # the Observatory's seven vertices. Use the actual Earth observer above
    # for the horizon coordinates. Do not apply a turn or a fitted day shift.
    red = vec(*body('Mars', z.ut))
    distance = gap(red, star(14))
    x, y = plate(red)
    return (evening.isoformat(), utc.isoformat() + 'T04:00Z', x, y, distance, mars.azimuth, mars.altitude,
            min(heights), sun.altitude, moon.altitude, lit, high, int(inside(red)))


def series():
    check_pins()
    rows = [observe(START + timedelta(days=i)) for i in range((END-START).days+1)]
    example = rows[(REFERENCE-START).days]
    assert example[1] == '1999-06-13T04:00Z' and example[-1]
    assert 1.81 < example[4] < 1.82 and example[7] > 41 and example[8] < -16 and example[9] < -26
    # Independent Horizons sample, Mars 499, observer coord@399, airless.
    # URL and units in methods.md. These angles agree to 0.01 degree.
    assert abs(example[5]-196.416569) < .01 and abs(example[6]-42.648505) < .01
    may = rows[30]
    assert may[0]=='1999-05-31' and may[-1] and 1.94<may[4]<1.96 and 180<may[5]<181
    assert abs(may[9]-4.280505)<.01 and abs(may[10]-96.51603)<.01 and abs(may[11]-22.508642)<.01
    print('31 May',may)
    print('12 June', example)
    visits = [row for row in rows if row[-1] and row[7]>0 and row[8]<-12]
    assert len(visits)==47 and visits[0][0]=='1999-05-05' and visits[-1][0]=='1999-06-20'
    print('Evenings inside, seven stars up and Sun below -12',len(visits),visits[0][0],visits[-1][0])
    closest = min(rows, key=lambda row: row[4])
    print('Closest evening sample',closest[0],round(closest[4],4))
    return rows


def encode(rows):
    f = io.StringIO()
    out = csv.writer(f, lineterminator='\n')
    out.writerow(['evening_mdt','instant_utc','plate_x','plate_y','gap_spica_deg','mars_az_deg',
                  'mars_alt_deg','lowest_star_deg','sun_alt_deg','moon_alt_deg','moon_lit_pct','moon_midnight_deg','inside'])
    for row in rows:
        out.writerow([*row[:2], *(format(v,'.5f') for v in row[2:-1]),row[-1]])
    return f.getvalue()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--write', action='store_true')
    options = parser.parse_args()
    data = encode(series())
    if options.write:
        SAMPLE.write_bytes(data.encode('ascii'))
    if options.check:
        expected = list(csv.reader(SAMPLE.read_text('ascii').splitlines()))
        actual = list(csv.reader(data.splitlines()))
        assert len(expected) == len(actual) == 62 and expected[0]==actual[0]
        for x,y in zip(expected[1:],actual[1:]):
            assert x[:2]==y[:2] and x[-1]==y[-1]
            assert np.allclose(np.array(x[2:-1],float),np.array(y[2:-1],float),rtol=0,atol=.00002)
        print('61 positions checked.')
