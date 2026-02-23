const JOINT_NAMES = ["Joint 1", "Joint 2", "Joint 3"];

export function createDashboardLayout(rootElement) {
  rootElement.innerHTML = `
    <div class="dashboard">
      <header class="top-status-bar panel">
        <div class="status-left">
          <span class="icon" aria-hidden="true">&#129302;</span>
          <span class="brand">ROBOT CORE</span>
          <span class="status-chip connected">
            <span class="status-dot"></span>
            CONNECTED
          </span>
        </div>
        <div class="status-time">
          <div id="clock-time" class="clock-time">00:00:00</div>
          <div id="clock-date" class="clock-date">0000.00.00</div>
        </div>
        <div class="status-metrics">
          <span>SIMULATION: <strong id="simulation-state" class="state-running">RUNNING</strong></span>
          <span>STATUS: <strong id="robot-status" class="state-optimal">OPTIMAL</strong></span>
          <span>SYSTEM LOAD: <strong id="system-load">0%</strong></span>
        </div>
        <div class="status-right">
          <button type="button" class="icon-button" aria-label="Settings">
            <span aria-hidden="true">&#9881;</span>
          </button>
          <button type="button" class="logout-button">Logout</button>
        </div>
      </header>

      <main class="main-grid">
        <aside class="left-panel">
          <section class="panel section">
            <h2>JOINT ANGLES</h2>
            <div class="gauge-grid">
              ${JOINT_NAMES.map(
                (jointName, index) => `
                <article class="gauge-card">
                  <canvas id="gauge-${index + 1}" width="230" height="140"></canvas>
                  <div class="dial-footer">
                    <span>${jointName}</span>
                    <strong id="angle-readout-${index + 1}">0.0°</strong>
                  </div>
                </article>
              `,
              ).join("")}
            </div>
          </section>

          <section class="panel section">
            <h2>FORCE READOUT</h2>
            <canvas id="force-graph" width="300" height="180"></canvas>
          </section>

          <section class="panel section">
            <h2>MANUAL CONTROL</h2>
            <div class="manual-control-grid">
              ${JOINT_NAMES.map(
                (jointName, index) => `
                <label class="slider-row" for="joint-slider-${index + 1}">
                  <span>${jointName}</span>
                  <input id="joint-slider-${index + 1}" type="range" min="0" max="100" step="0.1" value="50" />
                  <strong id="slider-value-${index + 1}">50%</strong>
                </label>
              `,
              ).join("")}
            </div>
            <p class="manual-hint">Moving a slider enables manual mode.</p>
          </section>
        </aside>

        <section class="center-panel panel section">
          <h2>3D SIMULATOR AREA</h2>
          <div id="three-viewport" class="three-viewport"></div>
        </section>

        <aside class="right-panel">
          <section class="panel section">
            <h2>VELOCITY METRICS</h2>
            <div class="velocity-grid">
              ${JOINT_NAMES.map(
                (jointName, index) => `
                <div class="velocity-row">
                  <span>${jointName}</span>
                  <div class="velocity-track">
                    <div id="velocity-bar-${index + 1}" class="velocity-bar"></div>
                  </div>
                  <strong id="velocity-value-${index + 1}">0.0°/s</strong>
                </div>
              `,
              ).join("")}
            </div>
          </section>

          <section class="panel section">
            <h2>SYSTEM LOG</h2>
            <ul id="system-log" class="terminal-log"></ul>
          </section>

          <section class="panel section">
            <h2>TASK QUEUE</h2>
            <ul id="task-queue" class="task-queue"></ul>
          </section>
        </aside>
      </main>

      <footer class="bottom-panel panel">
        <div class="timeline">
          <span>SIMULATION TIMELINE</span>
          <div class="timeline-track">
            <div id="timeline-fill" class="timeline-fill"></div>
          </div>
          <strong id="timeline-percent">0%</strong>
        </div>
        <div class="controls">
          <button id="play-button" type="button">Play</button>
          <button id="pause-button" type="button">Pause</button>
          <button id="reset-button" type="button">Reset</button>
        </div>
      </footer>
    </div>
  `;

  const getElement = (selector) => {
    const element = rootElement.querySelector(selector);
    if (!element) {
      throw new Error(`Missing UI element: ${selector}`);
    }

    return element;
  };

  return {
    clockTime: getElement("#clock-time"),
    clockDate: getElement("#clock-date"),
    simulationState: getElement("#simulation-state"),
    robotStatus: getElement("#robot-status"),
    systemLoad: getElement("#system-load"),
    gauges: [
      getElement("#gauge-1"),
      getElement("#gauge-2"),
      getElement("#gauge-3"),
    ],
    angleReadouts: [
      getElement("#angle-readout-1"),
      getElement("#angle-readout-2"),
      getElement("#angle-readout-3"),
    ],
    forceGraphCanvas: getElement("#force-graph"),
    sliders: [
      getElement("#joint-slider-1"),
      getElement("#joint-slider-2"),
      getElement("#joint-slider-3"),
    ],
    sliderReadouts: [
      getElement("#slider-value-1"),
      getElement("#slider-value-2"),
      getElement("#slider-value-3"),
    ],
    viewport: getElement("#three-viewport"),
    velocityBars: [
      getElement("#velocity-bar-1"),
      getElement("#velocity-bar-2"),
      getElement("#velocity-bar-3"),
    ],
    velocityValues: [
      getElement("#velocity-value-1"),
      getElement("#velocity-value-2"),
      getElement("#velocity-value-3"),
    ],
    systemLog: getElement("#system-log"),
    taskQueue: getElement("#task-queue"),
    timelineFill: getElement("#timeline-fill"),
    timelinePercent: getElement("#timeline-percent"),
    playButton: getElement("#play-button"),
    pauseButton: getElement("#pause-button"),
    resetButton: getElement("#reset-button"),
  };
}
