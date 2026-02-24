export class Graph {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.data = new Array(100).fill(0);
        this.resize();
        window.addEventListener('resize', this.resize.bind(this));
        this.draw();
    }

    resize() {
        this.canvas.width = this.canvas.parentElement.clientWidth;
        this.canvas.height = this.canvas.parentElement.clientHeight;
    }

    update(force) {
        // For now, force is a simulated value
        const newDataPoint = Math.random() * 0.5 + (force ? 0.5 : 0);
        this.data.push(newDataPoint);
        if (this.data.length > 100) {
            this.data.shift();
        }
        this.draw();
    }

    draw() {
        const { ctx, canvas, data } = this;
        const { width, height } = canvas;

        // Clear canvas
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, width, height);

        // Draw grid
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        for (let i = 0; i < width; i += 20) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, height);
            ctx.stroke();
        }
        for (let i = 0; i < height; i += 20) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(width, i);
            ctx.stroke();
        }

        // Draw waveform
        ctx.strokeStyle = '#ff9900';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const sliceWidth = width / (data.length - 1);
        for (let i = 0; i < data.length; i++) {
            const x = i * sliceWidth;
            const y = (1 - data[i]) * height;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();
    }
}