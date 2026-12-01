
vec3 toneMapping(vec3 color)
{
    color = 1.0 - exp(-color * 1.15);
    return pow(color, vec3(0.92));
}