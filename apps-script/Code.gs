/**
 * Google Apps Script Backend สำหรับเว็บสื่อการสอนออนไลน์ (KruMedia Studio)
 * รองรับการ "แยกชีตตามหัวข้อการสอนอัตโนมัติ" (Auto-Split Sheet Tab per Topic)
 *
 * โครงสร้างชีตที่ระบบสร้างให้อัตโนมัติ:
 * - SiteConfig        : ข้อมูลแบนเนอร์หลักและชื่อเว็บ
 * - Topics            : รายชื่อหัวข้อการสอนทั้งหมด (ผูกกับชื่อแท็บชีตแต่ละหัวข้อ)
 * - 01_<ชื่อหัวข้อ>    : แท็บชีตแยกเฉพาะบทเรียนของหัวข้อที่ 1 (สร้าง/อัปเดตให้อัตโนมัติ)
 * - 02_<ชื่อหัวข้อ>    : แท็บชีตแยกเฉพาะบทเรียนของหัวข้อที่ 2 (สร้าง/อัปเดตให้อัตโนมัติ)
 * - ...               : เพิ่มหัวข้อใหม่เมื่อไหร่ ระบบแตกชีตใหม่ให้ทันทีอัตโนมัติ
 * - AllLessons_รวม     : ชีตรวมบทเรียนทั้งหมดสำหรับดูภาพรวม
 *
 * วิธีติดตั้ง (4 ขั้นตอน):
 * 1. เปิด Google Sheets ของคุณครู > ส่วนขยาย (Extensions) > Apps Script
 * 2. ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดไฟล์นี้ลงไป จากนั้นกดบันทึก (Ctrl+S)
 * 3. กดปุ่ม "ทำให้ใช้งานได้" (Deploy) > "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 *    - ประเภท: เว็บแอป (Web app)
 *    - ดำเนินการในฐานะ: ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน (Anyone)
 * 4. คัดลอก Web App URL (ลงท้ายด้วย /exec) ไปวางในหน้า "หลังบ้านของคุณครู > 4. เชื่อมต่อ Apps Script"
 */

var SHEET_CONFIG = 'SiteConfig';
var SHEET_TOPICS = 'Topics';
var SHEET_ALL_LESSONS = 'AllLessons_รวม';

var CONFIG_HEADERS = ['siteTitle', 'siteSubtitle', 'heroImageUrl', 'heroCaption', 'updatedAt'];
var TOPIC_HEADERS = ['id', 'order', 'title', 'category', 'subtitle', 'bannerUrl', 'sheetTabName', 'createdAt', 'updatedAt'];
var TOPIC_LESSON_HEADERS = [
  'id', 'order', 'bannerTitle', 'bannerImageUrl',
  'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'
];
var ALL_LESSON_HEADERS = [
  'id', 'topicId', 'topicTitle', 'order', 'bannerTitle', 'bannerImageUrl',
  'videoTitle', 'videoUrl', 'summary', 'outcomes', 'duration', 'featured', 'createdAt', 'updatedAt'
];

/**
 * เพิ่มเมนูจัดการใน Google Sheets โดยตรง เพื่อให้คุณครูสั่งแยกชีตจากในชีตเองได้ด้วย
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📚 สื่อการสอน')
    .addItem('✨ แยกชีตตามหัวข้อทั้งหมดอัตโนมัติ', 'autoSplitSheetsFromTopicsTab')
    .addItem('🔄 อัปเดตชีตรวมบทเรียน (AllLessons_รวม)', 'rebuildSummarySheetFromTopicTabs')
    .addToUi();
}

function sanitizeSheetName_(orderNum, title, usedNames) {
  var prefix = ('0' + Math.max(1, Number(orderNum) || 1)).slice(-2) + '_';
  var cleaned = String(title || 'หัวข้อ')
    .replace(/[\[\]\*\?\/\\:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) cleaned = 'หัวข้อ';
  var base = (prefix + cleaned).slice(0, 92);
  var candidate = base;
  var suffix = 2;
  while (usedNames[candidate] || isReservedSheetName_(candidate)) {
    candidate = base.slice(0, 88) + '_' + suffix;
    suffix++;
  }
  usedNames[candidate] = true;
  return candidate;
}

function isReservedSheetName_(name) {
  return name === SHEET_CONFIG || name === SHEET_TOPICS || name === SHEET_ALL_LESSONS || name === 'Lessons';
}

function styleHeaderRow_(sheet, colCount, bgColor) {
  var headerRange = sheet.getRange(1, 1, 1, colCount);
  headerRange.setFontWeight('bold');
  headerRange.setBackground(bgColor || '#EEF4FF');
  headerRange.setFontColor('#111216');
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
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var hasAnyValue = false;
    for (var k = 0; k < row.length; k++) {
      if (row[k] !== '' && row[k] !== null && row[k] !== undefined) {
        hasAnyValue = true;
        break;
      }
    }
    if (!hasAnyValue) continue;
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
    var item = items[i];
    var row = [];
    for (var j = 0; j < headers.length; j++) {
      var key = headers[j];
      var val = item[key];
      if (Array.isArray(val)) {
        row.push(val.join('\n'));
      } else if (val === undefined || val === null) {
        row.push('');
      } else {
        row.push(val);
      }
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
    try {
      var parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch (e) {}
  }
  return text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * เมนูใน Google Sheets: อ่านแท็บ Topics แล้วสร้างแท็บชีตแยกให้ทุกหัวข้อโดยอัตโนมัติ
 */
function autoSplitSheetsFromTopicsTab() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, TOPIC_HEADERS, '#E8F0FE');
  var topics = readTable_(topicsSheet);
  var usedNames = {};
  var updatedTopics = [];

  for (var i = 0; i < topics.length; i++) {
    var t = topics[i];
    var tabName = String(t.sheetTabName || '').trim();
    if (!tabName || isReservedSheetName_(tabName) || usedNames[tabName]) {
      tabName = sanitizeSheetName_(t.order || (i + 1), t.title, usedNames);
    } else {
      usedNames[tabName] = true;
    }
    getOrCreateSheet_(ss, tabName, TOPIC_LESSON_HEADERS, '#F3F6FA');
    t.sheetTabName = tabName;
    if (!t.id) t.id = 'topic-' + (i + 1);
    updatedTopics.push(t);
  }

  if (updatedTopics.length > 0) {
    writeTable_(topicsSheet, TOPIC_HEADERS, updatedTopics, '#E8F0FE');
  }
  SpreadsheetApp.getActiveSpreadsheet().toast('แยกชีตตามหัวข้อทั้งหมด ' + updatedTopics.length + ' หัวข้อเรียบร้อยแล้ว');
}

/**
 * เมนูใน Google Sheets: รวมข้อมูลจากทุกแท็บหัวข้อมาแสดงในชีต AllLessons_รวม
 */
function rebuildSummarySheetFromTopicTabs() {
  var data = collectAllDataFromSpreadsheet_();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var topicTitleById = {};
  for (var i = 0; i < data.topics.length; i++) {
    topicTitleById[data.topics[i].id] = data.topics[i].title;
  }
  var allRows = data.lessons.map(function (l) {
    var copy = {};
    for (var k in l) copy[k] = l[k];
    copy.topicTitle = topicTitleById[l.topicId] || '';
    return copy;
  });
  var summarySheet = getOrCreateSheet_(ss, SHEET_ALL_LESSONS, ALL_LESSON_HEADERS, '#EDF7ED');
  writeTable_(summarySheet, ALL_LESSON_HEADERS, allRows, '#EDF7ED');
  SpreadsheetApp.getActiveSpreadsheet().toast('อัปเดตชีตรวมบทเรียนทั้งหมด ' + allRows.length + ' รายการแล้ว');
}

/**
 * รวบรวมข้อมูลจาก SiteConfig, Topics และทุกแท็บชีตหัวข้อที่แยกไว้
 * หากคุณครูสร้างแท็บชีตหัวข้อใหม่ใน Google Sheets เอง ระบบจะตรวจจับเป็นหัวข้อให้อัตโนมัติด้วย
 */
function collectAllDataFromSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var configSheet = getOrCreateSheet_(ss, SHEET_CONFIG, CONFIG_HEADERS, '#E8F0FE');
  var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, TOPIC_HEADERS, '#E8F0FE');

  var configRows = readTable_(configSheet);
  var rawTopics = readTable_(topicsSheet);

  var topics = [];
  var topicByTabName = {};
  var topicByTitle = {};

  for (var i = 0; i < rawTopics.length; i++) {
    var t = rawTopics[i];
    var topicObj = {
      id: String(t.id || ('topic-' + (i + 1))),
      title: String(t.title || ('หัวข้อการสอน ' + (i + 1))),
      subtitle: String(t.subtitle || ''),
      bannerUrl: String(t.bannerUrl || ''),
      category: String(t.category || 'หัวข้อการสอน'),
      order: Number(t.order || (i + 1)),
      sheetTabName: String(t.sheetTabName || ''),
      createdAt: String(t.createdAt || ''),
      updatedAt: String(t.updatedAt || '')
    };
    topics.push(topicObj);
    if (topicObj.sheetTabName) topicByTabName[topicObj.sheetTabName] = topicObj;
    topicByTitle[topicObj.title] = topicObj;
  }

  var lessons = [];
  var allSheets = ss.getSheets();
  var foundPerTopicTabs = false;

  for (var s = 0; s < allSheets.length; s++) {
    var sheet = allSheets[s];
    var sheetName = sheet.getName();
    if (isReservedSheetName_(sheetName)) continue;

    // หาว่าแท็บนี้เป็นของหัวข้อไหน (จับคู่ชื่อแท็บหรือชื่อหัวข้อ)
    var matchedTopic = topicByTabName[sheetName] || topicByTitle[sheetName];
    if (!matchedTopic) {
      // ถ้าขึ้นต้นด้วย "01_..." ลองตัดเลขด้านหน้าแล้วจับคู่ชื่อหัวข้อ
      var stripped = sheetName.replace(/^\d+_/, '').trim();
      matchedTopic = topicByTitle[stripped];
    }

    var rows = readTable_(sheet);
    // ถ้าคุณครูสร้างแท็บใหม่เองใน Google Sheets และใส่บทเรียนลงไป ระบบสร้างหัวข้อให้อัตโนมัติ
    if (!matchedTopic && rows.length > 0 && (rows[0].bannerTitle || rows[0].videoTitle || rows[0].videoUrl)) {
      var cleanTitle = sheetName.replace(/^\d+_/, '').trim() || sheetName;
      matchedTopic = {
        id: 'topic-sheet-' + (topics.length + 1),
        title: cleanTitle,
        subtitle: '',
        bannerUrl: '',
        category: 'หัวข้อการสอน',
        order: topics.length + 1,
        sheetTabName: sheetName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      topics.push(matchedTopic);
      topicByTabName[sheetName] = matchedTopic;
    }

    if (!matchedTopic) continue;
    foundPerTopicTabs = true;

    for (var r = 0; r < rows.length; r++) {
      var l = rows[r];
      if (!l.bannerTitle && !l.videoTitle && !l.videoUrl) continue;
      lessons.push({
        id: String(l.id || (matchedTopic.id + '-lesson-' + (r + 1))),
        topicId: matchedTopic.id,
        order: Number(l.order || (r + 1)),
        bannerTitle: String(l.bannerTitle || l.videoTitle || ('บทเรียนที่ ' + (r + 1))),
        bannerImageUrl: String(l.bannerImageUrl || ''),
        videoTitle: String(l.videoTitle || l.bannerTitle || ('บทเรียนที่ ' + (r + 1))),
        videoUrl: String(l.videoUrl || ''),
        summary: String(l.summary || ''),
        outcomes: parseOutcomes_(l.outcomes),
        duration: String(l.duration || ''),
        featured: l.featured === true || String(l.featured).toLowerCase() === 'true',
        createdAt: String(l.createdAt || ''),
        updatedAt: String(l.updatedAt || '')
      });
    }
  }

  // Fallback หากยังมีเฉพาะชีตรวมแบบเดิม (Lessons / AllLessons_รวม)
  if (!foundPerTopicTabs) {
    var legacySheet = ss.getSheetByName(SHEET_ALL_LESSONS) || ss.getSheetByName('Lessons');
    var legacyRows = readTable_(legacySheet);
    for (var m = 0; m < legacyRows.length; m++) {
      var item = legacyRows[m];
      lessons.push({
        id: String(item.id || ('lesson-' + (m + 1))),
        topicId: String(item.topicId || (topics[0] ? topics[0].id : 'topic-1')),
        order: Number(item.order || (m + 1)),
        bannerTitle: String(item.bannerTitle || ''),
        bannerImageUrl: String(item.bannerImageUrl || ''),
        videoTitle: String(item.videoTitle || ''),
        videoUrl: String(item.videoUrl || ''),
        summary: String(item.summary || ''),
        outcomes: parseOutcomes_(item.outcomes),
        duration: String(item.duration || ''),
        featured: item.featured === true || String(item.featured).toLowerCase() === 'true',
        createdAt: String(item.createdAt || ''),
        updatedAt: String(item.updatedAt || '')
      });
    }
  }

  return {
    siteConfig: configRows.length > 0 ? configRows[0] : null,
    topics: topics,
    lessons: lessons
  };
}

/**
 * GET: ดึงข้อมูลจากทุกแท็บหัวข้อใน Google Sheets เข้าเว็บไซต์
 */
function doGet() {
  try {
    var data = collectAllDataFromSpreadsheet_();
    return jsonResponse_({
      ok: true,
      syncedAt: new Date().toISOString(),
      siteConfig: data.siteConfig,
      topics: data.topics,
      lessons: data.lessons
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * POST: บันทึกข้อมูลจากหน้าหลังบ้านคุณครูลง Google Sheets และ "แยกชีตตามแต่ละหัวข้อให้อัตโนมัติ"
 */
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var configSheet = getOrCreateSheet_(ss, SHEET_CONFIG, CONFIG_HEADERS, '#E8F0FE');
    var topicsSheet = getOrCreateSheet_(ss, SHEET_TOPICS, TOPIC_HEADERS, '#E8F0FE');
    var summarySheet = getOrCreateSheet_(ss, SHEET_ALL_LESSONS, ALL_LESSON_HEADERS, '#EDF7ED');

    // อ่านชื่อแท็บเดิมของแต่ละ topicId เพื่อรองรับการเปลี่ยนชื่อหัวข้อโดยไม่สร้างชีตซ้ำ
    var previousTopics = readTable_(topicsSheet);
    var prevTabByTopicId = {};
    for (var p = 0; p < previousTopics.length; p++) {
      if (previousTopics[p].id && previousTopics[p].sheetTabName) {
        prevTabByTopicId[String(previousTopics[p].id)] = String(previousTopics[p].sheetTabName);
      }
    }

    if (data.siteConfig) {
      writeTable_(configSheet, CONFIG_HEADERS, [data.siteConfig], '#E8F0FE');
    }

    var incomingTopics = Array.isArray(data.topics) ? data.topics : [];
    var incomingLessons = Array.isArray(data.lessons) ? data.lessons : [];

    // เรียงหัวข้อตาม order
    incomingTopics.sort(function (a, b) {
      return (Number(a.order) || 0) - (Number(b.order) || 0);
    });

    var usedNames = {};
    var createdTabs = [];
    var topicRows = [];
    var topicTitleById = {};

    for (var i = 0; i < incomingTopics.length; i++) {
      var t = incomingTopics[i];
      var tabName = sanitizeSheetName_(t.order || (i + 1), t.title, usedNames);
      topicTitleById[t.id] = t.title;

      // หากหัวข้อเดิมเปลี่ยนชื่อ ให้ rename ชีตเดิมแทนการสร้างใหม่ซ้ำซ้อน
      var prevTabName = prevTabByTopicId[String(t.id)];
      var topicSheet = ss.getSheetByName(tabName);
      if (!topicSheet && prevTabName && prevTabName !== tabName) {
        var oldSheet = ss.getSheetByName(prevTabName);
        if (oldSheet) {
          oldSheet.setName(tabName);
          topicSheet = oldSheet;
        }
      }
      if (!topicSheet) {
        topicSheet = getOrCreateSheet_(ss, tabName, TOPIC_LESSON_HEADERS, '#F3F6FA');
      }

      // กรองเฉพาะบทเรียนของหัวข้อนี้แล้วเขียนลงแท็บชีตของหัวข้อนั้นโดยเฉพาะ
      var topicLessons = incomingLessons
        .filter(function (l) { return String(l.topicId) === String(t.id); })
        .sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });

      writeTable_(topicSheet, TOPIC_LESSON_HEADERS, topicLessons, '#F3F6FA');
      createdTabs.push(tabName);

      topicRows.push({
        id: t.id,
        order: t.order,
        title: t.title,
        category: t.category,
        subtitle: t.subtitle,
        bannerUrl: t.bannerUrl,
        sheetTabName: tabName,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt
      });
    }

    writeTable_(topicsSheet, TOPIC_HEADERS, topicRows, '#E8F0FE');

    // อัปเดตชีตสรุปรวม AllLessons_รวม
    var allLessonRows = incomingLessons
      .slice()
      .sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); })
      .map(function (l) {
        return {
          id: l.id,
          topicId: l.topicId,
          topicTitle: topicTitleById[l.topicId] || '',
          order: l.order,
          bannerTitle: l.bannerTitle,
          bannerImageUrl: l.bannerImageUrl,
          videoTitle: l.videoTitle,
          videoUrl: l.videoUrl,
          summary: l.summary,
          outcomes: l.outcomes,
          duration: l.duration,
          featured: l.featured,
          createdAt: l.createdAt,
          updatedAt: l.updatedAt
        };
      });
    writeTable_(summarySheet, ALL_LESSON_HEADERS, allLessonRows, '#EDF7ED');

    return jsonResponse_({
      ok: true,
      syncedAt: new Date().toISOString(),
      tabs: createdTabs,
      counts: {
        topics: topicRows.length,
        lessons: allLessonRows.length,
        tabs: createdTabs.length
      }
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}
