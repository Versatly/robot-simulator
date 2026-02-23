const ORANGE = "#ff6b35";
const GRID = "#4a4f65";
const LABEL = "#bcc2d8";

export class GaugeDial {
  constructor(canvas, options = {}) {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to acquire 2D canvas context for gauge dial.");
    }

    this.canvas = canvas;
    this.context = context;
    this.min = options.min ?? -180;
    this.max = options.max ?? 180;
    this.value = options.value ?? 0;
  }

  setValue(value) {
    this.value = Math.max(this.min, Math.min(this.max, value));
    this.draw();
  }

  draw() {
    const { width, height } = this.canvas;
    const centerX = width * 0.5;
    const centerY = height * 0.9;
    const radius = Math.min(width * 0.42, height * 0.8);
    const ctx = this.context;

    ctx.clearRect(0, 0, width, height);

    ctx.lineCap = "round";
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, Math.PI, 0, false);
    ctx.stroke();

    const majorTickCount = 10;
    const minorTickCount = majorTickCount * 2;

    for (let tickIndex = 0; tickIndex <= minorTickCount; tickIndex += 1) {
      const angle = Math.PI - (tickIndex / minorTickCount) * Math.PI;
      const isMajor = tickIndex % 2 === 0;
      const outer = radius + (isMajor ? 1 : 0);
      const inner = radius - (isMajor ? 12 : 6);

      ctx.strokeStyle = isMajor ? "#6f7690" : "#535870";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(
        centerX + Math.cos(angle) * outer,
        centerY + Math.sin(angle) * outer,
      );
      ctx.lineTo(
        centerX + Math.cos(angle) * inner,
        centerY + Math.sin(angle) * inner,
      );
      ctx.stroke();
    }

    for (let tickIndex = 0; tickIndex <= majorTickCount; tickIndex += 1) {
      const labelValue = this.min + ((this.max - this.min) / majorTickCount) * tickIndex;
      const angle = Math.PI - (tickIndex / majorTickCount) * Math.PI;
      const labelRadius = radius - 26;

      ctx.fillStyle = LABEL;
      ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        Math.round(labelValue).toString(),
        centerX + Math.cos(angle) * labelRadius,
        centerY + Math.sin(angle) * labelRadius,
      );
    }

    const normalized = (this.value - this.min) / (this.max - this.min);
    const needleAngle = Math.PI - normalized * Math.PI;

    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + Math.cos(needleAngle) * (radius - 15),
      centerY + Math.sin(needleAngle) * (radius - 15),
    );
    ctx.stroke();

    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}
