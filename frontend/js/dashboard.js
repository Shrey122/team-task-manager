const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');

if (!token) window.location.href = 'index.html';

document.getElementById('userName').textContent = user.name || 'User';
document.getElementById('userBadge').textContent = 
  (user.role === 'admin' ? '👑 Admin' : '👤 Member');

async function loadDashboard() {
  try {
    const res = await fetch('http://localhost:5000/api/tasks/dashboard', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) window.location.href = 'index.html';
      return;
    }

    const { stats, overdueTasks } = data;

    document.getElementById('totalTasks').textContent = stats.total;
    document.getElementById('inProgressTasks').textContent = stats.inProgress;
    document.getElementById('doneTasks').textContent = stats.done;
    document.getElementById('overdueTasks').textContent = stats.overdue;

    const overdueList = document.getElementById('overdueList');

    if (overdueTasks.length === 0) {
      overdueList.innerHTML = `
        <div class="empty">
          <span>✅</span>No overdue tasks!
        </div>`;
      return;
    }

    overdueList.innerHTML = overdueTasks.map(task => `
      <div class="task-card">
        <div>
          <h4>${task.title}</h4>
          <p>
            📁 ${task.project?.name || 'N/A'} &nbsp;|&nbsp;
            👤 ${task.assignedTo?.name || 'Unassigned'} &nbsp;|&nbsp;
            📅 Due: ${new Date(task.dueDate).toLocaleDateString()}
          </p>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <span class="badge badge-red">Overdue</span>
          <span class="badge badge-yellow">${task.priority}</span>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

loadDashboard();