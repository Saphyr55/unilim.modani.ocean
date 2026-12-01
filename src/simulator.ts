import * as THREE from 'three';
import { createOcean, type Ocean, type WaterSample } from './ocean/ocean';
import { updateSpectrum, spectrum } from './ocean/spectrum';
import { createBoat, type Boat, type BoatState } from './ocean/boat';
import { simulateOcean } from './ocean/simulate-ocean';
import { createOceanScene } from './ocean/create-ocean';
import { waterSampler } from './ocean/ocean-surface';
import { createBoatScene } from './ocean/create-boat';
import { createSky, updateSky, type Sky } from './ocean/sky';
import { createRenderer, createTextures, type Renderer } from './renderer';


export type SimulationParameters = {
    wind: number;
    fetch: number;
    dir: number;
    delta: number;
    swell: number;
    chop: number;
    foam: number;
    sun: number;
    dist: number;
    seed: number;
}

export type SimulationParameterKey = keyof SimulationParameters;

export const DEFAULT_PARAMETERS: SimulationParameters = {
    wind: 100,
    fetch: 100,
    dir: 0.4,
    delta: 0.8,
    swell: 0.3,
    chop: 1.3,
    foam: 1.3,
    sun: 22,
    dist: 80,
    seed: 3,
};

export type Simulator = {
    params: SimulationParameters;

    yaw: number,
    pitch: number,
    auto: boolean,
    time: number;

    renderer: Renderer,

    ocean: Ocean,
    boat: Boat,
    sky: Sky,

    onDist?: (value: number) => void,
    onFps?: (fps: number) => void,

    resizeHandler: () => void,
    keyboardCleanup?: () => void,

    frameId: number,
    running: boolean,
}

export const syncSimulator = (sim: Simulator, params: Partial<SimulationParameters>): void => {
    Object.assign(sim.params, params);

    if (['wind', 'fetch', 'dir', 'delta', 'swell', 'seed'].some(k => k in params))
        spectrum(sim.ocean, sim.params);

    sim.renderer.uniforms.uLam.value = sim.params.chop;
    sim.renderer.uniforms.uFoam.value = sim.params.foam;

    updateSky(sim.sky, sim.params);
}

const handleInputs = (sim: Simulator): void => {

    let last: [number, number] | null = null;
    const html: HTMLElement = sim.renderer.html;
    const params: SimulationParameters = sim.params;
    const pressed = new Set<string>();
    const updateNavigation = () => {
        sim.boat.input.throttle = Number(pressed.has('z')) - Number(pressed.has('s'));
        sim.boat.input.rudder = Number(pressed.has('q')) - Number(pressed.has('d'));
    };

    const onKeyDown = (event: KeyboardEvent) => {
        const key = event.key.toLowerCase();

        if (!['z', 'q', 's', 'd'].includes(key)) {
            return;
        }

        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')) {
            return;
        }

        event.preventDefault();
        pressed.add(key);
        updateNavigation();
    };

    const onKeyUp = (event: KeyboardEvent) => {
        pressed.delete(event.key.toLowerCase());
        updateNavigation();
    };

    const onBlur = () => {
        pressed.clear();
        updateNavigation();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    sim.keyboardCleanup = () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        pressed.clear();
        updateNavigation();
    };

    html.addEventListener('pointerdown', ev => {
        last = [ev.clientX, ev.clientY];
        sim.auto = false;
        html.setPointerCapture(ev.pointerId);
    });

    html.addEventListener('pointerup', () => last = null);

    html.addEventListener('pointermove', ev => {
        if (!last) {
            return;
        }

        sim.yaw -= (ev.clientX - last[0]) * .005;
        sim.pitch = Math.max(.06, Math.min(1.4, sim.pitch + (ev.clientY - last[1]) * .005));

        last = [ev.clientX, ev.clientY];
    });

    html.addEventListener('wheel', ev => {
        ev.preventDefault();
        params.dist = Math.max(8, Math.min(160, params.dist * (1 + ev.deltaY * .001)));
        sim.onDist && sim.onDist(params.dist);
    }, {
        passive: false
    });
}

export const onResize = (sim: Simulator): void => {
    const renderer: Renderer = sim.renderer;
    const width: number = renderer.html.clientWidth;
    const height: number = renderer.html.clientHeight;
    renderer.wgl.setSize(width, height);
    renderer.cam.aspect = width / height;
    renderer.cam.updateProjectionMatrix();
}

export const startSimulator = (sim: Simulator): void => {
    if (sim.running) {
        return;
    }

    sim.running = true;

    const renderer = sim.renderer;

    let startTime: number = performance.now();
    let counter: number = 0;
    let time: number = 0;

    const loop = (now: number) => {
        if (!sim.running) {
            return;
        }

        const dt: number = Math.min((now - startTime) / 1000, .05);
        startTime = now;

        sim.time += dt;
        renderer.uniforms.uTime.value = sim.time;

        const PHYSICS_SUBSTEPS = 4;
        const h = dt / PHYSICS_SUBSTEPS;
        for (let i = 0; i < PHYSICS_SUBSTEPS; i++) {
            updateSpectrum(renderer, sim.ocean, sim.time);
            simulateOcean(sim.ocean, sim.boat, sim.params.chop, h);
        }

        const boatState: BoatState = sim.boat.state;
        const boatMesh: THREE.Group = sim.boat.boatMesh;

        boatMesh.position.copy(boatState.p);
        boatMesh.quaternion.copy(boatState.q);

        renderer.tgt.lerp(boatState.p, Math.min(1, dt * 3));

        if (sim.auto) {
            sim.yaw += dt * 0.04;
        }

        const D: number = sim.params.dist;
        const cp: number = Math.cos(sim.pitch);

        const camPosX: number = renderer.tgt.x + Math.sin(sim.yaw) * cp * D;
        const camPosY: number = Math.max(3, renderer.tgt.y + Math.sin(sim.pitch) * D);
        const camPosZ: number = renderer.tgt.z + Math.cos(sim.yaw) * cp * D;

        renderer.cam.position.set(camPosX, camPosY, camPosZ);
        renderer.cam.lookAt(renderer.tgt.x, renderer.tgt.y + 1, renderer.tgt.z);

        sim.sky.skyMesh.position.copy(renderer.cam.position);

        renderer.wgl.render(renderer.scene, renderer.cam);

        time += dt;
        counter++;

        if (time > .5) {
            sim.onFps && sim.onFps(Math.round(counter / time));
            time = 0;
            counter = 0;
        }
        sim.frameId = requestAnimationFrame(loop);
    };

    sim.frameId = requestAnimationFrame(loop);
}

export const destroySimulator = (sim: Simulator): void => {

    const renderer: Renderer = sim.renderer;

    sim.running = false;

    cancelAnimationFrame(sim.frameId);
    window.removeEventListener('resize', sim.resizeHandler);
    sim.keyboardCleanup?.();

    renderer.textures.forEach((texture) => texture.dispose());

    renderer.scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => material.dispose());
        }
    });

    renderer.wgl.dispose();
    renderer.wgl.domElement.remove();
}

export const createSimulator = (el: HTMLElement, o: Partial<SimulationParameters> = {}): Simulator => {
    const sim: Simulator = {
        params: { ...DEFAULT_PARAMETERS, ...o },
        yaw: 0.6,
        pitch: 0.2,
        auto: true,
        time: 0,

        renderer: createRenderer(el),

        ocean: null,
        boat: null,
        sky: null,

        resizeHandler: null,
        keyboardCleanup: undefined,

        onDist: undefined,
        onFps: undefined,

        frameId: 0,
        running: false,
    };

    sim.ocean = createOcean();
    sim.boat = createBoat();
    sim.sky = createSky(sim.renderer, sim.ocean);

    createTextures(sim.renderer,
        [...sim.ocean.A, ...sim.ocean.B],
        ['uA0', 'uA1', 'uA2', 'uB0', 'uB1', 'uB2']
    );

    sim.renderer.uniforms.uSun.value = sim.sky.sun;

    createOceanScene(sim.renderer);
    createBoatScene(sim.renderer, sim.boat);

    handleInputs(sim);

    spectrum(sim.ocean, sim.params);

    syncSimulator(sim, {});

    updateSpectrum(sim.renderer, sim.ocean, 0);

    const wSampler: WaterSample = waterSampler(sim.ocean, sim.params.chop, 0, 0);
    sim.boat.state.p.set(0, wSampler.h + .1, 0);
    sim.resizeHandler = () => onResize(sim);

    window.addEventListener('resize', sim.resizeHandler);
    onResize(sim);

    return sim;
}
