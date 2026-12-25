/**
 * Google Apps Script Backend สำหรับเว็บสื่อการสอนออนไลน์ (KruMedia Studio)
 *
 * วิธีติดตั้งและใช้งาน (4 ขั้นตอน):
 * 1. สร้าง Google Sheets ใหม่ แล้วไปที่เมนู ส่วนขยาย (Extensions) > Apps Script
 * 2. ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดไฟล์นี้ลงไป จากนั้นกดบันทึก (Ctrl+S)
 * 3. กดปุ่ม "ทำให้ใช้งานได้" (Deploy) > "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 *    - เลือกประเภท: เว็บแอป (Web app)
 *    - ดำเนินการในฐานะ: ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน (Anyone)
 * 4. คัดลอก Web App URL (ลงท้ายด้วย /exec) ไปวางในหน้า "หลังบ้านของคุณครู > เชื่อมต่อ Apps Script"
 */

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
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
    }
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
      var key = headers[j];
      var val = item[key];
      if (Array.isArray(val)) {
        row.push(JSON.stringify(val));
      } else if (val === undefined || val === null) {
        row.push('');
      } else {
        row.push(val);
      }
    }
    matrix.push(row);
  }
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET: ดึงข้อมูลแบนเนอร์ หัวข้อการสอน และวิดีโอสื่อการสอนทั้งหมดจาก Google Sheets
 */
function doGet() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var configSheet = getOrCreateSheet_(ss, SHEET_CONFIG, [
      'siteTitle', 'siteSubtitle', 'heroImageUrl', 'heroCaption', 'updatedAt'
    ]);
    var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, [
      'id', 'title', 'subtitle', 'bannerUrl', 'category', 'order', 'createdAt', 'updatedAt'
    ]);
    var lessonsSheet = getOrCreateSheet_(ss, SHEET_LESSONS, [
      'id', 'topicId', 'order', 'bannerTitle', 'bannerImageUrl',
      'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'
    ]);

    var configRows = readTable_(configSheet);
    var topics = readTable_(topicsSheet).map(function (t) {
      return {
        id: String(t.id),
        title: String(t.title || ''),
        subtitle: String(t.subtitle || ''),
        bannerUrl: String(t.bannerUrl || ''),
        category: String(t.category || 'บทเรียน'),
        order: Number(t.order || 0),
        createdAt: String(t.createdAt || ''),
        updatedAt: String(t.updatedAt || '')
      };
    });

    var lessons = readTable_(lessonsSheet).map(function (l) {
      var parsedOutcomes = [];
      try {
        parsedOutcomes = l.outcomes ? JSON.parse(l.outcomes) : [];
      } catch (e) {
        parsedOutcomes = l.outcomes ? String(l.outcomes).split('\n').filter(Boolean) : [];
      }
      return {
        id: String(l.id),
        topicId: String(l.topicId || ''),
        order: Number(l.order || 1),
        bannerTitle: String(l.bannerTitle || ''),
        bannerImageUrl: String(l.bannerImageUrl || ''),
        videoTitle: String(l.videoTitle || ''),
        videoUrl: String(l.videoUrl || ''),
        summary: String(l.summary || ''),
        outcomes: Array.isArray(parsedOutcomes) ? parsedOutcomes : [],
        duration: String(l.duration || ''),
        featured: l.featured === true || String(l.featured).toLowerCase() === 'true',
        createdAt: String(l.createdAt || ''),
        updatedAt: String(l.updatedAt || '')
      };
    });

    return jsonResponse_({
      ok: true,
      syncedAt: new Date().toISOString(),
      siteConfig: configRows.length > 0 ? configRows[0] : null,
      topics: topics,
      lessons: lessons
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * POST: บันทึกข้อมูลจากหน้าหลังบ้านคุณครูลงใน Google Sheets (รองรับ text/plain เพื่อหลีกเลี่ยง CORS Preflight)
 */
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var configSheet = getOrCreateSheet_(ss, SHEET_CONFIG, [
      'siteTitle', 'siteSubtitle', 'heroImageUrl', 'heroCaption', 'updatedAt'
    ]);
    var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, [
      'id', 'title', 'subtitle', 'bannerUrl', 'category', 'order', 'createdAt', 'updatedAt'
    ]);
    var lessonsSheet = getOrCreateSheet_(ss, SHEET_LESSONS, [
      'id', 'topicId', 'order', 'bannerTitle', 'bannerImageUrl',
      'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'
    ]);

    if (data.siteConfig) {
      writeTable_(configSheet, [
        'siteTitle', 'siteSubtitle', 'heroImageUrl', 'heroCaption', 'updatedAt'
      ], [data.siteConfig]);
    }

    if (Array.isArray(data.topics)) {
      writeTable_(topicsSheet, [
        'id', 'title', 'subtitle', 'bannerUrl', 'category', 'order', 'createdAt', 'updatedAt'
      ], data.topics);
    }

    if (Array.isArray(data.lessons)) {
      writeTable_(lessonsSheet, [
        'id', 'topicId', 'order', 'bannerTitle', 'bannerImageUrl',
        'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'
      ], data.lessons);
    }

    return jsonResponse_({
      ok: true,
      syncedAt: new Date().toISOString(),
      counts: {
        topics: Array.isArray(data.topics) ? data.topics.length : 0,
        lessons: Array.isArray(data.lessons) ? data.lessons.length : 0
      }
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}
