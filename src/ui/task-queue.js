export class TaskQueue {
    constructor(container) {
        this.container = container;
    }

    update(tasks) {
        this.container.innerHTML = '';
        tasks.forEach(task => {
            const item = document.createElement('li');
            item.textContent = task.constructor.name; // This will be improved
            this.container.appendChild(item);
        });
    }
}