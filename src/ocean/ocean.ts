import { CASC, cascadeWaveMode } from './cascade';
import { N } from '../simulator-config';

export type WaterSample = {
    h: number;
    vx: number;
    vy: number;
    vz: number;
}

export type WaveMode = {
    L: number;
    kx: Float32Array;
    kz: Float32Array;
    k: Float32Array;
    om: Float32Array;
    ok: Uint8Array;
    h0r: Float32Array;
    h0i: Float32Array;
}

export type Ocean = {
    wp: number; // The peak frequency of the wave spectrum.
    M: WaveMode[];
    A: Float32Array[];
    B: Float32Array[];
    V: Float32Array[];
    Z: Float32Array[];
}

export const createOcean = (): Ocean => {
    const ocean: Ocean = {
        wp: 0,
        M: [],
        A: [],
        B: [],
        V: [],
        Z: [],
    };
    
    ocean.M = CASC.map(([L, k0, k1]) => cascadeWaveMode(L, k0, k1));
    ocean.A = CASC.map(() => new Float32Array(N * N * 4));
    ocean.B = CASC.map(() => new Float32Array(N * N * 4));
    ocean.V = CASC.map(() => new Float32Array(N * N * 3));
    ocean.Z = Array.from({ length: 12 }, () => new Float32Array(N * N));

    return ocean;
}