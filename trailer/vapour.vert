in vec3 origin;
in vec4 shape;
in vec3 tint;
out vec3 ink;
out vec2 st;
out vec3 wind;
out float salt;
void main(){
 vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 st=corner;
 vec3 ray=eye-origin;
 vec2 axis=normalize(vec2(-ray.y,ray.x));
 vec3 pt=origin+vec3((corner.x-.5)*axis*shape.y*4.+vec2(shape.z*corner.y*corner.y,0.),corner.y*shape.x);
 gl_Position=project(pt-eye);
 ink=tint;
 wind=vec3(shape.z*.048,shape.w,.82+fract(origin.y*.27)*.73);
 salt=fract(origin.x*.7183+origin.y*.368);
}
