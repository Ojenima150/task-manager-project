const socket = io();

// Add new task
socket.on("taskAdded", (task) => {
  const list = document.getElementById("taskList");
  const li = document.createElement("li");
  li.dataset.id = task.id;
  li.innerHTML = `
    <form action="/update/${task.id}" method="POST">
      <input type="text" name="title" value="${task.title}" />
      <button type="submit">Update</button>
    </form>
    <form action="/delete/${task.id}" method="POST">
      <button>Delete</button>
    </form>`;
  list.appendChild(li);
});

// Delete task
socket.on("taskDeleted", (id) => {
  const item = document.querySelector(`[data-id='${id}']`);
  if (item) item.remove();
});

// Drag and Drop ordering
new Sortable(document.getElementById("taskList"), {
  animation: 150,
  onEnd: async () => {
    const items = Array.from(document.querySelectorAll("#taskList li"));
    const order = items.map((li, i) => ({
      id: li.dataset.id,
      order: i + 1,
    }));

    await fetch("/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order }),
    });
  },
});
