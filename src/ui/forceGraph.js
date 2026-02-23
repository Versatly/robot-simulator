const ORANGE = "#ff6b35";
const GRID = "rgba(103, 111, 136, 0.35)";
const BACKGROUND = "#111421";

export class ForceGraph {
  constructor(canvas, maxPoints = 140) {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to acquire 2D canvas context for force graph.");
    }

    this.canvas = canvas;
    this.context = context;
    this.maxPoints = maxPoints;
    this.samples = new Array(this.maxPoints).fill(0);
  }

  pushSample(forceValue) {
    this.samples.push(forceValue);
    if (this.samples.length > this.maxPoints) {
      this.samples.shift();
    }

    this.draw();
  }

  draw() {
    const { width, height } = this.canvas;
    const ctx = this.context;

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, width, height);

    const horizontalGridCount = 5;
    const verticalGridCount = 10;

    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;

    for (let index = 0; index <= horizontalGridCount; index += 1) {
      const y = (index / horizontalGridCount) * height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    for (let index = 0; index <= verticalGridCount; index += 1) {
      const x = (index / verticalGridCount) * width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const maxForce = 100;
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();

    this.samples.forEach((sample, index) => {
      const x = (index / (this.maxPoints - 1)) * width;
      const normalized = Math.max(0, Math.min(maxForce, sample)) / maxForce;
      const y = height - normalized * (height - 10) - 5;

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();

    const latestSample = this.samples[this.samples.length - 1] ?? 0;
    ctx.fillStyle = "#f3f5ff";
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`GRIP FORCE ${latestSample.toFixed(1)} N`, 10, 16);
  }
}
