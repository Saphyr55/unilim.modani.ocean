import * as THREE from 'three';
import { TAU } from "../simulator-config";
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from '../shaders';
import type { Renderer } from '../renderer';


export const createOceanScene = (renderer: Renderer): void => {
    const J: number = 260;
    const S: number = 320;
    const R: number = 1400;
    const pos: Float32Array = new Float32Array((J + 1) * (S + 1) * 3);
    const idx: number[] = [];

    let k: number = 0;
    for (let j: number = 0; j <= J; j++) {
        for (let s: number = 0; s <= S; s++) {
            const r = R * (j / J) ** 2, a = s / S * TAU;
            pos[k++] = Math.cos(a) * r;
            pos[k++] = 0;
            pos[k++] = Math.sin(a) * r;
        }
    }

    for (let j: number = 0; j < J; j++) {
        for (let s: number = 0; s < S; s++) {
            const a = j * (S + 1) + s, b = a + S + 1;
            idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
    }

    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));

    const material = new THREE.ShaderMaterial({
        name: 'OceanMaterial',
        uniforms: renderer.uniforms,
        vertexShader: OCEAN_VERTEX,
        fragmentShader: OCEAN_FRAGMENT
    });

    console.log(
        OCEAN_VERTEX.split('\n')
            .map((line, i) => `${i + 1}: ${line}`)
            .join('\n')
    );
    
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);

    mesh.frustumCulled = false;
    renderer.scene.add(mesh);
}