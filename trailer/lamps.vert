in vec3 xyz;
in float radius;
in float power;
in vec3 heat;
out vec4 signal;
out float flutter;
void main(){
 vec3 p=xyz-eye;
 if(place==2){
  p+=vec3(.33*sin(time*.8+p.z),.14*time,.22*sin(p.x+time));
 }
 float z=length(p);
 vec3 q=camera*p;
 gl_Position=project(p*.978);
 if(gl_Position.w<.04||z>fog*2.16||z<.4){gl_Position=vec4(3.,3.,1.,1.);gl_PointSize=1.;return;}
 float diameter=radius*size.y/((q.z+lens.y*z)*lens.x);
 float pulse=time*(3.52+.45*fract(p.x+p.y))+p.x*.45+p.y*1.13;
 flutter=1.+.105*sin(pulse)+.037*cos(pulse*2.75);
 float strength=smoothstep(.35,2.1,diameter);
 signal=vec4(heat*heat,power*exp(-z/fog*1.19)*strength);
 gl_PointSize=clamp(diameter,1.,min(size.y*.182,701.));
}
