import * as THREE from "three";

export function buildEnvironment(scene) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({
      color: "#1a1c2f",
      roughness: 0.95,
      metalness: 0.1,
    }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(16, 32, "#6d748d", "#363b54");
  grid.position.y = 0.002;
  scene.add(grid);

  const hemisphere = new THREE.HemisphereLight("#d8dbf1", "#11131f", 0.4);
  scene.add(hemisphere);

  const keyLight = new THREE.DirectionalLight("#f4f0ff", 0.9);
  keyLight.position.set(5, 7, 4);
  keyLight.castShadow = true;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.mapSize.set(2048, 2048);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight("#44516e", 0.45);
  fillLight.position.set(-3, 4, -2);
  scene.add(fillLight);
}
