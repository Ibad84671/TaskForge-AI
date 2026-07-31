import { apiGet, apiPost, apiPut, apiDelete, ApiError } from './api.js';
import { signOut, getCurrentUsername, isAuthenticated } from './auth.js';
import { API_CONFIG } from './config.js';

const el = {
  taskList: document.getElementById('task-list'),
  taskForm: document.getElementById('task-form'),
  taskInput: document.getElementById('task-input'),
  emptyState: document.getElementById('empty-state'),
  errorBanner: document.getElementById('error-banner'),
  userLabel: document.getElementById('user-label'),
  logoutButton: document.getElementById('logout-button'),
  taskCount: document.getElementById('task-count'),
  taskListStatus: document.getElementById('task-list-status'),
};

let cachedTasks = [];

function showError(message) {
  if (!el.errorBanner) return;
  el.errorBanner.textContent = message;
  el.errorBanner.hidden = false;
}

function clearError() {
  if (!el.errorBanner) return;
  el.errorBanner.hidden = true;
  el.errorBanner.textContent = '';
}

function formatTimestamp(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function renderTaskCard(task) {
  const card = document.createElement('li');
  card.className = 'task-card' + (task.completed ? ' task-card--done' : '');
  card.dataset.taskId = task.taskId;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'task-toggle';
  toggle.setAttribute('aria-label', task.completed ? 'Mark as not done' : 'Mark as done');
  toggle.setAttribute('aria-pressed', String(Boolean(task.completed)));
  toggle.addEventListener('click', () => toggleTask(task));

  const body = document.createElement('div');
  body.className = 'task-body';

  const title = document.createElement('p');
  title.className = 'task-title';
  title.textContent = task.title;

  const meta = document.createElement('p');
  meta.className = 'task-meta';
  meta.textContent = formatTimestamp(task.createdAt);

  body.append(title, meta);

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'task-delete';
  del.setAttribute('aria-label', Delete "\");
  del.textContent = '\u00D7';
  del.addEventListener('click', () => deleteTask(task));

  card.append(toggle, body, del);
  return card;
}

function renderTasks(tasks) {
  el.taskList.innerHTML = '';

  if (tasks.length === 0) {
    el.emptyState.hidden = false;
  } else {
    el.emptyState.hidden = true;
    const sorted = [...tasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const fragment = document.createDocumentFragment();
    sorted.forEach((task) => fragment.appendChild(renderTaskCard(task)));
    el.taskList.appendChild(fragment);
  }

  if (el.taskCount) {
    const open = tasks.filter((t) => !t.completed).length;
    el.taskCount.textContent = tasks.length === 0 ? 'No tasks' : \ open \u00B7 \ total;
  }
}

async function loadTasks() {
  clearError();
  if (el.taskListStatus) el.taskListStatus.textContent = 'Loading tasks\u2026';
  try {
    const tasks = await apiGet(API_CONFIG.endpoints.tasks);
    cachedTasks = Array.isArray(tasks) ? tasks : [];
    renderTasks(cachedTasks);
  } catch (err) {
    showError(err instanceof ApiError ? err.message : 'Could not load your tasks. Please refresh the page.');
  } finally {
    if (el.taskListStatus) el.taskListStatus.textContent = '';
  }
}

async function createTask(title) {
  clearError();
  try {
    const newTask = await apiPost(API_CONFIG.endpoints.tasks, { title });
    cachedTasks = [newTask, ...cachedTasks];
    renderTasks(cachedTasks);
  } catch (err) {
    showError(err instanceof ApiError ? err.message : 'Could not create the task. Please try again.');
  }
}

async function toggleTask(task) {
  clearError();
  const previous = cachedTasks;
  cachedTasks = cachedTasks.map((t) => (t.taskId === task.taskId ? { ...t, completed: !t.completed } : t));
  renderTasks(cachedTasks);
  try {
    await apiPut(\/\, { completed: !task.completed });
  } catch (err) {
    cachedTasks = previous;
    renderTasks(cachedTasks);
    showError(err instanceof ApiError ? err.message : 'Could not update that task.');
  }
}

async function deleteTask(task) {
  clearError();
  const previous = cachedTasks;
  cachedTasks = cachedTasks.filter((t) => t.taskId !== task.taskId);
  renderTasks(cachedTasks);
  try {
    await apiDelete(\/\);
  } catch (err) {
    cachedTasks = previous;
    renderTasks(cachedTasks);
    showError(err instanceof ApiError ? err.model || err.message : 'Could not delete that task.');
  }
}

async function handleLogout() {
  if (el.logoutButton) el.logoutButton.disabled = true;
  try {
    await signOut();
  } finally {
    window.location.href = 'login.html';
  }
}

function init() {
  if (!isAuthenticated()) {
    window.location.href = 'login.html';
    return;
  }
  if (el.userLabel) el.userLabel.textContent = getCurrentUsername() || '';

  el.taskForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = el.taskInput.value.trim();
    if (!title) return;
    createTask(title);
    el.taskInput.value = '';
    el.taskInput.focus();
  });

  el.logoutButton?.addEventListener('click', handleLogout);

  loadTasks();
}

document.addEventListener('DOMContentLoaded', init);
