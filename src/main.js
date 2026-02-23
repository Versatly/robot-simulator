import "./style.css";
import { createDashboardLayout } from "./ui/createDashboardLayout.js";
import { GaugeDial } from "./ui/gaugeDial.js";
import { ForceGraph } from "./ui/forceGraph.js";
import { SystemLog, TaskQueueView } from "./ui/systemPanels.js";
import { RobotScene } from "./sim/robotScene.js";

const root = document.querySelector("#app");
if (!root) {
  throw new Error("Unable to locate app root element.");
}

const ui = createDashboardLayout(root);
const jointGauges = ui.gauges.map(
  (canvas) =>
    new GaugeDial(canvas, {
      min: -180,
      max: 180,
    }),
);
const forceGraph = new ForceGraph(ui.forceGraphCanvas);
const systemLog = new SystemLog(ui.systemLog);
const taskQueue = new TaskQueueView(ui.taskQueue);

const simulator = new RobotScene({
  container: ui.viewport,
  onLog: (message, level) => systemLog.addEntry(message, level),
  onTaskQueueChange: (tasks) => taskQueue.render(tasks),
});

const jointLimits = simulator.getJointLimits();
const sliderUserControl = [false, false, false];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mapAngleToPercent = (angle, limits) =>
  ((clamp(angle, limits.min, limits.max) - limits.min) / (limits.max - limits.min)) * 100;
const mapPercentToAngle = (percent, limits) =>
  limits.min + (clamp(percent, 0, 100) / 100) * (limits.max - limits.min);

function setupClock() {
  const pad = (value) => String(value).padStart(2, "0");

  const refreshClock = () => {
    const current = new Date();
    ui.clockTime.textContent = `${pad(current.getHours())}:${pad(current.getMinutes())}:${pad(current.getSeconds())}`;
    ui.clockDate.textContent = `${current.getFullYear()}.${pad(current.getMonth() + 1)}.${pad(current.getDate())}`;
  };

  refreshClock();
  window.setInterval(refreshClock, 1000);
}

function setupSliderControls() {
  ui.sliders.forEach((slider, index) => {
    const limits = jointLimits[index];

    const markUserControl = () => {
      sliderUserControl[index] = true;
    };

    const releaseUserControl = () => {
      sliderUserControl[index] = false;
    };

    slider.addEventListener("pointerdown", markUserControl);
    slider.addEventListener("pointerup", releaseUserControl);
    slider.addEventListener("blur", releaseUserControl);

    slider.addEventListener("input", () => {
      markUserControl();
      const sliderPercent = Number(slider.value);
      ui.sliderReadouts[index].textContent = `${sliderPercent.toFixed(1)}%`;
      const angleDegrees = mapPercentToAngle(sliderPercent, limits);
      simulator.setManualJointAngle(index, angleDegrees);
    });
  });

  document.addEventListener("pointerup", () => {
    sliderUserControl.fill(false);
  });
}

function setupButtons() {
  ui.playButton.addEventListener("click", () => {
    simulator.playAuto();
  });

  ui.pauseButton.addEventListener("click", () => {
    simulator.pause();
  });

  ui.resetButton.addEventListener("click", () => {
    simulator.reset();
  });
}

function renderTelemetry(telemetry) {
  telemetry.anglesDegrees.forEach((angle, index) => {
    jointGauges[index].setValue(angle);
    ui.angleReadouts[index].textContent = `${angle.toFixed(1)}°`;

    if (!sliderUserControl[index]) {
      const sliderPercent = mapAngleToPercent(angle, jointLimits[index]);
      ui.sliders[index].value = sliderPercent.toFixed(1);
      ui.sliderReadouts[index].textContent = `${sliderPercent.toFixed(1)}%`;
    }
  });

  telemetry.velocitiesDegrees.forEach((velocity, index) => {
    const normalized = clamp((velocity / 180) * 100, 0, 100);
    ui.velocityBars[index].style.width = `${normalized.toFixed(1)}%`;
    ui.velocityValues[index].textContent = `${velocity.toFixed(1)}°/s`;
  });

  forceGraph.pushSample(telemetry.force);

  const timelinePercent = clamp(telemetry.timelineProgress * 100, 0, 100);
  ui.timelineFill.style.width = `${timelinePercent.toFixed(2)}%`;
  ui.timelinePercent.textContent = `${Math.round(timelinePercent)}%`;

  ui.systemLoad.textContent = `${Math.round(telemetry.systemLoad)}%`;
  ui.simulationState.textContent = telemetry.running ? "RUNNING" : "PAUSED";
  ui.simulationState.classList.toggle("state-paused", !telemetry.running);

  if (telemetry.mode === "manual") {
    ui.robotStatus.textContent = "MANUAL";
    ui.robotStatus.classList.remove("state-optimal");
    ui.robotStatus.classList.add("state-manual");
  } else {
    ui.robotStatus.textContent = "OPTIMAL";
    ui.robotStatus.classList.remove("state-manual");
    ui.robotStatus.classList.add("state-optimal");
  }
}

function runAnimationLoop() {
  let previousTime = performance.now();

  const frame = (now) => {
    const deltaSeconds = (now - previousTime) / 1000;
    previousTime = now;

    simulator.update(deltaSeconds);
    renderTelemetry(simulator.getTelemetry());
    window.requestAnimationFrame(frame);
  };

  window.requestAnimationFrame(frame);
}

setupClock();
setupSliderControls();
setupButtons();
runAnimationLoop();

window.addEventListener("beforeunload", () => {
  simulator.dispose();
});
