import * as THREE from 'three';

export type HullTriangle = {
    c: THREE.Vector3,
    n: THREE.Vector3,
    A: number,
}

export type BoatState = {
    p: THREE.Vector3,
    q: THREE.Quaternion,
    v: THREE.Vector3,
    w: THREE.Vector3,
}

export type Boat = {
    hulls: HullTriangle[],
    state: BoatState,
    input: {
        throttle: number,
        rudder: number,
    },
    boatMesh: THREE.Group,
    halfExtents: readonly [number, number, number],
    momentsOfInertia: readonly [number, number, number],
    mass: number,
}

export const createBoat = (): Boat => {
    const boat: Boat = {
        hulls: [],
        state: {
            p: new THREE.Vector3(),
            q: new THREE.Quaternion(),
            v: new THREE.Vector3(),
            w: new THREE.Vector3(),
        },
        input: {
            throttle: 0,
            rudder: 0,
        },
        boatMesh: new THREE.Group(),
        halfExtents: [1.5, 0.5, 6],
        momentsOfInertia: [0, 0, 0],
        mass: 20_000,
    };

    boat.momentsOfInertia = [
        boat.mass / 3 * (boat.halfExtents[1] ** 2 + boat.halfExtents[2] ** 2), // tangage
        boat.mass / 3 * (boat.halfExtents[0] ** 2 + boat.halfExtents[2] ** 2), // lacet
        boat.mass / 3 * (boat.halfExtents[0] ** 2 + boat.halfExtents[1] ** 2), // roulis
    ];

    return boat;
}
