/* ═══════════════════════════════════════════════
   dashboard.js — Project List, Filters, CRUD
   ═══════════════════════════════════════════════ */

const Dashboard = (() => {
  let projects = [];
  let currentFilter = 'all';
  let editingProjectId = null;

  function init() {
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderProjects();
      });
    });

    // Add project button(s)
    document.getElementById('add-project-btn').addEventListener('click', openCreateModal);
    document.getElementById('empty-add-btn').addEventListener('click', openCreateModal);

    // Modal controls
    document.getElementById('modal-close-btn').addEventListener('click', closeProjectModal);
    document.getElementById('modal-cancel-btn').addEventListener('click', closeProjectModal);

    // Overlay click to close
    document.getElementById('project-modal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('project-modal')) closeProjectModal();
    });

    // Project form submit
    document.getElementById('project-form').addEventListener('submit', handleProjectSubmit);

    // Delete modal
    document.getElementById('delete-modal-close-btn').addEventListener('click', closeDeleteModal);
    document.getElementById('delete-cancel-btn').addEventListener('click', closeDeleteModal);
    document.getElementById('delete-modal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('delete-modal')) closeDeleteModal();
    });
  }

  // ── Load Projects ──
  async function load() {
    try {
      const data = await App.apiFetch('/projects');
      projects = data.projects || [];
      renderProjects();
      updateStats();
    } catch (err) {
      App.showToast('Failed to load projects.', 'error');
    }
  }

  // ── Render ──
  function renderProjects() {
    const container = document.getElementById('projects-list');
    const emptyState = document.getElementById('empty-state');

    let filtered = projects;
    if (currentFilter !== 'all') {
      filtered = projects.filter(p => p.status === currentFilter);
    }

    if (filtered.length === 0) {
      container.innerHTML = '';
      container.style.display = 'none';
      emptyState.style.display = '';
    } else {
      emptyState.style.display = 'none';
      container.style.display = '';

      container.innerHTML = filtered.map((project, i) => `
        <div class="project-card ${project.status}" style="animation-delay: ${i * 0.06}s">
          <div class="project-card-header">
            <h3>${escapeHtml(project.name)}</h3>
            <div class="project-card-actions">
              <button class="btn btn-icon btn-sm" title="Edit" onclick="Dashboard.openEditModal(${project.id})">
                <i data-lucide="pencil"></i>
              </button>
              <button class="btn btn-icon btn-sm" title="Delete" onclick="Dashboard.confirmDelete(${project.id}, '${escapeHtml(project.name)}')">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
          ${project.description ? `<p class="project-card-desc">${escapeHtml(project.description)}</p>` : ''}
          <div class="project-card-footer">
            <div class="project-meta">
              <span class="status-badge ${project.status}" onclick="Dashboard.toggleStatus(${project.id})" title="Click to toggle">
                <i data-lucide="${project.status === 'completed' ? 'check-circle-2' : 'clock'}"></i>
                ${project.status === 'completed' ? 'Completed' : 'In Progress'}
              </span>
              <span class="project-date">
                <i data-lucide="calendar"></i>
                ${formatDate(project.updated_at || project.created_at)}
              </span>
            </div>
          </div>
        </div>
      `).join('');
    }

    if (window.lucide) lucide.createIcons();
  }

  // ── Stats ──
  function updateStats() {
    const total = projects.length;
    const completed = projects.filter(p => p.status === 'completed').length;
    const incomplete = total - completed;
    const ratio = total > 0 ? Math.round((completed / total) * 100) : 0;

    animateNumber('stat-total-count', total);
    animateNumber('stat-completed-count', completed);
    animateNumber('stat-incomplete-count', incomplete);
    document.getElementById('stat-ratio-count').textContent = ratio + '%';

    // Update analytics charts
    if (window.Analytics) Analytics.update(completed, incomplete, total);
  }

  function animateNumber(id, target) {
    const el = document.getElementById(id);
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const duration = 400;
    const start = performance.now();

    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      el.textContent = Math.round(current + (target - current) * eased);
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // ── Create/Edit Modal ──
  function openCreateModal() {
    editingProjectId = null;
    document.getElementById('modal-title').textContent = 'New Project';
    document.getElementById('modal-submit-btn').innerHTML = '<i data-lucide="plus"></i><span>Create Project</span>';
    document.getElementById('project-id').value = '';
    document.getElementById('project-name').value = '';
    document.getElementById('project-description').value = '';
    document.getElementById('project-form-error').textContent = '';
    document.getElementById('project-modal').style.display = '';
    document.getElementById('project-name').focus();
    if (window.lucide) lucide.createIcons();
  }

  function openEditModal(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    editingProjectId = projectId;
    document.getElementById('modal-title').textContent = 'Edit Project';
    document.getElementById('modal-submit-btn').innerHTML = '<i data-lucide="save"></i><span>Save Changes</span>';
    document.getElementById('project-id').value = projectId;
    document.getElementById('project-name').value = project.name;
    document.getElementById('project-description').value = project.description || '';
    document.getElementById('project-form-error').textContent = '';
    document.getElementById('project-modal').style.display = '';
    document.getElementById('project-name').focus();
    if (window.lucide) lucide.createIcons();
  }

  function closeProjectModal() {
    document.getElementById('project-modal').style.display = 'none';
    editingProjectId = null;
  }

  // ── Submit Create/Edit ──
  async function handleProjectSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('project-form-error');
    errorEl.textContent = '';

    const name = document.getElementById('project-name').value.trim();
    const description = document.getElementById('project-description').value.trim();

    if (!name) {
      errorEl.textContent = 'Project name is required.';
      return;
    }

    const btn = document.getElementById('modal-submit-btn');
    btn.disabled = true;

    try {
      if (editingProjectId) {
        // Update
        await App.apiFetch(`/projects/${editingProjectId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, description }),
        });
        App.showToast('Project updated!');
      } else {
        // Create
        await App.apiFetch('/projects', {
          method: 'POST',
          body: JSON.stringify({ name, description }),
        });
        App.showToast('Project created!');
      }

      closeProjectModal();
      await load();

    } catch (err) {
      errorEl.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  // ── Toggle Status ──
  async function toggleStatus(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    const newStatus = project.status === 'completed' ? 'incomplete' : 'completed';

    try {
      await App.apiFetch(`/projects/${projectId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });

      const label = newStatus === 'completed' ? 'marked as completed' : 'marked as in progress';
      App.showToast(`Project ${label}!`);
      await load();
    } catch (err) {
      App.showToast('Failed to update status.', 'error');
    }
  }

  // ── Delete ──
  let deleteTargetId = null;

  function confirmDelete(projectId, projectName) {
    deleteTargetId = projectId;
    document.getElementById('delete-project-name').textContent = projectName;
    document.getElementById('delete-modal').style.display = '';

    document.getElementById('delete-confirm-btn').onclick = async () => {
      try {
        await App.apiFetch(`/projects/${deleteTargetId}`, { method: 'DELETE' });
        App.showToast('Project deleted.');
        closeDeleteModal();
        await load();
      } catch (err) {
        App.showToast('Failed to delete project.', 'error');
      }
    };
  }

  function closeDeleteModal() {
    document.getElementById('delete-modal').style.display = 'none';
    deleteTargetId = null;
  }

  // ── Helpers ──
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr + (dateStr.includes('Z') || dateStr.includes('+') ? '' : 'Z'));
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / 86400000);

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return days + 'd ago';

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // Auto-init on DOM ready
  document.addEventListener('DOMContentLoaded', init);

  // ── Public API ──
  return {
    load,
    openEditModal,
    toggleStatus,
    confirmDelete,
  };
})();
