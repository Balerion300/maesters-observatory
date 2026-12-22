in vec3 vertex;
uniform int keyLight;
void main(){
 gl_Position=shadowProject(vertex+siteOrigin,keyLight);
}
