#include "../common/sky.glsl"
#include "../common/tonemapping.glsl"

varying vec3 vD;

void main()
{
    vec3 sky = skyColor(normalize(vD));
    sky = toneMapping(sky);

    gl_FragColor = vec4(sky, 1.0);
}