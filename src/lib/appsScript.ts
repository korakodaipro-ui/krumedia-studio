import type { Lesson, SiteConfig, Topic } from '../types';

export interface AppsScriptPayload {
  siteConfig: {
    siteTitle: string;
    siteSubtitle: string;
    heroImageUrl: string;
    heroCaption: string;
    updatedAt: string;
  };
  topics: Array<Omit<Topic, 'ownerId'>>;
  lessons: Array<Omit<Lesson, 'ownerId'>>;
}

export interface AppsScriptSyncResult {
  ok: boolean;
  syncedAt?: string;
  tabs?: string[];
  counts?: { topics: number; lessons: number; tabs?: number };
  error?: string;
}

export interface AppsScriptPullResult {
  ok: boolean;
  syncedAt?: string;
  siteConfig?: Partial<SiteConfig> | null;
  topics?: Array<Omit<Topic, 'ownerId'>>;
  lessons?: Array<Omit<Lesson, 'ownerId'>>;
  error?: string;
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname === 'script.google.com';
  } catch {
    return false;
  }
}

/**
 * Previews the exact Google Sheet tab names Code.gs will automatically generate per topic.
 */
export function previewTopicSheetTabs(topics: Topic[]): string[] {
  const reserved = new Set(['SiteConfig', 'Topics', 'AllLessons_รวม', 'Lessons']);
  const used = new Set<string>();
  const sorted = [...topics].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return sorted.map((t, idx) => {
    const num = String(Math.max(1, Number(t.order) || idx + 1)).padStart(2, '0');
    const cleaned = String(t.title || 'หัวข้อ')
      .replace(/[[\]*?/\\:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'หัวข้อ';
    const base = `${num}_${cleaned}`.slice(0, 92);
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate) || reserved.has(candidate)) {
      candidate = `${base.slice(0, 88)}_${suffix}`;
      suffix++;
    }
    used.add(candidate);
    return candidate;
  });
}

/**
 * Pushes current banner, topics, and lessons to Google Apps Script,
 * which automatically creates/updates one separate Sheet tab per topic.
 */
export async function pushToAppsScript(
  appsScriptUrl: string,
  payload: AppsScriptPayload,
): Promise<AppsScriptSyncResult> {
  const res = await fetch(appsScriptUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`Apps Script ตอบกลับสถานะ ${res.status}`);
  }

  const data = (await res.json()) as AppsScriptSyncResult;
  if (!data.ok) {
    throw new Error(data.error || 'ไม่สามารถบันทึกข้อมูลไปยัง Apps Script ได้');
  }
  return data;
}

/**
 * Pulls SiteConfig, Topics, and all Lessons across every per-topic Sheet tab (doGet).
 */
export async function pullFromAppsScript(appsScriptUrl: string): Promise<AppsScriptPullResult> {
  const res = await fetch(appsScriptUrl.trim(), {
    method: 'GET',
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`Apps Script ตอบกลับสถานะ ${res.status}`);
  }

  const data = (await res.json()) as AppsScriptPullResult;
  if (!data.ok) {
    throw new Error(data.error || 'ไม่สามารถดึงข้อมูลจาก Apps Script ได้');
  }
  return data;
}

export const APPS_SCRIPT_CODE = `// Google Apps Script — แยกชีตตามหัวข้อการสอนอัตโนมัติ (KruMedia Studio)
// วางโค้ดนี้ใน Google Sheets > ส่วนขยาย (Extensions) > Apps Script
// แล้วกด ทำให้ใช้งานได้ (Deploy) > เว็บแอป (Web app) > ดำเนินการในฐานะ: ฉัน > ผู้มีสิทธิ์เข้าถึง: ทุกคน (Anyone)

var SHEET_CONFIG = 'SiteConfig';
var SHEET_TOPICS = 'Topics';
var SHEET_ALL_LESSONS = 'AllLessons_รวม';

var CONFIG_HEADERS = ['siteTitle', 'siteSubtitle', 'heroImageUrl', 'heroCaption', 'updatedAt'];
var TOPIC_HEADERS = ['id', 'order', 'title', 'category', 'subtitle', 'bannerUrl', 'sheetTabName', 'createdAt', 'updatedAt'];
var TOPIC_LESSON_HEADERS = ['id', 'order', 'bannerTitle', 'bannerImageUrl', 'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'];
var ALL_LESSON_HEADERS = ['id', 'topicId', 'topicTitle', 'order', 'bannerTitle', 'bannerImageUrl', 'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📚 สื่อการสอน')
    .addItem('✨ แยกชีตตามหัวข้อทั้งหมดอัตโนมัติ', 'autoSplitSheetsFromTopicsTab')
    .addItem('🔄 อัปเดตชีตรวมบทเรียน (AllLessons_รวม)', 'rebuildSummarySheetFromTopicTabs')
    .addToUi();
}

function isReservedSheetName_(name) {
  return name === SHEET_CONFIG || name === SHEET_TOPICS || name === SHEET_ALL_LESSONS || name === 'Lessons';
}

function sanitizeSheetName_(orderNum, title, usedNames) {
  var prefix = ('0' + Math.max(1, Number(orderNum) || 1)).slice(-2) + '_';
  var cleaned = String(title || 'หัวข้อ').replace(/[\\[\\]\\*\\?\\/\\\\:]/g, ' ').replace(/\\s+/g, ' ').trim() || 'หัวข้อ';
  var base = (prefix + cleaned).slice(0, 92);
  var candidate = base, suffix = 2;
  while (usedNames[candidate] || isReservedSheetName_(candidate)) {
    candidate = base.slice(0, 88) + '_' + suffix;
    suffix++;
  }
  usedNames[candidate] = true;
  return candidate;
}

function styleHeaderRow_(sheet, colCount, bgColor) {
  var range = sheet.getRange(1, 1, 1, colCount);
  range.setFontWeight('bold').setBackground(bgColor || '#EEF4FF').setFontColor('#111216');
  sheet.setFrozenRows(1);
}

function getOrCreateSheet_(ss, name, headers, bgColor) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    styleHeaderRow_(sheet, headers.length, bgColor);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    styleHeaderRow_(sheet, headers.length, bgColor);
  }
  return sheet;
}

function readTable_(sheet) {
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0], rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i], hasVal = false;
    for (var k = 0; k < row.length; k++) if (row[k] !== '' && row[k] != null) { hasVal = true; break; }
    if (!hasVal) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var key = String(headers[j] || '').trim();
      if (key) obj[key] = row[j];
    }
    rows.push(obj);
  }
  return rows;
}

function writeTable_(sheet, headers, items, bgColor) {
  sheet.clearContents();
  var matrix = [headers];
  for (var i = 0; i < items.length; i++) {
    var item = items[i], row = [];
    for (var j = 0; j < headers.length; j++) {
      var val = item[headers[j]];
      row.push(Array.isArray(val) ? val.join('\\n') : (val == null ? '' : val));
    }
    matrix.push(row);
  }
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  styleHeaderRow_(sheet, headers.length, bgColor);
}

function parseOutcomes_(raw) {
  if (Array.isArray(raw)) return raw;
  var text = String(raw || '').trim();
  if (!text) return [];
  if (text.charAt(0) === '[') {
    try { var parsed = JSON.parse(text); if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean); } catch (e) {}
  }
  return text.split(/\\r?\\n/).map(function (s) { return s.trim(); }).filter(Boolean);
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function autoSplitSheetsFromTopicsTab() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, TOPIC_HEADERS, '#E8F0FE');
  var topics = readTable_(topicsSheet), usedNames = {}, updated = [];
  for (var i = 0; i < topics.length; i++) {
    var t = topics[i], tabName = String(t.sheetTabName || '').trim();
    if (!tabName || isReservedSheetName_(tabName) || usedNames[tabName]) {
      tabName = sanitizeSheetName_(t.order || (i + 1), t.title, usedNames);
    } else { usedNames[tabName] = true; }
    getOrCreateSheet_(ss, tabName, TOPIC_LESSON_HEADERS, '#F3F6FA');
    t.sheetTabName = tabName;
    if (!t.id) t.id = 'topic-' + (i + 1);
    updated.push(t);
  }
  if (updated.length > 0) writeTable_(topicsSheet, TOPIC_HEADERS, updated, '#E8F0FE');
  ss.toast('แยกชีตตามหัวข้อทั้งหมด ' + updated.length + ' หัวข้อเรียบร้อยแล้ว');
}

function rebuildSummarySheetFromTopicTabs() {
  var data = collectAllDataFromSpreadsheet_();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var titleMap = {};
  for (var i = 0; i < data.topics.length; i++) titleMap[data.topics[i].id] = data.topics[i].title;
  var allRows = data.lessons.map(function (l) {
    var copy = {}; for (var k in l) copy[k] = l[k];
    copy.topicTitle = titleMap[l.topicId] || '';
    return copy;
  });
  var summarySheet = getOrCreateSheet_(ss, SHEET_ALL_LESSONS, ALL_LESSON_HEADERS, '#EDF7ED');
  writeTable_(summarySheet, ALL_LESSON_HEADERS, allRows, '#EDF7ED');
  ss.toast('อัปเดตชีตรวมบทเรียนทั้งหมด ' + allRows.length + ' รายการแล้ว');
}

function collectAllDataFromSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var configRows = readTable_(getOrCreateSheet_(ss, SHEET_CONFIG, CONFIG_HEADERS, '#E8F0FE'));
  var rawTopics = readTable_(getOrCreateSheet_(ss, SHEET_TOPICS, TOPIC_HEADERS, '#E8F0FE'));
  var topics = [], byTab = {}, byTitle = {};
  for (var i = 0; i < rawTopics.length; i++) {
    var t = rawTopics[i];
    var obj = {
      id: String(t.id || ('topic-' + (i + 1))), title: String(t.title || ('หัวข้อการสอน ' + (i + 1))),
      subtitle: String(t.subtitle || ''), bannerUrl: String(t.bannerUrl || ''),
      category: String(t.category || 'หัวข้อการสอน'), order: Number(t.order || (i + 1)),
      sheetTabName: String(t.sheetTabName || ''), createdAt: String(t.createdAt || ''), updatedAt: String(t.updatedAt || '')
    };
    topics.push(obj);
    if (obj.sheetTabName) byTab[obj.sheetTabName] = obj;
    byTitle[obj.title] = obj;
  }
  var lessons = [], allSheets = ss.getSheets(), foundPerTopic = false;
  for (var s = 0; s < allSheets.length; s++) {
    var sheet = allSheets[s], sName = sheet.getName();
    if (isReservedSheetName_(sName)) continue;
    var matched = byTab[sName] || byTitle[sName] || byTitle[sName.replace(/^\\d+_/, '').trim()];
    var rows = readTable_(sheet);
    if (!matched && rows.length > 0 && (rows[0].bannerTitle || rows[0].videoTitle || rows[0].videoUrl)) {
      matched = {
        id: 'topic-sheet-' + (topics.length + 1), title: sName.replace(/^\\d+_/, '').trim() || sName,
        subtitle: '', bannerUrl: '', category: 'หัวข้อการสอน', order: topics.length + 1,
        sheetTabName: sName, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      topics.push(matched); byTab[sName] = matched;
    }
    if (!matched) continue;
    foundPerTopic = true;
    for (var r = 0; r < rows.length; r++) {
      var l = rows[r];
      if (!l.bannerTitle && !l.videoTitle && !l.videoUrl) continue;
      lessons.push({
        id: String(l.id || (matched.id + '-lesson-' + (r + 1))), topicId: matched.id, order: Number(l.order || (r + 1)),
        bannerTitle: String(l.bannerTitle || l.videoTitle || ('บทเรียนที่ ' + (r + 1))), bannerImageUrl: String(l.bannerImageUrl || ''),
        videoTitle: String(l.videoTitle || l.bannerTitle || ('บทเรียนที่ ' + (r + 1))), videoUrl: String(l.videoUrl || ''),
        summary: String(l.summary || ''), outcomes: parseOutcomes_(l.outcomes), duration: String(l.duration || ''),
        featured: l.featured === true || String(l.featured).toLowerCase() === 'true',
        createdAt: String(l.createdAt || ''), updatedAt: String(l.updatedAt || '')
      });
    }
  }
  if (!foundPerTopic) {
    var legacy = readTable_(ss.getSheetByName(SHEET_ALL_LESSONS) || ss.getSheetByName('Lessons'));
    for (var m = 0; m < legacy.length; m++) {
      var item = legacy[m];
      lessons.push({
        id: String(item.id || ('lesson-' + (m + 1))), topicId: String(item.topicId || (topics[0] ? topics[0].id : 'topic-1')),
        order: Number(item.order || (m + 1)), bannerTitle: String(item.bannerTitle || ''), bannerImageUrl: String(item.bannerImageUrl || ''),
        videoTitle: String(item.videoTitle || ''), videoUrl: String(item.videoUrl || ''), summary: String(item.summary || ''),
        outcomes: parseOutcomes_(item.outcomes), duration: String(item.duration || ''),
        featured: item.featured === true || String(item.featured).toLowerCase() === 'true',
        createdAt: String(item.createdAt || ''), updatedAt: String(item.updatedAt || '')
      });
    }
  }
  return { siteConfig: configRows[0] || null, topics: topics, lessons: lessons };
}

function doGet() {
  try {
    var data = collectAllDataFromSpreadsheet_();
    return jsonResponse_({ ok: true, syncedAt: new Date().toISOString(), siteConfig: data.siteConfig, topics: data.topics, lessons: data.lessons });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var configSheet = getOrCreateSheet_(ss, SHEET_CONFIG, CONFIG_HEADERS, '#E8F0FE');
    var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, TOPIC_HEADERS, '#E8F0FE');
    var summarySheet = getOrCreateSheet_(ss, SHEET_ALL_LESSONS, ALL_LESSON_HEADERS, '#EDF7ED');
    var prevTopics = readTable_(topicsSheet), prevTabById = {};
    for (var p = 0; p < prevTopics.length; p++) if (prevTopics[p].id && prevTopics[p].sheetTabName) prevTabById[String(prevTopics[p].id)] = String(prevTopics[p].sheetTabName);
    if (data.siteConfig) writeTable_(configSheet, CONFIG_HEADERS, [data.siteConfig], '#E8F0FE');
    var inTopics = Array.isArray(data.topics) ? data.topics : [];
    var inLessons = Array.isArray(data.lessons) ? data.lessons : [];
    inTopics.sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });
    var used = {}, tabs = [], topicRows = [], titleById = {};
    for (var i = 0; i < inTopics.length; i++) {
      var t = inTopics[i], tabName = sanitizeSheetName_(t.order || (i + 1), t.title, used);
      titleById[t.id] = t.title;
      var prevTab = prevTabById[String(t.id)], tSheet = ss.getSheetByName(tabName);
      if (!tSheet && prevTab && prevTab !== tabName) {
        var oldSheet = ss.getSheetByName(prevTab);
        if (oldSheet) { oldSheet.setName(tabName); tSheet = oldSheet; }
      }
      if (!tSheet) tSheet = getOrCreateSheet_(ss, tabName, TOPIC_LESSON_HEADERS, '#F3F6FA');
      var tLessons = inLessons.filter(function (l) { return String(l.topicId) === String(t.id); })
        .sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });
      writeTable_(tSheet, TOPIC_LESSON_HEADERS, tLessons, '#F3F6FA');
      tabs.push(tabName);
      topicRows.push({ id: t.id, order: t.order, title: t.title, category: t.category, subtitle: t.subtitle, bannerUrl: t.bannerUrl, sheetTabName: tabName, createdAt: t.createdAt, updatedAt: t.updatedAt });
    }
    writeTable_(topicsSheet, TOPIC_HEADERS, topicRows, '#E8F0FE');
    var allRows = inLessons.slice().sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); })
      .map(function (l) {
        return { id: l.id, topicId: l.topicId, topicTitle: titleById[l.topicId] || '', order: l.order, bannerTitle: l.bannerTitle, bannerImageUrl: l.bannerImageUrl, videoTitle: l.videoTitle, videoUrl: l.videoUrl, summary: l.summary, outcomes: l.outcomes, duration: l.duration, featured: l.featured, createdAt: l.createdAt, updatedAt: l.updatedAt };
      });
    writeTable_(summarySheet, ALL_LESSON_HEADERS, allRows, '#EDF7ED');
    return jsonResponse_({ ok: true, syncedAt: new Date().toISOString(), tabs: tabs, counts: { topics: topicRows.length, lessons: allRows.length, tabs: tabs.length } });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}`;
