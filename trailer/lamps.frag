in vec4 signal;
in float flutter;
out vec4 colour;
void main(){
 vec2 u=(gl_PointCoord-.5)*2.;
 float r=length(u);
 float w=exp(-19.*r)*.56+exp(-6.*r)*.28+.079*exp(-4.2*r*r);
 colour=vec4(signal.rgb*w*signal.a*flutter*(1.-smoothstep(.7,1.,r)),0.);
}
