import * as THREE from "three";
import { BASE_HEIGHT, LINK_1_LENGTH, LINK_2_LENGTH } from "./constants.js";

export function buildRobot(scene) {
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: "#8e97ab",
    roughness: 0.45,
    metalness: 0.82,
  });
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: "#ff6b35",
    roughness: 0.35,
    metalness: 0.75,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({
    color: "#262b3d",
    roughness: 0.55,
    metalness: 0.52,
  });

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.72, 0.9, 40),
    darkMaterial,
  );
  pedestal.position.y = 0.45;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  scene.add(pedestal);

  const pedestalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.05, 16, 48),
    accentMaterial,
  );
  pedestalRing.rotation.x = Math.PI * 0.5;
  pedestalRing.position.y = 0.88;
  pedestalRing.castShadow = true;
  scene.add(pedestalRing);

  const yawJoint = new THREE.Group();
  yawJoint.position.y = BASE_HEIGHT;
  scene.add(yawJoint);

  const shoulderHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.4, 28),
    bodyMaterial,
  );
  shoulderHousing.rotation.z = Math.PI * 0.5;
  shoulderHousing.castShadow = true;
  yawJoint.add(shoulderHousing);

  const shoulderJoint = new THREE.Group();
  yawJoint.add(shoulderJoint);

  const upperArm = new THREE.Mesh(
    new THREE.BoxGeometry(LINK_1_LENGTH, 0.26, 0.26),
    bodyMaterial,
  );
  upperArm.position.x = LINK_1_LENGTH * 0.5;
  upperArm.castShadow = true;
  upperArm.receiveShadow = true;
  shoulderJoint.add(upperArm);

  const upperAccent = new THREE.Mesh(
    new THREE.BoxGeometry(LINK_1_LENGTH * 0.7, 0.06, 0.29),
    accentMaterial,
  );
  upperAccent.position.x = LINK_1_LENGTH * 0.45;
  upperAccent.position.y = 0.16;
  upperAccent.castShadow = true;
  shoulderJoint.add(upperAccent);

  const elbowJoint = new THREE.Group();
  elbowJoint.position.x = LINK_1_LENGTH;
  shoulderJoint.add(elbowJoint);

  const elbowHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.32, 24),
    bodyMaterial,
  );
  elbowHousing.rotation.z = Math.PI * 0.5;
  elbowHousing.castShadow = true;
  elbowJoint.add(elbowHousing);

  const forearm = new THREE.Mesh(
    new THREE.BoxGeometry(LINK_2_LENGTH, 0.22, 0.22),
    bodyMaterial,
  );
  forearm.position.x = LINK_2_LENGTH * 0.5;
  forearm.castShadow = true;
  forearm.receiveShadow = true;
  elbowJoint.add(forearm);

  const forearmAccent = new THREE.Mesh(
    new THREE.BoxGeometry(LINK_2_LENGTH * 0.6, 0.05, 0.25),
    accentMaterial,
  );
  forearmAccent.position.x = LINK_2_LENGTH * 0.48;
  forearmAccent.position.y = 0.14;
  forearmAccent.castShadow = true;
  elbowJoint.add(forearmAccent);

  const gripperMount = new THREE.Group();
  gripperMount.position.x = LINK_2_LENGTH;
  elbowJoint.add(gripperMount);

  const gripperBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.22, 0.2),
    darkMaterial,
  );
  gripperBody.position.x = 0.15;
  gripperBody.castShadow = true;
  gripperMount.add(gripperBody);

  const leftFinger = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.065, 0.11),
    accentMaterial,
  );
  leftFinger.position.set(0.32, 0.17, 0);
  leftFinger.castShadow = true;
  gripperMount.add(leftFinger);

  const rightFinger = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.065, 0.11),
    accentMaterial,
  );
  rightFinger.position.set(0.32, -0.17, 0);
  rightFinger.castShadow = true;
  gripperMount.add(rightFinger);

  return {
    yawJoint,
    shoulderJoint,
    elbowJoint,
    gripperMount,
    leftFinger,
    rightFinger,
  };
}
