// Ref: https://en.wikipedia.org/wiki/Fast_Fourier_transform

import { N, TAU } from '../simulator-config';

// FFT 1D inverse radix-2. N=64 implique 6 bits pour l'inversion.
const REV = new Uint16Array(N);
const CS = new Float32Array(N / 2);
const SN = new Float32Array(N / 2);
const TR = new Float32Array(N);
const TI = new Float32Array(N);

for (let i = 0; i < N; i++) {
    let r = 0;
    for (let b = 0; b < 6; b++) {
        r |= ((i >> b) & 1) << (5 - b);
    }
    REV[i] = r;
}

for (let i = 0; i < N / 2; i++) {
    CS[i] = Math.cos((TAU * i) / N);
    SN[i] = Math.sin((TAU * i) / N);
}

export const fft1 = (
    re: Float32Array,
    im: Float32Array,
    offset: number,
    stride: number,
): void => {
    for (let i = 0; i < N; i++) {
        TR[REV[i]] = re[offset + i * stride];
        TI[REV[i]] = im[offset + i * stride];
    }

    for (let length = 2; length <= N; length <<= 1) {
        const half = length >> 1;
        const step = N / length;

        for (let block = 0; block < N; block += length) {
            for (let j = 0; j < half; j++) {
                const wr = CS[j * step];
                const wi = SN[j * step];
                const a = block + j;
                const b = a + half;
                const xr = TR[b] * wr - TI[b] * wi;
                const xi = TR[b] * wi + TI[b] * wr;

                TR[b] = TR[a] - xr;
                TI[b] = TI[a] - xi;
                TR[a] += xr;
                TI[a] += xi;
            }
        }
    }

    for (let i = 0; i < N; i++) {
        re[offset + i * stride] = TR[i];
        im[offset + i * stride] = TI[i];
    }
}

export const ifft2 = (re: Float32Array, im: Float32Array): void => {
    for (let row = 0; row < N; row++) {
        fft1(re, im, row * N, 1);
    }

    for (let column = 0; column < N; column++) {
        fft1(re, im, column, N);
    }
}

export const MIR = new Uint16Array(N * N);

for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
        MIR[j * N + i] = ((N - j) % N) * N + ((N - i) % N);
    }
}
