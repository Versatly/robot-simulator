import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  BASE_HEIGHT,
  DEFAULT_ANGLE_DEGREES,
  DEG2RAD,
  JOINT_LIMITS,
  LINK_1_LENGTH,
  LINK_2_LENGTH,
  RAD2DEG,
} from "./constants.js";
import { buildEnvironment } from "./buildEnvironment.js";
import { buildRobot } from "./buildRobot.js";
import { buildObjects } from "./buildObjects.js";
import { AutoDemoController } from "./autoDemoController.js";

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

    buildEnvironment(this.scene);
    const robotParts = buildRobot(this.scene);
    this.yawJoint = robotParts.yawJoint;
    this.shoulderJoint = robotParts.shoulderJoint;
    this.elbowJoint = robotParts.elbowJoint;
    this.gripperMount = robotParts.gripperMount;
    this.leftFinger = robotParts.leftFinger;
    this.rightFinger = robotParts.rightFinger;

    const objects = buildObjects(this.scene);
    this.cubes = objects.cubes;
    this.dropTargets = objects.dropTargets;
    this.tasks = objects.tasks;

    this.autoDemo = new AutoDemoController(this);

    this.applyJointAnglesToScene();
    this.setupResizeObserver();
    this.updateTaskQueue();
    this.log("Robot arm simulator initialized.");
    this.log("Automated demo mode started.");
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
      this.autoDemo.update(dt);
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

    this.applyJointAnglesToScene();
  }

  applyJointAnglesToScene() {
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
    this.applyJointAnglesToScene();
    this.autoDemo.restartTaskCycle();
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

    return this.autoDemo.getProgress(this.tasks.length);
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
