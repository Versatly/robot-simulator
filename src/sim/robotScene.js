import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const JOINT_LIMITS = [
  { min: -140, max: 140 },
  { min: -85, max: 115 },
  { min: -130, max: 130 },
];

const AUTO_PHASES = [
  "move_above_pick",
  "descend_pick",
  "close_gripper",
  "lift_pick",
  "move_above_drop",
  "descend_drop",
  "open_gripper",
  "retreat",
];

const LINK_1_LENGTH = 1.7;
const LINK_2_LENGTH = 1.35;
const BASE_HEIGHT = 0.72;

const DEFAULT_ANGLE_DEGREES = [0, 24, -42];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class RobotScene {
  constructor({ container, onLog, onTaskQueueChange }) {
    this.container = container;
    this.onLog = onLog ?? (() => undefined);
    this.onTaskQueueChange = onTaskQueueChange ?? (() => undefined);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#0f1220");
    this.scene.fog = new THREE.Fog("#0f1220", 10, 24);

    this.camera = new THREE.PerspectiveCamera(
      52,
      Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight),
      0.1,
      100,
    );
    this.camera.position.set(4.5, 3.1, 5.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(
      Math.max(1, this.container.clientWidth),
      Math.max(1, this.container.clientHeight),
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.append(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.minDistance = 2.7;
    this.controls.maxDistance = 14;
    this.controls.target.set(0.6, 1, 0);

    this.currentAngles = DEFAULT_ANGLE_DEGREES.map((value) => value * DEG2RAD);
    this.targetAngles = [...this.currentAngles];
    this.jointVelocities = [0, 0, 0];
    this.gripperOpen = 1;
    this.gripperTarget = 1;

    this.mode = "auto";
    this.running = true;
    this.forceValue = 8;
    this.systemLoad = 24;
    this.simulationClock = 0;
    this.holdingCube = null;

    this.autoState = {
      taskIndex: 0,
      phaseIndex: 0,
      phaseElapsed: 0,
      interactionResolved: false,
      cycleCooldown: 0,
      cycleCompleteAnnounced: false,
    };

    this.setupEnvironment();
    this.setupRobot();
    this.setupObjects();
    this.setupResizeObserver();

    this.updateTaskQueue();
    this.log("Robot arm simulator initialized.");
    this.log("Automated demo mode started.");
  }

  setupEnvironment() {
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
    this.scene.add(floor);

    const grid = new THREE.GridHelper(16, 32, "#6d748d", "#363b54");
    grid.position.y = 0.002;
    this.scene.add(grid);

    const hemisphere = new THREE.HemisphereLight("#d8dbf1", "#11131f", 0.4);
    this.scene.add(hemisphere);

    const keyLight = new THREE.DirectionalLight("#f4f0ff", 0.9);
    keyLight.position.set(5, 7, 4);
    keyLight.castShadow = true;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.mapSize.set(2048, 2048);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#44516e", 0.45);
    fillLight.position.set(-3, 4, -2);
    this.scene.add(fillLight);
  }

  setupRobot() {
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
    this.scene.add(pedestal);

    const pedestalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.05, 16, 48),
      accentMaterial,
    );
    pedestalRing.rotation.x = Math.PI * 0.5;
    pedestalRing.position.y = 0.88;
    pedestalRing.castShadow = true;
    this.scene.add(pedestalRing);

    this.yawJoint = new THREE.Group();
    this.yawJoint.position.y = BASE_HEIGHT;
    this.scene.add(this.yawJoint);

    const shoulderHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.4, 28),
      bodyMaterial,
    );
    shoulderHousing.rotation.z = Math.PI * 0.5;
    shoulderHousing.castShadow = true;
    this.yawJoint.add(shoulderHousing);

    this.shoulderJoint = new THREE.Group();
    this.yawJoint.add(this.shoulderJoint);

    const upperArm = new THREE.Mesh(
      new THREE.BoxGeometry(LINK_1_LENGTH, 0.26, 0.26),
      bodyMaterial,
    );
    upperArm.position.x = LINK_1_LENGTH * 0.5;
    upperArm.castShadow = true;
    upperArm.receiveShadow = true;
    this.shoulderJoint.add(upperArm);

    const upperAccent = new THREE.Mesh(
      new THREE.BoxGeometry(LINK_1_LENGTH * 0.7, 0.06, 0.29),
      accentMaterial,
    );
    upperAccent.position.x = LINK_1_LENGTH * 0.45;
    upperAccent.position.y = 0.16;
    upperAccent.castShadow = true;
    this.shoulderJoint.add(upperAccent);

    this.elbowJoint = new THREE.Group();
    this.elbowJoint.position.x = LINK_1_LENGTH;
    this.shoulderJoint.add(this.elbowJoint);

    const elbowHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.32, 24),
      bodyMaterial,
    );
    elbowHousing.rotation.z = Math.PI * 0.5;
    elbowHousing.castShadow = true;
    this.elbowJoint.add(elbowHousing);

    const forearm = new THREE.Mesh(
      new THREE.BoxGeometry(LINK_2_LENGTH, 0.22, 0.22),
      bodyMaterial,
    );
    forearm.position.x = LINK_2_LENGTH * 0.5;
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    this.elbowJoint.add(forearm);

    const forearmAccent = new THREE.Mesh(
      new THREE.BoxGeometry(LINK_2_LENGTH * 0.6, 0.05, 0.25),
      accentMaterial,
    );
    forearmAccent.position.x = LINK_2_LENGTH * 0.48;
    forearmAccent.position.y = 0.14;
    forearmAccent.castShadow = true;
    this.elbowJoint.add(forearmAccent);

    this.gripperMount = new THREE.Group();
    this.gripperMount.position.x = LINK_2_LENGTH;
    this.elbowJoint.add(this.gripperMount);

    const gripperBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.2),
      darkMaterial,
    );
    gripperBody.position.x = 0.15;
    gripperBody.castShadow = true;
    this.gripperMount.add(gripperBody);

    this.leftFinger = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.065, 0.11),
      accentMaterial,
    );
    this.leftFinger.position.set(0.32, 0.17, 0);
    this.leftFinger.castShadow = true;
    this.gripperMount.add(this.leftFinger);

    this.rightFinger = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.065, 0.11),
      accentMaterial,
    );
    this.rightFinger.position.set(0.32, -0.17, 0);
    this.rightFinger.castShadow = true;
    this.gripperMount.add(this.rightFinger);
  }

  setupObjects() {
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
    this.dropTargets = [
      new THREE.Vector3(1.95, 0.17, -1.4),
      new THREE.Vector3(2.4, 0.17, 0.2),
      new THREE.Vector3(1.5, 0.17, 1.2),
    ];

    this.cubes = cubeHomes.map((homePosition, index) => {
      const mesh = new THREE.Mesh(cubeGeometry, cubeMaterial);
      mesh.position.copy(homePosition);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { cubeId: index };
      this.scene.add(mesh);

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
      this.scene.add(sphere);
    });

    this.dropTargets.forEach((dropTarget) => {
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
      this.scene.add(marker);
    });

    this.tasks = this.cubes.map((cube, index) => ({
      id: `TASK-${String(index + 1).padStart(3, "0")}`,
      label: `PICK ${cube.id} -> ZONE ${index + 1}`,
      cubeIndex: index,
      pickup: cube.home.clone(),
      drop: this.dropTargets[index].clone(),
      status: "queued",
    }));
  }

  setupResizeObserver() {
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  update(deltaSeconds) {
    const dt = clamp(deltaSeconds, 0.001, 0.05);
    this.simulationClock += dt;

    if (this.running && this.mode === "auto") {
      this.updateAutoDemo(dt);
    }

    if (this.running) {
      this.updateJointAngles(dt);
      this.updateGripper(dt);
    }

    this.updateForce(dt);
    this.updateSystemLoad(dt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  updateJointAngles(dt) {
    const smoothing = 1 - Math.exp(-dt * 9.2);

    for (let index = 0; index < this.currentAngles.length; index += 1) {
      const previousAngle = this.currentAngles[index];
      const nextAngle = previousAngle + (this.targetAngles[index] - previousAngle) * smoothing;
      this.currentAngles[index] = nextAngle;
      this.jointVelocities[index] = (nextAngle - previousAngle) / dt;
    }

    this.yawJoint.rotation.y = this.currentAngles[0];
    this.shoulderJoint.rotation.z = this.currentAngles[1];
    this.elbowJoint.rotation.z = this.currentAngles[2];
  }

  updateGripper(dt) {
    const smoothing = 1 - Math.exp(-dt * 14);
    this.gripperOpen += (this.gripperTarget - this.gripperOpen) * smoothing;

    const spread = 0.08 + this.gripperOpen * 0.09;
    this.leftFinger.position.y = spread;
    this.rightFinger.position.y = -spread;
  }

  updateAutoDemo(dt) {
    if (this.autoState.taskIndex >= this.tasks.length) {
      this.autoState.cycleCooldown += dt;

      if (!this.autoState.cycleCompleteAnnounced) {
        this.autoState.cycleCompleteAnnounced = true;
        this.log("Auto sequence complete. Resetting pick-and-place cycle.");
      }

      this.setIKTarget(new THREE.Vector3(0.8, 1.45, 1.2));
      this.gripperTarget = 1;

      if (this.autoState.cycleCooldown > 1.6) {
        this.restartTaskCycle();
      }

      return;
    }

    const task = this.tasks[this.autoState.taskIndex];
    if (task.status === "queued") {
      task.status = "active";
      this.updateTaskQueue();
      this.log(`${task.id} engaged: ${task.label}`);
    }

    this.autoState.phaseElapsed += dt;
    const phase = AUTO_PHASES[this.autoState.phaseIndex];

    switch (phase) {
      case "move_above_pick":
        this.gripperTarget = 1;
        this.moveToTaskPosition(task.pickup, 1.35);
        this.advancePhaseWhenReached();
        break;
      case "descend_pick":
        this.moveToTaskPosition(task.pickup, 0.33);
        this.advancePhaseWhenReached(0.45);
        break;
      case "close_gripper":
        this.gripperTarget = 0;
        if (!this.autoState.interactionResolved && this.gripperOpen < 0.25) {
          this.tryPickTaskCube(task);
          this.autoState.interactionResolved = true;
        }

        if (this.gripperOpen < 0.08 && this.autoState.phaseElapsed > 0.5) {
          this.advancePhase();
        }
        break;
      case "lift_pick":
        this.moveToTaskPosition(task.pickup, 1.4);
        this.advancePhaseWhenReached();
        break;
      case "move_above_drop":
        this.moveToTaskPosition(task.drop, 1.35);
        this.advancePhaseWhenReached();
        break;
      case "descend_drop":
        this.moveToTaskPosition(task.drop, 0.36);
        this.advancePhaseWhenReached(0.45);
        break;
      case "open_gripper":
        this.gripperTarget = 1;
        if (!this.autoState.interactionResolved && this.gripperOpen > 0.72) {
          this.releaseHeldCube(task);
          this.autoState.interactionResolved = true;
        }

        if (this.gripperOpen > 0.94 && this.autoState.phaseElapsed > 0.5) {
          this.advancePhase();
        }
        break;
      case "retreat":
        this.setIKTarget(new THREE.Vector3(0.5, 1.55, 1.1));
        this.gripperTarget = 1;
        this.advancePhaseWhenReached(0.4);
        break;
      default:
        break;
    }
  }

  moveToTaskPosition(position, height) {
    this.setIKTarget(new THREE.Vector3(position.x, height, position.z));
  }

  advancePhaseWhenReached(minPhaseTime = 0.32) {
    if (this.autoState.phaseElapsed < minPhaseTime) {
      return;
    }

    const reached = this.currentAngles.every(
      (angle, index) => Math.abs(this.targetAngles[index] - angle) < 0.045,
    );

    if (reached) {
      this.advancePhase();
    }
  }

  advancePhase() {
    this.autoState.phaseIndex += 1;
    this.autoState.phaseElapsed = 0;
    this.autoState.interactionResolved = false;

    if (this.autoState.phaseIndex >= AUTO_PHASES.length) {
      this.finishCurrentTask();
    }
  }

  finishCurrentTask() {
    const task = this.tasks[this.autoState.taskIndex];
    task.status = "done";
    this.log(`${task.id} completed.`);
    this.autoState.taskIndex += 1;
    this.autoState.phaseIndex = 0;
    this.autoState.phaseElapsed = 0;
    this.autoState.interactionResolved = false;
    this.updateTaskQueue();
  }

  restartTaskCycle() {
    this.cubes.forEach((cube) => {
      if (this.holdingCube && this.holdingCube.id === cube.id) {
        this.scene.attach(cube.mesh);
        this.holdingCube = null;
      }

      cube.mesh.position.copy(cube.home);
      cube.mesh.rotation.set(0, 0, 0);
      cube.placed = false;
    });

    this.tasks.forEach((task) => {
      task.status = "queued";
    });

    this.autoState.taskIndex = 0;
    this.autoState.phaseIndex = 0;
    this.autoState.phaseElapsed = 0;
    this.autoState.interactionResolved = false;
    this.autoState.cycleCooldown = 0;
    this.autoState.cycleCompleteAnnounced = false;
    this.updateTaskQueue();
    this.log("Task queue reloaded.");
  }

  tryPickTaskCube(task) {
    const cube = this.cubes[task.cubeIndex];
    if (!cube || cube.placed || this.holdingCube) {
      this.log("Grip close command issued with no available cube.", "warn");
      return;
    }

    const gripperPosition = this.getEndEffectorPosition();
    const cubePosition = cube.mesh.getWorldPosition(new THREE.Vector3());

    if (gripperPosition.distanceTo(cubePosition) < 0.42) {
      this.gripperMount.attach(cube.mesh);
      cube.mesh.position.set(0.34, 0, 0);
      cube.mesh.rotation.set(0, 0, 0);
      this.holdingCube = cube;
      this.log(`Gripper secured ${cube.id}.`);
    } else {
      this.log(`Grip alignment offset detected on ${cube.id}.`, "warn");
    }
  }

  releaseHeldCube(task) {
    if (!this.holdingCube) {
      this.log("Open gripper command executed without held object.", "warn");
      return;
    }

    this.scene.attach(this.holdingCube.mesh);
    this.holdingCube.mesh.position.set(task.drop.x, 0.17, task.drop.z);
    this.holdingCube.mesh.rotation.set(0, 0, 0);
    this.holdingCube.placed = true;
    this.log(`${this.holdingCube.id} placed at target zone.`);
    this.holdingCube = null;
  }

  setIKTarget(target) {
    const solvedAngles = this.solveIK(target);
    this.targetAngles = solvedAngles.map((angle, index) =>
      this.clampJoint(index, angle),
    );
  }

  solveIK(target) {
    const radial = Math.sqrt(target.x ** 2 + target.z ** 2);
    const yaw = Math.atan2(target.z, target.x);

    let localX = radial;
    let localY = target.y - BASE_HEIGHT;
    const distance = Math.sqrt(localX ** 2 + localY ** 2);
    const maxReach = LINK_1_LENGTH + LINK_2_LENGTH - 0.04;
    const minReach = Math.abs(LINK_1_LENGTH - LINK_2_LENGTH) + 0.08;
    const clampedDistance = clamp(distance, minReach, maxReach);

    if (distance > 0.0001 && Math.abs(distance - clampedDistance) > 0.0001) {
      const scale = clampedDistance / distance;
      localX *= scale;
      localY *= scale;
    }

    const cosineElbow = clamp(
      (localX ** 2 + localY ** 2 - LINK_1_LENGTH ** 2 - LINK_2_LENGTH ** 2) /
        (2 * LINK_1_LENGTH * LINK_2_LENGTH),
      -1,
      1,
    );
    const elbow = -Math.acos(cosineElbow);
    const shoulder =
      Math.atan2(localY, localX) -
      Math.atan2(
        LINK_2_LENGTH * Math.sin(elbow),
        LINK_1_LENGTH + LINK_2_LENGTH * Math.cos(elbow),
      );

    return [yaw, shoulder, elbow];
  }

  clampJoint(index, valueRadians) {
    const limits = JOINT_LIMITS[index];
    const valueDegrees = valueRadians * RAD2DEG;
    return clamp(valueDegrees, limits.min, limits.max) * DEG2RAD;
  }

  setManualJointAngle(index, angleDegrees) {
    if (index < 0 || index >= this.targetAngles.length) {
      return;
    }

    if (this.mode !== "manual") {
      this.mode = "manual";
      this.running = true;
      this.log("Manual mode enabled via slider override.");
    }

    this.targetAngles[index] = this.clampJoint(index, angleDegrees * DEG2RAD);
    this.gripperTarget = 1;
  }

  playAuto() {
    if (this.mode !== "auto") {
      this.mode = "auto";
      this.log("Switched to auto-demo mode.");
    }

    this.running = true;
    this.log("Simulation running.");
  }

  pause() {
    this.running = false;
    this.log("Simulation paused.");
  }

  reset() {
    this.mode = "auto";
    this.running = true;
    this.currentAngles = DEFAULT_ANGLE_DEGREES.map((value) => value * DEG2RAD);
    this.targetAngles = [...this.currentAngles];
    this.jointVelocities = [0, 0, 0];
    this.gripperOpen = 1;
    this.gripperTarget = 1;
    this.forceValue = 8;

    this.yawJoint.rotation.y = this.currentAngles[0];
    this.shoulderJoint.rotation.z = this.currentAngles[1];
    this.elbowJoint.rotation.z = this.currentAngles[2];

    this.restartTaskCycle();
    this.log("Simulation reset.");
  }

  getJointLimits() {
    return JOINT_LIMITS.map((limits) => ({ ...limits }));
  }

  getEndEffectorPosition() {
    return this.gripperMount.getWorldPosition(new THREE.Vector3());
  }

  updateForce(dt) {
    const velocityContribution =
      this.jointVelocities.reduce((acc, velocity) => acc + Math.abs(velocity), 0) * 1.4;
    let targetForce = 6 + velocityContribution * 0.03;

    if (this.gripperTarget < 0.2) {
      targetForce += 18;
    }
    if (this.holdingCube) {
      targetForce = 68 + Math.sin(this.simulationClock * 7) * 6;
    }

    const noise = (Math.random() - 0.5) * 2.3;
    this.forceValue += (targetForce + noise - this.forceValue) * (1 - Math.exp(-dt * 6.4));
    this.forceValue = clamp(this.forceValue, 0, 100);
  }

  updateSystemLoad(dt) {
    const velocityDegrees = this.jointVelocities.map((velocity) => Math.abs(velocity * RAD2DEG));
    const movementLoad = velocityDegrees.reduce((sum, value) => sum + value, 0) * 0.08;
    const modeLoad = this.mode === "auto" ? 15 : 8;
    const holdingLoad = this.holdingCube ? 7 : 0;
    const noise = (Math.random() - 0.5) * 3;
    const targetLoad = clamp(18 + movementLoad + modeLoad + holdingLoad + noise, 3, 97);
    this.systemLoad += (targetLoad - this.systemLoad) * (1 - Math.exp(-dt * 2.5));
  }

  getTimelineProgress() {
    if (this.mode !== "auto") {
      return 0;
    }

    const totalTasks = this.tasks.length;
    if (totalTasks === 0) {
      return 0;
    }

    if (this.autoState.taskIndex >= totalTasks) {
      return 1;
    }

    const phaseFraction = this.autoState.phaseIndex / AUTO_PHASES.length;
    return clamp((this.autoState.taskIndex + phaseFraction) / totalTasks, 0, 1);
  }

  getTelemetry() {
    return {
      mode: this.mode,
      running: this.running,
      anglesDegrees: this.currentAngles.map((angle) => angle * RAD2DEG),
      velocitiesDegrees: this.jointVelocities.map((velocity) => Math.abs(velocity * RAD2DEG)),
      force: this.forceValue,
      systemLoad: this.systemLoad,
      timelineProgress: this.getTimelineProgress(),
    };
  }

  updateTaskQueue() {
    this.onTaskQueueChange(
      this.tasks.map(({ id, label, status }) => ({ id, label, status })),
    );
  }

  log(message, level = "info") {
    this.onLog(message, level);
  }

  dispose() {
    this.resizeObserver?.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
