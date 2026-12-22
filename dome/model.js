// Shared by the editor, both viewers and the offline builder. Only data crosses the frame boundary.
function validateSky(m) {
  function check(ok, where) { if (!ok) throw Error('Check '+where); }
  const keys = (value,ref,where)=>check(value && typeof value==='object' &&
    JSON.stringify(Object.keys(value).sort())===JSON.stringify(Object.keys(ref).sort()),where);
  const number = (v,lo,hi,label)=>check(Number.isFinite(v)&&v>=lo&&v<=hi,label+' ('+lo+' to '+hi+')');
  const label = (v,k)=>check(typeof v==='string' && v.trim() && v.length<=80,k);
  keys(m,stockSky,'the five model sections');
  for(const k of Object.keys(stockSky)) keys(m[k],stockSky[k],k);
  for(const [k,v] of Object.entries(m.locations)){
    keys(v,stockSky.locations[k],k);
    label(v.name,k); number(v.lat,-66,66,v.name+' latitude'); number(v.lon,-180,180,v.name+' longitude');
  }
  const c=m.chronology;
  check(/^\d{4}-\d\d-\d\d$/.test(c.reference) && +c.reference.slice(0,4)>=1900 && +c.reference.slice(0,4)<=2100 &&
    !isNaN(Date.parse(c.reference)) && new Date(c.reference).toISOString().startsWith(c.reference),'Earth date (1900–2100)');
  number(c.rotation,-360,360,'rotation');
  for(const k of ['offsets','hours']) keys(c[k],stockSky.chronology[k],k);
  for(const [k,x] of Object.entries(c.offsets)){
    number(x,-3652,3652,k+' night'); check(Number.isInteger(x),k+' whole nights');
  }
  for(const [k,x] of Object.entries(c.hours)) check(typeof x==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x),k+' time');
  for(const [k,g] of Object.entries(m.constellations)){
    const orig=stockSky.constellations[k];
    keys(g,orig,k); label(g.southron,k); label(g.freeFolk,k);
    check(Array.isArray(g.stars)&&g.stars.length===orig.stars.length,k+' star count');
    const seen=new Set();
    for(const s of g.stars){
      keys(s,orig.stars[0],k+' star');
      label(s.label,k+' star name'); number(s.index,0,8794,k+' catalogue index');
      check(Number.isInteger(s.index)&&!seen.has(s.index)&&!(k==='crown'&&s.index===1913), k+' requires distinct stars');
      check(s.hip===null || (Number.isInteger(s.hip)&&s.hip>0),k+' HIP');
      seen.add(s.index);
    }
    check(Array.isArray(g.lines)&&g.lines.length>0&&g.lines.length<=40,k+' lines');
    for(const line of g.lines) check(Array.isArray(line)&&line.length>=2&&line.length<=100&&
      line.every(i=>Number.isInteger(i)&&i>=0&&i<g.stars.length), k+' lines (use star slots starting at 0)');
  }
  for(const [k,pins] of Object.entries(m.illustrations)){
    check(Array.isArray(pins)&&pins.length===stockSky.illustrations[k].length,k+' landmarks');
    for(const pair of pins)check(Array.isArray(pair)&&pair.length===2&&pair.every(n=>Number.isFinite(n)&&n>=0&&n<=4096),k+' pixels');
    check(new Set(pins.map(p=>p.join(','))).size===pins.length,k+' duplicate pins');
    const [[a,b],[x,y]]=pins;
    check(pins.some(([u,v])=>Math.abs((u-a)*(y-b)-(v-b)*(x-a))>0.001),k+' pins lie on one line');
  }
  check(Array.isArray(m.observations), 'observations');
  m.observations.forEach((v,i)=>{
    keys(v,stockSky.observations[i],'observation '+i);
    check(Object.values(v).every(s=>typeof s==='string'&&s.length<4000),'observation text');
  });
  return m;
}
const inEditor=window.parent!==window && window.name.startsWith('maester-v1:');
if(inEditor){
  window.addEventListener('error',e=>parent.postMessage({type:'sky-preview',error:e.message},'*'));
}
const skyModel = inEditor ?
  validateSky(JSON.parse(window.name.slice('maester-v1:'.length))) : stockSky;
if(inEditor)window.name='';
const modelClock=skyModel.chronology;
function modelHour(key) {
  const [h,m]=modelClock.hours[key].split(':').map(Number);
  return h+m/60;
}
