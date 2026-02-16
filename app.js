const STORAGE_KEY = "flowtrack_v1";

const STATUS = {
  todo: "To Do",
  in_progress: "In Progress",
  blocked: "Blocked",
  done: "Done",
};

const PRIORITY = ["low", "medium", "high", "urgent"];

const state = {
  data: null,
  activeProjectId: null,
  editingTaskId: null,
  search: "",
  filters: {
    assigneeId: "",
    priority: "",
  },
};

const ui = {
  projectList: document.getElementById("projectList"),
  memberList: document.getElementById("memberList"),
  activeProjectTitle: document.getElementById("activeProjectTitle"),
  taskCounter: document.getElementById("taskCounter"),
  board: document.getElementById("board"),
  searchInput: document.getElementById("searchInput"),
  assigneeFilter: document.getElementById("assigneeFilter"),
  priorityFilter: document.getElementById("priorityFilter"),
  newTaskBtn: document.getElementById("newTaskBtn"),
  addProjectBtn: document.getElementById("addProjectBtn"),
  projectDialog: document.getElementById("projectDialog"),
  projectForm: document.getElementById("projectForm"),
  projectName: document.getElementById("projectName"),
  projectColor: document.getElementById("projectColor"),
  taskDialog: document.getElementById("taskDialog"),
  taskForm: document.getElementById("taskForm"),
  taskModalTitle: document.getElementById("taskModalTitle"),
  taskTitle: document.getElementById("taskTitle"),
  taskStatus: document.getElementById("taskStatus"),
  taskAssignee: document.getElementById("taskAssignee"),
  taskPriority: document.getElementById("taskPriority"),
  taskDueDate: document.getElementById("taskDueDate"),
  taskTags: document.getElementById("taskTags"),
  taskDescription: document.getElementById("taskDescription"),
  commentList: document.getElementById("commentList"),
  commentAuthor: document.getElementById("commentAuthor"),
  commentText: document.getElementById("commentText"),
  addCommentBtn: document.getElementById("addCommentBtn"),
  deleteTaskBtn: document.getElementById("deleteTaskBtn"),
};

init();

function init() {
  state.data = loadData();
  if (!state.data.projects.length) {
    seedData();
  }
  state.activeProjectId = state.data.projects[0].id;
  bindEvents();
  renderAll();
}

function seedData() {
  const now = Date.now();
  const project = { id: id(), name: "Product Launch", color: "#ff7a1a", createdAt: now };
  state.data.projects.push(project);
  state.data.tasks.push(
    {
      id: id(),
      projectId: project.id,
      title: "Finalize onboarding flow",
      description: "Review empty states, copy, and QA checklist.",
      status: "in_progress",
      priority: "high",
      assigneeId: state.data.members[1].id,
      dueDate: dateOffset(3),
      tags: ["product", "ux"],
      comments: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: id(),
      projectId: project.id,
      title: "Prepare launch announcement",
      description: "Draft public changelog and social posts.",
      status: "todo",
      priority: "medium",
      assigneeId: state.data.members[0].id,
      dueDate: dateOffset(5),
      tags: ["marketing"],
      comments: [],
      createdAt: now,
      updatedAt: now,
    }
  );
  saveData();
}

function bindEvents() {
  ui.addProjectBtn.addEventListener("click", () => {
    ui.projectName.value = "";
    ui.projectColor.value = "#ff7a1a";
    ui.projectDialog.showModal();
  });

  ui.projectForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = ui.projectName.value.trim();
    if (!name) return;
    const project = { id: id(), name, color: ui.projectColor.value || "#ff7a1a", createdAt: Date.now() };
    state.data.projects.push(project);
    state.activeProjectId = project.id;
    saveData();
    ui.projectDialog.close();
    renderAll();
  });

  ui.newTaskBtn.addEventListener("click", () => openTaskModal());

  ui.searchInput.addEventListener("input", () => {
    state.search = ui.searchInput.value.trim().toLowerCase();
    renderBoard();
  });

  ui.assigneeFilter.addEventListener("change", () => {
    state.filters.assigneeId = ui.assigneeFilter.value;
    renderBoard();
  });

  ui.priorityFilter.addEventListener("change", () => {
    state.filters.priority = ui.priorityFilter.value;
    renderBoard();
  });

  ui.taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    upsertTask();
  });

  ui.addCommentBtn.addEventListener("click", addComment);

  ui.deleteTaskBtn.addEventListener("click", () => {
    if (!state.editingTaskId) return;
    state.data.tasks = state.data.tasks.filter((t) => t.id !== state.editingTaskId);
    saveData();
    ui.taskDialog.close();
    renderAll();
  });
}

function renderAll() {
  renderMembers();
  renderProjects();
  renderFilters();
  renderBoard();
}

function renderMembers() {
  ui.memberList.innerHTML = "";
  ui.taskAssignee.innerHTML = "";
  ui.commentAuthor.innerHTML = "";
  ui.assigneeFilter.innerHTML = `<option value="">All assignees</option>`;

  for (const member of state.data.members) {
    const li = document.createElement("li");
    li.className = "member-item";
    li.innerHTML = `<span class="avatar" style="background:${member.color}">${initials(member.name)}</span>${member.name}`;
    ui.memberList.append(li);

    const opt = document.createElement("option");
    opt.value = member.id;
    opt.textContent = member.name;
    ui.taskAssignee.append(opt.cloneNode(true));
    ui.commentAuthor.append(opt.cloneNode(true));
    ui.assigneeFilter.append(opt);
  }
}

function renderProjects() {
  ui.projectList.innerHTML = "";
  for (const project of state.data.projects) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.className = "project-item";
    if (project.id === state.activeProjectId) {
      btn.classList.add("active");
      btn.style.setProperty("--project-color", project.color);
    }
    btn.innerHTML = `
      <span class="project-swatch" style="background:${project.color}"></span>
      <span>${escapeHtml(project.name)}</span>
    `;
    btn.addEventListener("click", () => {
      state.activeProjectId = project.id;
      renderProjects();
      renderBoard();
    });
    li.append(btn);
    ui.projectList.append(li);
  }
}

function renderFilters() {
  if (!ui.commentAuthor.value && state.data.members[0]) {
    ui.commentAuthor.value = state.data.members[0].id;
  }
}

function getActiveProject() {
  return state.data.projects.find((p) => p.id === state.activeProjectId);
}

function activeTasks() {
  return state.data.tasks.filter((t) => t.projectId === state.activeProjectId);
}

function filteredTasks() {
  return activeTasks().filter((task) => {
    if (state.filters.assigneeId && task.assigneeId !== state.filters.assigneeId) return false;
    if (state.filters.priority && task.priority !== state.filters.priority) return false;
    if (state.search) {
      const blob = `${task.title} ${task.description} ${(task.tags || []).join(" ")}`.toLowerCase();
      if (!blob.includes(state.search)) return false;
    }
    return true;
  });
}

function renderBoard() {
  const project = getActiveProject();
  if (!project) return;

  ui.activeProjectTitle.textContent = project.name;
  ui.taskCounter.textContent = `${activeTasks().length} tasks`;
  ui.board.innerHTML = "";
  const tasks = filteredTasks();

  for (const [statusKey, statusLabel] of Object.entries(STATUS)) {
    const column = document.createElement("section");
    column.className = "column";
    column.dataset.status = statusKey;
    column.innerHTML = `
      <header class="column-header">
        <h3>${statusLabel}</h3>
        <span class="pill">${tasks.filter((t) => t.status === statusKey).length}</span>
      </header>
      <div class="column-body"></div>
    `;

    const body = column.querySelector(".column-body");
    body.addEventListener("dragover", (e) => {
      e.preventDefault();
      body.classList.add("drop-target");
    });
    body.addEventListener("dragleave", () => body.classList.remove("drop-target"));
    body.addEventListener("drop", (e) => {
      e.preventDefault();
      body.classList.remove("drop-target");
      const taskId = e.dataTransfer.getData("text/plain");
      const task = state.data.tasks.find((t) => t.id === taskId);
      if (!task) return;
      task.status = statusKey;
      task.updatedAt = Date.now();
      saveData();
      renderBoard();
    });

    for (const task of tasks.filter((t) => t.status === statusKey)) {
      const card = renderTaskCard(task);
      body.append(card);
    }
    ui.board.append(column);
  }
}

function renderTaskCard(task) {
  const member = state.data.members.find((m) => m.id === task.assigneeId);
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.innerHTML = `
    <p class="task-title">${escapeHtml(task.title)}</p>
    <div class="task-meta">
      <span class="pill priority-${task.priority}">${task.priority}</span>
      ${task.dueDate ? `<span class="pill">Due ${task.dueDate}</span>` : ""}
      ${member ? `<span class="pill">${escapeHtml(member.name)}</span>` : ""}
    </div>
  `;
  card.addEventListener("click", () => openTaskModal(task.id));
  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id);
  });
  return card;
}

function openTaskModal(taskId = null) {
  state.editingTaskId = taskId;
  const task = taskId ? state.data.tasks.find((t) => t.id === taskId) : null;
  ui.taskModalTitle.textContent = task ? "Edit Task" : "New Task";
  ui.deleteTaskBtn.style.display = task ? "inline-flex" : "none";

  ui.taskTitle.value = task?.title || "";
  ui.taskStatus.value = task?.status || "todo";
  ui.taskAssignee.value = task?.assigneeId || state.data.members[0].id;
  ui.taskPriority.value = task?.priority || "medium";
  ui.taskDueDate.value = task?.dueDate || "";
  ui.taskTags.value = task?.tags?.join(", ") || "";
  ui.taskDescription.value = task?.description || "";

  renderComments(task);
  ui.taskDialog.showModal();
}

function renderComments(task) {
  ui.commentList.innerHTML = "";
  if (!task || !task.comments?.length) {
    ui.commentList.innerHTML = `<li class="muted">No comments yet.</li>`;
    return;
  }
  for (const c of task.comments) {
    const member = state.data.members.find((m) => m.id === c.authorId);
    const li = document.createElement("li");
    li.className = "comment";
    li.innerHTML = `
      <strong>${escapeHtml(member?.name || "Unknown")}</strong>
      <span class="muted"> · ${new Date(c.createdAt).toLocaleString()}</span>
      <p>${escapeHtml(c.text)}</p>
    `;
    ui.commentList.append(li);
  }
}

function upsertTask() {
  const payload = {
    title: ui.taskTitle.value.trim(),
    description: ui.taskDescription.value.trim(),
    status: ui.taskStatus.value,
    priority: ui.taskPriority.value,
    assigneeId: ui.taskAssignee.value || "",
    dueDate: ui.taskDueDate.value || "",
    tags: ui.taskTags.value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
  if (!payload.title) return;

  if (state.editingTaskId) {
    const task = state.data.tasks.find((t) => t.id === state.editingTaskId);
    Object.assign(task, payload, { updatedAt: Date.now() });
  } else {
    state.data.tasks.push({
      id: id(),
      projectId: state.activeProjectId,
      comments: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      ...payload,
    });
  }

  saveData();
  ui.taskDialog.close();
  renderAll();
}

function addComment() {
  const text = ui.commentText.value.trim();
  if (!text || !state.editingTaskId) return;
  const task = state.data.tasks.find((t) => t.id === state.editingTaskId);
  if (!task.comments) task.comments = [];
  task.comments.push({
    id: id(),
    authorId: ui.commentAuthor.value,
    text,
    createdAt: Date.now(),
  });
  task.updatedAt = Date.now();
  ui.commentText.value = "";
  saveData();
  renderComments(task);
  renderBoard();
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    projects: [],
    tasks: [],
    members: [
      { id: id(), name: "Alex Rivera", color: "#4a8df8" },
      { id: id(), name: "Jordan Lee", color: "#0f9a74" },
      { id: id(), name: "Sam Patel", color: "#cf5035" },
    ],
  };
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function id() {
  return Math.random().toString(36).slice(2, 10);
}

function initials(name) {
  return name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Guard against invalid priority values from old storage snapshots.
window.addEventListener("DOMContentLoaded", () => {
  let changed = false;
  for (const task of state.data.tasks) {
    if (!PRIORITY.includes(task.priority)) {
      task.priority = "medium";
      changed = true;
    }
  }
  if (changed) {
    saveData();
    renderBoard();
  }
});
