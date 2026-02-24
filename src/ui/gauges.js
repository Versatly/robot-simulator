export class Gauges {
    constructor(container) {
        this.container = container;
        this.gauges = [];
        this.init();
    }

    init() {
        for (let i = 0; i < 3; i++) {
            const canvas = document.createElement('canvas');
            canvas.width = 100;
            canvas.height = 50;
            this.container.appendChild(canvas);
            
            const ctx = canvas.getContext('2d');
            this.gauges.push({ canvas, ctx, value: 0 });
        }
        this.draw();
    }
    
    update(jointAngles) {
        for (let i = 0; i < jointAngles.length; i++) {
            this.gauges[i].value = jointAngles[i];
        }
        this.draw();
    }

    draw() {
        this.gauges.forEach((gauge, i) => {
            const { ctx, canvas, value } = gauge;
            const { width, height } = canvas;
            
            ctx.clearRect(0, 0, width, height);

            // Draw background arc
            ctx.beginPath();
            ctx.arc(width / 2, height, 40, Math.PI, 2 * Math.PI);
            ctx.strokeStyle = '#444';
            ctx.lineWidth = 8;
            ctx.stroke();

            // Draw value arc
            const angle = Math.PI + (value + Math.PI) / (2 * Math.PI) * Math.PI;
            ctx.beginPath();
            ctx.arc(width / 2, height, 40, Math.PI, angle);
            ctx.strokeStyle = '#ff9900';
            ctx.lineWidth = 8;
            ctx.stroke();

            // Draw text
            ctx.fillStyle = '#e0e0e0';
            ctx.font = '12px Orbitron';
            ctx.textAlign = 'center';
            ctx.fillText(`J${i+1}`, width/2, height - 20);
            ctx.fillText(`${Math.round(value * 180 / Math.PI)}°`, width/2, height - 5);
        });
    }
}