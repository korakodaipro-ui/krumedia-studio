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
  counts?: { topics: number; lessons: number };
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
 * Pushes current banner, topics, and lessons to a Google Apps Script Web App URL.
 * Uses text/plain to bypass CORS preflight on Google Apps Script Web App redirects.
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
 * Pulls banner, topics, and lessons from a Google Apps Script Web App URL (doGet).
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

export const APPS_SCRIPT_CODE = `// วางโค้ดนี้ใน Google Sheets > ส่วนขยาย (Extensions) > Apps Script
// แล้วกด ทำให้ใช้งานได้ (Deploy) > เว็บแอป (Web app) > ผู้มีสิทธิ์เข้าถึง: ทุกคน (Anyone)

var SHEET_CONFIG = 'SiteConfig';
var SHEET_TOPICS = 'Topics';
var SHEET_LESSONS = 'Lessons';

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function readTable_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!row[0] && row[0] !== 0) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) obj[headers[j]] = row[j];
    rows.push(obj);
  }
  return rows;
}

function writeTable_(sheet, headers, items) {
  sheet.clearContents();
  var matrix = [headers];
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var row = [];
    for (var j = 0; j < headers.length; j++) {
      var val = item[headers[j]];
      row.push(Array.isArray(val) ? JSON.stringify(val) : (val == null ? '' : val));
    }
    matrix.push(row);
  }
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cSheet = getOrCreateSheet_(ss, SHEET_CONFIG, ['siteTitle','siteSubtitle','heroImageUrl','heroCaption','updatedAt']);
    var tSheet = getOrCreateSheet_(ss, SHEET_TOPICS, ['id','title','subtitle','bannerUrl','category','order','createdAt','updatedAt']);
    var lSheet = getOrCreateSheet_(ss, SHEET_LESSONS, ['id','topicId','order','bannerTitle','bannerImageUrl','videoTitle','videoUrl','summary','outcomes','duration','featured','createdAt','updatedAt']);
    var configRows = readTable_(cSheet);
    var topics = readTable_(tSheet).map(function(t){
      return { id: String(t.id), title: String(t.title||''), subtitle: String(t.subtitle||''), bannerUrl: String(t.bannerUrl||''), category: String(t.category||'บทเรียน'), order: Number(t.order||0), createdAt: String(t.createdAt||''), updatedAt: String(t.updatedAt||'') };
    });
    var lessons = readTable_(lSheet).map(function(l){
      var outs = [];
      try { outs = l.outcomes ? JSON.parse(l.outcomes) : []; } catch(e) { outs = l.outcomes ? String(l.outcomes).split('\\n').filter(Boolean) : []; }
      return { id: String(l.id), topicId: String(l.topicId||''), order: Number(l.order||1), bannerTitle: String(l.bannerTitle||''), bannerImageUrl: String(l.bannerImageUrl||''), videoTitle: String(l.videoTitle||''), videoUrl: String(l.videoUrl||''), summary: String(l.summary||''), outcomes: Array.isArray(outs) ? outs : [], duration: String(l.duration||''), featured: l.featured === true || String(l.featured).toLowerCase() === 'true', createdAt: String(l.createdAt||''), updatedAt: String(l.updatedAt||'') };
    });
    return jsonResponse_({ ok: true, syncedAt: new Date().toISOString(), siteConfig: configRows[0] || null, topics: topics, lessons: lessons });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cSheet = getOrCreateSheet_(ss, SHEET_CONFIG, ['siteTitle','siteSubtitle','heroImageUrl','heroCaption','updatedAt']);
    var tSheet = getOrCreateSheet_(ss, SHEET_TOPICS, ['id','title','subtitle','bannerUrl','category','order','createdAt','updatedAt']);
    var lSheet = getOrCreateSheet_(ss, SHEET_LESSONS, ['id','topicId','order','bannerTitle','bannerImageUrl','videoTitle','videoUrl','summary','outcomes','duration','featured','createdAt','updatedAt']);
    if (data.siteConfig) writeTable_(cSheet, ['siteTitle','siteSubtitle','heroImageUrl','heroCaption','updatedAt'], [data.siteConfig]);
    if (Array.isArray(data.topics)) writeTable_(tSheet, ['id','title','subtitle','bannerUrl','category','order','createdAt','updatedAt'], data.topics);
    if (Array.isArray(data.lessons)) writeTable_(lSheet, ['id','topicId','order','bannerTitle','bannerImageUrl','videoTitle','videoUrl','summary','outcomes','duration','featured','createdAt','updatedAt'], data.lessons);
    return jsonResponse_({ ok: true, syncedAt: new Date().toISOString(), counts: { topics: (data.topics||[]).length, lessons: (data.lessons||[]).length } });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}`;
