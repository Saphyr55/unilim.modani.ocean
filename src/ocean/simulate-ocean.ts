import * as THREE from 'three';

import type { Boat, BoatState } from './boat';
import type { Ocean, WaterSample } from './ocean';
import { CD, G, RHO } from '../simulator-config';
import { waterSampler } from './ocean-surface';


export const simulateOcean = (ocean: Ocean, boat: Boat, chop: number, dt: number): void => {
    const body: BoatState = boat.state;
    const mass = boat.mass;

    // Initialise the total force applied to the boat (gravity).
    const force: THREE.Vector3 = new THREE.Vector3(0, -mass * G, 0);

    // Initialize the total torque applied to the boat.
    const torque: THREE.Vector3 = new THREE.Vector3();

    // Initialize the center of buoyancy accumulator.
    const buoyancyCenter: THREE.Vector3 = new THREE.Vector3();

    // Compute the attenuation factor for the water velocity based on the wave peak frequency.
    const attenuation: number = ocean.wp * ocean.wp / G;

    let submergedVolume: number = 0;
    let buoyancyWeight: number = 0;

    // Iterate over each triangle of the boat's hull to compute forces and torques.
    for (const triangle of boat.hulls) {

        // Position of the triangle's center in the boat's local coordinate system.
        const localPosition: THREE.Vector3 = triangle.c.clone().applyQuaternion(body.q);
        const worldPosition: THREE.Vector3 = localPosition.clone().add(body.p);

        // Normal vector of the triangle in world coordinates.
        const normal: THREE.Vector3 = triangle.n.clone().applyQuaternion(body.q);

        // Sample the water surface at the triangle's world position to get height and velocity.
        const water: WaterSample = waterSampler(ocean, chop, worldPosition.x, worldPosition.z);

        // Compute the depth of the triangle's center below the water surface.
        const depth: number = water.h - worldPosition.y;

        // If the triangle is above the water surface, skip to the next triangle.
        if (depth <= 0) {
            continue;
        }

        // Contribution du triangle au volume immergé.
        submergedVolume -= triangle.A * depth * normal.y;

        // Accumulate the center of buoyancy from the faces oriented downward.
        if (normal.y < 0) {
            const weight: number = -triangle.A * depth * normal.y;
            buoyancyCenter.addScaledVector(worldPosition, weight);
            buoyancyWeight += weight;
        }

        // Velocity of the water at the triangle's position, attenuated by depth.
        const waterVelocity: THREE.Vector3 = new THREE.Vector3(water.vx, water.vy, water.vz)
            .multiplyScalar(Math.exp(-attenuation * depth));

        // Velocity of the triangle relative to the water.
        const relativeVelocity: THREE.Vector3 = body.v.clone()
            .add(new THREE.Vector3().crossVectors(body.w, localPosition))
            .sub(waterVelocity);

        const speed: number = relativeVelocity.length();

        // Compute the drag force only if the triangle is moving relative to the water.
        if (speed > 1e-3) {

            // Surface effective du triangle face à l'écoulement.
            const projectedArea: number = triangle.A * Math.max(normal.dot(relativeVelocity) / speed, 0);

            // Drag force due to the relative motion of the triangle through the water.
            const dragForce: THREE.Vector3 = relativeVelocity.multiplyScalar(
                -0.5 * CD * RHO * projectedArea * speed
            );

            // Add the drag force to the total force acting on the boat.
            force.add(dragForce);

            // Add the torque produced by this force.
            torque.add(
                new THREE.Vector3().crossVectors(localPosition, dragForce)
            );
        }
    }

    //  Apply the buoyancy force if there is any submerged volume.
    if (buoyancyWeight > 0 && submergedVolume > 0) {

        const buoyancyForce: THREE.Vector3 = new THREE.Vector3(0, RHO * G * submergedVolume, 0);

        force.add(buoyancyForce);

        // Center of buoyancy.
        const centerOfBuoyancy: THREE.Vector3 = buoyancyCenter
            .divideScalar(buoyancyWeight)
            .sub(body.p);

        torque.add(new THREE.Vector3().crossVectors(centerOfBuoyancy, buoyancyForce));
    }

    // Propulsion along the boat's local bow direction (local -Z).
    const forward: THREE.Vector3 = new THREE.Vector3(0, 0, -1).applyQuaternion(body.q);
    force.addScaledVector(forward, boat.input.throttle * 100_000);

    // Mild horizontal drag lets the boat coast without pulling it back to the origin.
    force.x -= body.v.x * 1500;
    force.z -= body.v.z * 1500;

    // Stronger angular damping keeps wave impacts from building into excessive pitch/roll.
    torque.addScaledVector(body.w, -120_000);

    // Accelerate the boat based on the total force applied.
    body.v.addScaledVector(force, dt / mass);

    // Limit the boat's speed to prevent unrealistic behavior.
    if (body.v.length() > 25) {
        body.v.setLength(25);
    }

    // Update position based on velocity.
    body.p.addScaledVector(body.v, dt);

    // Convert the torque to the boat's local coordinate system.
    const localTorque: THREE.Vector3 = torque.applyQuaternion(body.q.clone().invert());
    const localW: THREE.Vector3 = body.w.clone().applyQuaternion(body.q.clone().invert());
    const damp = (w: number, c: number) => -c * Math.abs(w) * w;
    localTorque.x += damp(localW.x, 4000);
    localTorque.y += damp(localW.y, 1500);
    localTorque.z += damp(localW.z, 2500);
    localTorque.y += boat.input.rudder * 50000;

    // Apply inertia along each axis.
    localTorque.set(
        localTorque.x / boat.momentsOfInertia[0],
        localTorque.y / boat.momentsOfInertia[1],
        localTorque.z / boat.momentsOfInertia[2]
    );

    // Convert the angular acceleration to the world coordinate system.
    const angularAcceleration: THREE.Vector3 = localTorque.applyQuaternion(body.q);

    // Update the angular velocity.
    body.w.addScaledVector(angularAcceleration, dt);

    // Limit the rotational speed.
    if (body.w.length() > 2.5) {
        body.w.setLength(2.5);
    }

    // Approximation of the quaternion variation over the time step dt.
    const rotationDelta: THREE.Quaternion = new THREE.Quaternion(
        body.w.x * dt / 2,
        body.w.y * dt / 2,
        body.w.z * dt / 2,
        0
    ).multiply(body.q);

    // Update and normalize the orientation.
    body.q.set(
        body.q.x + rotationDelta.x,
        body.q.y + rotationDelta.y,
        body.q.z + rotationDelta.z,
        body.q.w + rotationDelta.w
    ).normalize();

    // Reset the boat in case of invalid position.
    if (!isFinite(body.p.y)) {
        body.p.set(0, 2, 0);
        body.v.set(0, 0, 0);
        body.w.set(0, 0, 0);
        body.q.identity();
    }
}
