import * as THREE from "three";

export function buildObjects(scene) {
  const cubeGeometry = new THREE.BoxGeometry(0.34, 0.34, 0.34);
  const cubeMaterial = new THREE.MeshStandardMaterial({
    color: "#ff7a45",
    roughness: 0.45,
    metalness: 0.35,
  });
  const sphereGeometry = new THREE.SphereGeometry(0.22, 26, 26);
  const sphereMaterial = new THREE.MeshStandardMaterial({
    color: "#9ea6bc",
    roughness: 0.25,
    metalness: 0.9,
  });

  const cubeHomes = [
    new THREE.Vector3(-2.25, 0.17, -1.5),
    new THREE.Vector3(-1.15, 0.17, -2.1),
    new THREE.Vector3(-2.5, 0.17, -0.35),
  ];
  const dropTargets = [
    new THREE.Vector3(1.95, 0.17, -1.4),
    new THREE.Vector3(2.4, 0.17, 0.2),
    new THREE.Vector3(1.5, 0.17, 1.2),
  ];

  const cubes = cubeHomes.map((homePosition, index) => {
    const mesh = new THREE.Mesh(cubeGeometry, cubeMaterial);
    mesh.position.copy(homePosition);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { cubeId: index };
    scene.add(mesh);

    return {
      id: `CUBE-${index + 1}`,
      home: homePosition.clone(),
      mesh,
      placed: false,
    };
  });

  [
    new THREE.Vector3(-0.6, 0.22, -1.4),
    new THREE.Vector3(-1.1, 0.22, 0.7),
    new THREE.Vector3(0.7, 0.22, -2.2),
    new THREE.Vector3(2, 0.22, -2.2),
  ].forEach((position) => {
    const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
    sphere.position.copy(position);
    sphere.castShadow = true;
    sphere.receiveShadow = true;
    scene.add(sphere);
  });

  dropTargets.forEach((dropTarget) => {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.27, 30),
      new THREE.MeshBasicMaterial({
        color: "#ff6b35",
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    marker.rotation.x = -Math.PI * 0.5;
    marker.position.set(dropTarget.x, 0.015, dropTarget.z);
    scene.add(marker);
  });

  const tasks = cubes.map((cube, index) => ({
    id: `TASK-${String(index + 1).padStart(3, "0")}`,
    label: `PICK ${cube.id} -> ZONE ${index + 1}`,
    cubeIndex: index,
    pickup: cube.home.clone(),
    drop: dropTargets[index].clone(),
    status: "queued",
  }));

  return { cubes, dropTargets, tasks };
}
