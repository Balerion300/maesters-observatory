"""Offline GL 4.3 renderer for The Maester's Observatory. Coordinates in metres."""
import argparse, base64, json, os, sys, time, subprocess
from pathlib import Path
from math import sin,cos,pi,radians as rad,exp
import moderngl as gl
import numpy as np
from PIL import Image
from direction import TEMP,HERE,basis

def source(path):
    return (HERE/path).read_text(encoding="utf-8")
def assign(program,**values):
    for k,v in values.items():
        if k not in program: continue
        if isinstance(v,np.ndarray):
            program[k].write(v.astype('f4',copy=False).tobytes())
        else:
            program[k].value=v
def f32(n):
    return np.ascontiguousarray(n,dtype='f4')
def buffer(ctx,data):
    return ctx.buffer(f32(data))
def read(name):
    return json.loads((TEMP/(name+'.json')).read_text(encoding='utf-8'))

class Terrain:
    def __init__(self,r,name):
        ctx=r.ctx
        self.desc=read(name)
        self.stream=ctx.buffer((TEMP/(name+'.tri')).read_bytes())
        self.shaped=self.desc.get('shaped',False)
        layout=(self.stream,'3f 4f1 4f1','vertex','paint','polish') if self.shaped else (self.stream,'3f 4f1','vertex','paint')
        self.vao=ctx.vertex_array(r.progs['stone'],[layout])
        self.num_smoke=len(self.desc.get('smoke',[]))
        if self.num_smoke:
            wisps=[[*v[:7],*[c/255. for c in (v[7] if len(v)>7 else [89,101,121])]]
                    for v in self.desc['smoke']]
            self.fumes=buffer(ctx,wisps)
            self.smoke=ctx.vertex_array(r.progs['vapour'],[(self.fumes,'3f 4f 3f /i','origin','shape','tint')])
        lights=[]
        for x,y,z,d,p,*c in self.desc['glows']:
            tone=c[0] if c and c[0] else [255,134,50]
            lights.append([x,y,z,d,p,*[v/255. for v in tone]])
        self.halo=None
        if lights:
            self.data=buffer(ctx,lights)
            self.halo=ctx.vertex_array(r.progs['lamps'],[(self.data,'3f f f 3f','xyz','radius','power','heat')])
        lights=sorted(self.desc['lamps'],key=lambda x:((x[2]-self.desc["eye"])**2+x[0]**2+x[1]**2)**.5/max(.01,x[3]))
        self.focus=self.desc.get('fires',[])
        lights=self.focus+lights
        self.lamps=np.zeros((12,4),dtype='f4')
        for k,r in enumerate(lights[:12]):
            self.lamps[k]=r[:4]
        self.count=min(len(lights),12)
        self.anchorage=np.zeros((32,4),'f4')
        ships=[g for g in self.desc['glows'] if g[1]>161 and 2<g[2]<9.5]
        for j,g in enumerate(ships[:32]):
            self.anchorage[j]=g[:4]
        self.onwater=min(len(ships),32)
    def local_shadows(self,r,focus):
        # Render the six faces of a light's visibility field in metres.
        # Only the few explicitly designated primary fires need this pass.
        if not focus:return
        ctx=r.ctx
        n=900
        prog=ctx.program(vertex_shader="""#version 430
            in vec3 vertex;
            out vec3 v;
            uniform vec3 light;
            uniform mat3 frame;
            void main(){
                v=vertex-light;
                vec3 w=frame*v;
                gl_Position=vec4(w.xy/1.055,w.z-.114,w.z);
            }""",fragment_shader="""#version 430
            in vec3 v;
            out float metres;
            void main(){metres=length(v);}""")
        v=ctx.vertex_array(prog,[(self.stream,'3f 8x' if self.shaped else '3f 4x','vertex')])
        self.sources=ctx.texture_array((n,n,6*len(focus)),1,dtype='f4')
        self.sources.repeat_x=False; self.sources.repeat_y=False
        self.sources.filter=(gl.NEAREST,gl.NEAREST)
        old=ctx.fbo
        bounds=ctx.viewport
        light=ctx.simple_framebuffer((n,n),components=1,dtype='f4')
        light.use()
        ctx.enable_only(gl.DEPTH_TEST)
        ctx.depth_func='<='
        for i,row in enumerate(focus):
            for face,(a,b) in enumerate(((0,0),(90,0),(180,0),(270,0),(0,90),(0,-90))):
                light.clear(200,0,0,1,depth=1.)
                assign(prog,frame=basis(a,b).T,light=row[:3])
                v.render()
                fb=light.read(components=1,dtype='f4')
                self.sources.write(fb,viewport=(0,0,6*i+face,n,n,1))
        old.use()
        ctx.viewport=bounds
        v.release();prog.release();light.release()
    def cast_shadows(self,r,origin,place,sun):
        self.local_shadows(r,self.focus)
        ctx=r.ctx
        n=4096
        self.shadow=[]
        v=ctx.vertex_array(r.progs['relief'],[(self.stream,'3f 8x' if self.shaped else '3f 4x','vertex')])
        old=ctx.fbo
        state=ctx.viewport
        for key in range(4):
            depth=ctx.depth_texture((n,n))
            depth.repeat_x=False;depth.repeat_y=False
            depth.compare_func='<='
            depth.filter=(gl.LINEAR,gl.LINEAR)
            self.shadow.append(depth)
            target=ctx.framebuffer(depth_attachment=depth)
            target.use()
            target.clear(depth=1.)
            ctx.enable_only(gl.DEPTH_TEST)
            ctx.depth_func='<='
            assign(r.progs['relief'],keyLight=key,siteOrigin=origin,place=place,sun=sun,eye=(0.,0.,self.desc['eye']))
            v.render()
            target.release()
        v.release()
        old.use()
        ctx.viewport=state
    def draw(self,r,view):
        sun=rad(self.desc['light'])
        values=dict(**view,fog=float(self.desc['fog']),sun=(.76*sin(sun),.76*cos(sun),.65),lamps=self.lamps,lampCount=self.count)
        origin=(self.desc['east'],self.desc['north'],0.)
        if not hasattr(self,'shadow'):self.cast_shadows(r,origin,view['place'],values['sun'])
        for i,z in enumerate(self.shadow):z.use(7+i)
        if self.focus:self.sources.use(11)
        assign(r.progs['stone'],**values,siteOrigin=origin,moonMap=7,flameMap=8,tipMap=9,skyMap=10,keyCount=len(self.focus))
        r.ctx.enable_only(gl.DEPTH_TEST)
        r.ctx.depth_func='<='
        self.vao.render()
        if self.halo is not None:
            r.ctx.enable(gl.PROGRAM_POINT_SIZE|gl.BLEND)
            r.ctx.blend_func=gl.ONE,gl.ONE
            assign(r.progs['lamps'],**values)
            r.ctx.fbo.depth_mask=False
            self.halo.render(gl.POINTS)
            r.ctx.fbo.depth_mask=True

def reflection(r,terrain,pos,place,instant,n):
    """Project the port, buildings, vessels and lanterns across the waterline."""
    ctx=r.ctx
    w=n*16//9
    assert (w-n)%2==0 and 9*w==16*n
    tx=ctx.texture((w,n),4,dtype='f2')
    depth=ctx.depth_renderbuffer((w,n))
    canvas=ctx.framebuffer([tx],depth)
    sheet=ctx.texture_array((n,n,5),4,dtype='f2')
    below=(pos[0],pos[1],-pos[2])
    for side in range(5):
        view=dict(size=(w,n),sky=np.eye(3),eye=below,field=0,time=instant,place=place,offset=(0.,0.),
                  camera=basis((side%4)*90,90 if side==4 else 0).T,lens=(1.056,0.))
        canvas.use()
        canvas.depth_mask=True
        ctx.enable_only(0)
        canvas.clear(0,0,0,0)
        r.noise.use(0)
        terrain.draw(r,view)
        data=canvas.read(viewport=((w-n)//2,0,n,n),components=4,dtype='f2')
        sheet.write(data,viewport=(0,0,side,n,n,1))
    canvas.release();depth.release();tx.release()
    sheet.build_mipmaps(max_level=7)
    sheet.repeat_x=False;sheet.repeat_y=False
    sheet.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
    return sheet

class Film:
    '''Only the rendering passes used to bake the Observatory panoramas.'''
    def __init__(self,w,h):
        ctx=self.ctx=gl.create_standalone_context(require=430)
        self.hdr=None
        self.progs={}
        for name in ('stone','relief','lamps','vapour'):
            prefix='#version 430\n'+source('common.glsl')+'\n'
            if name in ('stone','relief'):
                prefix+=source('nightfire.glsl')+'\n'
            self.progs[name]=ctx.program(vertex_shader=prefix+source(name+'.vert'),
                                         fragment_shader=prefix+source(name+'.frag'))
        self.noise=ctx.texture3d((128,128,128),1,np.random.default_rng(1168).integers(256,size=(128,128,128),dtype='u1'))
        self.noise.filter=(gl.LINEAR,gl.LINEAR)
