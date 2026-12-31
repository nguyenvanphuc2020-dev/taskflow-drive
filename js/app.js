
const CAT_COLORS = {
  'Giảng dạy': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'Quản lý khoa': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  'Nghiên cứu': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Cá nhân': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
};

let tasks = JSON.parse(localStorage.getItem('tf_tasks') || '[]');
let notes = JSON.parse(localStorage.getItem('tf_notes') || '[]');
let notifiedIds = JSON.parse(localStorage.getItem('tf_notified') || '[]');
let draggedTaskId = null;

function getAppData() {
  return { tasks, notes, updatedAt: new Date().toISOString() };
}

function persistLocal() {
  localStorage.setItem('tf_tasks', JSON.stringify(tasks));
  localStorage.setItem('tf_notes', JSON.stringify(notes));
}

function applyImportedData(data) {
  if (Array.isArray(data.tasks)) tasks = data.tasks;
  if (Array.isArray(data.notes)) notes = data.notes;
  persistLocal();
  renderAll();
}

function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('tf_theme', isDark ? 'dark' : 'light');
  document.getElementById('theme-icon').setAttribute('data-lucide', isDark ? 'sun' : 'moon');
  lucide.createIcons();
}

function showView(viewId) {
  document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
  document.getElementById('view-' + viewId).classList.remove('hidden');

  const titles = {
    dashboard: 'Tổng quan', kanban: 'Bảng Kanban',
    tasks: 'Danh sách công việc', notes: 'Ghi chú & Link Drive', settings: 'Đồng bộ & Cài đặt'
  };
  document.getElementById('page-title').textContent = titles[viewId] || 'TaskFlow Pro';

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.view === viewId;
    btn.className = active
      ? 'nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
      : 'nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800';
  });
  document.querySelectorAll('.nav-btn-mob').forEach(btn => {
    const active = btn.dataset.view === viewId;
    btn.className = active
      ? 'nav-btn-mob flex flex-col items-center gap-0.5 text-[11px] font-medium text-blue-600'
      : 'nav-btn-mob flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400';
  });
}

function openTaskModal(id = null) {
  document.getElementById('task-modal').classList.remove('hidden');
  document.getElementById('task-modal').classList.add('flex');
  if (id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    document.getElementById('modal-title').textContent = 'Chỉnh sửa công việc';
    document.getElementById('task-id').value = t.id;
    document.getElementById('task-title').value = t.title;
    document.getElementById('task-category').value = t.category || 'Giảng dạy';
    document.getElementById('task-status').value = t.status || 'todo';
    document.getElementById('task-reminder').value = t.reminder || '';
    document.getElementById('task-desc').value = t.desc || '';
  } else {
    document.getElementById('modal-title').textContent = 'Thêm công việc mới';
    document.getElementById('task-id').value = '';
    document.getElementById('task-title').value = '';
    document.getElementById('task-reminder').value = '';
    document.getElementById('task-desc').value = '';
  }
}

function closeTaskModal() {
  document.getElementById('task-modal').classList.add('hidden');
  document.getElementById('task-modal').classList.remove('flex');
}

function saveTask() {
  const id = document.getElementById('task-id').value;
  const title = document.getElementById('task-title').value.trim();
  if (!title) return showToast('Vui lòng nhập tiêu đề công việc', 'warning');

  const taskObj = {
    id: id || 't_' + Date.now(),
    title,
    category: document.getElementById('task-category').value,
    status: document.getElementById('task-status').value,
    reminder: document.getElementById('task-reminder').value,
    desc: document.getElementById('task-desc').value.trim()
  };

  if (id) {
    const idx = tasks.findIndex(x => x.id === id);
    if (idx !== -1) tasks[idx] = taskObj;
  } else {
    tasks.unshift(taskObj);
  }
  persistLocal();
  closeTaskModal();
  renderAll();
  showToast('Đã lưu công việc', 'success');
}

function deleteTask(id) {
  if (!confirm('Xóa công việc này?')) return;
  tasks = tasks.filter(x => x.id !== id);
  persistLocal();
  renderAll();
  showToast('Đã xóa công việc', 'info');
}

function moveTaskStatus(id, newStatus) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.status = newStatus;
  persistLocal();
  renderAll();
}

function allowDrop(e) { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }
function dragStart(e, id) { draggedTaskId = id; e.dataTransfer.setData('text/plain', id); }
function dropTask(e, status) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  if (draggedTaskId) moveTaskStatus(draggedTaskId, status);
  draggedTaskId = null;
}

function addNote() {
  const title = document.getElementById('note-title').value.trim();
  const content = document.getElementById('note-content').value.trim();
  const link = document.getElementById('note-link').value.trim();
  if (!title) return showToast('Nhập tiêu đề ghi chú', 'warning');
  notes.unshift({ id: 'n_' + Date.now(), title, content, link, createdAt: new Date().toLocaleString('vi-VN') });
  document.getElementById('note-title').value = '';
  document.getElementById('note-content').value = '';
  document.getElementById('note-link').value = '';
  persistLocal();
  renderAll();
  showToast('Đã lưu ghi chú', 'success');
}

function deleteNote(id) {
  notes = notes.filter(n => n.id !== id);
  persistLocal();
  renderAll();
}

function exportBackupJSON() {
  const blob = new Blob([JSON.stringify(getAppData(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'taskflow_backup.json';
  a.click();
  showToast('Đã xuất taskflow_backup.json', 'success');
}

function importBackupJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      applyImportedData(JSON.parse(ev.target.result));
      showToast('Nhập dữ liệu JSON thành công!', 'success');
    } catch { showToast('Tệp JSON không hợp lệ!', 'error'); }
  };
  reader.readAsText(file);
}

function requestNotifPermission() {
  if (!('Notification' in window)) return showToast('Trình duyệt không hỗ trợ thông báo', 'error');
  Notification.requestPermission().then(perm => {
    document.getElementById('notif-status-text').textContent = 'Trạng thái quyền: ' + perm;
    showToast('Quyền thông báo: ' + perm, perm === 'granted' ? 'success' : 'warning');
  });
}

function sendTestNotification() {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('TaskFlow Drive Pro', { body: 'Nhắc nhở hoạt động tốt! Bạn có việc cần chú ý.' });
  } else {
    showToast('Nhắc nhở thử nghiệm (Hãy bật quyền thông báo để hiện ngoài màn hình)', 'info');
  }
}

function checkReminders() {
  const now = new Date();
  tasks.forEach(t => {
    if (!t.reminder || t.status === 'done' || notifiedIds.includes(t.id)) return;
    if (new Date(t.reminder) <= now) {
      notifiedIds.push(t.id);
      localStorage.setItem('tf_notified', JSON.stringify(notifiedIds));
      showToast('⏰ Nhắc nhở: ' + t.title, 'warning');
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('⏰ Nhắc việc: ' + t.title, { body: t.desc || t.category });
      }
    }
  });
}

function showToast(msg, type = 'info') {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  const colors = {
    success: 'bg-emerald-600 text-white', warning: 'bg-amber-500 text-white',
    error: 'bg-rose-600 text-white', info: 'bg-slate-800 text-white'
  };
  el.className = `${colors[type] || colors.info} px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium pointer-events-auto`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function renderAll() {
  // Stats
  const total = tasks.length;
  const todo = tasks.filter(t => t.status === 'todo').length;
  const doing = tasks.filter(t => t.status === 'doing').length;
  const done = tasks.filter(t => t.status === 'done').length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-todo').textContent = todo;
  document.getElementById('stat-doing').textContent = doing;
  document.getElementById('stat-done').textContent = done;
  document.getElementById('stat-progress-text').textContent = pct + '%';
  document.getElementById('stat-progress-bar').style.width = pct + '%';

  // Category Stats
  const catBox = document.getElementById('category-stats');
  catBox.innerHTML = Object.keys(CAT_COLORS).map(cat => {
    const c = tasks.filter(t => t.category === cat).length;
    return `<div class="flex items-center justify-between"><span class="px-2 py-0.5 rounded-lg text-xs font-medium ${CAT_COLORS[cat]}">${cat}</span><span class="font-semibold">${c}</span></div>`;
  }).join('');

  // Upcoming
  const upBox = document.getElementById('upcoming-list');
  const upcoming = tasks.filter(t => t.reminder && t.status !== 'done').slice(0, 4);
  upBox.innerHTML = upcoming.length
    ? upcoming.map(t => `<div class="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800 last:border-0"><span class="truncate pr-2 font-medium">${t.title}</span><span class="text-xs text-slate-500 whitespace-nowrap">${t.reminder.replace('T', ' ')}</span></div>`).join('')
    : '<p class="text-xs text-slate-400">Chưa có nhắc nhở nào sắp tới.</p>';

  // Kanban
  const kCat = document.getElementById('kanban-cat-filter').value;
  ['todo', 'doing', 'done'].forEach(st => {
    const list = tasks.filter(t => t.status === st && (kCat === 'all' || t.category === kCat));
    document.getElementById('count-' + st).textContent = list.length;
    document.getElementById('col-' + st).innerHTML = list.map(t => `
      <div class="kanban-card bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-2" draggable="true" ondragstart="dragStart(event, '${t.id}')">
        <div class="flex items-start justify-between gap-2">
          <span class="px-2 py-0.5 rounded-md text-[10px] font-medium ${CAT_COLORS[t.category] || CAT_COLORS['Cá nhân']}">${t.category}</span>
          <div class="flex gap-1">
            <button onclick="openTaskModal('${t.id}')" class="p-1 text-slate-400 hover:text-blue-600"><i data-lucide="edit-2" class="w-3.5 h-3.5"></i></button>
            <button onclick="deleteTask('${t.id}')" class="p-1 text-slate-400 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </div>
        <p class="font-medium text-sm leading-snug">${t.title}</p>
        ${t.reminder ? `<p class="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1"><i data-lucide="clock" class="w-3 h-3"></i> ${t.reminder.replace('T', ' ')}</p>` : ''}
        <div class="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-700">
          ${st !== 'todo' ? `<button onclick="moveTaskStatus('${t.id}', '${st === 'doing' ? 'todo' : 'doing'}')" class="text-[11px] text-slate-500 hover:text-blue-600">← Lùi</button>` : '<span></span>'}
          ${st !== 'done' ? `<button onclick="moveTaskStatus('${t.id}', '${st === 'todo' ? 'doing' : 'done'}')" class="text-[11px] text-blue-600 font-medium">Tiến →</button>` : '<span></span>'}
        </div>
      </div>
    `).join('');
  });

  // List view
  const q = document.getElementById('search-input').value.toLowerCase();
  const fs = document.getElementById('filter-status').value;
  const fc = document.getElementById('filter-category').value;
  const filtered = tasks.filter(t =>
    (fs === 'all' || t.status === fs) &&
    (fc === 'all' || t.category === fc) &&
    (t.title.toLowerCase().includes(q) || (t.desc || '').toLowerCase().includes(q))
  );
  document.getElementById('tasks-list-container').innerHTML = filtered.length
    ? filtered.map(t => `
      <div class="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div class="space-y-1 min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-medium text-sm ${t.status === 'done' ? 'line-through text-slate-400' : ''}">${t.title}</span>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-medium ${CAT_COLORS[t.category] || CAT_COLORS['Cá nhân']}">${t.category}</span>
          </div>
          ${t.desc ? `<p class="text-xs text-slate-500 dark:text-slate-400">${t.desc}</p>` : ''}
        </div>
        <div class="flex items-center gap-2">
          <button onclick="openTaskModal('${t.id}')" class="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"><i data-lucide="edit-2" class="w-4 h-4"></i></button>
          <button onclick="deleteTask('${t.id}')" class="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </div>
      </div>`).join('')
    : '<div class="text-center text-sm text-slate-400 py-8">Không tìm thấy công việc phù hợp.</div>';

  // Notes
  document.getElementById('notes-container').innerHTML = notes.map(n => `
    <div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <h4 class="font-semibold text-sm">${n.title}</h4>
        <button onclick="deleteNote('${n.id}')" class="text-slate-400 hover:text-rose-500"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
      </div>
      <p class="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">${n.content}</p>
      ${n.link ? `<a href="${n.link}" target="_blank" class="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"><i data-lucide="external-link" class="w-3.5 h-3.5"></i> Mở tài liệu Google Drive</a>` : ''}
      <p class="text-[10px] text-slate-400">${n.createdAt}</p>
    </div>
  `).join('');

  lucide.createIcons();
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('tf_theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
  const savedCid = localStorage.getItem('tf_gdrive_client_id');
  if (savedCid) document.getElementById('gdrive-client-id').value = savedCid;

  document.querySelectorAll('.nav-btn, .nav-btn-mob').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });

  if (tasks.length === 0) {
    tasks = [
      { id: 't_1', title: 'Cập nhật lịch giảng dạy HK1', category: 'Giảng dạy', status: 'doing', reminder: '', desc: 'Kiểm tra phòng máy và giáo án điện tử.' },
      { id: 't_2', title: 'Họp sơ kết Khoa Kỹ thuật Công nghệ', category: 'Quản lý khoa', status: 'todo', reminder: '', desc: 'Chuẩn bị báo cáo tiến độ.' }
    ];
    persistLocal();
  }

  renderAll();
  setInterval(checkReminders, 15000);
});
