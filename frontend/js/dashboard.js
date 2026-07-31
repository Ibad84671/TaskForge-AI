import { isAuthenticated, getCurrentUsername, signOut } from './auth.js';
import { apiRequest } from './api.js';
import { API_CONFIG } from './config.js';

if (!isAuthenticated()) {
  window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', () => {
  const userLabel = document.getElementById('user-label');
  if (userLabel) userLabel.textContent = getCurrentUsername() || 'Authenticated User';

  document.getElementById('logout-button')?.addEventListener('click', async () => {
    await signOut();
    window.location.href = 'login.html';
  });

  loadTasks();

  document.getElementById('task-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('task-input');
    const title = input.value.trim();
    if (!title) return;

    try {
      await apiRequest(API_CONFIG.endpoints.tasks, {
        method: 'POST',
        body: JSON.stringify({ title, completed: false }),
      });
      input.value = '';
      loadTasks();
    } catch (err) {
      showError(err.message);
    }
  });
});

async function loadTasks() {
  const listEl = document.getElementById('task-list');
  const emptyEl = document.getElementById('empty-state');
  const countEl = document.getElementById('task-count');
  if (!listEl) return;

  listEl.innerHTML = '<li style="text-align:center; color:var(--text-muted); padding:1rem;">Loading tasks...</li>';

  try {
    const tasks = await apiRequest(API_CONFIG.endpoints.tasks);
    listEl.innerHTML = '';

    if (!tasks || tasks.length === 0) {
      emptyEl.hidden = false;
      countEl.textContent = '0 tasks';
      return;
    }

    emptyEl.hidden = true;
    countEl.textContent = \\ task\\;

    tasks.forEach((task) => {
      const li = document.createElement('li');
      li.className = \	ask-card \\;
      li.innerHTML = \
        <span class="task-title">\</span>
        <button class="task-delete" title="Delete task">&times;</button>
      \;

      li.querySelector('.task-delete').addEventListener('click', async () => {
        try {
          await apiRequest(\\/\\, { method: 'DELETE' });
          loadTasks();
        } catch (err) {
          showError(err.message);
        }
      });

      listEl.appendChild(li);
    });
  } catch (err) {
    showError(err.message);
  }
}

function showError(msg) {
  const banner = document.getElementById('error-banner');
  if (!banner) return;
  banner.textContent = msg;
  banner.hidden = false;
  setTimeout(() => { banner.hidden = true; }, 5000);
}

function escapeHtml(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
