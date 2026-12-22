// A level horizon. Positions are those of comparison.py, evaluated in the
// browser at the selected minute. The drawn outline plays no part in this test.
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const canvas = by('headmap'), ctx = canvas.getContext('2d');
  const picker = by('example'), dateField = by('shift'), hourField = by('instant');
  const clocks = {
    jon: ['2067-11-15', -172, 'Four stellar scenes. 15 of 37 lunar groups.'],
    arianne: ['2068-02-13', -172, 'No complete stellar scenes. 12 of 37 lunar groups.'],
    march: ['1956-11-22', -161, 'Three stellar scenes. 11 of 37 lunar groups.'],
    current: ['2035-10-12', -146, 'Four stellar scenes. 11 of 37 lunar groups.']
  };
  const presets = {
    'jon-late': ['jon',248,135], arianne: ['arianne',158,135],
    'jon-sheet': ['jon',158,158], 'jon-early': ['jon',166,273],
    'jon-march': ['jon',193,140], 'jon-april': ['jon',220,135],
    march: ['march',182,141], current: ['current',158,182]
  };
  const D = Math.PI/180, {sin,cos,atan2,asin,acos,abs,max,min,hypot} = Math;
  const wrap = a => (a+540)%360-180;
  const unitBound = z => max(-1,min(1,z));
  const formatted = x => (abs(x)<.05?0:x).toFixed(1).replace('-', '−')+'°';
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const two = x => String(x).padStart(2,'0');
  const clock = m => two(Math.floor(((m+1440)%1440)/60))+':'+two((m+1440)%60);
  const stars = new DataView(Uint8Array.from(atob(skyCatalogue.stars),c=>c.charCodeAt(0)).buffer);
  const list = [], indices=[14,248,262,271,559,620,795];
  for(let i=0;i<stars.getUint32(8,true);i++) {
    const j=12+i*8;
    const ra=stars.getUint16(j,true)*360/65535, dec=stars.getInt16(j+2,true)*90/32767;
    const mag=stars.getInt16(j+4,true)/100;
    list.push({i,ra,dec,mag});
  }
  const background=list.filter(k=>abs(k.ra-201)<50 && abs(k.dec)<48 && !indices.includes(k.i));
  let origin, turn, epoch, refresh = 0;
  function solarSystem(name,t) {
    const p=Astronomy.GeoVector(name,t,true);
    const ra=atan2(p.y,p.x)/D+turn, dec=atan2(p.z,hypot(p.x,p.y))/D;
    return {ra,dec};
  }
  function calculate() {
    const n=+dateField.value, t=epoch+n;
    const sun=solarSystem('Sun',t);
    const sunrise=Math.round(4*(180-acos(-Math.tan(24*D)*Math.tan(sun.dec*D))/D));
    hourField.max=sunrise;
    const minute=+hourField.value, local=t+minute/1440-17/360;
    const N=360/365.25, lst=sun.ra+180+(15+N/24)*minute/60-17*N/360;
    const lat=24*D;
    function project({ra,dec,mag}) {
      const d=dec*D,h=(lst-ra)*D;
      const east=-cos(d)*sin(h), north=cos(lat)*sin(d)-sin(lat)*cos(d)*cos(h);
      const up=sin(lat)*sin(d)+cos(lat)*cos(d)*cos(h);
      return {az:atan2(east,north),alt:asin(unitBound(up)),mag,v:[east,north,up]};
    }
    const moon=project(solarSystem('Moon',local)), light=project(solarSystem('Sun',local));
    const anchors=indices.map(k=>project(list[k]));
    const out=anchors.slice(2,4).map((star,j)=>({
      star,name:j?'Porrima':'Minelauva',
      side:asin(cos(moon.alt)*sin(moon.az-star.az))/D,
      higher:(moon.alt-star.alt)/D, gap:acos(unitBound(dot(moon.v,star.v)))/D
    })).sort((a,b)=>a.gap-b.gap);
    return {n,t,minute,sunrise,moon,light,anchors,out,project};
  }

  function chart(s) {
    const w=canvas.clientWidth,h=canvas.clientHeight, small=w<490;
    const scale=min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    ctx.scale(scale,scale);
    const {anchors,moon,light,out}=s;
    const p=anchors[3], hair=anchors[2];
    // Centre between the stars, north of the body of the figure. The local
    // vertical points up. Orient the field by the horizon, not the artwork.
    const az=p.az+wrap((hair.az-p.az)/D)*D/2;
    const alt=(p.alt+hair.alt)/2-5.0*D;
    const f=min(w/(small ? .81 : 1.04),h/.735);
    const right=[cos(az),-sin(az),0], top=[-sin(az)*sin(alt),-cos(az)*sin(alt),cos(alt)];
    const centre=[sin(az)*cos(alt),cos(az)*cos(alt),sin(alt)];
    const project=v=>{
      const k=2*f/(1+dot(v,centre));
      return [w/2+k*dot(v,right),h*.51-k*dot(v,top)];
    };
    const screen=a=>project(a.v);
    const curve=(a,b,color,width=1,dash=[])=>{
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
      ctx.moveTo(...a);ctx.lineTo(...b);ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
    };
    const disc=(x,y,r,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    };
    const halo=(x,y,r,c)=>{
      const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'#789acd00');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    };
    const text=(x,y,value,color='#edddba',align='center',size=small?12:14,font='Marcellus')=>{
      ctx.font=size+'px '+font+', Georgia, serif';ctx.textAlign=align;
      ctx.strokeStyle='#071122eb';ctx.lineWidth=3.6;ctx.strokeText(value,x,y);
      ctx.fillStyle=color;ctx.fillText(value,x,y);
    };
    const blue=ctx.createLinearGradient(0,0,0,h);
    blue.addColorStop(0, light.alt>-6*D?'#1a355a':'#050c1b');
    blue.addColorStop(1, light.alt>-6*D?'#566886':'#142b46');
    ctx.fillStyle=blue;ctx.fillRect(0,0,w,h);
    const hz=[];
    for (let i=-72;i<=72;i+=1) hz.push(project([sin(az+i*D),cos(az+i*D),0]));
    ctx.beginPath();ctx.moveTo(...hz[0]);for(const pt of hz.slice(1))ctx.lineTo(...pt);
    ctx.lineTo(3*w,4*h);ctx.lineTo(-2*w,4*h);ctx.closePath();
    ctx.fillStyle='#0c1521';ctx.fill();ctx.strokeStyle='#a8946c';ctx.lineWidth=.85;ctx.stroke();
    if(hz[72][1]>26 && hz[72][1]<h-18)text(w-12,hz[70][1]-6,'Horizon','#c3b391','right',11);
    for(const k of background){
      const a=s.project(k),[x,y]=screen(a);
      if(a.alt<0||x<0||x>w||y<0||y>h) continue;
      const b=min(1,max(.17,(7.1-k.mag)*.21));
      if(k.mag<3.6)halo(x,y,7,'#97bcff33');
      disc(x,y,max(.54,1.81-k.mag*.22),'rgba(211,228,255,'+b+')');
    }
    const pts=anchors.map(screen);
    for(const chain of [[2,3,6,0],[6,1,4,5,6]]) {
      for(let j=1;j<chain.length;j++){
        const a=chain[j-1],b=chain[j],dim=min(anchors[a].alt,anchors[b].alt)<0;
        curve(pts[a],pts[b],dim?'#637181':'#7190ac',1,dim?[3,5]:[]);
      }
    }
    anchors.forEach((star,i)=>{
      const [x,y]=pts[i], head=i===2||i===3, below=star.alt<0;
      if(!below)halo(x,y,i?11:20,head?'#ffcd7080':'#abcfff99');
      disc(x,y,i?2.45:3.15,below?'#8597aa':head?'#ffdfa2':'#f0f7ff');
      if(head){ctx.strokeStyle=below?'#728396':'#efd092b5';ctx.lineWidth=.85;
        ctx.beginPath();ctx.arc(x,y,5.1,0,2*Math.PI);ctx.stroke();}
    });
    const [x,y]=screen(moon), inFrame=x>13&&x<w-13&&y>20&&y<h-15;
    if(inFrame) {
      const [a,b]=screen(out[0].star);
      if(hypot(a-x,b-y)>23)curve([a,b],[x,y],'#ebc97e9f',.9,[2,4]);
      const radius=small?8:10,lit=1-dot(light.v,moon.v);
      halo(x,y,4.7*radius,moon.alt<0?'#99aabc43':'#fbd99146');
      ctx.save();ctx.translate(x,y);
      const dir=light.v.map((v,i)=>v-dot(light.v,moon.v)*moon.v[i]);
      const [lx,ly]=project(moon.v.map((v,i)=>v+.0001*dir[i]));
      ctx.rotate(atan2(ly-y,lx-x));
      disc(0,0,radius,'#283749');
      ctx.beginPath();
      ctx.arc(0,0,radius,-Math.PI/2,Math.PI/2);
      for(let a=90;a>=-90;a--)ctx.lineTo((1-lit)*radius*cos(a*D),radius*sin(a*D));
      ctx.fillStyle=moon.alt<0?'#8a9bad':'#fff0c8';ctx.fill();
      ctx.restore();
    }
    const used=[];
    const labels=(at,name,dir,color,dist)=>{
      const [x0,y0]=at, fz=small?12:14;
      ctx.font=fz+'px Marcellus,Georgia,serif';
      const span=ctx.measureText(name).width+8;
      const candidates=[];
      for(const orient of [dir,-dir]){
        for(const offset of [dist,-dist,0,dist*1.7,-1.7*dist]){
          const tx=x0+orient*(small?17:28),ty=y0+offset;
          const xl=orient===1?tx:tx-span, xr=xl+span;
          const rect=[xl,ty-fz*.65,xr,ty+fz*.65];
          if(xl<4||xr>w-4||ty<22||ty>h-21)continue;
          const blocks=used.filter(([a,b,c,d])=>xr>a&&xl<c&&ty+12>b&&ty-12<d).length;
          const covers=[...pts,[x,y]].filter(([a,b])=>a+8>xl&&a-8<xr&&abs(ty-b)<13).length;
          candidates.push({orient,tx,ty,rect,cost:blocks*10+covers*3+(dir===orient?0:1)});
        }
      }
      if(!candidates.length)return;
      const {orient,tx,ty,rect}=candidates.sort((a,b)=>a.cost-b.cost)[0];used.push(rect);
      const n=hypot(tx-x0,ty-y0);
      const reach=inFrame&&at[0]===x?12:7;
      curve([x0+(tx-x0)*reach/n,y0+(ty-y0)*reach/n],[tx,ty],color+'96',.75);
      text(tx+orient*3,ty+fz*.34,name,color,orient<0?'right':'left',fz);
    };
    const hand=pts[2][0]<pts[3][0]?-1:1;
    if(inFrame)labels([x,y],'Moon',x>pts[3][0]?1:-1,moon.alt<0?'#99a9c1':'#fff0c8',-16);
    labels(pts[2],'Minelauva',hand,hair.alt<0?'#9cadbe':'#ffdea6',13);
    labels(pts[3],'Porrima',-hand,p.alt<0?'#9cadbe':'#ffdea6',14);
    if(!small && pts[0][1]<h-28)labels(pts[0],'Spica',1,anchors[0].alt<0?'#99abc0':'#b4d2ec',15);
    if(!inFrame)text(w/2,23,'Moon outside this view  ·  '+formatted(out[0].gap)+' from '+out[0].name,'#f1deb2','center',small?11:13);
    const status=anchors.every(k=>k.alt<0)?'All seven stars below the horizon':light.alt>-6*D?'Bright twilight':light.alt>-12*D?'Twilight':'';
    if(status)text(w/2,h-15,status,'#ced4dd','center',small?12:14);
  }

  const date = n => new Date(Date.UTC(299,8,11+n)).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'});
  function show() {
    const s=calculate(), {minute,sunrise,anchors,out,moon}=s;
    const rise=sunrise-minute;
    const remaining=Math.floor(rise/60)+'h '+two(rise%60)+'m';
    by('plate-day').textContent='+'+s.n+'   ·   '+date(s.n);
    by('plate-time').textContent=clock(minute)+'   ·   '+remaining+' to sunrise';
    dateField.setAttribute('aria-valuetext',by('plate-day').textContent);
    hourField.setAttribute('aria-valuetext',by('plate-time').textContent);
    const count=anchors.filter(k=>k.alt>0).length;
    by('mz').textContent=formatted(moon.alt/D);
    by('hz').textContent=formatted(anchors[2].alt/D);
    by('pz').textContent=formatted(anchors[3].alt/D);
    by('up').textContent=count+' of 7';
    const a=out[0], set=out.filter(k=>k.star.alt<=0);
    const visible=set.length===2?'Both head stars are below the horizon. ':
      set.length===1?set[0].name+' is below the horizon. ':'';
    const word=a.higher>=0?'above':'below';
    const note=moon.alt<=0?'The Moon is below the horizon. ':
      a.gap>22?'The Moon is outside the figure, '+formatted(a.gap)+' from the nearer head star. ':
      'The Moon is '+formatted(abs(a.higher))+' '+word+' '+a.name+' and '+formatted(abs(a.side))+' to one side. ';
    const when=minute>=0?'The departure is on the morning of '+date(s.n+1)+'.':'It is still the evening of '+date(s.n)+'.';
    by('height-report').textContent=visible+note+when;
    const [day,angle,score]=clocks[origin];
    by('origin').textContent='Capture reference '+day+' UT, '+formatted(angle).replace('.0°','°')+'. '+score+' ';
    canvas.setAttribute('aria-label',count+' stars above the horizon. Moon '+formatted(moon.alt/D)+', Porrima '+formatted(anchors[3].alt/D)+', Minelauva '+formatted(anchors[2].alt/D)+'.');
    chart(s);
  }
  function load() {
    const [which,n,m]=presets[picker.value]||presets['jon-late'];
    origin=which;
    turn=clocks[origin][1];
    epoch=Astronomy.MakeTime(new Date(clocks[origin][0]+'T00:00:00Z')).ut;
    dateField.value=n;hourField.value=m;show();
  }
  function manual() {
    picker.value=Object.keys(presets).find(k=>{
      const [which,d,m]=presets[k];
      return which===origin&&d===+dateField.value&&m===+hourField.value;
    })||'free';
    show();
  }
  picker.addEventListener('change',load);
  dateField.addEventListener('input',manual);
  hourField.addEventListener('input',manual);
  const draw=()=>{ cancelAnimationFrame(refresh);refresh=requestAnimationFrame(show); };
  load();
  new ResizeObserver(draw).observe(canvas);
  document.fonts.ready.then(draw);
})();
