
const DRIVE_FILE_NAME = 'taskflow_backup.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
let tokenClient = null;
let accessToken = localStorage.getItem('tf_gdrive_token') || null;
let driveFileId = localStorage.getItem('tf_gdrive_file_id') || null;

function saveClientId() {
  const cid = document.getElementById('gdrive-client-id').value.trim();
  if (!cid) return showToast('Vui lòng nhập Google OAuth Client ID', 'warning');
  localStorage.setItem('tf_gdrive_client_id', cid);
  showToast('Đã lưu Client ID', 'success');
}

function connectGoogleDrive() {
  const cid = localStorage.getItem('tf_gdrive_client_id') || document.getElementById('gdrive-client-id').value.trim();
  if (!cid) return showToast('Chưa có Client ID. Hãy nhập và lưu trước!', 'warning');
  if (typeof google === 'undefined' || !google.accounts) {
    return showToast('Thư viện Google Identity chưa tải xong. Kiểm tra mạng!', 'error');
  }
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: cid,
    scope: DRIVE_SCOPE,
    callback: (resp) => {
      if (resp.error) {
        showToast('Lỗi đăng nhập Google: ' + resp.error, 'error');
        return;
      }
      accessToken = resp.access_token;
      localStorage.setItem('tf_gdrive_token', accessToken);
      updateSyncUI('connected', 'Đã kết nối Google Drive');
      showToast('Kết nối Google Drive thành công!', 'success');
      syncNow();
    }
  });
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

async function findDriveFile() {
  const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and trashed=false`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error('Không thể tìm file trên Drive');
  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0].id : null;
}

async function syncNow() {
  if (!accessToken) {
    showToast('Chưa kết nối Google Drive (Đang lưu cục bộ)', 'info');
    return;
  }
  try {
    updateSyncUI('syncing', 'Đang đồng bộ...');
    const payload = JSON.stringify(getAppData(), null, 2);
    if (!driveFileId) {
      driveFileId = await findDriveFile();
      if (driveFileId) localStorage.setItem('tf_gdrive_file_id', driveFileId);
    }
    const metadata = { name: DRIVE_FILE_NAME, mimeType: 'application/json' };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', new Blob([payload], { type: 'application/json' }));

    const url = driveFileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${driveFileId}?uploadType=multipart`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
    const method = driveFileId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form
    });
    if (!res.ok) throw new Error('Token hết hạn hoặc lỗi ghi Drive');
    const result = await res.json();
    driveFileId = result.id;
    localStorage.setItem('tf_gdrive_file_id', driveFileId);
    updateSyncUI('connected', 'Đã đồng bộ Drive');
    showToast('Đã đồng bộ lên Google Drive!', 'success');
  } catch (err) {
    updateSyncUI('error', 'Lỗi đồng bộ');
    showToast(err.message, 'error');
  }
}

async function loadFromDrive() {
  if (!accessToken) return showToast('Vui lòng đăng nhập Google Drive trước!', 'warning');
  try {
    const fileId = await findDriveFile();
    if (!fileId) return showToast('Chưa có file sao lưu trên Drive', 'info');
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new Error('Không thể tải dữ liệu từ Drive');
    const data = await res.json();
    applyImportedData(data);
    driveFileId = fileId;
    localStorage.setItem('tf_gdrive_file_id', driveFileId);
    showToast('Đã tải dữ liệu từ Google Drive!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function updateSyncUI(state, text) {
  const dot = document.getElementById('sync-dot-desktop');
  const txt = document.getElementById('sync-text-desktop');
  const badge = document.getElementById('gdrive-badge');
  if (txt) txt.textContent = text;
  if (badge) badge.textContent = text;
  if (!dot) return;
  dot.className = 'w-2 h-2 rounded-full ' + (
    state === 'connected' ? 'bg-emerald-500' :
    state === 'syncing' ? 'bg-blue-500 animate-pulse' :
    state === 'error' ? 'bg-rose-500' : 'bg-amber-400'
  );
}
