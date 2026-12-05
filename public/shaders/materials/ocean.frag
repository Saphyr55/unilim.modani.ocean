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

    // Les petites vagues disparaissent progressivement avec la distance.
    float mediumWaveWeight = 1.0 - smoothstep(120.0, 500.0, cameraDistance);
    float smallWaveWeight = 1.0 - smoothstep(40.0, 220.0, cameraDistance);

    // Échantillonnage des textures de vagues
    vec4 heightLarge = bilinearInterpolation(uA0, vP, 256.0);
    vec4 heightMedium = bilinearInterpolation(uA1, vP, 16.0);
    vec4 heightSmall = bilinearInterpolation(uA2, vP, 4.0);

    vec4 displacementLarge = bilinearInterpolation(uB0, vP, 256.0);
    vec4 displacementMedium = bilinearInterpolation(uB1, vP, 16.0);
    vec4 displacementSmall = bilinearInterpolation(uB2, vP, 4.0);

    // Pentes de la surface selon X et Z.
    float slopeX = heightLarge.w + mediumWaveWeight * heightMedium.w + smallWaveWeight * heightSmall.w;
    float slopeZ = displacementLarge.x + mediumWaveWeight * displacementMedium.x + smallWaveWeight * displacementSmall.x;

    // Dérivées du déplacement horizontal.
    float displacementDerivativeX = displacementLarge.y + mediumWaveWeight * displacementMedium.y + smallWaveWeight * displacementSmall.y;
    float displacementDerivativeZ = displacementLarge.z + mediumWaveWeight * displacementMedium.z + smallWaveWeight * displacementSmall.z;
    float crossDerivative = displacementLarge.w + mediumWaveWeight * displacementMedium.w + smallWaveWeight * displacementSmall.w;

    // Jacobien de déformation de la surface
    float stretchX = 1.0 + uLam * displacementDerivativeX;
    float stretchZ = 1.0 + uLam * displacementDerivativeZ;

    // Jacobien. Permet notamment de détecter les zones de forte compression où l'écume peut apparaître.
    float jacobian = stretchX * stretchZ - uLam * uLam * crossDerivative * crossDerivative;

    // Normale de la surface
    float surfaceNormalX = -slopeX / max(stretchX, 0.2);
    float surfaceNormalZ = -slopeZ / max(stretchZ, 0.2);
    vec3 surfaceNormal = normalize(vec3(surfaceNormalX, 1.0, surfaceNormalZ));

    // Réflexion spéculaire et réflexion du ciel
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 5.0);
    vec3 reflectionDirection = reflect(-viewDirection, surfaceNormal);

    // Le ciel est échantillonné dans la partie supérieure de la sphère.
    reflectionDirection.y = abs(reflectionDirection.y);

    // Eclairage selon la hauteur du soleil
    float daylight = smoothstep(-0.05, 0.25, uSun.y);

    // Couleur de base de l'eau
    vec3 deepWaterColor = vec3(0.0, 0.07, 0.13);
    vec3 shallowWaterColor = vec3(0.04, 0.34, 0.4);

    float waterDepthFactor = clamp(vH * 0.12 + 0.4, 0.0, 1.0);

    vec3 waterColor = mix(deepWaterColor, shallowWaterColor, waterDepthFactor);
    waterColor *= 0.2 + 0.8 * daylight;

    // Mélange entre eau et ciel
    vec3 color = mix(waterColor, skyColor(reflectionDirection), fresnel);

    // Génération du bruit animé pour l'écume
    float noiseLarge = valueNoise(vW.xz * 1.4 + uTime * 0.2);
    float noiseSmall = valueNoise(vW.xz * 4.0 - uTime * 0.3);

    float foamNoise = noiseLarge * 0.6 + noiseSmall * 0.4;

    // Détection et intensité de l'écume
    float compressionFoam = smoothstep(0.0, 0.45, (0.25 + 0.55 * uFoam) - jacobian);
    float noiseFoam = smoothstep(0.15, 0.7, 0.35 + foamNoise * 1.3);
    float foamAmount = compressionFoam * noiseFoam;

    // Application de l'écume
    vec3 foamColor = vec3(0.95, 0.97, 1.0) * (0.25 + 0.75 * daylight);

    color = mix(color, foamColor, foamAmount * 0.9);

    // Brume atmosphérique à l'horizon
    vec3 horizonDirection = normalize(vec3(-viewDirection.x, 0.03, -viewDirection.z));
    float atmosphericFog = 1.0 - exp(-cameraDistance * 0.0016);

    color = mix(color, skyColor(horizonDirection), atmosphericFog);
    color = toneMapping(color);

    gl_FragColor = vec4(color, 1.0);
}
