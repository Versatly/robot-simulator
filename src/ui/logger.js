export class Logger {
    constructor(container) {
        this.container = container;
    }

    log(message) {
        const item = document.createElement('li');
        item.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
        this.container.appendChild(item);
        this.container.scrollTop = this.container.scrollHeight;
    }

    clear() {
        this.container.innerHTML = '';
    }
}