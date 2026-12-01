
float hash(vec2 seed)
{
    return fract(sin(dot(seed, vec2(127.1, 311.7))) * 43758.5453);
}
