#include "../common/textures.glsl"

varying vec2 vP;
varying vec3 vW;
varying float vH;

void main()
{
    vec2 p = (modelMatrix * vec4(position, 1.0)).xz;
    float dist = length(p - cameraPosition.xz);

    vec3 d = bilinearInterpolation(uA0, p, 256.0).xyz + bilinearInterpolation(uA1, p, 16.0).xyz * (1.0 - smoothstep(25.0, 110.0, dist));

    vec3 w = vec3(p.x + uLam * d.y, d.x, p.y + uLam * d.z);
    vP = p;
    vW = w;
    vH = d.x;

    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}