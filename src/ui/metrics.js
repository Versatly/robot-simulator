export class Metrics {
    constructor(container) {
        this.container = container;
        this.init();
    }

    init() {
        this.metrics = [];
        for (let i = 0; i < 3; i++) {
            const wrapper = document.createElement('div');
            wrapper.classList.add('metric-wrapper');

            const label = document.createElement('span');
            label.textContent = `J${i + 1} V:`;

            const barWrapper = document.createElement('div');
            barWrapper.classList.add('bar-wrapper');

            const bar = document.createElement('div');
            bar.classList.add('bar');
            bar.style.width = '0%';

            barWrapper.appendChild(bar);
            wrapper.appendChild(label);
            wrapper.appendChild(barWrapper);
            this.container.appendChild(wrapper);

            this.metrics.push(bar);
        }
    }

    update(velocities) {
        velocities.forEach((velocity, i) => {
            const bar = this.metrics[i];
            // Normalize velocity to a percentage. Max velocity can be tuned.
            const normalized = Math.min(Math.abs(velocity) / (Math.PI * 2), 1);
            bar.style.width = `${normalized * 100}%`;
        });
    }
}