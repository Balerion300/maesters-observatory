"""Bake all lookout panoramas with the same meshes and materials as the film.

Run export.cjs --lookout dragonstone castleyard cressen first. Each face
uses the optical centre of one observer, +Z up. The full-sphere plate keeps
the high gate, lintel and tower directly overhead at ground level. Neither
stars nor the Milky Way are ever included in the plates.
"""
import argparse, base64, json, math
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
import moderngl as gl
from film import Film,Terrain,source,assign,reflection
from direction import TEMP,HERE,basis

LOOKOUT_GROUPS=(
    ('winterfell',), ('dragonstone','castleyard','cressen'), ('shandystone',),
    ('walltop','northwatch','kingsTower','wildwood'), ('oldtown','oldbridge'),
    ('sunspear','sunterrace'), ('riverrun',), ('standfast',), ('road',), ('skirling',),
    ('blackbird',),
)
places={key:i for i,group in enumerate(LOOKOUT_GROUPS) for key in group}
INSTANT=(1.35,14.18,24.27,34.05,44.5,26.,14.,21.,21.,34.05,16.)
# Centre of a face, a few degrees of overscan and sufficient padding for glow.
ORIENT=((0,0),(90,0),(180,0),(270,0),(0,-90),(0,90))

def capture(r,terrain,n,place):
    instant=INSTANT[place]
    ctx=r.ctx
    # Match the wide camera's central n by n texels exactly, including their centres.
    w=n*16//9
    assert (w-n)%2==0 and w*9==16*n
    wet=terrain.desc.get('ground') and terrain.desc['ground']['type']=='water'
    if wet:
        opposite=reflection(r,terrain,(0.,0.,terrain.desc['eye']),place,instant,1080 if n<2000 else 2160)
        opposite.use(6)
    scene=ctx.texture((w,n),4,dtype='f2')
    depth=ctx.depth_renderbuffer((w,n))
    old=r.hdr
    canvas=r.hdr=ctx.framebuffer([scene],depth)
    sheet=ctx.texture_array((n,n,6),4,dtype='f2')
    water=ctx.program(vertex_shader='#version 430\n'+source('full.vert'),
                      fragment_shader='#version 430\n'+source('common.glsl')+'\n'+source('water.glsl')+"""
    in vec2 uv;
    out vec4 paint;
    void main() {
        vec3 d=world(uv);
        float hills=0.;
        // Skirling has its own mountain mesh. The Blackbird is out at sea.
        if(place!=1 && place!=9 && place!=10) {
          float inland=1.;
          if(place==4)inland=clamp01(4.*(d.y+.53));
          if(place==5)inland=clamp01(-d.x+.19);
          if(place==6)inland=.8*smoothstep(-.13,.91,abs(d.y))+.18;
          hills=mountain(d)*inland;
        }
        if(d.z>=hills)discard;
        if(d.z>0.) {
          float k=hillFog(d);
          float haze=.33+.24*k+.23*d.z/max(.001,hills);
          vec3 ridge=mix(vec3(.032,.048,.077),mistCol(),haze);
          paint=vec4(square(ridge),1.);
          return;
        }
        vec3 sea=waterSurface(d,groundColor(d));
        float k=fb(vec3(d.xy*14.,d.z*131.));
        vec3 rim=mistCol()*.73;
        sea=mix(sea,rim,clamp01(exp(d.z*23.)*(.46+.64*k)));
        paint=vec4(square(sea),1.);
    }""")
    quad=ctx.vertex_array(water,[])
    for side,(az,el) in enumerate(ORIENT):
        view=dict(size=(w,n),sky=np.eye(3),eye=(0.,0.,terrain.desc['eye']),
                field=0,time=instant,place=place,offset=(0.,0.),camera=basis(az,el).T,lens=(1.042,0.))
        canvas.use()
        canvas.depth_mask=True
        ctx.enable_only(0)
        canvas.clear(0,0,0,0)
        r.noise.use(0)
        assign(water,**view,waterEnabled=int(bool(wet)))
        quad.render(vertices=3)
        terrain.draw(r,view)
        if terrain.num_smoke:
            canvas.depth_mask=False
            ctx.enable_only(gl.BLEND|gl.DEPTH_TEST)
            ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA
            assign(r.progs['vapour'],**view)
            terrain.smoke.render(vertices=3,instances=terrain.num_smoke)
            canvas.depth_mask=True
        ctx.enable_only(0)
        data=canvas.read(viewport=((w-n)//2,0,n,n),components=4,dtype='f2')
        sheet.write(data,viewport=(0,0,side,n,n,1))
    canvas.release();depth.release();scene.release();water.release();quad.release()
    if wet:opposite.release()
    r.hdr=old
    sheet.build_mipmaps(max_level=7)
    sheet.repeat_x=False;sheet.repeat_y=False
    sheet.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
    return sheet

def flatten(ctx,sheet,width):
    # Uniform samples in longitude and elevation, with a filtered footprint
    # inside each face. Avoid deriving mip levels across a face boundary.
    p=ctx.program(vertex_shader='#version 430\n'+source('full.vert'),
                   fragment_shader='#version 430\n'+source('panorama.frag'))
    qa=ctx.vertex_array(p,[])
    target=ctx.simple_framebuffer((width,width//2),components=4,dtype='f1')
    target.use();ctx.enable_only(0)
    sheet.use(0)
    assign(p,atlas=0,size=(width,width//2))
    qa.render(vertices=3)
    img=Image.frombytes('RGBA',target.size,target.read(components=4,alignment=1))
    target.release();qa.release();p.release()
    return img

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lookouts',nargs='*')
    parser.add_argument('--proof',action='store_true',help='write smaller WebP review plates only')
    parser.add_argument('--install',action='store_true',help='write the current offline assets')
    args=parser.parse_args()
    assert not (args.proof and args.install)
    keys=args.lookouts or places
    assert all(k in places for k in keys)
    destination=HERE.parent/'dome/horizons' if args.install else TEMP
    r=Film(320,180)
    for name in keys:
        model=Terrain(r,'view-'+name)
        source_data=model.desc
        sheet=capture(r,model,1728 if args.proof else 4032,places[name])
        width=3072 if args.proof else 6144
        image=flatten(r.ctx,sheet,width)
        sheet.release()
        stats=BytesIO()
        image.save(stats,format='WEBP',quality=94,method=5,exact=True)
        packed=stats.getvalue()
        decoded=Image.open(BytesIO(packed)).convert('RGBA')
        assert decoded.size==(width,width//2)
        mask=np.asarray(decoded.getchannel('A'))
        assert mask[:12].max()==0, 'clipped overhead'
        assert mask[-1].min()==255 and mask[width//4+2:].min()==255
        data={k:source_data[k] for k in ('key','eye','spots','pose')}
        data['ceiling']=90
        # Include faint smoke, fringe pixels and a margin for the coarsest mip.
        first=int(np.argmax(mask.max(axis=1)>=3))
        data['highest']=min(90,math.ceil(90-360*first/width)+2)
        print(name,len(packed),'bytes. Highest feature below',data['highest'],flush=True)
        if args.install:
            payload='// Generated by trailer/panorama.py from the observatory location models.\nobservatoryHorizon('
            payload+=json.dumps(data,ensure_ascii=False,separators=(',',':'))+',\n"data:image/webp;base64,'
            payload+=base64.b64encode(packed).decode('ascii')+'");\n'
            (destination/(name+'.js')).write_text(payload,encoding='utf-8',newline='\n')
        else:
            (destination/(name+'.webp')).write_bytes(packed)
        del model
    if args.install:
        print('Refresh metadata with node ../dome/workshop/render.cjs --index')

if __name__=='__main__':main()
