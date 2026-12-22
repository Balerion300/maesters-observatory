// Sample the six overlapping views at each terrestrial bearing. Atlas
// scanlines run from zenith to nadir. North wraps at 0/360 degrees.
in vec2 uv;
out vec4 colour;
uniform vec2 size;
uniform sampler2DArray atlas;
const float PI=3.14159265359;
vec4 sampleFace(vec2 pixel) {
  vec2 a=(pixel/size-vec2(0.,.5))*vec2(2.,-1.)*PI;
  vec3 d=vec3(sin(a.x)*cos(a.y),cos(a.x)*cos(a.y),sin(a.y));
  vec3 m=abs(d);
  float tile;
  vec2 p;
  if(m.z>max(m.x,m.y)){
    tile=d.z>0.?5.:4.;
    p=vec2(d.x,d.z>0.?-d.y:d.y)/m.z;
  }else if(m.x>m.y){
    tile=d.x>0.?1.:3.;
    p=vec2(d.x>0.?-d.y:d.y,d.z)/m.x;
  }else{
    tile=d.y>0.?0.:2.;
    p=vec2(d.y>0.?d.x:-d.x,d.z)/m.y;
  }
  vec3 u=vec3(.5+.5*p/1.042,tile);
  float n=float(textureSize(atlas,0).x);
  float q=log2(n/size.x*PI/1.042);
  float level=max(0.,q-1.+.88*log2(1.+dot(p,p)));
  vec4 a0=textureLod(atlas,u,level);
  vec3 soft=.27*textureLod(atlas,u,q+1.6).rgb+.47*textureLod(atlas,u,q+3.4).rgb+.26*textureLod(atlas,u,q+4.9).rgb;
  vec3 linear=a0.rgb*1.41+.218*soft;
  vec3 c=sqrt(linear*(1.+linear*.05)/(1.+linear*.91));
  float alpha=max(a0.w,min(1.,.54*length(c)));
  return vec4(min(vec3(alpha),c*sqrt(alpha)+vec3(.003,.004,.008)*alpha),alpha);
}
void main() {
  vec4 c=vec4(0.);
  for(int j=0;j<3;j++)
    for(int k=0;k<3;k++) c+=sampleFace(gl_FragCoord.xy+(vec2(j,k)-1.)/3.);
  colour=vec4(c.rgb/max(.001,c.a),c.a/9.);
}
