import { G, N, TAU } from "../simulator-config";
import type { WaveMode } from "./ocean";

export const CASC: ReadonlyArray<readonly [number, number, number]> = [
    [256, 0, 0.7],
    [16, 0.7, 9.42],
    [4, 9.42, 1e9],
];

export const cascadeWaveMode = (L: number, k0: number, k1: number): WaveMode => {
    const kx = new Float32Array(N * N);
    const kz = new Float32Array(N * N);
    const k = new Float32Array(N * N);
    const om = new Float32Array(N * N);
    const ok = new Uint8Array(N * N);

    for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {

            const id = j * N + i;
            const x = TAU * (i - N / 2) / L;
            const z = TAU * (j - N / 2) / L;
            const kk = Math.hypot(x, z);

            kx[id] = x;
            kz[id] = z;
            k[id] = kk;
            om[id] = Math.sqrt(G * kk);
            ok[id] = (i > 0 && j > 0 && kk > 0 && kk >= k0 && kk < k1) ? 1 : 0;
        }
    }

    return {
        L, kx, kz, k, om, ok,
        h0r: new Float32Array(N * N),
        h0i: new Float32Array(N * N)
    };
}