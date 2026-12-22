// The SVG remains useful when opened offline with scripts disabled.
(() => {
  'use strict';
  const by = id => document.getElementById('sf-'+id);
  const scene = document.getElementById('mars-in-1999');
  const nights = JSON.parse(by('positions').textContent);
  const slider = by('range'), play = by('play'), reset = by('back');
  const angle = n => n.toFixed(1).replace('-', '−') + '°';
  const reference = nights.findIndex(row => row[0] === '1999-06-12');
  const speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 470 : 190;
  let timer = null;
  let selection = reference;
  let rewind = true;
  function paint(i, speak = false) {
    const [iso, x, y, gap, az, alt, lowest, sun, moon, lit, midnight, inside] = nights[i];
    const label = Number(iso.slice(8)) + (iso.slice(5,7)==='05' ? ' May ' : ' June ') + '1999';
    selection = i;
    slider.value = String(i);
    slider.setAttribute('aria-valuetext', label);
    by('day').textContent = label;
    by('small').setAttribute('cx',x);
    by('small').setAttribute('cy',y);
    by('red').setAttribute('transform', 'translate('+x+' '+y+')');
    by('gap').textContent = gap.toFixed(2)+'°';
    by('az').textContent = angle(az);
    by('alt').textContent = angle(alt);
    by('sun').textContent = angle(sun);
    const boundary = inside ? 'inside' : 'outside';
    const stars = lowest>0 ? 'All seven stars are up.' : 'Some stars have set.';
    const luna = moon>0 ? 'The Moon is '+lit.toFixed(1)+'% lit and '+angle(moon)+' up. At midnight its altitude is '+angle(midnight)+'.' : 'The Moon is below the horizon.';
    by('description').textContent = 'Mars is '+boundary+' the seven-star boundary. '+stars+' '+luna;
    if(speak) by('status').textContent = label+'. Mars is '+boundary+', '+gap.toFixed(2)+'° from Spica.';
  }
  function stop(speak=false) {
    if(timer!==null) clearInterval(timer);
    timer=null;
    play.textContent='Play';
    play.setAttribute('aria-label','Play the passage of Mars');
    if(speak) paint(selection,true);
  }
  function start() {
    if(rewind || selection===nights.length-1) paint(0);
    rewind=false;
    play.textContent='Pause';
    play.setAttribute('aria-label','Pause the passage of Mars');
    timer=setInterval(()=>{
      paint(selection+1);
      if(selection===nights.length-1) stop(true);
    }, speed);
  }
  play.addEventListener('click',()=>timer===null ? start() : stop(true));
  slider.addEventListener('input',()=>{stop();rewind=false;paint(Number(slider.value));});
  slider.addEventListener('change',()=>paint(Number(slider.value),true));
  by('may').addEventListener('click',()=>{stop();rewind=false;paint(30,true);});
  reset.addEventListener('click',()=>{stop();rewind=true;paint(reference,true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  window.addEventListener('pagehide',()=>stop());
  scene.querySelectorAll('[hidden]').forEach(element=>element.hidden=false);
  paint(reference);
})();
