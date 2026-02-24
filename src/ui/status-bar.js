export class StatusBar {
    constructor(container) {
        this.statusEl = container.querySelector('span:nth-child(1)');
        this.modeEl = container.querySelector('span:nth-child(2)');
        this.timeEl = container.querySelector('span:nth-child(3)');
    }

    update({ status, mode, time }) {
        if (status) {
            this.statusEl.textContent = `STATUS: ${status}`;
        }
        if (mode) {
            this.modeEl.textContent = `MODE: ${mode}`;
        }
        if (time !== undefined) {
            this.timeEl.textContent = `TIME: ${time.toFixed(2)}s`;
        }
    }
}