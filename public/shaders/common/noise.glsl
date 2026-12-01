
float valueNoise(vec2 p)
{
    vec2 cell = floor(p);
    vec2 local = fract(p);

    local = local * local * (3.0 - 2.0 * local);

    float bottomLeft = hash(cell);
    float bottomRight = hash(cell + vec2(1.0, 0.0));
    float topLeft = hash(cell + vec2(0.0, 1.0));
    float topRight = hash(cell + vec2(1.0, 1.0));

    float bottom = mix(bottomLeft, bottomRight, local.x);
    float top = mix(topLeft, topRight, local.x);

    return mix(bottom, top, local.y);
}
