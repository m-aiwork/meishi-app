/**
 * 名刺管理アプリ（チーム共有・Firebase版）
 * - Firebase Authentication（Googleログイン）
 * - Firestore（クラウドデータベース）
 * - リアルタイム同期・端末間共有
 */

/* ========== 状態管理 ========== */
const state = {
  user: null,           // ログイン中の Firebase User
  teamId: null,         // 現在のチームID
  teamName: '',         // 現在のチーム名
  cards: [],            // 名刺データ（Firestoreからリアルタイム取得）
  currentView: 'top',
  currentDetailId: null,
  previousView: 'list',
  timelineMonth: null,
  unsubCards: null,      // Firestore リスナー解除関数
};

/* ========== ユーティリティ ========== */
function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}
function escapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
// http(s) のみ許可。javascript:/data: などは弾く
function isSafeHttpUrl(s) {
  const v = String(s || '').trim();
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
function safeHref(s) {
  return isSafeHttpUrl(s) ? String(s).trim() : '';
}
// 名刺データの外部送信先 allowlist（GAS Web App 用）
function isAllowedSyncUrl(s) {
  const v = String(s || '').trim();
  if (!isSafeHttpUrl(v)) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname === 'script.google.com';
  } catch {
    return false;
  }
}
function getInitials(name) {
  const n = String(name || '').trim().replace(/\s+/g, '');
  return n.length >= 2 ? n.slice(0, 2) : n || '?';
}
function isTruthy(val) {
  const v = String(val || '').trim().toLowerCase();
  return v === '1' || v === 'あり' || v === 'yes' || v === 'true';
}
function generateTeamCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}
function parseDateStr(s) {
  const v = String(s || '').trim().replace(/\//g, '-');
  if (!v) return null;
  const m = v.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const t = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3])).getTime();
  return isNaN(t) ? null : t;
}
function formatDateLabel(dateStr) {
  const v = String(dateStr || '').trim().replace(/-/g, '/');
  const m = v.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (!m) return v;
  return `${parseInt(m[1])}年${parseInt(m[2])}月${parseInt(m[3])}日`;
}

/* ========== 画面切替 ========== */
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(screenId);
  if (el) el.classList.add('active');
}

function showView(viewId) {
  state.currentView = viewId;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const view = document.getElementById(viewId + '-view');
  if (view) view.classList.add('active');
  const backBtn = document.getElementById('header-back');
  const titleLink = document.getElementById('header-title');
  if (backBtn) backBtn.classList.toggle('hidden', viewId === 'top');
  if (titleLink) titleLink.style.visibility = viewId === 'top' ? 'visible' : 'hidden';
  if (viewId === 'list') renderList();
  if (viewId === 'search') renderSearch();
  if (viewId === 'timeline') renderTimeline();
  if (viewId === 'detail') renderDetail();
  if (viewId === 'teaminfo') renderTeamInfo();
}

/* ========== 認証（メール/パスワード） ========== */
function setupAuth() {
  // ログイン/新規登録フォーム切替
  document.getElementById('show-register-btn')?.addEventListener('click', () => {
    document.getElementById('login-form-section').classList.add('hidden');
    document.getElementById('register-form-section').classList.remove('hidden');
    document.getElementById('register-error').textContent = '';
  });
  document.getElementById('show-login-btn')?.addEventListener('click', () => {
    document.getElementById('register-form-section').classList.add('hidden');
    document.getElementById('login-form-section').classList.remove('hidden');
    document.getElementById('login-error').textContent = '';
  });

  // ログイン
  document.getElementById('login-btn')?.addEventListener('click', async () => {
    const email = document.getElementById('login-email')?.value?.trim();
    const password = document.getElementById('login-password')?.value;
    const errorEl = document.getElementById('login-error');
    if (!email || !password) { errorEl.textContent = 'メールアドレスとパスワードを入力してください。'; return; }
    try {
      errorEl.textContent = '';
      await auth.signInWithEmailAndPassword(email, password);
    } catch (err) {
      errorEl.textContent = getAuthErrorMessage(err.code);
    }
  });

  // 新規登録
  document.getElementById('register-btn')?.addEventListener('click', async () => {
    const name = document.getElementById('register-name')?.value?.trim();
    const email = document.getElementById('register-email')?.value?.trim();
    const password = document.getElementById('register-password')?.value;
    const errorEl = document.getElementById('register-error');
    if (!name) { errorEl.textContent = '名前を入力してください。'; return; }
    if (!email || !password) { errorEl.textContent = 'メールアドレスとパスワードを入力してください。'; return; }
    if (password.length < 6) { errorEl.textContent = 'パスワードは6文字以上にしてください。'; return; }
    try {
      errorEl.textContent = '';
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      await cred.user.updateProfile({ displayName: name });
    } catch (err) {
      errorEl.textContent = getAuthErrorMessage(err.code);
    }
  });

  // Enterキーでログイン/登録
  document.getElementById('login-password')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-btn')?.click();
  });
  document.getElementById('register-password')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('register-btn')?.click();
  });

  // 認証状態の監視
  auth.onAuthStateChanged(async (user) => {
    state.user = user;
    if (user) {
      try {
        await checkUserTeam(user);
      } catch (err) {
        console.error('checkUserTeam failed:', err);
        showTeamScreen(user);
        showTeamStatus('チーム情報の取得に失敗しました: ' + err.message, true);
      }
    } else {
      stopCardListener();
      showScreen('login-screen');
    }
  });
}

function getAuthErrorMessage(code) {
  const messages = {
    'auth/email-already-in-use': 'このメールアドレスは既に登録されています。',
    'auth/invalid-email': 'メールアドレスの形式が正しくありません。',
    'auth/user-not-found': 'このメールアドレスは登録されていません。',
    'auth/wrong-password': 'パスワードが正しくありません。',
    'auth/invalid-credential': 'メールアドレスまたはパスワードが正しくありません。',
    'auth/weak-password': 'パスワードは6文字以上にしてください。',
    'auth/too-many-requests': 'ログイン試行回数が多すぎます。しばらくしてからお試しください。',
  };
  return messages[code] || 'エラーが発生しました。もう一度お試しください。';
}

async function checkUserTeam(user) {
  const userDoc = await db.collection('users').doc(user.uid).get();
  if (userDoc.exists && userDoc.data().teamId) {
    const teamId = userDoc.data().teamId;
    const teamDoc = await db.collection('teams').doc(teamId).get();
    if (teamDoc.exists) {
      state.teamId = teamId;
      state.teamName = teamDoc.data().name || 'チーム';
      enterApp();
      return;
    }
  }
  showTeamScreen(user);
}

function showTeamScreen(user) {
  showScreen('team-screen');
  document.getElementById('team-user-name').textContent = user.displayName || user.email;
  loadUserTeams(user);
}

async function loadUserTeams(user) {
  const section = document.getElementById('team-list-section');
  const listEl = document.getElementById('team-list');
  let snap;
  try {
    snap = await db.collection('teams').where('memberUids', 'array-contains', user.uid).get();
  } catch (err) {
    console.error('loadUserTeams failed:', err);
    section.classList.add('hidden');
    showTeamStatus('所属チームの取得に失敗しました: ' + err.message, true);
    return;
  }
  if (snap.empty) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');
  listEl.innerHTML = '';
  snap.forEach(doc => {
    const data = doc.data();
    const item = document.createElement('div');
    item.className = 'team-item';
    item.innerHTML = `<span class="team-item-name">${escapeHtml(data.name)}</span><span class="team-item-code">${escapeHtml(data.code)}</span>`;
    item.addEventListener('click', async () => {
      await db.collection('users').doc(user.uid).set({ teamId: doc.id, name: user.displayName || '', email: user.email || '' }, { merge: true });
      state.teamId = doc.id;
      state.teamName = data.name;
      enterApp();
    });
    listEl.appendChild(item);
  });
}

function enterApp() {
  showScreen('app-screen');
  document.getElementById('header-team-name').textContent = state.teamName;
  const avatar = document.getElementById('header-avatar');
  if (avatar && state.user) avatar.textContent = getInitials(state.user.displayName || state.user.email);
  const dropdown = document.getElementById('dropdown-user-info');
  if (dropdown && state.user) dropdown.textContent = `${state.user.displayName || ''} (${state.user.email || ''})`;
  loadSheetUrl();
  startCardListener();
  showView('top');
}

/* ========== チーム作成・参加 ========== */
function setupTeam() {
  document.getElementById('team-create-btn').addEventListener('click', async () => {
    const nameInput = document.getElementById('team-create-name');
    const name = (nameInput.value || '').trim();
    if (!name) { showTeamStatus('チーム名を入力してください。', true); return; }
    try {
      const code = generateTeamCode();
      const ref = await db.collection('teams').add({
        name,
        code,
        createdBy: state.user.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        memberUids: [state.user.uid],
      });
      // 非メンバーがコードからチームを引けるよう、招待コード文書を別コレクションに作る
      await db.collection('team_invites').doc(code).set({
        teamId: ref.id,
        teamName: name,
        createdBy: state.user.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      await db.collection('teams').doc(ref.id).collection('members').doc(state.user.uid).set({
        name: state.user.displayName || '',
        email: state.user.email || '',
        joinedAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      await db.collection('users').doc(state.user.uid).set({
        teamId: ref.id,
        name: state.user.displayName || '',
        email: state.user.email || '',
      }, { merge: true });
      state.teamId = ref.id;
      state.teamName = name;
      showTeamStatus(`チーム「${name}」を作成しました。コード: ${code}`);
      enterApp();
    } catch (err) {
      showTeamStatus('チーム作成に失敗しました: ' + err.message, true);
    }
  });

  document.getElementById('team-join-btn').addEventListener('click', async () => {
    const codeInput = document.getElementById('team-join-code');
    const code = (codeInput.value || '').trim().toUpperCase();
    if (!code || code.length !== 6) { showTeamStatus('6文字のチームコードを入力してください。', true); return; }
    try {
      // 招待コード文書から teamId を解決（teams 本体は非メンバーから read 不可）
      const inviteDoc = await db.collection('team_invites').doc(code).get();
      if (!inviteDoc.exists) { showTeamStatus('チームが見つかりません。コードを確認してください。', true); return; }
      const teamId = inviteDoc.data().teamId;
      const teamName = inviteDoc.data().teamName || '';
      // memberUids への自分追加（このupdateだけは非メンバーでも許可されている）
      await db.collection('teams').doc(teamId).update({
        memberUids: firebase.firestore.FieldValue.arrayUnion(state.user.uid),
      });
      await db.collection('teams').doc(teamId).collection('members').doc(state.user.uid).set({
        name: state.user.displayName || '',
        email: state.user.email || '',
        joinedAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      await db.collection('users').doc(state.user.uid).set({
        teamId,
        name: state.user.displayName || '',
        email: state.user.email || '',
      }, { merge: true });
      state.teamId = teamId;
      state.teamName = teamName;
      showTeamStatus(`チーム「${state.teamName}」に参加しました。`);
      enterApp();
    } catch (err) {
      showTeamStatus('チーム参加に失敗しました: ' + err.message, true);
    }
  });

  document.getElementById('team-logout-btn').addEventListener('click', () => auth.signOut());
}

function showTeamStatus(msg, isError = false) {
  const el = document.getElementById('team-status');
  if (el) { el.textContent = msg; el.className = 'form-status ' + (isError ? 'error' : 'success'); }
}

/* ========== Firestore リアルタイムリスナー ========== */
function startCardListener() {
  stopCardListener();
  if (!state.teamId) return;
  state.unsubCards = db.collection('teams').doc(state.teamId).collection('cards')
    .orderBy('createdAt', 'desc')
    .onSnapshot(snap => {
      state.cards = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      document.getElementById('list-loading')?.classList.add('hidden');
      if (state.currentView === 'list') renderList();
      if (state.currentView === 'search') renderSearch();
      if (state.currentView === 'timeline') renderTimeline();
    }, err => {
      console.error('Firestore listener error:', err);
    });
}

function stopCardListener() {
  if (state.unsubCards) { state.unsubCards(); state.unsubCards = null; }
}

/* ========== 名刺 CRUD ========== */
async function addCard(cardData) {
  if (!state.teamId) return;
  const data = {
    ...cardData,
    createdBy: state.user.uid,
    createdByName: state.user.displayName || state.user.email || '',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  };
  const ref = await db.collection('teams').doc(state.teamId).collection('cards').add(data);
  return ref.id;
}

async function updateCard(cardId, cardData) {
  if (!state.teamId || !cardId) return;
  await db.collection('teams').doc(state.teamId).collection('cards').doc(cardId).update({
    ...cardData,
    updatedBy: state.user.uid,
    updatedByName: state.user.displayName || state.user.email || '',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
}

async function deleteCard(cardId) {
  if (!state.teamId || !cardId) return;
  await db.collection('teams').doc(state.teamId).collection('cards').doc(cardId).delete();
}

/* ========== レンダリング: 一覧 ========== */
function renderCard(c) {
  const initials = escapeHtml(getInitials(c.name));
  const hasMeal = isTruthy(c.meal) || (c.mealEvents && c.mealEvents.length > 0);
  const hasMeeting = isTruthy(c.meeting) || (c.meetingEvents && c.meetingEvents.length > 0);
  return `
    <article class="card" data-id="${escapeAttr(c.id)}">
      <div class="card-top">
        <div class="card-avatar">${initials}</div>
        <div>
          <div class="card-name">${escapeHtml(c.name || '(氏名なし)')}</div>
          <div class="card-company">${escapeHtml(c.company || '')}</div>
        </div>
      </div>
      <div class="card-tags">
        ${c.genre ? `<span class="tag genre">${escapeHtml(c.genre)}</span>` : ''}
        ${hasMeal ? '<span class="tag meal"></span>' : ''}
        ${hasMeeting ? '<span class="tag meeting"></span>' : ''}
      </div>
      ${c.where ? `<div class="card-meta">${escapeHtml(c.where)}</div>` : ''}
      ${c.createdByName ? `<div class="card-creator">登録: ${escapeHtml(c.createdByName)}</div>` : ''}
    </article>`;
}

function renderList() {
  const grid = document.getElementById('card-grid');
  const empty = document.getElementById('empty-state-list');
  const countEl = document.getElementById('card-count');
  if (!grid) return;
  countEl.textContent = state.cards.length > 0 ? `全${state.cards.length}件` : '';
  if (state.cards.length === 0) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');
  grid.innerHTML = state.cards.map(renderCard).join('');
}

/* ========== レンダリング: 検索 ========== */
function getFilteredCards() {
  const q = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
  const mealOnly = document.getElementById('filter-meal')?.checked ?? false;
  const meetingOnly = document.getElementById('filter-meeting')?.checked ?? false;
  return state.cards.filter(c => {
    if (q) {
      const searchable = [c.name, c.company, c.genre, c.where, c.department, c.title, c.notes].filter(Boolean).join(' ').toLowerCase();
      if (!searchable.includes(q)) return false;
    }
    if (mealOnly && !isTruthy(c.meal) && !(c.mealEvents && c.mealEvents.length > 0)) return false;
    if (meetingOnly && !isTruthy(c.meeting) && !(c.meetingEvents && c.meetingEvents.length > 0)) return false;
    return true;
  });
}

function renderSearch() {
  const grid = document.getElementById('search-grid');
  const empty = document.getElementById('empty-state-search');
  const countEl = document.getElementById('search-count');
  const filtered = getFilteredCards();
  if (!grid) return;
  countEl.textContent = state.cards.length > 0 ? `全${state.cards.length}件中 ${filtered.length}件` : '';
  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');
  grid.innerHTML = filtered.map(renderCard).join('');
}

/* ========== レンダリング: 時系列 ========== */
function getTimelineEvents() {
  const events = [];
  state.cards.forEach(c => {
    if (c.exchangeDate) {
      const ts = parseDateStr(c.exchangeDate);
      if (ts != null) events.push({ dateTs: ts, dateStr: String(c.exchangeDate).replace(/-/g, '/'), type: 'exchange', typeLabel: '会った日', card: c });
    }
    (c.mealEvents || []).forEach(ev => {
      if (!ev.date) return;
      const ts = parseDateStr(ev.date);
      if (ts != null) events.push({ dateTs: ts, dateStr: String(ev.date).replace(/-/g, '/'), type: 'meal', typeLabel: '会食', timeStr: ev.time || '', card: c, place: ev.place || '' });
    });
    (c.meetingEvents || []).forEach(ev => {
      if (!ev.date) return;
      const ts = parseDateStr(ev.date);
      if (ts != null) events.push({ dateTs: ts, dateStr: String(ev.date).replace(/-/g, '/'), type: 'meeting', typeLabel: '打ち合わせ', timeStr: ev.time || '', card: c, minutesMemo: ev.minutesMemo || '', nextAction: ev.nextAction || '' });
    });
  });
  events.sort((a, b) => a.dateTs - b.dateTs);
  return events;
}

function getFilteredTimelineEvents() {
  let events = getTimelineEvents();
  const month = state.timelineMonth;
  if (month) {
    events = events.filter(e => {
      const d = new Date(e.dateTs);
      return d.getFullYear() === month.year && d.getMonth() === month.month - 1;
    });
  }
  const mealOnly = document.getElementById('timeline-filter-meal')?.checked ?? false;
  const meetingOnly = document.getElementById('timeline-filter-meeting')?.checked ?? false;
  if (mealOnly || meetingOnly) {
    events = events.filter(e => {
      if (mealOnly && meetingOnly) return e.type === 'meal' || e.type === 'meeting';
      if (mealOnly) return e.type === 'meal';
      if (meetingOnly) return e.type === 'meeting';
      return true;
    });
  }
  return events;
}

function renderTimeline() {
  const list = document.getElementById('timeline-list');
  const empty = document.getElementById('empty-state-timeline');
  const labelEl = document.getElementById('timeline-month-label');
  if (!list) return;
  const events = getFilteredTimelineEvents();
  const m = state.timelineMonth;
  if (labelEl) labelEl.textContent = m ? `${m.year}年${m.month}月` : 'すべて';
  const allBtn = document.getElementById('timeline-all-btn');
  if (allBtn) allBtn.style.display = m ? 'inline-block' : 'none';
  if (events.length === 0) {
    list.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');
  const byDate = new Map();
  events.forEach(ev => {
    if (!byDate.has(ev.dateStr)) byDate.set(ev.dateStr, []);
    byDate.get(ev.dateStr).push(ev);
  });
  let html = '';
  Array.from(byDate.keys()).sort((a, b) => (parseDateStr(a) || 0) - (parseDateStr(b) || 0)).forEach(dateStr => {
    html += `<div class="timeline-date-group"><div class="timeline-date-label">${escapeHtml(formatDateLabel(dateStr))}</div>`;
    byDate.get(dateStr).forEach(ev => {
      const c = ev.card;
      const initials = escapeHtml(getInitials(c.name));
      const timeLabel = ev.timeStr ? `${ev.typeLabel} ${ev.timeStr}` : ev.typeLabel;
      const memoHtml = ev.minutesMemo ? `<div class="timeline-card-memo">${escapeHtml(ev.minutesMemo.length > 40 ? ev.minutesMemo.slice(0, 40) + '...' : ev.minutesMemo)}</div>` : '';
      html += `
        <article class="timeline-card" data-id="${escapeAttr(c.id)}">
          <div class="timeline-card-thumb">${initials}</div>
          <div class="timeline-card-body">
            <div class="timeline-card-name">${escapeHtml(c.name || '')}</div>
            <div class="timeline-card-company">${escapeHtml(c.company || '')}</div>
            <span class="timeline-type ${ev.type}">${escapeHtml(timeLabel)}</span>
            ${memoHtml}
          </div>
        </article>`;
    });
    html += '</div>';
  });
  list.innerHTML = html;
  list.querySelectorAll('.timeline-card').forEach(el => {
    el.addEventListener('click', () => openDetail(el.dataset.id, 'timeline'));
  });
}

/* ========== レンダリング: 詳細 ========== */
function openDetail(id, fromView) {
  state.currentDetailId = id;
  state.previousView = fromView || 'list';
  showView('detail');
}

function renderDetail() {
  const body = document.getElementById('detail-view-body');
  const c = state.cards.find(x => x.id === state.currentDetailId);
  if (!body || !c) return;

  const mealEvents = c.mealEvents || [];
  const meetingEvents = c.meetingEvents || [];

  body.innerHTML = `
    <div class="detail-section-title">基本情報</div>
    <div class="detail-row"><label>氏名</label><div class="value">${escapeHtml(c.name || '')}</div></div>
    <div class="detail-row"><label>会社名</label><div class="value">${escapeHtml(c.company || '')}</div></div>
    ${c.companyUrl ? (safeHref(c.companyUrl)
      ? `<div class="detail-row"><label>サイト</label><div class="value"><a href="${escapeAttr(safeHref(c.companyUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.companyUrl)}</a></div></div>`
      : `<div class="detail-row"><label>サイト</label><div class="value">${escapeHtml(c.companyUrl)}</div></div>`) : ''}
    <div class="detail-row"><label>部署</label><div class="value">${escapeHtml(c.department || '')}</div></div>
    <div class="detail-row"><label>役職</label><div class="value">${escapeHtml(c.title || '')}</div></div>
    <div class="detail-row"><label>メール</label><div class="value">${escapeHtml(c.email || '')}</div></div>
    <div class="detail-row"><label>住所</label><div class="value">${escapeHtml(c.address || '')}</div></div>
    <div class="detail-row"><label>電話</label><div class="value">${escapeHtml([c.telCompany, c.mobile].filter(Boolean).join(' / '))}</div></div>
    <div class="detail-row"><label>名刺交換日</label><div class="value">${escapeHtml(c.exchangeDate || '')}</div></div>

    <div class="detail-section-title">追加情報（編集可）</div>
    <div class="detail-row editable"><label>コーポレートサイト</label><input type="url" id="edit-companyUrl" value="${escapeAttr(c.companyUrl || '')}" placeholder="https://example.com"></div>
    <div class="detail-row editable"><label>会社のジャンル</label><input type="text" id="edit-genre" value="${escapeAttr(c.genre || '')}" placeholder="IT、製造、小売など"></div>
    <div class="detail-row editable"><label>どこで会ったか</label><input type="text" id="edit-where" value="${escapeAttr(c.where || '')}" placeholder="展示会、交流会など"></div>
    <div class="detail-row editable"><label>備考</label><textarea id="edit-notes" rows="3" placeholder="メモ">${escapeHtml(c.notes || '')}</textarea></div>

    <div class="detail-section-subtitle">会食（1件ずつ入力）</div>
    <div id="edit-mealEvents" class="detail-multi-rows">
      ${mealEvents.map((ev, i) => renderMealEventRow(ev, i)).join('')}
    </div>
    <button type="button" id="add-meal-event-btn" class="btn btn-secondary btn-add-row">会食を追加</button>

    <div class="detail-section-subtitle">打ち合わせ（1件ずつ入力）</div>
    <div id="edit-meetingEvents" class="detail-multi-rows">
      ${meetingEvents.map((ev, i) => renderMeetingEventRow(ev, i)).join('')}
    </div>
    <button type="button" id="add-meeting-event-btn" class="btn btn-secondary btn-add-row">打ち合わせを追加</button>

    ${c.createdByName ? `<div class="detail-section-title">登録情報</div><div class="detail-row"><label>登録者</label><div class="value">${escapeHtml(c.createdByName)}</div></div>` : ''}
    ${c.updatedByName ? `<div class="detail-row"><label>最終更新</label><div class="value">${escapeHtml(c.updatedByName)}</div></div>` : ''}
  `;

  // イベント行の追加・削除
  body.querySelector('#add-meal-event-btn').addEventListener('click', () => {
    const container = body.querySelector('#edit-mealEvents');
    const idx = container.children.length;
    container.insertAdjacentHTML('beforeend', renderMealEventRow({}, idx));
    bindRemoveButtons(container);
  });
  body.querySelector('#add-meeting-event-btn').addEventListener('click', () => {
    const container = body.querySelector('#edit-meetingEvents');
    const idx = container.children.length;
    container.insertAdjacentHTML('beforeend', renderMeetingEventRow({}, idx));
    bindRemoveButtons(container);
  });
  bindRemoveButtons(body.querySelector('#edit-mealEvents'));
  bindRemoveButtons(body.querySelector('#edit-meetingEvents'));
}

function renderMealEventRow(ev, idx) {
  return `<div class="detail-multi-row meal-row">
    <label class="detail-multi-label">日付</label>
    <input type="text" class="meal-date" value="${escapeAttr(ev.date || '')}" placeholder="YYYY/MM/DD">
    <label class="detail-multi-label">時間</label>
    <input type="time" class="meal-time" value="${escapeAttr(ev.time || '')}">
    <label class="detail-multi-label">場所</label>
    <input type="text" class="meal-place" value="${escapeAttr(ev.place || '')}" placeholder="店名・場所">
    <label class="detail-multi-label">同席者</label>
    <input type="text" class="meal-attendees" value="${escapeAttr(ev.attendees || '')}">
    <label class="detail-multi-label">メモ</label>
    <input type="text" class="meal-memo" value="${escapeAttr(ev.memo || '')}">
    <button type="button" class="btn-remove-row">削除</button>
  </div>`;
}

function renderMeetingEventRow(ev, idx) {
  return `<div class="detail-multi-row meeting-row">
    <label class="detail-multi-label">日付</label>
    <input type="text" class="meeting-date" value="${escapeAttr(ev.date || '')}" placeholder="YYYY/MM/DD">
    <label class="detail-multi-label">時間</label>
    <input type="time" class="meeting-time" value="${escapeAttr(ev.time || '')}">
    <label class="detail-multi-label">形式</label>
    <select class="meeting-format"><option value="">-</option><option value="オンライン" ${ev.onlineOffline === 'オンライン' ? 'selected' : ''}>オンライン</option><option value="オフライン" ${ev.onlineOffline === 'オフライン' ? 'selected' : ''}>オフライン</option></select>
    <label class="detail-multi-label">同席者</label>
    <input type="text" class="meeting-attendees" value="${escapeAttr(ev.attendees || '')}">
    <label class="detail-multi-label">議事メモ</label>
    <textarea class="meeting-minutes" rows="2" placeholder="要点メモ">${escapeHtml(ev.minutesMemo || '')}</textarea>
    <label class="detail-multi-label">次のアクション</label>
    <input type="text" class="meeting-nextAction" value="${escapeAttr(ev.nextAction || '')}">
    <label class="detail-multi-label">議事録リンク</label>
    <input type="url" class="meeting-minutesLink" value="${escapeAttr(ev.minutesLink || '')}">
    <button type="button" class="btn-remove-row">削除</button>
  </div>`;
}

function bindRemoveButtons(container) {
  if (!container) return;
  container.querySelectorAll('.btn-remove-row').forEach(btn => {
    btn.onclick = () => btn.closest('.detail-multi-row')?.remove();
  });
}

function collectDetailData() {
  const mealEvents = [];
  document.querySelectorAll('#edit-mealEvents .meal-row').forEach(row => {
    const date = row.querySelector('.meal-date')?.value?.trim();
    if (!date) return;
    mealEvents.push({
      date: date.replace(/-/g, '/'),
      time: row.querySelector('.meal-time')?.value?.trim() || '',
      place: row.querySelector('.meal-place')?.value?.trim() || '',
      attendees: row.querySelector('.meal-attendees')?.value?.trim() || '',
      memo: row.querySelector('.meal-memo')?.value?.trim() || '',
    });
  });
  const meetingEvents = [];
  document.querySelectorAll('#edit-meetingEvents .meeting-row').forEach(row => {
    const date = row.querySelector('.meeting-date')?.value?.trim();
    if (!date) return;
    meetingEvents.push({
      date: date.replace(/-/g, '/'),
      time: row.querySelector('.meeting-time')?.value?.trim() || '',
      onlineOffline: row.querySelector('.meeting-format')?.value?.trim() || '',
      attendees: row.querySelector('.meeting-attendees')?.value?.trim() || '',
      minutesMemo: row.querySelector('.meeting-minutes')?.value?.trim() || '',
      nextAction: row.querySelector('.meeting-nextAction')?.value?.trim() || '',
      minutesLink: row.querySelector('.meeting-minutesLink')?.value?.trim() || '',
    });
  });
  return {
    companyUrl: document.getElementById('edit-companyUrl')?.value?.trim() || '',
    genre: document.getElementById('edit-genre')?.value?.trim() || '',
    where: document.getElementById('edit-where')?.value?.trim() || '',
    notes: document.getElementById('edit-notes')?.value?.trim() || '',
    meal: mealEvents.length > 0 ? 'あり' : '',
    meeting: meetingEvents.length > 0 ? 'あり' : '',
    mealEvents,
    meetingEvents,
  };
}

/* ========== チーム情報 ========== */
async function renderTeamInfo() {
  const body = document.getElementById('teaminfo-body');
  if (!body || !state.teamId) return;
  let teamData, members;
  try {
    const teamDoc = await db.collection('teams').doc(state.teamId).get();
    teamData = teamDoc.data() || {};
    const membersSnap = await db.collection('teams').doc(state.teamId).collection('members').get();
    members = membersSnap.docs.map(d => d.data());
  } catch (err) {
    console.error('renderTeamInfo failed:', err);
    body.innerHTML = `<div class="form-status error">チーム情報の取得に失敗しました: ${escapeHtml(err.message)}</div>`;
    return;
  }

  body.innerHTML = `
    <div class="teaminfo-block">
      <h3>チーム名</h3>
      <p>${escapeHtml(teamData.name || '')}</p>
    </div>
    <div class="teaminfo-block">
      <h3>チームコード（メンバー招待用）</h3>
      <div class="teaminfo-code">${escapeHtml(teamData.code || '')}</div>
      <p class="hint" style="margin-top:0.5rem">このコードを共有して、メンバーを招待できます。</p>
    </div>
    <div class="teaminfo-block">
      <h3>メンバー（${members.length}名）</h3>
      <ul class="teaminfo-members">
        ${members.map(m => `<li>${escapeHtml(m.name || m.email || '(不明)')}</li>`).join('')}
      </ul>
    </div>
    <div class="teaminfo-block">
      <h3>名刺数</h3>
      <p>${state.cards.length}件</p>
    </div>`;
}

/* ========== スプレッドシート連携 ========== */
function loadSheetUrl() {
  if (!state.teamId) return;
  db.collection('teams').doc(state.teamId).get().then(doc => {
    const url = doc.data()?.sheetUrl || '';
    const input = document.getElementById('sheet-url-input');
    if (input) input.value = url;
  }).catch(err => {
    console.error('loadSheetUrl failed:', err);
    showFormStatus('sheet-url-status', 'スプレッドシートURLの取得に失敗しました: ' + err.message, true);
  });
}

async function saveSheetUrl(url) {
  if (!state.teamId) return;
  if (url && !isAllowedSyncUrl(url)) {
    throw new Error('スプレッドシート連携URLは https://script.google.com/ で始まるURLのみ登録できます。');
  }
  await db.collection('teams').doc(state.teamId).update({ sheetUrl: url || '' });
}

async function syncToSheet(card) {
  if (!state.teamId) return { ok: true };
  const teamDoc = await db.collection('teams').doc(state.teamId).get();
  const url = teamDoc.data()?.sheetUrl;
  if (!url) return { ok: true };
  // 連携先URLが allowlist 外なら送信しない（任意外部送信を防ぐ）
  if (!isAllowedSyncUrl(url)) {
    console.warn('sheetUrl が許可された送信先ではないため送信をスキップしました:', url);
    return { ok: false, error: 'invalid_sync_url' };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(card),
    });
    if (!res.ok) throw new Error(res.statusText);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/* ========== CSV ========== */
function parseCSV(text) {
  const lines = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { inQuotes = !inQuotes; }
    else if ((c === '\n' || c === '\r') && !inQuotes) {
      if (current) lines.push(current);
      current = '';
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else { current += c; }
  }
  if (current) lines.push(current);
  return lines.map(line => {
    const row = [];
    let cell = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { q = !q; }
      else if (c === ',' && !q) { row.push(cell); cell = ''; }
      else { cell += c; }
    }
    row.push(cell);
    return row;
  });
}

const EIGHT_HEADER_MAP = {
  company: ['会社名'], department: ['部署名'], title: ['役職'], name: ['氏名'],
  email: ['e-mail', 'メール', 'email'], address: ['住所'],
  telCompany: ['TEL会社', 'TEL会社番号'], mobile: ['携帯電話'],
  exchangeDate: ['名刺交換日'],
};

function parseEightCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const headerRow = rows[0].map(h => (h || '').trim().replace(/^[\uFEFF]+/, ''));
  const data = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.every(cell => !String(cell).trim())) continue;
    const obj = {};
    for (const [key, candidates] of Object.entries(EIGHT_HEADER_MAP)) {
      const idx = headerRow.findIndex(h => candidates.some(c => h === c || h.includes(c)));
      obj[key] = (idx >= 0 && row[idx] !== undefined) ? String(row[idx]).trim() : '';
    }
    obj.companyUrl = '';
    obj.genre = '';
    obj.where = '';
    obj.meal = '';
    obj.meeting = '';
    obj.mealEvents = [];
    obj.meetingEvents = [];
    obj.notes = '';
    data.push(obj);
  }
  return data;
}

function exportCSV(cards) {
  const cols = ['氏名', '会社名', '部署名', '役職', 'メール', '住所', '電話', '携帯', '名刺交換日', 'ジャンル', 'どこで会ったか', '備考', '登録者'];
  // CSV インジェクション対策: =, +, -, @, タブ, CR で始まる値は式評価されないようシングルクォートを前置
  const sanitizeCsv = s => /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  const esc = v => {
    const s = sanitizeCsv(String(v ?? ''));
    return (s.includes(',') || s.includes('"') || s.includes('\n')) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(',')];
  cards.forEach(c => {
    lines.push([c.name, c.company, c.department, c.title, c.email, c.address, c.telCompany, c.mobile, c.exchangeDate, c.genre, c.where, c.notes, c.createdByName || ''].map(esc).join(','));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'meishi-export.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('ファイル読み込みに失敗'));
    r.readAsText(file, 'UTF-8');
  });
}

/* ========== イベントハンドラ設定 ========== */
function setupEventHandlers() {
  // ヘッダー
  document.getElementById('header-title')?.addEventListener('click', e => { e.preventDefault(); showView('top'); });
  document.getElementById('header-back')?.addEventListener('click', () => {
    if (state.currentView === 'detail') { showView(state.previousView || 'list'); }
    else showView('top');
  });

  // ドロップダウン
  const menuBtn = document.getElementById('header-menu-btn');
  const dropdown = document.getElementById('header-dropdown');
  menuBtn?.addEventListener('click', e => { e.stopPropagation(); dropdown?.classList.toggle('hidden'); });
  document.addEventListener('click', () => dropdown?.classList.add('hidden'));
  document.getElementById('dropdown-logout')?.addEventListener('click', () => { stopCardListener(); auth.signOut(); });
  document.getElementById('dropdown-switch-team')?.addEventListener('click', () => {
    stopCardListener();
    state.teamId = null;
    showTeamScreen(state.user);
  });
  document.getElementById('dropdown-team-info')?.addEventListener('click', () => showView('teaminfo'));

  // メニュー
  document.querySelectorAll('.top-menu-item').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      const view = el.dataset.view;
      if (view) showView(view);
    });
  });

  // カード一覧クリック
  document.getElementById('card-grid')?.addEventListener('click', e => {
    const card = e.target.closest('.card');
    if (card?.dataset.id) openDetail(card.dataset.id, 'list');
  });
  document.getElementById('search-grid')?.addEventListener('click', e => {
    const card = e.target.closest('.card');
    if (card?.dataset.id) openDetail(card.dataset.id, 'search');
  });

  // 新規追加
  document.getElementById('add-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const get = id => document.getElementById(id)?.value?.trim() || '';
    const companyUrl = get('add-companyUrl');
    if (companyUrl && !isSafeHttpUrl(companyUrl)) {
      showFormStatus('add-status', 'コーポレートサイトは http:// または https:// で始まるURLを入力してください。', true);
      return;
    }
    const cardData = {
      name: get('add-name'),
      company: get('add-company'),
      department: get('add-department'),
      title: get('add-title'),
      email: get('add-email'),
      address: get('add-address'),
      telCompany: get('add-tel'),
      mobile: get('add-mobile'),
      genre: get('add-genre'),
      where: get('add-where'),
      exchangeDate: get('add-exchangeDate'),
      companyUrl,
      notes: get('add-notes'),
      meal: '',
      meeting: '',
      mealEvents: [],
      meetingEvents: [],
    };
    try {
      await addCard(cardData);
      const syncResult = await syncToSheet(cardData);
      const statusMsg = syncResult.ok ? '追加しました。' : '追加しましたが、スプレッドシートへの反映に失敗しました。';
      showFormStatus('add-status', statusMsg, !syncResult.ok);
      e.target.reset();
      showView('list');
    } catch (err) {
      showFormStatus('add-status', '追加に失敗しました: ' + err.message, true);
    }
  });

  // 詳細: 保存・キャンセル・削除
  document.getElementById('detail-save-btn')?.addEventListener('click', async () => {
    const data = collectDetailData();
    if (data.companyUrl && !isSafeHttpUrl(data.companyUrl)) {
      alert('コーポレートサイトは http:// または https:// で始まるURLを入力してください。');
      return;
    }
    try {
      await updateCard(state.currentDetailId, data);
      showView(state.previousView || 'list');
    } catch (err) {
      alert('保存に失敗しました: ' + err.message);
    }
  });
  document.getElementById('detail-cancel-btn')?.addEventListener('click', () => showView(state.previousView || 'list'));
  document.getElementById('detail-delete-btn')?.addEventListener('click', async () => {
    if (!confirm('この名刺を削除しますか？')) return;
    try {
      await deleteCard(state.currentDetailId);
      showView(state.previousView || 'list');
    } catch (err) {
      alert('削除に失敗しました: ' + err.message);
    }
  });

  // 検索
  document.getElementById('search-input')?.addEventListener('input', renderSearch);
  document.getElementById('filter-meal')?.addEventListener('change', renderSearch);
  document.getElementById('filter-meeting')?.addEventListener('change', renderSearch);

  // 時系列
  document.getElementById('timeline-prev')?.addEventListener('click', () => {
    const m = state.timelineMonth;
    if (!m) { const events = getTimelineEvents(); if (events.length === 0) return; const last = new Date(events[events.length - 1].dateTs); state.timelineMonth = { year: last.getFullYear(), month: last.getMonth() + 1 }; }
    else { state.timelineMonth = m.month <= 1 ? { year: m.year - 1, month: 12 } : { year: m.year, month: m.month - 1 }; }
    renderTimeline();
  });
  document.getElementById('timeline-next')?.addEventListener('click', () => {
    const m = state.timelineMonth;
    if (!m) { const events = getTimelineEvents(); if (events.length === 0) return; const first = new Date(events[0].dateTs); state.timelineMonth = { year: first.getFullYear(), month: first.getMonth() + 1 }; }
    else { state.timelineMonth = m.month >= 12 ? { year: m.year + 1, month: 1 } : { year: m.year, month: m.month + 1 }; }
    renderTimeline();
  });
  document.getElementById('timeline-all-btn')?.addEventListener('click', () => { state.timelineMonth = null; renderTimeline(); });
  document.getElementById('timeline-filter-meal')?.addEventListener('change', renderTimeline);
  document.getElementById('timeline-filter-meeting')?.addEventListener('change', renderTimeline);

  // スプレッドシートURL保存
  document.getElementById('sheet-url-save')?.addEventListener('click', async () => {
    const url = document.getElementById('sheet-url-input')?.value?.trim() || '';
    try {
      await saveSheetUrl(url);
      showFormStatus('sheet-url-status', url ? 'URLを保存しました。' : 'URLを削除しました。');
    } catch (err) {
      showFormStatus('sheet-url-status', '保存に失敗: ' + err.message, true);
    }
  });

  // CSVインポート
  document.getElementById('eight-import-btn')?.addEventListener('click', async () => {
    const file = document.getElementById('eight-csv-input')?.files?.[0];
    if (!file) { showFormStatus('import-status', 'ファイルを選択してください。', true); return; }
    try {
      const text = await readFile(file);
      const cards = parseEightCSV(text);
      if (cards.length === 0) { showFormStatus('import-status', '有効なデータがありません。', true); return; }
      const batch = db.batch();
      cards.forEach(card => {
        const ref = db.collection('teams').doc(state.teamId).collection('cards').doc();
        batch.set(ref, {
          ...card,
          createdBy: state.user.uid,
          createdByName: state.user.displayName || state.user.email || '',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      });
      await batch.commit();
      showFormStatus('import-status', `${cards.length}件の名刺を読み込みました。`);
      document.getElementById('eight-csv-input').value = '';
    } catch (err) {
      showFormStatus('import-status', '読み込みに失敗: ' + err.message, true);
    }
  });

  // CSVエクスポート
  document.getElementById('export-all-btn')?.addEventListener('click', () => {
    if (state.cards.length === 0) { showFormStatus('import-status', 'データがありません。', true); return; }
    exportCSV(state.cards);
    showFormStatus('import-status', 'CSVをダウンロードしました。');
  });
}

function showFormStatus(elId, msg, isError = false) {
  const el = document.getElementById(elId);
  if (el) { el.textContent = msg; el.className = 'form-status ' + (isError ? 'error' : 'success'); }
}

/* ========== 初期化 ========== */
function init() {
  setupAuth();
  setupTeam();
  setupEventHandlers();
}

init();
