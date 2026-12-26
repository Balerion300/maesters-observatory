'use strict';
const byId=id=>document.getElementById(id);
const fields=byId('fields'), scene=byId('scene'), section=byId('section');
const copy=o=>JSON.parse(JSON.stringify(o));
let draft=copy(stockSky), choice={chronology:'crown',locations:'54'}, dirty=false;
const places={'54':'winterfell','66':'skirling','35':'dragonstone','62':'walltop','23':'shandystone','26':'oldtown','55':'blackbird','34':'standfast','40':'riverrun','39':'road',sunspear:'sunspear'};
const nights={thief:['Jon at Skirling Pass','skirling/jon'], crown:['Jaime on the road','road/jaime'],morning:['Jon at dawn','wildwood/jon'],stallion:['Jon at dusk','kingsTower/jon'],smuggler:['Davos at Dragonstone','dragonstone/davos'],queenmaker:['Dorne on the shared calendar','study'],sam:['Sam at sea','blackbird/sam']};
const example={sword:'wildwood/jon',maid:'skirling/jon',horse:'kingsTower/jon',crown:'road/jaime',swan:'road/jaime',ship:'dragonstone/davos',ice:'dragonstone/davos',lantern:'dragonstone/davos',ghost:'standfast/dunk',sow:'standfast/dunk',cat:'winterfell'};
const parentFigure={rider:'ice',cradle:'crown','high-crown':'crown','hanging-cradle':'crown',lord:'horse',stallion:'horse'};
for(const [id,path] of Object.entries(places))scene.add(new Option(stockSky.locations[id].name,path));
for(const [title,path] of Object.values(nights))scene.add(new Option(title,path));
scene.add(new Option('Arianne’s illustration','shandystone/arianne'));
scene.add(new Option('Dunk at Standfast','standfast/dunk'));
scene.add(new Option('Full study','lab'));
scene.value='winterfell';
function message(s,bad=false){
  byId('status').textContent=s;
  byId('status').classList.toggle('error',bad);
}
function changed(){dirty=true;message('Changes ready to preview. Save a copy to keep them.')}
function add(tag,text='',parent=fields){
  const node=document.createElement(tag);
  node.textContent=text; parent.append(node);return node;
}
function field(key,obj,k,type='text',parent=fields){
  const label=add('label',key,parent);
  const el=add(type==='textarea'?'textarea':'input','',label);
  if(type!=='textarea')el.type=type;
  if(type==='number')el.step='any';
  el.value=obj[k];
  el.oninput=()=>{obj[k]=type==='number'?el.valueAsNumber:el.value;changed()};
  return el;
}
function select(label,entries,value,fn,parent=fields){
  const el=add('select','',add('label',label,parent));
  for(const [id,name] of entries)el.add(new Option(name,id));
  el.value=value;
  el.onchange=()=>fn(el.value);
  return el;
}
function pick(label,items){
  const k=section.value;
  const id=choice[k]??items[0][0];
  select(label,items,id,v=>{choice[k]=v;draw()});
  return id;
}
function pair(){const r=add('div');r.className='row';return r}
const buf=new DataView(Uint8Array.from(atob(skyCatalogue.stars),v=>v.charCodeAt(0)).buffer);
const catalog=Array.from({length:buf.getUint32(8,true)},(_,i)=>{
  const n=12+i*8,ra=buf.getUint16(n,true)*2*Math.PI/65535,dec=buf.getInt16(n+2,true)*Math.PI/65534;
  return {i,x:Math.cos(ra)*Math.cos(dec),y:Math.sin(ra)*Math.cos(dec),z:Math.sin(dec),mag:buf.getInt16(n+4,true)/100};
});
const known=new Map(Object.values(stockSky.constellations).flatMap(g=>
  [g,...Object.values(g.variants||{})].flatMap(d=>[...(d.stars||[]),...(d.extraStars||[])]
    .map(({index,hip,label})=>[index,{index,hip,label}]))));
function nearby(id){
  const a=catalog[id];
  return catalog.map(b=>[b,Math.acos(Math.min(1,Math.max(-1,a.x*b.x+a.y*b.y+a.z*b.z)))*180/Math.PI])
    .sort((a,b)=>a[1]-b[1]).slice(0,40).map(([b,d])=>[b.i,(known.get(b.i)?.label||'#'+b.i)+' · '+d.toFixed(1)+'° · mag '+b.mag.toFixed(1)]);
}
function draw(){
  fields.replaceChildren();
  switch(section.value){
    case 'chronology':{
      const c=draft.chronology;
      add('p','Try moving Jaime’s night from 56 to 58. Watch how much the Moon changes while the Crown still passes overhead.');
      const id=pick('Story',Object.entries(nights).map(([k,[v]])=>[k,v]));
      scene.value=nights[id][1];
      field('Nights from the reference night',c.offsets,id,'number');
      const times={thief:[['thief','Rising Moon'],['second','The Thief']],smuggler:[['smuggler','The Galley'],['moon','The Moon']]};
      for(const [k,t] of times[id]||((id in c.hours)?[[id,'Local time']]:[]))field(t,c.hours,k,'time');
      if(id==='crown')add('p','The clock follows the highest jewel to its highest point.');
      if(id==='queenmaker')add('p','This opens the date in the study. Arianne’s illustrated scene has its own Moon.');
      add('h2','The whole sky');
      field('Earth date at midnight UT',c,'reference','date');
      field('Turn about the pole in degrees',c,'rotation','number');
      add('p','These two settings move the Sun, Moon and planets together. A positive angle increases right ascension.');
      break;
    }
    case 'locations':{
      const id=pick('Location',Object.entries(stockSky.locations).map(([k,l])=>[k,l.name]));
      scene.value=places[id];
      const l=draft.locations[id];
      field('Name',l,'name');
      field('Latitude in degrees',l,'lat','number');
      field('Longitude east of Oldtown',l,'lon','number');
      add('p','Use negative numbers for south or west. This moves the sky over the existing panorama. Try 35 instead of 54 at Winterfell and look for the blue eye.');
      break;
    }
    case 'constellations':{
      const id=pick('Figure',Object.entries(stockSky.constellations).map(([k,g])=>[k,g.southron]));
      scene.value=example[id];
      const g=draft.constellations[id];
      field('Southron name',g,'southron');
      field('Free folk name',g,'freeFolk');
      const variants=Object.keys(g.variants||{});
      const art=variants.includes(choice[id])?choice[id]:id;
      if(variants.length) select('Drawing',[ [id,g.southron],...variants.map(k=>[k,
        k==='high-crown'?'High Crown':k==='hanging-cradle'?'Hanging Cradle':g.freeFolk]) ],
        art,v=>{choice[id]=v;draw()});
      const drawing=g.variants?.[art]||g;
      const high=id==='crown'&&art!==id;
      add('p','Change tradition under Sky in the preview. Registration stars set the position of the illustration. Extra stars affect the lines alone.');
      const marks=[...g.stars,...(high?[{label:'μ CrB · upper star'}]:[]),...(drawing.extraStars||[])];
      marks.forEach((star,i)=>{
        if(high&&i===g.stars.length){add('p',i+' · '+star.label);return}
        const d=add('details');
        add('summary',i+' · '+star.label+(star.landmark?' · '+star.landmark:''),d);
        d.ontoggle=()=>{
          if(!d.open||d.children.length>1)return;
          const choose=n=>{
            const index=Number(n);
            if(!Number.isInteger(index)||!catalog[index])return message('Choose a catalogue number from 0 to 8794.',true);
            Object.assign(star,known.get(index)||{index,hip:null,label:'#'+index});
            changed();draw();
          };
          select('Nearest stars by separation and magnitude',nearby(star.index),star.index,choose,d);
          const input=field('Catalogue index',{index:star.index},'index','number',d);
          input.oninput=null;
          const button=add('button','Use this star',d);
          button.onclick=()=>choose(input.valueAsNumber);
          field('Star label',star,'label','text',d);
          if(star.landmark)field('Landmark',star,'landmark','text',d);
        };
      });
      const lines=field('Lines · one path per row',{paths:drawing.lines.map(a=>a.join(' ')).join('\n')},'paths','textarea');
      lines.oninput=()=>{drawing.lines=lines.value.trim().split(/\n+/).map(s=>s.trim().split(/[ ,]+/).map(Number));changed()};
      add('p','Use the slot numbers above. For example, 0 1 2 0 makes a triangle. Start with small changes to avoid distorting the artwork.');
      break;
    }
    case 'illustrations':{
      const id=pick('Drawing',Object.keys(draft.illustrations).map(k=>[k,k.replaceAll('-',' ')]));
      scene.value=example[parentFigure[id]||id];
      const img=add('img');img.src='dome/plates/'+id+'.png';img.alt=id;
      add('p','The numbers mark the pixels in the original drawing that sit on the stars. Measure from the top left. For alternate figures, select Free folk in Sky.');
      draft.illustrations[id].forEach((pin,i)=>{
        const r=pair();field(i+' · x',pin,0,'number',r);field(i+' · y',pin,1,'number',r);
      });break;
    }
    case 'observations':{
      const i=pick('Passage',stockSky.observations.map((s,i)=>[String(i),s.id+' · '+s.book+' · '+s.viewpoint]));
      const o=draft.observations[i];
      add('p','Use these notes for your reading of the passage. They travel with the model. The printed study and its calculations stay unchanged.');
      field('Proposed date',o,'sheet_date');field('Phase code',o,'phase');field('Interpretation',o,'note','textarea');
      break;
    }
  }
}
function attempt(fn){try{fn()}catch(e){message(e.message,true)}}
function preview(original=false){
  attempt(()=>{
    const data=original?stockSky:validateSky(draft);
    const f=document.createElement('iframe');
    f.name='maester-v1:'+JSON.stringify(data);
    f.dataset.mode=original?'Original':'Preview';
    f.title='Preview of your sky';
    f.onload=()=>setTimeout(()=>{
      if(byId('frame').firstChild===f && byId('status').textContent==='Opening your sky…')
        message('The preview could not read the model. Open model.html directly in Chrome or Edge.',true);
    },1200);
    f.src=scene.value==='study'?'dome/index.html#queenmaker':scene.value==='lab'?'dome/index.html':'dome/visitor.html#'+scene.value;
    byId('frame').replaceChildren(f);
    message('Opening your sky…');
  });
}
window.addEventListener('message',e=>{
  if(e.source!==byId('frame').firstChild?.contentWindow||e.data?.type!=='sky-preview')return;
  message(e.data.error||byId('frame').firstChild.dataset.mode+' · '+e.data.time,!!e.data.error);
});
section.onchange=draw;
byId('apply').onclick=()=>preview();
byId('compare').onclick=()=>preview(true);
byId('full').onclick=async()=>{
  try{await byId('frame').requestFullscreen()}catch{message('Full screen is unavailable in this browser.',true)}
};
byId('save').onclick=()=>attempt(()=>{
  validateSky(draft);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,model:draft},null,2)+'\n'],{type:'application/json'}));
  a.download='my-sky.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  dirty=false;message('Model exported. Keep the downloaded JSON file.');
});
function replace(value){
  validateSky(value);
  if(dirty&&!confirm('Discard unsaved changes?'))return;
  draft=copy(value);dirty=false;draw();preview();
}
byId('reset').onclick=()=>replace(stockSky);
byId('open').onclick=()=>byId('file').click();
byId('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
    if(file.size>1000000)throw Error('Choose a model smaller than 1 MB.');
    const data=JSON.parse(await file.text());
    if(data.version!==1)throw Error('Choose a version 1 Observatory model.');
    replace(data.model);
  }catch(err){message(err.message,true)}
};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
draw();preview();
