import { G, N, TAU } from "../simulator-config";
import { ifft2, MIR } from "../math/fft";
import { rng } from "../math/random";
import type { Ocean } from "./ocean";
import type { Renderer } from "../renderer";
import type { SimulationParameters } from "../simulator";


export const spectrum = (ocean: Ocean, params: SimulationParameters): void => {
    const U = params.wind;
    const F = params.fetch * 1000;

    const rnd = rng(params.seed);

    const gs = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());

    const al = .076 * Math.pow(U * U / (F * G), .22);
    const wp = 22 * Math.cbrt(G * G / (U * F));

    ocean.wp = wp;

    const S = (w: number) => {
        const s = w <= wp ? .07 : .09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp));
        return al * G * G / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * Math.pow(3.3, r);
    };

    for (const m of ocean.M) {
        const dk = TAU / m.L;
        for (let id = 0; id < N * N; id++) {

            if (!m.ok[id]) {
                m.h0r[id] = m.h0i[id] = 0;
                continue;
            }

            const k = m.k[id], w = m.om[id];
            const rw = w / wp;
            const th = Math.atan2(m.kz[id], m.kx[id]) - params.dir;

            let D = 1 / TAU;
            if (params.delta > 0) {

                let bs: number;
                if (rw < 0.95) {
                    bs = 2.61 * rw ** 1.3;
                } else if (rw < 1.6) {
                    bs = 2.28 / rw ** 1.3;
                } else {
                    bs = 10 ** (0.8393 * Math.exp(-0.567 * Math.log(rw * rw)) - 0.4);
                }

                const ss = 16 * Math.tanh(1 / rw) * params.swell * params.swell;

                const f = (t: number) => {
                    const c = Math.cosh(bs * t);
                    const cosTDivTwo = Math.abs(Math.cos(t / 2));
                    return .5 * bs / (c * c) * Math.pow(cosTDivTwo, 2 * ss);
                };

                let I = 0;
                const n = 32;
                for (let q = 0; q < n; q++) {
                    I += f(-Math.PI + (q + .5) * TAU / n) * TAU / n;
                }

                // normalisation numérique
                const t = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI;
                D = (1 - params.delta) / TAU + params.delta * f(t) / I;
            }

            const A0 = dk * Math.sqrt(S(w) * D * (.5 * Math.sqrt(G / k)) / (2 * k));
            m.h0r[id] = gs() * A0 * Math.SQRT1_2;
            m.h0i[id] = gs() * A0 * Math.SQRT1_2;
        }
    }
}

/**
 * Fait évoluer le spectre des vagues à l'instant t.
 *
 * Pour chaque cascade :
 * 1. Calcule les vagues dans le domaine fréquentiel.
 * 2. Prépare les champs complexes.
 * 3. Applique les transformées de Fourier inverses (IFFT).
 * 4. Stocke les résultats dans les textures utilisées par les shaders.
 */
export const updateSpectrum = (renderer: Renderer, ocean: Ocean, t: number): void => {
    const Z = ocean.Z;
    const size = N * N;

    // Stocke deux nombres complexes dans deux tableaux réels.
    const setComplexField = (
        field: number,
        index: number,
        real1: number,
        imag1: number,
        real2: number,
        imag2: number
    ) => {
        Z[field * 2][index] = real1 - imag2;
        Z[field * 2 + 1][index] = imag1 + real2;
    };

    // Traite chaque cascade de vagues.
    ocean.M.forEach((mode, cascade) => {

        // Calcule les différentes composantes du spectre.
        for (let index = 0; index < size; index++) {

            // Ignore les fréquences inutilisées.
            if (!mode.ok[index]) {

                for (let field = 0; field < 12; field++) {
                    Z[field][index] = 0;
                }

                continue;
            }

            // Récupère les paramètres de la fréquence.
            const kx = mode.kx[index];
            const kz = mode.kz[index];
            const k = mode.k[index];
            const frequency = mode.om[index];

            // Calcul de l'évolution temporelle.
            const cos = Math.cos(frequency * t);
            const sin = Math.sin(frequency * t);

            // Récupère la fréquence symétrique.
            const mirror = MIR[index];

            const a = mode.h0r[index];
            const b = mode.h0i[index];

            const p = mode.h0r[mirror];
            const q = mode.h0i[mirror];

            // Hauteur de la vague dans le domaine fréquentiel.
            const heightReal = a * cos - b * sin + p * cos - q * sin;
            const heightImag = a * sin + b * cos - p * sin - q * cos;

            // Terme utilisé pour calculer la vitesse des vagues.
            const velocityReal = a * cos - b * sin - p * cos + q * sin;
            const velocityImag = a * sin + b * cos + p * sin + q * cos;

            // Direction de propagation normalisée.
            const directionX = kx / k;
            const directionZ = kz / k;

            // Champ 0 : hauteur et déplacement horizontal X.
            setComplexField(
                0, index,
                heightReal,
                heightImag,
                -directionX * heightImag,
                directionX * heightReal
            );

            // Champ 1 : déplacement horizontal Z et dérivée X.
            setComplexField(
                1, index,
                -directionZ * heightImag,
                directionZ * heightReal,
                -kx * heightImag,
                kx * heightReal
            );

            // Champ 2 : dérivée Z et dérivée du déplacement X.
            setComplexField(
                2, index,
                -kz * heightImag,
                kz * heightReal,
                -kx * directionX * heightReal,
                -kx * directionX * heightImag
            );

            // Champ 3 : dérivées du déplacement horizontal.
            setComplexField(
                3, index,
                -kz * directionZ * heightReal,
                -kz * directionZ * heightImag,
                -kz * directionX * heightReal,
                -kz * directionX * heightImag
            );

            // Champ 4 : vitesses horizontale X et verticale Y.
            setComplexField(
                4, index,
                -directionX * frequency * velocityReal,
                -directionX * frequency * velocityImag,
                -frequency * velocityImag,
                frequency * velocityReal
            );

            // Champ 5 : vitesse horizontale Z.
            setComplexField(
                5, index,
                -directionZ * frequency * velocityReal,
                -directionZ * frequency * velocityImag,
                0,
                0
            );
        }

        // Transformées de Fourier inverses.
        // Chaque paire représente un champ complexe.
        for (let field = 0; field < 6; field++) {
            ifft2(Z[field * 2], Z[field * 2 + 1]);
        }

        // Récupère les tableaux de la cascade actuelle.
        const A = ocean.A[cascade];
        const B = ocean.B[cascade];
        const V = ocean.V[cascade];

        // Transfère les résultats vers les textures.
        for (let index = 0; index < size; index++) {

            // Correction du signe liée au centrage du spectre.
            const sign = ((index & 1) ^ ((index >> 6) & 1)) ? -1 : 1;
            const offset = index * 4;

            // Stocke les composantes de déplacement.
            A[offset] = sign * Z[0][index];
            A[offset + 1] = sign * Z[1][index];
            A[offset + 2] = sign * Z[2][index];
            A[offset + 3] = sign * Z[3][index];

            // Stocke les composantes de vitesse.
            B[offset] = sign * Z[4][index];
            B[offset + 1] = sign * Z[5][index];
            B[offset + 2] = sign * Z[6][index];
            B[offset + 3] = sign * Z[7][index];

            // Stocke les trois composantes de vitesse.
            V[index * 3] = sign * Z[8][index];
            V[index * 3 + 1] = sign * Z[9][index];
            V[index * 3 + 2] = sign * Z[10][index];
        }
    });

    // Signale aux shaders que les textures ont été modifiées.
    renderer.textures.forEach(texture => {
        texture.needsUpdate = true;
    });
}
