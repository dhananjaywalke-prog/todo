/* ==========================================
   TodoFlow — Main Application Logic
   ========================================== */

// ============ STATE ============

const state = {
  todos: [],
  clients: [],
  tasks: [],
  statuses: [],
  sheetUrl: localStorage.getItem('todoflow_sheet_url') || '',
  sortField: 'dueDate',
  sortDir: 'asc',
  calendarDate: new Date(),
  calendarView: 'month',
  funnelData: {
    delegated: {},    // { todoId: delegatedTo }
    tomorrow: [],     // [todoId, ...]
    readiness: {},    // { todoId: { ready: bool, infoNeeded: string } }
  },
  editingTodoId: null,
};

// ============ INIT ============

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initModals();
  initFilters();
  initCalendarControls();
  initMasters();
  initFunnel();
  initMobileMenu();

  if (state.sheetUrl) {
    syncData();
  } else {
    loadDemoData();
    renderAll();
    toast('Set your Google Sheet URL in Settings to sync data.', 'info');
  }
});

// ============ NAVIGATION ============

function initNavigation() {
  document.querySelectorAll('.nav-link[data-view]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const viewId = link.dataset.view;
      switchView(viewId);
    });
  });
}

function switchView(viewId) {
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.querySelector(`.nav-link[data-view="${viewId}"]`)?.classList.add('active');

  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${viewId}`)?.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    todos: 'All Todos',
    funnel: 'Daily Planner',
    calendar: 'Calendar',
    masters: 'Manage Lists',
  };
  document.getElementById('pageTitle').textContent = titles[viewId] || '';

  // Close mobile menu
  document.getElementById('sidebar').classList.remove('open');

  // Refresh views
  if (viewId === 'dashboard') renderDashboard();
  if (viewId === 'todos') renderTodoTable();
  if (viewId === 'funnel') initFunnelStep1();
  if (viewId === 'calendar') renderCalendar();
  if (viewId === 'masters') renderMasters();
}

// ============ MOBILE MENU ============

function initMobileMenu() {
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Close sidebar on outside click (mobile)
  document.getElementById('mainContent').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
  });
}

// ============ GOOGLE SHEETS API ============

async function apiGet(action) {
  if (!state.sheetUrl) throw new Error('No Google Sheet URL configured');
  const url = `${state.sheetUrl}?action=${action}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

async function apiPost(payload) {
  if (!state.sheetUrl) throw new Error('No Google Sheet URL configured');
  const res = await fetch(state.sheetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

async function syncData() {
  showLoading(true);
  try {
    const data = await apiGet('getAll');
    state.todos = data.todos || [];
    state.clients = data.clients || [];
    state.tasks = data.tasks || [];
    state.statuses = data.statuses || [];
    saveToLocal();
    renderAll();
    toast('Synced successfully!', 'success');
  } catch (err) {
    console.error('Sync error:', err);
    loadFromLocal();
    renderAll();
    toast('Sync failed. Using local data.', 'error');
  } finally {
    showLoading(false);
  }
}

function showLoading(show) {
  document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
}

// ============ LOCAL STORAGE ============

function saveToLocal() {
  localStorage.setItem('todoflow_todos', JSON.stringify(state.todos));
  localStorage.setItem('todoflow_clients', JSON.stringify(state.clients));
  localStorage.setItem('todoflow_tasks', JSON.stringify(state.tasks));
  localStorage.setItem('todoflow_statuses', JSON.stringify(state.statuses));
}

function loadFromLocal() {
  try {
    state.todos = JSON.parse(localStorage.getItem('todoflow_todos') || '[]');
    state.clients = JSON.parse(localStorage.getItem('todoflow_clients') || '[]');
    state.tasks = JSON.parse(localStorage.getItem('todoflow_tasks') || '[]');
    state.statuses = JSON.parse(localStorage.getItem('todoflow_statuses') || '[]');
  } catch {
    loadDemoData();
  }
}

function loadDemoData() {
  state.statuses = [
    { id: '1', name: 'To Do', color: '#95A5A6', sortOrder: '1' },
    { id: '2', name: 'Priority', color: '#EF4444', sortOrder: '2' },
    { id: '3', name: 'Follow Up', color: '#06B6D4', sortOrder: '3' },
    { id: '4', name: 'Hold', color: '#F59E0B', sortOrder: '4' },
    { id: '5', name: 'Cancel', color: '#6B7280', sortOrder: '5' },
    { id: '6', name: 'Complete', color: '#10B981', sortOrder: '6' },
  ];
  state.clients = [
    { id: 'c1', name: 'Client A', active: 'Yes' },
    { id: 'c2', name: 'Client B', active: 'Yes' },
    { id: 'c3', name: 'Client C', active: 'Yes' },
  ];
  state.tasks = [
    { id: 't1', name: 'Filing', active: 'Yes' },
    { id: 't2', name: 'Audit', active: 'Yes' },
    { id: 't3', name: 'Review', active: 'Yes' },
    { id: 't4', name: 'Meeting', active: 'Yes' },
    { id: 't5', name: 'Compliance', active: 'Yes' },
    { id: 't6', name: 'Documentation', active: 'Yes' },
  ];

  // Sample todos
  const today = new Date();
  const fmt = d => d.toISOString().split('T')[0];
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };

  state.todos = [
    { id: 'd1', client: 'Client A', task: 'Filing', status: 'To Do', dueDate: fmt(addDays(today, -2)), notes: 'Q4 tax filing', assignedTo: '', delegatedTo: '', recurring: 'No', recurringInterval: '', infoNeeded: '', plannedDate: '', createdDate: fmt(today), modifiedDate: fmt(today) },
    { id: 'd2', client: 'Client B', task: 'Audit', status: 'Priority', dueDate: fmt(today), notes: 'Annual audit review', assignedTo: '', delegatedTo: '', recurring: 'No', recurringInterval: '', infoNeeded: '', plannedDate: '', createdDate: fmt(today), modifiedDate: fmt(today) },
    { id: 'd3', client: 'Client A', task: 'Review', status: 'To Do', dueDate: fmt(addDays(today, 3)), notes: 'Monthly account review', assignedTo: '', delegatedTo: '', recurring: 'Yes', recurringInterval: 'monthly', infoNeeded: '', plannedDate: '', createdDate: fmt(today), modifiedDate: fmt(today) },
    { id: 'd4', client: 'Client C', task: 'Meeting', status: 'Follow Up', dueDate: fmt(addDays(today, 1)), notes: 'Follow up on compliance docs', assignedTo: '', delegatedTo: 'John', recurring: 'No', recurringInterval: '', infoNeeded: '', plannedDate: '', createdDate: fmt(today), modifiedDate: fmt(today) },
    { id: 'd5', client: 'Client B', task: 'Compliance', status: 'To Do', dueDate: fmt(addDays(today, 5)), notes: 'Regulatory compliance check', assignedTo: '', delegatedTo: '', recurring: 'No', recurringInterval: '', infoNeeded: '', plannedDate: '', createdDate: fmt(today), modifiedDate: fmt(today) },
    { id: 'd6', client: 'Client C', task: 'Documentation', status: 'Hold', dueDate: '', notes: 'Waiting for client input', assignedTo: '', delegatedTo: '', recurring: 'No', recurringInterval: '', infoNeeded: 'Need client bank statements', plannedDate: '', createdDate: fmt(today), modifiedDate: fmt(today) },
  ];

  saveToLocal();
}

// ============ RENDER ALL ============

function renderAll() {
  renderDashboard();
  renderTodoTable();
  populateFilterDropdowns();
  renderCalendar();
  renderMasters();
}

// ============ DASHBOARD ============

function renderDashboard() {
  const active = state.todos.filter(t => t.status !== 'Cancel');
  const today = new Date().toISOString().split('T')[0];

  const counts = {
    'To Do': 0, 'Priority': 0, 'Follow Up': 0, 'Hold': 0, 'Complete': 0, overdue: 0
  };

  active.forEach(t => {
    if (counts[t.status] !== undefined) counts[t.status]++;
    if (t.dueDate && t.dueDate < today && t.status !== 'Complete' && t.status !== 'Cancel') {
      counts.overdue++;
    }
  });

  document.getElementById('statTodo').textContent = counts['To Do'];
  document.getElementById('statPriority').textContent = counts['Priority'];
  document.getElementById('statFollowup').textContent = counts['Follow Up'];
  document.getElementById('statHold').textContent = counts['Hold'];
  document.getElementById('statComplete').textContent = counts['Complete'];
  document.getElementById('statOverdue').textContent = counts.overdue;

  // Overdue tasks
  const overdue = state.todos.filter(t =>
    t.dueDate && t.dueDate < today && t.status !== 'Complete' && t.status !== 'Cancel'
  ).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  renderMiniList('overdueTasks', overdue, true);

  // Today's priority
  const priority = state.todos.filter(t =>
    t.status === 'Priority' && t.status !== 'Cancel'
  );
  renderMiniList('todayPriority', priority);

  // Due this week
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndStr = weekEnd.toISOString().split('T')[0];
  const thisWeek = state.todos.filter(t =>
    t.dueDate && t.dueDate >= today && t.dueDate <= weekEndStr &&
    t.status !== 'Complete' && t.status !== 'Cancel'
  ).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  renderMiniList('dueThisWeek', thisWeek);
}

function renderMiniList(containerId, items, showOverdue = false) {
  const container = document.getElementById(containerId);
  if (!items.length) {
    container.innerHTML = '<div class="empty-mini">Nothing here.</div>';
    return;
  }

  container.innerHTML = items.map(t => {
    const today = new Date().toISOString().split('T')[0];
    const isOverdue = t.dueDate && t.dueDate < today;
    return `
      <div class="mini-task" data-id="${t.id}" onclick="editTodo('${t.id}')">
        <span class="mini-task-client">${esc(t.client)}</span>
        <span class="mini-task-name">${esc(t.task)}${t.notes ? ' — ' + esc(t.notes.substring(0, 40)) : ''}</span>
        ${t.dueDate ? `<span class="mini-task-due ${isOverdue ? 'overdue' : ''}">${formatDate(t.dueDate)}</span>` : ''}
      </div>
    `;
  }).join('');
}

// ============ TODO TABLE ============

function renderTodoTable() {
  let filtered = getFilteredTodos();

  // Sort
  filtered.sort((a, b) => {
    let va = a[state.sortField] || '';
    let vb = b[state.sortField] || '';
    // Empty dates sort last
    if (state.sortField === 'dueDate') {
      if (!va && vb) return 1;
      if (va && !vb) return -1;
    }
    const cmp = va.localeCompare(vb);
    return state.sortDir === 'asc' ? cmp : -cmp;
  });

  const tbody = document.getElementById('todoTableBody');
  const noTodos = document.getElementById('noTodos');

  if (!filtered.length) {
    tbody.innerHTML = '';
    noTodos.style.display = 'block';
    return;
  }

  noTodos.style.display = 'none';
  const today = new Date().toISOString().split('T')[0];

  tbody.innerHTML = filtered.map(t => {
    const statusClass = statusToClass(t.status);
    const isOverdue = t.dueDate && t.dueDate < today && t.status !== 'Complete' && t.status !== 'Cancel';
    return `
      <tr>
        <td><strong>${esc(t.client)}</strong></td>
        <td>${esc(t.task)}</td>
        <td><span class="status-badge ${statusClass}">${esc(t.status)}</span></td>
        <td class="${isOverdue ? 'due-overdue' : ''}">${t.dueDate ? formatDate(t.dueDate) : '—'}</td>
        <td>${esc(t.assignedTo || t.delegatedTo || '—')}</td>
        <td>${esc(t.notes ? t.notes.substring(0, 50) + (t.notes.length > 50 ? '...' : '') : '—')}</td>
        <td>
          <div class="table-actions">
            <button onclick="editTodo('${t.id}')" title="Edit">&#9998;</button>
            <button onclick="quickStatus('${t.id}')" title="Change Status">&#9679;</button>
            <button class="delete-btn" onclick="deleteTodo('${t.id}')" title="Delete">&#10005;</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // Update sort indicators
  document.querySelectorAll('.todo-table th.sortable').forEach(th => {
    th.classList.remove('sorted-asc', 'sorted-desc');
    if (th.dataset.sort === state.sortField) {
      th.classList.add(state.sortDir === 'asc' ? 'sorted-asc' : 'sorted-desc');
    }
  });
}

function getFilteredTodos() {
  const client = document.getElementById('filterClient')?.value || '';
  const task = document.getElementById('filterTask')?.value || '';
  const status = document.getElementById('filterStatus')?.value || '';
  const assigned = document.getElementById('filterAssigned')?.value || '';
  const search = (document.getElementById('filterSearch')?.value || '').toLowerCase();

  return state.todos.filter(t => {
    if (client && t.client !== client) return false;
    if (task && t.task !== task) return false;
    if (status && t.status !== status) return false;
    if (assigned && t.assignedTo !== assigned && t.delegatedTo !== assigned) return false;
    if (search && !t.notes?.toLowerCase().includes(search) &&
        !t.client?.toLowerCase().includes(search) &&
        !t.task?.toLowerCase().includes(search)) return false;
    return true;
  });
}

function populateFilterDropdowns() {
  const activeClients = state.clients.filter(c => c.active === 'Yes');
  const activeTasks = state.tasks.filter(t => t.active === 'Yes');

  // Filter dropdowns
  fillSelect('filterClient', [{ value: '', label: 'All Clients' }, ...activeClients.map(c => ({ value: c.name, label: c.name }))]);
  fillSelect('filterTask', [{ value: '', label: 'All Tasks' }, ...activeTasks.map(t => ({ value: t.name, label: t.name }))]);
  fillSelect('filterStatus', [
    { value: '', label: 'All Statuses' },
    ...state.statuses.map(s => ({ value: s.name, label: s.name }))
  ]);

  // Assigned filter
  const assignees = [...new Set(state.todos.map(t => t.assignedTo).concat(state.todos.map(t => t.delegatedTo)).filter(Boolean))];
  fillSelect('filterAssigned', [{ value: '', label: 'All Assigned' }, ...assignees.map(a => ({ value: a, label: a }))]);

  // Modal dropdowns
  fillSelect('todoClient', activeClients.map(c => ({ value: c.name, label: c.name })));
  fillSelect('todoTask', activeTasks.map(t => ({ value: t.name, label: t.name })));
  fillSelect('todoStatus', state.statuses.map(s => ({ value: s.name, label: s.name })));
}

function fillSelect(id, options) {
  const select = document.getElementById(id);
  if (!select) return;
  const current = select.value;
  select.innerHTML = options.map(o =>
    `<option value="${esc(o.value)}">${esc(o.label)}</option>`
  ).join('');
  if (current) select.value = current;
}

function initFilters() {
  ['filterClient', 'filterTask', 'filterStatus', 'filterAssigned'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', renderTodoTable);
  });
  document.getElementById('filterSearch')?.addEventListener('input', debounce(renderTodoTable, 200));

  // Sort
  document.querySelectorAll('.todo-table th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      if (state.sortField === th.dataset.sort) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortField = th.dataset.sort;
        state.sortDir = 'asc';
      }
      renderTodoTable();
    });
  });

  // Sync button
  document.getElementById('syncBtn').addEventListener('click', () => {
    if (state.sheetUrl) {
      syncData();
    } else {
      openSettings();
    }
  });
}

// ============ TODO CRUD ============

function initModals() {
  // Add Todo button
  document.getElementById('addTodoBtn').addEventListener('click', () => openTodoModal());

  // Close modal
  document.getElementById('modalClose').addEventListener('click', closeTodoModal);
  document.getElementById('modalCancel').addEventListener('click', closeTodoModal);

  // Save
  document.getElementById('todoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    saveTodo();
  });

  // Recurring toggle
  document.getElementById('todoRecurring').addEventListener('change', (e) => {
    document.getElementById('recurringIntervalGroup').style.display =
      e.target.value === 'Yes' ? 'flex' : 'none';
  });

  // Settings modal
  document.getElementById('settingsBtn').addEventListener('click', (e) => {
    e.preventDefault();
    openSettings();
  });
  document.getElementById('settingsClose').addEventListener('click', closeSettings);
  document.getElementById('settingsCancel').addEventListener('click', closeSettings);
  document.getElementById('settingsSave').addEventListener('click', saveSettings);
  document.getElementById('testConnection').addEventListener('click', testConnection);

  // Delegate modal
  document.getElementById('delegateModalClose').addEventListener('click', () => closeModal('delegateModal'));
  document.getElementById('delegateCancel').addEventListener('click', () => closeModal('delegateModal'));

  // Info modal
  document.getElementById('infoModalClose').addEventListener('click', () => closeModal('infoModal'));
  document.getElementById('infoCancel').addEventListener('click', () => closeModal('infoModal'));

  // Click outside modal to close
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });
}

function openTodoModal(todo = null) {
  state.editingTodoId = todo?.id || null;
  document.getElementById('modalTitle').textContent = todo ? 'Edit Todo' : 'New Todo';

  document.getElementById('todoId').value = todo?.id || '';
  document.getElementById('todoClient').value = todo?.client || state.clients[0]?.name || '';
  document.getElementById('todoTask').value = todo?.task || state.tasks[0]?.name || '';
  document.getElementById('todoStatus').value = todo?.status || 'To Do';
  document.getElementById('todoDueDate').value = todo?.dueDate || '';
  document.getElementById('todoNotes').value = todo?.notes || '';
  document.getElementById('todoAssignedTo').value = todo?.assignedTo || '';
  document.getElementById('todoDelegatedTo').value = todo?.delegatedTo || '';
  document.getElementById('todoRecurring').value = todo?.recurring || 'No';
  document.getElementById('todoRecurringInterval').value = todo?.recurringInterval || 'weekly';

  document.getElementById('recurringIntervalGroup').style.display =
    (todo?.recurring === 'Yes') ? 'flex' : 'none';

  document.getElementById('todoModal').classList.add('open');
}

function closeTodoModal() {
  document.getElementById('todoModal').classList.remove('open');
  state.editingTodoId = null;
}

async function saveTodo() {
  const data = {
    client: document.getElementById('todoClient').value,
    task: document.getElementById('todoTask').value,
    status: document.getElementById('todoStatus').value,
    dueDate: document.getElementById('todoDueDate').value,
    notes: document.getElementById('todoNotes').value,
    assignedTo: document.getElementById('todoAssignedTo').value,
    delegatedTo: document.getElementById('todoDelegatedTo').value,
    recurring: document.getElementById('todoRecurring').value,
    recurringInterval: document.getElementById('todoRecurring').value === 'Yes'
      ? document.getElementById('todoRecurringInterval').value : '',
  };

  const id = document.getElementById('todoId').value;

  if (id) {
    // Update existing
    const idx = state.todos.findIndex(t => t.id === id);
    if (idx !== -1) {
      Object.assign(state.todos[idx], data);
      state.todos[idx].modifiedDate = new Date().toISOString().split('T')[0];
    }

    if (state.sheetUrl) {
      try { await apiPost({ action: 'updateTodo', id, data }); }
      catch (err) { console.error('Update error:', err); }
    }
  } else {
    // New todo
    const newTodo = {
      id: generateId(),
      ...data,
      infoNeeded: '',
      plannedDate: '',
      createdDate: new Date().toISOString().split('T')[0],
      modifiedDate: new Date().toISOString().split('T')[0],
    };
    state.todos.push(newTodo);

    if (state.sheetUrl) {
      try { await apiPost({ action: 'addTodo', data: newTodo }); }
      catch (err) { console.error('Add error:', err); }
    }
  }

  saveToLocal();
  closeTodoModal();
  renderAll();
  toast(id ? 'Todo updated!' : 'Todo created!', 'success');
}

window.editTodo = function(id) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) openTodoModal(todo);
};

window.deleteTodo = async function(id) {
  if (!confirm('Delete this todo?')) return;

  state.todos = state.todos.filter(t => t.id !== id);
  saveToLocal();

  if (state.sheetUrl) {
    try { await apiPost({ action: 'deleteTodo', id }); }
    catch (err) { console.error('Delete error:', err); }
  }

  renderAll();
  toast('Todo deleted.', 'info');
};

window.quickStatus = function(id) {
  const todo = state.todos.find(t => t.id === id);
  if (!todo) return;

  const statusNames = state.statuses.map(s => s.name);
  const currentIdx = statusNames.indexOf(todo.status);
  const nextIdx = (currentIdx + 1) % statusNames.length;
  todo.status = statusNames[nextIdx];
  todo.modifiedDate = new Date().toISOString().split('T')[0];

  saveToLocal();
  if (state.sheetUrl) {
    apiPost({ action: 'updateTodo', id, data: { status: todo.status } }).catch(console.error);
  }
  renderAll();
};

// ============ SETTINGS ============

function openSettings() {
  document.getElementById('sheetUrl').value = state.sheetUrl;
  updateConnectionUI();
  document.getElementById('settingsModal').classList.add('open');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.remove('open');
}

function saveSettings() {
  state.sheetUrl = document.getElementById('sheetUrl').value.trim();
  localStorage.setItem('todoflow_sheet_url', state.sheetUrl);
  closeSettings();
  if (state.sheetUrl) {
    syncData();
  }
  toast('Settings saved!', 'success');
}

async function testConnection() {
  const url = document.getElementById('sheetUrl').value.trim();
  if (!url) {
    toast('Please enter a URL first.', 'error');
    return;
  }

  const statusEl = document.getElementById('connectionStatus');
  statusEl.className = 'connection-status testing';
  statusEl.querySelector('.status-text').textContent = 'Testing...';

  try {
    const res = await fetch(`${url}?action=getAll`);
    const data = await res.json();
    if (data.todos !== undefined) {
      statusEl.className = 'connection-status connected';
      statusEl.querySelector('.status-text').textContent = 'Connected! Found ' +
        (data.todos?.length || 0) + ' todos.';
    } else if (data.error) {
      throw new Error(data.error);
    }
  } catch (err) {
    statusEl.className = 'connection-status disconnected';
    statusEl.querySelector('.status-text').textContent = 'Failed: ' + err.message;
  }
}

function updateConnectionUI() {
  const statusEl = document.getElementById('connectionStatus');
  if (state.sheetUrl) {
    statusEl.className = 'connection-status connected';
    statusEl.querySelector('.status-text').textContent = 'URL configured';
  } else {
    statusEl.className = 'connection-status disconnected';
    statusEl.querySelector('.status-text').textContent = 'Not connected';
  }
}

// ============ DAILY PLANNER (FUNNEL) ============

function initFunnel() {
  document.getElementById('funnelSkip1').addEventListener('click', () => goFunnelStep(2));
  document.getElementById('funnelNext1').addEventListener('click', () => goFunnelStep(2));
  document.getElementById('funnelBack2').addEventListener('click', () => goFunnelStep(1));
  document.getElementById('funnelNext2').addEventListener('click', () => goFunnelStep(3));
  document.getElementById('funnelBack3').addEventListener('click', () => goFunnelStep(2));
  document.getElementById('funnelNext3').addEventListener('click', () => goFunnelStep(4));
  document.getElementById('funnelBack4').addEventListener('click', () => goFunnelStep(3));
  document.getElementById('funnelSave').addEventListener('click', saveFunnelPlan);
}

function initFunnelStep1() {
  // Reset funnel data
  state.funnelData = { delegated: {}, tomorrow: [], readiness: {} };
  goFunnelStep(1);
  renderFunnelStep1();
}

function goFunnelStep(step) {
  for (let i = 1; i <= 4; i++) {
    document.getElementById(`funnel-step-${i}`).classList.toggle('active', i === step);
  }

  // Update progress indicators
  document.querySelectorAll('.funnel-step-indicator').forEach(ind => {
    const s = parseInt(ind.dataset.step);
    const circle = ind.querySelector('.step-circle');
    circle.classList.remove('active', 'done');
    if (s === step) circle.classList.add('active');
    else if (s < step) circle.classList.add('done');
  });

  if (step === 1) renderFunnelStep1();
  if (step === 2) renderFunnelStep2();
  if (step === 3) renderFunnelStep3();
  if (step === 4) renderFunnelStep4();
}

function getOpenTodos() {
  return state.todos.filter(t =>
    t.status === 'To Do' || t.status === 'Priority' || t.status === 'Hold'
  );
}

function renderFunnelStep1() {
  const todos = getOpenTodos();
  const container = document.getElementById('funnelDelegateList');

  if (!todos.length) {
    container.innerHTML = '<div class="empty-mini">No open tasks to plan. Create some todos first!</div>';
    return;
  }

  container.innerHTML = todos.map(t => {
    const delegated = state.funnelData.delegated[t.id];
    return `
      <div class="funnel-task-item ${delegated ? 'selected' : ''}" data-id="${t.id}">
        <div class="funnel-task-info">
          <div class="funnel-task-client">${esc(t.client)}</div>
          <div class="funnel-task-name">${esc(t.task)}${t.notes ? ' — ' + esc(t.notes.substring(0, 50)) : ''}</div>
        </div>
        ${t.dueDate ? `<span class="funnel-task-due">${formatDate(t.dueDate)}</span>` : ''}
        <button class="funnel-task-delegate-btn ${delegated ? 'delegated' : ''}"
          onclick="funnelDelegate('${t.id}')">
          ${delegated ? 'Delegated to ' + esc(delegated) : 'Delegate'}
        </button>
      </div>
    `;
  }).join('');
}

window.funnelDelegate = function(todoId) {
  const todo = state.todos.find(t => t.id === todoId);
  if (!todo) return;

  if (state.funnelData.delegated[todoId]) {
    // Un-delegate
    delete state.funnelData.delegated[todoId];
    renderFunnelStep1();
    return;
  }

  // Show delegate modal
  document.getElementById('delegateTaskInfo').textContent =
    `${todo.client} — ${todo.task}`;
  document.getElementById('delegateTo').value = todo.delegatedTo || '';
  document.getElementById('delegateModal').classList.add('open');

  document.getElementById('delegateConfirm').onclick = () => {
    const person = document.getElementById('delegateTo').value.trim();
    if (person) {
      state.funnelData.delegated[todoId] = person;
    }
    closeModal('delegateModal');
    renderFunnelStep1();
  };
};

function renderFunnelStep2() {
  // Show non-delegated open todos
  const todos = getOpenTodos().filter(t => !state.funnelData.delegated[t.id]);
  const container = document.getElementById('funnelTomorrowList');

  if (!todos.length) {
    container.innerHTML = '<div class="empty-mini">All tasks are delegated! Move to the next step.</div>';
    return;
  }

  container.innerHTML = todos.map(t => {
    const selected = state.funnelData.tomorrow.includes(t.id);
    return `
      <div class="funnel-task-item ${selected ? 'selected' : ''}" data-id="${t.id}"
        onclick="funnelToggleTomorrow('${t.id}')">
        <div class="funnel-checkbox ${selected ? 'checked' : ''}"></div>
        <div class="funnel-task-info">
          <div class="funnel-task-client">${esc(t.client)}</div>
          <div class="funnel-task-name">${esc(t.task)}${t.notes ? ' — ' + esc(t.notes.substring(0, 50)) : ''}</div>
        </div>
        ${t.dueDate ? `<span class="funnel-task-due">${formatDate(t.dueDate)}</span>` : ''}
      </div>
    `;
  }).join('');
}

window.funnelToggleTomorrow = function(todoId) {
  const idx = state.funnelData.tomorrow.indexOf(todoId);
  if (idx === -1) {
    state.funnelData.tomorrow.push(todoId);
  } else {
    state.funnelData.tomorrow.splice(idx, 1);
  }
  renderFunnelStep2();
};

function renderFunnelStep3() {
  const tomorrowTodos = state.funnelData.tomorrow
    .map(id => state.todos.find(t => t.id === id))
    .filter(Boolean);
  const container = document.getElementById('funnelReadyList');

  if (!tomorrowTodos.length) {
    container.innerHTML = '<div class="empty-mini">No tasks planned for tomorrow. Go back and select some.</div>';
    return;
  }

  container.innerHTML = tomorrowTodos.map(t => {
    const readiness = state.funnelData.readiness[t.id] || {};
    const isReady = readiness.ready === true;
    const notReady = readiness.ready === false;

    return `
      <div class="ready-check-item" data-id="${t.id}">
        <div class="ready-check-header">
          <div class="funnel-task-info">
            <div class="funnel-task-client">${esc(t.client)}</div>
            <div class="funnel-task-name">${esc(t.task)}</div>
          </div>
          <div class="ready-check-toggle">
            <button class="ready-toggle-btn ready ${isReady ? 'active' : ''}"
              onclick="funnelSetReady('${t.id}', true)">Ready</button>
            <button class="ready-toggle-btn not-ready ${notReady ? 'active' : ''}"
              onclick="funnelSetReady('${t.id}', false)">Need Info</button>
          </div>
        </div>
        <input type="text" class="info-needed-input ${notReady ? 'visible' : ''}"
          id="info-${t.id}" placeholder="What info do you need?"
          value="${esc(readiness.infoNeeded || t.infoNeeded || '')}"
          onchange="funnelSetInfo('${t.id}', this.value)">
      </div>
    `;
  }).join('');
}

window.funnelSetReady = function(todoId, ready) {
  if (!state.funnelData.readiness[todoId]) {
    state.funnelData.readiness[todoId] = {};
  }
  state.funnelData.readiness[todoId].ready = ready;
  renderFunnelStep3();
};

window.funnelSetInfo = function(todoId, info) {
  if (!state.funnelData.readiness[todoId]) {
    state.funnelData.readiness[todoId] = {};
  }
  state.funnelData.readiness[todoId].infoNeeded = info;
};

function renderFunnelStep4() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  // Priority (ready to go)
  const priorityItems = state.funnelData.tomorrow
    .filter(id => state.funnelData.readiness[id]?.ready === true)
    .map(id => state.todos.find(t => t.id === id))
    .filter(Boolean);

  // Needs info
  const needsInfoItems = state.funnelData.tomorrow
    .filter(id => state.funnelData.readiness[id]?.ready === false)
    .map(id => ({
      todo: state.todos.find(t => t.id === id),
      info: state.funnelData.readiness[id]?.infoNeeded || ''
    }))
    .filter(item => item.todo);

  // Unset readiness (default to priority)
  const unsetItems = state.funnelData.tomorrow
    .filter(id => state.funnelData.readiness[id]?.ready === undefined)
    .map(id => state.todos.find(t => t.id === id))
    .filter(Boolean);
  priorityItems.push(...unsetItems);

  // Delegated
  const delegatedItems = Object.entries(state.funnelData.delegated)
    .map(([id, person]) => ({
      todo: state.todos.find(t => t.id === id),
      person
    }))
    .filter(item => item.todo);

  // Render sections
  renderPlanSection('planPriority', priorityItems.map((t, i) => `
    <div class="plan-item">
      <span class="plan-item-number">${i + 1}</span>
      <span class="plan-item-client">${esc(t.client)}</span>
      <span class="plan-item-task">${esc(t.task)}</span>
    </div>
  `));

  renderPlanSection('planNeedsInfo', needsInfoItems.map((item, i) => `
    <div class="plan-item">
      <span class="plan-item-number">${i + 1}</span>
      <span class="plan-item-client">${esc(item.todo.client)}</span>
      <span class="plan-item-task">${esc(item.todo.task)}</span>
      <span class="plan-item-info">${esc(item.info)}</span>
    </div>
  `));

  renderPlanSection('planDelegated', delegatedItems.map((item, i) => `
    <div class="plan-item">
      <span class="plan-item-number">${i + 1}</span>
      <span class="plan-item-client">${esc(item.todo.client)}</span>
      <span class="plan-item-task">${esc(item.todo.task)}</span>
      <span class="plan-item-delegate">&#8594; ${esc(item.person)}</span>
    </div>
  `));
}

function renderPlanSection(containerId, items) {
  const container = document.getElementById(containerId);
  container.innerHTML = items.length ? items.join('') : '<div class="plan-empty">None</div>';
}

async function saveFunnelPlan() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const updates = [];

  // Update delegated items
  for (const [id, person] of Object.entries(state.funnelData.delegated)) {
    const todo = state.todos.find(t => t.id === id);
    if (todo) {
      todo.status = 'Follow Up';
      todo.delegatedTo = person;
      todo.modifiedDate = new Date().toISOString().split('T')[0];
      updates.push({ id, data: { status: 'Follow Up', delegatedTo: person } });
    }
  }

  // Update priority items (ready)
  for (const id of state.funnelData.tomorrow) {
    const readiness = state.funnelData.readiness[id];
    const todo = state.todos.find(t => t.id === id);
    if (!todo) continue;

    if (readiness?.ready === false) {
      // Needs info — keep as To Do but note the info needed
      todo.infoNeeded = readiness.infoNeeded || '';
      todo.plannedDate = tomorrowStr;
      todo.modifiedDate = new Date().toISOString().split('T')[0];
      updates.push({ id, data: { infoNeeded: todo.infoNeeded, plannedDate: tomorrowStr, status: 'To Do' } });
    } else {
      // Ready — mark as Priority
      todo.status = 'Priority';
      todo.plannedDate = tomorrowStr;
      todo.modifiedDate = new Date().toISOString().split('T')[0];
      updates.push({ id, data: { status: 'Priority', plannedDate: tomorrowStr } });
    }
  }

  saveToLocal();

  // Batch update to Google Sheets
  if (state.sheetUrl && updates.length) {
    try {
      await apiPost({ action: 'batchUpdateTodos', updates });
    } catch (err) {
      console.error('Batch update error:', err);
    }
  }

  renderAll();
  toast(`Plan saved! ${updates.length} tasks updated.`, 'success');
  switchView('dashboard');
}

// ============ CALENDAR ============

function initCalendarControls() {
  document.getElementById('calPrev').addEventListener('click', () => {
    navigateCalendar(-1);
  });
  document.getElementById('calNext').addEventListener('click', () => {
    navigateCalendar(1);
  });
  document.getElementById('calToday').addEventListener('click', () => {
    state.calendarDate = new Date();
    renderCalendar();
  });
  document.getElementById('calViewType').addEventListener('change', (e) => {
    state.calendarView = e.target.value;
    renderCalendar();
  });
}

function navigateCalendar(dir) {
  const d = state.calendarDate;
  if (state.calendarView === 'week') {
    d.setDate(d.getDate() + (dir * 7));
  } else if (state.calendarView === 'month') {
    d.setMonth(d.getMonth() + dir);
  } else {
    d.setFullYear(d.getFullYear() + dir);
  }
  renderCalendar();
}

function renderCalendar() {
  const view = state.calendarView;
  if (view === 'week') renderWeekView();
  else if (view === 'month') renderMonthView();
  else renderYearView();
}

function renderMonthView() {
  const d = state.calendarDate;
  const year = d.getFullYear();
  const month = d.getMonth();

  document.getElementById('calTitle').textContent =
    new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const today = new Date().toISOString().split('T')[0];

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let html = '<div class="cal-header-row">';
  html += days.map(d => `<div class="cal-header-cell">${d}</div>`).join('');
  html += '</div><div class="cal-body">';

  // Previous month padding
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrev - i;
    html += `<div class="cal-cell other-month"><div class="cal-date">${day}</div></div>`;
  }

  // Current month
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === today;
    const tasks = state.todos.filter(t => t.dueDate === dateStr && t.status !== 'Cancel');

    html += `<div class="cal-cell ${isToday ? 'today' : ''}">`;
    html += `<div class="cal-date">${day}</div>`;
    tasks.slice(0, 3).forEach(t => {
      html += `<div class="cal-task cal-${statusToCalClass(t.status)}" onclick="editTodo('${t.id}')">${esc(t.client)} - ${esc(t.task)}</div>`;
    });
    if (tasks.length > 3) {
      html += `<div class="cal-task" style="font-style:italic;">+${tasks.length - 3} more</div>`;
    }
    html += '</div>';
  }

  // Next month padding
  const totalCells = firstDay + daysInMonth;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remaining; i++) {
    html += `<div class="cal-cell other-month"><div class="cal-date">${i}</div></div>`;
  }

  html += '</div>';
  document.getElementById('calendarGrid').innerHTML = html;
}

function renderWeekView() {
  const d = new Date(state.calendarDate);
  const dayOfWeek = d.getDay();
  const weekStart = new Date(d);
  weekStart.setDate(d.getDate() - dayOfWeek);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  document.getElementById('calTitle').textContent =
    `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  const today = new Date().toISOString().split('T')[0];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let html = '';

  for (let i = 0; i < 7; i++) {
    const current = new Date(weekStart);
    current.setDate(weekStart.getDate() + i);
    const dateStr = current.toISOString().split('T')[0];
    const isToday = dateStr === today;
    const tasks = state.todos.filter(t => t.dueDate === dateStr && t.status !== 'Cancel');

    html += `<div class="cal-week-row">`;
    html += `<div class="cal-week-day ${isToday ? 'today-label' : ''}">
      ${days[i]}<br><strong>${current.getDate()}</strong>
    </div>`;
    html += `<div class="cal-week-tasks">`;
    tasks.forEach(t => {
      html += `<div class="cal-task cal-${statusToCalClass(t.status)}" onclick="editTodo('${t.id}')">${esc(t.client)} — ${esc(t.task)}</div>`;
    });
    if (!tasks.length) {
      html += `<div style="color:var(--text-muted);font-size:0.82rem;">No tasks</div>`;
    }
    html += '</div></div>';
  }

  document.getElementById('calendarGrid').innerHTML = html;
}

function renderYearView() {
  const year = state.calendarDate.getFullYear();
  document.getElementById('calTitle').textContent = String(year);

  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  let html = '<div class="cal-year-grid">';
  months.forEach((monthName, monthIdx) => {
    const monthStr = String(monthIdx + 1).padStart(2, '0');
    const prefix = `${year}-${monthStr}`;
    const tasks = state.todos.filter(t => t.dueDate?.startsWith(prefix) && t.status !== 'Cancel');

    const byStatus = {};
    tasks.forEach(t => {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    });

    html += `<div class="cal-year-month">
      <div class="cal-year-month-header">${monthName}</div>
      <div class="cal-year-month-count">
        ${tasks.length === 0 ? '<span style="color:var(--text-muted);">No tasks</span>' :
          Object.entries(byStatus).map(([status, count]) =>
            `<span><span class="status-badge ${statusToClass(status)}">${status}</span> ${count}</span>`
          ).join('')
        }
      </div>
    </div>`;
  });
  html += '</div>';

  document.getElementById('calendarGrid').innerHTML = html;
}

// ============ MANAGE LISTS ============

function initMasters() {
  document.querySelectorAll('.master-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.master-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.master-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`master-${tab.dataset.master}`).classList.add('active');
    });
  });

  document.getElementById('addClientBtn').addEventListener('click', addClient);
  document.getElementById('newClientName').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addClient();
  });

  document.getElementById('addTaskBtn').addEventListener('click', addTask);
  document.getElementById('newTaskName').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
  });
}

async function addClient() {
  const input = document.getElementById('newClientName');
  const name = input.value.trim();
  if (!name) return;

  const newClient = { id: generateId(), name, active: 'Yes' };
  state.clients.push(newClient);
  input.value = '';

  saveToLocal();
  if (state.sheetUrl) {
    try { await apiPost({ action: 'addClient', data: newClient }); }
    catch (err) { console.error(err); }
  }

  renderMasters();
  populateFilterDropdowns();
  toast('Client added!', 'success');
}

async function addTask() {
  const input = document.getElementById('newTaskName');
  const name = input.value.trim();
  if (!name) return;

  const newTask = { id: generateId(), name, active: 'Yes' };
  state.tasks.push(newTask);
  input.value = '';

  saveToLocal();
  if (state.sheetUrl) {
    try { await apiPost({ action: 'addTask', data: newTask }); }
    catch (err) { console.error(err); }
  }

  renderMasters();
  populateFilterDropdowns();
  toast('Task added!', 'success');
}

function renderMasters() {
  // Clients
  const clientsList = document.getElementById('clientsList');
  clientsList.innerHTML = state.clients.map(c => `
    <div class="master-item">
      <span class="master-item-name">${esc(c.name)}</span>
      <span class="master-item-active ${c.active === 'Yes' ? 'yes' : 'no'}">${c.active === 'Yes' ? 'Active' : 'Inactive'}</span>
      <div class="master-item-actions">
        <button onclick="toggleMasterActive('clients', '${c.id}')" title="Toggle active">
          ${c.active === 'Yes' ? '&#10003;' : '&#8634;'}
        </button>
        <button onclick="deleteMaster('clients', '${c.id}')" title="Delete">&#10005;</button>
      </div>
    </div>
  `).join('') || '<div class="empty-mini">No clients yet.</div>';

  // Tasks
  const tasksList = document.getElementById('tasksList');
  tasksList.innerHTML = state.tasks.map(t => `
    <div class="master-item">
      <span class="master-item-name">${esc(t.name)}</span>
      <span class="master-item-active ${t.active === 'Yes' ? 'yes' : 'no'}">${t.active === 'Yes' ? 'Active' : 'Inactive'}</span>
      <div class="master-item-actions">
        <button onclick="toggleMasterActive('tasks', '${t.id}')" title="Toggle active">
          ${t.active === 'Yes' ? '&#10003;' : '&#8634;'}
        </button>
        <button onclick="deleteMaster('tasks', '${t.id}')" title="Delete">&#10005;</button>
      </div>
    </div>
  `).join('') || '<div class="empty-mini">No tasks yet.</div>';
}

window.toggleMasterActive = async function(type, id) {
  const list = type === 'clients' ? state.clients : state.tasks;
  const item = list.find(i => i.id === id);
  if (!item) return;

  item.active = item.active === 'Yes' ? 'No' : 'Yes';
  saveToLocal();

  if (state.sheetUrl) {
    const action = type === 'clients' ? 'updateClient' : 'updateTask';
    try { await apiPost({ action, id, data: { active: item.active } }); }
    catch (err) { console.error(err); }
  }

  renderMasters();
  populateFilterDropdowns();
};

window.deleteMaster = async function(type, id) {
  if (!confirm(`Delete this ${type === 'clients' ? 'client' : 'task'}?`)) return;

  if (type === 'clients') {
    state.clients = state.clients.filter(c => c.id !== id);
  } else {
    state.tasks = state.tasks.filter(t => t.id !== id);
  }

  saveToLocal();
  if (state.sheetUrl) {
    const action = type === 'clients' ? 'deleteClient' : 'deleteTask';
    try { await apiPost({ action, id }); }
    catch (err) { console.error(err); }
  }

  renderMasters();
  populateFilterDropdowns();
  toast('Deleted!', 'info');
};

// ============ UTILITIES ============

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
}

function esc(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function statusToClass(status) {
  const map = {
    'To Do': 'status-todo',
    'Priority': 'status-priority',
    'Follow Up': 'status-followup',
    'Hold': 'status-hold',
    'Cancel': 'status-cancel',
    'Complete': 'status-complete',
  };
  return map[status] || 'status-todo';
}

function statusToCalClass(status) {
  const map = {
    'To Do': 'todo',
    'Priority': 'priority',
    'Follow Up': 'followup',
    'Hold': 'hold',
    'Cancel': 'cancel',
    'Complete': 'complete',
  };
  return map[status] || 'todo';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

function toast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = '0.3s ease';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}
