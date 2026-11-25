
const taskForm = document.getElementById("taskForm");
const taskModal = document.getElementById("taskModal");
const taskList = document.getElementById("taskList");
const taskInput = document.getElementById("taskName");

let tasks = JSON.parse(localStorage.getItem("taskflow_tasks")) || [];
let currentView = "dashboard";
let currentTab = "all";
let editingId = null;

const today = new Date();
today.setHours(0, 0, 0, 0);

const dateString = (date) => {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
};

document.getElementById("currentDate").textContent =
  today.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

function saveTasks() {
  localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function openModal(task = null) {
  editingId = task ? task.id : null;
  taskForm.reset();

  document.getElementById("modalTitle").textContent =
    task ? "Edit Task" : "Create New Task";

  document.getElementById("saveTaskBtn").textContent =
    task ? "Save Changes" : "Create Task";

  if (task) {
    document.getElementById("taskName").value = task.title;
    document.getElementById("taskDescription").value = task.description;
    document.getElementById("taskPriority").value = task.priority;
    document.getElementById("taskDate").value = task.dueDate;
  }

  taskModal.classList.add("show");
  setTimeout(() => taskInput.focus(), 100);
}

function closeModal() {
  taskModal.classList.remove("show");
  editingId = null;
}

document.getElementById("addTaskBtn").addEventListener("click", () => openModal());
document.getElementById("topAdd").addEventListener("click", () => openModal());
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

taskModal.addEventListener("click", (e) => {
  if (e.target === taskModal) closeModal();
});

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const title = document.getElementById("taskName").value.trim();

  if (!title) {
    showToast("Please enter a task name.");
    return;
  }

  const taskData = {
    title,
    description: document.getElementById("taskDescription").value.trim(),
    priority: document.getElementById("taskPriority").value,
    dueDate: document.getElementById("taskDate").value
  };

  if (editingId !== null) {
    tasks = tasks.map(task =>
      task.id === editingId ? { ...task, ...taskData } : task
    );
    showToast("Task updated successfully!");
  } else {
    tasks.unshift({
      id: Date.now(),
      ...taskData,
      completed: false,
      createdAt: new Date().toISOString()
    });
    showToast("New task created!");
  }

  saveTasks();
  closeModal();
  renderTasks();
});

function toggleTask(id) {
  tasks = tasks.map(task =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );

  saveTasks();
  renderTasks();
}

function editTask(id) {
  const task = tasks.find(task => task.id === id);
  if (task) openModal(task);
}

function deleteTask(id) {
  if (!confirm("Are you sure you want to delete this task?")) return;

  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderTasks();
  showToast("Task deleted successfully!");
}

function updateDashboard() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const high = tasks.filter(task =>
    task.priority === "High" && !task.completed
  ).length;

  document.getElementById("totalCount").textContent = total;
  document.getElementById("completedCount").textContent = completed;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("priorityCount").textContent = high;
  document.getElementById("sidebarTotal").textContent = total;

  const percent = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("progressPercent").textContent = percent + "%";
  document.getElementById("progressBar").style.width = percent + "%";

  document.getElementById("progressText").textContent = total
    ? `${completed} of ${total} tasks completed. Keep going!`
    : "Start adding tasks to track your progress.";
}

function getVisibleTasks() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const priority = document.getElementById("filterSelect").value;

  return tasks.filter(task => {
    const matchesSearch =
      task.title.toLowerCase().includes(search) ||
      task.description.toLowerCase().includes(search);

    const matchesPriority =
      priority === "all" || task.priority === priority;

    let matchesView = true;

    if (currentView === "completed") matchesView = task.completed;
    if (currentView === "high") matchesView = task.priority === "High";
    if (currentView === "today") {
      matchesView = !task.completed &&
        task.dueDate === today.toISOString().slice(0, 10);
    }
    if (currentView === "upcoming") {
      matchesView = !task.completed && task.dueDate &&
        new Date(task.dueDate + "T00:00:00") > today;
    }

    if (currentTab === "pending") matchesView = matchesView && !task.completed;
    if (currentTab === "completed") matchesView = matchesView && task.completed;

    return matchesSearch && matchesPriority && matchesView;
  });
}

function renderTasks() {
  updateDashboard();

  const visibleTasks = getVisibleTasks();
  taskList.innerHTML = "";

  if (!visibleTasks.length) {
    taskList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="clipboard-list"></i></div>
        <h3>No tasks found</h3>
        <p>Try another filter or create a new task.</p>
      </div>
    `;
  }

  visibleTasks.forEach(task => {
    const row = document.createElement("div");
    row.className = `task-row ${task.completed ? "is-completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Complete task");
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const details = document.createElement("div");
    details.className = "task-details";

    const title = document.createElement("h4");
    title.textContent = task.title;

    const description = document.createElement("p");
    description.textContent = task.description || "No description";

    if (task.dueDate) {
      description.textContent += ` · Due ${dateString(task.dueDate + "T00:00:00")}`;
    }

    details.append(title, description);

    const priority = document.createElement("span");
    priority.className = `priority ${task.priority}`;
    priority.textContent = task.priority;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.innerHTML = '<i data-lucide="pencil"></i>';
    editButton.title = "Edit task";
    editButton.setAttribute("aria-label", "Edit task");
    editButton.addEventListener("click", () => editTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.innerHTML = '<i data-lucide="trash-2"></i>';
    deleteButton.title = "Delete task";
    deleteButton.setAttribute("aria-label", "Delete task");
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    row.append(checkbox, details, priority, actions);
    taskList.appendChild(row);
  });

  document.getElementById("taskSummary").textContent =
    `Showing ${visibleTasks.length} of ${tasks.length} tasks`;

  if (window.lucide) lucide.createIcons();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    currentView = button.dataset.view;

    const names = {
      dashboard: "Dashboard",
      all: "All Tasks",
      today: "Today",
      upcoming: "Upcoming",
      completed: "Completed",
      high: "High Priority"
    };

    document.getElementById("breadcrumb").textContent = names[currentView];
    document.getElementById("taskHeading").textContent = names[currentView];
    document.getElementById("pageTitle").textContent =
      currentView === "dashboard" ? "Good day! 👋" : names[currentView];

    currentTab = "all";
    document.querySelectorAll(".tab").forEach(tab =>
      tab.classList.toggle("active", tab.dataset.filter === "all")
    );

    renderTasks();
    document.getElementById("sidebar").classList.remove("open");
  });
});

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    currentTab = button.dataset.filter;

    document.querySelectorAll(".tab").forEach(tab =>
      tab.classList.remove("active")
    );

    button.classList.add("active");
    renderTasks();
  });
});

document.getElementById("searchInput").addEventListener("input", renderTasks);
document.getElementById("filterSelect").addEventListener("change", renderTasks);

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.add("open");
});

document.getElementById("closeSidebar").addEventListener("click", () => {
  document.getElementById("sidebar").classList.remove("open");
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeModal();
});

renderTasks();

if (window.lucide) lucide.createIcons();
