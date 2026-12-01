
const float NN = 64.0;

uniform sampler2D uA0;
uniform sampler2D uA1;
uniform sampler2D uA2;
uniform sampler2D uB0;
uniform sampler2D uB1;
uniform sampler2D uB2;

uniform float uLam;

vec4 bilinearInterpolation(sampler2D textureSampler, vec2 position, float level)
{
    vec2 gridPosition = position / level * NN;
    vec2 cellPosition = floor(gridPosition);

    vec2 fraction = gridPosition - cellPosition;

    vec4 c0 = texture2D(textureSampler, (cellPosition + 0.5) / NN);
    vec4 c1 = texture2D(textureSampler, (cellPosition + vec2(1.0, 0.0) + 0.5) / NN);
    vec4 c2 = texture2D(textureSampler, (cellPosition + vec2(0.0, 1.0) + 0.5) / NN);
    vec4 c3 = texture2D(textureSampler, (cellPosition + 1.5) / NN);

    vec4 interpolatedBottom = mix(c0, c1, fraction.x);
    vec4 interpolatedTop = mix(c2, c3, fraction.x);

    return mix(interpolatedBottom, interpolatedTop, fraction.y);
}
