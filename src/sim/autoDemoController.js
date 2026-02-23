import * as THREE from "three";
import { AUTO_PHASES } from "./constants.js";

export class AutoDemoController {
  constructor(simulator) {
    this.simulator = simulator;
    this.resetCycleState();
  }

  update(deltaSeconds) {
    const simulator = this.simulator;

    if (this.taskIndex >= simulator.tasks.length) {
      this.handleCompletedCycle(deltaSeconds);
      return;
    }

    const task = simulator.tasks[this.taskIndex];
    this.activateTaskIfNeeded(task);

    this.phaseElapsed += deltaSeconds;
    const phase = AUTO_PHASES[this.phaseIndex];

    switch (phase) {
      case "move_above_pick":
        simulator.gripperTarget = 1;
        this.moveToTaskPosition(task.pickup, 1.35);
        this.advancePhaseWhenReached();
        break;
      case "descend_pick":
        this.moveToTaskPosition(task.pickup, 0.33);
        this.advancePhaseWhenReached(0.45);
        break;
      case "close_gripper":
        this.runCloseGripperPhase(task);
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
        this.runOpenGripperPhase(task);
        break;
      case "retreat":
        simulator.setIKTarget(new THREE.Vector3(0.5, 1.55, 1.1));
        simulator.gripperTarget = 1;
        this.advancePhaseWhenReached(0.4);
        break;
      default:
        break;
    }
  }

  handleCompletedCycle(deltaSeconds) {
    const simulator = this.simulator;

    this.cycleCooldown += deltaSeconds;

    if (!this.cycleCompleteAnnounced) {
      this.cycleCompleteAnnounced = true;
      simulator.log("Auto sequence complete. Resetting pick-and-place cycle.");
    }

    simulator.setIKTarget(new THREE.Vector3(0.8, 1.45, 1.2));
    simulator.gripperTarget = 1;

    if (this.cycleCooldown > 1.6) {
      this.restartTaskCycle();
    }
  }

  activateTaskIfNeeded(task) {
    if (task.status !== "queued") {
      return;
    }

    task.status = "active";
    this.simulator.updateTaskQueue();
    this.simulator.log(`${task.id} engaged: ${task.label}`);
  }

  runCloseGripperPhase(task) {
    const simulator = this.simulator;
    simulator.gripperTarget = 0;

    if (!this.interactionResolved && simulator.gripperOpen < 0.25) {
      this.tryPickTaskCube(task);
      this.interactionResolved = true;
    }

    if (simulator.gripperOpen < 0.08 && this.phaseElapsed > 0.5) {
      this.advancePhase();
    }
  }

  runOpenGripperPhase(task) {
    const simulator = this.simulator;
    simulator.gripperTarget = 1;

    if (!this.interactionResolved && simulator.gripperOpen > 0.72) {
      this.releaseHeldCube(task);
      this.interactionResolved = true;
    }

    if (simulator.gripperOpen > 0.94 && this.phaseElapsed > 0.5) {
      this.advancePhase();
    }
  }

  moveToTaskPosition(position, height) {
    this.simulator.setIKTarget(new THREE.Vector3(position.x, height, position.z));
  }

  advancePhaseWhenReached(minPhaseTime = 0.32) {
    if (this.phaseElapsed < minPhaseTime) {
      return;
    }

    const simulator = this.simulator;
    const reached = simulator.currentAngles.every(
      (angle, index) => Math.abs(simulator.targetAngles[index] - angle) < 0.045,
    );

    if (reached) {
      this.advancePhase();
    }
  }

  advancePhase() {
    this.phaseIndex += 1;
    this.phaseElapsed = 0;
    this.interactionResolved = false;

    if (this.phaseIndex >= AUTO_PHASES.length) {
      this.finishCurrentTask();
    }
  }

  finishCurrentTask() {
    const simulator = this.simulator;
    const task = simulator.tasks[this.taskIndex];
    task.status = "done";
    simulator.log(`${task.id} completed.`);
    this.taskIndex += 1;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.interactionResolved = false;
    simulator.updateTaskQueue();
  }

  restartTaskCycle() {
    const simulator = this.simulator;

    simulator.cubes.forEach((cube) => {
      if (simulator.holdingCube && simulator.holdingCube.id === cube.id) {
        simulator.scene.attach(cube.mesh);
        simulator.holdingCube = null;
      }

      cube.mesh.position.copy(cube.home);
      cube.mesh.rotation.set(0, 0, 0);
      cube.placed = false;
    });

    simulator.tasks.forEach((task) => {
      task.status = "queued";
    });

    this.resetCycleState();
    simulator.updateTaskQueue();
    simulator.log("Task queue reloaded.");
  }

  tryPickTaskCube(task) {
    const simulator = this.simulator;
    const cube = simulator.cubes[task.cubeIndex];

    if (!cube || cube.placed || simulator.holdingCube) {
      simulator.log("Grip close command issued with no available cube.", "warn");
      return;
    }

    const gripperPosition = simulator.getEndEffectorPosition();
    const cubePosition = cube.mesh.getWorldPosition(new THREE.Vector3());

    if (gripperPosition.distanceTo(cubePosition) < 0.42) {
      simulator.gripperMount.attach(cube.mesh);
      cube.mesh.position.set(0.34, 0, 0);
      cube.mesh.rotation.set(0, 0, 0);
      simulator.holdingCube = cube;
      simulator.log(`Gripper secured ${cube.id}.`);
    } else {
      simulator.log(`Grip alignment offset detected on ${cube.id}.`, "warn");
    }
  }

  releaseHeldCube(task) {
    const simulator = this.simulator;

    if (!simulator.holdingCube) {
      simulator.log("Open gripper command executed without held object.", "warn");
      return;
    }

    simulator.scene.attach(simulator.holdingCube.mesh);
    simulator.holdingCube.mesh.position.set(task.drop.x, 0.17, task.drop.z);
    simulator.holdingCube.mesh.rotation.set(0, 0, 0);
    simulator.holdingCube.placed = true;
    simulator.log(`${simulator.holdingCube.id} placed at target zone.`);
    simulator.holdingCube = null;
  }

  getProgress(totalTasks) {
    if (totalTasks === 0) {
      return 0;
    }

    if (this.taskIndex >= totalTasks) {
      return 1;
    }

    const phaseFraction = this.phaseIndex / AUTO_PHASES.length;
    return Math.max(0, Math.min(1, (this.taskIndex + phaseFraction) / totalTasks));
  }

  resetCycleState() {
    this.taskIndex = 0;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.interactionResolved = false;
    this.cycleCooldown = 0;
    this.cycleCompleteAnnounced = false;
  }
}
