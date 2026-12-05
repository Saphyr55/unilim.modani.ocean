
// Based on https://gikster.dev/posts/Ocean-Simulation/

#include "../common/hash.glsl"
#include "../common/noise.glsl"
#include "../common/sky.glsl"
#include "../common/tonemapping.glsl"
#include "../common/textures.glsl"

uniform float uTime;
uniform float uFoam;

varying vec2 vP;
varying vec3 vW;
varying float vH;


void main()
{
    vec3 viewDirection = cameraPosition - vW;
    float cameraDistance = length(viewDirection);

    viewDirection /= cameraDistance;

    // Small waves gradually fade out with distance.
    float mediumWaveWeight = 1.0 - smoothstep(120.0, 500.0, cameraDistance);
    float smallWaveWeight = 1.0 - smoothstep(40.0, 220.0, cameraDistance);

    // Sample wave textures.
    vec4 heightLarge = bilinearInterpolation(uA0, vP, 256.0);
    vec4 heightMedium = bilinearInterpolation(uA1, vP, 16.0);
    vec4 heightSmall = bilinearInterpolation(uA2, vP, 4.0);

    vec4 D_L = bilinearInterpolation(uB0, vP, 256.0);
    vec4 D_M = bilinearInterpolation(uB1, vP, 16.0);
    vec4 D_S = bilinearInterpolation(uB2, vP, 4.0);

    // Surface slopes along the X and Z axes.
    float slopeX = heightLarge.w + mediumWaveWeight * heightMedium.w + smallWaveWeight * heightSmall.w;
    float slopeZ = D_L.x + mediumWaveWeight * D_M.x + smallWaveWeight * D_S.x;

    // Horizontal displacement derivatives.
    float dDx = D_L.y + mediumWaveWeight * D_M.y + smallWaveWeight * D_S.y;
    float dDz = D_L.z + mediumWaveWeight * D_M.z + smallWaveWeight * D_S.z;
    float crossDerivative = D_L.w + mediumWaveWeight * D_M.w + smallWaveWeight * D_S.w;

    // Surface deformation Jacobian.
    float stretchX = 1.0 + uLam * dDx;
    float stretchZ = 1.0 + uLam * dDz;

    // Jacobian determinant used to detect strong compression regions where foam can form.
    float jacobian = stretchX * stretchZ - uLam * uLam * crossDerivative * crossDerivative;

    // Surface normal.
    float surfaceNormalX = -slopeX / max(stretchX, 0.2);
    float surfaceNormalZ = -slopeZ / max(stretchZ, 0.2);
    vec3 surfaceNormal = normalize(vec3(surfaceNormalX, 1.0, surfaceNormalZ));

    // Specular reflection and sky reflection.
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 5.0);
    vec3 reflectionDirection = reflect(-viewDirection, surfaceNormal);

    // Sample the sky using the upper hemisphere.
    reflectionDirection.y = abs(reflectionDirection.y);

    // Lighting based on sun elevation.
    float daylight = smoothstep(-0.05, 0.25, uSun.y);

    // Base water colors.
    vec3 deepWaterColor = vec3(0.0, 0.07, 0.13);
    vec3 shallowWaterColor = vec3(0.04, 0.34, 0.4);

    float waterDepthFactor = clamp(vH * 0.12 + 0.4, 0.0, 1.0);

    vec3 waterColor = mix(deepWaterColor, shallowWaterColor, waterDepthFactor);
    waterColor *= 0.2 + 0.8 * daylight;

    // Blend between water and sky reflections.
    vec3 color = mix(waterColor, skyColor(reflectionDirection), fresnel);

    // Generate animated noise for foam.
    float noiseLarge = valueNoise(vW.xz * 1.4 + uTime * 0.2);
    float noiseSmall = valueNoise(vW.xz * 4.0 - uTime * 0.3);

    float foamNoise = noiseLarge * 0.6 + noiseSmall * 0.4;

    // Foam detection and intensity.
    float compressionFoam = smoothstep(0.0, 0.45, (0.25 + 0.55 * uFoam) - jacobian);
    float noiseFoam = smoothstep(0.15, 0.7, 0.35 + foamNoise * 1.3);
    float foamAmount = compressionFoam * noiseFoam;

    // Apply foam to the water surface.
    vec3 foamColor = vec3(0.95, 0.97, 1.0) * (0.25 + 0.75 * daylight);

    color = mix(color, foamColor, foamAmount * 0.9);

    // Atmospheric fog near the horizon.
    vec3 horizonDirection = normalize(vec3(-viewDirection.x, 0.03, -viewDirection.z));
    float atmosphericFog = 1.0 - exp(-cameraDistance * 0.0016);

    color = mix(color, skyColor(horizonDirection), atmosphericFog);
    color = toneMapping(color);

    gl_FragColor = vec4(color, 1.0);
}
