varying vec3 vD;

void main()
{
    vD = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}