import * as THREE from 'three';
import { N } from './simulator-config';

export type Renderer = {
    tgt: THREE.Vector3,
    wgl: THREE.WebGLRenderer,
    html: HTMLElement,
    scene: THREE.Scene,
    cam: THREE.PerspectiveCamera,
    uniforms: THREE.ShaderMaterial['uniforms'];
    textures: THREE.DataTexture[];
}

export const createRenderer = (el: HTMLElement): Renderer => {
    const renderer: Renderer = {
        tgt: new THREE.Vector3(),
        wgl: new THREE.WebGLRenderer({
            antialias: true
        }),
        html: el,
        scene: new THREE.Scene(),
        cam: new THREE.PerspectiveCamera(58, 1, 0.5, 4000),
        uniforms: {
            uTime: { value: 0 },
            uWind: { value: 0 },
            uFetch: { value: 0 },
            uDir: { value: 0 },
            uDelta: { value: 0 },
            uSwell: { value: 0 },
            uLam: { value: 0 },
            uFoam: { value: 0 },
            uSun: { value: 0 },
            uDist: { value: 0 }
        },
        textures: [],
    }

    renderer.wgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.html.appendChild(renderer.wgl.domElement);

    return renderer;
}

const createTexture = (array: Float32Array) => {
    const texture = new THREE.DataTexture(array as BufferSource, N, N, THREE.RGBAFormat, THREE.FloatType);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.minFilter = texture.magFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    return texture;
};

export const createTextures = (renderer: Renderer, arrays: Float32Array[], names: string[]) => {
    renderer.textures.push(...arrays.map(createTexture));
    names.forEach((n, i) => renderer.uniforms[n] = {
        value: renderer.textures[i]
    });
}