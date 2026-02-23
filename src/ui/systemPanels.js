export class SystemLog {
  constructor(listElement, maxEntries = 80) {
    this.listElement = listElement;
    this.maxEntries = maxEntries;
  }

  addEntry(message, level = "info") {
    const timestamp = new Date().toLocaleTimeString("en-GB", {
      hour12: false,
    });
    const item = document.createElement("li");
    item.className = `log-${level}`;
    item.textContent = `[${timestamp}] ${message}`;
    this.listElement.prepend(item);

    while (this.listElement.children.length > this.maxEntries) {
      const last = this.listElement.lastElementChild;
      if (!last) {
        break;
      }
      last.remove();
    }
  }
}

export class TaskQueueView {
  constructor(listElement) {
    this.listElement = listElement;
  }

  render(tasks) {
    this.listElement.textContent = "";

    tasks.forEach((task) => {
      const item = document.createElement("li");
      item.className = `task-${task.status}`;
      item.innerHTML = `
        <span class="task-id">${task.id}</span>
        <span class="task-label">${task.label}</span>
        <strong>${task.status.toUpperCase()}</strong>
      `;
      this.listElement.append(item);
    });
  }
}
