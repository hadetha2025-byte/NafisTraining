/**
 * منصة نافس – مدارس أجيال الحديثة الأهلية
 * إعداد: السعيد البيلي – مشرف القدرات والتحصيل الدراسي
 *
 * خادم المنصة على Google Apps Script، وقاعدة بياناته جدول Google Sheets نفسه.
 * طريقة التركيب في الملف README.md (قسم «ربط المنصة بجدول Google»).
 */

var SHEETS = {
  settings: { name: "الإعدادات", head: ["المفتاح", "القيمة", "ملاحظة"] },
  users: { name: "المستخدمون", head: ["اسم المستخدم", "الاسم", "الدور", "الجوال", "الصلاحيات (الصف:المادة)", "فعّال", "تاريخ الإضافة", "آخر دخول", "hash", "salt"] },
  students: { name: "الطلاب", head: ["رقم الطالب", "اسم الطالب", "الصف", "الفصل", "جوال ولي الأمر", "تاريخ الإضافة"] },
  results: { name: "النتائج", head: ["معرف المحاولة", "التاريخ", "رقم الطالب", "اسم الطالب", "الصف", "الفصل", "النموذج", "المادة", "النوع", "الدرجة", "من", "النسبة ٪", "المستوى", "الزمن (دقيقة)", "الإجابات", "رمز الصف", "رمز النموذج", "رمز المادة"] },
  bank: { name: "بنك الأسئلة", head: ["المعرف", "رمز الصف", "رمز المادة", "المهارة", "نص السؤال", "الخيار أ", "الخيار ب", "الخيار ج", "الخيار د", "الإجابة الصحيحة", "رابط الصورة", "المعلم", "تاريخ الإضافة", "الحالة"] }
};

/* الصفوف: g* = القسم الأهلي (عربي)، ig* = القسم العالمي (English) — وكلها في الجدول نفسه */
var GRADES = { g3: "الصف الثالث الابتدائي", g6: "الصف السادس الابتدائي", g9: "الصف الثالث المتوسط",
  ig3: "ثالث ابتدائي – عالمي (Grade 3 Intl)", ig6: "سادس ابتدائي – عالمي (Grade 6 Intl)", ig9: "ثالث متوسط – عالمي (Grade 9 Intl)" };
var SUBJECTS = { reading: "القراءة", math: "الرياضيات", science: "العلوم", english: "اللغة الإنجليزية (English)" };
var GRADE_SUBJECTS = { g3: ["reading", "math"], g6: ["reading", "math", "science"], g9: ["reading", "math", "science"],
  ig3: ["reading", "math"], ig6: ["reading", "math", "science"], ig9: ["reading", "math", "science"] };
var LETTERS = ["أ", "ب", "ج", "د"];

/* ====================== مفاتيح الإجابة (سرية – في الخادم فقط) ======================
   مفاتيح كل النماذج موجودة هنا فقط داخل Apps Script الخاص بالمدرسة، ولا توجد في
   ملفات الموقع المنشورة على GitHub Pages (data-*.js تحتوي الأسئلة والخيارات فقط)،
   فلا يستطيع الطالب الوصول إليها من «عرض مصدر الصفحة» أو أدوات المتصفح.
   الصيغة: "الصف:النموذج:المادة": "حروف الإجابات الصحيحة بالترتيب" (A=الخيار الأول...).
   عند إضافة نموذج جديد: أضف أسئلته في ملف data الخاص بالصف دون حقل a،
   وأضف سطرًا هنا بمفتاحه، ثم أعد نشر Apps Script (Deploy ← New version). */
var KEYS = {
  "g3:m1:reading": "ACCBDCDCACBCBDC",
  "g3:m1:math": "BDCCADCABDBBCBA",
  "g3:m02:reading": "CAACBDAADCBABCADAADC",
  "g3:m02:math": "CCCBCCCCBABCBABBBDBC",
  "g3:m03:reading": "ACBACBCAABCBCACABC",
  "g3:m03:math": "ABCDABCDABDACBBCCBAB",
  "g3:m04:reading": "DABACBCDAA",
  "g3:m04:math": "CABCDBDDBCBBBAABBCBBABBAC",
  "g6:m01:reading": "BAABBCADACCBBCBDDBCBDAADD",
  "g6:m01:math": "DCCDDDDCBBDABCBCABDDCCACA",
  "g6:m01:science": "CCCDCCACAADCDBCCDCDBDABAACCCAA",
  "g6:m02:reading": "ADCAAACBCACCCDADCBBBCDBAB",
  "g6:m02:math": "CBCACCABDBADACDACBADDBBDD",
  "g6:m02:science": "ADACCAAADCCCAAACCBADACCBCABADB",
  "g6:m03:reading": "BACDDABCABABADACDBACBDBCD",
  "g6:m03:math": "CAADDBBDBCCCDCCDBCACCADDB",
  "g6:m03:science": "DADDABABABBADAABBCCAABDCCCABCA",
  "g6:m04:reading": "BABBDAACBDDABADACABABDCDC",
  "g6:m04:math": "ACDDACDCACBBDCBACBDBBCDAD",
  "g6:m04:science": "BDDABCACCCACDACAABACCABAACCBAA",
  "g6:m05:reading": "ADCAAACBCACCCDADCBBBCDBAB",
  "g6:m05:math": "ABDBDCBBDADCDCCDCACAACDDC",
  "g6:m05:science": "DCCAAABDADBCAABDACABBBCABBBACB",
  "g9:m01:reading": "CABDBBCADDABCDCDDDADAACCDBCA",
  "g9:m01:math": "DAACDCBBBCDCBCBBBBBBCDDBCACBBD",
  "g9:m01:science": "BADDDCBBDADDDABBACACCBAACACCCC",
  "g9:m02:reading": "BBDADCBAACACACBDBADCBCCCBDDC",
  "g9:m02:math": "CDBDABDADCDDDBDADDCDDBCABDBBBD",
  "g9:m02:science": "AACBACBBDBBAACACACCCDDACCACBAA",
  "g9:m04:reading": "BDCACADBACBADCBADCCABDCCDDCA",
  "g9:m04:math": "CCDDBCBDDDCDDADBCDAABBDCBABDAD",
  "g9:m04:science": "CDABBBBDDCDBBBBBBABCABAABBAAAB",
  "g9:m05:reading": "BBDADCBAACACACBDBADCBCCCBDDC",
  "g9:m05:math": "CDBDABDADCDDDBDADDCDDBCABDBBBD",
  "g9:m05:science": "CDACDAACACBDDBABCAABBABDDDCCBD",
  "ig3:m2:reading": "DBACACBDDADBBDB",
  "ig3:m2:math": "DADBBCABCCBDCBC",
  "ig6:m2:reading": "CABDADCCBDACBDA",
  "ig6:m2:math": "BCCACDBACDBCBAB",
  "ig6:m2:science": "CBCBCDCDAAABDDB",
  "ig9:m2:reading": "BDABCBBABBCBCDB",
  "ig9:m2:math": "ACCDBBCDDABBCBA",
  "ig9:m2:science": "DBAABCCBBBACCBB"
};

var SESSION_HOURS = 8;

/* ====================== القائمة في الجدول ====================== */
function onOpen() {
  SpreadsheetApp.getUi().createMenu("منصة نافس")
    .addItem("١) تهيئة الجدول وإنشاء حساب المشرف", "setup")
    .addItem("إعادة تعيين كلمة مرور المشرف", "resetAdminPassword")
    .addItem("تنسيق ورقة الطلاب بعد اللصق", "tidyStudents")
    .addToUi();
}

function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (k) {
    var def = SHEETS[k], sh = ss.getSheetByName(def.name);
    if (!sh) sh = ss.insertSheet(def.name);
    if (sh.getLastRow() === 0) sh.appendRow(def.head);
    sh.getRange(1, 1, 1, def.head.length).setValues([def.head]).setFontWeight("bold").setBackground("#4b2a17").setFontColor("#ffffff");
    sh.setFrozenRows(1);
    sh.setRightToLeft(true);
  });
  // أعمدة نصية حتى لا تضيع الأصفار في أرقام الطلاب والجوالات
  sheet_("students").getRange("A:A").setNumberFormat("@");
  sheet_("students").getRange("E:E").setNumberFormat("@");
  sheet_("users").getRange("A:A").setNumberFormat("@");
  sheet_("users").getRange("D:D").setNumberFormat("@");
  sheet_("results").getRange("C:C").setNumberFormat("@");
  sheet_("results").getRange("O:O").setNumberFormat("@");
  var u = sheet_("users");
  u.hideColumns(9, 2);
  var first = ss.getSheetByName("Sheet1") || ss.getSheetByName("ورقة1");
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);

  var msg;
  if (!findUser_("admin")) {
    var pass = randomPassword_();
    var salt = Utilities.getUuid();
    u.appendRow(["admin", "مشرف المنصة", "admin", "", "*", "نعم", now_(), "", hash_(pass, salt), salt]);
    msg = "تمت التهيئة.\n\nحساب المشرف:\nاسم المستخدم: admin\nكلمة المرور: " + pass + "\n\nاحفظ كلمة المرور، ويمكنك تغييرها بعد الدخول إلى المنصة.";
  } else {
    msg = "الجدول مهيأ مسبقًا، وحساب المشرف موجود.";
  }
  console.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { }
}

function resetAdminPassword() {
  var pass = randomPassword_();
  setPassword_("admin", pass);
  var msg = "كلمة مرور المشرف الجديدة:\n" + pass;
  console.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { }
}

function tidyStudents() {
  var sh = sheet_("students"), n = sh.getLastRow();
  if (n < 2) return;
  var rows = sh.getRange(2, 1, n - 1, 6).getDisplayValues();
  rows = rows.filter(function (r) { return String(r[0]).trim() && String(r[1]).trim(); }).map(function (r) {
    return [cleanId_(r[0]), String(r[1]).trim(), normGrade_(r[2]) || r[2], String(r[3]).trim(), normPhone_(r[4]), r[5] || now_()];
  });
  sh.getRange(2, 1, n - 1, 6).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 6).setValues(rows);
}

/* ====================== نقطة الدخول ====================== */
function doGet(e) {
  return json_({ ok: true, name: "منصة نافس", time: now_() });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "طلب غير صالح" }); }
  try {
    var fn = API[req.action];
    if (!fn) throw new Error("إجراء غير معروف");
    var out = fn(req.data || {}, req.token);
    return json_({ ok: true, data: out });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

var API = {
  /* ---------- عام (الطلاب) ---------- */
  ping: function () { return { time: now_() }; },

  studentLogin: function (d) {
    var s = findStudent_(d.id);
    if (!s) throw new Error("رقم الطالب غير مسجل في المنصة. راجع معلمك.");
    if (d.grade && s.grade !== d.grade) throw new Error("هذا الرقم مسجل في " + (GRADES[s.grade] || s.grade) + "، افتح صفحة صفك.");
    var cfg = examConfig_(s.grade);
    var done = cfg.model ? attemptsOf_(s.id, s.grade, cfg.model, "اختبار") : 0;
    return { student: s, exam: cfg, attempts: done };
  },

  gradeInfo: function (d) {
    return { exam: examConfig_(d.grade), bank: bankFor_(d.grade, true) };
  },

  /* فحص إجابة واحدة في التدريب الفوري: يعيد صحة الإجابة وحرف الصحيحة لهذا السؤال فقط.
     يُمنع لنموذج الاختبار المفتوح حاليًا حتى لا تُجمع إجاباته من التدريب أثناء الاختبار. */
  checkAnswer: function (d) {
    var chosen = parseInt(d.chosen, 10);
    if (d.bankId) {
      var q = bankFor_(d.grade || null, false).filter(function (x) { return x.id === d.bankId; })[0];
      if (!q) throw new Error("السؤال غير موجود");
      return { correct: chosen === q.a, a: q.a };
    }
    assertPracticeUnlocked_(d.grade, d.model);
    var key = keyFor_(d.grade, d.model, d.section);
    var idx = parseInt(d.index, 10);
    if (!key || !(idx >= 0 && idx < key.length)) throw new Error("السؤال غير موجود");
    var a = "ABCDE".indexOf(key.charAt(idx));
    return { correct: chosen === a, a: a };
  },

  /* تصحيح تدريب منتهٍ (محاكاة بوقت أو تدريب فوري) دون حفظ نتيجة.
     يُمنع لنموذج الاختبار المفتوح حاليًا. */
  gradeAnswers: function (d) {
    if (d.model !== "bank") assertPracticeUnlocked_(d.grade, d.model);
    var secs = (d.sections || []).map(function (x) { return gradeSection_(d.grade, d.model, x, true); });
    return gradedSummary_(secs);
  },

  /* مفاتيح قسم واحد لتحليل الأسئلة في تقارير المعلمين (جلسة معلم/مشرف وصلاحية على المادة) */
  getKeys: function (d, token) {
    var u = auth_(token);
    if (!can_(u, d.grade, d.section)) throw new Error("ليست لديك صلاحية على هذا الصف أو المادة");
    var key = keyFor_(d.grade, d.model, d.section);
    if (!key) throw new Error("مفتاح إجابة هذا النموذج غير موجود في الخادم");
    return { keys: key };
  },

  /* تسليم الاختبار: التصحيح في الخادم من KEYS، وتُتجاهل أي درجة مرسلة من المتصفح.
     تُعاد الدرجات، وحروف الإجابات الصحيحة فقط إذا كانت مراجعة الإجابات مفعّلة. */
  submitResult: function (d) {
    var s = findStudent_(d.studentId);
    if (!s && d.type === "اختبار") throw new Error("رقم الطالب غير مسجل");
    var grade = s ? s.grade : d.grade;
    var cfg = d.type === "اختبار" ? examConfig_(grade) : null;
    var includeKeys = d.type !== "اختبار" || !cfg || cfg.review;
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var sh = sheet_("results");
      if (d.attemptId) {
        var ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues() : [];
        for (var i = 0; i < ids.length; i++) if (ids[i][0] === d.attemptId) {
          var dupSecs = (d.sections || []).map(function (x) { return gradeSection_(grade, d.model, x, includeKeys); });
          var dup = gradedSummary_(dupSecs); dup.duplicate = true; dup.saved = 0;
          return dup;
        }
      }
      if (d.type === "اختبار") {
        if (!cfg.open) throw new Error("الاختبار مغلق حاليًا");
        if (cfg.attempts && attemptsOf_(s.id, s.grade, d.model, "اختبار") >= cfg.attempts) throw new Error("استنفدت عدد المحاولات المسموح بها");
      }
      var name = s ? s.name : String(d.name || "").slice(0, 80);
      var cls = s ? s.cls : "";
      var graded = (d.sections || []).map(function (x) { return gradeSection_(grade, d.model, x, includeKeys); });
      var rows = graded.map(function (g, i) {
        var x = d.sections[i];
        return [d.attemptId || Utilities.getUuid(), now_(), s ? s.id : "", name, GRADES[grade] || grade, cls, d.modelTitle || d.model,
          SUBJECTS[x.id] || x.title || x.id, d.type || "اختبار", g.score, g.total, g.pct, g.level, Math.round((d.minutes || 0) * 10) / 10,
          g.answers, grade, d.model, x.id];
      });
      if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      var out = gradedSummary_(graded); out.saved = rows.length;
      return out;
    } finally { lock.releaseLock(); }
  },

  /* ---------- الدخول ---------- */
  login: function (d) {
    var u = findUser_(String(d.username || "").trim().toLowerCase());
    if (!u || u.active !== "نعم" || hash_(String(d.password || ""), u.salt) !== u.hash) {
      Utilities.sleep(800);
      throw new Error("اسم المستخدم أو كلمة المرور غير صحيحة");
    }
    var token = Utilities.getUuid() + Utilities.getUuid();
    CacheService.getScriptCache().put("t:" + token, u.username, SESSION_HOURS * 3600);
    sheet_("users").getRange(u.row, 8).setValue(now_());
    return { token: token, user: publicUser_(u) };
  },

  me: function (d, token) { return publicUser_(auth_(token)); },

  logout: function (d, token) { CacheService.getScriptCache().remove("t:" + token); return true; },

  changePassword: function (d, token) {
    var u = auth_(token);
    if (hash_(String(d.old || ""), u.salt) !== u.hash) throw new Error("كلمة المرور الحالية غير صحيحة");
    if (String(d.password || "").length < 6) throw new Error("كلمة المرور الجديدة قصيرة (٦ أحرف على الأقل)");
    setPassword_(u.username, String(d.password));
    return true;
  },

  /* ---------- المشرف: المستخدمون ---------- */
  listUsers: function (d, token) {
    admin_(token);
    return readUsers_().map(publicUser_);
  },

  saveUser: function (d, token) {
    admin_(token);
    var username = String(d.username || "").trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,30}$/.test(username)) throw new Error("اسم المستخدم بالإنجليزية والأرقام فقط (٣ أحرف على الأقل)");
    var perms = (d.perms || []).filter(function (p) { var a = p.split(":"); return GRADE_SUBJECTS[a[0]] && GRADE_SUBJECTS[a[0]].indexOf(a[1]) >= 0; });
    var role = d.role === "admin" ? "admin" : "teacher";
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var sh = sheet_("users"), u = findUser_(username), pass = null;
      if (d.isNew && u) throw new Error("اسم المستخدم مستخدم من قبل");
      if (u) {
        if (u.username === "admin" && role !== "admin") throw new Error("لا يمكن تغيير دور حساب المشرف الرئيس");
        sh.getRange(u.row, 2, 1, 5).setValues([[String(d.name || "").trim(), role, normPhone_(d.phone), role === "admin" ? "*" : perms.join(","), d.active === false ? "لا" : "نعم"]]);
      } else {
        pass = randomPassword_();
        var salt = Utilities.getUuid();
        sh.appendRow([username, String(d.name || "").trim(), role, normPhone_(d.phone), role === "admin" ? "*" : perms.join(","), "نعم", now_(), "", hash_(pass, salt), salt]);
      }
      return { user: publicUser_(findUser_(username)), password: pass };
    } finally { lock.releaseLock(); }
  },

  resetPassword: function (d, token) {
    admin_(token);
    var u = findUser_(d.username); if (!u) throw new Error("المستخدم غير موجود");
    var pass = randomPassword_();
    setPassword_(u.username, pass);
    return { user: publicUser_(u), password: pass };
  },

  deleteUser: function (d, token) {
    var me = admin_(token);
    var u = findUser_(d.username); if (!u) return true;
    if (u.username === "admin" || u.username === me.username) throw new Error("لا يمكن حذف هذا الحساب");
    sheet_("users").deleteRow(u.row);
    return true;
  },

  /* ---------- الطلاب ---------- */
  listStudents: function (d, token) {
    var u = auth_(token);
    var gs = allowedGrades_(u);
    return readStudents_().filter(function (s) { return gs.indexOf(s.grade) >= 0; });
  },

  saveStudents: function (d, token) {
    admin_(token);
    var list = d.students || [], added = 0, updated = 0, skipped = [];
    var lock = LockService.getScriptLock(); lock.waitLock(30000);
    try {
      var sh = sheet_("students");
      var all = readStudents_(), byId = {};
      all.forEach(function (s) { byId[s.id] = s; });
      var newRows = [];
      list.forEach(function (x, i) {
        var id = cleanId_(x.id), name = String(x.name || "").trim(), g = normGrade_(x.grade);
        if (!id || !name || !g) { skipped.push(i + 1); return; }
        var row = [id, name, g, String(x.cls || "").trim(), normPhone_(x.phone)];
        if (byId[id]) {
          sh.getRange(byId[id].row, 1, 1, 5).setValues([row]); updated++;
        } else {
          row.push(now_()); newRows.push(row); byId[id] = { row: -1 }; added++;
        }
      });
      if (newRows.length) sh.getRange(sh.getLastRow() + 1, 1, newRows.length, 6).setValues(newRows);
      return { added: added, updated: updated, skipped: skipped };
    } finally { lock.releaseLock(); }
  },

  deleteStudents: function (d, token) {
    admin_(token);
    var ids = (d.ids || []).map(cleanId_);
    var lock = LockService.getScriptLock(); lock.waitLock(30000);
    try {
      var sh = sheet_("students"), rows = readStudents_().filter(function (s) { return ids.indexOf(s.id) >= 0; });
      rows.sort(function (a, b) { return b.row - a.row; }).forEach(function (s) { sh.deleteRow(s.row); });
      return { deleted: rows.length };
    } finally { lock.releaseLock(); }
  },

  /* ---------- إعدادات الاختبار ---------- */
  getExamConfigs: function (d, token) {
    auth_(token);
    var out = {}; Object.keys(GRADES).forEach(function (g) { out[g] = examConfig_(g); });
    return out;
  },

  saveExamConfig: function (d, token) {
    admin_(token);
    if (!GRADES[d.grade]) throw new Error("صف غير معروف");
    var cfg = {
      model: String(d.model || ""), sections: d.sections === "all" || !d.sections ? "all" : String(d.sections),
      open: !!d.open, attempts: Math.max(0, parseInt(d.attempts, 10) || 0), review: !!d.review,
      title: String(d.title || "").slice(0, 120)
    };
    setSetting_("exam:" + d.grade, JSON.stringify(cfg), "إعدادات اختبار " + GRADES[d.grade]);
    return cfg;
  },

  /* ---------- النتائج والتقارير ---------- */
  results: function (d, token) {
    var u = auth_(token);
    var sh = sheet_("results"), n = sh.getLastRow();
    if (n < 2) return [];
    var rows = sh.getRange(2, 1, n - 1, SHEETS.results.head.length).getDisplayValues();
    return rows.filter(function (r) { return can_(u, r[15], r[17]); }).map(function (r) {
      return { attempt: r[0], date: r[1], id: r[2], name: r[3], cls: r[5], modelTitle: r[6], type: r[8], score: +r[9], total: +r[10], pct: +r[11], level: r[12], minutes: +r[13], answers: r[14], grade: r[15], model: r[16], subject: r[17] };
    });
  },

  deleteResults: function (d, token) {
    admin_(token);
    var ids = d.attempts || [];
    var lock = LockService.getScriptLock(); lock.waitLock(30000);
    try {
      var sh = sheet_("results"), n = sh.getLastRow(), del = 0;
      if (n < 2) return { deleted: 0 };
      var col = sh.getRange(2, 1, n - 1, 1).getDisplayValues();
      for (var i = col.length - 1; i >= 0; i--) if (ids.indexOf(col[i][0]) >= 0) { sh.deleteRow(i + 2); del++; }
      return { deleted: del };
    } finally { lock.releaseLock(); }
  },

  /* ---------- بنك الأسئلة ---------- */
  listBank: function (d, token) {
    var u = auth_(token);
    return bankFor_(null, false).filter(function (q) { return can_(u, q.grade, q.subject); });
  },

  saveQuestion: function (d, token) {
    var u = auth_(token), q = d.q || {};
    if (!can_(u, q.grade, q.subject)) throw new Error("ليست لديك صلاحية على هذا الصف أو المادة");
    var opts = (q.o || []).map(function (x) { return String(x || "").trim(); });
    while (opts.length < 4) opts.push("");
    var filled = opts.filter(function (x) { return x; }).length;
    if (!String(q.t || "").trim()) throw new Error("اكتب نص السؤال");
    if (filled < 2) throw new Error("اكتب خيارين على الأقل");
    var a = parseInt(q.a, 10);
    if (!(a >= 0 && a < 4) || !opts[a]) throw new Error("حدد الإجابة الصحيحة");
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var sh = sheet_("bank");
      var row = [q.id || "", q.grade, q.subject, String(q.skill || "").trim(), String(q.t).trim(), opts[0], opts[1], opts[2], opts[3], LETTERS[a], String(q.img || "").trim()];
      if (q.id) {
        var ex = bankFor_(null, false).filter(function (x) { return x.id === q.id; })[0];
        if (!ex) throw new Error("السؤال غير موجود");
        if (u.role !== "admin" && ex.author !== u.username) throw new Error("يمكنك تعديل أسئلتك فقط");
        sh.getRange(ex.row, 1, 1, row.length).setValues([row]);
        sh.getRange(ex.row, 14).setValue(q.hidden ? "مخفي" : "منشور");
      } else {
        row[0] = "Q" + new Date().getTime().toString(36).toUpperCase() + Math.floor(Math.random() * 1000);
        row.push(u.username, now_(), q.hidden ? "مخفي" : "منشور");
        sh.appendRow(row);
      }
      return { id: row[0] };
    } finally { lock.releaseLock(); }
  },

  deleteQuestion: function (d, token) {
    var u = auth_(token);
    var ex = bankFor_(null, false).filter(function (x) { return x.id === d.id; })[0];
    if (!ex) return true;
    if (u.role !== "admin" && ex.author !== u.username) throw new Error("يمكنك حذف أسئلتك فقط");
    sheet_("bank").deleteRow(ex.row);
    return true;
  },

  uploadImage: function (d, token) {
    var u = auth_(token);
    var m = String(d.data || "").match(/^data:(image\/(png|jpeg|webp|gif));base64,(.+)$/);
    if (!m) throw new Error("صيغة الصورة غير مدعومة");
    var bytes = Utilities.base64Decode(m[3]);
    if (bytes.length > 1.5 * 1024 * 1024) throw new Error("الصورة كبيرة جدًا");
    var folder = imageFolder_();
    var file = folder.createFile(Utilities.newBlob(bytes, m[1], "q-" + u.username + "-" + new Date().getTime() + "." + (m[2] === "jpeg" ? "jpg" : m[2])));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { url: "https://drive.google.com/thumbnail?id=" + file.getId() + "&sz=w1200" };
  }
};

/* ====================== أدوات داخلية ====================== */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(k) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS[k].name);
  if (!sh) throw new Error("الجدول غير مهيأ. افتح الجدول واختر: منصة نافس ← تهيئة الجدول");
  return sh;
}
function now_() { return Utilities.formatDate(new Date(), "Asia/Riyadh", "yyyy-MM-dd HH:mm"); }
function hash_(pass, salt) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + "|" + pass, Utilities.Charset.UTF_8);
  return raw.map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}
function randomPassword_() {
  var c = "abcdefghjkmnpqrstuvwxyz23456789", s = "";
  for (var i = 0; i < 8; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}
function level_(p) { return p >= 85 ? "متقدم" : p >= 65 ? "متمكن" : "بحاجة إلى دعم"; }
function toLatin_(s) { return String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }); }
function cleanId_(s) { return toLatin_(s).replace(/[\s'’]/g, "").trim(); }
function normPhone_(p) {
  var s = toLatin_(p).replace(/[^\d]/g, "");
  if (!s) return "";
  if (s.indexOf("00") === 0) s = s.slice(2);
  if (s.indexOf("05") === 0 && s.length === 10) s = "966" + s.slice(1);
  if (s.indexOf("5") === 0 && s.length === 9) s = "966" + s;
  return s;
}
function normGrade_(g) {
  var s = toLatin_(g).trim();
  if (GRADES[s]) return s;
  var low = s.toLowerCase();
  /* القسم العالمي: ig3 / Grade 3 International / ثالث عالمي ... (يُفحص قبل الأهلي حتى لا يبتلع "ثالث" كلمة "عالمي") */
  if (/عالمي|intl|international/.test(low)) {
    if (/متوسط|grade\s*9|^9$|ig9/.test(low)) return "ig9";
    if (/سادس|grade\s*6|^6$|ig6/.test(low)) return "ig6";
    if (/ثالث|grade\s*3|^3$|ig3/.test(low)) return "ig3";
    return "";
  }
  if (/متوسط|^9$|^g?9$/i.test(s)) return "g9";
  if (/سادس|^6$|^g?6$/i.test(s)) return "g6";
  if (/ثالث|^3$|^g?3$/i.test(s)) return "g3";
  return "";
}
function setSetting_(key, val, note) {
  var sh = sheet_("settings"), n = sh.getLastRow();
  var keys = n > 1 ? sh.getRange(2, 1, n - 1, 1).getDisplayValues() : [];
  for (var i = 0; i < keys.length; i++) if (keys[i][0] === key) { sh.getRange(i + 2, 2).setValue(val); return; }
  sh.appendRow([key, val, note || ""]);
}
function getSetting_(key) {
  var sh = sheet_("settings"), n = sh.getLastRow();
  if (n < 2) return null;
  var rows = sh.getRange(2, 1, n - 1, 2).getDisplayValues();
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === key) return rows[i][1];
  return null;
}
function examConfig_(g) {
  var def = { model: "", sections: "all", open: false, attempts: 1, review: true, title: "" };
  try { var v = getSetting_("exam:" + g); if (v) { var o = JSON.parse(v); Object.keys(o).forEach(function (k) { def[k] = o[k]; }); } } catch (e) { }
  return def;
}
function readUsers_() {
  var sh = sheet_("users"), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 10).getDisplayValues().map(function (r, i) {
    return { row: i + 2, username: String(r[0]).trim().toLowerCase(), name: r[1], role: r[2], phone: r[3], perms: r[4], active: r[5] || "نعم", created: r[6], lastLogin: r[7], hash: r[8], salt: r[9] };
  }).filter(function (u) { return u.username; });
}
function findUser_(username) {
  username = String(username || "").trim().toLowerCase();
  return readUsers_().filter(function (u) { return u.username === username; })[0] || null;
}
function setPassword_(username, pass) {
  var u = findUser_(username); if (!u) throw new Error("المستخدم غير موجود");
  var salt = Utilities.getUuid();
  sheet_("users").getRange(u.row, 9, 1, 2).setValues([[hash_(pass, salt), salt]]);
}
function publicUser_(u) {
  return { username: u.username, name: u.name, role: u.role, phone: u.phone, perms: u.role === "admin" ? "*" : u.perms, active: u.active !== "لا", created: u.created, lastLogin: u.lastLogin };
}
function auth_(token) {
  var name = token ? CacheService.getScriptCache().get("t:" + token) : null;
  var u = name && findUser_(name);
  if (!u || u.active === "لا") throw new Error("SESSION_EXPIRED");
  return u;
}
function admin_(token) {
  var u = auth_(token);
  if (u.role !== "admin") throw new Error("هذه العملية للمشرف فقط");
  return u;
}
function can_(u, grade, subject) {
  if (u.role === "admin") return true;
  return String(u.perms || "").split(",").indexOf(grade + ":" + subject) >= 0;
}
function allowedGrades_(u) {
  if (u.role === "admin") return Object.keys(GRADES);
  var out = [];
  String(u.perms || "").split(",").forEach(function (p) { var g = p.split(":")[0]; if (g && out.indexOf(g) < 0) out.push(g); });
  return out;
}
function readStudents_() {
  var sh = sheet_("students"), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 6).getDisplayValues().map(function (r, i) {
    return { row: i + 2, id: cleanId_(r[0]), name: String(r[1]).trim(), grade: normGrade_(r[2]), cls: String(r[3]).trim(), phone: r[4], added: r[5] };
  }).filter(function (s) { return s.id && s.name; });
}
function findStudent_(id) {
  id = cleanId_(id); if (!id) return null;
  var s = readStudents_().filter(function (x) { return x.id === id; })[0];
  if (!s) return null;
  return { id: s.id, name: s.name, grade: s.grade, cls: s.cls };
}
function attemptsOf_(id, grade, model, type) {
  var sh = sheet_("results"), n = sh.getLastRow();
  if (n < 2) return 0;
  var rows = sh.getRange(2, 1, n - 1, 18).getDisplayValues(), seen = {};
  rows.forEach(function (r) { if (r[2] === id && r[15] === grade && r[16] === model && r[8] === type) seen[r[0]] = 1; });
  return Object.keys(seen).length;
}
function bankFor_(grade, publishedOnly) {
  var sh = sheet_("bank"), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 14).getDisplayValues().map(function (r, i) {
    var o = [r[5], r[6], r[7], r[8]];
    while (o.length > 2 && !o[o.length - 1]) o.pop();
    return { row: i + 2, id: r[0], grade: r[1], subject: r[2], skill: r[3], t: r[4], o: o, a: Math.max(0, (function (v) { var i = LETTERS.indexOf(v); return i >= 0 ? i : "ABCD".indexOf(v.toUpperCase()); })(String(r[9]).trim())), img: r[10], author: r[11], date: r[12], hidden: r[13] === "مخفي" };
  }).filter(function (q) { return q.id && q.t && (!grade || q.grade === grade) && (!publishedOnly || !q.hidden); }).map(function (q) {
    if (publishedOnly) { delete q.row; delete q.author; delete q.a; }
    return q;
  });
}

/* ====================== التصحيح في الخادم ====================== */
function keyFor_(grade, model, section) {
  return KEYS[grade + ":" + model + ":" + section] || null;
}
function assertPracticeUnlocked_(grade, model) {
  var cfg = examConfig_(grade);
  if (cfg.open && cfg.model && cfg.model === model) {
    throw new Error("هذا النموذج هو اختبار مفتوح حاليًا، والتدريب عليه مغلق حتى ينتهي الاختبار");
  }
}
function normAnswers_(answers, total) {
  var a = String(answers || "").toUpperCase(), out = "";
  for (var i = 0; i < total; i++) {
    var c = a.charAt(i);
    out += "ABCDE".indexOf(c) >= 0 ? c : "-";
  }
  return out;
}
/* تصحيح قسم واحد: من KEYS للنماذج، أو من ورقة بنك الأسئلة لأسئلة البنك (x.ids) */
function gradeSection_(grade, model, x, includeKeys) {
  var key;
  if (model === "bank") {
    var byId = {};
    bankFor_(grade, false).forEach(function (q) { byId[q.id] = q; });
    key = (x.ids || []).map(function (id) {
      var q = byId[id];
      return q ? "ABCDE".charAt(q.a) : "-";
    }).join("");
  } else {
    key = keyFor_(grade, model, x.id);
    if (!key) throw new Error("مفتاح إجابة هذا النموذج غير موجود في الخادم. راجع مشرف المنصة.");
  }
  var answers = normAnswers_(x.answers, key.length), score = 0;
  for (var i = 0; i < key.length; i++) if (answers.charAt(i) === key.charAt(i)) score++;
  var pct = key.length ? Math.round(score / key.length * 100) : 0;
  var out = { id: x.id, score: score, total: key.length, pct: pct, level: level_(pct), answers: answers };
  if (includeKeys) out.keys = key;
  return out;
}
function gradedSummary_(secs) {
  var score = 0, total = 0;
  secs.forEach(function (g) { score += g.score; total += g.total; });
  var pct = total ? Math.round(score / total * 100) : 0;
  return { sections: secs, score: score, total: total, pct: pct, level: level_(pct) };
}
function imageFolder_() {
  var id = getSetting_("imagesFolder");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var f = DriveApp.createFolder("منصة نافس – صور بنك الأسئلة");
  setSetting_("imagesFolder", f.getId(), "مجلد صور بنك الأسئلة في Google Drive");
  return f;
}
