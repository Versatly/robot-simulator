import './style.css';
import * as THREE from 'three';
import { Robot } from './robot/robot.js';
import { Scene } from './scene/scene.js';
import { Simulation } from './simulation/simulation.js';
import { Sliders } from './ui/sliders.js';
import { Gauges } from './ui/gauges.js';
import { Metrics } from './ui/metrics.js';
import { Graph } from './ui/graph.js';
import { Logger } from './ui/logger.js';
import { StatusBar } from './ui/status-bar.js';
import { TaskQueue } from './ui/task-queue.js';
import { Timeline } from './ui/timeline.js';

class App {
    constructor() {
        this.init();
        this.setupEventListeners();
        this.animate();
    }

    init() {
        // Core components
        this.robot = new Robot();
        this.scene = new Scene(document.getElementById('scene-container'));
        this.scene.add(this.robot.group);
        this.simulation = new Simulation(this.robot, this.scene);
        this.clock = new THREE.Clock();

        // UI components
        this.sliders = new Sliders(document.getElementById('sliders'), this.onSliderChange.bind(this));
        this.gauges = new Gauges(document.getElementById('gauges'));
        this.metrics = new Metrics(document.getElementById('joint-metrics'));
        this.graph = new Graph(document.getElementById('force-graph'));
        this.logger = new Logger(document.getElementById('logger'));
        this.statusBar = new StatusBar(document.getElementById('status-bar'));
        this.taskQueue = new TaskQueue(document.getElementById('task-queue'));
        this.timeline = new Timeline(document.getElementById('timeline'));
        
        this.logger.log('System initialized.');
    }

    setupEventListeners() {
        document.getElementById('auto-demo').addEventListener('click', () => {
            this.simulation.startAutoDemo();
            this.logger.log('Auto-demo started.');
        });

        document.getElementById('play-pause').addEventListener('click', (e) => {
            if (this.simulation.isRunning) {
                this.simulation.pause();
                e.target.textContent = 'PLAY';
                this.logger.log('Simulation paused.');
            } else {
                this.simulation.play();
                e.target.textContent = 'PAUSE';
                this.logger.log('Simulation resumed.');
            }
        });

        document.getElementById('reset').addEventListener('click', () => {
            this.simulation.reset();
            this.logger.log('Simulation reset.');
            this.sliders.update([0, 0, 0]);
        });
    }

    onSliderChange(jointIndex, angle) {
        this.robot.setJointAngle(jointIndex, angle);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        const deltaTime = this.clock.getDelta();
        this.simulation.update(deltaTime);
        
        const jointAngles = this.robot.getJointAngles();
        this.gauges.update(jointAngles);
        this.metrics.update(this.simulation.jointVelocities);
        this.graph.update(this.simulation.heldObject);
        this.sliders.update(jointAngles);
        this.statusBar.update({
            status: this.simulation.isRunning ? 'RUNNING' : 'PAUSED',
            mode: this.simulation.activeTask ? 'AUTO' : 'MANUAL',
            time: this.simulation.time,
        });
        
        this.scene.animate();
    }
}

new App();