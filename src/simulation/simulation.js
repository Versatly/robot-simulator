import * as THREE from 'three';

export class Simulation {
    constructor(robot, scene) {
        this.robot = robot;
        this.scene = scene;
        this.cubes = scene.cubes.children;
        this.taskQueue = [];
        this.activeTask = null;
        this.time = 0;
        this.isRunning = false;

        this.heldObject = null;
        this.jointVelocities = [0, 0, 0];
        this.lastJointAngles = this.robot.getJointAngles();
    }

    play() {
        this.isRunning = true;
    }


    pause() {
        this.isRunning = false;
    }

    reset() {
        this.isRunning = false;
        this.taskQueue = [];
        this.activeTask = null;
        this.time = 0;
        // Reset robot to initial state
        this.robot.setJointAngle(0, 0);
        this.robot.setJointAngle(1, 0);
        this.robot.setJointAngle(2, 0);
        this.robot.openGripper();
    }
    
    forwardKinematics(angles) {
        // In this three.js setup, forward kinematics is implicitly handled
        // by the parent-child relationships of the Object3D's.
        // To get the world position of the end effector, we can use:
        return this.robot.getEndEffectorPosition();
    }

    update(deltaTime) {
        if (!this.isRunning) return;

        this.time += deltaTime;

        if (this.activeTask) {
            const isDone = this.activeTask.update(deltaTime);
            if (isDone) {
                this.activeTask = null;
            }
        } else if (this.taskQueue.length > 0) {
            this.activeTask = this.taskQueue.shift();
            this.activeTask.start();
        }

        if (this.heldObject) {
            this.robot.gripper.getWorldPosition(this.heldObject.position);
        }

        const currentJointAngles = this.robot.getJointAngles();
        for (let i = 0; i < currentJointAngles.length; i++) {
            this.jointVelocities[i] = (currentJointAngles[i] - this.lastJointAngles[i]) / deltaTime;
        }
        this.lastJointAngles = currentJointAngles;
    }

    startAutoDemo() {
        this.reset();
        this.play();
        this.taskQueue = [
            this.createMoveTask([-Math.PI/2, Math.PI/4, Math.PI/4], 2),
            this.createGripperTask(false, 0.5),
            this.createPickTask(2),
            this.createMoveTask([Math.PI/2, Math.PI/4, Math.PI/4], 2),
            this.createPlaceTask(new THREE.Vector3(-1.5, 0.15, 0)),
            this.createGripperTask(true, 0.5),
            this.createMoveTask([0,0,0], 2)
        ];
    }
    
    detectCollision() {
        const gripperPosition = this.robot.getEndEffectorPosition();
        for (const cube of this.cubes) {
            if (gripperPosition.distanceTo(cube.position) < 0.3) {
                return cube;
            }
        }
        return null;
    }

    createMoveTask(targetAngles, duration) {
        let elapsedTime = 0;
        const startAngles = this.robot.getJointAngles();
        return {
            start: () => { console.log('Starting move task'); },
            update: (dt) => {
                elapsedTime += dt;
                const progress = Math.min(elapsedTime / duration, 1);
                for (let i = 0; i < targetAngles.length; i++) {
                    const angle = THREE.MathUtils.lerp(startAngles[i], targetAngles[i], progress);
                    this.robot.setJointAngle(i, angle);
                }
                return progress >= 1;
            }
        };
    }
    
    createGripperTask(open, duration) {
        return {
            start: () => {
                console.log(`Starting gripper task: ${open ? 'open' : 'close'}`);
                if (open) this.robot.openGripper();
                else this.robot.closeGripper();
            },
            update: (dt) => {
                return true; 
            }
        };
    }

    createPickTask() {
        return {
            start: () => {
                console.log('Starting pick task');
                const target = this.detectCollision();
                if (target) {
                    this.heldObject = target;
                    //this.scene.remove(target);
                }
            },
            update: () => true,
        };
    }
    
    createPlaceTask(position) {
        return {
            start: () => {
                console.log('Starting place task');
                if (this.heldObject) {
                    this.heldObject.position.copy(position);
                    this.heldObject = null;
                }
            },
            update: () => true,
        };
    }
}