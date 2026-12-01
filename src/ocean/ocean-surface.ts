import * as THREE from 'three';
import { bilinear } from "../math/interpolation";
import type { Ocean, WaterSample } from "./ocean";
import { CASC } from './cascade';


export const waterSampler = (ocean: Ocean, chop: number, x: number, z: number): WaterSample => {

    let pos: THREE.Vector3 = new THREE.Vector3(x, 0, z);

    const lam: number = chop;

    for (let it = 0; it < 4; it++) {

        let dx: number = 0;
        let dz: number = 0;

        for (let c: number = 0; c < 3; c++) {
            dx += bilinear(ocean.A[c], 4, 1, CASC[c][0], pos.x, pos.z);
            dz += bilinear(ocean.A[c], 4, 2, CASC[c][0], pos.x, pos.z);
        }

        pos.x = x - lam * dx;
        pos.z = z - lam * dz;
    }

    let sampler: WaterSample = { h: 0, vx: 0, vy: 0, vz: 0 };

    for (let c: number = 0; c < 3; c++) {
        const L: number = CASC[c][0];
        sampler.h += bilinear(ocean.A[c], 4, 0, L, pos.x, pos.z);
        sampler.vx += bilinear(ocean.V[c], 3, 0, L, pos.x, pos.z);
        sampler.vy += bilinear(ocean.V[c], 3, 1, L, pos.x, pos.z);
        sampler.vz += bilinear(ocean.V[c], 3, 2, L, pos.x, pos.z);
    }

    return sampler;
}
