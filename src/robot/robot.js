import * as THREE from 'three';

const robotMaterial = new THREE.MeshStandardMaterial({
    color: 0x888888,
    metalness: 0.8,
    roughness: 0.4,
});

export class Robot {
    constructor() {
        this.group = new THREE.Group();

        // Base
        const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.5, 0.2, 32),
            robotMaterial
        );
        base.position.y = 0.1;
        this.group.add(base);

        // Joint 1 (Yaw)
        this.joint1 = new THREE.Object3D();
        this.joint1.position.y = 0.2;
        base.add(this.joint1);

        const arm1 = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 1, 0.2),
            robotMaterial
        );
        arm1.position.y = 0.5;
        this.joint1.add(arm1);

        // Joint 2 (Pitch 1)
        this.joint2 = new THREE.Object3D();
        this.joint2.position.y = 1;
        arm1.add(this.joint2);

        const arm2 = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 1, 0.2),
            robotMaterial
        );
        arm2.position.y = 0.5;
        arm2.rotation.z = Math.PI / 4;
        this.joint2.add(arm2);

        // Joint 3 (Pitch 2)
        this.joint3 = new THREE.Object3D();
        this.joint3.position.y = 1;
        arm2.add(this.joint3);

        const arm3 = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.5, 0.2),
            robotMaterial
        );
        arm3.position.y = 0.25;
        arm3.rotation.z = Math.PI / 4;
        this.joint3.add(arm3);

        // Gripper
        this.gripper = new THREE.Group();
        this.gripper.position.y = 0.5;
        arm3.add(this.gripper);

        const gripperBase = new THREE.Mesh(
            new THREE.BoxGeometry(0.3, 0.1, 0.1),
            robotMaterial
        );
        this.gripper.add(gripperBase);

        this.gripperClaw1 = new THREE.Mesh(
            new THREE.BoxGeometry(0.05, 0.2, 0.05),
            robotMaterial
        );
        this.gripperClaw1.position.set(0.1, 0.15, 0);
        this.gripper.add(this.gripperClaw1);

        this.gripperClaw2 = new THREE.Mesh(
            new THREE.BoxGeometry(0.05, 0.2, 0.05),
            robotMaterial
        );
        this.gripperClaw2.position.set(-0.1, 0.15, 0);
        this.gripper.add(this.gripperClaw2);

        this.joints = [this.joint1, this.joint2, this.joint3];
        this.isGripperOpen = true;

        this.setJointAngle(0, 0);
        this.setJointAngle(1, 0);
        this.setJointAngle(2, 0);
    }

    setJointAngle(jointIndex, angle) {
        if (jointIndex < 0 || jointIndex >= this.joints.length) return;

        const joint = this.joints[jointIndex];
        if (jointIndex === 0) { // Yaw
            joint.rotation.y = angle;
        } else { // Pitch
            joint.rotation.z = angle;
        }
    }

    openGripper() {
        this.gripperClaw1.position.x = 0.15;
        this.gripperClaw2.position.x = -0.15;
        this.isGripperOpen = true;
    }

    closeGripper() {
        this.gripperClaw1.position.x = 0.05;
        this.gripperClaw2.position.x = -0.05;
        this.isGripperOpen = false;
    }

    getEndEffectorPosition() {
        const position = new THREE.Vector3();
        this.gripper.getWorldPosition(position);
        return position;
    }
    
    getJointAngles() {
        return [
            this.joints[0].rotation.y,
            this.joints[1].rotation.z,
            this.joints[2].rotation.z,
        ];
    }
}