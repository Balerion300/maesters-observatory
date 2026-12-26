"""Build the portable artist kit from the Observatory's registered drawings."""
import csv, io, json, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from psd_tools import PSDImage
from psd_tools.api.layers import PixelLayer
from psd_tools.constants import Compression

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
groups = json.loads((ROOT/'model/constellations.json').read_text(encoding='utf8'))
pins = json.loads((ROOT/'model/illustrations.json').read_text(encoding='utf8'))
source = (ROOT/'dome/guide/charts.js').read_text(encoding='utf8')
fields = json.loads(source.split('const chartFields = ')[1].strip().rstrip(';'))
drawings = {plate[0]:d for d in fields.values() for plate in d['plates']}
with (ROOT/'publication/research/stars.csv').open(encoding='utf-8-sig') as file:
    rows = list(csv.DictReader(file))
aliases = dict(rider='ice', cradle='crown', lord='horse', stallion='horse',
               **{'hanging-cradle':'crown', 'high-crown':'crown'})

def metadata(key):
    model = groups[aliases.get(key,key)]
    stars = sorted((r for r in rows if r['key']==key), key=lambda r:int(r['plate_order']))
    with Image.open(ROOT/'dome/plates'/f'{key}.png') as art:
        w,h = art.size
    expected = [s['hip'] for s in model['stars']]
    variant = model.get('variants',{}).get(key,model)
    lines = variant['lines']
    if key in ['high-crown','hanging-cradle']:
        expected.append(76307)
    expected += [s['hip'] for s in variant.get('extraStars',[])]
    assert expected == [int(r['hip']) for r in stars], key
    field = drawings[key]
    chart = field.get('variants',{}).get(key,field)
    assert chart['west'] == lines, key
    # Extra points are obtained by intersecting the star rays with the fitted
    # illustration mesh. Only the original registration points deform the art.
    extra = field.get('extraPoints',{}).get(key,[])
    coords = pins[key] + [[round(u*w),round(v*h)] for u,v in extra]
    assert len(coords) == len(stars), key
    marks = []
    for (x,y),star in zip(coords,stars):
        if key=='hanging-cradle':
            x = w-x
        assert 0<=x<w and 0<=y<h
        marks.append([x,y,star['landmark'],star['star'],star['hip']])
    return dict(name=stars[0]['drawing'],w=w,h=h,marks=marks,lines=lines)

def png(im):
    stream = io.BytesIO()
    im.save(stream,'PNG')
    return stream.getvalue()

def template(z,key,d):
    size = d['w'],d['h']
    blank = Image.new('RGBA',size)
    black = Image.new('RGB',size,'black')
    art = Image.open(ROOT/'dome/plates'/f'{key}.png').convert('RGB')
    # Preserve the screen-blended luminance as a removable white ink layer.
    ref = Image.new('RGB',size,'white')
    ref.putalpha(art.convert('L'))
    trace,stars,nums = (blank.copy() for _ in range(3))
    pen = ImageDraw.Draw(trace)
    for line in d['lines']:
        pen.line([tuple(d['marks'][i][:2]) for i in line],fill='#62d7ea',width=2)
    for i,(x,y,*_) in enumerate(d['marks'],1):
        p = ImageDraw.Draw(stars)
        p.ellipse((x-11,y-11,x+11,y+11),outline='#ffca64',width=3)
        p.ellipse((x-2,y-2,x+2,y+2),fill='white')
        ImageDraw.Draw(nums).text((min(x+15,size[0]-38),max(3,y-32)),str(i),font=ImageFont.load_default(size=24),
                                  fill='#ffdf97',stroke_width=3,stroke_fill='#132130')
    folder = 'templates/'+key+'/'
    psd = PSDImage.new('RGBA',size,color=(0,0,0,255))
    layers = [('Black sky - keep for export',black),('Current art - hide for export',ref),
              ('Your drawing',blank),('Lines - hide',trace),('Stars - hide',stars),('Numbers - hide',nums)]
    for name,im in layers:
        PixelLayer.frompil(im,psd,name=name,compression=Compression.RLE)
    buf = io.BytesIO()
    psd.save(buf)
    buf.seek(0)
    check = PSDImage.open(buf)
    assert check.size==size and [l.name for l in check]==[n for n,_ in layers]
    assert check[2].topil().getchannel('A').getbbox() is None
    assert check[1].topil().getchannel('A').tobytes()==art.convert('L').tobytes()
    z.writestr(folder+key+'.psd',buf.getvalue())
    for name,im in [('current',ref),('lines',trace),('stars',stars),('numbers',nums)]:
        z.writestr(folder+name+'.png',png(im))
    layout = Image.alpha_composite(Image.alpha_composite(black.convert('RGBA'),trace),stars)
    z.writestr(folder+'layout.png',png(layout.convert('RGB')))
    def identity(star,hip):
        return star if star==f'HIP {hip}' else f'{star} (HIP {hip})'
    labels = [f'{i}. {label} = {identity(star,hip)} at ({x}, {y})'
              for i,(x,y,label,star,hip) in enumerate(d['marks'],1)]
    z.writestr(folder+'anchors.txt','\n'.join([d['name'],f"{key}.png | {size[0]} x {size[1]} px | x,y from top left",*labels]))
    print(key,len(labels),flush=True)

if __name__=='__main__':
    data = {k:metadata(k) for k in sorted(pins)}
    assert set(data)=={f.stem for f in (ROOT/'dome/plates').glob('*.png')}
    (HERE/'charts.js').write_text('const charts = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n',encoding='utf8')
    with zipfile.ZipFile(HERE/'artist-kit.zip','w',zipfile.ZIP_DEFLATED) as z:
        for name in ['index.html','charts.js','README.md','credit.txt']:
            z.write(HERE/name,name)
        for name in ['RIGHTS.md','LICENSE']:
            z.write(ROOT/name,name)
        for key,d in data.items():
            template(z,key,d)
