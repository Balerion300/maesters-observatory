"""Classify the dome's J2000 vectors and recover the IAU boundary arcs.

Build-only dependency: astronomy-engine==2.1.19. The package's row lookup
uses B1875 coordinates stored in 1/24 degree units. Intersect all intervals,
find adjacent unlike cells and bring the resulting grid back to J2000.
Use the public Constellation API as an independent check on the rotation.
"""
import json
import math
import sys

import astronomy.astronomy as ae
import numpy as np


def outlines():
    bounds = ae._ConstelBounds
    names = ae._ConstelNames
    ra = np.array(sorted({x for _, x, _, _ in bounds} | {y for _, _, y, _ in bounds}))
    dec = np.array(sorted({z for _, _, _, z in bounds} | {2160}))
    grid = np.full((len(dec)-1, len(ra)-1), -1)
    for index, left, right, bottom in reversed(bounds):
        grid[np.searchsorted(dec, bottom):,
             np.searchsorted(ra, left):np.searchsorted(ra, right)] = index
    assert np.min(grid) >= 0
    for axis, cells, x, y in ((0, grid, ra, dec), (1, grid.T, dec, ra)):
        for j in range(len(y)-1):
            if axis == 0 and j == 0:
                continue
            a, b = cells[j], cells[j-1]
            changes = np.flatnonzero((np.diff(a) != 0) | (np.diff(b) != 0)) + 1
            stops = np.r_[0, changes, len(x)-1]
            for left, right in zip(stops[:-1], stops[1:]):
                if a[left] != b[left]:
                    yield [names[a[left]][0], names[b[left]][0], axis,
                           y[j]/24, x[left]/24, x[right]/24]


def identify(stars):
    labels = {}
    for key, (x, y, z) in stars.items():
        ra = math.degrees(math.atan2(y, x)) % 360
        dec = math.degrees(math.asin(z))
        ref = ae.Constellation(ra/15, dec)
        labels[key] = ref.symbol
        a, b = math.radians(15*ref.ra1875), math.radians(ref.dec1875)
        rotation = ae.InverseRotation(ae._ConstelRot).rot
        v = np.array([math.cos(a)*math.cos(b), math.sin(a)*math.cos(b), math.sin(b)])
        assert np.linalg.norm(v @ np.array(rotation)-[x, y, z]) < 1e-8
    return dict(stars=labels, rotation=rotation, arcs=list(outlines()))


if __name__ == '__main__':
    json.dump(identify(json.load(sys.stdin)), sys.stdout)
