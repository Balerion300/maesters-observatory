in vec3 ink;
in vec2 st;
in vec3 wind;
in float salt;
out vec4 colour;
void main(){
 if(st.x>1.||st.y>1.) discard;
 float t=time*wind.z;
 vec3 p=vec3(st*vec2(4.,4.)-vec2(wind.x,.14)*t,151.*salt+.042*t);
 float a=fb(p);
 float g=fb(p*2.7+a*2.2);
 float u=st.x-.5+(a-.51)*.31;
 float w=.039+st.y*.26;
 float f=exp(-sq(u/w))*smoothstep(0.,.21,st.y)*(1.-smoothstep(.23,1.,st.y));
 float dust=f*a*(.43+.91*g)*wind.y;
 colour=vec4(square(ink),dust*.69);
}
