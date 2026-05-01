const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');

if (!token) window.location.href = 'index.html';

document.getElementById('userBadge').textContent =
  user.role === 'admin' ? '👑 Admin' : '👤 Member';

if (user.role === 'admin') {
  document.getElementById('newProjectBtn').style.display = 'block';
}

async function loadProjects() {
  try {
    const res = await fetch('http://localhost:5000/api/projects', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) window.location.href = 'index.html';
      return;
    }

    const grid = document.getElementById('projectsGrid');

    if (data.projects.length === 0) {
      grid.innerHTML = `<div class="empty"><span>📁</span>No projects yet.</div>`;
      return;
    }

    grid.innerHTML = data.projects.map(p => `
      <div class="project-card">
        <h3>${p.name}</h3>
        <p>${p.description || 'No description provided.'}</p>
        <div class="members-list">
          ${p.members.map(m => `
            <span class="member-chip">👤 ${m.user?.name || 'Unknown'}</span>
          `).join('')}
        </div>
        ${user.role === 'admin' ? `
        <div class="card-actions">
          <button class="btn-sm btn-outline" 
            onclick="openMemberModal('${p._id}')">+ Add Member</button>
          <button class="btn-sm btn-danger" 
            onclick="deleteProject('${p._id}')">Delete</button>
        </div>` : ''}
      </div>
    `).join('');

  } catch (err) {
    console.error(err);
  }
}

function openModal() {
  document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.getElementById('projectName').value = '';
  document.getElementById('projectDesc').value = '';
  document.getElementById('modalError').style.display = 'none';
}

async function createProject() {
  const name = document.getElementById('projectName').value.trim();
  const description = document.getElementById('projectDesc').value.trim();
  const errorDiv = document.getElementById('modalError');

  if (!name) {
    errorDiv.textContent = 'Project name is required';
    errorDiv.style.display = 'block';
    return;
  }

  try {
    const res = await fetch('http://localhost:5000/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name, description })
    });

    const data = await res.json();

    if (!res.ok) {
      errorDiv.textContent = data.message;
      errorDiv.style.display = 'block';
      return;
    }

    closeModal();
    loadProjects();

  } catch (err) {
    errorDiv.textContent = 'Server error';
    errorDiv.style.display = 'block';
  }
}

async function deleteProject(id) {
  if (!confirm('Are you sure you want to delete this project?')) return;

  try {
    const res = await fetch(`http://localhost:5000/api/projects/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (res.ok) loadProjects();

  } catch (err) {
    console.error(err);
  }
}

function openMemberModal(projectId) {
  document.getElementById('memberProjectId').value = projectId;
  document.getElementById('memberModalOverlay').classList.add('active');
}

function closeMemberModal() {
  document.getElementById('memberModalOverlay').classList.remove('active');
  document.getElementById('memberEmail').value = '';
  document.getElementById('memberError').style.display = 'none';
}

async function addMember() {
  const projectId = document.getElementById('memberProjectId').value;
  const email = document.getElementById('memberEmail').value.trim();
  const role = document.getElementById('memberRole').value;
  const errorDiv = document.getElementById('memberError');

  if (!email) {
    errorDiv.textContent = 'Email is required';
    errorDiv.style.display = 'block';
    return;
  }

  try {
    const res = await fetch(`http://localhost:5000/api/projects/${projectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ email, role })
    });

    const data = await res.json();

    if (!res.ok) {
      errorDiv.textContent = data.message;
      errorDiv.style.display = 'block';
      return;
    }

    closeMemberModal();
    loadProjects();

  } catch (err) {
    errorDiv.textContent = 'Server error';
    errorDiv.style.display = 'block';
  }
}

loadProjects();