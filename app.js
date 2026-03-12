/**
 * 名刺整理アプリ - メインロジック
 * 名刺エイトCSV + enrichment（追記）CSV をマージし、一覧・詳細・編集・エクスポートを提供
 */

const STORAGE_KEY = 'meishi-app-v2-data';
const STORAGE_KEY_SHEET_URL = 'meishi-app-v2-sheet-url';

function getSheetUrl() {
  return localStorage.getItem(STORAGE_KEY_SHEET_URL) || '';
}

function saveSheetUrl(url) {
  const u = (url || '').trim();
  if (u) localStorage.setItem(STORAGE_KEY_SHEET_URL, u);
  else localStorage.removeItem(STORAGE_KEY_SHEET_URL);
}

/** 会食1件: 時間/場所/同席者/メモ。打ち合わせ1件: 時間/オンライン・オフライン/同席者/メモ/議事録リンク。 */
/** デモ用ダミー名刺データ（初回表示用）。会食・打ち合わせは mealEvents / meetingEvents で1件ずつ。 */
const DEMO_DATA = [
  { id: 'demo-1', name: '山田 太郎', company: 'サンプル株式会社', companyUrl: 'https://example.com/sample', department: '営業本部', title: '部長', email: 'yamada@sample.co.jp', address: '東京都渋谷区道玄坂1-2-3', telCompany: '03-1234-5678', telDirect: '', mobile: '090-1111-2222', exchangeDate: '2024/01/15', genre: 'IT', where: '展示会2024', meal: 'あり', meeting: 'あり', mealEvents: [{ date: '2024/01/15', time: '12:00', place: '渋谷ランチ', attendees: '山田部長', memo: '初回' }, { date: '2024/02/10', time: '19:00', place: '銀座', attendees: '', memo: '' }, { date: '2024/03/05', time: '', place: '六本木', attendees: '佐藤', memo: '' }], meetingEvents: [{ date: '2024/01/20', time: '14:00', onlineOffline: 'オンライン', attendees: '担当者', memo: '', minutesLink: 'https://example.com/1', minutesMemo: '予算感の確認→OK、スケジュール合意', nextAction: '見積書を来週月曜までに送付' }, { date: '2024/02/28', time: '', onlineOffline: 'オフライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-2', name: '佐藤 花子', company: 'テスト商事', companyUrl: 'https://example.com/test-shoji', department: '企画課', title: '課長', email: 'sato@test.co.jp', address: '大阪府大阪市北区梅田4-5-6', telCompany: '06-9999-8888', telDirect: '', mobile: '', exchangeDate: '2024/02/20', genre: '小売', where: '業界交流会', meal: 'なし', meeting: 'あり', mealEvents: [], meetingEvents: [{ date: '2024/02/20', time: '10:00', onlineOffline: 'オフライン', attendees: '企画メンバー', memo: '', minutesLink: '', minutesMemo: '新規プロジェクトの方向性を議論', nextAction: '企画書ドラフト作成' }, { date: '2024/03/15', time: '', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: 'https://example.com/2', minutesMemo: '', nextAction: '' }, { date: '2024/04/01', time: '15:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-3', name: '鈴木 一郎', company: '株式会社ネクスト', companyUrl: 'https://example.com/next-inc', department: '経営企画部', title: '取締役', email: 'suzuki@next-inc.jp', address: '東京都港区六本木7-8-9', telCompany: '03-5555-6666', telDirect: '03-5555-6667', mobile: '080-3333-4444', exchangeDate: '2024/03/10', genre: 'コンサル', where: '経営者懇親会', meal: 'あり', meeting: 'あり', mealEvents: [{ date: '2024/03/10', time: '12:30', place: '六本木ヒルズ', attendees: '鈴木取締役', memo: '' }, { date: '2024/04/20', time: '', place: '社内', attendees: '', memo: '' }], meetingEvents: [{ date: '2024/03/12', time: '14:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: 'コンサル契約の条件すり合わせ', nextAction: '契約書確認' }, { date: '2024/04/08', time: '10:00', onlineOffline: 'オフライン', attendees: '経営企画', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/05/20', time: '', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: 'https://example.com/3', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-4', name: '高橋 美咲', company: 'メディアワークス', companyUrl: '', department: '編集部', title: '編集長', email: 'takahashi@media-w.jp', address: '東京都新宿区西新宿2-1-1', telCompany: '03-7777-8888', mobile: '090-5555-6666', exchangeDate: '2024/04/05', genre: 'メディア', where: '出版業界フォーラム', meal: 'あり', meeting: 'なし', mealEvents: [{ date: '2024/04/05', time: '19:00', place: '新宿', attendees: '編集部', memo: '' }, { date: '2024/05/18', time: '', place: '', attendees: '', memo: '' }, { date: '2024/06/02', time: '12:00', place: 'カフェ', attendees: '', memo: '' }], meetingEvents: [], imageUrl: '', notes: '' },
  { id: 'demo-5', name: '伊藤 健太', company: '製造技研', companyUrl: 'https://example.com/seizou-giken', department: '開発部', title: '部長', email: 'ito@seizou-giken.co.jp', address: '神奈川県横浜市西区みなとみらい3-4-5', telCompany: '045-111-2222', mobile: '090-7777-8888', exchangeDate: '2024/05/12', genre: '製造', where: '技術展示会', meal: 'なし', meeting: 'あり', mealEvents: [], meetingEvents: [{ date: '2024/05/12', time: '11:00', onlineOffline: 'オフライン', attendees: '開発部', memo: '', minutesLink: '', minutesMemo: '新製品のデモ実施、技術要件の確認', nextAction: '技術仕様書の共有' }, { date: '2024/06/10', time: '', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-6', name: '渡辺 真理子', company: 'ファイナンスパートナーズ', companyUrl: 'https://example.com/fp-holdings', department: '投資事業部', title: 'シニアマネージャー', email: 'watanabe@fp-holdings.jp', address: '東京都千代田区丸の内1-1-1', telCompany: '03-2222-3333', telDirect: '03-2222-3334', mobile: '080-9999-0000', exchangeDate: '2024/06/01', genre: '金融', where: '投資家向けセミナー', meal: 'あり', meeting: 'あり', mealEvents: [{ date: '2024/06/01', time: '12:00', place: '丸の内', attendees: '', memo: '' }, { date: '2024/07/12', time: '19:00', place: '銀座', attendees: '渡辺氏', memo: '' }], meetingEvents: [{ date: '2024/06/05', time: '14:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: 'https://example.com/6a', minutesMemo: '投資スキームの提案', nextAction: '提案資料の修正' }, { date: '2024/06/20', time: '', onlineOffline: 'オフライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/07/01', time: '10:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-7', name: '中村 翔', company: 'クラウドソリューションズ', companyUrl: 'https://example.com/cloud-sol', department: '営業部', title: 'マネージャー', email: 'nakamura@cloud-sol.co.jp', address: '東京都品川区東品川1-2-3', telCompany: '03-4444-5555', mobile: '090-1212-3434', exchangeDate: '2024/06/18', genre: 'IT', where: 'クラウドEXPO', meal: 'あり', meeting: 'あり', mealEvents: [{ date: '2024/06/18', time: '', place: '会場内', attendees: '', memo: '' }, { date: '2024/07/05', time: '12:00', place: '品川', attendees: '中村氏', memo: '' }], meetingEvents: [{ date: '2024/06/25', time: '15:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/07/10', time: '', onlineOffline: 'オフライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/07/25', time: '10:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: 'https://example.com/7', minutesMemo: 'クラウド移行の進捗共有', nextAction: '移行スケジュール確定' }], imageUrl: '', notes: '' },
  { id: 'demo-8', name: '小林 恵子', company: 'グローバルトレード', companyUrl: '', department: '海外事業部', title: '部長', email: 'kobayashi@global-trade.jp', address: '東京都中央区銀座5-6-7', telCompany: '03-6666-7777', telDirect: '03-6666-7778', mobile: '080-5656-7878', exchangeDate: '2024/07/02', genre: '商社', where: '貿易フェア', meal: 'なし', meeting: 'あり', mealEvents: [], meetingEvents: [{ date: '2024/07/02', time: '14:00', onlineOffline: 'オフライン', attendees: '海外事業部', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/08/15', time: '', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-9', name: '加藤 大輔', company: 'リーガルオフィス加藤', companyUrl: 'https://example.com/legal-kato', department: '', title: '弁護士', email: 'kato@legal-kato.jp', address: '東京都渋谷区渋谷2-3-4', telCompany: '03-8888-9999', mobile: '090-9090-1212', exchangeDate: '2024/08/20', genre: '法務', where: '経営者交流会', meal: 'あり', meeting: 'あり', mealEvents: [{ date: '2024/08/20', time: '19:00', place: '渋谷', attendees: '加藤弁護士', memo: '' }, { date: '2024/09/03', time: '', place: '', attendees: '', memo: '' }], meetingEvents: [{ date: '2024/08/22', time: '10:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: 'https://example.com/9', minutesMemo: '契約書レビュー、リスク項目の洗い出し', nextAction: '修正案を金曜までに返送' }, { date: '2024/09/10', time: '', onlineOffline: 'オフライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/09/28', time: '15:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
  { id: 'demo-10', name: '吉田 直樹', company: 'マーケットリサーチ', companyUrl: 'https://example.com/market-research', department: 'リサーチ部', title: 'ディレクター', email: 'yoshida@market-research.jp', address: '東京都目黒区目黒1-2-3', telCompany: '03-1010-2020', mobile: '080-3030-4040', exchangeDate: '2024/09/05', genre: '調査・分析', where: 'マーケティングカンファレンス', meal: 'なし', meeting: 'あり', mealEvents: [], meetingEvents: [{ date: '2024/09/05', time: '11:00', onlineOffline: 'オンライン', attendees: 'リサーチ', memo: '', minutesLink: '', minutesMemo: '市場調査レポートの方針決定', nextAction: '調査項目リスト作成' }, { date: '2024/09/20', time: '', onlineOffline: 'オフライン', attendees: '', memo: '', minutesLink: '', minutesMemo: '', nextAction: '' }, { date: '2024/10/05', time: '14:00', onlineOffline: 'オンライン', attendees: '', memo: '', minutesLink: 'https://example.com/10', minutesMemo: '', nextAction: '' }], imageUrl: '', notes: '' },
];

// 名刺エイトCSVで使われうるヘッダー名の候補（UTF-8想定）
const EIGHT_HEADER_MAP = {
  company: ['会社名'],
  department: ['部署名'],
  title: ['役職'],
  name: ['氏名'],
  email: ['e-mail', 'メール', 'email'],
  postal: ['郵便番号'],
  address: ['住所'],
  telCompany: ['TEL会社', 'TEL会社番号'],
  telDept: ['TEL部門', 'TEL部門番号'],
  telDirect: ['TEL直通', 'TEL直通番号'],
  fax: ['FAX'],
  mobile: ['携帯電話'],
  url: ['URL'],
  exchangeDate: ['名刺交換日'],
  tags: ['タグ', 'ラベル'],
};

const ENRICHMENT_HEADER_MAP = {
  name: ['氏名'],
  company: ['会社名'],
  genre: ['会社のジャンル', 'ジャンル', '会社ジャンル'],
  where: ['どこで会ったか', '会った場所', '場所'],
  meal: ['会食の有無', '会食'],
  meeting: ['打ち合わせの有無', '打ち合わせ'],
  mealDate: ['会食日'],
  meetingDate: ['打ち合わせ日'],
  mealTime: ['会食時刻', '会食時間'],
  meetingTime: ['打ち合わせ時刻', '打ち合わせ時間'],
  notes: ['備考', 'メモ', 'notes'],
};

function normalizeHeader(str) {
  return (str || '').trim().replace(/^[\uFEFF]+/, '');
}

function parseCSV(text) {
  const lines = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if ((c === '\n' || c === '\r') && !inQuotes) {
      if (current) lines.push(current);
      current = '';
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else {
      current += c;
    }
  }
  if (current) lines.push(current);

  return lines.map(line => {
    const row = [];
    let cell = '';
    inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        inQuotes = !inQuotes;
      } else if ((c === ',' || c === '，') && !inQuotes) {
        row.push(cell);
        cell = '';
      } else {
        cell += c;
      }
    }
    row.push(cell);
    return row;
  });
}

function mapRowToObject(row, headerRow, headerMap) {
  const obj = {};
  const normalizedHeaders = headerRow.map(normalizeHeader);
  for (const [key, candidates] of Object.entries(headerMap)) {
    const idx = normalizedHeaders.findIndex(h =>
      candidates.some(c => h === c || h.includes(c))
    );
    if (idx >= 0 && row[idx] !== undefined) {
      obj[key] = String(row[idx]).trim();
    } else {
      obj[key] = '';
    }
  }
  return obj;
}

function parseEightCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const headerRow = rows[0];
  const data = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.every(cell => !String(cell).trim())) continue;
    const obj = mapRowToObject(row, headerRow, EIGHT_HEADER_MAP);
    obj.id = makeId(obj.name, obj.company, i);
    obj.companyUrl = '';
    obj.genre = '';
    obj.where = '';
    obj.meal = '';
    obj.meeting = '';
    obj.mealDate = '';
    obj.meetingDate = '';
    obj.mealTime = '';
    obj.meetingTime = '';
    obj.imageUrl = '';
    obj.notes = '';
    data.push(obj);
  }
  return data;
}

function parseEnrichmentCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const headerRow = rows[0];
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.every(cell => !String(cell).trim())) continue;
    list.push(mapRowToObject(row, headerRow, ENRICHMENT_HEADER_MAP));
  }
  return list;
}

function makeId(name, company, fallbackIndex) {
  return `${String(name).trim()}|${String(company).trim()}|${fallbackIndex}`;
}

function mergeEnrichment(cards, enrichmentList) {
  const byKey = new Map();
  enrichmentList.forEach(e => {
    const key = makeId(e.name, e.company, 0).split('|').slice(0, 2).join('|');
    byKey.set(key, e);
  });
  return cards.map(c => {
    const key = makeId(c.name, c.company, 0).split('|').slice(0, 2).join('|');
    const e = byKey.get(key);
    if (e) {
      return {
        ...c,
        genre: e.genre || c.genre,
        where: e.where || c.where,
        meal: e.meal || c.meal,
        meeting: e.meeting || c.meeting,
        mealDate: e.mealDate ?? c.mealDate ?? '',
        meetingDate: e.meetingDate ?? c.meetingDate ?? '',
        mealTime: e.mealTime ?? c.mealTime ?? '',
        meetingTime: e.meetingTime ?? c.meetingTime ?? '',
        notes: e.notes ?? c.notes ?? '',
      };
    }
    return c;
  });
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveData(cards) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

/** 起動時に常にDEMO_DATAでlocalStorageを上書きする（会食・打ち合わせの時系列ダミーを確実に表示）。 */
function getInitialCards() {
  const withImages = DEMO_DATA.map(c => ({
    ...c,
    imageUrl: (c.imageUrl || '').trim() || makeDummyCardImageUrl(c.name, c.company),
    mealTime: c.mealTime ?? '',
    meetingTime: c.meetingTime ?? '',
    notes: c.notes ?? '',
  }));
  saveData(withImages);
  return withImages;
}

let state = { cards: getInitialCards(), currentDetailId: null, previousView: 'list', currentView: 'top', timelineMonth: null };

function parseDateStr(s) {
  const v = String(s || '').trim().replace(/\//g, '-');
  if (!v) return null;
  const m = v.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mon = parseInt(m[2], 10);
  const d = parseInt(m[3], 10);
  if (mon < 1 || mon > 12 || d < 1 || d > 31) return null;
  const t = new Date(y, mon - 1, d).getTime();
  return isNaN(t) ? null : t;
}

function formatDateLabel(dateStr) {
  const v = String(dateStr || '').trim().replace(/-/g, '/');
  if (!v) return '';
  const m = v.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (!m) return v;
  return `${parseInt(m[1], 10)}年${parseInt(m[2], 10)}月${parseInt(m[3], 10)}日`;
}

function formatDateLabelWithTime(dateStr, timeStr) {
  const datePart = formatDateLabel(dateStr);
  if (!datePart) return '';
  const t = String(timeStr || '').trim();
  return t ? `${datePart} ${t}` : datePart;
}

function addTimelineEventsFromDates(events, dateStr, type, typeLabel, timeStr, cardOrNull) {
  const add = (dStr, tStr) => {
    const ts = parseDateStr(dStr);
    if (ts == null) return;
    const normalized = String(dStr || '').trim().replace(/-/g, '/');
    events.push({
      dateTs: ts,
      dateStr: normalized,
      type,
      typeLabel,
      timeStr: String(tStr || '').trim(),
      card: cardOrNull,
    });
  };
  const raw = String(dateStr || '').trim();
  if (!raw) return;
  const dates = raw.split(',').map(p => p.trim()).filter(Boolean);
  const times = String(timeStr || '').split(',').map(t => t.trim());
  dates.forEach((p, i) => add(p, times[i] ?? ''));
}

/** 時系列用: mealEvents/meetingEvents または旧 mealDate/mealTime からイベントを追加。 */
function addTimelineEventsFromCard(events, c, cardOrNull) {
  if ((c.exchangeDate || '').trim()) addTimelineEventsFromDates(events, c.exchangeDate, 'exchange', '会った日', '', cardOrNull);
  const mealList = c.mealEvents && c.mealEvents.length > 0 ? c.mealEvents : null;
  if (mealList) {
    mealList.forEach(ev => {
      if (!(ev.date || '').trim()) return;
      const ts = parseDateStr(ev.date);
      if (ts == null) return;
      const normalized = String(ev.date || '').trim().replace(/-/g, '/');
      events.push({ dateTs: ts, dateStr: normalized, type: 'meal', typeLabel: '会食', timeStr: String(ev.time || '').trim(), card: cardOrNull });
    });
  } else if ((c.mealDate || '').trim()) addTimelineEventsFromDates(events, c.mealDate, 'meal', '会食', c.mealTime || '', cardOrNull);
  const meetingList = c.meetingEvents && c.meetingEvents.length > 0 ? c.meetingEvents : null;
  if (meetingList) {
    meetingList.forEach(ev => {
      if (!(ev.date || '').trim()) return;
      const ts = parseDateStr(ev.date);
      if (ts == null) return;
      const normalized = String(ev.date || '').trim().replace(/-/g, '/');
      events.push({ dateTs: ts, dateStr: normalized, type: 'meeting', typeLabel: '打ち合わせ', timeStr: String(ev.time || '').trim(), card: cardOrNull, minutesMemo: ev.minutesMemo || '', nextAction: ev.nextAction || '', minutesLink: ev.minutesLink || '' });
    });
  } else if ((c.meetingDate || '').trim()) addTimelineEventsFromDates(events, c.meetingDate, 'meeting', '打ち合わせ', c.meetingTime || '', cardOrNull);
}

/** 時系列用: 名刺から「日付＋種別」イベントの配列を生成（日付昇順）。 */
function getTimelineEvents() {
  const events = [];
  state.cards.forEach(c => addTimelineEventsFromCard(events, c, c));
  events.sort((a, b) => a.dateTs - b.dateTs);
  return events;
}

/** 1件の名刺から時系列イベントを取得（詳細用）。 */
function getTimelineEventsForCard(c) {
  const events = [];
  addTimelineEventsFromCard(events, c, null);
  events.sort((a, b) => a.dateTs - b.dateTs);
  return events;
}

function getFilteredTimelineEvents() {
  let events = getTimelineEvents();
  const month = state.timelineMonth;
  if (month) {
    const y = month.year;
    const m = month.month;
    events = events.filter(e => {
      const d = new Date(e.dateTs);
      return d.getFullYear() === y && d.getMonth() === m - 1;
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

function isDateInRange(dateStr, startStr, endStr) {
  if (!dateStr || !startStr || !endStr) return false;
  let start = parseDateStr(startStr);
  let end = parseDateStr(endStr);
  if (start == null || end == null) return false;
  if (start > end) { const tmp = start; start = end; end = tmp; }
  const dates = String(dateStr).split(',').map(s => s.trim()).filter(Boolean);
  for (const d of dates) {
    const t = parseDateStr(d);
    if (t != null && t >= start && t <= end) return true;
  }
  return false;
}

function getMealDatesStr(c) {
  if (c.mealEvents && c.mealEvents.length > 0) return c.mealEvents.map(e => e.date).filter(Boolean).join(', ');
  return c.mealDate ?? '';
}

function getMeetingDatesStr(c) {
  if (c.meetingEvents && c.meetingEvents.length > 0) return c.meetingEvents.map(e => e.date).filter(Boolean).join(', ');
  return c.meetingDate ?? '';
}

function getFilteredCards() {
  const searchEl = document.getElementById('search-input');
  const q = (searchEl?.value || '').trim().toLowerCase();
  const mealOnly = document.getElementById('filter-meal')?.checked ?? false;
  const meetingOnly = document.getElementById('filter-meeting')?.checked ?? false;
  const dateStart = document.getElementById('filter-date-start')?.value?.trim() ?? '';
  const dateEnd = document.getElementById('filter-date-end')?.value?.trim() ?? '';
  const byExchange = document.getElementById('filter-by-exchange')?.checked ?? false;
  const byMealDate = document.getElementById('filter-by-mealDate')?.checked ?? false;
  const byMeetingDate = document.getElementById('filter-by-meetingDate')?.checked ?? false;
  const hasDateRange = !!(dateStart && dateEnd);
  const useDateFilter = hasDateRange && (byExchange || byMealDate || byMeetingDate);
  const useDateFilterAny = hasDateRange && !byExchange && !byMealDate && !byMeetingDate;

  return state.cards.filter(c => {
    if (q) {
      const meetingMemos = (c.meetingEvents || []).map(e => [e.minutesMemo, e.nextAction].filter(Boolean).join(' ')).join(' ');
      const searchable = [c.name, c.company, c.companyUrl, c.genre, c.where, c.department, c.title, meetingMemos].filter(Boolean).join(' ').toLowerCase();
      if (!searchable.includes(q)) return false;
    }
    if (mealOnly && !isTruthy(c.meal)) return false;
    if (meetingOnly && !isTruthy(c.meeting)) return false;
    if (useDateFilter) {
      const inExchange = byExchange && isDateInRange(c.exchangeDate ?? '', dateStart, dateEnd);
      const inMeal = byMealDate && isDateInRange(getMealDatesStr(c), dateStart, dateEnd);
      const inMeeting = byMeetingDate && isDateInRange(getMeetingDatesStr(c), dateStart, dateEnd);
      if (!inExchange && !inMeal && !inMeeting) return false;
    }
    if (useDateFilterAny) {
      const inExchange = isDateInRange(c.exchangeDate ?? '', dateStart, dateEnd);
      const inMeal = isDateInRange(getMealDatesStr(c), dateStart, dateEnd);
      const inMeeting = isDateInRange(getMeetingDatesStr(c), dateStart, dateEnd);
      if (!inExchange && !inMeal && !inMeeting) return false;
    }
    return true;
  });
}

function isTruthy(val) {
  const v = String(val || '').trim().toLowerCase();
  return v === '1' || v === 'あり' || v === 'yes' || v === 'true' || v === '○' || v === '〇';
}

function getInitials(name) {
  const n = String(name || '').trim();
  if (!n) return '?';
  const chars = n.replace(/\s+/g, '').split('');
  return chars.length >= 2 ? chars.slice(0, 2).join('') : chars[0] || '?';
}

/** 名刺風のダミー画像（SVGのData URL） */
function makeDummyCardImageUrl(name, company) {
  const n = String(name || '').trim() || '名前';
  const c = String(company || '').trim() || '会社名';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
    <rect width="320" height="200" fill="#1e3a5f"/>
    <rect x="16" y="16" width="288" height="168" rx="4" fill="#f8fafc"/>
    <text x="160" y="85" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="600" fill="#0f172a">${escapeSvgText(n)}</text>
    <text x="160" y="115" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#475569">${escapeSvgText(c)}</text>
    <rect x="16" y="140" width="288" height="2" fill="#e2e8f0"/>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
function escapeSvgText(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderCard(c) {
  const initials = escapeHtml(getInitials(c.name));
  const imgSrc = (c.imageUrl || '').trim();
  const imgPart = imgSrc
    ? `<div class="card-image"><img src="${escapeAttr(imgSrc)}" alt="" loading="lazy" onerror="this.style.display='none';var s=this.nextElementSibling;if(s)s.style.display='flex'"><span class="card-image-placeholder card-image-fallback" style="display:none">${initials}</span></div>`
    : `<div class="card-image card-image-placeholder">${initials}</div>`;
  const cardTimeline = getTimelineEventsForCard(c);
  const timelineHint = cardTimeline.length > 0
    ? cardTimeline.slice(0, 3).map(ev => `${formatDateLabelWithTime(ev.dateStr, ev.timeStr)} ${ev.typeLabel}`).join(' / ')
    : '';
  return `
    <article class="card" data-id="${escapeAttr(c.id)}">
      ${imgPart}
      <div class="card-name">${escapeHtml(c.name || '（氏名なし）')}</div>
      <div class="card-company">${escapeHtml(c.company || '')}${(c.companyUrl || '').trim() ? ` <a href="${escapeAttr(c.companyUrl)}" target="_blank" rel="noopener" class="company-link" title="コーポレートサイト" onclick="event.stopPropagation()">&#x1F517;</a>` : ''}</div>
      ${c.genre ? `<span class="tag">${escapeHtml(c.genre)}</span>` : ''}
      ${isTruthy(c.meal) ? '<span class="tag meal"></span>' : ''}
      ${isTruthy(c.meeting) ? '<span class="tag meeting"></span>' : ''}
      ${timelineHint ? `<div class="card-timeline-hint">${escapeHtml(timelineHint)}</div>` : ''}
      ${c.where ? `<div class="card-where">${escapeHtml(c.where)}</div>` : ''}
    </article>
  `;
}

function renderList() {
  const grid = document.getElementById('card-grid');
  const empty = document.getElementById('empty-state-list');
  const countEl = document.getElementById('card-count');
  if (!grid) return;

  countEl.textContent = state.cards.length === 0 ? '' : `全${state.cards.length}件`;

  if (state.cards.length === 0) {
    grid.innerHTML = '';
    if (empty) empty.classList.remove('hidden');
    return;
  }
  if (empty) empty.classList.add('hidden');
  grid.innerHTML = state.cards.map(renderCard).join('');
}

function renderSearch() {
  const grid = document.getElementById('search-grid');
  const empty = document.getElementById('empty-state-search');
  const countEl = document.getElementById('search-count');
  const filtered = getFilteredCards();
  if (!grid) return;

  countEl.textContent = state.cards.length === 0 ? '' : `全${state.cards.length}件中 ${filtered.length}件`;

  if (filtered.length === 0) {
    grid.innerHTML = '';
    if (empty) empty.classList.remove('hidden');
    return;
  }
  if (empty) empty.classList.add('hidden');
  grid.innerHTML = filtered.map(renderCard).join('');
}

function renderTimelineItem(event) {
  const c = event.card;
  const initials = escapeHtml(getInitials(c.name));
  const imgSrc = (c.imageUrl || '').trim();
  const thumb = imgSrc
    ? `<img src="${escapeAttr(imgSrc)}" alt="" loading="lazy" onerror="this.style.display='none';var s=this.nextElementSibling;if(s)s.style.display='flex'"><span class="timeline-thumb-fallback" style="display:none">${initials}</span>`
    : `<span class="timeline-thumb-initials">${initials}</span>`;
  const typeLabelWithTime = event.timeStr ? `${event.typeLabel} ${event.timeStr}` : event.typeLabel;
  const typeClass = event.type === 'meal' ? 'timeline-type meal' : event.type === 'meeting' ? 'timeline-type meeting' : 'timeline-type exchange';
  const memoPreview = (event.minutesMemo || '').trim();
  const actionPreview = (event.nextAction || '').trim();
  const memoHtml = memoPreview ? `<div class="timeline-card-memo">${escapeHtml(memoPreview.length > 40 ? memoPreview.slice(0, 40) + '…' : memoPreview)}</div>` : '';
  const actionHtml = actionPreview ? `<div class="timeline-card-action">▶ ${escapeHtml(actionPreview.length > 30 ? actionPreview.slice(0, 30) + '…' : actionPreview)}</div>` : '';
  return `
    <article class="timeline-card" data-id="${escapeAttr(c.id)}">
      <div class="timeline-card-thumb">${thumb}</div>
      <div class="timeline-card-body">
        <div class="timeline-card-name">${escapeHtml(c.name || '')}</div>
        <div class="timeline-card-company">${escapeHtml(c.company || '')}</div>
        <span class="${typeClass}">${escapeHtml(typeLabelWithTime)}</span>
        ${memoHtml}${actionHtml}
      </div>
    </article>
  `;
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
    if (empty) empty.classList.remove('hidden');
    return;
  }
  if (empty) empty.classList.add('hidden');

  const byDate = new Map();
  events.forEach(ev => {
    const key = ev.dateStr;
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key).push(ev);
  });

  const sortedDates = Array.from(byDate.keys()).sort((a, b) => (parseDateStr(a) || 0) - (parseDateStr(b) || 0));
  let html = '';
  sortedDates.forEach(dateStr => {
    const label = formatDateLabel(dateStr);
    const groupEvents = byDate.get(dateStr);
    html += `<div class="timeline-date-group" data-date="${escapeAttr(dateStr)}">`;
    html += `<div class="timeline-date-label">${escapeHtml(label)}</div>`;
    groupEvents.forEach(ev => {
      html += renderTimelineItem(ev);
    });
    html += '</div>';
  });
  list.innerHTML = html;

  list.querySelectorAll('.timeline-card').forEach(el => {
    el.addEventListener('click', () => openDetail(el.dataset.id, 'timeline'));
  });
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const MAX_IMAGE_URL_LENGTH = 200000;

/** 詳細HTMLを組み立てて container に書き込み、画像アップロードのリスナーを登録する。表示先はモーダルでも詳細ビューでも共通。 */
function renderDetailContent(c, container) {
  if (!container) return;
  try {
    const mealVal = String(c.meal ?? '');
    const meetingVal = String(c.meeting ?? '');
    const mealDateVal = String(c.mealDate ?? '').replace(/-/g, '/');
    const meetingDateVal = String(c.meetingDate ?? '').replace(/-/g, '/');
    const rawImage = (c.imageUrl || '').trim();
    const hasImage = rawImage && rawImage.length <= MAX_IMAGE_URL_LENGTH;
    const initials = escapeHtml(getInitials(c.name));
    const safeInitialsAttr = escapeAttr(getInitials(c.name));
    const imgSection = hasImage
      ? `<div class="detail-image-wrap detail-card-visual" id="detail-card-image-wrap" data-initials="${safeInitialsAttr}"><img id="detail-card-image" src="${escapeAttr(rawImage)}" alt="名刺画像" class="detail-card-image" onerror="var w=document.getElementById('detail-card-image-wrap');if(w){w.innerHTML='<span class=\\'detail-initials\\'>'+w.getAttribute('data-initials')+'</span>';w.classList.add('detail-image-placeholder');}"></div>`
      : `<div class="detail-image-wrap detail-image-placeholder detail-card-visual" id="detail-card-image-wrap"><span class="detail-initials">${initials}</span></div>`;

    const mealTimeVal = String(c.mealTime ?? '').trim();
    const meetingTimeVal = String(c.meetingTime ?? '').trim();
    const personTimeline = getTimelineEventsForCard(c);
    const timelineHtml = personTimeline.length > 0
      ? personTimeline.map(ev => `<div class="detail-timeline-row"><span class="detail-timeline-date">${escapeHtml(formatDateLabelWithTime(ev.dateStr, ev.timeStr))}</span><span class="detail-timeline-type ${ev.type}">${escapeHtml(ev.typeLabel)}</span></div>`).join('')
      : '<p class="detail-timeline-empty">日付の登録がありません。</p>';

    container.innerHTML = `
    <div class="detail-section-title">名刺カード</div>
    <div class="detail-image-section">
      ${imgSection}
      <div class="detail-image-actions">
        <input type="file" id="detail-image-input" accept="image/*" class="hidden-input">
        <button type="button" id="detail-image-btn" class="btn btn-secondary">画像をアップロード／変更</button>
      </div>
    </div>
    <div class="detail-section-title">この人の時系列</div>
    <div class="detail-timeline-block">${timelineHtml}</div>
    <div class="detail-section-title">基本情報（名刺エイト）</div>
    <div class="detail-row"><label>氏名</label><div class="value">${escapeHtml(c.name || '')}</div></div>
    <div class="detail-row"><label>会社名</label><div class="value">${escapeHtml(c.company || '')}</div></div>
    <div class="detail-row"><label>コーポレートサイト</label><div class="value">${(c.companyUrl || '').trim() ? `<a href="${escapeAttr(c.companyUrl)}" target="_blank" rel="noopener">${escapeHtml(c.companyUrl)}</a>` : '未登録'}</div></div>
    <div class="detail-row"><label>部署</label><div class="value">${escapeHtml(c.department || '')}</div></div>
    <div class="detail-row"><label>役職</label><div class="value">${escapeHtml(c.title || '')}</div></div>
    <div class="detail-row"><label>メール</label><div class="value">${escapeHtml(c.email || '')}</div></div>
    <div class="detail-row"><label>住所</label><div class="value">${escapeHtml(c.address || '')}</div></div>
    <div class="detail-row"><label>TEL</label><div class="value">${escapeHtml([c.telCompany, c.telDept, c.telDirect, c.mobile].filter(Boolean).join(' / '))}</div></div>
    <div class="detail-row"><label>名刺交換日</label><div class="value">${escapeHtml(c.exchangeDate || '')}</div></div>
    <div class="detail-section-title">追記項目（編集可能）</div>
    <div class="detail-row editable">
      <label>コーポレートサイトURL</label>
      <input type="url" id="edit-companyUrl" value="${escapeAttr(c.companyUrl || '')}" placeholder="https://example.com">
    </div>
    <div class="detail-row editable">
      <label>会社のジャンル</label>
      <input type="text" id="edit-genre" value="${escapeAttr(c.genre || '')}" placeholder="IT、製造、小売など">
    </div>
    <div class="detail-row editable">
      <label>どこで会ったか</label>
      <input type="text" id="edit-where" value="${escapeAttr(c.where || '')}" placeholder="展示会、交流会など">
    </div>
    <div class="detail-row editable">
      <label>会食の有無</label>
      <select id="edit-meal">
        <option value="">未設定</option>
        <option value="あり" ${mealVal === 'あり' || isTruthy(c.meal) ? 'selected' : ''}>あり</option>
        <option value="なし" ${mealVal === 'なし' ? 'selected' : ''}>なし</option>
      </select>
    </div>
    <div class="detail-row editable">
      <label>打ち合わせの有無</label>
      <select id="edit-meeting">
        <option value="">未設定</option>
        <option value="あり" ${meetingVal === 'あり' || isTruthy(c.meeting) ? 'selected' : ''}>あり</option>
        <option value="なし" ${meetingVal === 'なし' ? 'selected' : ''}>なし</option>
      </select>
    </div>
    <div class="detail-section-subtitle">会食　1件ずつ入力（時間/場所/同席者/メモ）</div>
    <div id="edit-mealDates-container" class="detail-multi-rows">
      ${(() => {
        const list = (c.mealEvents && c.mealEvents.length > 0) ? c.mealEvents : (() => {
          const dates = (c.mealDate || '').split(',').map(s => s.trim()).filter(Boolean);
          const times = (c.mealTime || '').split(',').map(s => s.trim());
          return dates.length ? dates.map((d, i) => ({ date: d.replace(/-/g, '/'), time: times[i] || '', place: '', attendees: '', memo: '' })) : [];
        })();
        if (list.length === 0) list.push({ date: '', time: '', place: '', attendees: '', memo: '' });
        return list.map(ev => `
          <div class="detail-multi-row meal-date-row">
            <label class="detail-multi-label">日付</label>
            <input type="text" class="edit-meal-date" value="${escapeAttr(ev.date)}" placeholder="YYYY/MM/DD">
            <label class="detail-multi-label">時間</label>
            <input type="time" class="edit-meal-time" value="${escapeAttr(ev.time || '')}">
            <label class="detail-multi-label">場所</label>
            <input type="text" class="edit-meal-place" value="${escapeAttr(ev.place || '')}" placeholder="例: 銀座">
            <label class="detail-multi-label">同席者</label>
            <input type="text" class="edit-meal-attendees" value="${escapeAttr(ev.attendees || '')}" placeholder="例: 山田部長">
            <label class="detail-multi-label">メモ</label>
            <input type="text" class="edit-meal-memo" value="${escapeAttr(ev.memo || '')}" placeholder="メモ">
            <button type="button" class="btn-remove-row" aria-label="この行を削除">削除</button>
          </div>`).join('');
      })()}
    </div>
    <button type="button" id="edit-meal-date-add" class="btn btn-secondary btn-add-row">会食を1件追加</button>
    <div class="detail-section-subtitle">打ち合わせ　1件ずつ入力（時間/オンライン・オフライン/同席者/メモ/議事録リンク）</div>
    <div id="edit-meetingDates-container" class="detail-multi-rows">
      ${(() => {
        const list = (c.meetingEvents && c.meetingEvents.length > 0) ? c.meetingEvents : (() => {
          const dates = (c.meetingDate || '').split(',').map(s => s.trim()).filter(Boolean);
          const times = (c.meetingTime || '').split(',').map(s => s.trim());
          return dates.length ? dates.map((d, i) => ({ date: d.replace(/-/g, '/'), time: times[i] || '', onlineOffline: '', attendees: '', memo: '', minutesLink: '' })) : [];
        })();
        if (list.length === 0) list.push({ date: '', time: '', onlineOffline: '', attendees: '', memo: '', minutesLink: '' });
        return list.map(ev => `
          <div class="detail-multi-row meeting-date-row">
            <label class="detail-multi-label">日付</label>
            <input type="text" class="edit-meeting-date" value="${escapeAttr(ev.date)}" placeholder="YYYY/MM/DD">
            <label class="detail-multi-label">時間</label>
            <input type="time" class="edit-meeting-time" value="${escapeAttr(ev.time || '')}">
            <label class="detail-multi-label">オンライン・オフライン</label>
            <select class="edit-meeting-onlineOffline"><option value="">—</option><option value="オンライン" ${ev.onlineOffline === 'オンライン' ? 'selected' : ''}>オンライン</option><option value="オフライン" ${ev.onlineOffline === 'オフライン' ? 'selected' : ''}>オフライン</option></select>
            <label class="detail-multi-label">同席者</label>
            <input type="text" class="edit-meeting-attendees" value="${escapeAttr(ev.attendees || '')}" placeholder="例: 担当者">
            <label class="detail-multi-label">メモ</label>
            <input type="text" class="edit-meeting-memo" value="${escapeAttr(ev.memo || '')}" placeholder="メモ">
            <label class="detail-multi-label">議事録リンク</label>
            <input type="url" class="edit-meeting-minutesLink" value="${escapeAttr(ev.minutesLink || '')}" placeholder="https://...">
            <label class="detail-multi-label">議事メモ</label>
            <textarea class="edit-meeting-minutesMemo" rows="2" placeholder="要点メモ">${escapeHtml(ev.minutesMemo || '')}</textarea>
            <label class="detail-multi-label">次のアクション</label>
            <input type="text" class="edit-meeting-nextAction" value="${escapeAttr(ev.nextAction || '')}" placeholder="例: 見積書を送付">
            <button type="button" class="btn-remove-row" aria-label="この行を削除">削除</button>
          </div>`).join('');
      })()}
    </div>
    <button type="button" id="edit-meeting-date-add" class="btn btn-secondary btn-add-row">打ち合わせを1件追加</button>
    <div class="detail-row editable">
      <label>備考</label>
      <textarea id="edit-notes" rows="3" placeholder="メモや追記事項">${escapeHtml(c.notes || '')}</textarea>
    </div>
  `;

    const inputEl = container.querySelector('#detail-image-input');
    const btnEl = container.querySelector('#detail-image-btn');
    if (btnEl) btnEl.addEventListener('click', () => inputEl?.click());
    if (inputEl) inputEl.addEventListener('change', function () {
      const file = this.files?.[0];
      if (!file || !file.type.startsWith('image/')) return;
      if (file.size > MAX_IMAGE_SIZE) {
        alert('画像は2MB以下にしてください。');
        this.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result;
        if (!dataUrl || typeof dataUrl !== 'string') return;
        c.imageUrl = dataUrl;
        saveData(state.cards);
        renderList();
        renderSearch();
        renderTimeline();
        const section = container.querySelector('.detail-image-section');
        const oldWrap = section?.firstElementChild;
        if (section && oldWrap) {
          const newWrap = document.createElement('div');
          newWrap.className = 'detail-image-wrap detail-card-visual';
          const img = document.createElement('img');
          img.src = dataUrl;
          img.alt = '名刺画像';
          img.className = 'detail-card-image';
          newWrap.appendChild(img);
          section.replaceChild(newWrap, oldWrap);
        }
      };
      reader.readAsDataURL(file);
      this.value = '';
    });
  const mealContainer = container.querySelector('#edit-mealDates-container');
  const meetingContainer = container.querySelector('#edit-meetingDates-container');
  const addMealRow = () => {
    if (!mealContainer) return;
    const row = document.createElement('div');
    row.className = 'detail-multi-row meal-date-row';
    row.innerHTML = `
      <label class="detail-multi-label">日付</label>
      <input type="text" class="edit-meal-date" placeholder="YYYY/MM/DD">
      <label class="detail-multi-label">時間</label>
      <input type="time" class="edit-meal-time">
      <label class="detail-multi-label">場所</label>
      <input type="text" class="edit-meal-place" placeholder="例: 銀座">
      <label class="detail-multi-label">同席者</label>
      <input type="text" class="edit-meal-attendees" placeholder="例: 山田部長">
      <label class="detail-multi-label">メモ</label>
      <input type="text" class="edit-meal-memo" placeholder="メモ">
      <button type="button" class="btn-remove-row" aria-label="この行を削除">削除</button>`;
    mealContainer.appendChild(row);
    row.querySelector('.btn-remove-row')?.addEventListener('click', () => row.remove());
  };
  const addMeetingRow = () => {
    if (!meetingContainer) return;
    const row = document.createElement('div');
    row.className = 'detail-multi-row meeting-date-row';
    row.innerHTML = `
      <label class="detail-multi-label">日付</label>
      <input type="text" class="edit-meeting-date" placeholder="YYYY/MM/DD">
      <label class="detail-multi-label">時間</label>
      <input type="time" class="edit-meeting-time">
      <label class="detail-multi-label">オンライン・オフライン</label>
      <select class="edit-meeting-onlineOffline"><option value="">—</option><option value="オンライン">オンライン</option><option value="オフライン">オフライン</option></select>
      <label class="detail-multi-label">同席者</label>
      <input type="text" class="edit-meeting-attendees" placeholder="例: 担当者">
      <label class="detail-multi-label">メモ</label>
      <input type="text" class="edit-meeting-memo" placeholder="メモ">
      <label class="detail-multi-label">議事録リンク</label>
      <input type="url" class="edit-meeting-minutesLink" placeholder="https://...">
      <label class="detail-multi-label">議事メモ</label>
      <textarea class="edit-meeting-minutesMemo" rows="2" placeholder="要点メモ"></textarea>
      <label class="detail-multi-label">次のアクション</label>
      <input type="text" class="edit-meeting-nextAction" placeholder="例: 見積書を送付">
      <button type="button" class="btn-remove-row" aria-label="この行を削除">削除</button>`;
    meetingContainer.appendChild(row);
    row.querySelector('.btn-remove-row')?.addEventListener('click', () => row.remove());
  };
  container.querySelector('#edit-meal-date-add')?.addEventListener('click', addMealRow);
  container.querySelector('#edit-meeting-date-add')?.addEventListener('click', addMeetingRow);
  mealContainer?.querySelectorAll('.btn-remove-row').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('.meal-date-row')?.remove());
  });
  meetingContainer?.querySelectorAll('.btn-remove-row').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('.meeting-date-row')?.remove());
  });
  } catch (err) {
    console.error('renderDetailContent error', err);
    container.innerHTML = '<p class="detail-timeline-empty">読み込み中にエラーが発生しました。</p><p class="detail-timeline-empty">' + escapeHtml(c.name || '') + '</p>';
  }
}

/** 名刺を詳細ビューで開く。fromView は戻り先（'list' | 'search' | 'timeline'）。 */
function openDetail(id, fromView) {
  if (!id) return;
  const c = state.cards.find(x => x.id === id);
  if (!c) return;
  state.currentDetailId = id;
  state.previousView = fromView || 'list';
  showView('detail');
}

function closeDetail() {
  const prev = state.previousView || 'list';
  state.currentDetailId = null;
  showView(prev);
}

function saveDetail() {
  const id = state.currentDetailId;
  const c = state.cards.find(x => x.id === id);
  if (!c) { closeDetail(); return; }
  c.companyUrl = document.getElementById('edit-companyUrl')?.value?.trim() ?? '';
  c.genre = document.getElementById('edit-genre')?.value?.trim() ?? '';
  c.where = document.getElementById('edit-where')?.value?.trim() ?? '';
  c.meal = document.getElementById('edit-meal')?.value?.trim() ?? '';
  c.meeting = document.getElementById('edit-meeting')?.value?.trim() ?? '';
  const mealRows = document.querySelectorAll('#edit-mealDates-container .meal-date-row');
  c.mealEvents = [];
  mealRows.forEach(row => {
    const dateVal = row.querySelector('.edit-meal-date')?.value?.trim() ?? '';
    if (!dateVal) return;
    c.mealEvents.push({
      date: dateVal.replace(/-/g, '/'),
      time: (row.querySelector('.edit-meal-time')?.value?.trim() ?? '').replace(/-/g, ':'),
      place: row.querySelector('.edit-meal-place')?.value?.trim() ?? '',
      attendees: row.querySelector('.edit-meal-attendees')?.value?.trim() ?? '',
      memo: row.querySelector('.edit-meal-memo')?.value?.trim() ?? '',
    });
  });
  const meetingRows = document.querySelectorAll('#edit-meetingDates-container .meeting-date-row');
  c.meetingEvents = [];
  meetingRows.forEach(row => {
    const dateVal = row.querySelector('.edit-meeting-date')?.value?.trim() ?? '';
    if (!dateVal) return;
    c.meetingEvents.push({
      date: dateVal.replace(/-/g, '/'),
      time: (row.querySelector('.edit-meeting-time')?.value?.trim() ?? '').replace(/-/g, ':'),
      onlineOffline: row.querySelector('.edit-meeting-onlineOffline')?.value?.trim() ?? '',
      attendees: row.querySelector('.edit-meeting-attendees')?.value?.trim() ?? '',
      memo: row.querySelector('.edit-meeting-memo')?.value?.trim() ?? '',
      minutesLink: row.querySelector('.edit-meeting-minutesLink')?.value?.trim() ?? '',
      minutesMemo: row.querySelector('.edit-meeting-minutesMemo')?.value?.trim() ?? '',
      nextAction: row.querySelector('.edit-meeting-nextAction')?.value?.trim() ?? '',
    });
  });
  c.notes = document.getElementById('edit-notes')?.value?.trim() ?? '';
  saveData(state.cards);
  renderList();
  renderSearch();
  renderTimeline();
  closeDetail();
}

function exportCSV(cards, enrichmentOnly) {
  const cols = enrichmentOnly
    ? ['氏名', '会社名', 'コーポレートサイト', '会社のジャンル', 'どこで会ったか', '会食の有無', '打ち合わせの有無', '会食日', '会食時間', '会食場所', '会食同席者', '会食メモ', '打ち合わせ日', '打ち合わせ時間', 'オンラインオフライン', '打ち合わせ同席者', '打ち合わせメモ', '議事録リンク', '議事メモ', '次のアクション', '備考']
    : ['氏名', '会社名', 'コーポレートサイト', '部署名', '役職', 'e-mail', '住所', 'TEL会社', 'TEL直通', '携帯電話', '名刺交換日', '会社のジャンル', 'どこで会ったか', '会食の有無', '打ち合わせの有無', '会食日', '会食時間', '会食場所', '会食同席者', '会食メモ', '打ち合わせ日', '打ち合わせ時間', 'オンラインオフライン', '打ち合わせ同席者', '打ち合わせメモ', '議事録リンク', '議事メモ', '次のアクション', '備考'];
  const escapeCsv = v => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const mealCols = ['会食日', '会食時間', '会食場所', '会食同席者', '会食メモ'];
  const meetingCols = ['打ち合わせ日', '打ち合わせ時間', 'オンラインオフライン', '打ち合わせ同席者', '打ち合わせメモ', '議事録リンク'];
  const keyMap = {
    '氏名': 'name', '会社名': 'company', '部署名': 'department', '役職': 'title',
    'e-mail': 'email', '住所': 'address', 'TEL会社': 'telCompany', 'TEL直通': 'telDirect', '携帯電話': 'mobile',
    '名刺交換日': 'exchangeDate', '会社のジャンル': 'genre', 'どこで会ったか': 'where', '会食の有無': 'meal', '打ち合わせの有無': 'meeting', '備考': 'notes',
  };
  const header = cols.join(',');
  const lines = [header];
  cards.forEach(c => {
    const row = {};
    cols.forEach(col => {
      if (keyMap[col]) row[col] = c[keyMap[col]] ?? '';
      else if (mealCols.includes(col)) {
        const key = { '会食日': 'date', '会食時間': 'time', '会食場所': 'place', '会食同席者': 'attendees', '会食メモ': 'memo' }[col];
        row[col] = (c.mealEvents && c.mealEvents.length) ? c.mealEvents.map(e => e[key] ?? '').join(', ') : '';
      } else if (meetingCols.includes(col)) {
        const key = { '打ち合わせ日': 'date', '打ち合わせ時間': 'time', 'オンラインオフライン': 'onlineOffline', '打ち合わせ同席者': 'attendees', '打ち合わせメモ': 'memo', '議事録リンク': 'minutesLink' }[col];
        row[col] = (c.meetingEvents && c.meetingEvents.length) ? c.meetingEvents.map(e => e[key] ?? '').join(', ') : '';
      }
    });
    lines.push(cols.map(col => escapeCsv(row[col] ?? '')).join(','));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = enrichmentOnly ? 'meishi-enrichment.csv' : 'meishi-all.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

function showStatus(msg, isError = false) {
  const el = document.getElementById('import-status');
  if (el) {
    el.textContent = msg;
    el.className = 'import-status ' + (isError ? 'error' : 'success');
  }
}

function showAddStatus(msg, isError = false) {
  const el = document.getElementById('add-status');
  if (el) {
    el.textContent = msg;
    el.className = 'form-status ' + (isError ? 'error' : 'success');
  }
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
  if (viewId === 'detail') {
    const body = document.getElementById('detail-view-body');
    const c = state.cards.find(x => x.id === state.currentDetailId);
    if (body && c) renderDetailContent(c, body);
  }
}

async function syncToSheet(card) {
  const url = getSheetUrl();
  if (!url) return { ok: true };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(card),
    });
    if (!res.ok) throw new Error(res.statusText || '送信に失敗しました');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function buildNewCard(formData) {
  const id = makeId(formData.name, formData.company, Date.now());
  const mealEvents = Array.isArray(formData.mealEvents) ? formData.mealEvents : [];
  const meetingEvents = Array.isArray(formData.meetingEvents) ? formData.meetingEvents : [];
  return {
    id,
    name: formData.name.trim(),
    company: formData.company.trim(),
    companyUrl: (formData.companyUrl || '').trim(),
    department: (formData.department || '').trim(),
    title: (formData.title || '').trim(),
    email: (formData.email || '').trim(),
    address: (formData.address || '').trim(),
    telCompany: (formData.telCompany || '').trim(),
    telDirect: '',
    mobile: (formData.mobile || '').trim(),
    exchangeDate: (formData.exchangeDate || '').trim(),
    genre: (formData.genre || '').trim(),
    where: (formData.where || '').trim(),
    meal: (formData.meal || '').trim(),
    meeting: (formData.meeting || '').trim(),
    mealEvents,
    meetingEvents,
    notes: (formData.notes || '').trim(),
    imageUrl: '',
  };
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('ファイルの読み込みに失敗しました'));
    r.readAsText(file, 'UTF-8');
  });
}

function init() {
  showView('top');

  document.getElementById('header-title')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('top');
  });
  document.getElementById('header-back')?.addEventListener('click', () => {
    if (state.currentView === 'detail') closeDetail();
    else showView('top');
  });

  document.querySelectorAll('.top-menu-item, .top-link').forEach(el => {
    el.addEventListener('click', (e) => {
      const view = el.dataset.view;
      if (view) {
        e.preventDefault();
        showView(view);
      }
    });
  });

  document.getElementById('card-grid')?.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card?.dataset.id) openDetail(card.dataset.id, 'list');
  });
  document.getElementById('search-grid')?.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card?.dataset.id) openDetail(card.dataset.id, 'search');
  });

  function addAddFormMealRow() {
    const container = document.getElementById('add-mealDates-container');
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'add-multi-row add-meal-date-row';
    row.innerHTML = `
      <label class="add-multi-label">日付</label>
      <input type="text" class="add-meal-date" placeholder="YYYY/MM/DD">
      <label class="add-multi-label">時間</label>
      <input type="time" class="add-meal-time">
      <label class="add-multi-label">場所</label>
      <input type="text" class="add-meal-place" placeholder="例: 銀座">
      <label class="add-multi-label">同席者</label>
      <input type="text" class="add-meal-attendees" placeholder="例: 山田部長">
      <label class="add-multi-label">メモ</label>
      <input type="text" class="add-meal-memo" placeholder="メモ">
      <button type="button" class="btn-remove-row" aria-label="この行を削除">削除</button>`;
    container.appendChild(row);
    row.querySelector('.btn-remove-row')?.addEventListener('click', () => row.remove());
  }
  function addAddFormMeetingRow() {
    const container = document.getElementById('add-meetingDates-container');
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'add-multi-row add-meeting-date-row';
    row.innerHTML = `
      <label class="add-multi-label">日付</label>
      <input type="text" class="add-meeting-date" placeholder="YYYY/MM/DD">
      <label class="add-multi-label">時間</label>
      <input type="time" class="add-meeting-time">
      <label class="add-multi-label">オンライン・オフライン</label>
      <select class="add-meeting-onlineOffline"><option value="">—</option><option value="オンライン">オンライン</option><option value="オフライン">オフライン</option></select>
      <label class="add-multi-label">同席者</label>
      <input type="text" class="add-meeting-attendees" placeholder="例: 担当者">
      <label class="add-multi-label">メモ</label>
      <input type="text" class="add-meeting-memo" placeholder="メモ">
      <label class="add-multi-label">議事録リンク</label>
      <input type="url" class="add-meeting-minutesLink" placeholder="https://...">
      <button type="button" class="btn-remove-row" aria-label="この行を削除">削除</button>`;
    container.appendChild(row);
    row.querySelector('.btn-remove-row')?.addEventListener('click', () => row.remove());
  }
  const addMealContainer = document.getElementById('add-mealDates-container');
  const addMeetingContainer = document.getElementById('add-meetingDates-container');
  if (addMealContainer && addMealContainer.children.length === 0) addAddFormMealRow();
  if (addMeetingContainer && addMeetingContainer.children.length === 0) addAddFormMeetingRow();
  document.getElementById('add-meal-date-add')?.addEventListener('click', addAddFormMealRow);
  document.getElementById('add-meeting-date-add')?.addEventListener('click', addAddFormMeetingRow);

  document.getElementById('add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const get = (id) => (form.querySelector('#' + id)?.value ?? '');
    const mealEvents = [];
    form.querySelectorAll('#add-mealDates-container .add-meal-date-row').forEach(row => {
      const d = row.querySelector('.add-meal-date')?.value?.trim() ?? '';
      if (!d) return;
      mealEvents.push({
        date: d.replace(/-/g, '/'),
        time: (row.querySelector('.add-meal-time')?.value?.trim() ?? '').replace(/-/g, ':'),
        place: row.querySelector('.add-meal-place')?.value?.trim() ?? '',
        attendees: row.querySelector('.add-meal-attendees')?.value?.trim() ?? '',
        memo: row.querySelector('.add-meal-memo')?.value?.trim() ?? '',
      });
    });
    const meetingEvents = [];
    form.querySelectorAll('#add-meetingDates-container .add-meeting-date-row').forEach(row => {
      const d = row.querySelector('.add-meeting-date')?.value?.trim() ?? '';
      if (!d) return;
      meetingEvents.push({
        date: d.replace(/-/g, '/'),
        time: (row.querySelector('.add-meeting-time')?.value?.trim() ?? '').replace(/-/g, ':'),
        onlineOffline: row.querySelector('.add-meeting-onlineOffline')?.value?.trim() ?? '',
        attendees: row.querySelector('.add-meeting-attendees')?.value?.trim() ?? '',
        memo: row.querySelector('.add-meeting-memo')?.value?.trim() ?? '',
        minutesLink: row.querySelector('.add-meeting-minutesLink')?.value?.trim() ?? '',
      });
    });
    const formData = {
      name: get('add-name'),
      company: get('add-company'),
      department: get('add-department'),
      title: get('add-title'),
      email: get('add-email'),
      address: get('add-address'),
      telCompany: get('add-tel'),
      mobile: get('add-mobile'),
      exchangeDate: get('add-exchangeDate'),
      genre: get('add-genre'),
      where: get('add-where'),
      meal: get('add-meal'),
      meeting: get('add-meeting'),
      mealEvents,
      meetingEvents,
      notes: get('add-notes')?.trim() ?? '',
    };
    const card = buildNewCard(formData);
    state.cards.push(card);
    saveData(state.cards);
    const syncResult = await syncToSheet(card);
    if (syncResult.ok) {
      showAddStatus(getSheetUrl() ? '追加しました。スプレッドシートへ反映しました。' : '追加しました。（スプレッドシートURL未設定のため反映していません）');
      form.reset();
      const mc = document.getElementById('add-mealDates-container');
      const mdc = document.getElementById('add-meetingDates-container');
      if (mc) { mc.innerHTML = ''; addAddFormMealRow(); }
      if (mdc) { mdc.innerHTML = ''; addAddFormMeetingRow(); }
      showView('list');
    } else {
      showAddStatus('アプリには追加しましたが、スプレッドシートへの反映に失敗しました: ' + syncResult.error, true);
    }
  });

  const sheetUrlInput = document.getElementById('sheet-url-input');
  const sheetUrlStatus = document.getElementById('sheet-url-status');
  if (sheetUrlInput) sheetUrlInput.value = getSheetUrl();
  document.getElementById('sheet-url-save')?.addEventListener('click', () => {
    const url = sheetUrlInput?.value?.trim() ?? '';
    saveSheetUrl(url);
    if (sheetUrlStatus) {
      sheetUrlStatus.textContent = url ? 'URLを保存しました。' : 'URLを削除しました。';
      sheetUrlStatus.className = 'form-status success';
    }
  });

  document.getElementById('search-input')?.addEventListener('input', renderSearch);
  document.getElementById('search-input')?.addEventListener('search', renderSearch);

  document.getElementById('timeline-prev')?.addEventListener('click', () => {
    const events = getTimelineEvents();
    if (events.length === 0) return;
    const m = state.timelineMonth;
    if (!m) {
      const last = new Date(events[events.length - 1].dateTs);
      state.timelineMonth = { year: last.getFullYear(), month: last.getMonth() + 1 };
    } else {
      if (m.month <= 1) state.timelineMonth = { year: m.year - 1, month: 12 };
      else state.timelineMonth = { year: m.year, month: m.month - 1 };
    }
    renderTimeline();
  });
  document.getElementById('timeline-next')?.addEventListener('click', () => {
    const events = getTimelineEvents();
    if (events.length === 0) return;
    const m = state.timelineMonth;
    if (!m) {
      const first = new Date(events[0].dateTs);
      state.timelineMonth = { year: first.getFullYear(), month: first.getMonth() + 1 };
    } else {
      if (m.month >= 12) state.timelineMonth = { year: m.year + 1, month: 1 };
      else state.timelineMonth = { year: m.year, month: m.month + 1 };
    }
    renderTimeline();
  });
  document.getElementById('timeline-all-btn')?.addEventListener('click', () => {
    state.timelineMonth = null;
    renderTimeline();
  });
  document.getElementById('timeline-filter-meal')?.addEventListener('change', renderTimeline);
  document.getElementById('timeline-filter-meeting')?.addEventListener('change', renderTimeline);
  document.getElementById('filter-meal')?.addEventListener('change', renderSearch);
  document.getElementById('filter-meeting')?.addEventListener('change', renderSearch);
  document.getElementById('filter-date-start')?.addEventListener('change', renderSearch);
  document.getElementById('filter-date-start')?.addEventListener('input', renderSearch);
  document.getElementById('filter-date-end')?.addEventListener('change', renderSearch);
  document.getElementById('filter-date-end')?.addEventListener('input', renderSearch);
  document.getElementById('filter-by-exchange')?.addEventListener('change', renderSearch);
  document.getElementById('filter-by-mealDate')?.addEventListener('change', renderSearch);
  document.getElementById('filter-by-meetingDate')?.addEventListener('change', renderSearch);

  document.querySelector('.modal-backdrop')?.addEventListener('click', closeDetail);
  document.querySelector('.modal-close')?.addEventListener('click', closeDetail);
  document.getElementById('detail-cancel-btn')?.addEventListener('click', closeDetail);
  document.getElementById('detail-save-btn')?.addEventListener('click', saveDetail);
  document.getElementById('detail-view-cancel-btn')?.addEventListener('click', closeDetail);
  document.getElementById('detail-view-save-btn')?.addEventListener('click', saveDetail);

  document.getElementById('eight-import-btn')?.addEventListener('click', async () => {
    const input = document.getElementById('eight-csv-input');
    const file = input?.files?.[0];
    if (!file) { showStatus('ファイルを選択してください。', true); return; }
    try {
      const text = await readFile(file);
      const cards = parseEightCSV(text);
      if (cards.length === 0) { showStatus('有効な名刺データがありません。CSVの形式を確認してください。', true); return; }
      state.cards = cards;
      saveData(state.cards);
      renderList();
      renderSearch();
      showStatus(`${cards.length} 件の名刺を読み込みました。`);
    } catch (err) {
      showStatus(err.message || '読み込みに失敗しました。', true);
    }
    input.value = '';
  });

  document.getElementById('enrichment-import-btn')?.addEventListener('click', async () => {
    const input = document.getElementById('enrichment-csv-input');
    const file = input?.files?.[0];
    if (!file) { showStatus('ファイルを選択してください。', true); return; }
    if (state.cards.length === 0) { showStatus('先に名刺エイトCSVを読み込んでください。', true); return; }
    try {
      const text = await readFile(file);
      const list = parseEnrichmentCSV(text);
      if (list.length === 0) { showStatus('有効な追記データがありません。', true); return; }
      state.cards = mergeEnrichment(state.cards, list);
      saveData(state.cards);
      renderList();
      renderSearch();
      showStatus(`${list.length} 件の追記データをマージしました。`);
    } catch (err) {
      showStatus(err.message || '読み込みに失敗しました。', true);
    }
    input.value = '';
  });

  document.getElementById('export-all-btn')?.addEventListener('click', () => {
    if (state.cards.length === 0) { showStatus('エクスポートするデータがありません。', true); return; }
    exportCSV(state.cards, false);
    showStatus('全データをCSVでダウンロードしました。');
  });

  document.getElementById('export-enrichment-btn')?.addEventListener('click', () => {
    if (state.cards.length === 0) { showStatus('エクスポートするデータがありません。', true); return; }
    exportCSV(state.cards, true);
    showStatus('追記項目のみCSVでダウンロードしました。');
  });

  document.getElementById('reload-demo-btn')?.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    state.cards = getInitialCards();
    renderList();
    renderSearch();
    renderTimeline();
    showStatus('デモデータを再読み込みしました。時系列のダミーも復元されています。');
  });
}

init();
