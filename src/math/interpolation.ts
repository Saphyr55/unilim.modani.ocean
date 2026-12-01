import { N } from '../simulator-config';

export const bilinear = (
    values: Float32Array,
    stride: number,
    offset: number,
    length: number,
    x: number,
    z: number,
): number => {
    const s = (x / length) * N;
    const t = (z / length) * N;
    const i = Math.floor(s);
    const j = Math.floor(t);
    const fx = s - i;
    const fz = t - j;
    const i0 = ((i % N) + N) % N;
    const j0 = ((j % N) + N) % N;
    const i1 = (i0 + 1) % N;
    const j1 = (j0 + 1) % N;

    const sample = (u: number, v: number): number => {
        return values[(v * N + u) * stride + offset];
    }

    return (
        (sample(i0, j0) * (1 - fx) + sample(i1, j0) * fx) * (1 - fz) +
        (sample(i0, j1) * (1 - fx) + sample(i1, j1) * fx) * fz
    );
}
