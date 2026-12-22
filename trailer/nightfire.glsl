// The shadow passes use the same solids as the camera. Dragonstone has
// two light positions across the fire and a short projection confined to
// the chamber. Other sites use two scales of moonlight and two sky keys.
uniform vec3 siteOrigin;
vec3 moonDir(){return normalize(vec3(.794,.476,.743));}
vec3 firePos(int i){
 return i==1?vec3(-1.3,17.,35.6):vec3(3.6,20.2,38.85);
}
float radiusNear(){
 if(place==3)return 59.;
 if(place==4)return abs(eye.z)>100.?360.:88.;
 if(place==0||place==5||place==6)return 73.;
 return 44.;
}
float radiusFar(){
 if(place==4)return 1770.;
 if(place==3)return 1010.;
 if(place==5||place==6)return 410.;
 if(place==2)return 136.;
 return 313.;
}
vec3 skyDirection(int key){
 if(key<=1)return normalize(sun);
 if(key==2)return normalize(vec3(.132,-.203,.95));
 return normalize(vec3(-.84*sun.xy+vec2(.073,.064),.672));
}
vec4 shadowProject(vec3 p,int i) {
 if(place!=1){
   float m=radiusNear();
   float reach=i==0?m:i==1?radiusFar():i==2?m*1.14:m*2.7;
   vec3 z=skyDirection(i), x=normalize(cross(z,vec3(0.,0.,1.))),y=cross(x,z);
   vec3 v=p-siteOrigin-vec3(0.,0.,abs(eye.z)*.75);
   return vec4(dot(x,v)/reach,dot(y,v)/reach,-dot(z,v)/max(640.,3.8*reach),1.);
 }
 if(i==3){
    vec3 v=p-vec3(0.,-16.6,65.);
    return vec4((v.x-.48*v.z)/13.,(v.y+.34*v.z)/13.,-v.z/4.44,1.);
 }
 if(i==0){
   vec3 z=moonDir(), x=normalize(cross(z,vec3(0.,0.,1.))),y=cross(x,z);
   vec3 v=p-vec3(0.,0.,41.);
   return vec4(dot(x,v)/124.,dot(y,v)/124.,-dot(z,v)/258.,1.);
 }
 vec3 v=p-firePos(i);
 vec3 target=vec3(0.,i==1?.838:.892,i==1?.546:.452);
 float z=dot(v,target);
 return vec4(v.x*.453,(v.z*target.y-v.y*target.z)*.606,z*1.0134228-2.0134228,z);
}
