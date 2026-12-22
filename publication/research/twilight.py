"""Compare interpretations of Jon's south, dawn and dusk. Run beside comparison.py."""
import numpy as np
import stellar as s
import comparison as c

STRICT = "10 degrees, fixed"
BROAD = "22.5 degrees, fixed"
HOUR = "22.5 degrees, one hour"
PRIMARY = "one hour, twilight"


def selections(t, r):
    # The times of the two observations may vary independently.
    sword, crown, horse, davos, west = s.core(t, r)
    other = crown & davos & west
    dawn, lm = s.tw(t + 81, r, 'wildwood', -6, True)
    dusk, le = s.tw(t + 98, r, 'wildwood', -8)
    fixed = np.zeros(t.shape, bool)
    morning, evening, lit_m, lit_e = [fixed.copy() for _ in range(4)]
    for minutes in range(-60, 61, 5):
        h = minutes / 60
        shift = h * (15 + s.N / 24)
        az = s.hor(*s.eq(s.star(6)), lm + shift, 62)[0]
        m = (abs(az - 180) <= 22.5) & s.low('Sword', lm + shift, 'wildwood')
        e = np.logical_and.reduce([
            (s.wrap(le + shift - s.eq(v)[0]) < 0) &
            (s.height(v, le + shift, 'wildwood') > 0) for v in s.HORSE])
        if minutes == 0:
            fixed = m & horse
        morning |= m
        evening |= e
        # Missing twilight crossings already fail the star tests (NaN meridian).
        a = s.place(t + 81, r, 'wildwood', np.nan_to_num(dawn) + h)[2]
        b = s.place(t + 98, r, 'wildwood', np.nan_to_num(dusk) + h)[2]
        lit_m |= m & (a >= -12) & (a <= -3)
        lit_e |= e & (b >= -12) & (b <= -6)
    return {STRICT: other & sword & horse, BROAD: other & fixed,
            HOUR: other & morning & evening, PRIMARY: other & lit_m & lit_e}


def run():
    days = np.arange(s.day0(1900) + .5, s.day0(2100) + .5)
    c.interval(days.min() - 2, days.max() + 550)
    year = s.day0(2000) + .5 + np.arange(366)
    t, r = np.meshgrid(year, np.arange(-180, 180))
    annual = selections(t.ravel(), r.ravel())
    ordinary = selections(days, np.zeros_like(days))
    # Enumerate every whole-degree turn placing Mars in the Moonmaid at midnight.
    a, d = np.array([s.eq(k) for k in c.MAID]).T
    ra, dec = s.at('Mars', days)
    keep = (dec >= d.min() - 1) & (dec <= d.max() + 1)
    n = int(np.ceil(a.max() - a.min() + 2)) + 2
    r = s.wrap(np.floor(a.min() - ra[keep] - 1)[:, None] + np.arange(n)).ravel()
    t = np.repeat(days[keep], n)
    sel = s.inside(s.vec(*s.at('Mars', t, r))) & (s.crown(t + 56, r)[1] <= -12)
    t, r = t[sel], r[sel]
    tests = selections(t, r)
    union = np.logical_or.reduce(list(tests.values()))
    t, r = t[union], r[union]
    light = np.concatenate([c.overlay(t[i:i+1000], r[i:i+1000])
                            for i in range(0, len(t), 1000)])
    scores = np.stack(list(c.phases(days)[0].values()))
    for name, mask in tests.items():
        valid = mask[union]
        hits = valid & (light >= 55)
        dates = t[hits]
        lunar = scores[:, (dates - days[0]).astype(int)]
        print(name, 'year', annual[name].sum(), 'unturned', ordinary[name].sum(),
              'midnight', valid.sum(), 'evening', sum(valid & (light >= -1)),
              'capture', hits.sum(), 'dates', len(set(dates)), 'lunar', lunar.max(1),
              '60%', sum(valid & (light >= 60)), lunar[:, light[hits] >= 60].max(1))
        if name == PRIMARY:
            for ride in (3, 2, 1):
                tests_d = c.window(dates + 158, r[hits], ride=ride, step=2)[0]
                print('Dorne, hours', ride, [x.any(1).sum() for x in tests_d])
            for start, turn in c.CHOICES:
                print(s.stamp(start), turn, bool(selections(np.array([start]), turn)[PRIMARY][0]))
    shifts = np.arange(-365, 366)
    starts = c.ARIANNE + shifts
    turns = np.full_like(starts, -172)
    evening = c.overlay(starts, turns)
    for name, match in selections(starts, turns).items():
        print('Backwards', name, c.intervals(shifts, match & (evening >= -1)),
              c.intervals(shifts, match & (evening >= 55)))
    assert not selections(np.full(360, c.ARIANNE), np.arange(-180, 180))[PRIMARY].any()
    assert annual[STRICT].sum() == 1771 and annual[PRIMARY].sum() == 5146


if __name__ == '__main__':
    run()
