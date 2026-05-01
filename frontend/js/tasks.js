const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');
const API = 'http://localhost:5000/api';

if (!token) window.location.href = 'index.html';

document.getElementById('userBadge').textContent =
  user.role === 'admin' ? '👑 Admin' : '👤 Member';

if (user.role === 'admin') {
  document.getElementById('newTaskBtn').style.display = 'block';
}

let allTasks = [];

async function loadTasks() {
  try {
    const res = await fetch(`${API}/tasks`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) { if (res.status === 401) window.location.href = 'index.html'; return; }
    allTasks = data.tasks;
    renderTasks(allTasks);
  } catch (err) { console.error(err); }
}

function renderTasks(tasks) {
  const list = document.getElementById('taskList');
  if (tasks.length === 0) {
    list.innerHTML = `<div class="empty"><span>📭</span>No tasks found.</div>`;
    return;
  }

  list.innerHTML = tasks.map(task => {
    const isOverdue = task.isOverdue;
    const cardClass = isOverdue ? 'overdue' : task.status === 'done' ? 'done' : task.status === 'in-progress' ? 'in-progress' : 'todo';
    const badgeClass = task.status === 'done' ? 'badge-done' : task.status === 'in-progress' ? 'badge-progress' : 'badge-todo';
    const priorityClass = `badge-${task.priority}`;

    return `
      <div class="task-card ${cardClass}">
        <div class="task-info">
          <h4>${task.title} ${isOverdue ? '🚨' : ''}</h4>
          <p>
            📁 ${task.project?.name || 'N/A'} &nbsp;|&nbsp;
            👤 ${task.assignedTo?.name || 'Unassigned'} &nbsp;|&nbsp;
            📅 ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
          </p>
        </div>
        <div class="task-actions">
          <span class="badge ${priorityClass}">${task.priority}</span>
          ${user.role === 'member' ? `
            <select class="status-select" onchange="updateStatus('${task._id}', this.value)">
              <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>Todo</option>
              <option value="in-progress" ${task.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
              <option value="done" ${task.status === 'done' ? 'selected' : ''}>Done</option>
            </select>
          ` : `
            <span class="badge ${badgeClass}">${task.status}</span>
            <select class="status-select" onchange="updateStatus('${task._id}', this.value)">
              <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>Todo</option>
              <option value="in-progress" ${task.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
              <option value="done" ${task.status === 'done' ? 'selected' : ''}>Done</option>
            </select>
            <button class="btn-sm btn-danger" onclick="deleteTask('${task._id}')">Delete</button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function filterTasks(filter, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (filter === 'all') return renderTasks(allTasks);
  if (filter === 'overdue') return renderTasks(allTasks.filter(t => t.isOverdue));
  renderTasks(allTasks.filter(t => t.status === filter));
}

async function updateStatus(id, status) {
  try {
    await fetch(`${API}/tasks/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    });
    loadTasks();
  } catch (err) { console.error(err); }
}

async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  try {
    await fetch(`${API}/tasks/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    loadTasks();
  } catch (err) { console.error(err); }
}

async function openTaskModal() {
  document.getElementById('taskModalOverlay').classList.add('active');

  const [projRes, usersRes] = await Promise.all([
    fetch(`${API}/projects`, { headers: { 'Authorization': `Bearer ${token}` } }),
    fetch(`${API}/projects/users/all`, { headers: { 'Authorization': `Bearer ${token}` } })
  ]);

  const projData = await projRes.json();
  const usersData = await usersRes.json();

  document.getElementById('taskProject').innerHTML =
    projData.projects.map(p => `<option value="${p._id}">${p.name}</option>`).join('');

  document.getElementById('taskAssignee').innerHTML =
    `<option value="">Unassigned</option>` +
    usersData.users.map(u => `<option value="${u._id}">${u.name} (${u.role})</option>`).join('');
}

function closeTaskModal() {
  document.getElementById('taskModalOverlay').classList.remove('active');
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value = '';
  document.getElementById('taskError').style.display = 'none';
}

async function createTask() {
  const title = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDesc').value.trim();
  const projectId = document.getElementById('taskProject').value;
  const assignedTo = document.getElementById('taskAssignee').value;
  const priority = document.getElementById('taskPriority').value;
  const dueDate = document.getElementById('taskDueDate').value;
  const errorDiv = document.getElementById('taskError');

  if (!title) {
    errorDiv.textContent = 'Task title is required';
    errorDiv.style.display = 'block';
    return;
  }

  try {
    const res = await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ title, description, projectId, assignedTo, priority, dueDate })
    });

    const data = await res.json();
    if (!res.ok) {
      errorDiv.textContent = data.message;
      errorDiv.style.display = 'block';
      return;
    }

    closeTaskModal();
    loadTasks();
  } catch (err) {
    errorDiv.textContent = 'Server error';
    errorDiv.style.display = 'block';
  }
}

loadTasks();