in vec3 vertex;
in vec4 paint;
in vec4 polish;
out vec3 flowNormal;
out vec3 p;
flat out vec3 base;
flat out int kind;
void main(){
 p=vertex;
 flowNormal=(polish.a>.01&&length(polish.rgb)>.05)?(polish.rgb*255.-128.)/127.:vec3(0.);
 base=paint.rgb;
 kind=int(paint.w*255.+.5);
 if(place==3&&kind==14&&p.z>=214.3){
   float wind=.67+.18*sin(12.51*time+p.y)+.11*sin(26.2*time+p.x);
   float lift=clamp((p.z-214.73)*2.,0.,1.4);
   p.y-=.53*wind*lift;
   p.x+=.12*lift*sin(p.z*24.+time*14.);
   p.z+=lift*(.126*sin(7.*p.x+time*15.)+.088*cos(time*11.+p.y));
 }
 if(place==1&&p.y>153.)p.z+=.38*sin(time*.8+p.x*.018+p.y*.009);
 if(kind==15){
   p.x+=.12*sin(.99*p.x+time*2.37+.4*p.z)+.037*sin(p.y*4.+time*3.2);
   p.y+=.21*sin(p.x*1.78+time*2.+p.z*1.1);
 }
 gl_Position=project(p-eye);
}
