import numpy as np
import os
from pathlib import Path
from math import sin,cos,radians as rad

HERE=Path(__file__).resolve().parent
TEMP=Path(os.environ.get('OBS_RENDER_TEMP',HERE/'cache'))

def basis(az,el,roll=0):
    a,e,r=map(rad,(az,el,roll))
    z=np.array([sin(a)*cos(e),cos(a)*cos(e),sin(e)])
    x=np.array([cos(a),-sin(a),0])
    y=np.cross(x,z)
    return np.array([x*cos(r)+y*sin(r),-x*sin(r)+y*cos(r),z])
