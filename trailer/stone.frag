in vec3 p;
in vec3 flowNormal;
flat in vec3 base;
flat in int kind;
out vec4 colour;
uniform vec4 lamps[12];
uniform int lampCount;
uniform sampler2DShadow moonMap;
uniform sampler2DShadow flameMap;
uniform sampler2DShadow tipMap;

uniform sampler2DShadow skyMap;
// Filter a patch of partially occluded sky. A normal offset in world
// metres is scaled with the shadow texel at each distance.
float daylight(sampler2DShadow tex,int channel,vec3 pt,vec3 n,float radius,float spread){
   float texel=radius/2048.;
   float cosine=clamp01(dot(n,skyDirection(channel)));
   vec3 sampleAt=pt+siteOrigin+n*(.016+texel*(.47+1.32*(1.-cosine)));
   vec3 q=shadowProject(sampleAt,channel).xyz*.5+.5;
   vec3 edge=abs(q-.5);
   float limit=max(max(edge.x,edge.y),edge.z);
   if(limit>.5)return 1.;
   q.z-=texel*.36/max(640.,3.8*radius)+.000001;
   vec2 h=vec2(spread/4096.,0.);
   float lit=.32*texture(tex,q)+.17*(
     texture(tex,q+h.xyy)+texture(tex,q-h.xyy)+texture(tex,q+h.yxy)+texture(tex,q-h.yxy));
   return mix(lit,1.,smoothstep(.451,.491,limit));
}
vec2 skyLight(vec3 pt,vec3 n){
  float m=radiusNear(),f=radiusFar();
  float sun0=daylight(moonMap,0,pt,n,m,1.35);
  float sun1=daylight(flameMap,1,pt,n,f,.8);
  vec2 q=shadowProject(pt+siteOrigin,0).xy;
  float blend=smoothstep(.72,.897,max(abs(q.x),abs(q.y)));
  float key=mix(sun0,sun1,blend);
  float zen=daylight(tipMap,2,pt,n,m*1.14,2.);
  float back=daylight(skyMap,3,pt,n,m*2.7,1.3);
  return vec2(key,zen*.62+back*.38);
}
// Within the circular room a second, shorter shadow pass looks down from
// just beneath the vault. Its footprint includes the table, chair and sill.
float tableShadow(vec3 pt,vec3 n){
  vec3 q=.5+.5*shadowProject(pt+n*.008,3).xyz;
  q.z-=.00036;
  vec2 r=vec2(.0016,0.);
  return .28*texture(skyMap,q)+.18*(
      texture(skyMap,q+r.xyy)+texture(skyMap,q-r.xyy)+texture(skyMap,q+r.yxy)+texture(skyMap,q-r.yxy));
}
float occlusion(vec3 P, vec3 N,int i,sampler2DShadow tex){
  vec4 q=shadowProject(P+.063*N,i);
  if(q.w<.04||any(greaterThan(abs(q.xyz),vec3(q.w))))return i==0?1.:0.;
  vec3 b=.5+.5*q.xyz/q.w;
  float px=i==0?.93:1.55;
  b.z-=i==0?.000105:.000027+(.038/(q.w*q.w));
  vec2 u=vec2(px/4096.,0.);
  return (.26*texture(tex,b)
      +.185*(texture(tex,b+u.xyy)+texture(tex,b-u.xyy)+texture(tex,b+u.yxy)+texture(tex,b-u.yxy)));
}
// Compare distances in a cubemap centred on the fire. Use a short
// footprint to keep small rails and canvas ropes legible on the ground.
layout(binding=11) uniform sampler2DArray lampsDepth;
uniform int keyCount;
float inFirelight(int i,vec3 away,vec3 normal){
  vec3 r=away+normal*.013;
  vec3 a=abs(r);
  float tile;
  vec2 q;
  if(a.z>max(a.x,a.y)){
     tile=r.z>0.?4.:5.;q=vec2(r.x,r.z>0.?-r.y:r.y)/a.z;
  }else if(a.x>a.y){
     tile=r.x>0.?1.:3.;q=vec2(r.x>0.?-r.y:r.y,r.z)/a.x;
  }else{
     tile=r.y>0.?0.:2.;q=vec2(r.y>0.?r.x:-r.x,r.z)/max(.0001,a.y);
  }
  float d=length(r);
  vec2 centre=.5+.5*q/1.055;
  float threshold=d-.024-.0032*d;
  float visible=0.;
  for(int j=0;j<12;j++){
     float ang=float(j)*2.399963;
     vec2 offset=vec2(cos(ang),sin(ang))*sqrt(float(j)+.48)*.00096;
     vec3 tex=vec3(centre+offset,float(6*i)+tile);
     visible+=step(threshold,textureLod(lampsDepth,tex,0.).x);
  }
  return .088+.912*visible/12.;
}
// Dragonstone. Use a single world-space rock field through the wall, the
// roots of the buttresses and the dragons. The carving colours now describe
// recesses and worn arrises, without turning a raised moulding into pale rock.
vec3 fusedStone(vec3 P,vec3 d,vec3 n,vec3 dye,float dist){
  float honed=smoothstep(.376,.437,dye.g);
  float cut=clamp01((dye.g-.027)*4.3);
  float exposed=smoothstep(.04,.16,dye.g);
  float fine=1.-smoothstep(8.,71.,dist);
  vec3 q=P*vec3(1.,1.,.79);
  float curl=fb(q*.366);
  vec3 flow=twist*q*vec3(.91,.83,1.96)+curl*1.94;
  float flake=fb(flow*4.18);
  float shear=abs(noise(flow*.47+.23*flake)-.48);
  float fissure=(1.-smoothstep(.003,.025,shear))*smoothstep(.37,.69,curl);
  float grain=fb(q*21.31+1.62*flake);
  float pit=clamp01((.305-grain)*5.8);
  float tooth=noise(q*61.62);
  float chip=smoothstep(.57,.74,.5*grain+.21*curl+.29*flake);
  float split=1.-smoothstep(.004,.023,abs(noise(flow*1.6+grain*.42)-.516));
  float rough=clamp01(.57+.57*(grain-.5)+.61*(flake-.5)+.28*(curl-.5)+.36*fine*(tooth-.5));
  vec3 facets=twist*flow*5.73;
  vec3 ripple=vec3(noise(facets),noise(facets*.91+35.),noise(facets*1.03+16.))-.5;
  ripple+=(.48+.49*fine)*(vec3(noise(q*26.),noise(q*22.2+35.),noise(q*23.6+16.))-.5);
  float pavement=(1.-smoothstep(31.06,31.22,P.z))*smoothstep(.88,.996,n.z)*smoothstep(32.,44.,-P.y);
  vec3 N=normalize(n+ripple*(.128+.22*rough+.067*fine)*(1.-.84*honed-.43*pavement));
  vec3 R=reflect(d,N);
  float facing=clamp01(-dot(N,d));
  float fres=pow(1.-facing,3.3);
  float wear=(.23+.77*exposed)*(.59+.53*cut);
  float sheen=(.30+.78*rough+.28*chip-.24*pit-.32*fissure-.105*split)*wear;
  sheen*=1.-pavement*(.47-.43*curl);
  float body=(.013+.041*cut)*(.43+.95*rough+.24*chip-.25*pit-.23*fissure-.14*split);
  vec3 albedo=body*vec3(.89,.93,1.);
  vec3 moon=moonDir();
  float occ=occlusion(P,n,0,moonMap);
  float diffuse=clamp01(dot(N,moon));
  float lobe=clamp01(dot(R,moon));
  // Cool grazing sky along upward ridges, occasional hard flecks on the
  // polished parts. Keep the broad faces rough and almost lightless.
  vec3 skyBlue=vec3(.493,.733,1.);
  float horizon=smoothstep(-.17,.23,R.z);
  float top=pow(clamp01(.86*N.z+.14*N.y),4.);
  float lift=.31+.55*clamp01(N.z+.43)+.19*rough;
  float glint=.062*pow(lobe,12.)+.29*pow(lobe,68.);
  float rim=.047*top+fres*(.149+.341*horizon);
  // Grazing light rakes the projecting parts of the carving, even on the
  // side facing away from the moon. A narrow, softer strip of sky lies
  // just over the dark water. Break it on salt pits and chipped edges.
  float ridge=smoothstep(.06,.68,N.z)*(1.-smoothstep(.7,1.,N.z));
  float ocean=exp(-19.*sq(R.z-.38))*smoothstep(-.32,.22,N.z);
  float above=smoothstep(.35,.91,R.z);
  if(P.z<55.2&&P.y>4.&&P.y<46.)rim*=.43;
  vec3 lit=albedo*(vec3(.51,.68,.92)*lift+.80*occ*diffuse*skyBlue);
  lit+=skyBlue*sheen*((.41+.59*occ)*rim+occ*(glint+.041*diffuse)+.021*horizon);
  lit+=skyBlue*sheen*(.060*above+.052*ocean+.031*ridge)*(.79+.21*occ);
  lit+=skyBlue*wear*chip*(.017+.042*diffuse)*(.46+.54*occ);
  float west=clamp01(dot(N,normalize(vec3(-.78,-.56,.37))));
  lit+=skyBlue*sheen*(.026*west*west+.049*pow(west,15.));
  // The two depth maps straddle the nightfire. A small amber lobe catches
  // the ridges of the throats and the undersides of teeth as the fire moves.
  float wind=.5+.21*sin(2.33*time)+.18*cos(4.47*time+2.1)+.14*sin(time*6.3+1.97);
  float flicker=.86+.11*sin(time*3.1+1.6)+.06*cos(time*9.44)+.05*sin(time*15.46)+.2*wind;
  float shadow=mix(occlusion(P,n,1,flameMap),occlusion(P,n,2,tipMap),clamp01(wind));
  vec3 torch=mix(firePos(1),firePos(2),wind)-P;
  vec3 V=normalize(torch);
  float fire=clamp01(dot(N,V));
  float star=clamp01(dot(R,V));
  float power=min(1.48,2070./(880.+dot(torch,torch)));
  float sheenFire=.162*pow(star,12.)+.73*pow(star,48.)+.17*fres*fire;
  float heat=power*(body*(.086+1.54*fire*shadow)+sheen*shadow*(.097*fire+sheenFire));
  if(P.y<-24.) {
    vec3 J=vec3(-7.,-60.,34.)-P;
    float k=clamp01(dot(N,normalize(J)));
    float gleam=pow(clamp01(dot(R,normalize(J))),34.);
    heat+=wear*(.007+.069*k*k+.267*gleam)*680./(630.+dot(J,J));
  }
  float upglow=clamp01(dot(N,normalize(vec3(-.69,-.61,-.77))))*smoothstep(.2,19.,P.x);
  heat+=sheen*(.059*upglow*upglow+.076*pow(upglow,12.));
  // Light reflected from the yard and its two great fires.
  if(P.y< -26. && P.z<56.) {
    vec3 coal=vec3(sign(P.x)*5.91,-40.42,36.03)-P;
    float grazing=clamp01(dot(normalize(coal),R));
    float cone=clamp01(dot(normalize(coal),N));
    heat+=sheen*(.14*pow(grazing,16.)+.34*pow(grazing,44.)+.078*cone*cone)*88./(95.+dot(coal,coal));
  }
  if(P.y>61. && P.z<61. && abs(P.x+33.3)<9.) {
    // The pair of braziers on the balcony throw small, warm highlights
    // under the guardians' jaws and along their folded wings.
    vec3 coal=vec3(-33.3+sign(P.x+33.3)*4.47,67.85,55.12)-P;
    float gleam=clamp01(dot(normalize(coal),R));
    float cone=clamp01(dot(normalize(coal),N));
    float pool=1.-smoothstep(1.1,6.3,length(coal));
    heat+=sheen*(.16*pow(gleam,11.)+.35*pow(gleam,54.)+.048*cone*cone)*pool;
  }
  // Eyes were worked smooth. Their glints move with the viewer.
  if(honed>0.){
    vec3 gleam=normalize(vec3(.33,-.74,.61));
    lit+=honed*skyBlue*(.056*above+.72*pow(clamp01(dot(R,gleam)),49.));
    heat+=honed*(.062*pow(clamp01(-R.z),3.)+.33*pow(star,21.));
  }
  return lit+vec3(1.,.50,.19)*heat*flicker;
}
float course(vec2 st,vec2 mortar){
 vec2 w=max(fwidth(st),vec2(.0001));
 vec2 f=abs(fract(st)-.5);
 vec2 seam=smoothstep(.5-mortar-.44*w,.5-mortar+.4*w,f);
 return max(seam.x,seam.y)*(1.-smoothstep(.17,.61,max(w.x,w.y)));
}
void main() {
 vec3 ray=p-eye;
 vec3 n=normalize(cross(dFdx(ray),dFdy(ray))+vec3(1e-18));
 if(dot(n,ray)>0.)n=-n;
 if(kind==20&&dot(flowNormal,flowNormal)>.51) {
    vec3 smoothN=normalize(flowNormal);
    if(dot(smoothN,n)<0.)smoothN*=-1.;
    n=normalize(mix(n,smoothN,.83));
 }
 float dist=length(ray);
 if(p.z<-.018 && kind!=8)discard;
 vec3 d=ray/dist;
 float mist=1.-exp(-dist/fog);
 float creep=.45*noise(p*.008+vec3(time*.015,0.,0.))+.55*noise(p*.036);
 mist=clamp01(mist*(.49+.77*creep)+.11*creep*exp(-abs(p.z-13.)*.051));
 if(place==4&&p.z<26.)mist=clamp01(mist+.28*creep);
 vec3 fogC=mistCol()*mix(.74,.97,smoothstep(.21,1.,creep));
 vec3 radiance;
 float ndotl=clamp01(dot(n,sun));
 vec2 illumination=(place==1||kind==14)?vec2(1.):skyLight(p,n);
 float gain=(.26+.36*(.5+.5*n.z))*(.62+.38*illumination.y)+(.089+.581*illumination.x)*ndotl;
 float fret=.67+.41*noise(p*.37)+.19*noise(p*6.);
 float line=0.;
 if(kind==21){
   // Coloured, hand-blown glass. Cames and ribs are separate solids.
   vec3 w=p+siteOrigin;
   float sheet=fb(w*vec3(3.21,3.54,.72));
   vec3 wn=normalize(n+.17*vec3(noise(w*7.7)-.5,noise(w*4.4)-.5,sheet-.46));
   float glint=pow(clamp01(dot(reflect(d,wn),sun)),47.);
   float angle=pow(1.-clamp01(dot(wn,-d)),3.);
   float power=.83+.36*(sheet-.47)+.046*noise(w*16.);
   vec3 light=base*power+vec3(.31,.44,.53)*(.19*angle+.66*glint);
   colour=vec4(mix(square(light),square(fogC),mist*mist),1.);
   return;
 }
 if(kind==14&&base.r>.38){
   float glow=1.+.034*sin(p.x*2.+p.y*7.+time*7.7)+.053*sin(time*4.+p.x+p.y+p.z);
   float mesh=0.;
   if(dist<95.){
    vec2 uv=vec2(dot(p.xy,normalize(n.yx*vec2(-1.,1.)+.00001)),p.z);
    mesh=course(vec2(uv.x+.53*uv.y,uv.x-.53*uv.y)*4.33,vec2(.068));
   }
   vec3 tint=mix(vec3(1.,.303,.061),vec3(1.,.677,.34),smoothstep(.39,.89,base.g));
   radiance=pow(base.r,2.)*glow*tint*(1.09-.72*mesh)*mix(.50,1.66,clamp01(base.g*1.31));
   if(place==4)radiance*=.56;
   radiance=mix(radiance,square(fogC),1.-pow(1.-mist,1.36));
   colour=vec4(radiance,1.);return;
 }
 vec3 rgb=base;
 if(kind==5||kind==6)rgb*=.7;
 vec2 st=abs(n.z)>.78?p.xy:vec2(dot(p.xy,normalize(vec2(n.y,-n.x)+.0001)),p.z);
 float up=clamp01(n.z);
 if(kind==2||kind==13||kind==18){
  vec2 stones=st*vec2(1.63,3.04);
  stones.x+=.46*mod(floor(stones.y),2.);
  line=course(stones,vec2(.026,.043));
  fret*=.87+.28*hash(floor(stones));
  float patches=fb(p*.16+10.2);
  fret*=.58+.58*patches;
  rgb*=1.+.35*up;
  if(place==2)rgb*=vec3(.69,.67,.68);
 }else if(kind==3||kind==16||kind==17){
   vec2 tiles=st*vec2(4.5,6.1);
   tiles.x+=.5*mod(floor(tiles.y),2.);
   line=course(tiles,vec2(.045,.065));
   fret*=.73+.39*hash(floor(tiles));
 }else if(kind==7||kind==12){
   vec3 q=p+siteOrigin;
   float tufts=fb(q*.7);
   float erosion=fb(q*vec3(4.5,4.7,7.23)+tufts*3.1);
   float pebbles=fb(q*vec3(17.,19.84,16.)+2.7*erosion);
   float grit=noise(q*56.+vec3(tufts*.156));
   float near=1.-smoothstep(26.,103.,dist);
   float chips=smoothstep(.57,.743,pebbles);
   fret*=.53+.47*erosion+.35*tufts+.079*chips+near*(.223*(grit-.5)+.34*(pebbles-.51));
   if(place==8||place==7) {
      // A soft broken verge, wet cart ruts in the wood or late-summer
      // dust on the way to Standfast.
      float radius=length(p.xy);
      if(kind==7||base.r<.28) rgb*=vec3(.69,.77,.82);
      rgb*=.86+near*.033;
      if(place==7){
          rgb=mix(rgb,rgb*vec3(.54,.693,.956),smoothstep(.42,.69,tufts+erosion*.15));
          float crag=smoothstep(.54,.68,.71*erosion+.37*tufts);
          rgb+=vec3(.026,.034,.047)*crag*smoothstep(1.,5.,p.z);
          fret*=.82+.27*pebbles;
      }else{
          float silt=smoothstep(.31,.67,tufts*1.16-erosion*.36);
          rgb=mix(rgb,rgb*vec3(.54,.59,.63),silt);
          float spec=pow(clamp01(dot(reflect(d,n),sun)),24.);
          rgb+=vec3(.062,.091,.133)*silt*spec;
      }
   }
   if(place==3&&kind==7){
      vec2 uv=q.xy*vec2(.17,.067);
      float drift=fb(vec3(uv,2.1)+tufts*.43);
      rgb=mix(rgb,rgb*vec3(1.71,1.81,1.92),smoothstep(.31,.84,drift));
      fret*=.68+.56*drift+.176*pebbles;
   }
 }else if(kind==19){
   // Weathered fieldstone and individually modelled ashlar, with no
   // repeated brick courses. Crevices follow solid coordinates.
   vec3 q=p+siteOrigin;
   float fade=1.-smoothstep(22.,119.,dist);
   float mass=fb(q*vec3(1.54,1.87,2.77));
   float rift=abs(noise(q*4.82+mass*2.7)-.5);
   float grit=fb(q*vec3(11.62,14.05,20.)+mass*2.32);
   float scab=smoothstep(.57,.763,grit+.18*mass);
   float fissure=(1.-smoothstep(.0,.034,rift))*smoothstep(.327,.7,grit);
   float tooth=noise(q*62.)-.43;
   rgb=rgb*vec3(.785,.825,.883)+vec3(.023,.026,.034);
   fret*=.58+.74*mass+fade*(.41*(grit-.5)-.28*fissure+.23*tooth);
   rgb+=vec3(.036,.039,.037)*scab*fade;
   gain+=.037*fade;
 }else if(kind==9||kind==15){
   vec3 q=p+siteOrigin;
   float axis=abs(n.z);
   vec3 uvw=kind==9?mix(q*vec3(7.7,7.7,.74),q*vec3(1.03,7.7,7.7),axis):q*vec3(4.,4.,.51);
   float fiber=fb(uvw);
   float grain=noise(uvw*3.1+1.67*fiber);
   fret*=.591+.62*fiber+.174*grain;
   if(kind==9){
      float split=abs(noise(uvw*1.98+grain*.36)-.5);
      fret*=1.-.219*(1.-smoothstep(.0,.044,split))*(1.-smoothstep(5.,33.,dist));
      rgb+=vec3(.015,.011,.008)*smoothstep(.48,.72,grain);
   }
 }else if(kind==4){
   float edge=pow(1.-max(0.,dot(-d,n)),3.);
   float spec=pow(clamp01(dot(reflect(d,n),sun)),15.);
   rgb=mix(rgb,vec3(.511,.37,.234),smoothstep(.32,.65,base.r));
   rgb+=vec3(.3,.218,.14)*edge*.52+vec3(.9,.54,.2)*spec;
 }else if(kind==5||kind==6){
   float frost=fb(p*vec3(.34,.34,.047));
   float vein=noise(p*vec3(1.63,1.63,.081)+frost*1.62);
   rgb=mix(rgb,vec3(.174,.281,.369),.21+.53*up);
   fret=.63+.42*frost+.22*vein+.072*noise(p*13.);
   gain+=.12+.09*up;
   if(place==3&&kind==5&&up<.78){
     // The face is made of compressed bands of ice. Snow seams bend
     // around the cuts, with blue melt channels running across them.
     vec3 q=p+siteOrigin;
     float wave=fb(vec3(q.x*.026,q.y*.053,.013*q.z));
     float fold=fb(q*vec3(.132,.157,.081)+3.*wave);
     vec3 drift=q+7.*vec3(fold,.68*wave,fold+wave)+vec3(6.*wave,1.,2.*frost);
     float pack=fb(twist*(drift*vec3(.065,.067,.117)));
     float silt=fb(twist*(drift*vec3(.16,.29,.44))+.6*pack);
     float band=(1.-smoothstep(.007,.047,abs(silt-.56)))*smoothstep(.38,.74,fold);
     float streak=fb(twist*(drift*vec3(.31,.28,.036))+.91*fold);
     float running=fb(twist*(drift*vec3(1.37,.64,.084))+.8*fold+1.1*streak);
     float cut=smoothstep(.51,.81,.62*running+.38*streak);
     float ledge=smoothstep(208.,214.,q.z+fold*3.)+.39*(1.-smoothstep(6.,35.,q.z));
     float opaque=clamp01(.13+.27*pack+.13*silt+.14*band*fold+.21*streak+.26*wave-.42*cut+.31*ledge);
     float vertical=1.-smoothstep(.37,.78,up);
     vec3 glacier=mix(vec3(.054,.166,.256),vec3(.446,.552,.651),opaque);
     rgb=mix(rgb,glacier,.65*vertical);
     fret=mix(fret,.95+.36*(running-.5)+.43*(fold-.5)+.092*band-.18*cut+.08*noise(drift*2.),vertical);
     float rim=pow(clamp01(1.+dot(n,d)),2.)*illumination.y;
     rgb+=vec3(.054,.107,.166)*vertical*(.78*rim+.31*cut+band*.12+ledge*.23);
   }
   if(place==3&&up>.6){
     float frostline=fb(p*vec3(3.2,1.14,1.86)+vec3(4.,2.,.4));
     float drift=fb(p*vec3(2.9,.26,1.5)+vec3(51.,56.,21.)+vec3(frostline*.51));
     float ripple=fb(vec3(1.56*p.x,.42*p.y,2.)+frostline*.8);
     float detail=noise(p*49.2);
     float broken=abs(drift-.48);
     float seam=(1.-smoothstep(.0,.027,broken))*.37*smoothstep(.45,.7,ripple);
     float hard=smoothstep(.39,.73,frostline*.44+ripple*.56);
     vec3 cold=mix(vec3(.123,.207,.308),vec3(.415,.553,.665),.82*hard+.18*frostline);
     rgb=mix(rgb,cold,.48*(1.-smoothstep(24.,132.,dist)));
     gain*=.96+.11*drift+.098*(detail-.5)-.38*seam;
     float streak=fb(vec3(p.xy*vec2(2.5,.4)+time*vec2(-1.19,1.86),.32*time));
     rgb+=vec3(.026,.034,.057)*smoothstep(.47,.69,streak)*(.55+.34*detail);
   }
 }else if(kind==22){
   vec3 P=p+siteOrigin;
   vec2 slabs=P.xy*vec2(1.43,1.66);
   line=place==1?0.:course(slabs,vec2(.012));
   float gloss=fb(P*vec3(6.,1.4,1.));
   fret=.63+.42*gloss+(place==1?.075:.16*hash(floor(slabs)));
   if(place==1){
     rgb*=.52;
     // Both sconces at the far window sit outside the nearest lamp set.
     vec3 toTorch=vec3(sign(P.x)*2.18,-26.57,65.59)-P;
     vec3 r=reflect(d,normalize(n+.027*vec3(gloss-.5,noise(P*4.)-.5,0.)));
     float flare=clamp01(dot(r,normalize(toTorch)));
     rgb+=vec3(.39,.17,.052)*gloss*(.31*pow(flare,21.)+pow(flare,155.));
   }
   vec3 ray=reflect(d,n);
   for(int i=0;i<lampCount;i++){
      vec3 v=lamps[i].xyz-p;
      float lk=clamp01(dot(normalize(v),ray));
      float sheen=pow(lk,146.)*.25+pow(lk,24.)*.086;
      rgb+=vec3(.82,.322,.09)*sheen*gloss;
   }
 }else if(kind==23){
   vec3 q=p+siteOrigin;
   float foothills=fb(vec3(q.xy*.79,1.4))+.16*fb(q*4.1);
   float crag=abs(noise(q*3.1+foothills*1.35)-.5);
   float forest=smoothstep(.43,.64,foothills);
   vec3 relief=mix(vec3(.44,.268,.147),vec3(.192,.201,.102),forest);
   relief=mix(relief,vec3(.658,.552,.381),smoothstep(.59,.82,foothills-crag*.27));
   rgb=mix(relief,vec3(.458,.414,.352),.73*smoothstep(-12.2,-9.6,q.y));
   fret=.84+.26*noise(q*22.);
   gain=.85;
 }else if(kind==24){
   float knots=fb(p*3.21+6.6);
   float tips=noise(p*19.72);
   if(knots*.63+tips*.37<.444)discard;
   gain=.33+.44*knots+.27*tips;
   fret=.63+.43*knots;
   rgb=rgb*vec3(.632,.831,.79);
 }else if(kind==10){
   fret=1.04+noise(p*2.)*.26;
 }else if(kind==11){
   fret=.76+fb(p*.42)*.29+.065*cos(7.*p.x+fb(p*.27)*6.);
 }else if(kind==8){
   rgb=groundColor(d);gain=1.;
 }
 if(place==0||place==3){
  float frost=smoothstep(.52,.9,n.z)*smoothstep(.41,.78,fb(p*.32)+.054);
  if(kind==2||kind==3||kind==16)rgb=mix(rgb,vec3(.28,.37,.48),frost*.69);
 }
 if(kind==10)rgb*=.51;
 if((place==7||place==8)&&kind==10){
     rgb*=.86+noise(p*11.)*.67;
     rgb+=vec3(.018,.021,.015)*smoothstep(.41,.84,fb(2.31*p));
 }
 if(place==2){
    rgb*=.71+.21*noise(p*10.);
    fret*=.76+.39*fb(p*2.);
    if(kind==9||kind==11||kind==19)rgb*=.61;
 }
 if(place==4&&kind==7)rgb*=.34;
 vec3 cold=rgb*gain*fret*(1.-.52*line);
 cold+=vec3(.017,.041,.067)*ndotl*ndotl*illumination.x;
 if(place!=1 && kind!=14){
   float wet=(place==0||place==4||place==6)?.61:place==2?.115:.34;
   float facing=clamp01(1.+dot(n,d));
   float edge=pow(facing,4.)*clamp01(n.z*.7+.52);
   float polish=pow(clamp01(dot(reflect(d,n),sun)),15.)*illumination.x;
   float rough=fb(p*3.+vec3(.6,-.72,.1));
   cold+=vec3(.146,.201,.276)*(edge*.42*illumination.y+polish*.64)*rough*wet;
 }
 bool fused=place==1&&(kind==20||kind==2);
 if(fused){
   cold=fusedStone(p+siteOrigin,d,n,base,dist);
   line=0.;
 }
 vec3 warm=vec3(0.);
 for(int i=0;i<lampCount;i++){
   vec3 v=lamps[i].xyz-p;
   float x=length(v);
   float a=clamp01(1.-x/lamps[i].w);
   float fl=.94+.059*sin(time*4.65+i*12.)+.026*sin(time*15.+p.x*.05);
   float bounce=a*a*clamp01(.31+.82*dot(n,v/max(.001,x)))*fl;
   if(i<keyCount&&a>0.){
      float held=inFirelight(i,-v,n);
      float luminous=place==8?.71:place==1?1.32:.84;
      bounce*=held*luminous;
      float spec=clamp01(dot(reflect(d,n),normalize(v)));
      if(fused){
        float cut=clamp01(base.g*6.);
        warm+=vec3(1.,.51,.19)*cut*held*a*a*(.19*pow(spec,12.)+.68*pow(spec,59.));
      }else warm+=vec3(.201,.095,.044)*held*a*a*pow(spec,21.);
   }
   if((kind==12||kind==7||kind==10)&&place>=7)bounce*=.72+.41*noise(p*15.);
   if(fused)bounce*=.29+.22*clamp01(base.g*4.);
   warm+=vec3(.75,.335,.12)*bounce*max(.19,base.r*4.1);
 }
 if(place==1){
   float glow=exp(-length((p+siteOrigin-vec3(.4,21.1,38.2))*vec3(.89,1.,1.76))*.092);
   float f=.97+.18*sin(time*3.4)+.08*sin(time*6.5+.79);
   vec3 Q=p+siteOrigin;
   float chamber=(1.-smoothstep(4.,15.,Q.y))*smoothstep(55.,64.,Q.z)*(1.-smoothstep(8.,26.,abs(Q.x)));
   if(chamber>.001) {
      warm+=(fused?.32:1.)*vec3(.154,.063,.021)*chamber*f*clamp01(dot(n,normalize(vec3(-6.,-7.,63.)-Q)))*(.4+.9*noise(p*6.));
   }
   if(kind==19 && Q.x>120.){
       // Clinker plates, bedding and weathering instead of flat triangles.
       vec3 coal=Q*vec3(.049,.043,.104);
       float chunk=fb(coal);
       float seams=abs(noise(coal*3.1+chunk*1.72)-.5);
       float ashen=.29+.5*chunk+.31*fb(coal*5.);
       float bed=smoothstep(.04,.31,seams)*.33+.67;
       float cool=clamp01(.12+dot(n,normalize(vec3(-.69,.75,.55))));
       float film=.42+.52*cool+.26*up;
       vec3 face=mix(vec3(.022,.038,.061),vec3(.213,.231,.273),ashen*film*bed);
       float rim=smoothstep(341.,446.,Q.z);
       face+=vec3(.168,.041,.013)*rim*pow(clamp01(1.-seams*2.),4.)*.52;
       cold=face;
       warm=vec3(0.);
       mist*=.58;
   }
   warm+=(fused?.39:1.)*vec3(.23,.067,.017)*(.4+glow*1.66)*glow*f;
 }
 if(place==1 && p.z>62.784 && p.z<70.27 && p.y< -4.4 && length(p.xy+vec2(0.,16.6))<11.36) {
    // Reflected torch light stays low against the bare stone. Varnish
    // picks up a narrower highlight than the dark firelit wood below it.
    float lit=tableShadow(p,n);
    float h=length(p.xy+vec2(0.,16.6));
    if(kind==23){
       cold=rgb*fret*vec3(1.09,1.05,.884);
       warm=min(warm,vec3(.73,.38,.16))*.23;
    }else if(kind==22){
       cold*=vec3(.77,.74,.72);
       warm*=.34;
    }else if(kind==20){
       cold*=vec3(.74,.78,.85);
       warm*=.54;
    }else warm*=.59;
    cold*=.53+.47*lit;
    warm*=.28+.72*lit;
    if(h>9.9){
       float vertical=exp(-abs(p.z-65.4)*.79);
       float arc=atan(abs(p.x),-p.y-16.6);
       float edge=exp(-abs(arc-.215)*12.)+exp(-abs(arc-.925)*8.);
       warm+=(fused?.86:1.)*vec3(.174,.071,.016)*vertical*edge;
       if(fused){
          vec3 toTorch=vec3(sign(p.x)*2.18,-26.57,65.59)-p;
          float beam=clamp01(dot(n,normalize(toTorch)));
          warm+=vec3(.19,.084,.024)*beam*exp(-.57*length(toTorch))*(.52+.87*noise(p*5.36));
       }
    }
 }
 radiance=square((cold+warm)*(.93-.1*line));
 if(place==4)fogC*=mix(.45,.83,smoothstep(1e3,4700.,dist));
 if(place==3){
    float aloft=exp(-abs(p.z-13.)*.02);
    float vapour=fb(vec3(p.xy*.0024,p.z*.0008));
    fogC=mix(fogC,vec3(.232,.28,.383),.69*aloft);
    mist=clamp01(mist+aloft*(.09+.39*vapour));
    float mistVeil=smoothstep(102.,222.,p.z+47.*(creep-.5)+26.*(vapour-.5));
    float highMist=(1.-exp(-dist/540.))*(.67+.26*creep);
    mist=mix(mist,max(mist,highMist),mistVeil);
 }
 if(place==2&&p.z<4.){
    float height=exp(-.92*max(.0,p.z));
    float sands=fb(p*vec3(.12,.22,.33)+vec3(.64*time,.033*time,4.32));
    float vapor=height*min(1.,dist/12.)*(.06+.24*smoothstep(.41,.72,sands));
    radiance=mix(radiance,square(vec3(.328,.221,.162)),vapor);
 }
 if(place==1&&kind==20&&p.z<62.){
   vec3 Q=p+siteOrigin;
   float breath=fb(Q*.062+vec3(time*.057,.01,-time*.074));
   float shimmer=.66+.25*sin(time*2.39+breath*1.5)+.12*sin(time*4.74);
   float mass=clamp01((62.-Q.z)*.067)*smoothstep(8.,40.,dist);
   float wash=.047*shimmer*mass*breath*smoothstep(-5.,33.,Q.y);
   radiance=mix(radiance,vec3(.225,.053,.011),wash);
 }
 radiance=mix(radiance,square(fogC),mist*mist);
 colour=vec4(radiance,1.);
}
