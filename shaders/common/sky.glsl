uniform vec3 uSun;

vec3 skyColor(vec3 direction)
{
    float daylight = smoothstep(-0.05, 0.25, uSun.y);
    float sunset = 1.0 - smoothstep(0.02, 0.45, uSun.y);

    vec2 horizontalView = normalize(direction.xz + 1e-4);
    vec2 horizontalSun = normalize(uSun.xz + 1e-4);

    float sunAlignment = pow(max(dot(horizontalView, horizontalSun), 0.0), 3.0);

    vec3 horizonDayColor = vec3(0.72, 0.84, 0.92);
    vec3 horizonSunsetColor = vec3(1.0, 0.5, 0.26);

    vec3 horizonColor = mix(
            horizonDayColor,
            horizonSunsetColor,
            sunset * (0.35 + 0.65 * sunAlignment));

    vec3 zenithDayColor = vec3(0.16, 0.36, 0.7);
    vec3 zenithSunsetColor = vec3(0.06, 0.1, 0.28);

    vec3 zenithColor = mix(
            zenithDayColor,
            zenithSunsetColor,
            sunset);

    float skyHeight = pow(
            clamp(direction.y, 0.0, 1.0),
            0.45);

    vec3 color = mix(
            horizonColor,
            zenithColor,
            skyHeight);

    float sunIntensity = max(dot(direction, uSun), 0.0);

    float sunDisk = pow(sunIntensity, 900.0) * 40.0;
    float sunGlow = pow(sunIntensity, 10.0) * 0.22;

    color += vec3(1.0, 0.85, 0.6) * (sunDisk + sunGlow);

    return color * (0.12 + 0.88 * daylight);
}
