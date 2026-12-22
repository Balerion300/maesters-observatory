// The opposite bank is rendered once from an eye the same distance
// below z=0. This unfolded path keeps each light aligned with its tower
// for both observer heights. Ripple slopes change the sampled direction.
layout(binding=6) uniform sampler2DArray oppositeBank;
uniform int waterEnabled;
vec3 mirrorSample(vec3 r,float level){
  vec3 m=abs(r);
  vec2 q;
  float tile;
  if(r.z>max(m.x,m.y)){
    tile=4.;
    q=vec2(r.x,-r.y)/m.z;
  }else if(m.x>m.y){
    tile=r.x>0.?1.:3.;
    q=vec2(r.x>0.?-r.y:r.y,r.z)/m.x;
  }else{
    tile=r.y>0.?0.:2.;
    q=vec2(r.y>0.?r.x:-r.x,r.z)/max(.0001,m.y);
  }
  return textureLod(oppositeBank,vec3(.5+.5*q/1.056,tile),level).rgb;
}
vec3 waterSurface(vec3 d,vec3 water){
  if(waterEnabled==0)return water;
  float mu=max(.00001,-d.z);
  float near=1.-exp(-mu*31.);
  float dist=eye.z/mu;
  vec2 p=eye.xy+d.xy*min(dist,3500.);
  vec2 wave=vec2(dot(p,vec2(.81,-.32)),dot(p,vec2(.31,1.)));
  float band=1./(1.+.00185*dist);
  vec3 q=vec3(wave*(.19*band+.021),time*.153);
  float wind=noise(q*vec3(.76,2.52,1.3));
  float tick=noise(q*vec3(3.41,12.58,2.)+wind*1.41);
  float longWave=fb(q*vec3(.16,.65,.87));
  float swell=wind*.51+tick*.24+longWave*.25;
  float glimmer=noise(vec3(d.xy*78.,d.z*542.)+tick);
  float flecks=(tick-.48)*.53+(glimmer-.48)*.47;
  float dy=((swell-.5)*.8+flecks*.67)*(.034+.113*sqrt(mu));
  float dx=(noise(q*vec3(1.54,2.73,2.)+39.)-.48)*(.003+.017*mu)+flecks*.006;
  vec3 r=vec3(d.xy+dx*vec2(-d.y,d.x),mu+dy);
  float lod=.59+.84*mu+1.31*(1.-band);
  vec3 hard=mirrorSample(r,lod);
  vec3 bleed=mirrorSample(r,lod+3.46);
  vec3 reflected=sqrt(max(hard*.65+bleed*.35,vec3(0)));
  float fresnel=.104+.426*pow(1.-mu,3.8);
  vec3 cool=vec3(.042,.098,.147)*(.7+.43*longWave+.29*wind);
  cool+=vec3(.024,.037,.046)*smoothstep(.41,.78,tick*.58+glimmer*.42);
  vec3 base=mix(water,cool,.74*near);
  if(place==6) {
    // At the eastern point of Riverrun the two currents initially keep
    // their colours. Turbulence carries the boundary downstream.
    float travelled=max(0.,p.x-63.);
    float reach=smoothstep(0.,232.,travelled);
    float seam=-.36*min(107.,travelled);
    float mixWidth=2.4+14.6*reach;
    vec2 eddy=vec2(p.x*.081,p.y*.19);
    float variation=fb(vec3(eddy+vec2(time*.03,1.),2.7))-.5;
    float gap=p.y-seam+variation*mixWidth*2.35+(swell-.49)*mixWidth*.74;
    float blue=smoothstep(-mixWidth,mixWidth,gap);
    float current=clamp01(blue*.72+.28*swell);
    vec3 tumblestone=vec3(.063,.154,.211)*(.43+.61*swell+.56*tick);
    vec3 fork=vec3(.156,.094,.084)*(.87+.25*longWave+.064*wind);
    vec3 combined=mix(fork,tumblestone,mix(blue,.46,reach));
    float foam=exp(-abs(gap)*2.1/mixWidth)*smoothstep(.41,.708,glimmer*.34+tick*.66)*(1.-reach);
    float white=foam*(.46+.76*glimmer)+current*.28*smoothstep(.63,.91,swell*.36+tick*.64);
    base=mix(base,combined+vec3(.27,.317,.386)*white,near*.89);
  }
  float lit=smoothstep(.103,.531,reflected.r);
  vec3 shine=reflected*vec3(1.02,.941,.893)*(fresnel+lit*(.64+.57*tick));
  return mix(base,base*(1.-.24*fresnel-.23*lit)+shine,near);
}
