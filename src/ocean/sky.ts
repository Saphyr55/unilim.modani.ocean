import * as THREE from 'three';
import type { Ocean } from './ocean';
import { SKY_FRAGMENT, SKY_VERTEX } from '../shaders';
import type { Renderer } from '../renderer';
import type { SimulationParameters } from '../simulator';

export type Sky = {
    skyMesh: THREE.Mesh,
    sunLight: THREE.DirectionalLight,
    sun: THREE.Vector3,
    azimuth: number,
};

export const createSky = (renderer: Renderer, ocean: Ocean): Sky => {
    let sky: Sky = {
        skyMesh: null,
        sunLight: null,
        sun: new THREE.Vector3(),
        azimuth: -0.6 
    };

    const skyMat: THREE.ShaderMaterial = new THREE.ShaderMaterial({
        name: 'SkyMaterial',
        uniforms: {
            uSun: renderer.uniforms.uSun
        },
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false
    });

    const m: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), skyMat);

    m.scale.setScalar(2500);
    m.frustumCulled = false;
    m.renderOrder = -1;

    sky.skyMesh = m;
    renderer.scene.add(m);

    sky.sunLight = new THREE.DirectionalLight(0xfff0d8, 1);
    renderer.scene.add(sky.sunLight, new THREE.HemisphereLight(0xbcd8f0, 0x18404c, 0.7));

    return sky;
}

export const updateSky = (sky: Sky, params: SimulationParameters): void => {
    const el: number = params.sun * Math.PI / 180;

    sky.sun.set(Math.sin(sky.azimuth) * Math.cos(el), Math.sin(el), -Math.cos(sky.azimuth) * Math.cos(el));
    sky.sunLight.position.copy(sky.sun).multiplyScalar(100);
    sky.sunLight.intensity = Math.max(.05, Math.min(1.2, sky.sun.y * 3));
}