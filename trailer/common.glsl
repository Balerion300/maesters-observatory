// Directions are ENU. The lens ranges from rectilinear to stereographic.
uniform mat3 camera;
uniform mat3 sky;
uniform vec3 eye;
uniform vec2 lens;
uniform vec2 size;
uniform vec2 offset;
uniform float time;
uniform int place;
uniform vec3 moon;
uniform float fog;
uniform vec3 sun;
uniform sampler3D field;
const float PI=3.14159265359;
const float A=16./9.;
float clamp01(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 square(vec3 x){return x*x;}
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec3 p){
 vec3 q=floor(p),f=fract(p);
 return textureLod(field,(q+.5+f*f*(3.-2.*f))/128.,0).r;
}
const mat3 twist=mat3(.00,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fb(vec3 p){
 float r=.52*noise(p);
 p=twist*p*2.013+56.73;r+=.264*noise(p);
 p=twist*p*2.013+7.13;r+=.131*noise(p);
 p=twist*p*2.013+4.81;r+=.068*noise(p);
 p=twist*p*2.013+1.77;r+=.035*noise(p);
 return r;
}
vec4 project(vec3 p){
 vec3 q=camera*p;
 float z=q.z+lens.y*length(q);
 return vec4(q.xy/(lens.x*vec2(A,1.))+(offset*2./size)*z,z-.077,z);
}
vec3 world(vec2 uv) {
 vec2 v=(uv*2.-1.-offset*2./size)*vec2(A,1.)*lens.x;
 float u=dot(v,v),c=lens.y;
 float z=(sqrt(max(0.,1.+u*(1.-c*c)))-u*c)/(1.+u);
 return transpose(camera)*vec3(v*(z+c),z);
}
vec3 mistCol(){
 if(place==0)return vec3(.205,.31,.397);
 if(place==1)return vec3(.178,.32,.377);
 if(place==2)return vec3(.43,.285,.23);
 if(place==3)return vec3(.353,.382,.546);
 if(place==5)return vec3(.331,.281,.335);
 if(place==7)return vec3(.319,.278,.289);
 return vec3(.238,.324,.423);
}
vec3 dusk(){
 if(place==0)return vec3(.07,.131,.205);
 if(place==1)return vec3(.062,.127,.17);
 if(place==2)return vec3(.125,.105,.177);
 if(place==3)return vec3(.085,.126,.239);
 return vec3(.063,.124,.208);
}
float mountain(vec3 d){
 vec3 base=vec3(normalize(d.xy+1e-6)*4.,float(place)*12.);
 float m=.65*fb(base+28.)+.35*fb(base*8.);
 float a=place==1?max(0.,-d.x-.18)*.063:place==3?.155:place==2?.115:place==0?.096:.062;
 return a*(.82*m+.17*fb(base*32.)-.03)+.0023*noise(base*750.);
}
float hillFog(vec3 d) {
 float n=fb(vec3(d.xy*6.2,d.z*76.+12.9));
 n+=.43*fb(vec3(d.xy*20.,d.z*312.3)+n*2.);
 return smoothstep(.16,1.05,n);
}
float visible(vec3 d){return smoothstep(.01,.12,d.z);}
vec3 groundColor(vec3 d) {
 float z=max(.0004,-d.z),dist=eye.z/z;
 vec3 p=eye+d*dist;
 float h=exp(-z*16.);
 float n=noise(p*.14)*.45+.55*noise(p*.74);
 vec3 c=vec3(.047,.063,.085)*(.77+n*.46);
 if(place==1||place==4||place==5||place==6){
   vec3 surf=vec3(p.x*.035,p.y*.134,time*.29);
   float swell=fb(surf*.3+vec3(3.,time*.054,2.));
   float r=fb(surf+3.48*swell);
   float s=pow(max(.00001,.5+.5*dot(normalize(d.xy+1e-8),normalize(vec2(.54,.91)))),67.);
   c=mix(vec3(.016,.054,.083),vec3(.066,.145,.213),swell);
   c+=vec3(.042,.091,.173)*smoothstep(.24,.91,r)*mix(.33,1.,h);
   c+=vec3(.55,.78,.85)*smoothstep(.68,.92,r)*s*.63;
   c=mix(c,mistCol()*.57,h*.65);
 }else if(place==7||place==8||place==0){
   c=(place==7?vec3(.139,.111,.114):vec3(.075,.111,.15))*(.53+n*.71+.31*fb(p*2.));
 }else if(place==2){
   c=vec3(.145,.115,.138)*(.69+.26*n+.075*sin(p.x*3.+fb(p*.47)*6.));
 }else if(place==3){
    float path=fb(vec3(p.xy*.0024,4.27));
    float clump=fb(vec3(p.xy*.014,61.73));
    float needles=noise(p*.171);
    float fir=smoothstep(.43,.64,.65*path+.29*clump+needles*.06);
    c=mix(vec3(.149,.195,.267),vec3(.05,.087,.15),fir)*(.65+.45*clump+.29*needles);
    float wash=(.41+.36*hillFog(d))*exp(-z*3.);
    c=mix(c,mistCol(),wash*.79);
 }
 return c;
}
