import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CY } from "../simulator-config";
import type { Boat, HullTriangle } from "./boat";
import type { Renderer } from '../renderer';


export const createBoatScene = (renderer: Renderer, boat: Boat): void => {
    const hulls: HullTriangle[] = [];
    const cell: number = 0.8;

    for (let ax: number = 0; ax < 3; ax++) {
        for (const sg of [-1, 1]) {

            const u: number = (ax + 1) % 3;
            const v: number = (ax + 2) % 3;
            const nu: number = Math.max(1, Math.round(2 * boat.halfExtents[u] / cell));
            const nv: number = Math.max(1, Math.round(2 * boat.halfExtents[v] / cell));

            const P = (i: number, j: number) => {
                const a: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
                a.setComponent(ax, sg * boat.halfExtents[ax]);
                a.setComponent(u, -boat.halfExtents[u] + 2 * boat.halfExtents[u] * i / nu);
                a.setComponent(v, -boat.halfExtents[v] + 2 * boat.halfExtents[v] * j / nv);
                a.setComponent(1, a.getComponent(1) + CY);
                return a;
            };

            for (let i: number = 0; i < nu; i++)
                for (let j: number = 0; j < nv; j++) {
                    const p = [
                        P(i, j),
                        P(i + 1, j),
                        P(i + 1, j + 1),
                        P(i, j + 1)
                    ];

                    for (const tr of [[0, 1, 2], [0, 2, 3]]) {

                        const [a, b, c] = tr.map(q => p[q]);
                        const n: THREE.Vector3 = new THREE.Vector3()
                            .subVectors(b, a)
                            .cross(new THREE.Vector3().subVectors(c, a));

                        const A = n.length() / 2;

                        n.normalize();
                        const no: THREE.Vector3 = new THREE.Vector3();

                        no.setComponent(ax, sg);

                        if (n.dot(no) < 0) {
                            n.negate();
                        }

                        hulls.push({
                            c: a.clone().add(b).add(c).divideScalar(3), n, A
                        });
                    }
                }
        }

    }

    boat.hulls = hulls;

    boat.state = {
        p: new THREE.Vector3(),
        q: new THREE.Quaternion(),
        v: new THREE.Vector3(),
        w: new THREE.Vector3()
    };

    boat.boatMesh = new THREE.Group();
    renderer.scene.add(boat.boatMesh);

    // Load the detailed visual model; the physical hull above remains the simulation proxy.
    const loader: GLTFLoader = new GLTFLoader();
    loader.load('/unilim.modani.ocean/models/ship.glb', ({ scene: model }) => {

        const orientedModel = new THREE.Group();
        orientedModel.add(model);

        orientedModel.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(orientedModel);
        const size = bounds.getSize(new THREE.Vector3());

        // This ship is authored lengthwise on X; turn its bow along the simulator's Z axis.
        if (size.x > size.z) {
            model.rotation.y = Math.PI / 2;
        }

        orientedModel.updateMatrixWorld(true);
        bounds.setFromObject(orientedModel);
        const orientedSize: THREE.Vector3 = bounds.getSize(new THREE.Vector3());

        // Make the rendered ship easier to read against the wide ocean scene.
        const target = new THREE.Vector3(
            boat.halfExtents[0],
            boat.halfExtents[1],
            boat.halfExtents[2]
        );

        const scale = new THREE.Vector3(
            target.x / orientedSize.x * 4,
            target.y / orientedSize.y * 25,
            target.z / orientedSize.z * 2.5,
        );

        // Center the model, with the bottom at the proxy hull's waterline reference.
        const center = bounds.getCenter(new THREE.Vector3());
        const visual = new THREE.Group();

        visual.scale.copy(scale);
        visual.position.set(
            -center.x * scale.x,
            CY - boat.halfExtents[1] - bounds.min.y * scale.y,
            -center.z * scale.z,
        );

        visual.add(orientedModel);
        boat.boatMesh.add(visual);
    },
        undefined,
        (error) => console.error("Impossible to load '/models/ship.glb'", error),
    );

}
