/* إعداد ربط المنصة بجدول Google
   ضع هنا رابط تطبيق الويب الذي يظهر بعد نشر Google Apps Script (ينتهي بـ /exec).
   إذا ترك فارغًا تعمل صفحات التدريب فقط دون حفظ النتائج. */
window.NAFS_CONFIG = {
  API_URL: "https://script.google.com/macros/s/AKfycbyy9RtH4mTSctOVALLZrLNgyZ4JtNcLxR8sSVg6-XFHSAYW8hquoTEIQa99pogBmxzDpQ/exec",
  SCHOOL: "مدارس أجيال الحديثة الأهلية",
  AUTHOR: "فاتن للحلول البرمجية",
  AUTHOR_ROLE: "مشرف القدرات والتحصيل الدراسي"
};

/* أدوات مشتركة بين صفحات المنصة: الأرقام العربية، النوافذ، والاتصال بخادم Google */
(function () {
  "use strict";
  var U = {};
  U.LETTERS = ["أ", "ب", "ج", "د", "هـ"];
  U.LETTERS_EN = ["A", "B", "C", "D", "E"];
  /* الصفوف: g* = أهلي بنين، g*f = أهلي بنات، ig* = عالمي بنين، ig*f = عالمي بنات.
     رموز البنين القديمة كما هي دون تغيير؛ البنات رموز جديدة منفصلة تمامًا في
     الطلاب والنتائج والإعدادات والصلاحيات، وتشارك البنينَ نماذجَ الأسئلة نفسها حاليًا. */
  U.GRADES = { g3: "الصف الثالث الابتدائي – بنين", g6: "الصف السادس الابتدائي – بنين", g9: "الصف الثالث المتوسط – بنين",
    g3f: "الصف الثالث الابتدائي – بنات", g6f: "الصف السادس الابتدائي – بنات", g9f: "الصف الثالث المتوسط – بنات",
    ig3: "ثالث ابتدائي – عالمي بنين (Grade 3 Intl Boys)", ig6: "سادس ابتدائي – عالمي بنين (Grade 6 Intl Boys)", ig9: "ثالث متوسط – عالمي بنين (Grade 9 Intl Boys)",
    ig3f: "ثالث ابتدائي – عالمي بنات (Grade 3 Intl Girls)", ig6f: "سادس ابتدائي – عالمي بنات (Grade 6 Intl Girls)", ig9f: "ثالث متوسط – عالمي بنات (Grade 9 Intl Girls)" };
  U.GRADE_SHORT = { g3: "ثالث ابتدائي بنين", g6: "سادس ابتدائي بنين", g9: "ثالث متوسط بنين",
    g3f: "ثالث ابتدائي بنات", g6f: "سادس ابتدائي بنات", g9f: "ثالث متوسط بنات",
    ig3: "ثالث عالمي بنين", ig6: "سادس عالمي بنين", ig9: "ثالث متوسط عالمي بنين",
    ig3f: "ثالث عالمي بنات", ig6f: "سادس عالمي بنات", ig9f: "ثالث متوسط عالمي بنات" };
  /* بيانات الأسئلة: البنات تستعمل نماذج البنين نفسها (لا ملفات data جديدة).
     لو وصلت اختبارات بنات مختلفة لاحقًا: سجّل بياناتها برمز البنات (NAFS.register id:"g3f")
     وستُستخدم تلقائيًا بدل الاسم المستعار، مع مفاتيح "g3f:..." في Code.gs. */
  U.DATA_GRADE = { g3f: "g3", g6f: "g6", g9f: "g9", ig3f: "ig3", ig6f: "ig6", ig9f: "ig9", k4: "k3", k3f: "k3", k4f: "k3", ik4: "ik3", ik3f: "ik3", ik4f: "ik3", k6: "k5", k5f: "k5", k6f: "k5", ik6: "ik5", ik5f: "ik5", ik6f: "ik5", k8: "k7", k7f: "k7", k8f: "k7", ik8: "ik7", ik7f: "ik7", ik8f: "ik7", k10: "k9", k9f: "k9", k10f: "k9", ik10: "ik9", ik9f: "ik9", ik10f: "ik9", k12: "k11", k11f: "k11", k12f: "k11", ik12: "ik11", ik11f: "ik11", ik12f: "ik11" };
  U.dataGrade = function (g) { return U.DATA_GRADE[g] || g; };
  /* الأقسام الأربعة لصلاحيات مشرف القسم */
  U.SECTIONS = { "national-boys": "أهلي بنين", "national-girls": "أهلي بنات",
    "intl-boys": "عالمي بنين (International Boys)", "intl-girls": "عالمي بنات (International Girls)" };
  U.SECTION_GRADES = { "national-boys": ["g3", "g6", "g9"], "national-girls": ["g3f", "g6f", "g9f"],
    "intl-boys": ["ig3", "ig6", "ig9"], "intl-girls": ["ig3f", "ig6f", "ig9f"] };
  U.gradeSection = function (g) {
    for (var sec in U.SECTION_GRADES) if (U.SECTION_GRADES[sec].indexOf(g) >= 0) return sec;
    return "";
  };
  U.isGirls = function (g) { return /f$/.test(g || ""); };
  U.sectionHome = function (g) {
    if (/^i?k\d/.test(g || "")) return U.isIntl(g) ? (U.isGirls(g) ? "kangaroo-intl-girls.html" : "kangaroo-intl.html")
                       : (U.isGirls(g) ? "kangaroo-national-girls.html" : "kangaroo-national.html");
    return U.isIntl(g) ? (U.isGirls(g) ? "intl-girls.html" : "intl.html")
                       : (U.isGirls(g) ? "national-girls.html" : "national.html");
  };
  U.SUBJECTS = { reading: "القراءة", math: "الرياضيات", science: "العلوم", english: "اللغة الإنجليزية (English)" };
  U.SUBJECTS_EN = { reading: "Reading", math: "Mathematics", science: "Science", english: "English" };
  U.GRADE_SUBJECTS = { g3: ["reading", "math"], g6: ["reading", "math", "science"], g9: ["reading", "math", "science"],
    g3f: ["reading", "math"], g6f: ["reading", "math", "science"], g9f: ["reading", "math", "science"],
    ig3: ["reading", "math"], ig6: ["reading", "math", "science"], ig9: ["reading", "math", "science"],
    ig3f: ["reading", "math"], ig6f: ["reading", "math", "science"], ig9f: ["reading", "math", "science"] };

  /* ---------- كانجارو Kangaroo: صفوف ٣–١٢ في أربعة أقسام ----------
     الرموز: k3..k12 أهلي بنين، k3f.. أهلي بنات، ik3.. عالمي بنين، ik3f.. عالمي بنات.
     المادة: الرياضيات فقط. كل رمز مستقل تمامًا في الطلاب والنتائج والصلاحيات والبنك. */
  U.KANGAROO_GRADES = [3,4,5,6,7,8,9,10,11,12];
  U.KANGAROO_STAGE_AR = {3:"الثالث الابتدائي",4:"الرابع الابتدائي",5:"الخامس الابتدائي",6:"السادس الابتدائي",7:"الأول المتوسط",8:"الثاني المتوسط",9:"الثالث المتوسط",10:"الأول الثانوي",11:"الثاني الثانوي",12:"الثالث الثانوي"};
  U.KANGAROO_SHORT_AR = {3:"ثالث ابتدائي",4:"رابع ابتدائي",5:"خامس ابتدائي",6:"سادس ابتدائي",7:"أول متوسط",8:"ثاني متوسط",9:"ثالث متوسط",10:"أول ثانوي",11:"ثاني ثانوي",12:"ثالث ثانوي"};
  (function () {
    var secs = { "kangaroo-boys": "🦘 كانجارو أهلي بنين", "kangaroo-girls": "🦘 كانجارو أهلي بنات",
      "kangaroo-intl-boys": "🦘 كانجارو عالمي بنين (Kangaroo Intl Boys)", "kangaroo-intl-girls": "🦘 كانجارو عالمي بنات (Kangaroo Intl Girls)" };
    Object.keys(secs).forEach(function (s) { U.SECTIONS[s] = secs[s]; U.SECTION_GRADES[s] = []; });
    U.KANGAROO_GRADES.forEach(function (n) {
      var defs = [
        ["k" + n, "kangaroo-boys", "كانجارو – الصف " + U.KANGAROO_STAGE_AR[n] + " – بنين", "كانجارو " + U.KANGAROO_SHORT_AR[n] + " بنين"],
        ["k" + n + "f", "kangaroo-girls", "كانجارو – الصف " + U.KANGAROO_STAGE_AR[n] + " – بنات", "كانجارو " + U.KANGAROO_SHORT_AR[n] + " بنات"],
        ["ik" + n, "kangaroo-intl-boys", "Kangaroo Grade " + n + " – International Boys (كانجارو عالمي بنين)", "Kangaroo G" + n + " Boys"],
        ["ik" + n + "f", "kangaroo-intl-girls", "Kangaroo Grade " + n + " – International Girls (كانجارو عالمي بنات)", "Kangaroo G" + n + " Girls"]
      ];
      defs.forEach(function (d) {
        U.GRADES[d[0]] = d[2]; U.GRADE_SHORT[d[0]] = d[3];
        U.GRADE_SUBJECTS[d[0]] = ["math"]; U.SECTION_GRADES[d[1]].push(d[0]);
      });
    });
  })();
  U.isKangaroo = function (g) { return /^i?k\d/.test(g || ""); };
  U.gradePage = function (g) { return U.isKangaroo(g) ? "kangaroo-grade.html?g=" + g : g + ".html"; };
  U.lang = function () { return document.documentElement.lang === "en" ? "en" : "ar"; };
  U.isIntl = function (g) { return /^i[kg]/.test(g || ""); };
  U.ar = function (n) { return String(n == null ? "" : n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  U.latin = function (s) { return String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }); };
  /* ---------- أرقام العرض: عربية ٠١٢٣ في الأقسام العربية، غربية 0123 في العالمي ----------
     تحويل عرضي فقط لنصوص الصفحة؛ البيانات والإجابات والتصحيح والمعرفات لا تتغير.
     محمي من التحويل: الروابط والبريد والمعرفات الملتصقة بحروف لاتينية (t08920)
     والصيغ الكيميائية والمتغيرات (H2O، x2) وعبارات مثل Grade 3 و5 kg. */
  var DIGITS_PROTECT = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[^\s<>"']+@[^\s<>"']+|[A-Za-z]{2,}\s+\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s+[A-Za-z]{2,}\b|\d+(?:st|nd|rd|th)\b|[A-Za-z]+(?:[_-][A-Za-z0-9]+)*\d[A-Za-z0-9_-]*)/g;
  U.digits = function (s, mode) {
    var str = String(s == null ? "" : s);
    return str.split(DIGITS_PROTECT).map(function (part, i) {
      if (i % 2 === 1) return part; /* جزء محمي */
      if (mode === "lat") {
        return U.latin(part).replace(/(\d)٫(\d)/g, "$1.$2").replace(/(\d)٬(\d)/g, "$1,$2")
          .replace(/(\d)٪/g, "$1%").replace(/٪(\d)/g, "%$1");
      }
      return part.replace(/[۰-۹]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"["۰۱۲۳۴۵۶۷۸۹".indexOf(d)]; })
        .replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; })
        .replace(/([٠-٩])\.([٠-٩])/g, "$1٫$2")
        .replace(/([٠-٩]),(?=[٠-٩]{3}(?:[^٠-٩]|$))/g, "$1٬")
        .replace(/([٠-٩])%/g, "$1٪").replace(/%([٠-٩])/g, "٪$1");
    }).join("");
  };
  U.digitsMode = function (scope) {
    if (document.body && document.body.classList.contains("admin") && U.lang() === "en") return "lat";
    var grade = document.body && document.body.getAttribute("data-grade");
    if (grade && U.isIntl(grade)) return "lat"; /* العالمي غربي دائمًا */
    var key = (scope === "admin" || (document.body && document.body.classList.contains("admin")))
      ? "nafs:adminDigits" : "nafs:digits";
    try { return localStorage.getItem(key) === "lat" ? "lat" : "ar"; } catch (e) { return "ar"; }
  };
  U.digitsToggle = function (scope) {
    if (document.body && document.body.classList.contains("admin") && U.lang() === "en") return "";
    var grade = document.body && document.body.getAttribute("data-grade");
    if (grade && U.isIntl(grade)) return "";
    var mode = U.digitsMode(scope);
    return '<button type="button" class="digits-toggle no-digits" data-digits-scope="' + (scope || "student") +
      '" title="' + (mode === "ar" ? "عرض الأرقام 123" : "عرض الأرقام ١٢٣") +
      '" aria-label="تبديل شكل الأرقام">' + (mode === "ar" ? "123" : "١٢٣") + "</button>";
  };
  var digitsApplying = false;
  function digitsSkip(el) {
    if (!el || !el.closest) return true;
    if (el.closest("script,style,textarea,input,pre,code,.no-digits,.cred,.linkrow,.xb-name,.digits-toggle")) return true;
    /* جزيرة LTR داخل صفحة عربية (رقم/رابط) تُترك كما هي؛ أما الصفحة العالمية كلها LTR فتُحوَّل للغربي */
    var ltr = el.closest("[dir=\"ltr\"]");
    return !!(ltr && ltr !== document.documentElement && ltr !== document.body && U.digitsMode() === "ar");
  }
  function digitsForcedMode(el) {
    var f = el && el.closest && el.closest(".digits-lat,.digits-ar");
    if (!f) return null;
    return f.classList.contains("digits-lat") ? "lat" : "ar";
  }
  U.applyDigits = function (root) {
    if (!root || digitsApplying) return;
    digitsApplying = true;
    try {
      var mode = U.digitsMode();
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (node) {
        var el = node.parentElement;
        if (!el || digitsSkip(el)) return;
        var m = digitsForcedMode(el) || mode;
        var v = U.digits(node.nodeValue, m);
        if (v !== node.nodeValue) node.nodeValue = v;
      });
      var els = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll("[title],[aria-label],[placeholder]")) : [];
      if (root.nodeType === 1 && root.matches && root.matches("[title],[aria-label],[placeholder]")) els.push(root);
      Array.prototype.forEach.call(els, function (el) {
        if (digitsSkip(el) && !(el.tagName === "INPUT" && !el.closest(".no-digits,[dir=\"ltr\"]"))) return;
        var m = digitsForcedMode(el) || mode;
        ["title", "aria-label", "placeholder"].forEach(function (a) {
          var v = el.getAttribute(a);
          if (v) { var nv = U.digits(v, m); if (nv !== v) el.setAttribute(a, nv); }
        });
      });
    } finally { digitsApplying = false; }
  };
  U.initDigits = function () {
    if (!document.body || U._digitsInit) return;
    U._digitsInit = true;
    U.applyDigits(document.body);
    if (window.MutationObserver) {
      new MutationObserver(function (muts) {
        if (digitsApplying) return;
        muts.forEach(function (mu) {
          if (mu.type === "characterData") {
            var el = mu.target.parentElement;
            if (el && !digitsSkip(el)) {
              var v = U.digits(mu.target.nodeValue, digitsForcedMode(el) || U.digitsMode());
              if (v !== mu.target.nodeValue) { digitsApplying = true; mu.target.nodeValue = v; digitsApplying = false; }
            }
          } else if (mu.type === "attributes") {
            var el2 = mu.target;
            if (!digitsSkip(el2) || (el2.tagName === "INPUT" && mu.attributeName === "placeholder" && !el2.closest(".no-digits,[dir=\"ltr\"]"))) {
              var v2 = el2.getAttribute(mu.attributeName);
              if (v2) {
                var nv = U.digits(v2, digitsForcedMode(el2) || U.digitsMode());
                if (nv !== v2) { digitsApplying = true; el2.setAttribute(mu.attributeName, nv); digitsApplying = false; }
              }
            }
          } else {
            Array.prototype.forEach.call(mu.addedNodes, function (node) {
              if (node.nodeType === 1) U.applyDigits(node);
              else if (node.nodeType === 3 && node.parentElement && !digitsSkip(node.parentElement)) {
                var v3 = U.digits(node.nodeValue, digitsForcedMode(node.parentElement) || U.digitsMode());
                if (v3 !== node.nodeValue) { digitsApplying = true; node.nodeValue = v3; digitsApplying = false; }
              }
            });
          }
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ["title", "aria-label", "placeholder"] });
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".digits-toggle");
      if (!b) return;
      var scope = b.getAttribute("data-digits-scope") || "student";
      var key = scope === "admin" ? "nafs:adminDigits" : "nafs:digits";
      var next = U.digitsMode(scope) === "ar" ? "lat" : "ar";
      try { localStorage.setItem(key, next); } catch (err) { }
      U.applyDigits(document.body);
      Array.prototype.forEach.call(document.querySelectorAll(".digits-toggle"), function (x) {
        var m = U.digitsMode(x.getAttribute("data-digits-scope") || "student");
        x.textContent = m === "ar" ? "123" : "١٢٣";
        x.title = m === "ar" ? "عرض الأرقام 123" : "عرض الأرقام ١٢٣";
      });
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", U.initDigits);
  else U.initDigits();

  /* ---------- لغة لوحة التحكم: إنجليزية تلقائيًا لمن نطاقه عالمي فقط ----------
     مشرف قسم/معلم صلاحياته كلها عالمية (نافس عالمي أو كانجارو عالمي) يدخل اللوحة
     بالإنجليزية LTR، والأهلي فقط بالعربية، والمختلط/المشرف العام على آخر اختيار
     محفوظ (افتراضي عربي). زر EN/عربي في اللوحة يحفظ الاختيار للمستخدم والجهاز. */
  U.SECTIONS_EN = { "national-boys": "National Boys", "national-girls": "National Girls",
    "intl-boys": "International Boys", "intl-girls": "International Girls",
    "kangaroo-boys": "🦘 Kangaroo National Boys", "kangaroo-girls": "🦘 Kangaroo National Girls",
    "kangaroo-intl-boys": "🦘 Kangaroo International Boys", "kangaroo-intl-girls": "🦘 Kangaroo International Girls" };
  U.GRADES_EN = {}; U.GRADE_SHORT_EN = {};
  Object.keys(U.GRADES).forEach(function (g) {
    var n = (g.match(/\d+/) || [""])[0], girls = U.isGirls(g), intl = U.isIntl(g), kang = U.isKangaroo(g);
    var who = (intl ? "International " : "National ") + (girls ? "Girls" : "Boys");
    U.GRADES_EN[g] = (kang ? "Kangaroo Grade " : "Grade ") + n + " – " + who;
    U.GRADE_SHORT_EN[g] = (kang ? "Kangaroo G" : "G") + n + " " + (intl ? "Intl " : "") + (girls ? "Girls" : "Boys");
  });
  U.adminLangFor = function (user) {
    try {
      if (user && user.username) {
        var saved = localStorage.getItem("nafs:adminLang:" + user.username);
        if (saved === "en" || saved === "ar") return saved;
      }
      var secs = [], grades = [];
      if (user && user.role === "supervisor")
        secs = (Array.isArray(user.scope) ? user.scope : String(user.scope || "").split(","))
          .filter(function (x) { return U.SECTIONS[x]; });
      if (user && user.role === "teacher")
        grades = String(user.perms || "").split(",").filter(Boolean).map(function (p) { return p.split(":")[0]; });
      if (secs.length && secs.every(function (x) { return /intl/.test(x); })) return "en";
      if (secs.length && secs.every(function (x) { return !/intl/.test(x); })) return "ar";
      if (grades.length && grades.every(function (g) { return U.isIntl(g); })) return "en";
      if (grades.length && grades.every(function (g) { return !U.isIntl(g); })) return "ar";
      var dev = localStorage.getItem("nafs:adminLang");
      if (dev === "en" || dev === "ar") return dev;
      if (/intl/.test(document.referrer || "")) return "en";
    } catch (e) { }
    return "ar";
  };
  U.langToggle = function () {
    var en = U.lang() === "en";
    return '<button type="button" class="lang-toggle no-digits" title="' +
      (en ? "التبديل إلى العربية" : "Switch to English") + '" aria-label="' +
      (en ? "التبديل إلى العربية" : "Switch to English") + '">🌐 ' + (en ? "عربي" : "EN") + "</button>";
  };
  /* قاموس واجهة اللوحة: يُطبَّق على النصوص الظاهرة فقط في الوضع الإنجليزي،
     ولا يمس بيانات الطلاب ولا نصوص الأسئلة ولا ورقة الاختبار المطبوعة. */
  var ADMIN_I18N = {
    "مدارس أجيال الحديثة الأهلية": "Modern Generations Advanced Schools",
    "مدارس أجيال الحديثة المتطورة": "Modern Generations Advanced Schools",
    "منصة نافس للاختبارات والتدريب": "NAFS Exam & Training Platform",
    "لوحة المعلمين والمشرف": "Teachers & Supervisor Panel",
    "فاتن للحلول البرمجية": "Faten Software Solutions",
    "إعداد:": "Prepared by:", "المهندسة فاتن السعيد البيلي": "Eng. Faten Elsaid Elbeyaly",
    "مشرف القدرات والتحصيل الدراسي": "Supervisor of Qudrat and Academic Achievement",
    "أهلي بنين": "National Boys", "أهلي بنات": "National Girls",
    "عالمي بنين": "International Boys", "عالمي بنات": "International Girls",
    "كانجارو": "Kangaroo", "صفوف": "Grades",
    "يحتاج هذا الموقع إلى تفعيل JavaScript في المتصفح.": "This site requires JavaScript enabled in your browser.",
    "الرئيسية": "Home", "التقارير": "Reports", "الطلاب": "Students", "المعلمون": "Teachers",
    "إعداد الاختبارات": "Exam setup", "بنك الأسئلة": "Question bank", "طباعة الاختبار": "Print exam",
    "روابط الطلاب": "Student links", "حسابي": "My account", "تسجيل الخروج": "Logout",
    "تسجيل الدخول": "Login", "لوحتي": "My panel", "صفحتي": "My page",
    "جارٍ التحميل…": "Loading…", "جارٍ الحفظ…": "Saving…", "جارٍ التوليد…": "Generating…",
    "جارٍ الاستيراد…": "Importing…", "جارٍ التحضير…": "Preparing…", "جارٍ التنفيذ…": "Working…",
    "جارٍ الحساب…": "Calculating…", "جارٍ القراءة…": "Reading…", "جارٍ رفع الصورة…": "Uploading image…",
    "لوحة مشرف القسم": "Section supervisor panel", "لوحة المشرف": "Supervisor panel",
    "مشرف عام (جميع الأقسام)": "General supervisor (all sections)", "مشرف عام": "General supervisor",
    "مشرف قسم": "Section supervisor", "معلم": "Teacher", "أقسامك": "Your sections",
    "تظهر لك بياناتها فقط": "you only see its data",
    "الطلاب المسجلون": "Registered students", "نتائج مسجلة": "Recorded results",
    "آخر النتائج": "Latest results", "لا توجد نتائج بعد": "No results yet",
    "إضافة طلاب": "Add students", "إضافة حساب": "Add account", "فتح أو إغلاق اختبار": "Open or close an exam",
    "الاختبار": "Exam", "الحالة": "Status", "أدّوا الاختبار": "Took the exam",
    "لم يُحدَّد": "Not set", "مفتوح": "Open", "مغلق": "Closed", "من": "of",
    "طالبًا مسجلًا": "registered students", "طالبًا": "students", "طالب": "students",
    "الطالب": "Student", "الصف": "Grade", "المادة": "Subject", "الدرجة": "Score",
    "المستوى": "Level", "التاريخ": "Date", "الفصل": "Class", "النسبة": "Percentage",
    "الزمن (دقيقة)": "Time (minutes)", "الزمن": "Time", "دقيقة": "minutes",
    "متقدم": "Advanced", "متمكن": "Proficient", "بحاجة إلى دعم": "Needs support",
    "اختبار مولّد من بنك الأسئلة": "Question-bank generated exam",
    "اذهب إلى الطلاب لتوليد أرقامهم السرية": "Go to Students to generate their PINs",
    "طالبًا بلا رقم سري في نطاقك، والرقم السري إلزامي فلن يستطيعوا الدخول":
      "students in your scope have no PIN; the PIN is mandatory, so they cannot log in",
    "يوجد": "There are",
    "لم تُحدَّد لك صفوف أو مواد بعد. تواصل مع مشرف المنصة.":
      "No grades or subjects have been assigned to you yet. Contact the platform supervisor.",
    "لا توجد نتائج": "No results", "جميع الفصول": "All classes", "كل الأعوام": "All years",
    "العام الدراسي": "Academic year", "عند تكرار المحاولة": "On repeated attempts",
    "آخر محاولة": "Last attempt", "أفضل محاولة": "Best attempt",
    "طباعة التقرير": "Print report", "فتح التقرير في نافذة طباعة": "Open report in print window",
    "من نافذة الطباعة اختر الطابعة، أو «حفظ كـ PDF / Save as PDF» لحفظ التقرير ملفًا. إن لم تفتح الطباعة هنا استعمل زر نافذة الطباعة.":
      "In the print dialog choose a printer, or “Save as PDF” to save the report as a file. If printing does not open here, use the print-window button.",
    "التقرير العام": "General report", "لا توجد نتائج لهذا الاختيار بعد": "No results for this selection yet",
    "متوسط النسبة": "Average percentage", "أعلى / أدنى": "Highest / lowest", "متوسط الزمن": "Average time",
    "توزيع الطلاب على المستويات": "Student distribution by level", "توزيع المستويات": "Level distribution",
    "فأعلى": "and above", "أقل من": "Below",
    "مقارنة الفصول": "Class comparison", "عدد الطلاب": "Students",
    "طلاب لم يؤدوا الاختبار": "Students who have not taken the exam", "تصدير القائمة": "Export list",
    "تحليل أسئلة بنك الأسئلة": "Question-bank item analysis", "تحليل الأسئلة": "Item analysis",
    "إتقان المهارات": "Skill mastery", "الأسئلة مرتبة من الأصعب إلى الأسهل": "Questions from hardest to easiest",
    "رقم": "No.", "السؤال": "Question", "أجاب إجابة صحيحة": "Answered correctly",
    "أكثر خيار خاطئ": "Most common wrong option", "أجاب عنه": "answered by",
    "عرض جميع الأسئلة": "Show all questions", "عرض أقل": "Show less",
    "لا توجد بيانات أسئلة بنك مرتبطة بهذه النتائج بعد": "No question-bank data is linked to these results yet",
    "تعذّر جلب مفتاح الإجابة من الخادم لتحليل الأسئلة. حدّث الصفحة أو راجع مشرف المنصة.":
      "Could not fetch the answer key from the server for item analysis. Refresh the page or contact the platform supervisor.",
    "نتائج الطلاب": "Student results", "بحث بالاسم أو الرقم": "Search by name or ID",
    "تصدير إكسل": "Export Excel", "طباعة": "Print", "سماح بالإعادة": "Allow retake",
    "حذف المحاولة ليتمكن الطالب من إعادة الاختبار": "Delete this attempt so the student can retake the exam",
    "حذف المحاولة": "Delete attempt",
    "ستُحذف نتيجة هذه المحاولة (لجميع مواد الاختبار) من الجدول، ويستطيع الطالب إعادة الاختبار. هل تريد المتابعة؟":
      "This attempt's result (all exam subjects) will be deleted from the sheet, and the student can retake the exam. Continue?",
    "إلغاء": "Cancel", "حذف": "Delete", "تم الحذف": "Deleted", "تم الحفظ": "Saved", "تم النسخ": "Copied",
    "تحديث": "Refresh", "جلب أحدث النتائج من الجدول": "Fetch the latest results from the sheet",
    "تقرير": "Report", "نتائج": "Results", "لم يختبروا": "Not tested",
    "تعذّر تجهيز التقرير للطباعة، حدّث الصفحة وحاول مرة أخرى":
      "Could not prepare the report for printing; refresh the page and try again",
    "المتصفح حجب نافذة الطباعة؛ اسمح بالنوافذ المنبثقة لهذا الموقع أو افتح الرابط في كروم":
      "The browser blocked the print window; allow pop-ups for this site or open the link in Chrome",
    "تعذّر فتح الطباعة؛ اسمح بالنوافذ المنبثقة أو اضغط Ctrl+P":
      "Could not open printing; allow pop-ups or press Ctrl+P",
    "إضافة طالب": "Add student", "من خلال المنصة": "Through the platform",
    "رفع ملف إكسل": "Upload Excel file", "نسخ ولصق": "Copy and paste",
    "من إكسل أو جوجل شيت": "From Excel or Google Sheets",
    "ترقية الطلاب للعام القادم": "Promote students to next year",
    "نافس وكانجارو تلقائيًا": "NAFS & Kangaroo automatically",
    "داخل جدول جوجل": "In the Google Sheet", "الكتابة في ورقة «الطلاب»": "Write in the Students sheet",
    "توليد أرقام سرية للمعروضين": "Generate PINs for displayed students",
    "توليد أرقام سرية لكل من ليس له رقم": "Generate PINs for everyone without one",
    "تصدير": "Export", "بحث": "Search", "الاسم أو الرقم": "Name or ID",
    "جميع الصفوف": "All grades", "رقم الطالب": "Student ID", "اسم الطالب": "Student name",
    "جوال ولي الأمر": "Parent mobile", "الرقم السري": "PIN", "مفعّل": "Active",
    "بلا رقم سري": "No PIN", "تعديل": "Edit", "إنشاء/إعادة تعيين الرقم السري": "Create/reset PIN",
    "حذف التسجيلات المحددة": "Delete selected enrollments", "تحديد الكل": "Select all",
    "كل الطلاب في نطاقك لديهم رقم سري مفعّل": "All students in your scope have an active PIN",
    "طالبًا بلا رقم سري في نطاقك": "students in your scope have no PIN",
    "أقسامك فقط": "your sections only",
    "والرقم السري إلزامي لكل طالب فلن يستطيعوا دخول الاختبار أو التدريب قبل تفعيله":
      "the PIN is mandatory for every student, so they cannot enter the exam or training before it is activated",
    "الرقم السري (٤ أرقام) إلزامي لكل طالب: لا يدخل الاختبار ولا التدريب إلا برقمه ورقمه السري، ولا يمكن إلغاؤه (يُعاد تعيينه برقم جديد عند الحاجة). اطبع قائمة الأرقام أو صدّرها فور توليدها لأنها لا تظهر مرة أخرى، ووزّعها على الطلاب بطاقات.":
      "The PIN (4 digits) is mandatory for every student: they can only enter the exam or training with their ID and PIN, and it cannot be cancelled (it is reset to a new number when needed). Print or export the PIN list immediately after generating it, as it will not be shown again, and distribute it to students as cards.",
    "المعروض": "Showing",
    "تسجيلًا (الطالب المسجل في نافس وكانجارو يظهر بسطر لكل قسم، برقم ورقم سري واحد)":
      "enrollments (a student registered in NAFS and Kangaroo appears once per section, with one ID and one PIN)",
    "يُعرض أول ٥٠٠ طالب، استخدم البحث أو التصفية": "Showing the first 500 students; use search or filters",
    "إضافة الطلاب داخل جدول Google مباشرة": "Add students directly in the Google Sheet",
    "افتح جدول بيانات المنصة في Google Drive، ثم ورقة": "Open the platform spreadsheet in Google Drive, then the",
    "واكتب أو الصق البيانات بدءًا من الصف الثاني بهذا الترتيب":
      "sheet, and write or paste the data starting from row 2 in this order",
    "في عمود الصف يكفي أن تكتب": "In the grade column you can write",
    "ثالث ابتدائي": "Grade 3", "سادس ابتدائي": "Grade 6", "ثالث متوسط": "Grade 9",
    "أو": "or", "للبنين، وأضف كلمة «بنات» للبنات (مثال": "for boys, and add “بنات” for girls (example",
    "وللقسم العالمي اكتب": "For the international section write",
    "ثالث عالمي بنات": "Grade 3 International Girls", "ثالث عالمي": "Grade 3 International",
    "وهكذا). ولقسم كانجارو (صفوف": "etc.). For Kangaroo (grades",
    "أضف كلمة «كانجارو»: مثال": "add the word “Kangaroo”: example",
    "ثالث ابتدائي كانجارو بنات": "Grade 3 Kangaroo Girls",
    "خامس ابتدائي كانجارو عالمي بنين": "Grade 5 Kangaroo International Boys",
    "بعد اللصق يُستحسن اختيار": "After pasting, it is recommended to choose",
    "منصة نافس": "NAFS Platform", "تنسيق ورقة الطلاب بعد اللصق": "Format students sheet after pasting",
    "من قائمة الجدول، ثم اضغط «تحديث» هنا": "from the sheet menu, then press “Refresh” here",
    "حذف التسجيلات": "Delete enrollments",
    "سيُحذف": "Will delete", "تسجيلًا من الأقسام المحددة فقط. الطالب المسجل في قسم آخر (نافس/كانجارو) يبقى مسجلًا فيه برقمه ورقمه السري، ولا تُحذف هويته إلا إذا لم يبقَ له أي تسجيل. تبقى النتائج السابقة في الجدول. هل أنت متأكد؟":
      "enrollments from the selected sections only. A student registered in another section (NAFS/Kangaroo) stays registered there with the same ID and PIN, and their identity is only deleted if no enrollment remains. Previous results stay in the sheet. Are you sure?",
    "تم حذف": "Deleted", "طالبًا بلا تسجيلات": "students with no enrollments",
    "الأرقام السرية للطلاب": "Student PINs", "الأرقام السرية الجديدة": "New PINs",
    "الرقم السري للطالب": "Student PIN", "الاسم": "Name", "الجوال": "Mobile",
    "تظهر الأرقام السرية مرة واحدة فقط لأنها تُحفظ مشفّرة. اطبع القائمة أو صدّرها الآن.":
      "PINs are shown only once because they are stored encrypted. Print or export the list now.",
    "تم": "Done", "لا يوجد طلاب معروضون": "No students displayed",
    "توليد أرقام سرية": "Generate PINs",
    "سيُولَّد رقم سري جديد (٤ أرقام) لـ": "A new PIN (4 digits) will be generated for",
    "طالبًا معروضًا الآن (رقم واحد لكل طالب مهما تعددت تسجيلاته)، ويحل محل أي رقم سابق لمن كان له رقم.":
      "currently displayed students (one PIN per student regardless of enrollments), replacing any previous PIN.",
    "فقط من ليس لهم رقم سري بعد": "Only those without a PIN yet",
    "توليد": "Generate", "كل المعروضين لهم أرقام سرية بالفعل": "All displayed students already have PINs",
    "كل الطلاب لديهم أرقام سرية بالفعل": "All students already have PINs",
    "سيُولَّد رقم سري (٤ أرقام) لـ": "A PIN (4 digits) will be generated for",
    "طالبًا بلا رقم سري في نطاقك": "students without a PIN in your scope",
    "كل الأقسام": "all sections",
    "دون المساس بأرقام من لديهم رقم بالفعل": "without changing existing PINs",
    "تظهر الأرقام مرة واحدة فقط، فاطبع القائمة أو صدّرها فور ظهورها ووزّعها بطاقات على الطلاب.":
      "The PINs are shown only once, so print or export the list as soon as it appears and distribute it to students as cards.",
    "توليد للجميع": "Generate for all",
    "يُرقّى كل طالب لصفه الأعلى بنفس رقمه ورقمه السري. كانجارو لكل طالب نشط (٣–١٢)، ونافس فقط لصفوف ٣ و٦ و٩: من يغادرها يخرج من نافس تلقائيًا ومن يدخلها يظهر فيها تلقائيًا. الصف ١٢ يصبح خريجًا مؤرشفًا، وتُغلق الاختبارات المفتوحة للعام الجديد، وتبقى النتائج السابقة محفوظة بعامها.":
      "Each student is promoted to the next grade with the same ID and PIN. Kangaroo is for every active student (3–12), and NAFS only for grades 3, 6 and 9: students leaving those grades exit NAFS automatically and students entering them appear automatically. Grade 12 becomes an archived graduate, open exams are closed for the new year, and previous results are kept with their year.",
    "آخر ترقية منفذة": "Last promotion run", "إلى": "to", "التراجع عن آخر ترقية": "Undo last promotion",
    "العام الحالي": "Current year", "العام القادم": "Next year", "الأقسام": "Sections",
    "طلاب باقون للإعادة (أرقامهم، سطر لكل طالب) — اختياري": "Students repeating the year (their IDs, one per line) — optional",
    "طلاب منقولون/مغادرون للأرشفة (أرقامهم) — اختياري": "Transferred/leaving students to archive (their IDs) — optional",
    "الطلاب المنقولون إلى المدرسة يُضافون بعد الترقية بالاستيراد المعتاد":
      "Students transferring into the school are added after promotion by the usual import",
    "إغلاق": "Close", "معاينة الترقية": "Preview promotion",
    "إجمالي الطلاب": "Total students", "يُرقَّون": "Promoted", "باقون للإعادة": "Repeating",
    "خريجون": "Graduates", "في كانجارو": "In Kangaroo",
    "نافس: باقون": "NAFS: staying", "داخلون جدد": "newly entering", "خارجون": "leaving",
    "من صف": "From grade", "العدد": "Count",
    "اختبارات مفتوحة حاليًا ستُغلق عند التنفيذ": "Currently open exams will be closed on execution",
    "استثناءات للمراجعة": "Exceptions to review",
    "ترقية عام": "Promotion for year", "منفذة من قبل ولا يمكن تنفيذها مرتين":
      "has already been run and cannot be run twice",
    "لتنفيذ الترقية اكتب كلمة «ترقية» (تُحفظ نسخة احتياطية تلقائيًا قبل التنفيذ وتُنزَّل لجهازك)":
      "To run the promotion, type the word “ترقية” (a backup is saved automatically before execution and downloaded to your device)",
    "تنفيذ الترقية إلى عام": "Run promotion to year",
    "التنفيذ للمشرف العام فقط؛ هذه معاينة داخل نطاقك": "Execution is for the general supervisor only; this is a preview within your scope",
    "نسخة-قبل-الترقية-": "pre-promotion-backup-", "تسجيلات قبل الترقية": "Enrollments before promotion",
    "رمز الصف": "Grade code",
    "ستُستعاد التسجيلات وإعدادات الاختبار كما كانت قبل الترقية. اكتب كلمة «تراجع» للتأكيد.":
      "Enrollments and exam settings will be restored as they were before the promotion. Type “تراجع” to confirm.",
    "تنفيذ التراجع": "Run undo",
    "تعديل بيانات الطالب": "Edit student data",
    "رقم الطالب (الهوية أو رقم المدرسة)": "Student ID (national ID or school number)",
    "مثال": "Example", "جوال ولي الأمر (اختياري)": "Parent mobile (optional)",
    "الطالب الجديد يحتاج توليد رقم سري من قائمة الطلاب قبل أول دخول، فالرقم السري إلزامي. وإن كان الرقم مسجلًا أصلًا في قسم آخر (نافس/كانجارو) فسيُضاف هذا التسجيل فقط ويبقى رقمه السري كما هو.":
      "A new student needs a PIN generated from the students list before first login, as the PIN is mandatory. If the ID is already registered in another section (NAFS/Kangaroo), only this enrollment is added and the PIN stays the same.",
    "إضافة طالب آخر بعد الحفظ": "Add another student after saving",
    "تغيير الصف هنا يضيف تسجيلًا جديدًا في الصف المختار ولا يحذف التسجيل الحالي؛ لحذف تسجيل استخدم «حذف التسجيلات المحددة» في القائمة.":
      "Changing the grade here adds a new enrollment in the selected grade and does not delete the current enrollment; to delete an enrollment use “Delete selected enrollments” in the list.",
    "حفظ": "Save", "اكتب رقم الطالب واسمه": "Enter the student ID and name",
    "الطالب مسجل أصلًا في هذا الصف": "The student is already registered in this grade",
    "تم حفظ": "Saved", "أُضيف تسجيله الجديد وبقي تسجيله السابق ورقمه السري":
      "new enrollment added; previous enrollment and PIN kept",
    "ولّد له رقمًا سريًا قبل دخوله": "generate a PIN for them before they log in",
    "مراجعة البيانات قبل الحفظ": "Review data before saving",
    "جاهز للحفظ": "Ready to save", "تسجيلًا": "enrollments", "طالب جديد": "new students",
    "تسجيل إضافي لطالب مسجل أصلًا في قسم آخر يبقى تسجيله السابق ورقمه السري كما هما":
      "additional enrollments for students already registered in another section (previous enrollment and PIN kept)",
    "تحديث لتسجيل موجود": "updates to existing enrollments",
    "الطلاب الجدد يحتاجون توليد أرقام سرية قبل أول دخول، فالرقم السري إلزامي لكل طالب":
      "New students need PINs generated before first login, as the PIN is mandatory for every student",
    "سيتم تجاهل": "Will ignore", "صفًا لنقص الرقم أو الاسم أو الصف": "rows missing ID, name or grade",
    "أو لأنه خارج أقسامك": "or because it is outside your sections",
    "الرقم": "ID", "يُعرض أول ٥٠ صفًا": "Showing the first 50 rows",
    "تمت إضافة": "Added", "تسجيل إضافي وتحديث": "additional enrollments and updated",
    "ولّد أرقامًا سرية لمن ليس له رقم قبل دخولهم": "generate PINs for those without one before they log in",
    "الصف (إن لم يكن في الملف)": "Grade (if not in the file)", "من الملف": "From file",
    "رفع ملف إكسل للطلاب": "Upload student Excel file",
    "يقبل ملف Excel": "Accepts an Excel file", "الصف الأول عناوين الأعمدة": "The first row is column headers",
    "تنزيل نموذج جاهز": "Download ready template", "الملف": "File", "قراءة الملف": "Read file",
    "اختر ملفًا": "Choose a file", "نموذج الطلاب": "Students template",
    "نسخ ولصق بيانات الطلاب": "Copy and paste student data",
    "حدد الخلايا في Excel أو Google Sheets وانسخها (Ctrl+C) ثم الصقها هنا (Ctrl+V). الترتيب":
      "Select the cells in Excel or Google Sheets, copy them (Ctrl+C) and paste here (Ctrl+V). Order",
    "البيانات": "Data", "متابعة": "Continue",
    "المعلمون والحسابات": "Teachers & accounts",
    "تظهر لك حسابات معلمي أقسامك فقط": "You only see teacher accounts in your sections",
    "ويمكنك إضافة معلمين أو مشرفي أقسام داخل نطاقك": "and you can add teachers or section supervisors within your scope",
    "يضيف المشرف العام المعلمين ومشرفي الأقسام ويحدد صلاحياتهم، فتُنشأ كلمة مرور تلقائيًّا وتُرسل عبر واتساب":
      "The general supervisor adds teachers and section supervisors and sets their permissions; a password is created automatically and sent via WhatsApp",
    "الصلاحيات": "Permissions", "آخر دخول": "Last login", "لم يدخل بعد": "Not logged in yet",
    "موقوف": "Suspended", "كلمة مرور جديدة وإرسالها": "New password and send it",
    "إعادة تعيين كلمة المرور": "Reset password",
    "ستُنشأ كلمة مرور جديدة لـ": "A new password will be created for",
    "وتتوقف القديمة. هل تريد المتابعة؟": "and the old one will stop working. Continue?",
    "إنشاء كلمة مرور": "Create password", "حذف الحساب": "Delete account",
    "هل تريد حذف حساب": "Delete account", "تبقى الأسئلة التي أضافها في البنك": "Questions they added stay in the bank",
    "جميع الصفوف والمواد": "All grades and subjects",
    "جميع الأقسام والصفوف والمواد": "All sections, grades and subjects",
    "تعديل الحساب": "Edit account", "اسم المستخدم (بالإنجليزية)": "Username (in English)",
    "رقم الجوال (واتساب)": "Mobile number (WhatsApp)", "نوع الحساب": "Account type",
    "أقسام مشرف القسم (يرى بياناتها فقط)": "Section supervisor sections (sees only their data)",
    "الصفوف والمواد التي يطّلع عليها المعلم": "Grades and subjects the teacher can access",
    "الحساب فعّال": "Account active", "إضافة وإنشاء كلمة مرور": "Add and create password",
    "اكتب الاسم": "Enter the name",
    "حدد صفًا ومادة واحدة على الأقل": "Select at least one grade and subject",
    "حدد قسمًا واحدًا على الأقل لمشرف القسم": "Select at least one section for the section supervisor",
    "بيانات دخول": "Login details for", "اسم المستخدم": "Username", "كلمة المرور": "Password",
    "تظهر كلمة المرور مرة واحدة فقط، لأنها تُحفظ في الجدول مشفّرة":
      "The password is shown only once, because it is stored encrypted in the sheet",
    "نسخ الرسالة": "Copy message", "إرسال عبر واتساب": "Send via WhatsApp", "فتح واتساب": "Open WhatsApp",
    "السلام عليكم ورحمة الله": "Assalamu alaikum wa rahmatullah",
    "تمت إضافتك في": "You have been added to", "تم تحديث بيانات دخولك إلى": "Your login details for",
    "رابط الدخول": "Login link", "صلاحياتك": "Your permissions",
    "يُرجى تغيير كلمة المرور من «حسابي» بعد أول دخول": "Please change your password from “My account” after first login",
    "حدد لكل صف مصدر الاختبار: نموذج جاهز أو اختبار مولّد من بنك أسئلة المعلمين، ثم افتحه أو أغلقه. إنشاء الاختبارات وتعديلها للمشرف العام فقط.":
      "For each grade, set the exam source: a ready model or an exam generated from the teachers' question bank, then open or close it. Creating and editing exams is for the general supervisor only.",
    "حالة اختبارات أقسامك للاطّلاع فقط. إنشاء الاختبارات وتعديلها وفتحها وقفلها للمشرف العام فقط، وتدير أنت الطلاب والمعلمين والتقارير وبنك الأسئلة داخل أقسامك.":
      "Your sections' exam status is view-only. Creating, editing, opening and closing exams is for the general supervisor only; you manage students, teachers, reports and the question bank within your sections.",
    "التفاصيل": "Details", "المحاولات": "Attempts", "مراجعة الإجابات": "Answer review",
    "غير محدود": "Unlimited", "فورًا": "Immediately", "بعد إغلاق الاختبار": "After exam closes",
    "مغلقة": "Closed", "نسخ": "Copy", "مصدر الاختبار": "Exam source",
    "نموذج جاهز": "Ready model", "النموذج": "Model", "اختر": "Choose",
    "الاختبار كاملًا": "Full exam", "فقط": "only",
    "عدد الأسئلة": "Number of questions", "المهارة": "Skill", "كل المهارات": "All skills",
    "المتاح في البنك": "Available in bank", "سؤالًا": "questions",
    "المطلوب أكبر من المتاح، أضف أسئلة أو قلّل العدد قبل الفتح":
      "Requested is more than available; add questions or reduce the count before opening",
    "زمن الاختبار (دقيقة)": "Exam time (minutes)",
    "كل طالب يحصل على مجموعة أسئلة مختلفة مختارة عشوائيًا دون تكرار من الأسئلة المنشورة في البنك، وتصحيحها في الخادم. أثناء فتح الاختبار يُقفل تدريب بنك الأسئلة لمواده.":
      "Each student gets a different randomly selected set without repetition from the published bank questions, graded on the server. While the exam is open, question-bank training for its subjects is locked.",
    "بدء نسخة جديدة من اختبار البنك (تصفير عدد المحاولات)": "Start a new bank-exam version (reset attempt counts)",
    "عنوان يظهر للطلاب (اختياري)": "Title shown to students (optional)",
    "الاختبار التجريبي الأول": "First mock exam",
    "عدد المحاولات (٠ = غير محدود)": "Number of attempts (0 = unlimited)",
    "عرض مراجعة الإجابات الصحيحة بعد إغلاق الاختبار": "Show correct-answer review after the exam closes",
    "عرض المراجعة فورًا حتى أثناء فتح الاختبار (غير مستحسن: قد تتسرب الإجابات)":
      "Show review immediately even while the exam is open (not recommended: answers may leak)",
    "الاختبار مفتوح للطلاب": "Exam open to students",
    "اختر مادة واحدة على الأقل لاختبار بنك الأسئلة": "Select at least one subject for the bank exam",
    "اكتب عدد أسئلة صحيحًا لكل مادة مختارة": "Enter a valid question count for each selected subject",
    "أسئلة البنك غير كافية للفتح في": "Not enough bank questions to open in",
    "اختر النموذج أولًا": "Choose the model first",
    "هذا النموذج قيد الإعداد ولم تصله أسئلة بعد، لا يمكن فتحه":
      "This model is under preparation and has no questions yet; it cannot be opened",
    "تم حفظ إعدادات": "Saved settings for",
    "تنبيه: أسئلة البنك غير كافية بعد لفتح الاختبار": "note: bank questions are not yet enough to open the exam",
    "الأسئلة المنشورة تظهر للطلاب في صفحة التدريب لصفها تحت «بنك أسئلة المعلمين»":
      "Published questions appear to students on their grade training page under “Teachers' question bank”",
    "استيراد من إكسل": "Import from Excel", "إضافة سؤال": "Add question", "الكل": "All",
    "أسئلتي فقط": "My questions only", "مخفي": "Hidden",
    "لا توجد أسئلة بعد. اضغط «إضافة سؤال»": "No questions yet. Press “Add question”",
    "حذف السؤال": "Delete question", "هل تريد حذف هذا السؤال من البنك؟": "Delete this question from the bank?",
    "إضافة سؤال إلى البنك": "Add question to bank", "تعديل السؤال": "Edit question",
    "الصف والمادة": "Grade and subject", "المهارة (اختياري)": "Skill (optional)",
    "الكسور": "Fractions", "نص السؤال": "Question text",
    "الخيارات (اختر الإجابة الصحيحة)": "Options (choose the correct answer)",
    "الخيار": "Option", "اختياري": "optional",
    "صورة للسؤال (اختياري)": "Question image (optional)", "أو الصق رابط صورة": "Or paste an image link",
    "مخفي (لا يظهر للطلاب)": "Hidden (not shown to students)",
    "تم حفظ السؤال": "Question saved", "هل تريد إضافة سؤال آخر؟": "Add another question?",
    "لا": "No", "سؤال جديد": "New question", "تعذرت قراءة الصورة": "Could not read the image",
    "استيراد أسئلة من إكسل": "Import questions from Excel",
    "الأعمدة بالترتيب": "Columns in order",
    "الخيار أ": "Option A", "الخيار ب": "Option B", "الخيار ج": "Option C", "الخيار د": "Option D",
    "الإجابة الصحيحة": "Correct answer", "الصف الأول عناوين": "First row is headers",
    "تنزيل نموذج": "Download template", "استيراد": "Import",
    "تم استيراد": "Imported", "وتعذر": "and failed", "نموذج بنك الأسئلة": "Question bank template",
    "الضرب": "Multiplication",
    "اطبع الاختبار الذي أدّاه الطلاب لمراجعته معهم": "Print the exam students took to review it with them",
    "ورقة الطالب": "Student paper", "بلا إجابات": "without answers",
    "نسخة المعلم": "Teacher copy", "بالمفاتيح وجدول الإجابات": "with keys and answer table",
    "تظهر لك صفوفك وموادك فقط، والمفاتيح تُجلب من الخادم بصلاحيتك ولا توجد في ملفات الموقع":
      "You only see your grades and subjects; keys are fetched from the server with your permission and are not in the site files",
    "الصف / القسم": "Grade / section",
    "نموذج جاهز (نافس / كانجارو)": "Ready model (NAFS / Kangaroo)",
    "لا نماذج بعد": "No models yet", "الاختبار كاملًا (موادك)": "Full exam (your subjects)",
    "المادة كاملة": "Full subject", "النسخة": "Version",
    "ورقة الطالب (بلا إجابات)": "Student paper (no answers)",
    "نسخة المعلم (بالمفاتيح)": "Teacher copy (with keys)",
    "تحضير الورقة": "Prepare paper", "طباعة / حفظ PDF": "Print / Save PDF",
    "من نافذة الطباعة اختر الطابعة، أو «حفظ كـ PDF» لحفظ ملف. الورقة A4 بأرقام صفحات، والأرقام عربية في الأقسام العربية وغربية في العالمية.":
      "In the print dialog choose a printer, or “Save as PDF” to save a file. The paper is A4 with page numbers; digits are Arabic in national sections and Western in international sections.",
    "هذا الاختبار ما زال مفتوحًا للطلاب حاليًا. نسخة المعلم فيها المفاتيح، فلا تُسلَّم ولا تُعرض للطلاب حتى يُغلق الاختبار.":
      "This exam is still open to students. The teacher copy contains the keys, so do not hand it out or show it to students until the exam closes.",
    "الاختبار ما زال مفتوحًا": "Exam still open",
    "هذا الاختبار مفتوح للطلاب حاليًا، ونسخة المعلم تحتوي مفاتيح الإجابة. تأكد أنها للمراجعة معك فقط ولن تصل إلى الطلاب قبل إغلاق الاختبار.":
      "This exam is currently open to students, and the teacher copy contains the answer keys. Make sure it is for your review only and will not reach students before the exam closes.",
    "متابعة التحضير": "Continue preparing",
    "لا أسئلة منشورة في البنك لهذا الصف والمادة بعد": "No published bank questions for this grade and subject yet",
    "لا نماذج جاهزة لهذا الصف بعد": "No ready models for this grade yet",
    "ليست لديك مادة في هذا النموذج": "You have no subject in this model",
    "أرسل الرابط المناسب لطلاب كل صف. رابطا الاختبار والتدريب يطلبان رقم الطالب ورقمه السري، فالمنصة لطلاب المدارس المسجلين فقط، وتُحفظ نتيجة الاختبار.":
      "Send the appropriate link to each grade's students. Exam and training links require the student ID and PIN; the platform is for registered school students only, and exam results are saved.",
    "التدريب (جميع النماذج)": "Training (all models)", "تدريب": "Training", "رابط": "Link",
    "واتساب": "WhatsApp",
    "تغيير كلمة المرور": "Change password", "كلمة المرور الحالية": "Current password",
    "كلمة المرور الجديدة (٦ أحرف على الأقل)": "New password (at least 6 characters)",
    "تأكيد كلمة المرور الجديدة": "Confirm new password",
    "كلمتا المرور غير متطابقتين": "Passwords do not match", "تم تغيير كلمة المرور": "Password changed",
    "انتهت الجلسة، سجّل الدخول مرة أخرى": "Session expired; log in again",
    "تعذر تحميل مكتبة إكسل. تحقق من الإنترنت": "Could not load the Excel library. Check your connection",
    "البيانات": "Data",
    "القراءة": "Reading", "الرياضيات": "Mathematics", "العلوم": "Science", "اللغة الإنجليزية": "English",
    "اختبار": "Exam", "بالعربية": "in Arabic",
    "أ": "A", "ب": "B", "ج": "C", "هـ": "E", "(د)": "(D)", "(أ/ب/ج/د)": "(A/B/C/D)", "أ/ب/ج/د": "A/B/C/D",
    "ويمكن أن يكون الصف الأول عناوين": "and the first row may be headers",
    "آخر ترقية منفذة: من": "Last promotion run: from",
    /* v27: مؤشرات اللوحة ومراجعة المفاتيح */
    "مراجعة المفاتيح": "Key review", "مراجعة مفاتيح الإجابة": "Answer-key review",
    "صفحة عرض المنصة": "Platform showcase page",
    "مؤشرات المنصة": "Platform metrics",
    "نسبة المشاركة في الاختبارات": "Exam participation",
    "أدّوا اختبارًا واحدًا على الأقل": "Took at least one exam",
    "متوسط نتائج الاختبارات": "Average exam score",
    "محاولات الاختبار": "exam attempts",
    "اختبارات مفتوحة الآن": "Exams open now",
    "من صفوف نطاقك": "of grades in your scope",
    "تغطية الأرقام السرية": "PIN coverage",
    "لديهم رقم سري مفعّل": "have an active PIN",
    "مؤشرات الأقسام": "Section metrics", "القسم": "Section",
    "التسجيلات": "Enrollments", "المشاركة": "Participation", "المتوسط": "Average",
    "مؤشرات المواد": "Subject metrics", "المحاولات": "Attempts",
    "متمكن فأعلى": "Proficient or above",
    "يحتاج انتباهك": "Needs your attention",
    "لا تنبيهات حاليًا في نطاقك": "No alerts in your scope right now",
    "مشاركة منخفضة في اختبار مفتوح": "Low participation in an open exam",
    "لم يُحدَّد اختبار لهذا الصف بعد وفيه طلاب مسجلون": "No exam set yet for this grade, which has registered students",
    "بندًا في نطاقك": "items in your scope",
    "افتح قائمة المراجعة": "Open the review checklist",
    "توزيع نتائج الاختبارات على المستويات": "Exam results by level",
    "كل محاولات الاختبار المسجلة في نطاقك": "All recorded exam attempts in your scope",
    "قائمة مراجعة مفاتيح الإجابة": "Answer-key review checklist",
    "تتبّع مراجعة المعلمين لمفاتيح النماذج التي حُلّت اجتهادًا (Model 2 وModel 3 عالمي، وكانجارو) قبل اعتمادها نهائيًا. هذه الصفحة لا تعرض أي مفتاح إجابة؛ المراجعة نفسها تتم من نسخة المعلم في «طباعة الاختبار» أو تحليل الأسئلة في التقارير، وتُسجَّل هنا الحالة فقط.":
      "Track teachers' review of the answer keys that were solved by best effort (International Model 2 and Model 3, and Kangaroo) before final approval. This page never shows any answer key; the review itself is done from the teacher copy in “Print exam” or the item analysis in Reports, and only the status is recorded here.",
    "تُحفظ الحالات على هذا الجهاز والمتصفح فقط، ولا تُرسل إلى الخادم. صدّر نسخة JSON وشاركها مع المشرف، أو استورد نسخة وصلتك، حتى تتجمع المراجعات في مكان واحد.":
      "Statuses are saved on this device and browser only and are not sent to the server. Export a JSON backup and share it with the supervisor, or import a backup you received, so reviews are gathered in one place.",
    "المجموعة": "Group", "كل المجموعات": "All groups", "كل الحالات": "All statuses",
    "لم تبدأ": "Not started", "قيد المراجعة": "In review",
    "تمت المراجعة": "Reviewed", "تحتاج تصحيحًا": "Needs correction",
    "المراجع": "Reviewer", "اسم المعلم المراجع": "Reviewing teacher's name",
    "تاريخ المراجعة": "Review date", "ملحوظات": "Notes",
    "ملحوظة قصيرة (اختياري)": "Short note (optional)",
    "عدد الأسئلة": "Questions", "النموذج": "Model",
    "كانجارو أهلي": "Kangaroo National", "كانجارو عالمي": "Kangaroo International",
    "تصدير القائمة إكسل": "Export checklist to Excel",
    "تصدير نسخة JSON": "Export JSON backup", "استيراد نسخة JSON": "Import JSON backup",
    "تم حفظ حالة المراجعة على هذا الجهاز": "Review status saved on this device",
    "تم استيراد": "Imported", "بندًا من النسخة": "items from the backup",
    "ملف الاستيراد غير صالح": "The import file is not valid",
    "لا بنود مراجعة في نطاقك": "No review items in your scope",
    "تظهر لك بنود صفوفك وموادك فقط": "You only see items for your grades and subjects",
    "اكتملت": "Completed", "من بنود نطاقك": "of items in your scope",
    "بحث في القائمة": "Search the checklist",
    "قائمة مراجعة المفاتيح": "Key review checklist",
    /* v28: خطة التدخل التلقائية */
    "خطة التدخل": "Intervention plan", "خطة التدخل التلقائية": "Automatic intervention plan",
    "🧭 خطة التدخل التلقائية": "🧭 Automatic intervention plan",
    "تُولَّد من نتائج الاختبار وتحليل الأسئلة والمهارات داخل نطاقك فقط: مهارات ضعيفة، ومجموعات طلاب (يحتاج دعمًا / قيد المتابعة / متمكن / إتقان)، وخطوات علاجية وموعد إعادة قياس. راجع المسودة وعدّلها قبل الحفظ.":
      "Generated from exam results and item/skill analysis within your scope only: weak skills, student groups (needs support / watch / proficient / mastery), remedial steps and a reassessment date. Review and edit the draft before saving.",
    "تُحفظ الخطط في جدول المنصة (ورقة «خطط التدخل») وتظهر لكل من له صلاحية على الصف والمادة فقط.":
      "Plans are saved in the platform spreadsheet (the “Intervention plans” sheet) and are visible only to staff authorised for that grade and subject.",
    "الخادم لم يُحدَّث بعد بنسخة خطط التدخل، فتُحفظ الخطط على هذا الجهاز والمتصفح فقط الآن. صدّر نسخة JSON للاحتفاظ بها، وبعد لصق السكريبت الجديد ونشره ستُحفظ في الجدول ويمكن رفع الخطط المحلية إليه من هذه الصفحة.":
      "The server has not been updated with the intervention-plan version yet, so plans are currently saved on this device and browser only. Export a JSON backup to keep them; after the new script is pasted and deployed, plans will be saved in the spreadsheet and local plans can be uploaded to it from this page.",
    "رفع الخطط المحلية إلى الخادم": "Upload local plans to the server",
    "خطط محفوظة على هذا الجهاز": "plans saved on this device",
    "يحتاج دعمًا": "Needs support", "قيد المتابعة": "Watch", "متمكن": "Proficient", "إتقان": "Mastery",
    "أقل من ٥٠٪": "Below 50%", "٥٠٪ – ٦٤٪": "50% – 64%", "٦٥٪ – ٨٤٪": "65% – 84%", "٨٥٪ فأعلى": "85% and above",
    "مجموعات الطلاب حسب نتيجة الاختبار": "Student groups by exam result",
    "المهارات الأضعف": "Weakest skills", "إتقان المهارة": "Skill mastery",
    "طلاب مستهدفون": "Target students", "لا مهارات ضعيفة (أقل من ٦٥٪) في هذه النتائج": "No weak skills (below 65%) in these results",
    "أسئلة هذا النموذج بلا وسم مهارة، فستُبنى الخطة على المادة كاملة وأصعب أسئلتها. أضف وسم المهارة في بنك الأسئلة لتظهر خطط لكل مهارة.":
      "This model's questions have no skill tags, so the plan will be built for the whole subject and its hardest questions. Add skill tags in the question bank to get a plan per skill.",
    "توليد مسودة الخطة": "Generate draft plan", "مسودة الخطة (قابلة للتعديل قبل الحفظ)": "Draft plan (editable before saving)",
    "حفظ كل المسودات": "Save all drafts", "حفظ الخطة": "Save plan", "الخطط المحفوظة": "Saved plans",
    "لا خطط محفوظة في نطاقك بعد": "No saved plans in your scope yet",
    "المهارة المستهدفة": "Target skill", "النشاط العلاجي المقترح": "Suggested remedial activity",
    "عدد الحصص": "Sessions", "مدة الحصة (دقيقة)": "Session length (minutes)",
    "تاريخ إعادة القياس": "Reassessment date", "اختبار إعادة القياس المقترح": "Suggested reassessment test",
    "المسؤول عن التنفيذ": "Owner", "اسم المعلم المسؤول": "Responsible teacher's name",
    "حالة التنفيذ": "Status", "جارية": "In progress", "اكتملت": "Completed", "مؤجلة": "Postponed",
    "ملاحظات المتابعة": "Follow-up notes", "طباعة الخطة": "Print plan",
    "تصدير الخطط إكسل": "Export plans to Excel", "حذف الخطة": "Delete plan",
    "تم حفظ خطة التدخل": "Intervention plan saved", "تم حذف الخطة": "Plan deleted",
    "حذف هذه الخطة نهائيًا؟": "Delete this plan permanently?",
    "قائمة الطلاب المستهدفين": "Target student list", "نسبة المهارة": "Skill %", "نتيجة الاختبار": "Exam %",
    "إزالة من القائمة": "Remove from list", "طالبًا مستهدفًا": "target students",
    "من أدّوا الاختبار": "of those who took the exam",
    "أُدخلوا في الخطة لأن إتقانهم للمهارة دون الحد المطلوب": "Included because their skill mastery is below the required threshold (65%)",
    "آخر محاولة لكل طالب": "Latest attempt per student",
    "اختر صفًا ومادة واختبارًا فيه نتائج أولًا": "Choose a grade, subject and exam with results first",
    "لا نتائج لهذا الاختيار بعد، فلا يمكن توليد خطة": "No results for this selection yet, so no plan can be generated",
    "خطة تدخل": "Intervention plan", "تاريخ الإنشاء": "Created", "آخر تحديث": "Last updated",
    "أنشأها": "Created by", "المادة كاملة": "Whole subject",
    "أصعب الأسئلة": "Hardest questions", "سؤال": "question",
    "طلاب بحاجة إلى دعم في نتائج الاختبارات": "students needing support in exam results",
    "افتح خطة التدخل التلقائية": "Open the automatic intervention plan",
    "تم استيراد الخطط": "Plans imported", "تم رفع الخطط المحلية إلى الخادم": "Local plans uploaded to the server",
    "ملف خطط التدخل غير صالح": "The intervention-plan file is not valid",
    "من نافذة الطباعة اختر الطابعة، أو «حفظ كـ PDF» لحفظ الخطة ملفًا": "In the print dialog choose the printer, or “Save as PDF” to save the plan as a file",
  };
  var ADMIN_I18N_KEYS = Object.keys(ADMIN_I18N).sort(function (a, b) { return b.length - a.length; });
  U.trAdminText = function (s) {
    var out = String(s == null ? "" : s)
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
    if (!/[\u0600-\u06ff]/.test(out)) return out;
    ADMIN_I18N_KEYS.forEach(function (k) {
      var kk = k.replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
      if (out.indexOf(kk) < 0) return;
      if (kk.indexOf(" ") < 0) {
        /* كلمة مفردة: حدود كلمة حتى لا تفسد أسماء أو كلمات أطول (محمد، الجديدة) */
        var re = new RegExp("(?<![\\u0600-\\u06ff])" +
          kk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\u0600-\\u06ff])", "g");
        out = out.replace(re, ADMIN_I18N[k]);
      } else out = out.split(kk).join(ADMIN_I18N[k]);
    });
    return out.replace(/،/g, ", ").replace(/؛/g, "; ").replace(/٪/g, "%")
      .replace(/«/g, "“").replace(/»/g, "”")
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
  };
  function i18nSkip(el) {
    return !el || !el.closest || !!el.closest(
      "script,style,textarea,pre,code,.no-i18n,.exam-paper,.qt,.qopts,.qtxt,.lang-toggle");
  }
  U.trAdmin = function (root) {
    if (U.lang() !== "en" || !root) return;
    var nodes = [];
    if (root.nodeType === 3) nodes = [root];
    else if (root.nodeType === 1) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      var n; while ((n = walker.nextNode())) nodes.push(n);
    }
    nodes.forEach(function (node) {
      if (i18nSkip(node.parentElement)) return;
      var v = U.trAdminText(node.nodeValue);
      if (v !== node.nodeValue) node.nodeValue = v;
    });
    var els = root.nodeType === 1
      ? [root].concat(Array.prototype.slice.call(root.querySelectorAll("[title],[aria-label],[placeholder]")))
      : [];
    els.forEach(function (el) {
      if (i18nSkip(el)) return;
      ["title", "aria-label", "placeholder"].forEach(function (a) {
        var v = el.getAttribute && el.getAttribute(a);
        if (v) { var nv = U.trAdminText(v); if (nv !== v) el.setAttribute(a, nv); }
      });
    });
  };
  var adminLangObserver = null;
  U.applyAdminLang = function (user) {
    if (!document.body || !document.body.classList.contains("admin")) return U.lang();
    var lang = U.adminLangFor(user || (U.authInfo().staff || {}).user);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    document.body.classList.toggle("admin-en", lang === "en");
    document.title = lang === "en"
      ? "Teachers & Supervisor Panel – NAFS Platform"
      : "لوحة المعلمين والمشرف – منصة نافس";
    if (lang === "en") {
      if (!U.GRADES_AR) {
        U.GRADES_AR = U.GRADES; U.GRADE_SHORT_AR = U.GRADE_SHORT;
        U.SECTIONS_AR = U.SECTIONS; U.SUBJECTS_AR = U.SUBJECTS;
      }
      U.GRADES = U.GRADES_EN; U.GRADE_SHORT = U.GRADE_SHORT_EN;
      U.SECTIONS = U.SECTIONS_EN; U.SUBJECTS = U.SUBJECTS_EN;
      U.trAdmin(document.body);
      if (!adminLangObserver && window.MutationObserver) {
        adminLangObserver = new MutationObserver(function (muts) {
          muts.forEach(function (mu) {
            if (mu.type === "characterData") U.trAdmin(mu.target);
            Array.prototype.forEach.call(mu.addedNodes || [], function (node) { U.trAdmin(node); });
          });
        });
        adminLangObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    }
    return lang;
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".lang-toggle");
    if (!b || !document.body.classList.contains("admin")) return;
    var next = U.lang() === "en" ? "ar" : "en";
    try {
      localStorage.setItem("nafs:adminLang", next);
      var info = U.authInfo();
      if (info.staff && info.staff.user.username)
        localStorage.setItem("nafs:adminLang:" + info.staff.user.username, next);
    } catch (err) { }
    location.reload();
  });

  U.$ = function (sel, root) { return (root || document).querySelector(sel); };
  U.$all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  U.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  U.load = function (k, d, store) { try { var v = (store || localStorage).getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  U.save = function (k, v, store) { try { (store || localStorage).setItem(k, JSON.stringify(v)); } catch (e) { } };
  U.levelOf = function (p, lang) {
    var en = lang === "en";
    if (p >= 85) return { cls: "l1", t: en ? "Advanced" : "متقدم" };
    if (p >= 65) return { cls: "l2", t: en ? "Proficient" : "متمكن" };
    return { cls: "l3", t: en ? "Needs support" : "بحاجة إلى دعم" };
  };
  U.uid = function () { return "A" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };

  U.modal = function (title, body, actions, opts) {
    var back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = '<div class="modal' + (opts && opts.wide ? " wide" : "") + '" role="dialog" aria-modal="true"><h3>' + title + "</h3><div class=\"modal-body\">" + body + '</div><div class="actions"></div></div>';
    var box = U.$(".actions", back);
    (actions || [{ t: U.lang() === "en" ? "Close" : "إغلاق" }]).forEach(function (a) {
      var b = document.createElement("button");
      b.className = "btn " + (a.cls || "btn-light"); b.textContent = a.t;
      b.onclick = function () { if (a.fn && a.fn(back) === false) return; back.remove(); };
      box.appendChild(b);
    });
    back.addEventListener("click", function (e) { if (e.target === back && !(opts && opts.sticky)) back.remove(); });
    document.body.appendChild(back);
    var f = U.$("input,select,textarea", back) || box.lastChild; if (f) f.focus();
    return back;
  };

  U.toast = function (msg, bad) {
    var t = document.createElement("div");
    t.className = "toast" + (bad ? " bad" : "");
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("out"); }, 3200);
    setTimeout(function () { t.remove(); }, 3800);
  };

  /* ---------- الاتصال بالخادم ---------- */
  U.hasApi = function () { return !!(window.NAFS_CONFIG && /^https?:\/\//.test(NAFS_CONFIG.API_URL)); };
  /* ترجمة رسائل خطأ الخادم للواجهة الإنجليزية */
  U.tErr = function (msg) {
    if (U.lang() !== "en") return msg;
    var m = String(msg || "");
    var map = {
      "رقم الطالب غير مسجل في المنصة. راجع معلمك.": "This student ID is not registered on the platform. Please check with your teacher.",
      "رقم الطالب غير مسجل": "This student ID is not registered.",
      "الاختبار مغلق حاليًا": "The exam is currently closed.",
      "اكتب الرقم السري المكوّن من ٤ أرقام الذي أعطاك إياه المعلم.": "Enter the 4-digit PIN your teacher gave you.",
      "لم يُفعَّل الرقم السري لهذا الطالب بعد، راجع معلمك.": "Your PIN has not been activated yet, see your teacher.",
      "الرقم السري غير صحيح. تأكد منه ثم حاول مرة أخرى، أو راجع معلمك.": "Incorrect PIN. Check it and try again, or ask your teacher.",
      "استنفدت عدد المحاولات المسموح بها": "You have used all your allowed attempts.",
      "هذا النموذج هو اختبار مفتوح حاليًا، والتدريب عليه مغلق حتى ينتهي الاختبار": "This model is the currently open exam; practice on it is locked until the exam ends.",
      "تدريب بنك الأسئلة لهذه المادة مغلق حتى ينتهي الاختبار المفتوح حاليًا": "Question-bank practice for this subject is locked until the currently open exam ends.",
      "إنشاء الاختبارات وتعديلها للمشرف العام فقط": "Creating and editing exams is restricted to the general supervisor.",
      "التدريب متاح لطلاب مدارس أجيال الحديثة المسجلين فقط. سجّل دخولك برقم الطالب ورقمك السري للمتابعة.": "Practice is available to registered Ajyal Alhaditha Schools students only. Sign in with your student ID and PIN to continue.",
      "حدث خطأ": "Something went wrong. Please try again.",
      "بيانات الدخول غير صحيحة. تأكد من اسم المستخدم أو رقم الطالب، ومن كلمة المرور أو الرقم السري.": "Incorrect login details. Check your username or student ID, and your password or PIN."
    };
    if (map[m]) return map[m];
    var g = m.match(/^هذا الرقم مسجل في (.+)، افتح صفحة صفك( وقسمك)?\.$/);
    if (g) return "This ID is registered in a different grade/section. Please open your own grade page.";
    return m;
  };
  U.api = function (action, data, token) {
    if (!U.hasApi()) return Promise.reject(new Error(U.lang() === "en" ? "The platform is not linked to the school Google Sheet yet (nafs.js)." : "لم يتم ربط المنصة بجدول Google بعد (ملف nafs.js)."));
    return fetch(NAFS_CONFIG.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, data: data || {}, token: token || "" })
    }).then(function (r) { return r.json(); }).catch(function () {
      throw new Error(U.lang() === "en" ? "Could not connect to the server. Check your internet connection and try again." : "تعذر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.");
    }).then(function (j) {
      if (!j.ok) throw new Error(U.tErr(j.error || "حدث خطأ"));
      return j.data;
    });
  };

  /* رسالة واتساب: الرقم بصيغة دولية دون + */
  U.phone = function (p) {
    var s = U.latin(p).replace(/[^\d]/g, "");
    if (s.indexOf("00") === 0) s = s.slice(2);
    if (s.indexOf("05") === 0 && s.length === 10) s = "966" + s.slice(1);
    if (s.indexOf("5") === 0 && s.length === 9) s = "966" + s;
    return s;
  };
  U.whatsapp = function (phone, text) {
    var p = U.phone(phone);
    return "https://wa.me/" + p + "?text=" + encodeURIComponent(text);
  };
  U.siteBase = function () { return location.href.replace(/[#?].*$/, "").replace(/[^\/]*$/, ""); };


  /* ---------- الدخول الموحّد وشريط الحساب أعلى كل الصفحات ----------
     مكان واحد لدخول المشرف والمعلم والطالب (login.html وزر أعلى الصفحة):
     الخادم يحدد نوع الحساب ويوجّه كل واحد لمكانه. شريط أعلى الترويسة في
     كل الصفحات يعرض من المسجل وزر «تسجيل الخروج» الذي يلغي جلستي الموظف
     والطالب محليًا وفي الخادم معًا، فلا تعود جلسة المشرف تلقائيًا. */
  U.roleText = function (u, en) {
    if (!u) return "";
    if (u.role === "admin") return en ? "General supervisor" : "مشرف عام";
    if (u.role === "supervisor") {
      var secs = (Array.isArray(u.scope) ? u.scope : String(u.scope || "").split(","))
        .filter(function (x) { return U.SECTIONS[x]; })
        .map(function (x) { return U.SECTIONS[x]; }).join(en ? ", " : "، ");
      return (en ? "Section supervisor" : "مشرف قسم") + (secs ? ": " + secs : "");
    }
    return en ? "Teacher" : "معلم";
  };
  U.authInfo = function () {
    var info = { staff: null, student: null };
    try {
      var tok = localStorage.getItem("nafs:token") || "";
      var me = U.load("nafs:me", null);
      if (tok && me) info.staff = { token: tok, user: me };
    } catch (e) { }
    try {
      var st = U.load("nafs:student", null, sessionStorage);
      if (st && st.student && st.studentToken) info.student = st;
    } catch (e) { }
    return info;
  };
  U.clearAuthLocal = function () {
    try { localStorage.removeItem("nafs:token"); localStorage.removeItem("nafs:me"); } catch (e) { }
    try {
      sessionStorage.removeItem("nafs:student");
      Object.keys(sessionStorage).filter(function (k) { return k.indexOf("nafs:info:") === 0; })
        .forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (e) { }
  };
  /* خروج كامل: مسح محلي فوري (حتى لا تُستعاد الجلسة) + إلغاء في الخادم، ثم البوابة */
  U.logoutAll = function (target) {
    var info = U.authInfo();
    U.clearAuthLocal();
    var done = function () { location.href = target || "index.html"; };
    if (!U.hasApi() || (!info.staff && !info.student)) { done(); return; }
    var req = U.api("unifiedLogout",
      { studentToken: info.student ? info.student.studentToken : "" },
      info.staff ? info.staff.token : "").catch(function () { });
    Promise.race([req, new Promise(function (r) { setTimeout(r, 800); })]).then(done, done);
  };
  /* قرار سامي 2027-01-01: الطالب المسجل يرى قسمه وصفه فقط في كل مكان:
     تُخفى بطاقات وروابط باقي الأقسام والصفوف (نافس وكانجارو) من البوابات،
     وفتح صفحة صف آخر يحوّله لصفحة صفه. الموظف لا يتأثر، والخادم يفرض
     النطاق نفسه في كل إجراء فلا يكفي إخفاء الواجهة. */
  U.studentScope = function () {
    var info = U.authInfo();
    if (!info.student || info.staff) return null;
    var g = info.student.student.grade;
    return { grade: g, section: U.gradeSection(g), home: U.sectionHome(g),
      page: U.gradePage(g) };
  };
  U.restrictStudentView = function () {
    var sc = U.studentScope();
    if (!sc) return false;
    var pageGrade = document.body && document.body.getAttribute("data-grade");
    if (pageGrade && pageGrade !== sc.grade) {
      location.replace(sc.page + (location.hash || "#/"));
      return true;
    }
    var sectionPages = { "national.html": "national-boys",
      "national-girls.html": "national-girls", "intl.html": "intl-boys",
      "intl-girls.html": "intl-girls", "kangaroo-national.html": "kangaroo-boys",
      "kangaroo-national-girls.html": "kangaroo-girls",
      "kangaroo-intl.html": "kangaroo-intl-boys",
      "kangaroo-intl-girls.html": "kangaroo-intl-girls" };
    U.$all("a[href]").forEach(function (a) {
      var href = String(a.getAttribute("href") || "");
      var file = href.split(/[?#]/)[0].split("/").pop();
      var hide = false;
      var gm = file.match(/^(i?g\d{1,2}f?)\.html$/);
      if (gm && gm[1] !== sc.grade) hide = true;
      var km = href.match(/kangaroo-grade\.html\?g=(i?k\d{1,2}f?)/);
      if (km && km[1] !== sc.grade) hide = true;
      if (sectionPages[file] && sectionPages[file] !== sc.section) hide = true;
      if (file === "kangaroo.html" && !U.isKangaroo(sc.grade)) hide = true;
      if (!hide) return;
      var card = a.closest ? a.closest(".grade-card,.entry-card") : null;
      (card || a).style.display = "none";
    });
    return false;
  };
  U.renderAuthBar = function () {
    var header = document.querySelector(".site-header");
    if (!header || document.querySelector(".auth-top")) return;
    /* زر الدخول القديم في الترويسة يُستبدل بشريط الحساب الموحّد */
    U.$all(".staff-top", header).forEach(function (a) { a.remove(); });
    var en = U.lang() === "en";
    var info = U.authInfo();
    var bar = document.createElement("div");
    bar.className = "auth-top no-print";
    if (!info.staff && !info.student) {
      bar.innerHTML = '<a class="staff-top" href="login.html">🔐 ' +
        (en ? "Login" : "تسجيل الدخول") + '</a>';
    } else {
      var chips = "";
      if (info.staff) {
        chips += '<span class="auth-who">👤 <b>' + U.esc(info.staff.user.name || info.staff.user.username) +
          '</b><small>' + U.esc(U.roleText(info.staff.user, en)) + '</small></span>' +
          '<a class="auth-link" href="school.html">' + (en ? "School platform" : "المنصة التعليمية") + '</a>' +
          '<a class="auth-link" href="central.html">' + (en ? "Central exams" : "الاختبارات المركزية") + '</a>' +
          (document.body.classList.contains("admin") ? "" :
            '<a class="auth-link" href="admin.html">' + (en ? "My panel" : "لوحتي") + '</a>');
      }
      if (info.student) {
        var g = info.student.student.grade;
        chips += '<span class="auth-who">🎓 <b>' + U.esc(info.student.student.name) + '</b><small>' +
          U.esc(en && U.isIntl(g) ? (U.GRADES[g] || g) : (U.GRADE_SHORT[g] || U.GRADES[g] || g)) + '</small></span>' +
          '<a class="auth-link" href="school.html">' + (en ? "My lessons" : "دروسي وواجباتي") + '</a>' +
          '<a class="auth-link" href="central.html">' + (en ? "Central exams" : "الاختبارات المركزية") + '</a>' +
          '<a class="auth-link" href="' + U.gradePage(g) + '#/">' + (en ? "My page" : "صفحتي") + '</a>';
      }
      bar.innerHTML = chips + '<button type="button" class="auth-out" id="auth-logout">↩ ' +
        (en ? "Logout" : "تسجيل الخروج") + '</button>';
    }
    if (document.body.classList.contains("admin"))
      bar.innerHTML += U.langToggle();
    var credit = header.querySelector(".header-credit");
    if (credit) header.insertBefore(bar, credit); else header.appendChild(bar);
    var out = bar.querySelector("#auth-logout");
    if (out) out.onclick = function () { out.disabled = true; U.logoutAll("index.html"); };
  };
  /* نموذج الدخول الموحّد: يُستخدم في login.html وفي لوحة المشرف */
  U.unifiedLoginForm = function (el, opts) {
    opts = opts || {};
    var en = U.lang() === "en";
    var L = en ? {
      title: "Login", lead: "One login for supervisors, teachers and students. The platform will take you to your place.",
      id: "Username / Student ID", idPh: "Staff username, or student ID",
      secret: "Password / PIN", secretPh: "Staff password, or student PIN",
      hint: "The PIN is mandatory for every student. If your teacher has not given you a PIN yet, ask your teacher.",
      go: "Login", checking: "Checking…", choose: "Choose your section", chooseLead: "You are registered in more than one section. Choose where to continue:", classT: "Class",
      notLinked: "The platform is not linked to the school Google Sheet yet."
    } : {
      title: "تسجيل الدخول", lead: "دخول واحد للمشرف والمعلم والطالب، والمنصة تدخل كل واحد بحسب حسابه إلى مكانه.",
      id: "اسم المستخدم / رقم الطالب", idPh: "اسم مستخدم المشرف أو المعلم، أو رقم الطالب",
      secret: "كلمة المرور / الرقم السري", secretPh: "كلمة مرور المشرف أو المعلم، أو الرقم السري للطالب",
      hint: "الرقم السري إلزامي لكل طالب. إن لم يعطك المعلم رقمًا سريًا بعد، راجع معلمك.",
      go: "دخول", checking: "جارٍ التحقق…", choose: "اختر القسم", chooseLead: "أنت مسجل في أكثر من قسم. اختر أين تريد المتابعة:", classT: "الفصل",
      notLinked: "لم يتم ربط المنصة بجدول Google بعد. راجع مشرف المنصة."
    };
    if (!U.hasApi()) {
      el.innerHTML = '<div class="login-box panel"><img src="emblem.jpg" class="login-logo" alt=""><h2>' +
        L.title + '</h2><p>' + L.notLinked + '</p></div>';
      return;
    }
    el.innerHTML = '<div class="login-box panel"><img src="emblem.jpg" class="login-logo" alt=""><h2>🔐 ' +
      L.title + '</h2><p class="muted">' + L.lead + '</p>' +
      '<form id="uf"><div class="field"><label for="uid">' + L.id + '</label>' +
      '<input id="uid" autocomplete="username" dir="ltr" required placeholder="' + L.idPh + '"></div>' +
      '<div class="field"><label for="usecret">' + L.secret + '</label>' +
      '<input id="usecret" type="password" autocomplete="current-password" dir="ltr" required placeholder="' + L.secretPh + '">' +
      '<small class="muted">' + L.hint + '</small></div>' +
      '<p class="form-error" id="uerr" hidden></p>' +
      '<button class="btn btn-primary btn-block" id="ugo">' + L.go + '</button></form></div>';
    el.querySelector("#uf").onsubmit = function (e) {
      e.preventDefault();
      var btn = el.querySelector("#ugo");
      btn.disabled = true; btn.textContent = L.checking;
      U.api("unifiedLogin", {
        id: U.latin(el.querySelector("#uid").value.trim()),
        secret: el.querySelector("#usecret").value
      }).then(function (d) {
        /* جلسة واحدة فقط في كل مرة: دخول جديد يلغي أي جلسة سابقة من النوع الآخر */
        U.clearAuthLocal();
        if (d.type === "staff") {
          try {
            localStorage.setItem("nafs:token", d.token);
            U.save("nafs:me", d.user);
          } catch (err) { }
          if (opts.onStaff) opts.onStaff(d);
          else location.href = "admin.html#/" + (d.user.role === "teacher" ? "reports" : "home");
        } else if (d.needsChoice) {
          /* مسجل في نافس وكانجارو معًا: مختار قسم، والجلسة ترتبط بالصف المختار */
          var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
          el.innerHTML = '<div class="login-box panel"><img src="emblem.jpg" class="login-logo" alt=""><h2>' +
            L.choose + '</h2><p class="muted">' + esc(d.student.name) + " — " + L.chooseLead + "</p>" +
            (d.enrollments || []).map(function (e, i) {
              return '<button type="button" class="btn btn-light btn-block" style="margin:8px 0" data-enroll="' + i + '">' +
                esc(U.GRADES[e.grade] || e.gradeTitle || e.grade) + (e.cls ? " · " + L.classT + " " + esc(e.cls) : "") + "</button>";
            }).join("") + '<p class="form-error" id="uerr" hidden></p></div>';
          Array.prototype.forEach.call(el.querySelectorAll("[data-enroll]"), function (b) {
            b.onclick = function () {
              var e = d.enrollments[+b.dataset.enroll];
              b.disabled = true; b.textContent = L.checking;
              U.api("studentLogin", { id: d.student.id, grade: e.grade, studentToken: d.studentToken }).then(function (r) {
                try { U.save("nafs:student", r, sessionStorage); } catch (err) { }
                if (opts.onStudent) opts.onStudent(r);
                else location.href = U.gradePage(r.student.grade) + "#/";
              }).catch(function (er) {
                b.disabled = false;
                var box = el.querySelector("#uerr");
                box.hidden = false; box.textContent = er.message;
              });
            };
          });
        } else {
          try { U.save("nafs:student", d, sessionStorage); } catch (err) { }
          if (opts.onStudent) opts.onStudent(d);
          else location.href = U.gradePage(d.student.grade) + "#/";
        }
      }).catch(function (er) {
        btn.disabled = false; btn.textContent = L.go;
        var box = el.querySelector("#uerr");
        box.hidden = false; box.textContent = er.message;
      });
    };
  };

  /* ---------- شريط أخبار المنصة (v29.5) ----------
     يعرض أحدث إعلانات «منصة أجيال التعليمية» الموجهة لحساب المشاهد
     (نفس إعلانات لوحة الإعلانات: إضافة إعلان بصف/قسم/فصل)، وبدون
     تسجيل دخول أو عند غياب إعلانات يعرض ترحيبًا ثابتًا فلا يفرغ أبدًا.
     يختفي أثناء حل الاختبار أو التدريب حتى لا يشتت الطالب. */
  U.renderNewsTicker = function () {
    var header = document.querySelector(".site-header");
    if (!header || document.querySelector(".news-ticker")) return;
    var en = U.lang() === "en";
    var bar = document.createElement("div");
    bar.className = "news-ticker no-print";
    bar.setAttribute("aria-label", en ? "Platform news" : "أخبار المنصة");
    var defaults = en
      ? ["Welcome to Ajyal Educational Platform", "NAFS mock exams and practice for registered students", "Central exams are now available for grades 1–9"]
      : ["أهلًا بكم في منصة أجيال التعليمية", "اختبارات نافس المحاكية والتدريب لطلاب مدارسنا المسجلين", "الاختبارات المركزية متاحة الآن للصفوف من الأول الابتدائي إلى الثالث المتوسط"];
    function paint(items) {
      var list = (items && items.length ? items : defaults).slice(0, 8);
      var seq = list.map(function (x) {
        return '<a class="ticker-item" href="school.html"><span aria-hidden="true">📣</span> ' + U.esc(x) + '</a>';
      }).join('<span class="ticker-sep" aria-hidden="true">✦</span>');
      bar.innerHTML = '<span class="ticker-label">' + (en ? "📰 News" : "📰 أخبار المنصة") + '</span>' +
        '<div class="ticker-viewport"><div class="ticker-track">' +
        '<div class="ticker-seq">' + seq + '</div><div class="ticker-seq" aria-hidden="true">' + seq + '</div>' +
        '</div></div>';
      var track = bar.querySelector(".ticker-track");
      if (track) track.style.animationDuration = Math.max(18, list.join(" ").length / 4) + "s";
    }
    paint(null);
    header.parentNode.insertBefore(bar, header.nextSibling);
    function toggle() {
      var h = location.hash || "";
      var inExam = /^#\/(exam|train)\/q/.test(h) || !!document.querySelector(".central-exam-head");
      bar.style.display = inExam ? "none" : "";
    }
    toggle();
    window.addEventListener("hashchange", toggle);
    if (window.MutationObserver) new MutationObserver(toggle).observe(document.body, { childList: true, subtree: true });
    /* جلب إعلانات المشاهد من نفس نظام الإعلانات الحالي دون أي تغيير خادم */
    var info = U.authInfo();
    if (!info.staff && !info.student) return;
    var cacheKey = "nafs:ticker:" + (info.staff ? "staff" : info.student.student.id);
    try {
      var cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
      if (cached && Date.now() - cached.at < 5 * 60 * 1000 && cached.items && cached.items.length) { paint(cached.items); return; }
    } catch (e) { }
    var data = {};
    if (info.student) { data.id = info.student.student.id; data.grade = info.student.student.grade; data.studentToken = info.student.studentToken; }
    U.api("learningBootstrap", data, info.staff ? info.staff.token : "").then(function (d) {
      var items = (d.items || []).filter(function (x) { return x.type === "announcement"; })
        .sort(function (a, b) { return String(b.createdAt || "").localeCompare(String(a.createdAt || "")); })
        .slice(0, 8)
        .map(function (x) { return x.title + (x.body ? " — " + String(x.body).slice(0, 120) : ""); });
      if (items.length) {
        paint(items);
        try { sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), items: items })); } catch (e) { }
      }
    }).catch(function () { /* يبقى الترحيب الافتراضي */ });
  };
  U.initAuth = function () {
    if (U.restrictStudentView()) return;
    U.renderAuthBar();
    U.renderNewsTicker();
    if (document.body.classList.contains("login-page")) {
      var info = U.authInfo();
      var app = document.getElementById("app");
      if (info.staff) { location.replace("admin.html#/" + (info.staff.user.role === "teacher" ? "reports" : "home")); return; }
      if (info.student) { location.replace(U.gradePage(info.student.student.grade) + "#/"); return; }
      if (app) U.unifiedLoginForm(app);
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", U.initAuth);
  else U.initAuth();

  window.NU = U;
})();

/* سجل بيانات الصفوف: ملف data/<الصف>.js يعرّف الصف، وملفات data/<الصف>-<النموذج>.js تضيف النماذج */
window.NAFS = {
  grades: [],
  register: function (grade) {
    grade.models = grade.models || [];
    var i = this.grades.findIndex(function (g) { return g.id === grade.id; });
    if (i >= 0) this.grades[i] = grade; else this.grades.push(grade);
  },
  addModel: function (gid, model) {
    var g = this.grades.find(function (x) { return x.id === gid; });
    if (g) g.models.push(model);
  }
};

document.addEventListener("DOMContentLoaded", function () {
if (document.body.getAttribute("data-grade")) {
/* منصة نافس – صفحة الصف: الاختبار (تُرفع نتيجته إلى جدول Google) والتدريب */
(function () {
  "use strict";
  /* حماية: إذا فتح المتصفح نسخة قديمة مخزنة من الصفحة الرئيسية مع هذا الملف الجديد */
  if (!window.NU || !document.body.getAttribute("data-grade")) {
    var main = document.getElementById("app");
    if (!sessionStorage.getItem("nafs:reloaded")) { sessionStorage.setItem("nafs:reloaded", "1"); location.replace("index.html?v=" + Date.now()); return; }
    if (main) main.innerHTML = '<div class="panel" style="text-align:center"><h2>' + t("updateTitle") + '</h2><p>' + t("updateBody") + '</p></div>';
    return;
  }
  sessionStorage.removeItem("nafs:reloaded");
  var U = window.NU, ar = U.ar, esc = U.esc, $ = U.$, $all = U.$all, load = U.load, save = U.save, LETTERS = U.LETTERS;
  var app = document.getElementById("app");
  var GID = document.body.getAttribute("data-grade");
  var Graw = NAFS.grades.find(function (g) { return g.id === GID; }) ||
             NAFS.grades.find(function (g) { return g.id === U.dataGrade(GID); });
  /* نسخة بعنوان القسم الصحيح (بنات) دون المساس ببيانات النماذج المشتركة */
  var G = Graw && U.isGirls(GID) && !U.isKangaroo(GID)
    ? Object.assign({}, Graw, { title: Graw.title + (U.isIntl(GID) ? " – Girls" : " – بنات") })
    : Graw;
  /* أسئلة النماذج الجاهزة لا تُحمَّل إلى المتصفح إلا بعد تسجيل دخول الطالب
     (أو معاينة معلم بصلاحيته): ملف بيانات الصف يُطلب عندها فقط. */
  var dataLoaded = !!G, dataLoading = null;
  if (!G) G = { id: GID, title: U.GRADES[GID] || GID, short: U.GRADE_SHORT[GID] || "", icon: "🎓", models: [] };
  function ensureData() {
    if (dataLoaded) return Promise.resolve(true);
    if (dataLoading) return dataLoading;
    var src = U.isKangaroo(GID) ? "data-kangaroo.js?v=13" : "data-" + U.dataGrade(GID) + ".js?v=11";
    dataLoading = new Promise(function (resolve) {
      var sc = document.createElement("script");
      sc.src = src;
      sc.onload = function () {
        var raw = NAFS.grades.find(function (g) { return g.id === GID; }) ||
                  NAFS.grades.find(function (g) { return g.id === U.dataGrade(GID); });
        if (raw) {
          G = U.isGirls(GID) && !U.isKangaroo(GID)
            ? Object.assign({}, raw, { title: raw.title + (U.isIntl(GID) ? " – Girls" : " – بنات") }) : raw;
          dataLoaded = true;
        }
        resolve(dataLoaded);
      };
      sc.onerror = function () { dataLoading = null; resolve(false); };
      document.body.appendChild(sc);
    });
    return dataLoading;
  }

  /* ---------- اللغة: ar = القسم الأهلي، en = International Section ---------- */
  var LANG = document.body.getAttribute("data-lang") || (U.isIntl(GID) ? "en" : "ar");
  var EN = LANG === "en";
  var LET = EN ? U.LETTERS_EN : LETTERS;
  var HOME = U.sectionHome(GID);
  function num(n) { return EN ? String(n == null ? "" : n) : ar(n); }
  var STR = {
    ar: {
      updateTitle: "يلزم تحديث ملفات الموقع", updateBody: "الملف index.html المرفوع على GitHub من النسخة السابقة. ارفع ملفات الموقع الجديدة كلها ثم حدّث الصفحة بالضغط على Ctrl+F5.",
      figure: "شكل توضيحي", fullTest: "الاختبار كاملًا", bankTitle: "بنك أسئلة المعلمين", bankNote: "أسئلة أضافها معلمو المواد للتدريب",
      home: "الرئيسية", landingLead: "اختبارات تجريبية تحاكي الاختبارات الوطنية (نافس)، والتدريب متاح لطلاب المدارس المسجلين بعد تسجيل الدخول.",
      schoolLogo: "شعار مدارس أجيال الحديثة الأهلية", exam: "الاختبار", examCard: "يدخل الطالب برقمه، وتُرسل نتيجته مباشرة إلى المدرسة.", enterExam: "دخول الاختبار ◀",
      training: "التدريب", trainCard: "تدريب على النماذج وبنك أسئلة المعلمين لطلاب المدارس المسجلين، بعد تسجيل الدخول برقم الطالب.", startTraining: "ابدأ التدريب ◀",
      lastScore: "آخر نتيجة ", incomplete: "لم يكتمل", questions: " سؤالًا · ", minutes: " دقيقة", allBank: "جميع أسئلة البنك",
      studentName: "اسم الطالب/ة", namePh: "اكتب اسمك هنا", trainMode: "طريقة التدريب", showAnswerNow: "إظهار الإجابة فورًا", timedSim: "محاكاة بوقت",
      chooseModel: " – اختر النموذج والقسم",
      prevResultTitle: "لديك نتيجة سابقة", prevScore: "حصلت سابقًا على {score} من {total}. هل تريد عرض النتيجة أم البدء من جديد؟",
      viewResult: "عرض النتيجة", newTraining: "تدريب جديد", incompleteTitle: "تدريب غير مكتمل",
      incompleteBody: "لديك إجابات محفوظة. هل تريد المتابعة من حيث توقفت؟", startOver: "البدء من جديد", resume: "متابعة",
      examUnavailable: "الاختبار غير متاح حاليًا", notLinked: "لم يتم ربط المنصة بجدول بيانات المدرسة بعد. راجع معلمك.", goTraining: "الذهاب إلى التدريب",
      studentLogin: "دخول الطالب إلى الاختبار", trainLogin: "دخول الطالب إلى التدريب", trainOnly: "🔒 التدريب متاح لطلاب مدارس أجيال الحديثة المسجلين فقط. سجّل دخولك برقم الطالب ورقمك السري لبدء التدريب.", sessionExpired: "انتهت جلستك، سجّل دخولك مرة أخرى للمتابعة.", logout: "تسجيل الخروج", loginHint: "اكتب رقمك كما سجّلته المدرسة (رقم الهوية أو رقم الطالب).",
      studentId: "رقم الطالب", idPh: "مثال: ١١٢٣٤٥٦٧٨٩", login: "دخول", checking: "جارٍ التحقق…",
      studentPin: "الرقم السري", pinPh: "٤ أرقام", pinHint: "الرقم السري إلزامي لكل طالب، وهو الذي أعطاك إياه المعلم. إن لم يكن لديك رقم سري، راجع معلمك.",
      reviewLockedOpen: "🔒 تُعرض مراجعة الإجابات الصحيحة بعد إغلاق الاختبار. عد إلى هذه الصفحة بعد أن يغلق المشرف الاختبار لعرضها.",
      viewMyResult: "عرض نتيجتي ومراجعة الإجابات", startNewAttempt: "بدء محاولة جديدة",
      shuffleNote: "ترتيب الأسئلة والخيارات مختلف لكل طالب.",
      noExamSet: "لم يُحدَّد اختبار لهذا الصف بعد. تابع مع معلمك، ويمكنك التدريب من صفحة التدريب.",
      examClosed: "الاختبار مغلق حاليًا، وسيفتحه المشرف في موعده.",
      examDone: "أكملت هذا الاختبار، ووصلت نتيجتك إلى المدرسة. شكرًا لك.",
      sections: "الأقسام", numQuestions: "عدد الأسئلة", time: "الزمن", attemptsLeft: "المحاولات المتبقية",
      resumeExam: "متابعة الاختبار", startExam: "ابدأ الاختبار", classLabel: " · الفصل ", idLabel: " · رقم ", notMe: "ليس أنا",
      schoolEmblem: "شعار المدرسة", allQuestions: "جميع الأسئلة", fullExam: "اختبار كامل", questionsWord: " أسئلة",
      mockExam: "اختبار نافس التجريبي", trainMock: "تدرَّب على اختبار نافس",
      introLead: "أسئلة اختيار من متعدد بنفس طريقة الاختبار الإلكتروني: سؤال واحد في كل شاشة، ومؤقت، ولوحة أرقام الأسئلة، وإمكانية تعليم السؤال للمراجعة قبل التسليم.",
      studentName2: "اسم الطالب", start: "ابدأ ", back: "رجوع", backModels: "رجوع إلى النماذج",
      instructions: "تعليمات قبل البدء",
      rule1: "اقرأ كل سؤال جيدًا ثم اختر إجابة واحدة فقط.",
      rule2: "تستطيع الانتقال بين الأسئلة وتغيير إجابتك في أي وقت.",
      rule3: "اضغط «علّم للمراجعة» على أي سؤال تريد العودة إليه.",
      rule4: "عند انتهاء الوقت يُسلَّم الاختبار تلقائيًّا.",
      ruleExam: "<li><b>تُرسل نتيجتك إلى المدرسة بعد الإنهاء.</b> لا تغلق الصفحة حتى تظهر رسالة «تم إرسال النتيجة».</li>",
      ruleTrain: "<li>في النهاية ستظهر نتيجتك ومراجعة كل سؤال مع الإجابة الصحيحة.</li>",
      rulePractice: "<li><b>وضع التدريب مفعَّل:</b> تظهر الإجابة الصحيحة بعد كل اختيار.</li>",
      practiceNote: "نموذج تدريبي من إعداد المدرسة، وليس الاختبار الرسمي.",
      preparedBy: "فاتن للحلول البرمجية · إدارة: المهندسة فاتن السعيد البيلي",
      option: "الخيار ", correctFb: "✔ إجابة صحيحة، أحسنت!", wrongFb: "✘ إجابة غير صحيحة. الإجابة الصحيحة: (",
      question: "السؤال ", hideText: "إخفاء النص", showText: "📖 عرض النص: ",
      flagged: "⚐ معلَّم للمراجعة", flag: "⚐ علّم للمراجعة",
      prev: "→ السابق", next: "التالي ←", finishExam: "إنهاء الاختبار",
      examQuestions: "أسئلة الاختبار ", answered: "تمت الإجابة", flaggedLegend: "معلَّم للمراجعة",
      unanswered: "يوجد <b>{n}</b> سؤال/أسئلة لم تُجب عنها.", allAnswered: "أجبت عن جميع الأسئلة.",
      flaggedCount: "<br>لديك {n} سؤال/أسئلة معلَّمة للمراجعة.",
      finishTitle: "هل تريد إنهاء الاختبار؟", finishBody: "<br>بعد الإنهاء ستظهر النتيجة ولا يمكن تعديل الإجابات.", backToQ: "العودة للأسئلة",
      timeUp: "انتهى الوقت", timeUpBody: "انتهى الوقت المخصص للاختبار، وسيتم عرض النتيجة الآن.",
      of: " من ", sentOk: "✔ تم إرسال النتيجة إلى المدرسة.", sending: "⏳ جارٍ إرسال النتيجة…", retry: "إعادة المحاولة",
      sendOffline: "⚠ لم تُرسل النتيجة بسبب الاتصال. ستُرسل تلقائيًّا عند عودة الإنترنت، أو اضغط إعادة المحاولة.",
      reviewLater: "تُعرض مراجعة الإجابات بعد اعتمادها من المدرسة.",
      tagOk: "✔ صحيحة", tagNo: "✘ خاطئة", tagSkip: "— لم يُجب", noInFilter: "لا توجد أسئلة في هذا التصنيف.",
      retryTraining: "إعادة التدريب", schoolName: "مدارس أجيال الحديثة الأهلية", reportTitle: "تقرير نتيجة اختبار نافس التجريبي",
      preparedBy2: "فاتن للحلول البرمجية", role: "إدارة: المهندسة فاتن السعيد البيلي", result: "النتيجة",
      pctSign: "٪", studentResult: "نتيجة الطالب/ة", level: "المستوى: ", timeTaken: " · الزمن المستغرق: ",
      modeExam: "اختبار", modePractice: "تدريب", modeTimed: "تدريب بوقت",
      backHome: "🏠 العودة إلى الصفحة الرئيسية", printReport: "🖨 طباعة التقرير", reviewAnswers: "مراجعة الإجابات",
      fAll: "الكل", fOk: "الصحيحة", fNo: "الخاطئة وغير المجاب عنها",
      loadingQ: "جارٍ تحميل الأسئلة…", gradeMissing: "الصف غير موجود.",
      checkingAnswer: "⏳ جارٍ التحقق من إجابتك…", checkFailed: "تعذر التحقق من الإجابة. تحقق من الإنترنت ثم اختر مرة أخرى.",
      lockedModel: "🔒 هذا النموذج هو الاختبار المفتوح حاليًا، والتدريب عليه مغلق حتى ينتهي الاختبار.",
      lockedBank: "🔒 تدريب بنك الأسئلة لهذه المواد مغلق حتى ينتهي الاختبار المفتوح حاليًا: ",
      bankExamTitle: "اختبار مولّد من بنك الأسئلة", generating: "جارٍ توليد أسئلتك…",
      resultPending: "ستظهر نتيجتك بعد إرسال إجاباتك",
      resultPendingBody: "إجاباتك محفوظة في جهازك، وسيتم تصحيحها في خادم المدرسة عند عودة الاتصال. لا تحذف بيانات المتصفح.",
      gradingNow: "⏳ جارٍ تصحيح إجاباتك في خادم المدرسة…",
      comingSoon: "🦘 اختبارات كانجارو لهذا الصف قيد الإعداد، وستُتاح قريبًا. تابع مع معلمك.",
      titleSuffix: " – منصة نافس – مدارس أجيال الحديثة الأهلية"
    },
    en: {
      updateTitle: "Site files need updating", updateBody: "The index.html on GitHub is from the previous version. Upload all the new site files, then refresh with Ctrl+F5.",
      figure: "Illustration", fullTest: "Full test", bankTitle: "Teachers' Question Bank", bankNote: "Questions added by subject teachers for practice",
      home: "Home", landingLead: "Mock tests that simulate the national NAFS assessments. Practice is available to registered school students after signing in.",
      schoolLogo: "Ajyal Alhaditha Schools logo", exam: "Exam", examCard: "Students sign in with their ID, and their result is sent directly to the school.", enterExam: "Enter the exam ▶",
      training: "Practice", trainCard: "Practice on the models and the teachers' question bank for registered school students, after signing in with your student ID.", startTraining: "Start practice ▶",
      lastScore: "Last score ", incomplete: "Not finished", questions: " questions · ", minutes: " minutes", allBank: "All bank questions",
      studentName: "Student name", namePh: "Type your name here", trainMode: "Practice mode", showAnswerNow: "Show answer immediately", timedSim: "Timed simulation",
      chooseModel: " – Choose a model and section",
      prevResultTitle: "You have a previous result", prevScore: "You previously scored {score} out of {total}. View the result or start again?",
      viewResult: "View result", newTraining: "New practice", incompleteTitle: "Unfinished practice",
      incompleteBody: "You have saved answers. Continue where you left off?", startOver: "Start over", resume: "Continue",
      examUnavailable: "The exam is not available right now", notLinked: "The platform is not linked to the school database yet. Check with your teacher.", goTraining: "Go to practice",
      studentLogin: "Student exam login", trainLogin: "Student practice login", trainOnly: "🔒 Practice is available to registered Ajyal Alhaditha Schools students only. Sign in with your student ID and PIN to start practicing.", sessionExpired: "Your session has expired. Sign in again to continue.", logout: "Sign out", loginHint: "Enter your ID exactly as registered by the school (national ID or student number).",
      studentId: "Student ID", idPh: "Example: 1123456789", login: "Sign in", checking: "Checking…",
      studentPin: "PIN", pinPh: "4 digits", pinHint: "The PIN is mandatory for every student; it is the one your teacher gave you. If you do not have a PIN, see your teacher.",
      reviewLockedOpen: "🔒 The correct-answer review opens after the exam closes. Come back to this page after the supervisor closes the exam to view it.",
      viewMyResult: "View my result & answer review", startNewAttempt: "Start a new attempt",
      shuffleNote: "Question and option order is different for each student.",
      noExamSet: "No exam has been set for this grade yet. Check with your teacher; you can practice from the practice page.",
      examClosed: "The exam is currently closed and will be opened by the supervisor at its scheduled time.",
      examDone: "You have completed this exam and your result has reached the school. Thank you.",
      sections: "Sections", numQuestions: "Questions", time: "Time", attemptsLeft: "Attempts left",
      resumeExam: "Resume the exam", startExam: "Start the exam", classLabel: " · Class ", idLabel: " · ID ", notMe: "Not me",
      schoolEmblem: "School emblem", allQuestions: "All questions", fullExam: "Full test", questionsWord: " questions",
      mockExam: "NAFS Mock Exam", trainMock: "Practice for the NAFS exam",
      introLead: "Multiple-choice questions in the same format as the electronic exam: one question per screen, a timer, a question-number panel, and the option to flag a question for review before submitting.",
      studentName2: "Student name", start: "Start ", back: "Back", backModels: "Back to models",
      instructions: "Instructions before you start",
      rule1: "Read each question carefully, then choose only one answer.",
      rule2: "You can move between questions and change your answer at any time.",
      rule3: "Press “Flag for review” on any question you want to come back to.",
      rule4: "When time runs out, the exam is submitted automatically.",
      ruleExam: "<li><b>Your result is sent to the school when you finish.</b> Do not close the page until you see “Result sent”.</li>",
      ruleTrain: "<li>At the end you will see your result and a review of every question with the correct answer.</li>",
      rulePractice: "<li><b>Practice mode is on:</b> the correct answer is shown after each choice.</li>",
      practiceNote: "A practice model prepared by the school; this is not the official exam.",
      preparedBy: "Faten Software Solutions · Management: Eng. Faten Elsaid Elbeyaly",
      option: "Option ", correctFb: "✔ Correct answer, well done!", wrongFb: "✘ Incorrect. The correct answer is (",
      question: "Question ", hideText: "Hide the text", showText: "📖 Show the text: ",
      flagged: "⚐ Flagged for review", flag: "⚐ Flag for review",
      prev: "← Previous", next: "Next →", finishExam: "Finish the exam",
      examQuestions: "Exam questions ", answered: "Answered", flaggedLegend: "Flagged for review",
      unanswered: "There are <b>{n}</b> unanswered question(s).", allAnswered: "You answered all the questions.",
      flaggedCount: "<br>You have {n} question(s) flagged for review.",
      finishTitle: "Finish the exam?", finishBody: "<br>After finishing, your result will be shown and answers cannot be changed.", backToQ: "Back to questions",
      timeUp: "Time is up", timeUpBody: "The time allowed for the exam has ended. Your result will be shown now.",
      of: " of ", sentOk: "✔ Your result has been sent to the school.", sending: "⏳ Sending your result…", retry: "Try again",
      sendOffline: "⚠ Your result was not sent due to the connection. It will be sent automatically when the internet returns, or press Try again.",
      reviewLater: "Answer review will be shown after it is approved by the school.",
      tagOk: "✔ Correct", tagNo: "✘ Incorrect", tagSkip: "— Not answered", noInFilter: "No questions in this category.",
      retryTraining: "Practice again", schoolName: "Ajyal Alhaditha Schools (مدارس أجيال الحديثة الأهلية)", reportTitle: "NAFS Mock Exam Result Report",
      preparedBy2: "Faten Software Solutions", role: "Management: Eng. Faten Elsaid Elbeyaly", result: "Result",
      pctSign: "%", studentResult: "Student result", level: "Level: ", timeTaken: " · Time taken: ",
      modeExam: "Exam", modePractice: "Practice", modeTimed: "Timed practice",
      backHome: "🏠 Back to the home page", printReport: "🖨 Print report", reviewAnswers: "Review answers",
      fAll: "All", fOk: "Correct", fNo: "Incorrect & unanswered",
      loadingQ: "Loading questions…", gradeMissing: "Grade not found.",
      checkingAnswer: "⏳ Checking your answer…", checkFailed: "Could not check your answer. Check your connection and choose again.",
      lockedModel: "🔒 This model is the currently open exam; practice on it is locked until the exam ends.",
      lockedBank: "🔒 Question-bank practice for these subjects is locked until the currently open exam ends: ",
      bankExamTitle: "Exam generated from the question bank", generating: "Generating your questions…",
      resultPending: "Your result will appear after your answers are sent",
      resultPendingBody: "Your answers are saved on this device and will be graded on the school server when the connection returns. Do not clear your browser data.",
      gradingNow: "⏳ Grading your answers on the school server…",
      comingSoon: "🦘 Kangaroo tests for this grade are being prepared and will be available soon. Check with your teacher.",
      titleSuffix: " – NAFS Platform – Ajyal Alhaditha Schools"
    }
  };
  function t(k, vars) {
    var v = (STR[LANG] && STR[LANG][k]) || STR.ar[k] || k;
    if (vars) Object.keys(vars).forEach(function (x) { v = v.replace("{" + x + "}", vars[x]); });
    return v;
  }

  var IMG = "assets/img/q/";
  var timerId = null, keyHandler = null;
  var bankCache = null, infoCache = null, infoTried = false;

  /* ---------- أدوات ---------- */
  function settings() { return load("nafs:settings", { name: "", mode: "practice" }); }
  function setSettings(s) { save("nafs:settings", s); }
  function fmtTime(sec) {
    var neg = sec < 0; sec = Math.abs(Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (neg ? "-" : "") + num((m < 10 ? "0" : "") + m) + ":" + num((s < 10 ? "0" : "") + s);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function setKeys(fn) { if (keyHandler) document.removeEventListener("keydown", keyHandler); keyHandler = fn; if (fn) document.addEventListener("keydown", fn); }
  function fx(s) { return String(s).replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>'); }
  function img(name, cls, alt) {
    var src = /^https?:\/\//.test(name) ? name : (NAFS.img && NAFS.img[name]) || IMG + name + (/\.\w+$/.test(name) ? "" : ".webp");
    return '<img class="' + (cls || "") + '" src="' + esc(src) + '" alt="' + esc(alt || t("figure")) + '" loading="lazy" referrerpolicy="no-referrer">';
  }
  function student() { return load("nafs:student", null, sessionStorage); }
  function setStudent(s) { if (s) save("nafs:student", s, sessionStorage); else sessionStorage.removeItem("nafs:student"); }
  /* طالب مسجل دخوله لصف هذه الصفحة نفسه: نفس جلسة الاختبار تُستخدم للتدريب دون إعادة دخول */
  function loggedStudent() {
    var s = student();
    return s && s.student && s.student.grade === GID && s.studentToken ? s : null;
  }
  /* معاينة المعلم/المشرف المسجل في لوحته: تبقى متاحة بصلاحيته على الصف */
  function teacherPreview() {
    try {
      var tok = localStorage.getItem("nafs:token") || "";
      var me = load("nafs:me", null);
      if (!tok || !me) return null;
      if (me.perms === "*" || String(me.perms || "").split(",").some(function (x) { return x.split(":")[0] === GID; }))
        return { token: tok, name: me.name || "" };
    } catch (e) { }
    return null;
  }
  function trainAllowed() { return loggedStudent() || teacherPreview(); }
  function practiceToken() { var tp = !loggedStudent() && teacherPreview(); return tp ? tp.token : ""; }
  function studentCreds() {
    var s = loggedStudent();
    return s ? { id: s.student.id, studentToken: s.studentToken } : {};
  }
  function clearStudent() {
    var s = student();
    if (s && s.studentToken && U.hasApi()) U.api("studentLogout", { studentToken: s.studentToken }).catch(function () { });
    setStudent(null);
    infoCache = null; bankCache = null; infoTried = false;
    sessionStorage.removeItem("nafs:info:" + GID);
  }
  function modelById(mid) {
    if (mid === "bank") return bankModel();
    return G.models.find(function (x) { return x.id === mid; });
  }

  function buildTest(m, sid) {
    var secs = sid === "all" ? m.sections : m.sections.filter(function (s) { return s.id === sid; });
    var items = [], minutes = 0;
    secs.forEach(function (s) {
      minutes += s.minutes || 45;
      s.questions.forEach(function (q, i) { items.push({ sec: s, q: q, local: i + 1, oid: s.id + ":" + i }); });
    });
    return { model: m, sid: sid, sections: secs, items: items, minutes: minutes, title: sid === "all" ? t("fullTest") : (secs[0] ? secs[0].title : "") };
  }

  /* أسئلة بنك المعلمين تتحول إلى نموذج تدريبي */
  function bankModel() {
    if (!bankCache || !bankCache.length) return null;
    var secs = [];
    U.GRADE_SUBJECTS[GID].forEach(function (sub) {
      var qs = bankCache.filter(function (q) { return q.subject === sub; });
      if (qs.length) secs.push({ id: sub, title: EN ? (U.SUBJECTS_EN[sub] || sub) : U.SUBJECTS[sub], minutes: Math.max(10, Math.ceil(qs.length * 1.5)), questions: qs.map(function (q) {
        return { t: esc(q.t), o: q.o.map(esc), bid: q.id, skill: q.skill, img: q.img || undefined };
      }) });
    });
    return { id: "bank", title: t("bankTitle"), note: t("bankNote"), sections: secs };
  }
  function loadInfo() {
    if (infoCache) return Promise.resolve(infoCache);
    if (!U.hasApi()) return Promise.resolve(null);
    /* أسئلة بنك التدريب لا تُطلب إلا بجلسة طالب مسجل لهذا الصف */
    var creds = studentCreds();
    var tp = !creds.id && teacherPreview();
    if (!creds.id && !tp) { infoTried = true; return Promise.resolve(null); }
    var c = load("nafs:info:" + GID, null, sessionStorage);
    if (c && creds.id && c.sid === creds.id && Date.now() - c.at < 60 * 1000) { infoCache = c.data; bankCache = c.data.bank; return Promise.resolve(infoCache); }
    return U.api("gradeInfo", Object.assign({ grade: GID }, creds), tp ? tp.token : "").then(function (d) {
      if (d && d.authRequired) { /* جلسة منتهية في الخادم: خروج وإعادة دخول */
        setStudent(null); infoCache = null; bankCache = null; infoTried = true;
        sessionStorage.removeItem("nafs:info:" + GID);
        if (/^#\/train/.test(location.hash)) renderTrainLogin(t("sessionExpired"));
        return null;
      }
      infoCache = d; bankCache = d.bank || []; infoTried = true;
      if (creds.id) save("nafs:info:" + GID, { at: Date.now(), sid: creds.id, data: d }, sessionStorage);
      return d;
    }).catch(function () { infoTried = true; return null; });
  }

  /* النموذج المفتوح كاختبار حاليًا يُقفل في التدريب حتى لا تُجمع إجاباته أثناء الاختبار */
  function lockedModelId() {
    return infoCache && infoCache.exam && infoCache.exam.open && infoCache.exam.source !== "bank" ? infoCache.exam.model : null;
  }
  function bankLockedSubjects() {
    return (infoCache && infoCache.bankLockedSubjects) || [];
  }
  function cfgModelId(cfg) {
    if (!cfg) return "";
    return cfg.source === "bank" ? (cfg.bankId ? "bank-" + cfg.bankId : "bank") : (cfg.model || "");
  }
  /* نموذج اختبار البنك المولّد لهذا الطالب: الأسئلة وصلت من الخادم دون إجابات */
  function bankExamModel(sections, title, modelId) {
    return { id: modelId || "bank", title: title || t("bankExamTitle"), note: "", sections: (sections || []).map(function (sec) {
      return { id: sec.id, title: EN ? (U.SUBJECTS_EN[sec.id] || sec.title || sec.id) : (U.SUBJECTS[sec.id] || sec.title || sec.id), minutes: 0,
        questions: (sec.questions || []).map(function (q) {
          return { t: esc(q.t), o: (q.o || []).map(esc), bid: q.id, skill: q.skill, img: q.img || undefined };
        }) };
    }) };
  }
  /* خلط حتمي ببذرة المحاولة: نفس الترتيب عند الاستئناف، ومختلف بين الطلاب */
  function seedRand(seed) {
    var h = 2166136261, str = String(seed || "");
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5; var z = h;
      z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffledIdx(n, rand) {
    var a = []; for (var i = 0; i < n; i++) a.push(i);
    for (var j = n - 1; j > 0; j--) { var k = Math.floor(rand() * (j + 1)); var tmp = a[j]; a[j] = a[k]; a[k] = tmp; }
    return a;
  }
  /* ترتيب العرض: خلط الأسئلة داخل كل قسم (أسئلة النص الواحد تبقى متتالية ككتلة)،
     وخلط الخيارات لكل سؤال. الإجابات تُحفظ دائمًا برقم الخيار الأصلي. */
  function displayOrder(T, S, shuffleQuestions) {
    var items = T.items;
    if (!shuffleQuestions || S.noShuffle) return items.slice();
    var out = [];
    T.sections.forEach(function (sec) {
      var blocks = [], cur = null;
      items.filter(function (x) { return x.sec === sec; }).forEach(function (x) {
        var p = x.q.p || null;
        if (p && cur && cur.p === p) cur.items.push(x);
        else { cur = { p: p, items: [x] }; blocks.push(cur); }
      });
      shuffledIdx(blocks.length, seedRand(S.attemptId + "|" + sec.id)).forEach(function (bi) {
        blocks[bi].items.forEach(function (x) { out.push(x); });
      });
    });
    return out;
  }
  function optionOrder(item, S) {
    if (S.noShuffle) return item.q.o.map(function (_, i) { return i; });
    return shuffledIdx(item.q.o.length, seedRand(S.attemptId + "|opt|" + item.oid));
  }
  /* أقسام الإجابات للإرسال/التصحيح: بالترتيب الأصلي للأسئلة والخيارات دائمًا،
     مهما كان ترتيب العرض المخلوط، حتى يصحح الخادم بمفاتيحه الأصلية. */
  function answerSections(T, S) {
    return T.sections.map(function (sec) {
      var ans = "", ids = [];
      T.items.forEach(function (x, i) {
        if (x.sec === sec) {
          var a = S.answers[x.oid] !== undefined ? S.answers[x.oid] : S.answers[i];
          ans += a === undefined ? "-" : "ABCDE".charAt(a);
          if (x.q.bid) ids.push(x.q.bid);
        }
      });
      var out = { id: sec.id, title: sec.title, answers: ans };
      if (ids.length) out.ids = ids;
      return out;
    });
  }

  /* ---------- إرسال النتائج (مع حفظ احتياطي عند انقطاع الإنترنت) ---------- */
  function outbox() { return load("nafs:outbox", []); }
  function flushOutbox() {
    var box = outbox(); if (!box.length || !U.hasApi()) return Promise.resolve(0);
    var p = Promise.resolve(), sent = 0;
    box.slice().forEach(function (item) {
      p = p.then(function () {
        var cur = student();
        if (!item.studentToken && cur && cur.student && cur.studentToken &&
            cur.student.id === item.studentId && cur.student.grade === item.grade)
          item.studentToken = cur.studentToken;
        return U.api("submitResult", item).then(function () {
          sent++;
          save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== item.attemptId; }));
        }).catch(function (e) {
          if (!/تعذر الاتصال|Could not connect/.test(e.message)) save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== item.attemptId; }));
        });
      });
    });
    return p.then(function () { return sent; });
  }
  function submit(payload) {
    var box = outbox(); box.push(payload); save("nafs:outbox", box);
    return U.api("submitResult", payload).then(function (r) {
      save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== payload.attemptId; }));
      return r;
    }, function (e) {
      if (!/تعذر الاتصال|Could not connect/.test(e.message)) save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== payload.attemptId; }));
      throw e;
    });
  }

  function header(crumbs) {
    return '<nav class="crumbs"><a href="' + HOME + '">' + t("home") + '</a> ' + (EN ? "›" : "◂") + ' ' + (crumbs ? '<a href="#/">' + G.title + "</a> " + (EN ? "›" : "◂") + " " + crumbs : G.title) + U.digitsToggle("student") + "</nav>";
  }

  /* ---------- صفحة الصف ---------- */
  function renderLanding() {
    app.innerHTML = header() +
      '<section class="hero grade-hero"><div><span class="grade-badge big">' + G.icon + "</span><h1>" + G.title + "</h1>" +
      "<p>" + t("landingLead") + "</p>" + (dataLoaded && G.models.length && G.models.every(function (m) { return m.placeholder; }) ? '<div class="notice">' + t("comingSoon") + "</div>" : "") + "</div>" +
      '<img class="logo" src="logo.jpg" alt="' + t("schoolLogo") + '"></section>' +
      '<div class="entry-cards">' +
      '<a class="entry-card exam" href="#/exam"><span class="ico">📝</span><h2>' + t("exam") + '</h2><p>' + t("examCard") + '</p><span class="go">' + t("enterExam") + '</span></a>' +
      '<a class="entry-card train" href="#/train"><span class="ico">🎯</span><h2>' + t("training") + '</h2><p>' + t("trainCard") + '</p><span class="go">' + t("startTraining") + '</span></a>' +
      "</div>";
  }

  function renderTrain() {
    var stu = loggedStudent();
    var tp = !stu && teacherPreview();
    if (!stu && !tp) return renderTrainLogin();
    if (!dataLoaded) { app.innerHTML = '<p class="panel">' + t("loadingQ") + '</p>'; ensureData().then(function () { if (/^#\/train\/?$/.test(location.hash)) renderTrain(); }); return; }
    if (!stu) stu = { student: { name: tp.name, id: "", cls: "" }, teacher: true };
    var st = settings(); st.name = stu.student.name;
    function sectionButtons(m) {
      var locked = m.placeholder || (m.id !== "bank" && m.id === lockedModelId());
      var secs = m.sections.map(function (s) {
        var r = load("nafs:" + GID + ":" + m.id + ":" + s.id, null);
        var badge = r && r.done && r.score != null ? '<span class="last-score">' + t("lastScore") + num(r.score) + "/" + num(s.questions.length) + "</span>" : r && r.done ? '<span class="last-score" style="background:#fff4dc;color:#8a5a00">' + t("resultPending") + "</span>" : r && Object.keys(r.answers || {}).length ? '<span class="last-score" style="background:#fff4dc;color:#8a5a00">' + t("incomplete") + '</span>' : "";
        return '<button class="sec-btn" data-m="' + m.id + '" data-s="' + s.id + '"' + (locked ? " disabled" : "") + '><span><b>' + s.title + '</b><br><span class="meta">' + num(s.questions.length) + t("questions") + num(s.minutes || 45) + t("minutes") + "</span></span>" + badge + "</button>";
      }).join("");
      var total = 0, mins = 0; m.sections.forEach(function (s) { total += s.questions.length; mins += s.minutes || 45; });
      var full = m.sections.length > 1 ? '<button class="sec-btn full" data-m="' + m.id + '" data-s="all"' + (locked ? " disabled" : "") + '><span><b>' + (m.id === "bank" ? t("allBank") : t("fullTest")) + '</b><br><span class="meta">' + num(total) + t("questions") + num(mins) + t("minutes") + '</span></span><span>' + (EN ? "▶" : "◀") + '</span></button>' : "";
      return '<article class="model-card' + (m.id === "bank" ? " bank-card" : "") + '"><h3>' + m.title + "</h3>" + (m.note ? '<p class="note">' + m.note + "</p>" : "") + (m.placeholder ? '<p class="note locked-note">' + t("comingSoon") + "</p>" : locked ? '<p class="note locked-note">' + t("lockedModel") + "</p>" : "") + '<div class="sec-list">' + secs + full + "</div></article>";
    }
    function draw() {
      var bm = bankModel();
      app.innerHTML = header(t("training")) +
        '<div class="panel"><div class="who"><span class="avatar">' + esc(stu.student.name.charAt(0)) + "</span><div><b>" + esc(stu.student.name) + "</b><small>" + G.title + (stu.student.cls ? t("classLabel") + esc(num(stu.student.cls)) : "") + t("idLabel") + '<span class="no-digits" dir="ltr">' + esc(stu.student.id) + "</span></small></div>" +
        (stu.teacher ? "" : '<button class="btn btn-light btn-sm" id="tout">' + t("logout") + '</button>') + '</div>' +
        '<div class="student-row" style="margin-top:12px">' +
        '<div class="field"><label for="sname">' + t("studentName") + '</label><input id="sname" readonly value="' + esc(stu.student.name) + '"></div>' +
        '<div class="field" style="flex:0 0 auto"><label>' + t("trainMode") + '</label><div class="mode-switch" role="group">' +
        '<button data-mode="practice" aria-pressed="' + (st.mode !== "exam") + '">' + t("showAnswerNow") + '</button>' +
        '<button data-mode="exam" aria-pressed="' + (st.mode === "exam") + '">' + t("timedSim") + '</button></div></div></div></div>' +
        '<h2 class="section-title">' + G.title + t("chooseModel") + "</h2>" +
        (bankLockedSubjects().length ? '<div class="notice">' + t("lockedBank") + bankLockedSubjects().map(function (x) { return EN ? (U.SUBJECTS_EN[x] || x) : (U.SUBJECTS[x] || x); }).join(EN ? ", " : "، ") + "</div>" : "") +
        '<div class="models">' + (bm ? sectionButtons(bm) : "") + G.models.map(sectionButtons).join("") + "</div>";
      if ($("#tout")) $("#tout").onclick = function () { U.logoutAll("index.html"); };
      $all(".mode-switch button").forEach(function (b) {
        b.onclick = function () { st = settings(); st.mode = b.dataset.mode; setSettings(st); $all(".mode-switch button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); };
      });
      $all(".sec-btn").forEach(function (b) {
        b.onclick = function () {
          var key = "nafs:" + GID + ":" + b.dataset.m + ":" + b.dataset.s;
          var r = load(key, null);
          var go = function () { location.hash = "#/train/q/" + b.dataset.m + "/" + b.dataset.s; };
          if (r && r.done) {
            U.modal(t("prevResultTitle"), r.score != null ? t("prevScore", { score: num(r.score), total: num(r.total) }) : t("resultPendingBody"), [
              { t: t("viewResult"), fn: function () { location.hash = "#/train/r/" + b.dataset.m + "/" + b.dataset.s; } },
              { t: t("newTraining"), cls: "btn-primary", fn: function () { localStorage.removeItem(key); go(); } }]);
          } else if (r && Object.keys(r.answers || {}).length) {
            U.modal(t("incompleteTitle"), t("incompleteBody"), [
              { t: t("startOver"), fn: function () { localStorage.removeItem(key); go(); } },
              { t: t("resume"), cls: "btn-primary", fn: go }]);
          } else go();
        };
      });
    }
    draw();
    loadInfo().then(function () { if (/^#\/train\/?$/.test(location.hash)) draw(); });
  }

  /* ---------- دخول الطالب: جلسة واحدة للاختبار والتدريب ---------- */
  function renderStudentLogin(kind, notice) {
    var isTrain = kind === "train";
    if (!U.hasApi()) {
      app.innerHTML = header(isTrain ? t("training") : t("exam")) + '<div class="panel empty-state"><h2>' + t("examUnavailable") + '</h2><p>' + t("notLinked") + '</p></div>';
      return;
    }
    var s = loggedStudent();
    if (s) { if (isTrain) return renderTrain(); return renderExamHome(s); }
    app.innerHTML = header(isTrain ? t("training") : t("exam")) +
      '<div class="login-box panel"><img src="emblem.jpg" alt="" class="login-logo"><h2>' + (isTrain ? t("trainLogin") : t("studentLogin")) + '</h2>' +
      (isTrain ? '<div class="notice">' + t("trainOnly") + '</div>' : "") +
      (notice ? '<p class="form-error">' + esc(notice) + '</p>' : "") +
      '<p class="muted">' + t("loginHint") + '</p>' +
      '<form id="f"><div class="field"><label for="sid">' + t("studentId") + '</label><input id="sid" inputmode="numeric" autocomplete="off" required placeholder="' + t("idPh") + '"></div>' +
      '<div class="field"><label for="spin">' + t("studentPin") + '</label><input id="spin" inputmode="numeric" autocomplete="off" maxlength="4" required placeholder="' + t("pinPh") + '"><small class="muted">' + t("pinHint") + '</small></div>' +
      '<p class="form-error" id="err" hidden></p><button class="btn btn-primary btn-block" id="go">' + t("login") + '</button></form></div>';
    $("#f").onsubmit = function (e) {
      e.preventDefault();
      var id = U.latin($("#sid").value).replace(/\s/g, "");
      if (!id) return;
      var btn = $("#go"); btn.disabled = true; btn.textContent = t("checking");
      U.api("studentLogin", { id: id, grade: GID, pin: U.latin($("#spin").value).replace(/\D/g, "") }).then(function (d) {
        setStudent(d);
        var bar = document.querySelector(".auth-top"); if (bar) bar.remove(); U.renderAuthBar();
        infoCache = null; bankCache = null; infoTried = false;
        sessionStorage.removeItem("nafs:info:" + GID);
        var st2 = settings(); st2.name = d.student.name; setSettings(st2);
        if (isTrain) { if (/^#\/train\/?$/.test(location.hash)) renderTrain(); else route(); }
        else renderExamHome(d);
      }).catch(function (er) {
        btn.disabled = false; btn.textContent = t("login");
        var el = $("#err"); el.hidden = false; el.textContent = er.message;
      });
    };
  }

  function renderExamLogin() { renderStudentLogin("exam"); }
  function renderTrainLogin(notice) { renderStudentLogin("train", notice); }

  function examKey(s) { return "nafs:exam:" + GID + ":" + s.student.id + ":" + cfgModelId(s.exam) + ":" + s.exam.sections; }

  function renderExamHome(s) {
    if (!dataLoaded) { app.innerHTML = '<p class="panel">' + t("loadingQ") + '</p>'; ensureData().then(function () { renderExamHome(s); }); return; }
    var cfg = s.exam, st = s.student;
    var isBank = cfg.source === "bank";
    var m = isBank ? null : (cfg.model && modelById(cfg.model));
    var T = m && buildTest(m, cfg.sections === "all" ? "all" : cfg.sections);
    var bankSecs = isBank && cfg.bank ? (cfg.bank.subjects || []) : [];
    var bankTotal = bankSecs.reduce(function (a, x) { return a + (x.count || 0); }, 0);
    var left = cfg.attempts ? cfg.attempts - s.attempts : Infinity;
    var saved = load(examKey(s), null);
    var hasPrev = (saved && saved.done) || (isBank && s.attempts > 0);
    var prevBtn = hasPrev ? '<button class="btn btn-primary btn-block" id="prevres" style="margin-top:10px">' + t("viewMyResult") + '</button>' : "";
    var examTitle = cfg.title || (isBank ? t("bankExamTitle") : (m ? m.title : ""));
    var body;
    if ((!isBank && (!m || !T.items.length)) || (isBank && !bankTotal)) body = '<div class="notice">' + t("noExamSet") + '</div>' + prevBtn + '<a class="btn btn-light" href="#/train">' + t("goTraining") + '</a>';
    else if (!cfg.open) body = '<div class="notice">' + t("examClosed") + '</div>' + prevBtn + '<a class="btn btn-light" href="#/train">' + t("goTraining") + '</a>';
    else if (saved && saved.done && left > 0) body = '<div class="notice ok">' + t("examDone") + '</div>' + prevBtn +
      '<button class="btn btn-light btn-block" id="newattempt" style="margin-top:10px">' + t("startNewAttempt") + " (" + t("attemptsLeft") + ": " + num(left) + ")</button>";
    else if (left <= 0 && !(saved && saved.started && !saved.done)) body = '<div class="notice ok">' + t("examDone") + '</div>' + prevBtn + '<a class="btn btn-light" href="#/train">' + t("goTraining") + '</a>';
    else {
      var secTitles = isBank ? bankSecs.map(function (x) { return EN ? (U.SUBJECTS_EN[x.id] || x.id) : (U.SUBJECTS[x.id] || x.id); })
                             : T.sections.map(function (x) { return x.title; });
      body = '<div class="exam-meta"><div><small>' + t("exam") + '</small><b>' + esc(examTitle) + '</b></div><div><small>' + t("sections") + '</small><b>' + secTitles.join(EN ? ", " : "، ") + '</b></div>' +
        '<div><small>' + t("numQuestions") + '</small><b>' + num(isBank ? bankTotal : T.items.length) + '</b></div><div><small>' + t("time") + '</small><b>' + num(isBank ? cfg.bank.minutes : T.minutes) + t("minutes") + '</b></div>' +
        (cfg.attempts ? '<div><small>' + t("attemptsLeft") + '</small><b>' + num(left) + '</b></div>' : "") + "</div>" +
        '<button class="btn btn-primary btn-block" id="start">' + (saved && saved.started && !saved.done ? t("resumeExam") : t("startExam")) + "</button>";
    }
    app.innerHTML = header(t("exam")) +
      '<div class="login-box panel wide"><div class="who"><span class="avatar">' + esc(st.name.charAt(0)) + "</span><div><b>" + esc(st.name) + "</b><small>" + G.title + (st.cls ? t("classLabel") + esc(num(st.cls)) : "") + t("idLabel") + '<span class="no-digits" dir="ltr">' + esc(st.id) + "</span>" + '</small></div><button class="btn btn-light btn-sm" id="out">' + t("notMe") + '</button></div>' +
      body + "</div>";
    $("#out").onclick = function () { U.logoutAll("index.html"); };
    function startExam() {
      if (!isBank) { location.hash = "#/exam/q"; return; }
      var cur = load(examKey(s), null);
      if (cur && cur.bankSections && !cur.done) { location.hash = "#/exam/q"; return; }
      var btn = $("#start") || $("#newattempt");
      if (btn) { btn.disabled = true; btn.textContent = t("generating"); }
      U.api("bankExamStart", { id: st.id, grade: GID, studentToken: s.studentToken || "",
        attemptId: cur && cur.attemptId ? cur.attemptId : U.uid() }).then(function (r) {
        var total = r.sections.reduce(function (a, x) { return a + x.questions.length; }, 0);
        save(examKey(s), { answers: (cur && cur.answers) || {}, checks: {}, flags: (cur && cur.flags) || [],
          cur: (cur && cur.cur) || 0, elapsed: (cur && cur.elapsed) || 0, mode: "exam", name: st.name,
          total: total, started: !!(cur && cur.started), startedAt: cur && cur.startedAt,
          attemptId: r.attemptId, bankSections: r.sections, bankModel: r.model, v2: true });
        location.hash = "#/exam/q";
      }).catch(function (e) {
        if (btn) { btn.disabled = false; btn.textContent = t("startExam"); }
        U.toast(e.message, true);
      });
    }
    if ($("#start")) $("#start").onclick = startExam;
    if ($("#prevres")) $("#prevres").onclick = function () {
      var cur = load(examKey(s), null);
      if (cur && cur.done) { location.hash = "#/exam/r"; return; }
      /* اختبار بنك من جهاز آخر: إعادة بناء النتيجة والمراجعة من الخادم بعد القفل */
      var btn = $("#prevres"); btn.disabled = true; btn.textContent = t("checking");
      U.api("studentReview", { id: st.id, grade: GID, studentToken: s.studentToken || "", model: cfgModelId(cfg),
        sections: bankSecs.map(function (x) { return x.id; }) }).then(function (r) {
        if (!r || r.locked) { btn.disabled = false; btn.textContent = t("viewMyResult"); U.toast(t("reviewLockedOpen"), true); return; }
        var answers = {}, gradedSecs = [], total = 0, score = 0;
        r.sections.forEach(function (sec) {
          gradedSecs.push({ id: sec.id, score: sec.score, total: sec.total, pct: sec.pct, keys: sec.keys, answers: sec.answers });
          total += sec.total; score += sec.score;
          (sec.questions || []).forEach(function (q, i) {
            var a = "ABCDE".indexOf((sec.answers || "").charAt(i));
            if (a >= 0) answers[sec.id + ":" + i] = a;
          });
        });
        save(examKey(s), { answers: answers, checks: {}, flags: [], cur: 0, elapsed: 0, mode: "exam",
          name: st.name, total: total, started: true, done: true, sent: true, finishedAt: Date.now(),
          attemptId: U.uid(), bankSections: r.sections, bankModel: cfgModelId(cfg), v2: true,
          score: score, graded: { sections: gradedSecs, score: score, total: total,
            pct: total ? Math.round(score / total * 100) : 0 } });
        location.hash = "#/exam/r";
      }).catch(function (e) { btn.disabled = false; btn.textContent = t("viewMyResult"); U.toast(e.message, true); });
    };
    if ($("#newattempt")) $("#newattempt").onclick = function () { localStorage.removeItem(examKey(s)); startExam(); };
  }

  function examCtx() {
    var s = student();
    if (!s || s.student.grade !== GID) return null;
    var cfg = s.exam;
    if (cfg.source === "bank") {
      var saved = load(examKey(s), null);
      if (!saved || !saved.bankSections) return null;
      var bm = bankExamModel(saved.bankSections, cfg.title || t("bankExamTitle"), saved.bankModel || cfgModelId(cfg));
      var BT = buildTest(bm, "all");
      BT.minutes = cfg.bank ? cfg.bank.minutes : BT.minutes;
      return {
        s: s, T: BT, key: examKey(s), mode: "exam", name: s.student.name, lockName: true, kind: "exam",
        titleText: cfg.title || t("bankExamTitle"),
        resultHash: "#/exam/r"
      };
    }
    var m = cfg.model && modelById(cfg.model);
    if (!m) return null;
    var T = buildTest(m, cfg.sections === "all" ? "all" : cfg.sections);
    return {
      s: s, T: T, key: examKey(s), mode: "exam", name: s.student.name, lockName: true, kind: "exam",
      titleText: cfg.title || m.title,
      resultHash: "#/exam/r"
    };
  }

  function trainCtx(mid, sid) {
    var m = modelById(mid); if (!m) return null;
    var T = buildTest(m, sid); if (!T.items.length) return null;
    var stu = loggedStudent(), tp = !stu && teacherPreview();
    return { T: T, key: "nafs:" + GID + ":" + mid + ":" + sid, mode: null, kind: "train", titleText: m.title,
      name: stu ? stu.student.name : (tp ? tp.name : ""), lockName: true,
      resultHash: "#/train/r/" + mid + "/" + sid, switchHash: function (x) { return "#/train/q/" + mid + "/" + x; } };
  }

  /* رادعات أثناء الاختبار والتدريب: منع القائمة اليمنى والنسخ والتحديد واختصارات أدوات المطور.
     الحماية الحقيقية هي غياب المفاتيح عن المتصفح أصلًا؛ هذه مجرد طبقة إضافية. */
  var guardHandlers = null;
  function examGuard(on) {
    if (on && !guardHandlers) {
      var block = function (e) { e.preventDefault(); };
      var keys = function (e) {
        var k = String(e.key || "").toLowerCase();
        if (k === "f12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && (k === "i" || k === "j" || k === "c")) ||
            ((e.ctrlKey || e.metaKey) && k === "u")) { e.preventDefault(); e.stopPropagation(); }
      };
      guardHandlers = { block: block, keys: keys };
      ["contextmenu", "copy", "cut", "selectstart"].forEach(function (ev) { document.addEventListener(ev, block, true); });
      document.addEventListener("keydown", keys, true);
      document.body.classList.add("exam-lock");
    } else if (!on && guardHandlers) {
      ["contextmenu", "copy", "cut", "selectstart"].forEach(function (ev) { document.removeEventListener(ev, guardHandlers.block, true); });
      document.removeEventListener("keydown", guardHandlers.keys, true);
      guardHandlers = null;
      document.body.classList.remove("exam-lock");
    }
  }

  /* تحذير إغلاق المتصفح/التبويب أثناء الاختبار: المتصفح يعرض نصه العام الخاص
     (النص المخصص يُتجاهل في المتصفحات الحديثة)، ولا يمكن منع الإغلاق نهائيًا.
     الإجابات محفوظة محليًا، فإعادة الفتح تستأنف من حيث توقف الطالب. */
  var unloadGuard = null, currentPersist = null;
  var quizGuard = null, quizLeaving = false; /* حارس زر الرجوع أثناء الاختبار/التدريب */
  function setUnloadGuard(on) {
    if (on && !unloadGuard) {
      unloadGuard = function (e) {
        if (currentPersist) currentPersist();
        e.preventDefault();
        e.returnValue = "";
        return "";
      };
      window.addEventListener("beforeunload", unloadGuard);
    } else if (!on && unloadGuard) {
      window.removeEventListener("beforeunload", unloadGuard);
      unloadGuard = null;
    }
  }
  /* مصيدة تاريخ لزر رجوع الجوال: تأكيد قبل الخروج من اختبار/تدريب جارٍ،
     والبقاء يحفظ الإجابات والمؤقت، والخروج يترك المحاولة محفوظة محليًا */
  function armQuizGuard(kind, onStay) {
    if (quizGuard && quizGuard.hash === location.hash) { quizGuard.onStay = onStay; return; }
    quizGuard = { hash: location.hash, kind: kind, onStay: onStay }; quizLeaving = false;
    try { history.pushState({ nafsQuiz: kind }, "", quizGuard.hash); } catch (e) { }
  }
  function confirmLeaveQuiz() {
    var leave = confirm(EN ? "Leave the " + (quizGuard && quizGuard.kind === "exam" ? "exam" : "training") +
      " without submitting? Are you sure?"
      : "هتخرج من " + (quizGuard && quizGuard.kind === "exam" ? "الاختبار" : "التدريب") +
      " بدون حفظ إجاباتك، متأكد؟");
    if (!leave && quizGuard && quizGuard.onStay) quizGuard.onStay();
    return leave;
  }
  window.addEventListener("popstate", function () {
    if (!quizGuard || quizLeaving) return;
    if (confirmLeaveQuiz()) { quizLeaving = true; history.back(); }
    else { try { history.pushState({ nafsQuiz: quizGuard.kind }, "", quizGuard.hash); } catch (e) { } }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden" && currentPersist) currentPersist();
  });
  window.addEventListener("pagehide", function () { if (currentPersist) currentPersist(); });

  /* ---------- شاشة الأسئلة (مطابقة لواجهة التدريب على نافس) ---------- */
  function renderQuiz(C) {
    var T = C.T, m = T.model;
    var st = settings();
    var S = load(C.key, null);
    if (!S || S.done) S = { answers: {}, checks: {}, flags: [], cur: 0, elapsed: 0, mode: C.mode || st.mode, name: C.name || st.name, total: T.items.length, started: false, attemptId: U.uid() };
    S.checks = S.checks || {};
    if (!S.attemptId) S.attemptId = U.uid();
    /* ترحيل محاولة قديمة (قبل الخلط): الإجابات كانت بمؤشر العرض الأصلي،
       فنحوّلها لمفاتيح الأسئلة الأصلية ونبقي الترتيب دون خلط لهذه المحاولة فقط. */
    if (!S.v2) {
      var legacy = Object.keys(S.answers || {}).some(function (k) { return /^\d+$/.test(k); }) || (S.flags || []).some(function (f) { return typeof f === "number"; });
      if (legacy) {
        var na = {}, nc = {};
        T.items.forEach(function (x, i) {
          if (S.answers[i] !== undefined) na[x.oid] = S.answers[i];
          if (S.checks[i]) nc[x.oid] = S.checks[i];
        });
        S.answers = na; S.checks = nc;
        S.flags = (S.flags || []).map(function (f) { return typeof f === "number" && T.items[f] ? T.items[f].oid : f; });
        S.noShuffle = true;
      }
      S.v2 = true;
    }
    if (C.mode) S.mode = C.mode;
    var practice = S.mode === "practice";
    /* خلط الأسئلة في الاختبار والمحاكاة بوقت؛ التدريب الفوري يبقى بترتيب النموذج للتعلم،
       والخيارات مخلوطة في الجميع مع حفظ الإجابة برقمها الأصلي. */
    var D = displayOrder(T, S, !practice);
    if (S.cur >= D.length) S.cur = D.length - 1;
    var view = S.started ? "q" : "intro";
    var passageOpen = false, lastTick = Date.now(), checking = false;

    document.body.classList.add("exam-mode");
    examGuard(true); /* الكليك يمين مقفول في الاختبار والتدريب معًا */
    function persist() { save(C.key, S); }
    currentPersist = persist;
    if (C.kind === "exam" && S.started && !S.done) setUnloadGuard(true);
    if (S.started && !S.done) armQuizGuard(C.kind, function () { lastTick = Date.now(); });
    function isAns(x) { return S.answers[x.oid] !== undefined; }
    function isFlag(x) { return S.flags.indexOf(x.oid) >= 0; }

    function topBar() {
      return '<div class="xbar"><div class="xb-brand"><img src="emblem.jpg" alt="' + t("schoolEmblem") + '"><div><b>' + G.title + "</b><small>" + esc(C.titleText) + " · " + T.title + "</small></div></div>" +
        '<div class="xb-end">' + (view === "q" && S.name ? '<div class="xb-name">' + esc(S.name) + "</div>" : "") + U.digitsToggle("student") + '<div class="xb-timer" id="timer"></div></div></div>';
    }

    function drawIntro() {
      var list = "";
      if (C.switchHash && m.sections.length > 1) {
        var opts = [];
        var all = buildTest(m, "all");
        opts.push({ id: "all", t: m.id === "bank" ? t("allQuestions") : t("fullExam"), d: num(all.items.length) + t("questions") + num(all.minutes) + t("minutes") });
        m.sections.forEach(function (s) { opts.push({ id: s.id, t: s.title, d: num(s.questions.length) + (s.questions.length <= 10 ? t("questionsWord") : t("questions").replace(" · ", "")) + " · " + num(s.minutes || 45) + t("minutes") }); });
        list = '<div class="xchoices">' + opts.map(function (o) {
          return '<button class="xchoice' + (o.id === T.sid ? " on" : "") + '" data-sid="' + o.id + '"><b>' + o.t + "</b><span>" + o.d + "</span></button>";
        }).join("") + "</div>";
      } else {
        list = '<div class="xchoices"><div class="xchoice on"><b>' + T.title + "</b><span>" + num(T.items.length) + t("questions") + num(T.minutes) + t("minutes") + "</span></div></div>";
      }
      app.innerHTML = topBar() +
        '<div class="xwrap"><div class="xintro">' +
        '<div class="xcard xstart"><h1>' + (C.kind === "exam" ? t("mockExam") : t("trainMock")) + "</h1>" +
        '<p class="xlead">' + t("introLead") + '</p>' +
        '<label class="xlabel" for="xname">' + t("studentName2") + '</label><input id="xname" class="xinput" placeholder="' + t("namePh") + '" value="' + esc(S.name || st.name || "") + '"' + (C.lockName ? " readonly" : "") + ">" +
        list + '<button class="xbtn-main" id="start">' + t("start") + (C.kind === "exam" ? t("exam") : t("training")) + "</button>" +
        (C.kind === "exam" ? '<a class="xback" href="#/exam">' + t("back") + '</a>' : '<a class="xback" href="#/train">' + t("backModels") + '</a>') + "</div>" +
        '<div class="xcard xrules"><h2>' + t("instructions") + '</h2><ul>' +
        "<li>" + t("rule1") + "</li>" +
        "<li>" + t("rule2") + "</li>" +
        "<li>" + t("rule3") + "</li>" +
        "<li>" + t("rule4") + "</li>" +
        (C.kind === "exam" ? t("ruleExam") + "<li>" + t("shuffleNote") + "</li>" : t("ruleTrain")) +
        (practice ? t("rulePractice") : "") +
        '</ul><p class="xnote">' + t("practiceNote") + '</p>' +
        '<p class="xnote">' + t("preparedBy") + '</p></div>' +
        "</div></div>";
      var nameEl = $("#xname"), startEl = $("#start");
      function upd() { startEl.disabled = !nameEl.value.trim(); }
      nameEl.oninput = function () { if (C.lockName) return; var s = settings(); s.name = nameEl.value.trim(); setSettings(s); S.name = s.name; upd(); };
      upd();
      $all("button.xchoice", app).forEach(function (b) {
        b.onclick = function () { if (b.dataset.sid !== T.sid) location.hash = C.switchHash(b.dataset.sid); };
      });
      startEl.onclick = function () { if (startEl.disabled) return; S.name = nameEl.value.trim(); S.started = true; S.startedAt = S.startedAt || Date.now(); view = "q"; lastTick = Date.now(); persist(); if (C.kind === "exam") setUnloadGuard(true); armQuizGuard(C.kind, function () { lastTick = Date.now(); }); draw(); window.scrollTo(0, 0); };
      tick();
    }

    function drawQ() {
      var it = D[S.cur], q = it.q, sec = it.sec;
      var passage = q.p && sec.passages ? sec.passages[q.p] : null;
      var chosen = S.answers[it.oid];
      var check = S.checks[it.oid];
      var locked = practice && chosen !== undefined && !!check;
      var oOrder = optionOrder(it, S);
      var opts = oOrder.map(function (oi, pos) {
        var o = q.o[oi];
        var cls = "xopt";
        if (chosen === oi) cls += " sel";
        if (locked) { if (oi === check.a) cls += " ok"; else if (oi === chosen) cls += " no"; }
        var content = q.oi && q.oi[oi] ? img(q.oi[oi], "", t("option") + LET[pos]) + (o ? "<span>" + o + "</span>" : "") : "<span>" + fx(o) + "</span>";
        return '<button class="' + cls + '" data-i="' + oi + '"' + (locked || checking ? " disabled" : "") + ' role="radio" aria-checked="' + (chosen === oi) + '"><span class="lt">' + LET[pos] + "</span>" + content + "</button>";
      }).join("");
      var fb = "";
      if (checking) fb = '<div class="feedback">' + t("checkingAnswer") + "</div>";
      else if (locked) fb = check.correct ? '<div class="feedback ok">' + t("correctFb") + '</div>' : '<div class="feedback bad">' + t("wrongFb") + LET[oOrder.indexOf(check.a)] + ")</div>";
      var flagged = isFlag(it);
      var cells = D.map(function (x, i) {
        var c = "nb";
        if (isAns(x)) c += practice && S.checks[x.oid] ? (S.checks[x.oid].correct ? " a" : " w") : " a";
        if (isFlag(x)) c += " f";
        if (i === S.cur) c += " cur";
        return '<button class="' + c + '" data-go="' + i + '" title="' + x.sec.title + '" aria-label="' + t("question") + num(i + 1) + '">' + num(i + 1) + "</button>";
      }).join("");
      var answered = Object.keys(S.answers).length;
      var passHTML = passage ? '<aside class="xcard xpass' + (passageOpen ? " open" : "") + '"><h3>' + passage.title + "</h3>" + passage.text + "</aside>" : "";
      app.innerHTML = topBar() +
        '<div class="xwrap"><div class="xlayout' + (passage ? " has-pass" : "") + '">' +
        '<div class="xcol">' + passHTML +
        '<section class="xcard xq">' +
        (passage ? '<button class="xbtn xptoggle" id="ptoggle">' + (passageOpen ? t("hideText") : t("showText") + passage.title) + "</button>" : "") +
        '<div class="xq-head"><span class="xchip">' + sec.title + "</span>" +
        '<button class="xflag' + (flagged ? " on" : "") + '" id="flag">⚐ ' + (flagged ? t("flagged").replace("⚐ ","") : t("flag").replace("⚐ ","")) + "</button></div>" +
        '<div class="q-text">' + fx(q.t) + "</div>" + (q.img ? img(q.img, "q-img" + (q.wide ? " wide" : "")) : "") + (q.oimg ? img(q.oimg, "q-img wide") : "") +
        '<div class="xopts' + (q.oi ? " grid2" : "") + '" role="radiogroup">' + opts + "</div>" + fb +
        '<div class="xnav"><button class="xbtn" id="prev"' + (S.cur === 0 ? " disabled" : "") + '>' + t("prev") + '</button>' +
        (S.cur === T.items.length - 1 ? '<button class="xbtn xbtn-go" id="end2">' + t("finishExam") + '</button>' : '<button class="xbtn xbtn-go" id="next">' + t("next") + '</button>') + "</div>" +
        "</section></div>" +
        '<aside class="xcard xside"><h3>' + t("examQuestions") + '<small>' + num(answered) + " / " + num(T.items.length) + "</small></h3>" +
        '<div class="xgrid">' + cells + "</div>" +
        '<div class="xlegend"><span><i class="sw a"></i>' + t("answered") + '</span><span><i class="sw f"></i>' + t("flaggedLegend") + '</span></div>' +
        '<button class="xbtn-main" id="end">' + t("finishExam") + '</button></aside>' +
        "</div></div>";

      $all(".xopt", app).forEach(function (b) {
        b.onclick = function () {
          if (checking) return;
          var chosenIdx = +b.dataset.i, item = D[S.cur];
          S.answers[item.oid] = chosenIdx;
          if (!practice) { persist(); draw(); return; }
          /* التدريب الفوري: فحص الإجابة في الخادم (المفتاح لا يوجد في المتصفح) */
          checking = true; persist(); draw();
          var req = item.q.bid
            ? U.api("checkAnswer", Object.assign({ grade: GID, bankId: item.q.bid, chosen: chosenIdx }, studentCreds()), practiceToken())
            : U.api("checkAnswer", Object.assign({ grade: GID, model: m.id, section: item.sec.id, index: item.local - 1, chosen: chosenIdx }, studentCreds()), practiceToken());
          req.then(function (r) {
            checking = false;
            S.checks[item.oid] = { a: r.a, correct: !!r.correct };
            persist(); draw();
          }).catch(function (e) {
            checking = false;
            delete S.answers[item.oid]; persist(); draw();
            if (/طلاب مدارس|registered.*students only/.test(e.message)) { clearStudent(); U.toast(t("sessionExpired"), true); location.hash = "#/train"; return; }
            U.toast(/مغلق حتى ينتهي|locked until/.test(e.message) ? e.message : t("checkFailed"), true);
            if (/مغلق حتى ينتهي|locked until/.test(e.message)) location.hash = "#/train";
          });
        };
      });
      $all("[data-go]", app).forEach(function (b) { b.onclick = function () { S.cur = +b.dataset.go; persist(); draw(); window.scrollTo(0, 0); }; });
      $("#prev").onclick = function () { if (S.cur > 0) { S.cur--; persist(); draw(); window.scrollTo(0, 0); } };
      if ($("#next")) $("#next").onclick = function () { S.cur++; persist(); draw(); window.scrollTo(0, 0); };
      $("#flag").onclick = function () { var oid = D[S.cur].oid, k = S.flags.indexOf(oid); if (k >= 0) S.flags.splice(k, 1); else S.flags.push(oid); persist(); draw(); };
      $("#end").onclick = confirmEnd;
      if ($("#end2")) $("#end2").onclick = confirmEnd;
      if ($("#ptoggle")) $("#ptoggle").onclick = function () { passageOpen = !passageOpen; draw(); };
      tick();
    }

    function confirmEnd() {
      var left = T.items.length - Object.keys(S.answers).length, fl = S.flags.length;
      var msg = left ? t("unanswered", { n: num(left) }) : t("allAnswered");
      if (fl) msg += t("flaggedCount", { n: num(fl) });
      U.modal(t("finishTitle"), msg + t("finishBody"), [
        { t: t("backToQ") }, { t: t("finishExam"), cls: "btn-primary", fn: finish }]);
    }

    function draw() { if (view === "intro") drawIntro(); else drawQ(); }

    function finish() {
      stopTimer(); setKeys(null); setUnloadGuard(false); quizGuard = null; quizLeaving = false;
      document.body.classList.remove("exam-mode");
      /* لا تصحيح في المتصفح: الدرجة تأتي من الخادم بعد الإرسال/التصحيح */
      S.done = true; S.score = null; S.graded = null; S.total = T.items.length; S.finishedAt = Date.now();
      if (C.kind === "exam") {
        var st2 = C.s.student;
        S.payload = {
          attemptId: S.attemptId || U.uid(), studentId: st2.id, studentToken: C.s.studentToken || "",
          name: st2.name, grade: GID, type: "اختبار",
          model: m.id, modelTitle: C.titleText, minutes: Math.round(S.elapsed / 6) / 10,
          sections: answerSections(T, S)
        };
        S.sent = false;
      } else {
        S.gradePayload = { grade: GID, model: m.id, sections: answerSections(T, S) };
      }
      persist();
      location.hash = C.resultHash;
    }

    function tick() {
      var el = $("#timer"); if (!el) return;
      var limit = T.minutes * 60;
      if (practice) { el.innerHTML = "⏱ " + fmtTime(S.elapsed); el.className = "xb-timer"; return; }
      var rem = limit - S.elapsed;
      el.innerHTML = "⏳ " + fmtTime(Math.max(rem, 0));
      el.className = "xb-timer" + (rem < 300 ? " warn" : "");
    }

    stopTimer();
    timerId = setInterval(function () {
      var now = Date.now();
      if (view !== "intro") S.elapsed += (now - lastTick) / 1000;
      lastTick = now;
      if (view !== "intro" && Math.floor(S.elapsed) % 5 === 0) persist();
      tick();
      if (!practice && view !== "intro" && S.elapsed >= T.minutes * 60) {
        stopTimer();
        U.modal(t("timeUp"), t("timeUpBody"), [{ t: t("viewResult"), cls: "btn-primary", fn: finish }], { sticky: true });
      }
    }, 1000);

    setKeys(function (e) {
      if ($(".modal-back") || view !== "q") return;
      var k = e.key;
      var map = { "1": 0, "2": 1, "3": 2, "4": 3, "١": 0, "٢": 1, "٣": 2, "٤": 3 };
      if (map[k] !== undefined) { var b = $all(".xopt", app)[map[k]]; if (b && !b.disabled) b.click(); }
      else if (k === (EN ? "ArrowRight" : "ArrowLeft") && $("#next")) $("#next").click();
      else if (k === (EN ? "ArrowLeft" : "ArrowRight") && !$("#prev").disabled) $("#prev").click();
    });

    if (view === "q") persist();
    draw();
  }

  /* ---------- النتيجة: الدرجة والمراجعة من تصحيح الخادم فقط ---------- */
  function renderResult(C) {
    var T = C.T, m = T.model;
    var S = load(C.key, null);
    if (!S || !S.done) { location.hash = C.kind === "exam" ? "#/exam" : "#/train"; return; }
    S.checks = S.checks || {};
    var total = T.items.length;
    var date = EN ? new Date(S.finishedAt || Date.now()).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" }) : num(new Date(S.finishedAt || Date.now()).toLocaleDateString("ar-SA-u-ca-islamic-umalqura", { year: "numeric", month: "long", day: "numeric" }));
    var mins = Math.round((S.elapsed || 0) / 60);
    var filter = "all";
    var isExam = C.kind === "exam";
    var grading = false, gradeError = "";

    function gradedSec(id) {
      if (!S.graded || !S.graded.sections) return null;
      return S.graded.sections.filter(function (g) { return g.id === id; })[0] || null;
    }
    /* حرف الإجابة الصحيحة لسؤال: من رد الخادم بعد التسليم، أو من فحص التدريب الفوري */
    function correctIdx(x, i) {
      var g = gradedSec(x.sec.id);
      if (g && g.keys) { var a = "ABCDE".indexOf(g.keys.charAt(x.local - 1)); if (a >= 0) return a; }
      return S.checks[x.oid] ? S.checks[x.oid].a : (S.checks[i] ? S.checks[i].a : null);
    }
    function hasKeys() {
      return !!(S.graded && S.graded.sections && S.graded.sections.some(function (g) { return g.keys; }));
    }
    function scoreInfo() {
      if (S.graded) return { score: S.graded.score, total: S.graded.total, pct: S.graded.pct };
      if (S.score != null) return { score: S.score, total: total, pct: Math.round(S.score / total * 100) };
      return null;
    }
    function applyGraded(r) {
      S.graded = r; S.score = r.score; S.total = r.total;
      save(C.key, S);
    }

    function sendBox() {
      if (!isExam) return "";
      if (S.sent) return '<div class="send-box ok no-print">' + t("sentOk") + '</div>';
      return '<div class="send-box no-print" id="sendbox"><span id="sendmsg">' + t("sending") + '</span> <button class="btn btn-light btn-sm" id="resend" hidden>' + t("retry") + '</button></div>';
    }
    function trySend() {
      if (!isExam || S.sent || grading) return;
      grading = true;
      var msg = $("#sendmsg"), btn = $("#resend");
      if (msg) msg.textContent = t("sending"); if (btn) btn.hidden = true;
      submit(S.payload).then(function (r) {
        grading = false;
        S.sent = true;
        if (r && r.sections) applyGraded(r); else save(C.key, S);
        var s = student(); if (s && !(r && r.duplicate)) { s.attempts = (s.attempts || 0) + 1; setStudent(s); }
        draw(); tryReview();
      }).catch(function (e) {
        grading = false;
        var offline = /تعذر الاتصال|Could not connect/.test(e.message);
        gradeError = offline ? "" : e.message;
        draw();
        var msg2 = $("#sendmsg"), btn2 = $("#resend");
        if (msg2) msg2.textContent = offline ? t("sendOffline") : "⚠ " + e.message;
        if (btn2) btn2.hidden = !offline;
      });
    }
    var reviewTried = false;
    /* بعد إغلاق الاختبار: جلب مفاتيح المراجعة من الخادم (يتحقق من التسليم وحالة الاختبار) */
    function tryReview() {
      if (!isExam || !S.graded || hasKeys() || reviewTried) return;
      reviewTried = true;
      var stu = student();
      var sid = (S.payload && S.payload.studentId) || (stu && stu.student.id);
      if (!sid) return;
      U.api("studentReview", { id: sid, grade: GID, studentToken: stu ? stu.studentToken || "" : "", model: m.id, sections: T.sections.map(function (x) { return x.id; }) })
        .then(function (r) {
          if (r && !r.locked && r.sections) {
            r.sections.forEach(function (rs) {
              var g = gradedSec(rs.id);
              if (g && rs.keys) g.keys = rs.keys;
            });
            save(C.key, S); draw();
          }
        }).catch(function () { });
    }
    function tryGrade() {
      if (isExam || S.graded || grading) return;
      if (!S.gradePayload) S.gradePayload = { grade: GID, model: m.id, sections: answerSections(T, S) };
      grading = true; gradeError = ""; draw();
      U.api("gradeAnswers", Object.assign({}, S.gradePayload, studentCreds()), practiceToken()).then(function (r) {
        grading = false; applyGraded(r); draw();
      }).catch(function (e) {
        grading = false;
        gradeError = /تعذر الاتصال|Could not connect/.test(e.message) ? "" : e.message;
        draw();
      });
    }

    function reviewHTML() {
      if (isExam && S.graded && !hasKeys()) return '<p class="panel">' + t("reviewLockedOpen") + '</p>';
      if (!hasKeys() && !Object.keys(S.checks).length) {
        return '<p class="panel">' + (gradeError ? "⚠ " + esc(gradeError) : t("resultPendingBody")) +
          ' <button class="btn btn-light btn-sm no-print" id="regrade">' + t("retry") + "</button></p>";
      }
      var lastSec = null;
      return T.items.map(function (x, i) {
        var a = S.answers[x.oid] !== undefined ? S.answers[x.oid] : S.answers[i], q = x.q, ca = correctIdx(x, i);
        var state = a === undefined ? "skip" : ca === null ? "skip" : a === ca ? "ok" : "no";
        if (filter !== "all" && filter !== state && !(filter === "no" && state === "skip")) return "";
        var head = "";
        if (T.sections.length > 1 && x.sec !== lastSec) { head = '<h3 class="section-title">' + x.sec.title + "</h3>"; lastSec = x.sec; }
        var opts = q.o.map(function (o, j) {
          var c = "opt"; if (j === ca) c += " correct"; else if (j === a) c += " wrong";
          var content = q.oi && q.oi[j] ? img(q.oi[j], "", t("option") + LET[j]) : "<span>" + fx(o) + "</span>";
          return '<div class="' + c + '"><span class="letter">' + LET[j] + "</span>" + content + "</div>";
        }).join("");
        var tag = state === "ok" ? t("tagOk") : state === "no" ? t("tagNo") : t("tagSkip");
        return head + '<div class="review-item ' + state + '"><div class="q-head"><span class="q-num">' + t("question") + num(x.local) + "</span>" + (q.skill ? '<span class="q-skill">' + esc(q.skill) + "</span>" : "") + "<b>" + tag + '</b></div><div class="q-text">' + fx(q.t) + "</div>" + (q.img ? img(q.img, "q-img") : "") + (q.oimg ? img(q.oimg, "q-img") : "") + '<div class="options' + (q.oi ? " grid2" : "") + '">' + opts + "</div></div>";
      }).join("") || '<p class="panel">' + t("noInFilter") + '</p>';
    }

    function draw() {
      var info = scoreInfo();
      var pct = info ? info.pct : 0, lv = U.levelOf(pct, LANG);
      var secScores = T.sections.map(function (s) {
        var g = gradedSec(s.id);
        if (!g) return "";
        var l = U.levelOf(g.pct, LANG);
        return '<div class="sec-score"><b>' + s.title + "</b> — " + num(g.score) + t("of") + num(g.total) + ' <span class="level ' + l.cls + '" style="font-size:.8rem;padding:0 10px">' + l.t + '</span><div class="bar"><span style="width:' + g.pct + '%"></span></div></div>';
      }).join("");
      var hero = info
        ? '<section class="result-hero"><div class="ring" style="--p:' + pct + '"><div><span><b>' + num(pct) + t("pctSign") + "</b><br><small>" + num(info.score) + t("of") + num(info.total) + "</small></span></div></div>" +
          "<div><h2>" + (S.name ? esc(S.name) : t("studentResult")) + "</h2><div>" + G.title + " · " + esc(C.titleText) + " · " + T.title + '</div><span class="level ' + lv.cls + '">' + t("level") + lv.t + "</span>" +
          '<div style="color:var(--muted);font-size:.9rem">' + date + t("timeTaken") + num(mins) + t("minutes") + " · " + (isExam ? t("modeExam") : S.mode === "practice" ? t("modePractice") : t("modeTimed")) + "</div></div>" +
          '<img class="seal" src="emblem.jpg" alt=""></section>'
        : '<section class="result-hero"><div class="ring" style="--p:0"><div><span><b>⏳</b></span></div></div>' +
          "<div><h2>" + t("resultPending") + "</h2><div>" + G.title + " · " + esc(C.titleText) + " · " + T.title + "</div>" +
          '<p style="color:var(--muted)">' + (grading ? t("gradingNow") : gradeError ? "⚠ " + esc(gradeError) : t("resultPendingBody")) + "</p></div>" +
          '<img class="seal" src="emblem.jpg" alt=""></section>';
      var retry = isExam ? "" : '<button class="btn btn-primary" id="retry">' + t("retryTraining") + '</button>';
      app.innerHTML =
        '<div class="print-head"><img src="emblem.jpg" alt=""><div style="text-align:center"><b>' + t("schoolName") + '</b><br>' + t("reportTitle") + '</div><div style="text-align:' + (EN ? "right" : "left") + '">' + t("preparedBy2") + '<br><small>' + t("role") + '</small></div></div>' +
        '<nav class="crumbs no-print"><a href="' + HOME + '">' + t("home") + '</a> ' + (EN ? "›" : "◂") + ' <a href="#/">' + G.title + "</a> " + (EN ? "›" : "◂") + " " + t("result") + U.digitsToggle("student") + "</nav>" + sendBox() +
        hero +
        (secScores ? '<div class="sec-scores">' + secScores + "</div>" : "") +
        '<div class="nav-row no-print"><span style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary" href="' + HOME + '">' + t("backHome") + '</a><a class="btn btn-light" href="#/train">' + t("training") + '</a></span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-light" id="print">' + t("printReport") + '</button>' + retry + "</span></div>" +
        '<h2 class="section-title">' + t("reviewAnswers") + '</h2>' + (hasKeys() || Object.keys(S.checks).length ? '<div class="filter-row">' +
        [["all", t("fAll")], ["ok", t("fOk")], ["no", t("fNo")]].map(function (p) { return '<button class="chip" data-f="' + p[0] + '" aria-pressed="' + (filter === p[0]) + '">' + p[1] + "</button>"; }).join("") +
        "</div>" : "") + reviewHTML() +
        '<div class="nav-row no-print" style="justify-content:center;margin-top:24px"><a class="btn btn-primary" href="' + HOME + '">' + t("backHome") + '</a></div>';
      $("#print").onclick = function () { window.print(); };
      if ($("#retry")) $("#retry").onclick = function () { localStorage.removeItem(C.key); location.hash = C.resultHash.replace("/r/", "/q/"); };
      if ($("#resend")) $("#resend").onclick = trySend;
      if ($("#regrade")) $("#regrade").onclick = function () { if (isExam) trySend(); else tryGrade(); };
      $all(".chip").forEach(function (c) { c.onclick = function () { filter = c.dataset.f; draw(); }; });
    }
    draw();
    if (isExam) { trySend(); tryReview(); } else tryGrade();
    window.addEventListener("online", function () { if (isExam) { reviewTried = false; trySend(); tryReview(); } else tryGrade(); });
  }

  /* ---------- التوجيه ---------- */
  function route() {
    if (quizGuard && !quizLeaving && location.hash !== quizGuard.hash) {
      if (!confirmLeaveQuiz()) {
        try { history.pushState({ nafsQuiz: quizGuard.kind }, "", quizGuard.hash); } catch (e) { }
        return; /* بقي في الاختبار/التدريب كما هو */
      }
      quizLeaving = true;
    }
    quizGuard = null; quizLeaving = false;
    stopTimer(); setKeys(null); document.body.classList.remove("exam-mode"); examGuard(false); setUnloadGuard(false); currentPersist = null;
    var h = location.hash.replace(/^#\/?/, "").split("/");
    var C;
    if (h[0] === "train" && !trainAllowed()) { renderTrainLogin(); }
    else if (h[0] === "train" && (h[1] === "q" || h[1] === "r") && h[3]) {
      if (!dataLoaded) { app.innerHTML = '<p class="panel">' + t("loadingQ") + '</p>'; ensureData().then(function () { route(); }); return; }
      if (!infoCache && !infoTried && U.hasApi()) { app.innerHTML = '<p class="panel">' + t("loadingQ") + '</p>'; loadInfo().then(function () { route(); }); return; }
      if (h[2] !== "bank" && h[2] === lockedModelId()) { U.toast(t("lockedModel"), true); location.hash = "#/train"; return; }
      if (h[2] === "bank" && !bankCache) { app.innerHTML = '<p class="panel">' + t("loadingQ") + '</p>'; loadInfo().then(function () { if (bankModel()) route(); else location.hash = "#/train"; }); return; }
      C = trainCtx(h[2], h[3]);
      if (!C) { location.hash = "#/train"; return; }
      if (h[1] === "q") renderQuiz(C); else renderResult(C);
    }
    else if (h[0] === "train") renderTrain();
    else if (h[0] === "exam" && (h[1] === "q" || h[1] === "r")) {
      if (!loggedStudent()) { location.hash = "#/exam"; return; }
      if (!dataLoaded) { app.innerHTML = '<p class="panel">' + t("loadingQ") + '</p>'; ensureData().then(function () { route(); }); return; }
      C = examCtx();
      if (!C) { location.hash = "#/exam"; return; }
      if (h[1] === "q") {
        var saved = load(C.key, null);
        if (saved && saved.done) { location.hash = "#/exam/r"; return; }
        var left = C.s.exam.attempts ? C.s.exam.attempts - C.s.attempts : 1;
        if (!C.s.exam.open || (left <= 0 && !(saved && saved.started))) { location.hash = "#/exam"; return; }
        renderQuiz(C);
      } else renderResult(C);
    }
    else if (h[0] === "exam") {
      var s = loggedStudent();
      if (s) {
        // نتيجة اختبار سابق لم تُعرض بعد أو أراد إعادة الاختبار
        var sv = load(examKey(s), null);
        if (sv && sv.done && !sv.sent) { location.hash = "#/exam/r"; return; }
        // تحديث بيانات الطالب من الخادم (حالة الاختبار والمحاولات) برمز الجلسة دون إعادة الرقم السري
        U.api("studentLogin", { id: s.student.id, grade: GID, studentToken: s.studentToken || "" }).then(function (d) { setStudent(d); if (/^#\/exam\/?$/.test(location.hash)) renderExamHome(d); }).catch(function () { });
      }
      renderExamLogin();
    }
    else renderLanding();
    window.scrollTo(0, 0);
  }
  if (!G) { app.innerHTML = '<p class="panel">' + t("gradeMissing") + '</p>'; return; }
  document.title = G.title + t("titleSuffix");
  window.addEventListener("hashchange", route);
  window.addEventListener("online", flushOutbox);
  flushOutbox();
  route();
})();

}
if (document.body.classList.contains("admin")) {
/* منصة نافس – لوحة المشرف والمعلمين */
(function () {
  "use strict";
  var U = window.NU, ar = U.ar, esc = U.esc, $ = U.$, $all = U.$all;
  var app = document.getElementById("app");
  var TOKEN = localStorage.getItem("nafs:token") || "";
  var ME = U.load("nafs:me", null);
  U.applyAdminLang(ME);
  var cache = {};
  var XLSX_URL = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";

  /* ---------- اتصال ---------- */
  function api(action, data) {
    return U.api(action, data, TOKEN).catch(function (e) {
      if (e.message === "SESSION_EXPIRED") { logout(true); throw new Error("انتهت الجلسة، سجّل الدخول مرة أخرى."); }
      throw e;
    });
  }
  function busy(btn, on, text) {
    if (!btn) return;
    if (on) { btn.dataset.t = btn.textContent; btn.disabled = true; btn.textContent = text || "جارٍ الحفظ…"; }
    else { btn.disabled = false; btn.textContent = btn.dataset.t || btn.textContent; }
  }
  function fail(e) { U.toast(e.message || String(e), true); }
  function logout(expired) {
    if (expired) {
      /* جلسة منتهية: مسح جلستي الموظف والطالب وعرض الدخول الموحّد دون مغادرة اللوحة */
      TOKEN = ""; ME = null; U.clearAuthLocal();
      location.hash = "#/"; renderLogin(); U.renderAuthBar();
      return;
    }
    /* خروج يدوي: إلغاء الجلستين محليًا وفي الخادم والعودة للبوابة مسجلًا خروجه،
       حتى يستطيع الدخول بعدها بحساب طالب دون أن تعود جلسة المشرف */
    U.logoutAll("index.html");
  }
  function isSuper() { return ME && ME.role === "admin"; }
  function isSupervisor() { return ME && ME.role === "supervisor"; }
  /* isAdmin = مشرف (عام أو قسم): له تبويبات الإدارة، لكن بياناته مقصورة على أقسامه إن كان مشرف قسم */
  function isAdmin() { return ME && (ME.role === "admin" || ME.role === "supervisor"); }
  function mySections() {
    if (isSuper()) return Object.keys(U.SECTIONS);
    if (isSupervisor()) return (Array.isArray(ME.scope) ? ME.scope : String(ME.scope || "").split(",")).filter(function (x) { return U.SECTIONS[x]; });
    return [];
  }
  function sectionText(scope) {
    var list = Array.isArray(scope) ? scope : String(scope || "").split(",");
    return list.filter(function (x) { return U.SECTIONS[x]; }).map(function (x) { return U.SECTIONS[x]; }).join("، ") || "—";
  }
  function roleText(u) {
    return u.role === "admin" ? "مشرف عام" : u.role === "supervisor" ? "مشرف قسم: " + sectionText(u.scope) : "معلم";
  }
  function perms() {
    if (isAdmin()) {
      var grades = isSuper() ? Object.keys(U.GRADE_SUBJECTS)
        : mySections().reduce(function (acc, sec) { return acc.concat(U.SECTION_GRADES[sec]); }, []);
      var all = []; grades.forEach(function (g) { U.GRADE_SUBJECTS[g].forEach(function (s) { all.push(g + ":" + s); }); }); return all;
    }
    return String(ME.perms || "").split(",").filter(Boolean);
  }
  function myGrades() { var o = []; perms().forEach(function (p) { var g = p.split(":")[0]; if (o.indexOf(g) < 0) o.push(g); }); return o; }
  function mySubjects(g) { return perms().filter(function (p) { return p.indexOf(g + ":") === 0; }).map(function (p) { return p.split(":")[1]; }); }
  function permText(p) {
    if (p === "*") return "جميع الصفوف والمواد";
    var byG = {};
    String(p || "").split(",").filter(Boolean).forEach(function (x) { var a = x.split(":"); (byG[a[0]] = byG[a[0]] || []).push(U.SUBJECTS[a[1]] || a[1]); });
    return Object.keys(byG).map(function (g) { return U.GRADE_SHORT[g] + ": " + byG[g].join("، "); }).join(" | ") || "—";
  }
  function userPermText(u) {
    if (u.role === "admin") return "جميع الأقسام والصفوف والمواد";
    if (u.role === "supervisor") return "مشرف قسم: " + sectionText(u.scope);
    return permText(u.perms);
  }
  /* إسناد الاختبارات المركزية الصريح: قسم:صف:مادة[:فصل]، بلا فصل = كل
     الفصول، والصريح يحكم وحده ثلاثيه فيقيّد معلم نافس بفصوله. */
  var CENTRAL_SECTIONS = { "national-boys": "القسم العربي بنين", "national-girls": "القسم العربي بنات",
    "intl-boys": "القسم العالمي بنين", "intl-girls": "القسم العالمي بنات" };
  /* أسماء كتالوج المواد الموحّد (v29.18) لعرض الإسناد؛ مصفوفة المركزية
     هنا لموادها الأربع، والإسناد الكامل بكل المواد من المنصة التعليمية */
  var CENTRAL_SUBJECTS = { arabic: "لغتي", math: "رياضيات", science: "علوم", english: "إنجليزي",
    islamic: "دراسات إسلامية", social: "دراسات اجتماعية", digital: "تقنية رقمية",
    computing: "Computing", "global-perspectives": "Global Perspectives",
    "life-skills": "مهارات حياتية", art: "تربية فنية", pe: "تربية بدنية" };
  var CENTRAL_MATRIX_SUBJECTS = ["arabic", "math", "science", "english"];
  var CENTRAL_GRADES = { 1: "أول ابتدائي", 2: "ثاني ابتدائي", 3: "ثالث ابتدائي", 4: "رابع ابتدائي",
    5: "خامس ابتدائي", 6: "سادس ابتدائي", 7: "أول متوسط", 8: "ثاني متوسط", 9: "ثالث متوسط" };
  function centralPermList(u) {
    return (Array.isArray(u.centralPerms) ? u.centralPerms : String(u.centralPerms || "").split(",")).filter(Boolean);
  }
  function centralPermText(u) {
    if (u.role !== "teacher") return "";
    var list = centralPermList(u);
    if (!list.length) return "من صلاحيات نافس الحالية";
    var bySec = {};
    list.forEach(function (x) { var a = x.split(":");
      (bySec[a[0]] = bySec[a[0]] || []).push((CENTRAL_GRADES[a[1]] || a[1]) + " " +
        (CENTRAL_SUBJECTS[a[2]] || a[2]) + (a[3] ? " فصل " + a[3] : " كل الفصول")); });
    return Object.keys(bySec).map(function (sec) {
      return (CENTRAL_SECTIONS[sec] || sec) + ": " + bySec[sec].join("، ");
    }).join(" | ");
  }
  /* توزيع فصول المركزية لكل قسم وصف: من الخادم (محفوظ + فصول الطلاب)،
     وقبل نشر خادم v29.13 يُشتق من قائمة الطلاب حتى لا تتعطل اللوحة. */
  function centralClassesOf(sec, g) {
    var d = cache.centralClasses || {};
    var slot = d[sec] && d[sec][g];
    return slot ? (slot.classes || []).map(function (c) { return c.cls; }) : [];
  }
  function loadCentralClasses() {
    if (cache.centralClasses) return Promise.resolve(cache.centralClasses);
    return api("centralClasses").then(function (r) {
      cache.centralClasses = r.classes || {}; return cache.centralClasses;
    }).catch(function () {
      return getStudents().then(function (rows) {
        var d = {};
        (rows || []).forEach(function (x) {
          var m = String(x.grade || "").match(/^(ig|g)(\d{1,2})(f?)$/);
          if (!m) return;
          var sec = (m[1] === "ig" ? "intl-" : "national-") + (m[3] ? "girls" : "boys");
          d[sec] = d[sec] || {};
          var slot = d[sec][+m[2]] || (d[sec][+m[2]] = { classes: [], noClass: 0, total: 0 });
          slot.total++;
          if (!x.cls) { slot.noClass++; return; }
          var f = slot.classes.filter(function (c) { return c.cls === String(x.cls); })[0];
          if (f) f.count++; else slot.classes.push({ cls: String(x.cls), count: 1 });
        });
        cache.centralClasses = d; return d;
      }).catch(function () { cache.centralClasses = {}; return {}; });
    });
  }
  function centralDistPanel() {
    var secs = mySections().filter(function (sec) { return CENTRAL_SECTIONS[sec]; });
    if (!secs.length) return "";
    return '<div class="panel" style="margin:14px 0"><h3 style="margin:0 0 6px">🏫 فصول الطلاب</h3>' +
      '<p class="muted">الفصول من قاعدة بيانات الطلاب نفسها. اربط الطلاب الحاليين بفصولهم من شاشة واحدة بسيطة، ' +
      'ثم أسند كل معلم لفصوله من تعديل حسابه أسفل.</p>' +
      '<a class="btn btn-primary" href="#/classes">فتح توزيع الفصول</a></div>';
  }
  function wireCentralDist(el) { }
  function grade(id) { return NAFS.grades.find(function (g) { return g.id === id; }) || NAFS.grades.find(function (g) { return g.id === U.dataGrade(id); }); }
  function getStudents(force) {
    if (cache.students && !force && Date.now() - cache.studentsAt < 60000) return Promise.resolve(cache.students);
    return api("listStudents").then(function (d) { cache.students = d; cache.studentsAt = Date.now(); return d; });
  }
  function getResults(force) {
    if (cache.results && !force && Date.now() - cache.resultsAt < 30000) return Promise.resolve(cache.results);
    return api("results").then(function (d) { cache.results = d; cache.resultsAt = Date.now(); return d; });
  }
  /* مفاتيح قسم لتحليل الأسئلة: من الخادم بجلسة المعلم فقط، وتُحفظ في ذاكرة الجلسة */
  function getKeys(gradeId, modelId, subjectId) {
    cache.keys = cache.keys || {};
    var k = gradeId + ":" + modelId + ":" + subjectId;
    if (cache.keys[k]) return Promise.resolve(cache.keys[k]);
    return api("getKeys", { grade: gradeId, model: modelId, section: subjectId }).then(function (d) {
      cache.keys[k] = d.keys;
      return d.keys;
    });
  }
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = XLSX_URL;
      s.onload = function () { res(window.XLSX); };
      s.onerror = function () { rej(new Error("تعذر تحميل مكتبة إكسل. تحقق من الإنترنت.")); };
      document.head.appendChild(s);
    });
  }
  function opt(v, t, sel) { return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? " selected" : "") + ">" + esc(t) + "</option>"; }
  /* قائمة صفوف مجمّعة بالأقسام (نافس ثم كانجارو) حتى لا تنهار الواجهة مع ٥٢ صفًا */
  function gradeOptions(list, sel) {
    return Object.keys(U.SECTIONS).map(function (sec) {
      var gs = U.SECTION_GRADES[sec].filter(function (g) { return list.indexOf(g) >= 0; });
      if (!gs.length) return "";
      return '<optgroup label="' + esc(U.SECTIONS[sec]) + '">' + gs.map(function (g) { return opt(g, U.GRADES[g], sel); }).join("") + "</optgroup>";
    }).join("");
  }
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { U.toast("تم النسخ"); }, function () {
      var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); U.toast("تم النسخ"); } catch (e) { } t.remove();
    });
  }
  function download(name, rows) {
    if (U.lang() === "en") {
      name = U.trAdminText(name);
      rows = rows.map(function (r, i) {
        return i === 0 ? r.map(function (c) { return U.trAdminText(c); }) : r;
      });
    }
    loadXLSX().then(function (X) {
      var ws = X.utils.aoa_to_sheet(rows); ws["!dir"] = U.lang() === "en" ? "ltr" : "rtl";
      var wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: U.lang() !== "en" }] };
      X.utils.book_append_sheet(wb, ws, U.lang() === "en" ? "Data" : "البيانات");
      X.writeFile(wb, name + ".xlsx");
    }).catch(function () {
      var csv = "\ufeff" + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = name + ".csv"; a.click();
    });
  }

  /* ---------- الدخول ---------- */
  function renderLogin() {
    document.body.classList.remove("has-dash");
    app.innerHTML = '<div style="text-align:end;max-width:620px;margin:10px auto 0">' + U.langToggle() + "</div><div id=\"loginHost\"></div>";
    app = document.getElementById("loginHost");
    U.unifiedLoginForm(app, {
      onStaff: function (d) {
        if (U.adminLangFor(d.user) !== U.lang()) { location.hash = "#/" + (d.user.role === "teacher" ? "reports" : "home"); location.reload(); return; }
        TOKEN = d.token; ME = d.user;
        location.hash = "#/" + (isAdmin() ? "home" : "reports"); route();
        var bar = document.querySelector(".auth-top"); if (bar) bar.remove();
        U.renderAuthBar();
      }
    });
  }

  /* ---------- الهيكل ---------- */
  var TABS = [
    { id: "home", t: "الرئيسية", i: "🏠", admin: true },
    { id: "reports", t: "التقارير", i: "📊" },
    { id: "intervention", t: "خطة التدخل", i: "🧭" },
    { id: "students", t: "الطلاب", i: "👥" },
    { id: "classes", t: "توزيع الفصول", i: "🏫", admin: true },
    { id: "teachers", t: "المعلمون", i: "🧑‍🏫", admin: true },
    { id: "exams", t: "إعداد الاختبارات", i: "⚙️", admin: true },
    { id: "bank", t: "بنك الأسئلة", i: "📚" },
    { id: "keys", t: "مراجعة المفاتيح", i: "🔑" },
    { id: "print", t: "طباعة الاختبار", i: "🖨" },
    { id: "links", t: "روابط الطلاب", i: "🔗" },
    { id: "account", t: "حسابي", i: "👤" }
  ];
  function shell(tab, html) {
    document.body.classList.add("has-dash");
    document.body.classList.remove("printing-exam");
    var tabs = TABS.filter(function (t) { return !t.admin || isAdmin(); }).map(function (t) {
      return '<a href="#/' + t.id + '" class="' + (t.id === tab ? "on" : "") + '"><span>' + t.i + "</span>" + t.t + "</a>";
    }).join("");
    app.innerHTML = '<div class="dash"><aside class="dnav"><div class="dme"><b>' + esc(ME.name || ME.username) + "</b><small>" + esc(roleText(ME)) + "</small>" +
      (isSupervisor() ? '<span class="scope-badge">أقسامك: ' + esc(sectionText(ME.scope)) + "</span>" : "") + "</div>" + tabs +
      U.langToggle() + U.digitsToggle("admin") + '<button class="dout" id="logout">↩ تسجيل الخروج</button></aside><section class="dmain" id="dmain">' + html + "</section></div>";
    $("#logout").onclick = function () { logout(); };
    return $("#dmain");
  }
  function loading(tab) { return shell(tab, '<div class="panel muted">⏳ جارٍ التحميل…</div>'); }

  /* ---------- الرئيسية (المشرف) ---------- */
  function renderHome() {
    var el = loading("home");
    Promise.all([getStudents(), getResults(), api("getExamConfigs"), api("listUsers")]).then(function (r) {
      var st = r[0], res = r[1], cfg = r[2], users = r[3];
      cache.configs = cfg; cache.users = users;
      var _prevSec = "";
      var lowPart = [], noExamSet = [];
      var cards = myGrades().map(function (g) {
        var _sec = U.gradeSection(g), _head = "";
        if (_sec !== _prevSec) { _prevSec = _sec; _head = '<h2 class="section-title" style="grid-column:1/-1">' + esc(U.SECTIONS[_sec] || "") + "</h2>"; }
        var n = st.filter(function (s) { return s.grade === g; }).length;
        var c = cfg[g] || {}, gm = grade(g), m = c.model && gm.models.find(function (x) { return x.id === c.model; });
        var effModel = c.source === "bank" ? (c.bankId ? "bank-" + c.bankId : "bank") : c.model;
        var tested = {}; res.forEach(function (x) { if (x.grade === g && x.model === effModel && x.type === "اختبار") tested[x.id] = 1; });
        var nt = Object.keys(tested).length;
        if (c.open && n > 0 && nt / n < 0.5) lowPart.push({ g: g, nt: nt, n: n });
        if (!c.open && n > 0 && c.source !== "bank" && !m) noExamSet.push(g);
        return _head + '<div class="kcard"><h3>' + U.GRADES[g] + "</h3><div class=\"kline\"><span>الطلاب</span><b>" + ar(n) + "</b></div>" +
          '<div class="kline"><span>الاختبار</span><b>' + (c.source === "bank" ? esc(c.title || "اختبار مولّد من بنك الأسئلة") : m ? esc(c.title || m.title) : "لم يُحدَّد") + "</b></div>" +
          '<div class="kline"><span>الحالة</span><b class="' + (c.open ? "st-open" : "st-closed") + '">' + (c.open ? "● مفتوح" : "○ مغلق") + "</b></div>" +
          '<div class="kline"><span>أدّوا الاختبار</span><b>' + ar(nt) + " من " + ar(n) + "</b></div>" +
          '<div class="bar"><span style="width:' + (n ? Math.round(nt / n * 100) : 0) + '%"></span></div></div>';
      }).join("");
      var last = res.slice(-8).reverse().map(function (x) {
        return "<tr><td>" + esc(x.name) + "</td><td>" + U.GRADE_SHORT[x.grade] + "</td><td>" + (U.SUBJECTS[x.subject] || x.subject) + "</td><td>" + ar(x.score) + "/" + ar(x.total) + '</td><td><span class="level ' + U.levelOf(x.pct).cls + ' sm">' + x.level + "</span></td><td>" + ar(x.date) + "</td></tr>";
      }).join("");
      var noPinIds = {}; st.forEach(function (s) { if (!s.hasPin) noPinIds[s.id] = 1; });
      var noPin = Object.keys(noPinIds).length;
      var uniqueStudents = {}; st.forEach(function (s) { uniqueStudents[s.id] = 1; });
      var nUnique = Object.keys(uniqueStudents).length;
      /* ---- v27: مؤشرات من نفس بيانات اللوحة، مقصورة على نطاق المستخدم ---- */
      var scopeGrades = myGrades(), scopeSet = {};
      scopeGrades.forEach(function (g) { scopeSet[g] = 1; });
      var examRes = res.filter(function (x) { return (x.type === "اختبار" || !x.type) && scopeSet[x.grade]; });
      var testedIds = {}; examRes.forEach(function (x) { testedIds[x.id] = 1; });
      var nTested = Object.keys(testedIds).length;
      var partPct = nUnique ? Math.round(nTested / nUnique * 100) : 0;
      var avgPct = examRes.length ? Math.round(examRes.reduce(function (a, x) { return a + (+x.pct || 0); }, 0) / examRes.length) : 0;
      var openGrades = scopeGrades.filter(function (g) { return cfg[g] && cfg[g].open; }).length;
      var pinPct = nUnique ? Math.round((nUnique - noPin) / nUnique * 100) : 0;
      var lvAll = { "متقدم": 0, "متمكن": 0, "بحاجة إلى دعم": 0 };
      examRes.forEach(function (x) { lvAll[U.levelOf(+x.pct || 0).t]++; });
      var secRows = mySections().map(function (sec) {
        var gs = U.SECTION_GRADES[sec].filter(function (g) { return scopeSet[g]; });
        var regs = st.filter(function (s) { return gs.indexOf(s.grade) >= 0; });
        var uq = {}; regs.forEach(function (s) { uq[s.id] = 1; });
        var sres = examRes.filter(function (x) { return gs.indexOf(x.grade) >= 0; });
        var tu = {}; sres.forEach(function (x) { tu[x.id] = 1; });
        var nu = Object.keys(uq).length, nt2 = Object.keys(tu).length;
        var av = sres.length ? Math.round(sres.reduce(function (a, x) { return a + (+x.pct || 0); }, 0) / sres.length) : null;
        var op = gs.filter(function (g) { return cfg[g] && cfg[g].open; }).length;
        return "<tr><td>" + esc(U.SECTIONS[sec]) + "</td><td>" + ar(regs.length) + "</td><td>" + ar(nu) + "</td><td>" +
          ar(nt2) + (nu ? ' <span class="muted">(' + ar(Math.round(nt2 / nu * 100)) + "٪)</span>" : "") + "</td><td>" +
          (av === null ? "—" : ar(av) + "٪") + "</td><td>" + ar(op) + " / " + ar(gs.length) + "</td></tr>";
      }).join("");
      var subjAgg = {};
      examRes.forEach(function (x) {
        var a = subjAgg[x.subject] || (subjAgg[x.subject] = { n: 0, sum: 0, ok: 0, uq: {} });
        a.n++; a.sum += (+x.pct || 0); if ((+x.pct || 0) >= 65) a.ok++; a.uq[x.id] = 1;
      });
      var subjRows = Object.keys(subjAgg).sort().map(function (s) {
        var a = subjAgg[s];
        return "<tr><td>" + esc(U.SUBJECTS[s] || s) + "</td><td>" + ar(a.n) + "</td><td>" + ar(Object.keys(a.uq).length) +
          "</td><td>" + ar(Math.round(a.sum / a.n)) + "٪</td><td>" + ar(Math.round(a.ok / a.n * 100)) + "٪</td></tr>";
      }).join("");
      var krItems = keyReviewItems(), krState = krLoad();
      var krDone = krItems.filter(function (it) { return (krState[it.key] || {}).status === "done"; }).length;
      var krFix = krItems.filter(function (it) { return (krState[it.key] || {}).status === "fix"; }).length;
      var alerts = [];
      /* v28: تنبيه خطة التدخل — طلاب آخر محاولاتهم في نطاقك دون ٦٥٪ */
      var _lastByStu = {};
      examRes.forEach(function (x) { _lastByStu[x.grade + ":" + x.subject + ":" + x.id] = x; });
      var _weakIds = {};
      Object.keys(_lastByStu).forEach(function (k) { var x = _lastByStu[k]; if ((+x.pct || 0) < 65) _weakIds[x.id] = 1; });
      var _weakN = Object.keys(_weakIds).length;
      if (_weakN) alerts.push("🧭 " + ar(_weakN) + ' طالبًا بحاجة إلى دعم في نتائج الاختبارات — <a href="#/intervention">افتح خطة التدخل التلقائية</a>');
      lowPart.forEach(function (x) {
        alerts.push("⚠ " + esc(U.GRADE_SHORT[x.g] || x.g) + ": مشاركة منخفضة في اختبار مفتوح (" + ar(x.nt) + " من " + ar(x.n) + ') — <a href="#/reports">التقارير</a>');
      });
      noExamSet.forEach(function (g) {
        alerts.push("ℹ " + esc(U.GRADE_SHORT[g] || g) + ': لم يُحدَّد اختبار لهذا الصف بعد وفيه طلاب مسجلون — <a href="#/exams">إعداد الاختبارات</a>');
      });
      if (krItems.length && krDone < krItems.length)
        alerts.push("🔑 مراجعة مفاتيح الإجابة: اكتملت " + ar(krDone) + " من " + ar(krItems.length) + " بندًا في نطاقك" +
          (krFix ? "، و" + ar(krFix) + " تحتاج تصحيحًا" : "") + ' — <a href="#/keys">افتح قائمة المراجعة</a>');
      var metricsHTML =
        '<h2 class="section-title">📈 مؤشرات المنصة</h2>' +
        '<div class="kpis">' +
        '<div class="kpi"><small>الطلاب المسجلون</small><b>' + ar(nUnique) + "</b><span>" + ar(st.length) + " تسجيلًا</span></div>" +
        '<div class="kpi"><small>المعلمون</small><b>' + ar(users.filter(function (u) { return u.role === "teacher"; }).length) + "</b></div>" +
        '<div class="kpi"><small>نتائج مسجلة</small><b>' + ar(res.length) + "</b><span>" + ar(examRes.length) + " محاولات الاختبار</span></div>" +
        '<div class="kpi"><small>نسبة المشاركة في الاختبارات</small><b>' + ar(partPct) + "٪</b><span>" + ar(nTested) + " أدّوا اختبارًا واحدًا على الأقل</span></div>" +
        '<div class="kpi"><small>متوسط نتائج الاختبارات</small><b>' + (examRes.length ? ar(avgPct) + "٪" : "—") + "</b><span>" + (examRes.length ? U.levelOf(avgPct).t : "") + "</span></div>" +
        '<div class="kpi"><small>اختبارات مفتوحة الآن</small><b>' + ar(openGrades) + "</b><span>من " + ar(scopeGrades.length) + " من صفوف نطاقك</span></div>" +
        '<div class="kpi"><small>تغطية الأرقام السرية</small><b>' + ar(pinPct) + "٪</b><span>" + ar(nUnique - noPin) + " لديهم رقم سري مفعّل</span></div>" +
        "</div>" +
        '<div class="panel" style="margin-top:14px"><h2 class="ptitle">🔔 يحتاج انتباهك</h2>' +
        (alerts.length ? '<ul class="alert-list">' + alerts.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ul>"
                       : '<p class="muted">✔ لا تنبيهات حاليًا في نطاقك.</p>') + "</div>" +
        (secRows ? '<div class="panel" style="margin-top:14px"><h2 class="ptitle">مؤشرات الأقسام</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>القسم</th><th>التسجيلات</th><th>الطلاب المسجلون</th><th>أدّوا الاختبار (المشاركة)</th><th>المتوسط</th><th>اختبارات مفتوحة الآن</th></tr></thead><tbody>' + secRows + "</tbody></table></div></div>" : "") +
        (subjRows ? '<div class="panel" style="margin-top:14px"><h2 class="ptitle">مؤشرات المواد</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>المادة</th><th>المحاولات</th><th>الطلاب</th><th>متوسط النسبة</th><th>متمكن فأعلى</th></tr></thead><tbody>' + subjRows + "</tbody></table></div></div>" : "") +
        (examRes.length ? '<div class="panel" style="margin-top:14px"><h2 class="ptitle">توزيع نتائج الاختبارات على المستويات</h2><p class="muted small">كل محاولات الاختبار المسجلة في نطاقك</p><div class="stack" role="img" aria-label="توزيع المستويات">' +
          [["متقدم", "l1"], ["متمكن", "l2"], ["بحاجة إلى دعم", "l3"]].map(function (p) {
            var n = lvAll[p[0]], w = examRes.length ? n / examRes.length * 100 : 0;
            return '<span class="seg ' + p[1] + '" style="flex:' + n + '" title="' + p[0] + ": " + ar(n) + " (" + ar(Math.round(w)) + '٪)">' + (w >= 12 ? ar(n) : "") + "</span>";
          }).join("") + '</div><div class="legend">' +
          [["متقدم", "l1"], ["متمكن", "l2"], ["بحاجة إلى دعم", "l3"]].map(function (p) {
            return '<span><i class="sw ' + p[1] + '"></i>' + p[0] + ": <b>" + ar(lvAll[p[0]]) + "</b> · " + ar(Math.round(lvAll[p[0]] / examRes.length * 100)) + "٪</span>";
          }).join("") + "</div></div>" : "");
      el.innerHTML = '<h1 class="dtitle">' + (isSupervisor() ? "لوحة مشرف القسم" : "لوحة المشرف") + "</h1>" +
        (isSupervisor() ? '<p class="muted">أقسامك: <b>' + esc(sectionText(ME.scope)) + "</b> — تظهر لك بياناتها فقط.</p>" : "") +
        (noPin ? '<div class="notice bad" style="margin:12px 0">⚠ يوجد <b>' + ar(noPin) + '</b> طالبًا بلا رقم سري في نطاقك، والرقم السري إلزامي فلن يستطيعوا الدخول. <a href="#/students">اذهب إلى الطلاب لتوليد أرقامهم السرية</a>.</div>' : "") +
        metricsHTML +
        cards +
        '<div class="panel"><h2 class="ptitle">آخر النتائج</h2>' + (last ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الطالب</th><th>الصف</th><th>المادة</th><th>الدرجة</th><th>المستوى</th><th>التاريخ</th></tr></thead><tbody>' + last + "</tbody></table></div>" : '<p class="muted">لا توجد نتائج بعد.</p>') + "</div>" +
        '<div class="quick"><a class="btn btn-primary" href="#/students">➕ إضافة طلاب</a><a class="btn btn-light" href="#/teachers">➕ إضافة حساب</a><a class="btn btn-light" href="#/exams">⚙️ فتح أو إغلاق اختبار</a><a class="btn btn-light" href="#/reports">📊 التقارير</a><a class="btn btn-light" href="#/intervention">🧭 خطة التدخل</a><a class="btn btn-light" href="#/keys">🔑 مراجعة المفاتيح</a><a class="btn btn-light" href="showcase.html">🏫 صفحة عرض المنصة</a></div>';
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }

  /* ---------- التقارير ---------- */
  var RF = { grade: "", subject: "", model: "", modelTitle: "", cls: "", mode: "last", year: "" };
  function renderReports() {
    var el = loading("reports");
    Promise.all([getStudents(), getResults()]).then(function (r) {
      var st = r[0], res = r[1].filter(function (x) { return x.type === "اختبار" || !x.type; });
      var gs = myGrades();
      if (!gs.length) { el.innerHTML = '<div class="panel">لم تُحدَّد لك صفوف أو مواد بعد. تواصل مع مشرف المنصة.</div>'; return; }
      if (gs.indexOf(RF.grade) < 0) RF.grade = gs[0];
      var subs = mySubjects(RF.grade);
      if (subs.indexOf(RF.subject) < 0) RF.subject = subs[0];
      var years = {}; res.forEach(function (x) { if (x.year) years[x.year] = 1; });
      var yearList = Object.keys(years).sort().reverse();
      if (!RF.year && yearList.length) RF.year = yearList[0];
      var base = res.filter(function (x) { return x.grade === RF.grade && x.subject === RF.subject && (RF.year === "all" || !RF.year || x.year === RF.year); });
      var models = {}; base.forEach(function (x) { models[x.model] = x.modelTitle || x.model; });
      var mids = Object.keys(models);
      if (mids.indexOf(RF.model) < 0) RF.model = mids.length ? mids[mids.length - 1] : "";
      RF.modelTitle = models[RF.model] || "";
      var rows = base.filter(function (x) { return x.model === RF.model; });
      var classes = {}; st.forEach(function (s) { if (s.grade === RF.grade && s.cls) classes[s.cls] = 1; });
      rows.forEach(function (x) { if (x.cls) classes[x.cls] = 1; });
      var clsList = Object.keys(classes).sort();
      if (RF.cls && clsList.indexOf(RF.cls) < 0) RF.cls = "";
      if (RF.cls) rows = rows.filter(function (x) { return x.cls === RF.cls; });
      // آخر محاولة أو أفضل محاولة لكل طالب
      var byStu = {};
      rows.forEach(function (x) {
        var k = x.id || x.name, p = byStu[k];
        if (!p || (RF.mode === "best" ? x.pct > p.pct : true)) byStu[k] = x;
      });
      var list = Object.keys(byStu).map(function (k) { return byStu[k]; });
      var enrolled = st.filter(function (s) { return s.grade === RF.grade && (!RF.cls || s.cls === RF.cls); });
      var testedIds = {}; list.forEach(function (x) { testedIds[x.id] = 1; });
      var missing = enrolled.filter(function (s) { return !testedIds[s.id]; });

      var filters = '<div class="filters panel">' +
        '<div class="field"><label>الصف</label><select id="fg">' + gradeOptions(gs, RF.grade) + "</select></div>" +
        '<div class="field"><label>المادة</label><select id="fs">' + subs.map(function (s) { return opt(s, U.SUBJECTS[s], RF.subject); }).join("") + "</select></div>" +
        '<div class="field"><label>الاختبار</label><select id="fm">' + (mids.length ? mids.map(function (m) { return opt(m, models[m], RF.model); }).join("") : opt("", "لا توجد نتائج", "")) + "</select></div>" +
        '<div class="field"><label>الفصل</label><select id="fc">' + opt("", "جميع الفصول", RF.cls) + clsList.map(function (c) { return opt(c, ar(c), RF.cls); }).join("") + "</select></div>" +
        '<div class="field"><label>العام الدراسي</label><select id="fyear">' + yearList.map(function (y) { return opt(y, ar(y), RF.year); }).join("") + opt("all", "كل الأعوام", RF.year) + "</select></div>" +
        '<div class="field"><label>عند تكرار المحاولة</label><select id="fmode">' + opt("last", "آخر محاولة", RF.mode) + opt("best", "أفضل محاولة", RF.mode) + "</select></div>" +
        '<button class="btn btn-light" id="refresh" title="جلب أحدث النتائج من الجدول">⟳ تحديث</button></div>';

      var reportTools = '<div class="report-tools no-print"><button type="button" class="btn btn-primary" id="printReport">🖨 طباعة التقرير</button>' +
        '<button type="button" class="btn btn-light" id="printReportWindow">فتح التقرير في نافذة طباعة</button>' +
        '<span class="muted small">من نافذة الطباعة اختر الطابعة، أو «حفظ كـ PDF / Save as PDF» لحفظ التقرير ملفًا. إن لم تفتح الطباعة هنا استعمل زر نافذة الطباعة.</span></div>';
      var title = '<h1 class="dtitle">التقرير العام – ' + U.SUBJECTS[RF.subject] + " · " + U.GRADES[RF.grade] + (RF.cls ? " · الفصل " + ar(RF.cls) : "") + "</h1>";
      if (!list.length) {
        el.innerHTML = title + reportTools + filters + '<div class="panel empty-state"><p>لا توجد نتائج لهذا الاختيار بعد.</p></div>' + missingHTML(missing);
        bindFilters(); bindReportTools(); return;
      }
      var avg = Math.round(list.reduce(function (a, x) { return a + x.pct; }, 0) / list.length);
      var lv = { "متقدم": 0, "متمكن": 0, "بحاجة إلى دعم": 0 };
      list.forEach(function (x) { lv[U.levelOf(x.pct).t]++; });
      var maxP = Math.max.apply(null, list.map(function (x) { return x.pct; })), minP = Math.min.apply(null, list.map(function (x) { return x.pct; }));
      var avgMin = Math.round(list.reduce(function (a, x) { return a + (x.minutes || 0); }, 0) / list.length);

      var kpis = '<div class="kpis">' +
        '<div class="kpi"><small>أدّوا الاختبار</small><b>' + ar(list.length) + "</b><span>من " + ar(enrolled.length) + " طالبًا مسجلًا</span></div>" +
        '<div class="kpi"><small>متوسط النسبة</small><b>' + ar(avg) + "٪</b><span>" + U.levelOf(avg).t + "</span></div>" +
        '<div class="kpi"><small>أعلى / أدنى</small><b>' + ar(maxP) + "٪ / " + ar(minP) + "٪</b></div>" +
        '<div class="kpi"><small>متوسط الزمن</small><b>' + ar(avgMin) + "</b><span>دقيقة</span></div></div>";

      var dist = '<div class="panel"><h2 class="ptitle">توزيع الطلاب على المستويات</h2><div class="stack" role="img" aria-label="توزيع المستويات">' +
        [["متقدم", "l1"], ["متمكن", "l2"], ["بحاجة إلى دعم", "l3"]].map(function (p) {
          var n = lv[p[0]];
          var w = n / list.length * 100;
          return '<span class="seg ' + p[1] + '" style="flex:' + n + '" title="' + p[0] + ": " + ar(n) + " طالب (" + ar(Math.round(w)) + '٪)">' + (w >= 12 ? ar(n) : "") + "</span>";
        }).join("") + '</div><div class="legend">' +
        [["متقدم", "l1", "٨٥٪ فأعلى"], ["متمكن", "l2", "٦٥–٨٤٪"], ["بحاجة إلى دعم", "l3", "أقل من ٦٥٪"]].map(function (p) {
          return '<span><i class="sw ' + p[1] + '"></i>' + p[0] + " (" + p[2] + "): <b>" + ar(lv[p[0]]) + "</b> · " + ar(Math.round(lv[p[0]] / list.length * 100)) + "٪</span>";
        }).join("") + "</div></div>";

      // مقارنة الفصول
      var byCls = {};
      list.forEach(function (x) { var c = x.cls || "—"; (byCls[c] = byCls[c] || []).push(x); });
      var clsRows = Object.keys(byCls).sort().map(function (c) {
        var a = byCls[c], av = Math.round(a.reduce(function (s, x) { return s + x.pct; }, 0) / a.length);
        var cnt = function (t) { return a.filter(function (x) { return U.levelOf(x.pct).t === t; }).length; };
        return "<tr><td>" + ar(c) + "</td><td>" + ar(a.length) + '</td><td><div class="hbar"><span style="width:' + av + '%"></span><b>' + ar(av) + "٪</b></div></td><td>" + ar(cnt("متقدم")) + "</td><td>" + ar(cnt("متمكن")) + "</td><td>" + ar(cnt("بحاجة إلى دعم")) + "</td></tr>";
      }).join("");
      var clsHTML = Object.keys(byCls).length > 1 || RF.cls === "" ? '<div class="panel"><h2 class="ptitle">مقارنة الفصول</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الفصل</th><th>عدد الطلاب</th><th>متوسط النسبة</th><th>متقدم</th><th>متمكن</th><th>بحاجة إلى دعم</th></tr></thead><tbody>' + clsRows + "</tbody></table></div></div>" : "";

      var drawReport = function (keysStr, bankQs) {
        el.innerHTML = title + reportTools + filters + kpis + dist + clsHTML + itemAnalysis(list, keysStr, bankQs) + studentsTable(list) + missingHTML(missing);
        bindFilters();
        bindReportTools();
        bindStudentsTable(list);
      };
      if (RF.model === "bank" || String(RF.model).indexOf("bank-") === 0)
        api("listBank").then(function (bank) { drawReport(null, bank); }, function () { drawReport(null, []); });
      else getKeys(RF.grade, RF.model, RF.subject).then(drawReport, function () { drawReport(null); });
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });


    function reportFileName() {
      return "تقرير " + U.SUBJECTS[RF.subject] + " - " + U.GRADES[RF.grade] + (RF.cls ? " - فصل " + RF.cls : "");
    }
    function buildReportNode() {
      var node = document.createElement("div");
      node.className = "print-report";
      /* عنوان النموذج محفوظ في RF عند رسم التقرير؛ لا تعتمد على متغيرات داخل وعد التحميل */
      node.innerHTML = '<div class="print-head"><img src="emblem.jpg" alt=""><div style="text-align:center"><b>مدارس أجيال الحديثة الأهلية</b><br>' +
        esc(reportFileName()) + '<br><small>' + esc(RF.modelTitle || "") + " · " + ar(new Date().toLocaleDateString("en-GB")) + '</small></div>' +
        '<div style="text-align:left">فاتن للحلول البرمجية<br><small>إدارة: المهندسة فاتن السعيد البيلي</small></div></div>';
      Array.prototype.forEach.call(el.children, function (child) {
        if (child.classList.contains("filters") || child.classList.contains("report-tools") || child.classList.contains("dtitle")) return;
        node.appendChild(child.cloneNode(true));
      });
      node.querySelectorAll("button, input, select, textarea, .no-print").forEach(function (n) { n.remove(); });
      node.querySelectorAll("[hidden]").forEach(function (n) { n.removeAttribute("hidden"); });
      node.querySelectorAll("details").forEach(function (n) { n.setAttribute("open", ""); });
      return node;
    }
    /* بديل عند فشل طباعة الصفحة نفسها (جوال/متصفح داخل واتساب): نافذة مستقلة بالتقرير فقط */
    function openReportPrintWindow(node) {
      var w = null;
      try { w = window.open("", "_blank"); } catch (e) { w = null; }
      if (!w || !w.document) return false;
      var clone = node.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll("img"), function (im) {
        try { im.src = new URL(im.getAttribute("src") || "", location.href).href; } catch (e) { }
      });
      var cssUrl, fontUrl = "https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap";
      try { cssUrl = new URL("style.css?v=28", location.href).href; } catch (e) { cssUrl = "style.css?v=28"; }
      var html = '<!DOCTYPE html><html lang="' + U.lang() + '" dir="' + (U.lang() === "en" ? "ltr" : "rtl") + '"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(reportFileName()) + '</title>' +
        '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
        '<link href="' + fontUrl + '" rel="stylesheet"><link rel="stylesheet" href="' + cssUrl + '">' +
        '<style>body{background:#fff;margin:24px}#printRoot{display:block!important}' +
        '#printRoot .print-head{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #f2b705;padding-bottom:8px;margin-bottom:12px}' +
        '#printRoot .print-head img{width:60px}#printRoot .panel{box-shadow:none;border:1px solid #ddd;margin-bottom:12px}' +
        '#printRoot .tbl-wrap{overflow:visible}#printRoot .tbl{width:100%}' +
        '@media print{body{margin:0}body.printing-report>*:not(#printRoot){display:none!important}body.printing-report #printRoot{display:block!important}}</style></head>' +
        '<body class="printing-report"><div id="printRoot"></div>' +
        '<script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},350);});<\/script></body></html>';
      try {
        w.document.open();
        w.document.write(html);
        w.document.close();
        var host = w.document.getElementById("printRoot");
        if (!host) return false;
        host.appendChild(w.document.importNode(clone, true));
        try { w.focus(); } catch (e) { }
        return true;
      } catch (e) {
        try { w.close(); } catch (e2) { }
        return false;
      }
    }
    var printingReport = false;
    function printReport(useWindow) {
      if (printingReport) return;
      printingReport = true;
      var btn = $("#printReport"), btnW = $("#printReportWindow");
      var setBusy = function (on) { [btn, btnW].forEach(function (b) { if (b) b.disabled = !!on; }); };
      setBusy(true);
      var node;
      try {
        node = buildReportNode();
      } catch (e) {
        printingReport = false; setBusy(false);
        U.toast("تعذّر تجهيز التقرير للطباعة، حدّث الصفحة وحاول مرة أخرى", true);
        return;
      }
      if (useWindow) {
        var opened = openReportPrintWindow(node);
        printingReport = false; setBusy(false);
        if (!opened) U.toast("المتصفح حجب نافذة الطباعة؛ اسمح بالنوافذ المنبثقة لهذا الموقع أو افتح الرابط في كروم", true);
        return;
      }
      var oldTitle = document.title;
      var stale = document.getElementById("printRoot");
      if (stale) stale.remove();
      var root = document.createElement("div");
      root.id = "printRoot";
      root.appendChild(node);
      document.body.appendChild(root);
      document.body.classList.add("printing-report");
      document.title = reportFileName();
      var cleaned = false;
      var cleanup = function () {
        if (cleaned) return;
        cleaned = true;
        printingReport = false;
        setBusy(false);
        document.body.classList.remove("printing-report");
        document.title = oldTitle;
        if (root.parentNode) root.remove();
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      var fallback = function () {
        var opened = openReportPrintWindow(node);
        cleanup();
        if (!opened) U.toast("تعذّر فتح الطباعة؛ اسمح بالنوافذ المنبثقة أو اضغط Ctrl+P", true);
      };
      var go = function () {
        if (typeof window.print !== "function") { fallback(); return; }
        try { window.print(); } catch (e) { fallback(); return; }
        /* بعض المتصفحات لا تطلق afterprint؛ نظّف بعد مهلة آمنة حتى لا يبقى الزر معطّلًا */
        setTimeout(cleanup, 30000);
      };
      var imgs = Array.prototype.slice.call(root.querySelectorAll("img"));
      var waits = imgs.map(function (im) {
        return im.complete ? Promise.resolve() : new Promise(function (r) { im.onload = im.onerror = r; setTimeout(r, 800); });
      });
      if (document.fonts && document.fonts.ready) waits.push(Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 800); })]));
      Promise.all(waits).then(function () { requestAnimationFrame(function () { requestAnimationFrame(go); }); }, go);
    }
    function bindReportTools() {
      var pb = $("#printReport");
      if (pb) pb.onclick = function () { printReport(false); };
      var pw = $("#printReportWindow");
      if (pw) pw.onclick = function () { printReport(true); };
    }
    function bindFilters() {
      $("#fg").onchange = function () { RF.grade = this.value; RF.subject = ""; RF.model = ""; RF.cls = ""; renderReports(); };
      $("#fs").onchange = function () { RF.subject = this.value; RF.model = ""; renderReports(); };
      $("#fm").onchange = function () { RF.model = this.value; renderReports(); };
      $("#fc").onchange = function () { RF.cls = this.value; renderReports(); };
      $("#fmode").onchange = function () { RF.mode = this.value; renderReports(); };
      if ($("#fyear")) $("#fyear").onchange = function () { RF.year = this.value; RF.model = ""; renderReports(); };
      $("#refresh").onclick = function () { cache.results = null; cache.students = null; renderReports(); };
      if ($("#exportMissing")) $("#exportMissing").onclick = function () {
        download("لم يختبروا", [["رقم الطالب", "اسم الطالب", "الفصل"]].concat(missingList.map(function (s) { return [s.id, s.name, s.cls]; })));
      };
    }
  }
  var missingList = [];
  function missingHTML(missing) {
    missingList = missing;
    if (!missing.length) return "";
    return '<details class="panel"><summary><b>طلاب لم يؤدوا الاختبار (' + ar(missing.length) + ")</b></summary>" +
      '<div class="chips">' + missing.map(function (s) { return '<span class="pill">' + esc(s.name) + (s.cls ? " · " + ar(s.cls) : "") + "</span>"; }).join("") + "</div>" +
      '<button class="btn btn-light btn-sm" id="exportMissing">⬇ تصدير القائمة</button></details>';
  }

  /* تحليل الأسئلة: نسبة الإجابة الصحيحة لكل سؤال، والمهارات */
  function itemAnalysis(list, keysStr, bankQs) {
    if (RF.model === "bank" || String(RF.model).indexOf("bank-") === 0) {
      var byId = {};
      (bankQs || []).forEach(function (q) { byId[q.id] = q; });
      var agg = {};
      list.forEach(function (x) {
        var ids = String(x.qids || "").split(",").filter(Boolean);
        ids.forEach(function (qid, i) {
          var q = byId[qid]; if (!q) return;
          var st = agg[qid] || (agg[qid] = { q: q, n: 0, ok: 0, wrong: {} });
          var c = (x.answers || "").charAt(i); if (!c) return;
          st.n++;
          var a = "ABCDE".indexOf(c);
          if (a === q.a) st.ok++; else if (a >= 0) st.wrong[a] = (st.wrong[a] || 0) + 1;
        });
      });
      var bstats = Object.keys(agg).map(function (qid) {
        var st = agg[qid];
        var w = Object.keys(st.wrong).sort(function (a, b) { return st.wrong[b] - st.wrong[a]; })[0];
        return { q: st.q, n: st.n, ok: st.ok, p: st.n ? Math.round(st.ok / st.n * 100) : 0,
          wrong: w !== undefined ? +w : null, wn: w !== undefined ? st.wrong[w] : 0 };
      }).filter(function (x) { return x.n; });
      if (!bstats.length) return '<div class="panel"><h2 class="ptitle">تحليل الأسئلة</h2><p class="muted">لا توجد بيانات أسئلة بنك مرتبطة بهذه النتائج بعد.</p></div>';
      var bskills = {};
      bstats.forEach(function (x) {
        if (!x.q.skill) return;
        var k = x.q.skill; bskills[k] = bskills[k] || { ok: 0, n: 0 };
        bskills[k].ok += x.ok; bskills[k].n += x.n;
      });
      var bskillHTML = Object.keys(bskills).length ? '<h3 class="subt">إتقان المهارات</h3><div class="skills">' + Object.keys(bskills).map(function (k) {
        var pp = bskills[k].n ? Math.round(bskills[k].ok / bskills[k].n * 100) : 0;
        return '<div class="skill"><span>' + esc(k) + '</span><div class="hbar ' + U.levelOf(pp).cls + '"><span style="width:' + pp + '%"></span><b>' + ar(pp) + "٪</b></div></div>";
      }).join("") + "</div>" : "";
      var bstrip = function (h) { return String(h).replace(/<[^>]+>/g, " ").replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g, "$1/$2").replace(/\s+/g, " ").trim(); };
      var brows = bstats.slice().sort(function (a, b) { return a.p - b.p; }).map(function (x, i) {
        return '<tr><td>' + ar(i + 1) + '</td><td class="qtxt' + (U.isIntl(RF.grade) ? " digits-lat" : "") + '">' + esc(bstrip(x.q.t).slice(0, 110)) +
          (x.q.skill ? '<small class="muted"> · ' + esc(x.q.skill) + "</small>" : "") +
          '<small class="muted"> · أجاب عنه ' + ar(x.n) + " طالبًا</small>" +
          '</td><td><div class="hbar ' + U.levelOf(x.p).cls + '"><span style="width:' + x.p + '%"></span><b>' + ar(x.p) + "٪</b></div></td><td>" +
          (x.wrong !== null ? "(" + U.LETTERS[x.wrong] + ") " + ar(x.wn) + " طالب" : "—") + "</td></tr>";
      });
      return '<div class="panel"><h2 class="ptitle">تحليل أسئلة بنك الأسئلة</h2>' + bskillHTML +
        '<h3 class="subt">الأسئلة مرتبة من الأصعب إلى الأسهل</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>رقم</th><th>السؤال</th><th>أجاب إجابة صحيحة</th><th>أكثر خيار خاطئ</th></tr></thead><tbody>' +
        brows.slice(0, 10).join("") + '</tbody><tbody class="more" hidden>' + brows.slice(10).join("") + "</tbody></table></div>" +
        (brows.length > 10 ? '<button class="btn btn-light btn-sm" onclick="var t=this.previousElementSibling.querySelector(\'.more\');t.hidden=!t.hidden;this.textContent=t.hidden?\'عرض جميع الأسئلة\':\'عرض أقل\'">عرض جميع الأسئلة</button>' : "") + "</div>";
    }
    var gm = grade(RF.grade), m = gm && gm.models.find(function (x) { return x.id === RF.model; });
    var sec = m && m.sections.find(function (s) { return s.id === RF.subject; });
    if (!sec) return "";
    if (!keysStr) return '<div class="panel"><h2 class="ptitle">تحليل الأسئلة</h2><p class="muted">تعذّر جلب مفتاح الإجابة من الخادم لتحليل الأسئلة. حدّث الصفحة أو راجع مشرف المنصة.</p></div>';
    var qs = sec.questions;
    var stats = qs.map(function (q, i) {
      var ok = 0, n = 0, wrong = {};
      list.forEach(function (x) {
        var c = (x.answers || "").charAt(i); if (!c) return;
        n++; var a = "ABCDE".indexOf(c);
        if (a === "ABCDE".indexOf(keysStr.charAt(i))) ok++; else if (a >= 0) wrong[a] = (wrong[a] || 0) + 1;
      });
      var w = Object.keys(wrong).sort(function (a, b) { return wrong[b] - wrong[a]; })[0];
      return { i: i, q: q, n: n, p: n ? Math.round(ok / n * 100) : 0, wrong: w !== undefined ? +w : null, wn: w !== undefined ? wrong[w] : 0 };
    }).filter(function (s) { return s.n; });
    if (!stats.length) return "";
    var skills = {};
    stats.forEach(function (s) { if (s.q.skill) { var k = s.q.skill; skills[k] = skills[k] || { ok: 0, n: 0 }; skills[k].ok += s.p * s.n / 100; skills[k].n += s.n; } });
    var skillHTML = Object.keys(skills).length ? '<h3 class="subt">إتقان المهارات</h3><div class="skills">' + Object.keys(skills).map(function (k) {
      var p = Math.round(skills[k].ok / skills[k].n * 100);
      return '<div class="skill"><span>' + esc(k) + '</span><div class="hbar ' + U.levelOf(p).cls + '"><span style="width:' + p + '%"></span><b>' + ar(p) + "٪</b></div></div>";
    }).join("") + "</div>" : "";
    var hard = stats.slice().sort(function (a, b) { return a.p - b.p; });
    var strip = function (h) { return String(h).replace(/<[^>]+>/g, " ").replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g, "$1/$2").replace(/\s+/g, " ").trim(); };
    var rowsAll = hard.map(function (s) {
      return '<tr><td>' + ar(s.i + 1) + '</td><td class="qtxt' + (U.isIntl(RF.grade) ? " digits-lat" : "") + '">' + esc(strip(s.q.t).slice(0, 110)) + (s.q.skill ? '<small class="muted"> · ' + esc(s.q.skill) + "</small>" : "") +
        '</td><td><div class="hbar ' + U.levelOf(s.p).cls + '"><span style="width:' + s.p + '%"></span><b>' + ar(s.p) + "٪</b></div></td><td>" +
        (s.wrong !== null ? "(" + U.LETTERS[s.wrong] + ") " + ar(s.wn) + " طالب" : "—") + "</td></tr>";
    });
    return '<div class="panel"><h2 class="ptitle">تحليل الأسئلة</h2>' + skillHTML +
      '<h3 class="subt">الأسئلة مرتبة من الأصعب إلى الأسهل</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>رقم</th><th>السؤال</th><th>أجاب إجابة صحيحة</th><th>أكثر خيار خاطئ</th></tr></thead><tbody>' +
      rowsAll.slice(0, 10).join("") + '</tbody><tbody class="more" hidden>' + rowsAll.slice(10).join("") + "</tbody></table></div>" +
      (rowsAll.length > 10 ? '<button class="btn btn-light btn-sm" onclick="var t=this.previousElementSibling.querySelector(\'.more\');t.hidden=!t.hidden;this.textContent=t.hidden?\'عرض جميع الأسئلة\':\'عرض أقل\'">عرض جميع الأسئلة</button>' : "") + "</div>";
  }

  var sortBy = { k: "pct", d: -1 };
  function studentsTable(list) {
    return '<div class="panel"><div class="ptitle-row"><h2 class="ptitle">نتائج الطلاب</h2><span><input id="tsearch" class="inp" placeholder="بحث بالاسم أو الرقم"> <button class="btn btn-light btn-sm" id="exportRes">⬇ تصدير إكسل</button> <button class="btn btn-light btn-sm" onclick="window.print()">🖨 طباعة</button></span></div>' +
      '<div class="tbl-wrap"><table class="tbl" id="restbl"><thead><tr><th data-k="name">الطالب</th><th data-k="cls">الفصل</th><th data-k="score">الدرجة</th><th data-k="pct">النسبة</th><th data-k="pct">المستوى</th><th data-k="minutes">الزمن</th><th data-k="date">التاريخ</th>' + (isAdmin() ? "<th></th>" : "") + "</tr></thead><tbody></tbody></table></div></div>";
  }
  function bindStudentsTable(list) {
    var tb = $("#restbl tbody"), q = "";
    function draw() {
      var a = list.filter(function (x) { return !q || (x.name + " " + x.id).indexOf(q) >= 0; }).sort(function (x, y) {
        var A = x[sortBy.k], B = y[sortBy.k]; return (A > B ? 1 : A < B ? -1 : 0) * sortBy.d;
      });
      tb.innerHTML = a.map(function (x) {
        return "<tr><td><b>" + esc(x.name) + '</b><br><small class="muted no-digits" dir="ltr">' + esc(x.id) + "</small></td><td>" + ar(x.cls || "—") + "</td><td>" + ar(x.score) + "/" + ar(x.total) + "</td><td>" + ar(x.pct) + '٪</td><td><span class="level sm ' + U.levelOf(x.pct).cls + '">' + U.levelOf(x.pct).t + "</span></td><td>" + ar(Math.round(x.minutes)) + (U.lang() === "en" ? " min" : " د") + "</td><td>" + ar(x.date) + "</td>" +
          (isAdmin() ? '<td><button class="btn btn-light btn-xs" data-del="' + esc(x.attempt) + '" title="حذف المحاولة ليتمكن الطالب من إعادة الاختبار">↺ سماح بالإعادة</button></td>' : "") + "</tr>";
      }).join("");
      $all("[data-del]", tb).forEach(function (b) {
        b.onclick = function () {
          U.modal("حذف المحاولة", "ستُحذف نتيجة هذه المحاولة (لجميع مواد الاختبار) من الجدول، ويستطيع الطالب إعادة الاختبار. هل تريد المتابعة؟", [
            { t: "إلغاء" }, { t: "حذف", cls: "btn-primary", fn: function () { api("deleteResults", { attempts: [b.dataset.del] }).then(function () { cache.results = null; U.toast("تم الحذف"); renderReports(); }).catch(fail); } }]);
        };
      });
    }
    $("#tsearch").oninput = function () { q = U.latin(this.value.trim()); draw(); };
    $all("#restbl th[data-k]").forEach(function (th) { th.onclick = function () { var k = th.dataset.k; sortBy = { k: k, d: sortBy.k === k ? -sortBy.d : (k === "name" || k === "cls" ? 1 : -1) }; draw(); }; });
    $("#exportRes").onclick = function () {
      download("نتائج " + U.SUBJECTS[RF.subject] + " - " + U.GRADES[RF.grade], [["رقم الطالب", "اسم الطالب", "الفصل", "الدرجة", "من", "النسبة", "المستوى", "الزمن (دقيقة)", "التاريخ"]].concat(list.map(function (x) {
        return [x.id, x.name, x.cls, x.score, x.total, x.pct, U.levelOf(x.pct).t, x.minutes, x.date];
      })));
    };
    draw();
  }

  /* ---------- الطلاب ---------- */
  var SF = { grade: "", cls: "", q: "" };
  function renderStudents() {
    var el = loading("students");
    getStudents().then(function (st) {
      var gs = myGrades();
      if (SF.grade && gs.indexOf(SF.grade) < 0) { SF.grade = ""; SF.cls = ""; }
      var list = st.filter(function (s) { return (!SF.grade || s.grade === SF.grade) &&
        (!SF.cls || (SF.cls === "__none" ? !s.cls : s.cls === SF.cls)) &&
        (!SF.q || (s.name + " " + s.id).indexOf(SF.q) >= 0); });
      var classes = {}; st.forEach(function (s) { if ((!SF.grade || s.grade === SF.grade) && s.cls) classes[s.cls] = 1; });
      var counts = gs.map(function (g) { return '<span class="pill">' + U.GRADE_SHORT[g] + ": <b>" + ar(st.filter(function (s) { return s.grade === g; }).length) + "</b></span>"; }).join("");
      var noPinSet = {}; st.forEach(function (s) { if (!s.hasPin) noPinSet[s.id] = 1; });
      var noPinAll = Object.keys(noPinSet).length;
      el.innerHTML = '<h1 class="dtitle">الطلاب</h1>' +
        (isAdmin() ? '<div class="add-ways"><button class="way" id="addOne"><span>➕</span><b>إضافة طالب</b><small>من خلال المنصة</small></button><button class="way" id="addFile"><span>📄</span><b>رفع ملف إكسل</b><small>xlsx أو csv</small></button><button class="way" id="addPaste"><span>📋</span><b>نسخ ولصق</b><small>من إكسل أو جوجل شيت</small></button>' + '<button class="way" id="rolloverBtn"><span>🎓</span><b>ترقية الطلاب للعام القادم</b><small>Year rollover · نافس وكانجارو تلقائيًا</small></button>' + (isSuper() ? '<button class="way" id="addSheet"><span>🟩</span><b>داخل جدول جوجل</b><small>الكتابة في ورقة «الطلاب»</small></button>' : "") + "</div>" : "") +
        '<div class="panel"><div class="ptitle-row"><div class="chips">' + counts + '</div><span>' + (isAdmin() ? '<button class="btn btn-primary btn-sm" id="genpins">🔑 توليد أرقام سرية للمعروضين</button> ' : "") + '<button class="btn btn-light btn-sm" id="srefresh">⟳ تحديث</button> <button class="btn btn-light btn-sm" id="sexport">⬇ تصدير</button></span></div>' +
        (isAdmin() && noPinAll ? '<div class="notice bad" style="margin:10px 0">⚠ يوجد <b>' + ar(noPinAll) + '</b> طالبًا بلا رقم سري في نطاقك' + (isSupervisor() ? " (أقسامك فقط)" : "") + '، والرقم السري إلزامي لكل طالب فلن يستطيعوا دخول الاختبار أو التدريب قبل تفعيله. <button class="btn btn-primary btn-sm" id="genallpins">🔑 توليد أرقام سرية لكل من ليس له رقم</button></div>' : "") +
        (isAdmin() && !noPinAll && st.length ? '<div class="notice ok" style="margin:10px 0">✔ كل الطلاب في نطاقك لديهم رقم سري مفعّل.</div>' : "") +
        (isAdmin() ? '<p class="muted small">الرقم السري (٤ أرقام) إلزامي لكل طالب: لا يدخل الاختبار ولا التدريب إلا برقمه ورقمه السري، ولا يمكن إلغاؤه (يُعاد تعيينه برقم جديد عند الحاجة). اطبع قائمة الأرقام أو صدّرها فور توليدها لأنها لا تظهر مرة أخرى، ووزّعها على الطلاب بطاقات.</p>' : "") +
        '<div class="filters"><div class="field"><label>الصف</label><select id="sg">' + opt("", "جميع الصفوف", SF.grade) + gradeOptions(gs, SF.grade) + "</select></div>" +
        '<div class="field"><label>الفصل</label><select id="sc">' + opt("", "جميع الفصول", SF.cls) + opt("__none", "⚠ بلا فصل", SF.cls) + Object.keys(classes).sort().map(function (c) { return opt(c, ar(c), SF.cls); }).join("") + "</select></div>" +
        '<div class="field grow"><label>بحث</label><input id="sq" class="inp" value="' + esc(SF.q) + '" placeholder="الاسم أو الرقم"></div></div>' +
        '<p class="muted small">المعروض: ' + ar(list.length) + " تسجيلًا (الطالب المسجل في نافس وكانجارو يظهر بسطر لكل قسم، برقم ورقم سري واحد)</p>" +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + (isAdmin() ? '<th><input type="checkbox" id="sall" aria-label="تحديد الكل"></th>' : "") + "<th>رقم الطالب</th><th>اسم الطالب</th><th>الصف</th><th>الفصل</th><th>جوال ولي الأمر</th><th>الرقم السري</th>" + (isAdmin() ? "<th></th>" : "") + "</tr></thead><tbody>" +
        list.slice(0, 500).map(function (s) {
          var badges = (s.enrollments && s.enrollments.length > 1)
            ? '<br>' + s.enrollments.map(function (e) { return '<span class="pill">' + (U.GRADE_SHORT[e.grade] || esc(e.grade)) + "</span>"; }).join(" ")
            : "";
          return "<tr>" + (isAdmin() ? '<td><input type="checkbox" class="schk" value="' + esc(s.id) + "|" + esc(s.grade) + '"></td>' : "") + "<td class=\"no-digits\" dir=\"ltr\">" + esc(s.id) + "</td><td>" + esc(s.name) + "</td><td>" + (U.GRADE_SHORT[s.grade] || esc(s.grade)) + badges + "</td><td>" + ar(esc(s.cls)) + "</td><td dir=\"ltr\">" + esc(s.phone) + "</td><td>" + (s.hasPin ? "🔒 مفعّل" : '<span class="form-error">⚠ بلا رقم سري</span>') + "</td>" +
            (isAdmin() ? '<td style="white-space:nowrap"><button class="btn btn-light btn-xs" data-edit="' + esc(s.id) + "|" + esc(s.grade) + '">تعديل</button> <button class="btn btn-light btn-xs" data-pin="' + esc(s.id) + '" title="إنشاء/إعادة تعيين الرقم السري">🔑</button>' + "</td>" : "") + "</tr>";
        }).join("") + "</tbody></table></div>" + (list.length > 500 ? '<p class="muted small">يُعرض أول ٥٠٠ طالب، استخدم البحث أو التصفية.</p>' : "") +
        (isAdmin() ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:10px">' +
          '<div class="field"><label>فصل الطلاب المحددين</label><input id="bulkCls" placeholder="مثال: 1 أو أ (جديد أو قائم)"></div>' +
          '<button class="btn btn-primary btn-sm" id="bulkClsBtn" disabled>🏫 إسناد المحددين لهذا الفصل</button>' +
          '<button class="btn btn-light btn-sm danger" id="sdel" disabled>🗑 حذف التسجيلات المحددة</button></div>' : "") + "</div>";
      $("#sg").onchange = function () { SF.grade = this.value; SF.cls = ""; renderStudents(); };
      $("#sc").onchange = function () { SF.cls = this.value; renderStudents(); };
      var t; $("#sq").oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { SF.q = U.latin(v.trim()); renderStudents(); setTimeout(function () { var i = $("#sq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 350); };
      $("#srefresh").onclick = function () { cache.students = null; renderStudents(); };
      $("#sexport").onclick = function () { download("الطلاب", [["رقم الطالب", "اسم الطالب", "الصف", "الفصل", "جوال ولي الأمر"]].concat(list.map(function (s) { return [s.id, s.name, U.GRADES[s.grade] || s.grade, s.cls, s.phone]; }))); };
      if (!isAdmin()) return;
      $("#addOne").onclick = function () { studentForm(null); };
      if ($("#rolloverBtn")) $("#rolloverBtn").onclick = rolloverWizard;
      $("#addFile").onclick = importFile;
      $("#addPaste").onclick = importPaste;
      if ($("#addSheet")) $("#addSheet").onclick = function () {
        U.modal("إضافة الطلاب داخل جدول Google مباشرة", "<p>افتح جدول بيانات المنصة في Google Drive، ثم ورقة <b>«الطلاب»</b>، واكتب أو الصق البيانات بدءًا من الصف الثاني بهذا الترتيب:</p>" +
          '<table class="tbl mini"><tr><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr><tr><td>رقم الطالب</td><td>اسم الطالب</td><td>الصف</td><td>الفصل</td><td>جوال ولي الأمر</td></tr></table>' +
          "<p>في عمود الصف يكفي أن تكتب: ثالث ابتدائي أو سادس أو ثالث متوسط (أو ٣ / ٦ / ٩) للبنين، وأضف كلمة «بنات» للبنات (مثال: ثالث ابتدائي بنات). وللقسم العالمي اكتب: ثالث عالمي أو ثالث عالمي بنات (أو Grade 3 International Girls / ig3f، وهكذا). ولقسم كانجارو (صفوف ٣–١٢) أضف كلمة «كانجارو»: مثال ثالث ابتدائي كانجارو بنات، خامس ابتدائي كانجارو عالمي بنين، Grade 5 Kangaroo International Boys.</p><p>بعد اللصق يُستحسن اختيار <b>منصة نافس ← تنسيق ورقة الطلاب بعد اللصق</b> من قائمة الجدول، ثم اضغط «تحديث» هنا.</p>");
      };
      function selIds() { return $all(".schk:checked").map(function (c) { return c.value; }); }
      function selItems() { return selIds().map(function (v) { var a = v.split("|"); return { id: a[0], grade: a[1] }; }); }
      $all(".schk").concat($("#sall") ? [$("#sall")] : []).forEach(function (c) { c.onchange = function () { if (c.id === "sall") $all(".schk").forEach(function (x) { x.checked = c.checked; }); $("#sdel").disabled = !selIds().length; $("#bulkClsBtn").disabled = !selIds().length; }; });
      $("#bulkClsBtn").onclick = function () {
        var cls = U.latin($("#bulkCls").value.trim());
        if (!cls) { U.toast("اكتب اسم الفصل أولًا", true); return; }
        var items = selItems(), btn = this; busy(btn, true);
        api("assignStudentClass", { items: items, cls: cls }).then(function (r) {
          cache.students = null; cache.centralClasses = r.classes || null;
          U.toast("تم إسناد " + ar(r.updated) + " طالبًا لفصل " + cls +
            (r.skipped ? " (تُخطي " + ar(r.skipped) + " خارج النطاق)" : ""));
          renderStudents();
        }).catch(function (e) { busy(btn, false); fail(e); });
      };
      $("#sdel").onclick = function () {
        var items = selItems();
        U.modal("حذف التسجيلات", "سيُحذف " + ar(items.length) + " تسجيلًا من الأقسام المحددة فقط. الطالب المسجل في قسم آخر (نافس/كانجارو) يبقى مسجلًا فيه برقمه ورقمه السري، ولا تُحذف هويته إلا إذا لم يبقَ له أي تسجيل. تبقى النتائج السابقة في الجدول. هل أنت متأكد؟", [{ t: "إلغاء" }, { t: "حذف التسجيلات", cls: "btn-primary", fn: function () {
          api("deleteStudents", { items: items }).then(function (r) { cache.students = null; U.toast("تم حذف " + ar(r.deletedEnrollments || r.deleted) + " تسجيلًا" + (r.deletedStudents ? " و" + ar(r.deletedStudents) + " طالبًا بلا تسجيلات" : "")); renderStudents(); }).catch(fail);
        } }]);
      };
      $all("[data-edit]").forEach(function (b) { b.onclick = function () { var a = b.dataset.edit.split("|"); studentForm(st.find(function (s) { return s.id === a[0] && s.grade === a[1]; })); }; });
      function showPins(pins, title) {
        var rows = pins.map(function (p) { return "<tr><td class=\"no-digits\" dir=\"ltr\">" + esc(p.id) + "</td><td>" + esc(p.name) + "</td><td>" + (U.GRADE_SHORT[p.grade] || "") + "</td><td>" + ar(esc(p.cls)) + '</td><td><b class="no-digits" dir="ltr">' + esc(p.pin) + "</b></td></tr>"; }).join("");
        U.modal(title, '<p class="form-error">تظهر الأرقام السرية مرة واحدة فقط لأنها تُحفظ مشفّرة. اطبع القائمة أو صدّرها الآن.</p>' +
          '<div class="tbl-wrap" style="max-height:340px"><table class="tbl mini"><thead><tr><th>رقم الطالب</th><th>الاسم</th><th>الصف</th><th>الفصل</th><th>الرقم السري</th></tr></thead><tbody>' + rows + "</tbody></table></div>",
          [{ t: "🖨 طباعة", fn: function () {
              var w = window.open("", "_blank");
              w.document.write('<html dir="' + (U.lang() === "en" ? "ltr" : "rtl") + '" lang="' + U.lang() + '"><head><meta charset="utf-8"><title>الأرقام السرية للطلاب</title><style>body{font-family:sans-serif}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px;text-align:right}</style></head><body><h2>الأرقام السرية للطلاب – منصة نافس</h2><table><thead><tr><th>رقم الطالب</th><th>الاسم</th><th>الصف</th><th>الفصل</th><th>الرقم السري</th></tr></thead><tbody>' + rows + "</tbody></table></body></html>");
              w.document.close(); w.focus(); w.print();
              return false;
            } },
           { t: "⬇ تصدير إكسل", fn: function () { download("الأرقام السرية للطلاب", [["رقم الطالب", "اسم الطالب", "الصف", "الفصل", "الرقم السري"]].concat(pins.map(function (p) { return [p.id, p.name, U.GRADES[p.grade] || p.grade, p.cls, p.pin]; }))); return false; } },
           { t: "تم", cls: "btn-primary" }], { wide: true, sticky: true });
      }
      if ($("#genpins")) $("#genpins").onclick = function () {
        if (!list.length) { U.toast("لا يوجد طلاب معروضون", true); return; }
        var uniqList = {}; list.forEach(function (x) { uniqList[x.id] = 1; });
        U.modal("توليد أرقام سرية", "<p>سيُولَّد رقم سري جديد (٤ أرقام) لـ <b>" + ar(Object.keys(uniqList).length) + "</b> طالبًا معروضًا الآن (رقم واحد لكل طالب مهما تعددت تسجيلاته)، ويحل محل أي رقم سابق لمن كان له رقم.</p>" +
          '<label class="check"><input type="checkbox" id="pin_missing" checked> فقط من ليس لهم رقم سري بعد</label>',
          [{ t: "إلغاء" }, { t: "توليد", cls: "btn-primary", fn: function (back) {
            var onlyMissing = $("#pin_missing", back).checked;
            var btn = $(".actions .btn-primary", back); busy(btn, true, "جارٍ التوليد…");
            api("generatePins", { ids: list.map(function (x) { return x.id; }), onlyMissing: onlyMissing }).then(function (r) {
              back.remove(); cache.students = null;
              if (!r.pins.length) { U.toast("كل المعروضين لهم أرقام سرية بالفعل"); renderStudents(); return; }
              showPins(r.pins, "الأرقام السرية الجديدة (" + ar(r.pins.length) + ")");
              renderStudents();
            }).catch(function (e) { busy(btn, false); fail(e); });
            return false;
          } }]);
      };
      $all("[data-pin]").forEach(function (b) { b.onclick = function () {
        api("resetPin", { id: b.dataset.pin }).then(function (r) { cache.students = null; showPins([r], "الرقم السري للطالب"); renderStudents(); }).catch(fail);
      }; });
      if ($("#genallpins")) $("#genallpins").onclick = function () {
        U.modal("توليد أرقام سرية لكل من ليس له رقم", "<p>سيُولَّد رقم سري (٤ أرقام) لـ <b>" + ar(noPinAll) + "</b> طالبًا بلا رقم سري في نطاقك" + (isSupervisor() ? " (أقسامك فقط)" : " (كل الأقسام)") + "، دون المساس بأرقام من لديهم رقم بالفعل.</p><p class=\"form-error\">تظهر الأرقام مرة واحدة فقط، فاطبع القائمة أو صدّرها فور ظهورها ووزّعها بطاقات على الطلاب.</p>",
          [{ t: "إلغاء" }, { t: "توليد للجميع", cls: "btn-primary", fn: function (back) {
            var btn = $(".actions .btn-primary", back); busy(btn, true, "جارٍ التوليد…");
            api("generatePins", { onlyMissing: true }).then(function (r) {
              back.remove(); cache.students = null;
              if (!r.pins.length) { U.toast("كل الطلاب لديهم أرقام سرية بالفعل"); renderStudents(); return; }
              showPins(r.pins, "الأرقام السرية الجديدة (" + ar(r.pins.length) + ")");
              renderStudents();
            }).catch(function (e) { busy(btn, false); fail(e); });
            return false;
          } }]);
      };
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }


  /* ---------- ترقية الطلاب للعام القادم (v21) ---------- */
  function rolloverWizard() {
    api("rolloverStatus").then(function (st) {
      var secs = st.sections || [];
      var secChecks = secs.map(function (sec) {
        return '<label class="check"><input type="checkbox" class="ro-sec" value="' + esc(sec) + '" checked> ' + esc(U.SECTIONS[sec] || sec) + "</label>";
      }).join("");
      var nextYear = String((parseInt(st.currentYear, 10) || new Date().getFullYear()) + 1);
      U.modal("🎓 ترقية الطلاب للعام القادم / Student year rollover",
        '<p class="muted">يُرقّى كل طالب لصفه الأعلى بنفس رقمه ورقمه السري. كانجارو لكل طالب نشط (٣–١٢)، ونافس فقط لصفوف ٣ و٦ و٩: من يغادرها يخرج من نافس تلقائيًا ومن يدخلها يظهر فيها تلقائيًا. الصف ١٢ يصبح خريجًا مؤرشفًا، وتُغلق الاختبارات المفتوحة للعام الجديد، وتبقى النتائج السابقة محفوظة بعامها.</p>' +
        (st.lastRollover ? '<p class="notice">آخر ترقية منفذة: من ' + ar(st.lastRollover.fromYear) + " إلى " + ar(st.lastRollover.toYear) + " (" + ar(st.lastRollover.date) + '). <button class="btn btn-light btn-sm" id="roUndo">↩ التراجع عن آخر ترقية</button></p>' : "") +
        '<div class="form-grid"><div class="field"><label>العام الحالي</label><input id="ro_from" value="' + esc(st.currentYear) + '"></div>' +
        '<div class="field"><label>العام القادم</label><input id="ro_to" value="' + esc(nextYear) + '"></div></div>' +
        '<div class="field"><label>الأقسام</label><div class="chips">' + secChecks + "</div></div>" +
        '<div class="field"><label>طلاب باقون للإعادة (أرقامهم، سطر لكل طالب) — اختياري</label><textarea id="ro_hold" rows="2" placeholder="1100000001"></textarea></div>' +
        '<div class="field"><label>طلاب منقولون/مغادرون للأرشفة (أرقامهم) — اختياري</label><textarea id="ro_arch" rows="2"></textarea></div>' +
        '<p class="muted small">الطلاب المنقولون إلى المدرسة يُضافون بعد الترقية بالاستيراد المعتاد.</p><div id="ro_preview"></div>',
        [{ t: "إغلاق" }, { t: "👁 معاينة الترقية", cls: "btn-primary", fn: function (back) {
          var data = roData(back);
          var btn = $(".actions .btn-primary", back); busy(btn, true, "جارٍ الحساب…");
          api("rolloverPreview", data).then(function (pv) {
            busy(btn, false);
            var c = pv.counts;
            var tr = Object.keys(c.transitions).sort().map(function (k) {
              return "<tr><td>" + ar(k) + "</td><td>" + ar(c.transitions[k]) + "</td></tr>";
            }).join("");
            $("#ro_preview", back).innerHTML =
              '<div class="kpis"><div class="kpi"><small>إجمالي الطلاب</small><b>' + ar(c.total) + '</b></div>' +
              '<div class="kpi"><small>يُرقَّون</small><b>' + ar(c.promoted) + '</b></div>' +
              '<div class="kpi"><small>باقون للإعادة</small><b>' + ar(c.held) + '</b></div>' +
              '<div class="kpi"><small>خريجون</small><b>' + ar(c.graduates) + '</b></div>' +
              '<div class="kpi"><small>في كانجارو</small><b>' + ar(c.kangaroo) + '</b></div></div>' +
              '<p>نافس: باقون <b>' + ar(c.nafsStaying) + '</b> · داخلون جدد <b>' + ar(c.nafsEntering) + '</b> · خارجون <b>' + ar(c.nafsExiting) + "</b></p>" +
              '<div class="tbl-wrap"><table class="tbl mini"><thead><tr><th>من صف ← إلى</th><th>العدد</th></tr></thead><tbody>' + tr + "</tbody></table></div>" +
              (pv.openExams.length ? '<p class="form-error">⚠ اختبارات مفتوحة حاليًا ستُغلق عند التنفيذ: ' + esc(pv.openExams.join("، ")) + "</p>" : "") +
              (pv.exceptionCount ? '<p class="form-error">⚠ استثناءات للمراجعة (' + ar(pv.exceptionCount) + "): " +
                pv.exceptions.map(function (x) { return esc(x.name) + " (" + esc(x.reason) + ")"; }).join("؛ ") + "</p>" : "") +
              (pv.alreadyDone ? '<p class="form-error">⚠ ترقية عام ' + ar(pv.toYear) + " منفذة من قبل ولا يمكن تنفيذها مرتين.</p>" : "") +
              (st.canExecute && !pv.alreadyDone
                ? '<div class="field"><label>لتنفيذ الترقية اكتب كلمة «ترقية» (تُحفظ نسخة احتياطية تلقائيًا قبل التنفيذ وتُنزَّل لجهازك)</label><input id="ro_confirm" placeholder="ترقية"></div>' +
                  '<button class="btn btn-primary" id="ro_exec">🎓 تنفيذ الترقية إلى عام ' + ar(pv.toYear) + "</button>"
                : '<p class="muted">التنفيذ للمشرف العام فقط؛ هذه معاينة داخل نطاقك.</p>');
            var ex = $("#ro_exec", back);
            if (ex) ex.onclick = function () {
              var d2 = roData(back); d2.confirm = $("#ro_confirm", back).value.trim();
              ex.disabled = true; ex.textContent = "جارٍ التنفيذ…";
              api("rolloverExecute", d2).then(function (r) {
                /* تنزيل النسخة الاحتياطية JSON + إكسل التسجيلات */
                var blob = new Blob([JSON.stringify(r.backup, null, 1)], { type: "application/json" });
                var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
                a.download = "نسخة-قبل-الترقية-" + r.backup.toYear + ".json"; a.click();
                download("تسجيلات قبل الترقية " + r.backup.toYear,
                  [["رقم الطالب", "اسم الطالب", "رمز الصف", "الفصل"]].concat(
                    r.backup.enrollments.map(function (e) {
                      var stu = r.backup.students.filter(function (x) { return x.id === e.id; })[0] || {};
                      return [e.id, stu.name || "", e.grade, e.cls];
                    })));
                cache.students = null; cache.results = null;
                back.remove(); U.toast(r.message); renderStudents();
              }).catch(function (e) { ex.disabled = false; fail(e); });
            };
          }).catch(function (e) { busy(btn, false); fail(e); });
          return false;
        } }], { wide: true, sticky: true });
      function roData(back) {
        var ids = function (sel) { return $(sel, back).value.split(/[\s,،;]+/).map(function (x) { return U.latin(x.trim()); }).filter(Boolean); };
        return { fromYear: U.latin($("#ro_from", back).value.trim()), toYear: U.latin($("#ro_to", back).value.trim()),
          sections: $all(".ro-sec:checked", back).map(function (c) { return c.value; }),
          holdIds: ids("#ro_hold"), archiveIds: ids("#ro_arch") };
      }
      setTimeout(function () {
        var undo = document.getElementById("roUndo");
        if (undo) undo.onclick = function () {
          U.modal("التراجع عن آخر ترقية", '<p>ستُستعاد التسجيلات وإعدادات الاختبار كما كانت قبل الترقية. اكتب كلمة «تراجع» للتأكيد.</p><div class="field"><input id="ro_undo_confirm" placeholder="تراجع"></div>',
            [{ t: "إلغاء" }, { t: "↩ تنفيذ التراجع", cls: "btn-primary", fn: function (back2) {
              api("rolloverUndo", { confirm: $("#ro_undo_confirm", back2).value.trim() }).then(function (r) {
                cache.students = null; cache.results = null; U.toast(r.message); renderStudents();
              }).catch(fail);
            } }]);
        };
      }, 50);
    }).catch(fail);
  }

  function studentForm(s) {
    var isNew = !s; s = s || { grade: (SF.grade && myGrades().indexOf(SF.grade) >= 0) ? SF.grade : myGrades()[0] };
    U.modal(isNew ? "إضافة طالب" : "تعديل بيانات الطالب",
      '<div class="form-grid"><div class="field"><label>رقم الطالب (الهوية أو رقم المدرسة)</label><input id="f_id" inputmode="numeric" value="' + esc(s.id || "") + '"' + (isNew ? "" : " readonly") + "></div>" +
      '<div class="field"><label>اسم الطالب</label><input id="f_name" value="' + esc(s.name || "") + '"></div>' +
      '<div class="field"><label>الصف</label><select id="f_grade">' + gradeOptions(myGrades(), s.grade) + "</select></div>" +
      '<div class="field"><label>الفصل</label><input id="f_cls" value="' + esc(s.cls || "") + '" placeholder="مثال: ١ أو أ"></div>' +
      '<div class="field"><label>جوال ولي الأمر (اختياري)</label><input id="f_phone" inputmode="tel" dir="ltr" value="' + esc(s.phone || "") + '" placeholder="05xxxxxxxx"></div></div>' +
      (isNew ? '<p class="notice">⚠ الطالب الجديد يحتاج توليد رقم سري من قائمة الطلاب قبل أول دخول، فالرقم السري إلزامي. وإن كان الرقم مسجلًا أصلًا في قسم آخر (نافس/كانجارو) فسيُضاف هذا التسجيل فقط ويبقى رقمه السري كما هو.</p><label class="check"><input type="checkbox" id="f_more" checked> إضافة طالب آخر بعد الحفظ</label>'
        : '<p class="notice">تغيير الصف هنا يضيف تسجيلًا جديدًا في الصف المختار ولا يحذف التسجيل الحالي؛ لحذف تسجيل استخدم «حذف التسجيلات المحددة» في القائمة.</p>'),
      [{ t: "إلغاء" }, { t: "حفظ", cls: "btn-primary", fn: function (back) {
        var d = { id: U.latin($("#f_id", back).value.trim()), name: $("#f_name", back).value.trim(), grade: $("#f_grade", back).value, cls: U.latin($("#f_cls", back).value.trim()), phone: $("#f_phone", back).value };
        if (!d.id || !d.name) { U.toast("اكتب رقم الطالب واسمه", true); return false; }
        if (isNew && cache.students && cache.students.some(function (x) { return x.id === d.id && x.grade === d.grade; })) { U.toast("الطالب مسجل أصلًا في هذا الصف", true); return false; }
        var btn = $(".actions .btn-primary", back); busy(btn, true);
        api("saveStudents", { students: [d] }).then(function (r) {
          cache.students = null; U.toast("تم حفظ " + d.name + (r && r.newEnrollments ? " — أُضيف تسجيله الجديد وبقي تسجيله السابق ورقمه السري" : "") + (r && r.needsPin ? " — ولّد له رقمًا سريًا قبل دخوله" : ""));
          back.remove();
          var more = $("#f_more", back) && $("#f_more", back).checked;
          SF.grade = d.grade;
          renderStudents();
          if (more) studentForm({ grade: d.grade, cls: d.cls });
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }]);
  }

  /* تحويل جدول (مصفوفة صفوف) إلى طلاب مع التعرف على العناوين */
  function rowsToStudents(rows, defGrade) {
    rows = rows.filter(function (r) { return r && r.some(function (c) { return String(c == null ? "" : c).trim(); }); });
    if (!rows.length) return [];
    var map = { id: 0, name: 1, grade: 2, cls: 3, phone: 4 }, start = 0;
    var head = rows[0].map(function (c) { return String(c || "").trim(); });
    if (head.some(function (h) { return /اسم|name/i.test(h); })) {
      map = { id: -1, name: -1, grade: -1, cls: -1, phone: -1 };
      head.forEach(function (h, i) {
        if (/جوال|هاتف|phone|mobile/i.test(h)) { if (map.phone < 0) map.phone = i; }
        else if (/فصل|شعبة|class/i.test(h)) { if (map.cls < 0) map.cls = i; }
        else if (/صف|المرحلة|grade/i.test(h)) { if (map.grade < 0) map.grade = i; }
        else if (/رقم|هوية|سجل|id|number/i.test(h)) { if (map.id < 0) map.id = i; }
        else if (/اسم|name/i.test(h)) { if (map.name < 0) map.name = i; }
      });
      start = 1;
    } else if (rows[0].length >= 2 && !/\d/.test(U.latin(rows[0][0])) && /\d/.test(U.latin(rows[0][1]))) {
      map = { name: 0, id: 1, grade: 2, cls: 3, phone: 4 };
    }
    var g = function (r, k) { return map[k] >= 0 && r[map[k]] != null ? String(r[map[k]]).trim() : ""; };
    return rows.slice(start).map(function (r) {
      return { id: U.latin(g(r, "id")).replace(/\s/g, ""), name: g(r, "name"), grade: normGrade(g(r, "grade")) || defGrade, cls: U.latin(g(r, "cls")), phone: g(r, "phone") };
    });
  }
  function kangarooNum(low) {
    var m = low.match(/grade\s*(1[0-2]|[3-9])\b/) || low.match(/(?:^|\D)(1[0-2]|[3-9])(?:\D|$)/);
    if (m) return m[1];
    var words = [["ثالث ثانوي","12"],["ثاني ثانوي","11"],["أول ثانوي","10"],["اول ثانوي","10"],
      ["ثالث متوسط","9"],["ثاني متوسط","8"],["أول متوسط","7"],["اول متوسط","7"],
      ["سادس","6"],["خامس","5"],["رابع","4"],["ثالث","3"]];
    for (var i = 0; i < words.length; i++) if (low.indexOf(words[i][0]) >= 0) return words[i][1];
    return "";
  }
  function normGrade(s) {
    s = U.latin(s).trim();
    if (!s) return "";
    if (U.GRADES[s]) return s;
    var low = s.toLowerCase();
    var girls = /بنات|girls?|female/.test(low);
    /* كانجارو: «ثالث ابتدائي كانجارو بنات» = k3f، «Grade 5 Kangaroo International Boys» = ik5.
       وجود «كانجارو/Kangaroo» شرط؛ غيابها يعني نافس كالمعتاد. الصياغة الإنجليزية = عالمي،
       والعربية = أهلي ما لم تذكر «عالمي». غياب «بنات» يعني بنين. */
    if (/كانجارو|kangaroo/.test(low)) {
      var kintl = /عالمي|intl|international/.test(low) || /grade\s*\d|kangaroo/.test(low) && !/[\u0600-\u06ff]/.test(low);
      var kn = kangarooNum(low);
      if (!kn) return "";
      return (kintl ? "ik" : "k") + kn + (girls ? "f" : "");
    }
    /* الصياغة الإنجليزية (Grade 3 Girls) تعني القسم العالمي، والعربية تعني الأهلي ما لم تذكر «عالمي» */
    var intl = /عالمي|intl|international/.test(low) || /grade\s*[369]/.test(low);
    var n = /متوسط|grade\s*9|ig9|^9$/.test(low) ? "9" : /سادس|grade\s*6|ig6|^6$/.test(low) ? "6" : /ثالث|grade\s*3|ig3|^3$/.test(low) ? "3" : "";
    if (!n && /(^|\D)[369](\D|$)/.test(low)) n = low.match(/(^|\D)([369])(\D|$)/)[2];
    if (!n) return "";
    return (intl ? "ig" : "g") + n + (girls ? "f" : "");
  }
  function previewImport(students, title) {
    var ok = students.filter(function (s) { return s.id && s.name && s.grade && myGrades().indexOf(s.grade) >= 0; });
    var bad = students.length - ok.length;
    var existing = {}, existingEnroll = {};
    (cache.students || []).forEach(function (s) { existing[s.id] = 1; existingEnroll[s.id + "|" + s.grade] = 1; });
    var seenNew = {}, newStu = 0, newEnroll = 0, upd = 0;
    ok.forEach(function (s) {
      if (existingEnroll[s.id + "|" + s.grade]) upd++;
      else if (existing[s.id] || seenNew[s.id]) newEnroll++;
      else { newStu++; seenNew[s.id] = 1; }
      existingEnroll[s.id + "|" + s.grade] = 1;
    });
    U.modal(title || "مراجعة البيانات قبل الحفظ",
      '<p>جاهز للحفظ: <b>' + ar(ok.length) + "</b> تسجيلًا (" + ar(newStu) + " طالب جديد، " + ar(newEnroll) + " تسجيل إضافي لطالب مسجل أصلًا في قسم آخر يبقى تسجيله السابق ورقمه السري كما هما، " + ar(upd) + " تحديث لتسجيل موجود)" + (newStu ? '<br><span class="form-error">⚠ الطلاب الجدد يحتاجون توليد أرقام سرية قبل أول دخول، فالرقم السري إلزامي لكل طالب.</span>' : "") + (bad ? '<br><span class="form-error">سيتم تجاهل ' + ar(bad) + " صفًا لنقص الرقم أو الاسم أو الصف" + (isSupervisor() ? " أو لأنه خارج أقسامك" : "") + ".</span>" : "") + "</p>" +
      '<div class="tbl-wrap" style="max-height:300px"><table class="tbl mini"><thead><tr><th>الرقم</th><th>الاسم</th><th>الصف</th><th>الفصل</th><th>الجوال</th></tr></thead><tbody>' +
      students.slice(0, 50).map(function (s) { var b = !(s.id && s.name && s.grade && myGrades().indexOf(s.grade) >= 0); return '<tr class="' + (b ? "bad" : "") + '"><td class="no-digits" dir="ltr">' + esc(s.id) + "</td><td>" + esc(s.name) + "</td><td>" + (U.GRADE_SHORT[s.grade] || '<span class="form-error">؟</span>') + "</td><td>" + ar(esc(s.cls)) + "</td><td>" + esc(s.phone) + "</td></tr>"; }).join("") +
      "</tbody></table></div>" + (students.length > 50 ? '<p class="muted small">يُعرض أول ٥٠ صفًا.</p>' : ""),
      [{ t: "إلغاء" }, { t: "حفظ " + ar(ok.length) + " طالبًا", cls: "btn-primary", fn: function (back) {
        if (!ok.length) return false;
        var btn = $(".actions .btn-primary", back); busy(btn, true);
        var chunks = [], tot = { added: 0, newEnrollments: 0, updated: 0, needsPin: 0 };
        for (var i = 0; i < ok.length; i += 300) chunks.push(ok.slice(i, i + 300));
        chunks.reduce(function (p, c, k) {
          return p.then(function () { btn.textContent = "جارٍ الحفظ… " + ar(Math.min((k + 1) * 300, ok.length)) + "/" + ar(ok.length); return api("saveStudents", { students: c }).then(function (r) { tot.added += r.added; tot.newEnrollments += (r.newEnrollments || 0); tot.updated += r.updated; tot.needsPin += (r.needsPin || 0); }); });
        }, Promise.resolve()).then(function () {
          back.remove(); cache.students = null;
          U.toast("تمت إضافة " + ar(tot.added) + " طالب جديد و" + ar(tot.newEnrollments) + " تسجيل إضافي وتحديث " + ar(tot.updated) + (tot.needsPin ? " — ولّد أرقامًا سرية لمن ليس له رقم قبل دخولهم" : ""));
          renderStudents();
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }], { wide: true });
  }
  function gradeSelect(id) { return '<div class="field"><label>الصف (إن لم يكن في الملف)</label><select id="' + id + '">' + opt("", "— من الملف —", "") + gradeOptions(myGrades(), SF.grade) + "</select></div>"; }
  function importFile() {
    U.modal("رفع ملف إكسل للطلاب",
      "<p>يقبل ملف Excel (‎.xlsx‎) أو CSV. الصف الأول عناوين الأعمدة: <b>رقم الطالب، اسم الطالب، الصف، الفصل، جوال ولي الأمر</b>.</p>" +
      '<p><button class="btn btn-light btn-sm" id="tpl">⬇ تنزيل نموذج جاهز</button></p>' + gradeSelect("ig") +
      '<div class="field"><label>الملف</label><input type="file" id="ifile" accept=".xlsx,.xls,.csv"></div>',
      [{ t: "إلغاء" }, { t: "قراءة الملف", cls: "btn-primary", fn: function (back) {
        var f = $("#ifile", back).files[0]; if (!f) { U.toast("اختر ملفًا", true); return false; }
        var defG = $("#ig", back).value;
        var btn = $(".actions .btn-primary", back); busy(btn, true, "جارٍ القراءة…");
        loadXLSX().then(function (X) {
          return f.arrayBuffer().then(function (buf) {
            var wb = X.read(buf, { type: "array" });
            var ws = wb.Sheets[wb.SheetNames[0]];
            var rows = X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
            back.remove();
            previewImport(rowsToStudents(rows, defG));
          });
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }]);
    $("#tpl").onclick = function () { download("نموذج الطلاب", [["رقم الطالب", "اسم الطالب", "الصف", "الفصل", "جوال ولي الأمر"], ["1100000001", "محمد أحمد", "ثالث ابتدائي", "1", "0500000000"], ["1100000002", "سارة علي", "سادس ابتدائي", "2", ""], ["1100000003", "Omar Ali", "Grade 3 International", "1", ""], ["1100000004", "ليان محمد", "ثالث ابتدائي كانجارو بنات", "1", ""], ["1100000005", "Adam Samy", "Grade 5 Kangaroo International Boys", "1", ""]]); };
  }
  function importPaste() {
    U.modal("نسخ ولصق بيانات الطلاب",
      "<p>حدد الخلايا في Excel أو Google Sheets وانسخها (Ctrl+C) ثم الصقها هنا (Ctrl+V). الترتيب: <b>رقم الطالب، الاسم، الصف، الفصل، الجوال</b>، ويمكن أن يكون الصف الأول عناوين.</p>" +
      gradeSelect("pg") + '<div class="field"><label>البيانات</label><textarea id="ptext" rows="9" class="inp" placeholder="1100000001	محمد أحمد	ثالث ابتدائي	1"></textarea></div>',
      [{ t: "إلغاء" }, { t: "متابعة", cls: "btn-primary", fn: function (back) {
        var txt = $("#ptext", back).value; if (!txt.trim()) return false;
        var rows = txt.split(/\r?\n/).map(function (l) { return l.indexOf("\t") >= 0 ? l.split("\t") : l.split(/[,؛;]/); });
        var defG = $("#pg", back).value;
        back.remove();
        previewImport(rowsToStudents(rows, defG));
        return false;
      } }], { wide: true });
  }

  /* ---------- توزيع الفصول: شاشة واحدة بسيطة ----------
     مشرف القسم يرى أقسامه فقط والمشرف العام الكل. اختر القسم والصف،
     وغيّر فصل أي طالب من قائمته، أو حدّد مجموعة وانقلها لفصل واحد،
     ثم «حفظ». الفصول من بيانات الطلاب، والجديد ينشأ بكتابة اسمه. */
  var CDF = { sec: "", grade: 6, q: "" };
  function centralGradeCode(sec, g) {
    return (sec.indexOf("intl-") === 0 ? "ig" : "g") + g + (sec.indexOf("girls") >= 0 ? "f" : "");
  }
  function renderClassDist() {
    var el = loading("classes");
    var secs = mySections().filter(function (sec) { return CENTRAL_SECTIONS[sec]; });
    if (!secs.length) { el.innerHTML = '<div class="panel">لا أقسام في نطاقك.</div>'; return; }
    if (secs.indexOf(CDF.sec) < 0) CDF.sec = secs[0];
    getStudents().then(function (st) {
      var code = centralGradeCode(CDF.sec, CDF.grade);
      var mine = st.filter(function (x) { return x.grade === code; });
      var classes = [];
      mine.forEach(function (x) { if (x.cls && classes.indexOf(String(x.cls)) < 0) classes.push(String(x.cls)); });
      classes.sort();
      var noClass = mine.filter(function (x) { return !x.cls; }).length;
      var list = mine.filter(function (x) { return !CDF.q || (x.name + " " + x.id).indexOf(CDF.q) >= 0; });
      function clsOptions(cur) {
        return opt("", "⚠ بلا فصل", cur || "") +
          classes.map(function (c) { return opt(c, "فصل " + c, cur || ""); }).join("") +
          opt("__new", "➕ فصل جديد…", "");
      }
      el.innerHTML = '<h1 class="dtitle">🏫 توزيع الفصول</h1>' +
        '<div class="panel"><div class="filters">' +
        '<div class="field"><label>القسم</label><select id="cdSec">' +
          secs.map(function (sec) { return opt(sec, CENTRAL_SECTIONS[sec], CDF.sec); }).join("") + "</select></div>" +
        '<div class="field"><label>الصف</label><select id="cdGrade">' +
          Object.keys(CENTRAL_GRADES).map(function (g) { return opt(g, CENTRAL_GRADES[g], CDF.grade); }).join("") + "</select></div>" +
        '<div class="field grow"><label>بحث بالاسم أو الرقم</label><input id="cdQ" class="inp" value="' + esc(CDF.q) + '"></div></div>' +
        '<div class="chips" style="margin:10px 0">' +
          classes.map(function (c) {
            return '<span class="pill">فصل ' + esc(c) + ": <b>" +
              ar(mine.filter(function (x) { return String(x.cls) === c; }).length) + "</b></span>";
          }).join(" ") +
          (noClass ? ' <span class="pill">⚠ بلا فصل: <b>' + ar(noClass) + "</b></span>" : "") +
          ' <span class="muted">المجموع ' + ar(mine.length) + " طالبًا</span></div>" +
        (mine.length
          ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:10px">' +
            '<div class="field"><label>انقل المحددين إلى فصل</label><select id="cdBulk">' +
              opt("", "اختر الفصل…", "") +
              classes.map(function (c) { return opt(c, "فصل " + c, ""); }).join("") +
              opt("__new", "➕ فصل جديد…", "") + "</select></div>" +
            '<div class="field" id="cdBulkNewBox" hidden><label>اسم الفصل الجديد</label><input id="cdBulkNew" placeholder="مثال: 4 أو د"></div>' +
            '<button class="btn btn-light" id="cdBulkBtn">نقل المحددين</button>' +
            '<button class="btn btn-primary" id="cdSave">💾 حفظ التوزيع</button></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
            '<th><input type="checkbox" id="cdAll" aria-label="تحديد الكل"></th>' +
            "<th>الطالب</th><th>رقم الطالب</th><th>الفصل</th></tr></thead><tbody>" +
            list.map(function (x) {
              return "<tr" + (x.cls ? "" : ' style="background:#fff4e0"') + ">" +
                '<td><input type="checkbox" class="cdchk" value="' + esc(x.id) + '"></td>' +
                "<td><b>" + esc(x.name) + '</b></td><td class="no-digits" dir="ltr">' + esc(x.id) + "</td>" +
                '<td><select class="cdcls" data-id="' + esc(x.id) + '" data-old="' + esc(x.cls || "") + '">' +
                clsOptions(x.cls) + "</select> " +
                '<input class="cdnew" data-id="' + esc(x.id) + '" hidden placeholder="اسم الفصل الجديد" style="max-width:130px"></td></tr>';
            }).join("") + "</tbody></table></div>" +
            '<p class="muted small">غيّر فصل أي طالب من قائمته أو حدّد مجموعة وانقلها، ثم اضغط «حفظ التوزيع». ' +
            "الطالب بلا فصل مظلل، ولن يراه معلم فصل بعينه في نتائج المركزية حتى يُربط بفصله.</p>"
          : '<p class="muted">لا طلاب مسجلين في ' + esc(CENTRAL_SECTIONS[CDF.sec]) + " – " +
            esc(CENTRAL_GRADES[CDF.grade]) + " بعد. أضفهم من تبويب «الطلاب» وسيظهرون هنا لفصولهم.</p>") +
        "</div>";
      $("#cdSec").onchange = function () { CDF.sec = this.value; renderClassDist(); };
      $("#cdGrade").onchange = function () { CDF.grade = +this.value; renderClassDist(); };
      var t; $("#cdQ").oninput = function () {
        var v = this.value; clearTimeout(t);
        t = setTimeout(function () { CDF.q = U.latin(v.trim()); renderClassDist();
          setTimeout(function () { var i = $("#cdQ"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 350);
      };
      if (!mine.length) return;
      $("#cdAll").onchange = function () {
        var on = this.checked;
        $all(".cdchk").forEach(function (c) { c.checked = on; });
      };
      $all(".cdcls").forEach(function (sel) {
        sel.onchange = function () {
          var inp = $all(".cdnew").filter(function (x) { return x.dataset.id === sel.dataset.id; })[0];
          if (inp) { inp.hidden = sel.value !== "__new"; if (!inp.hidden) inp.focus(); }
        };
      });
      $("#cdBulk").onchange = function () {
        $("#cdBulkNewBox").hidden = this.value !== "__new";
        if (this.value === "__new") $("#cdBulkNew").focus();
      };
      $("#cdBulkBtn").onclick = function () {
        var target = $("#cdBulk").value;
        if (target === "__new") target = U.latin($("#cdBulkNew").value.trim());
        if (!target) { U.toast("اختر فصلًا أو اكتب اسم فصل جديد", true); return; }
        var ids = $all(".cdchk:checked").map(function (c) { return c.value; });
        if (!ids.length) { U.toast("حدّد طالبًا واحدًا على الأقل", true); return; }
        $all(".cdcls").forEach(function (sel) {
          if (ids.indexOf(sel.dataset.id) < 0) return;
          var inp = $all(".cdnew").filter(function (x) { return x.dataset.id === sel.dataset.id; })[0];
          if (classes.indexOf(target) >= 0) { sel.value = target; if (inp) inp.hidden = true; }
          else { sel.value = "__new"; if (inp) { inp.hidden = false; inp.value = target; } }
        });
        U.toast("تم النقل في الشاشة — اضغط «حفظ التوزيع» للتثبيت");
      };
      $("#cdSave").onclick = function () {
        var groups = {}, bad = false;
        $all(".cdcls").forEach(function (sel) {
          var target = sel.value;
          if (target === "__new") {
            var inp = $all(".cdnew").filter(function (x) { return x.dataset.id === sel.dataset.id; })[0];
            target = U.latin((inp ? inp.value : "").trim());
            if (!target) bad = true;
          }
          if (target === (sel.dataset.old || "")) return;
          (groups[target] = groups[target] || []).push({ id: sel.dataset.id, grade: code });
        });
        if (bad) { U.toast("اكتب اسم الفصل الجديد أو اختر فصلًا قائمًا", true); return; }
        var keys = Object.keys(groups);
        if (!keys.length) { U.toast("لا تغييرات لحفظها"); return; }
        var btn = this; busy(btn, true, "جارٍ الحفظ…");
        var chain = Promise.resolve(), updated = 0;
        keys.forEach(function (cls) {
          chain = chain.then(function () {
            return api("assignStudentClass", { items: groups[cls], cls: cls }).then(function (r) {
              updated += r.updated || 0; cache.centralClasses = r.classes || null;
            });
          });
        });
        chain.then(function () {
          cache.students = null;
          U.toast("تم حفظ توزيع " + ar(updated) + " طالبًا");
          renderClassDist();
        }).catch(function (e) { busy(btn, false); fail(e); });
      };
    }).catch(function (e) {
      el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>";
    });
  }

  /* ---------- المعلمون ---------- */
  function renderTeachers() {
    var el = loading("teachers");
    api("listUsers").then(function (users) {
      cache.users = users;
      el.innerHTML = '<h1 class="dtitle">المعلمون والحسابات</h1><div class="ptitle-row"><p class="muted">' + (isSupervisor()
          ? "تظهر لك حسابات معلمي أقسامك فقط (" + esc(sectionText(ME.scope)) + ")، ويمكنك إضافة معلمين أو مشرفي أقسام داخل نطاقك."
          : "يضيف المشرف العام المعلمين ومشرفي الأقسام ويحدد صلاحياتهم، فتُنشأ كلمة مرور تلقائيًّا وتُرسل عبر واتساب.") +
        '</p><button class="btn btn-primary" id="addT">➕ إضافة حساب</button></div>' +
        centralDistPanel() +
        '<div class="panel" style="margin:14px 0"><h3 style="margin:0 0 6px">📚 المواد الدراسية وإسناد المعلمين</h3>' +
        '<p class="muted">كتالوج المواد لكل قسم وصف وإسناد كل معلم لمواده وفصوله من داخل المنصة التعليمية، ' +
        'ويحكم المركزية والدروس والواجبات والجدول والإعلانات والتقارير وخطة التدخل معًا.</p>' +
        '<a class="btn btn-primary" href="school.html#subjects">المواد الدراسية</a> ' +
        '<a class="btn btn-light" href="school.html#assign">إسناد المعلمين</a></div>' +
        '<div class="tcards">' + users.map(function (u) {
          var mine = u.username === ME.username;
          var canManage = !mine && (isSuper() || u.role === "teacher" || u.role === "supervisor");
          return '<div class="tcard' + (u.active ? "" : " off") + '"><div class="who"><span class="avatar">' + esc((u.name || u.username).charAt(0)) + "</span><div><b>" + esc(u.name || u.username) + '</b><small dir="ltr">' + esc(u.username) + "</small></div>" + '<span class="pill">' + esc(roleText(u)) + "</span>" + (u.active ? "" : '<span class="pill">موقوف</span>') + "</div>" +
            '<div class="kline"><span>الصلاحيات</span><b>' + esc(userPermText(u)) + "</b></div>" +
            (u.role === "teacher" ? '<div class="kline"><span>إسناد المركزية</span><b>' + esc(centralPermText(u)) + "</b></div>" : "") +
            '<div class="kline"><span>الجوال</span><b dir="ltr">' + (u.phone ? esc(u.phone) : "—") + "</b></div>" +
            '<div class="kline"><span>آخر دخول</span><b>' + (u.lastLogin ? ar(esc(u.lastLogin)) : "لم يدخل بعد") + "</b></div>" +
            (canManage ? '<div class="tact"><button class="btn btn-light btn-xs" data-e="' + esc(u.username) + '">تعديل</button><button class="btn btn-light btn-xs" data-r="' + esc(u.username) + '">🔑 كلمة مرور جديدة وإرسالها</button>' +
            (u.username !== "admin" ? '<button class="btn btn-light btn-xs danger" data-d="' + esc(u.username) + '">حذف</button>' : "") + "</div>" : "") + "</div>";
        }).join("") + "</div>";
      wireCentralDist(el);
      $("#addT").onclick = function () { teacherForm(null); };
      $all("[data-e]").forEach(function (b) { b.onclick = function () { teacherForm(users.find(function (u) { return u.username === b.dataset.e; })); }; });
      $all("[data-r]").forEach(function (b) {
        b.onclick = function () {
          var u = users.find(function (x) { return x.username === b.dataset.r; });
          U.modal("إعادة تعيين كلمة المرور", "ستُنشأ كلمة مرور جديدة لـ <b>" + esc(u.name) + "</b> وتتوقف القديمة. هل تريد المتابعة؟", [{ t: "إلغاء" }, { t: "إنشاء كلمة مرور", cls: "btn-primary", fn: function () {
            api("resetPassword", { username: u.username }).then(function (r) { credentials(r.user, r.password, false); }).catch(fail);
          } }]);
        };
      });
      $all("[data-d]").forEach(function (b) {
        b.onclick = function () {
          U.modal("حذف الحساب", "هل تريد حذف حساب <b>" + esc(b.dataset.d) + "</b>؟ تبقى الأسئلة التي أضافها في البنك.", [{ t: "إلغاء" }, { t: "حذف", cls: "btn-primary", fn: function () {
            api("deleteUser", { username: b.dataset.d }).then(function () { U.toast("تم الحذف"); renderTeachers(); }).catch(fail);
          } }]);
        };
      });
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }

  function permMatrix(selected) {
    var sel = String(selected || "").split(",");
    return '<div class="pmatrix"><table class="tbl mini"><thead><tr><th>الصف</th>' + Object.keys(U.SUBJECTS).map(function (s) { return "<th>" + U.SUBJECTS[s] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      (function(){ var _ps=""; return myGrades().map(function (g) {
        var _s2=U.gradeSection(g), _h2=""; if(_s2!==_ps){_ps=_s2;_h2='<tr><th colspan="5" style="text-align:right;background:#f3e9dc">'+esc(U.SECTIONS[_s2]||"")+"</th></tr>";}
        return _h2 + "<tr><td>" + U.GRADE_SHORT[g] + "</td>" + Object.keys(U.SUBJECTS).map(function (s) {
          return U.GRADE_SUBJECTS[g].indexOf(s) >= 0 ? '<td><input type="checkbox" class="pchk" value="' + g + ":" + s + '"' + (sel.indexOf(g + ":" + s) >= 0 ? " checked" : "") + ' aria-label="' + U.GRADE_SHORT[g] + " " + U.SUBJECTS[s] + '"></td>' : '<td class="muted">—</td>';
        }).join("") + "</tr>";
      }).join(""); })() + "</tbody></table></div>";
  }
  /* مصفوفة إسناد الاختبارات المركزية: قسم × صف ١–٩ × مادة.
     مشرف القسم يرى أقسامه فقط، والمشرف العام الأقسام الأربعة. */
  function centralPermMatrix(selected) {
    var sel = centralPermList({ centralPerms: selected })
      .map(function (x) { return x.split(":").slice(0, 3).join(":"); });
    var secs = mySections().filter(function (sec) { return CENTRAL_SECTIONS[sec]; });
    if (!secs.length) return '<p class="muted">لا أقسام في نطاقك لإسناد الاختبارات المركزية.</p>';
    return secs.map(function (sec, idx) {
      var open = sel.some(function (x) { return x.indexOf(sec + ":") === 0; }) || idx === 0;
      var rows = "";
      for (var g = 1; g <= 9; g++) {
        rows += "<tr><td>" + CENTRAL_GRADES[g] + "</td>" + CENTRAL_MATRIX_SUBJECTS.map(function (sub) {
          var ok = g > 3 || sub === "arabic" || sub === "math";
          var v = sec + ":" + g + ":" + sub;
          return ok ? '<td><input type="checkbox" class="cchk" value="' + v + '"' +
            (sel.indexOf(v) >= 0 ? " checked" : "") + ' aria-label="' + CENTRAL_SECTIONS[sec] + " " +
            CENTRAL_GRADES[g] + " " + CENTRAL_SUBJECTS[sub] + '"></td>' : '<td class="muted">—</td>';
        }).join("") + "</tr>";
      }
      return '<details' + (open ? " open" : "") + '><summary style="cursor:pointer;font-weight:800;color:#123a5c;padding:8px 0">' +
        esc(CENTRAL_SECTIONS[sec]) + '</summary><div class="pmatrix"><table class="tbl mini"><thead><tr><th>الصف</th>' +
        CENTRAL_MATRIX_SUBJECTS.map(function (sub) { return "<th>" + CENTRAL_SUBJECTS[sub] + "</th>"; }).join("") +
        "</tr></thead><tbody>" + rows + "</tbody></table></div></details>";
    }).join("");
  }
  function teacherForm(u) {
    var isNew = !u; u = u || { role: "teacher", perms: "", centralPerms: [], scope: [], active: true };
    var roleOpts = opt("teacher", "معلم", u.role) + opt("supervisor", "مشرف قسم", u.role) +
      (isSuper() ? opt("admin", "مشرف عام (جميع الأقسام)", u.role) : "");
    var scopeChecks = mySections().map(function (sec) {
      var on = (Array.isArray(u.scope) ? u.scope : []).indexOf(sec) >= 0;
      return '<label class="check scope-check"><input type="checkbox" class="schk-sec" value="' + sec + '"' + (on ? " checked" : "") + "> " + U.SECTIONS[sec] + "</label>";
    }).join("");
    var back = U.modal(isNew ? "إضافة حساب" : "تعديل الحساب",
      '<div class="form-grid"><div class="field"><label>الاسم</label><input id="t_name" value="' + esc(u.name || "") + '" placeholder="مثال: أ. خالد العتيبي"></div>' +
      '<div class="field"><label>اسم المستخدم (بالإنجليزية)</label><input id="t_user" dir="ltr" value="' + esc(u.username || "") + '"' + (isNew ? "" : " readonly") + ' placeholder="k.otaibi"></div>' +
      '<div class="field"><label>رقم الجوال (واتساب)</label><input id="t_phone" dir="ltr" inputmode="tel" value="' + esc(u.phone || "") + '" placeholder="05xxxxxxxx"></div>' +
      '<div class="field"><label>نوع الحساب</label><select id="t_role">' + roleOpts + "</select></div></div>" +
      '<div id="t_scope" hidden><label class="xlabel">أقسام مشرف القسم (يرى بياناتها فقط)</label><div class="scope-grid">' + scopeChecks + "</div></div>" +
      '<div id="t_perm"><label class="xlabel">الصفوف والمواد التي يطّلع عليها المعلم (نافس)</label>' + permMatrix(u.perms) +
      '<label class="xlabel" style="margin-top:14px">إسناد الاختبارات المركزية (قسم وصف وفصل ومادة)</label>' +
      '<p class="muted">علّم القسم والصف والمادة، ثم حدّد فصول المعلم أسفل المصفوفة أو «كل الفصول». ' +
      'صلاحيات نافس الحالية تُحتسب تلقائيًا بكل الفصول، فإذا حدّدت هنا فصولًا لقسم وصف ومادة صار المعلم مقيدًا بها وحدها في المركزية ونتائجها. ' +
      'الفصول من قاعدة بيانات الطلاب؛ إن لم تظهر فأسند الطلاب لفصولهم من تبويب «الطلاب» أولًا.</p>' +
      centralPermMatrix(u.centralPerms) +
      '<div id="cClassBox" style="margin-top:10px"></div></div>' +
      (isNew ? "" : '<label class="check"><input type="checkbox" id="t_active"' + (u.active ? " checked" : "") + "> الحساب فعّال</label>"),
      [{ t: "إلغاء" }, { t: isNew ? "إضافة وإنشاء كلمة مرور" : "حفظ", cls: "btn-primary", fn: function (b) {
        var d = { isNew: isNew, name: $("#t_name", b).value.trim(), username: U.latin($("#t_user", b).value.trim()).toLowerCase(), phone: $("#t_phone", b).value, role: $("#t_role", b).value,
          perms: $all(".pchk:checked", b).map(function (c) { return c.value; }),
          centralPerms: (function () {
            /* إسناد مواد الكتالوج خارج مصفوفة المركزية الأربع يبقى كما هو */
            var entries = initialCentral.filter(function (e) {
              return CENTRAL_MATRIX_SUBJECTS.indexOf(e.split(":")[2]) < 0;
            });
            entries = entries.concat($all(".ccall:checked, .ccls:checked", b).map(function (c) { return c.value; }));
            $all(".cchk:checked", b).forEach(function (c) {
              if (!entries.some(function (e) { return e === c.value || e.indexOf(c.value + ":") === 0; }))
                entries.push(c.value);
            });
            return entries;
          })(),
          scope: $all(".schk-sec:checked", b).map(function (c) { return c.value; }),
          active: isNew ? true : $("#t_active", b).checked };
        if (!d.name) { U.toast("اكتب الاسم", true); return false; }
        if (d.role === "teacher" && !d.perms.length && !d.centralPerms.length) { U.toast("حدد صفًا ومادة واحدة على الأقل في نافس أو في إسناد المركزية", true); return false; }
        if (d.role === "supervisor" && !d.scope.length) { U.toast("حدد قسمًا واحدًا على الأقل لمشرف القسم", true); return false; }
        var btn = $(".actions .btn-primary", b); busy(btn, true);
        api("saveUser", d).then(function (r) {
          b.remove(); renderTeachers();
          if (r.password) credentials(r.user, r.password, true); else U.toast("تم الحفظ");
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }], { wide: true });
    var role = $("#t_role", back), perm = $("#t_perm", back), scopeBox = $("#t_scope", back);
    role.onchange = function () {
      perm.hidden = role.value !== "teacher";
      scopeBox.hidden = role.value !== "supervisor";
    }; role.onchange();
    /* فصول كل إسناد معلّم: كل الفصول أو فصول بعينها من توزيع القسم والصف */
    var initialCentral = centralPermList(u);
    function drawClassBox() {
      var box = $("#cClassBox", back); if (!box) return;
      var tuples = $all(".cchk:checked", back).map(function (c) { return c.value; });
      if (!tuples.length) { box.innerHTML = ""; return; }
      box.innerHTML = '<label class="xlabel">فصول المعلم في كل إسناد</label>' + tuples.map(function (t) {
        var a = t.split(":"), classes = centralClassesOf(a[0], +a[1]);
        var specific = initialCentral.filter(function (e) { return e.indexOf(t + ":") === 0; });
        var allOn = !specific.length;
        return '<div style="border:1px solid #e5d9c8;border-radius:10px;padding:8px 10px;margin:6px 0">' +
          "<b>" + esc(CENTRAL_SECTIONS[a[0]]) + " · " + esc(CENTRAL_GRADES[a[1]]) + " · " +
          esc(CENTRAL_SUBJECTS[a[2]]) + '</b><div class="scope-grid" style="margin-top:6px">' +
          '<label class="check"><input type="checkbox" class="ccall" value="' + t + '"' +
            (allOn ? " checked" : "") + "> كل الفصول</label>" +
          classes.map(function (cls) {
            return '<label class="check"><input type="checkbox" class="ccls" value="' + t + ":" + esc(cls) + '"' +
              (specific.indexOf(t + ":" + cls) >= 0 ? " checked" : "") + "> فصل " + esc(cls) + "</label>";
          }).join("") +
          (classes.length ? "" : '<span class="muted">لا طلاب بفصول في هذا الصف بعد</span>') +
          "</div></div>";
      }).join("");
      $all(".ccall", box).forEach(function (c) {
        c.onchange = function () {
          if (!c.checked) return;
          $all(".ccls", box).forEach(function (x) {
            if (x.value.indexOf(c.value + ":") === 0) x.checked = false;
          });
        };
      });
      $all(".ccls", box).forEach(function (c) {
        c.onchange = function () {
          if (!c.checked) return;
          var tuple = c.value.split(":").slice(0, 3).join(":");
          $all(".ccall", box).forEach(function (x) { if (x.value === tuple) x.checked = false; });
        };
      });
    }
    $all(".cchk", back).forEach(function (c) { c.onchange = drawClassBox; });
    loadCentralClasses().then(drawClassBox);
    if (isNew) {
      var nm = $("#t_name", back), us = $("#t_user", back), touched = false;
      us.oninput = function () { touched = true; };
      nm.oninput = function () { if (!touched) us.value = "t" + Date.now().toString().slice(-5); };
    }
  }
  function credMessage(user, pass, isNew) {
    var lines = ["السلام عليكم ورحمة الله", (isNew ? "تمت إضافتك في" : "تم تحديث بيانات دخولك إلى") + " منصة نافس – مدارس أجيال الحديثة الأهلية.", "",
      "رابط الدخول: " + U.siteBase() + "admin.html", "اسم المستخدم: " + user.username, "كلمة المرور: " + pass];
    lines.push("صلاحياتك: " + userPermText(user));
    lines.push("", "يُرجى تغيير كلمة المرور من «حسابي» بعد أول دخول.", "فاتن للحلول البرمجية · إدارة: المهندسة فاتن السعيد البيلي");
    var msg = lines.join("\n");
    return U.lang() === "en" ? U.trAdminText(msg) : msg;
  }
  function credentials(user, pass, isNew) {
    var msg = credMessage(user, pass, isNew);
    var hasPhone = U.phone(user.phone).length >= 10;
    U.modal("بيانات دخول " + esc(user.name || user.username),
      '<div class="cred"><div><small>اسم المستخدم</small><b dir="ltr">' + esc(user.username) + '</b></div><div><small>كلمة المرور</small><b dir="ltr">' + esc(pass) + "</b></div></div>" +
      '<p class="muted small">تظهر كلمة المرور مرة واحدة فقط، لأنها تُحفظ في الجدول مشفّرة.</p><pre class="msg">' + esc(msg) + "</pre>",
      [{ t: "نسخ الرسالة", fn: function () { copy(msg); return false; } },
       { t: hasPhone ? "إرسال عبر واتساب" : "فتح واتساب", cls: "btn-wa", fn: function () { window.open(hasPhone ? U.whatsapp(user.phone, msg) : "https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener"); return false; } },
       { t: "تم" }], { wide: true, sticky: true });
  }

  /* ---------- إعداد الاختبارات ---------- */
  function renderExams() {
    var el = loading("exams");
    Promise.all([api("getExamConfigs"), isSuper() ? api("listBank") : Promise.resolve([])]).then(function (r) {
      var cfg = r[0], bank = r[1] || [];
      function bankAvail(g, sub, skill) {
        return bank.filter(function (q) {
          return q.grade === g && q.subject === sub && !q.hidden && (!skill || String(q.skill || "").trim() === skill);
        }).length;
      }
      function bankSkills(g, sub) {
        var out = [];
        bank.forEach(function (q) {
          var sk = String(q.skill || "").trim();
          if (q.grade === g && q.subject === sub && !q.hidden && sk && out.indexOf(sk) < 0) out.push(sk);
        });
        return out.sort();
      }
      function cfgSummary(c, gm) {
        if (c.source === "bank") {
          var subs = (c.bank && c.bank.subjects || []).map(function (x) {
            return (U.SUBJECTS[x.id] || x.id) + ": " + ar(x.count) + " سؤالًا" + (x.skill ? " (" + esc(x.skill) + ")" : "");
          }).join("، ");
          return { title: c.title || "اختبار مولّد من بنك الأسئلة", detail: subs + " · الزمن " + ar(c.bank ? c.bank.minutes : 60) + " دقيقة" };
        }
        var m = gm.models.find(function (x) { return x.id === c.model; });
        return { title: m ? (c.title || m.title) : "لم يُحدَّد", detail: m ? (c.sections === "all" ? "الاختبار كاملًا" : (U.SUBJECTS[c.sections] || c.sections) + " فقط") : "" };
      }
      var intro = isSuper()
        ? '<p class="muted">حدد لكل صف مصدر الاختبار: نموذج جاهز أو اختبار مولّد من بنك أسئلة المعلمين، ثم افتحه أو أغلقه. إنشاء الاختبارات وتعديلها للمشرف العام فقط.</p>'
        : '<p class="muted">حالة اختبارات أقسامك للاطّلاع فقط. إنشاء الاختبارات وتعديلها وفتحها وقفلها للمشرف العام فقط، وتدير أنت الطلاب والمعلمين والتقارير وبنك الأسئلة داخل أقسامك.</p>';
      el.innerHTML = '<h1 class="dtitle">إعداد الاختبارات</h1>' + intro +
        '<div class="kcards">' + (function(){ var _ps=""; return myGrades().map(function (g) { var _s2=U.gradeSection(g), _h2=""; if(_s2!==_ps){_ps=_s2;_h2='<h2 class="section-title" style="grid-column:1/-1">'+esc(U.SECTIONS[_s2]||"")+"</h2>";} return _h2 + (function(g){
          var c = cfg[g] || { source: "model", sections: "all", attempts: 1, bank: { subjects: [], minutes: 60 } }, gm = grade(g);
          var sum = cfgSummary(c, gm);
          var link = '<div class="linkrow"><input class="inp" readonly value="' + esc(U.siteBase() + U.gradePage(g) + "#/exam") + '"><button type="button" class="btn btn-light btn-xs" data-copy="' + esc(U.siteBase() + U.gradePage(g) + "#/exam") + '">نسخ</button></div>';
          if (!isSuper()) {
            /* مشرف القسم: حالة فقط، بلا أي أدوات إنشاء/تعديل/فتح/قفل */
            return '<div class="kcard"><h3>' + U.GRADES[g] + "</h3>" +
              '<div class="kline"><span>الاختبار</span><b>' + esc(sum.title) + "</b></div>" +
              (sum.detail ? '<div class="kline"><span>التفاصيل</span><b>' + sum.detail + "</b></div>" : "") +
              '<div class="kline"><span>الحالة</span><b class="' + (c.open ? "st-open" : "st-closed") + '">' + (c.open ? "● مفتوح" : "○ مغلق") + "</b></div>" +
              '<div class="kline"><span>المحاولات</span><b>' + (c.attempts ? ar(c.attempts) : "غير محدود") + "</b></div>" +
              '<div class="kline"><span>مراجعة الإجابات</span><b>' + (c.review ? (c.reviewImmediate ? "فورًا" : "بعد إغلاق الاختبار") : "مغلقة") + "</b></div>" +
              link + "</div>";
          }
          var m = gm.models.find(function (x) { return x.id === c.model; });
          var bankRows = U.GRADE_SUBJECTS[g].map(function (sub) {
            var cur = (c.bank && c.bank.subjects || []).filter(function (x) { return x.id === sub; })[0];
            var skills = bankSkills(g, sub);
            return '<div class="bank-sub" data-sub="' + sub + '">' +
              '<label class="check"><input type="checkbox" name="bank_inc_' + sub + '"' + (cur ? " checked" : "") + "> " + (U.SUBJECTS[sub] || sub) + "</label>" +
              '<div class="form-grid"><div class="field"><label>عدد الأسئلة</label><input name="bank_count_' + sub + '" type="number" min="1" max="100" value="' + (cur ? cur.count : 15) + '"></div>' +
              '<div class="field"><label>المهارة</label><select name="bank_skill_' + sub + '">' + opt("", "كل المهارات", cur ? cur.skill : "") +
              skills.map(function (sk) { return opt(sk, sk, cur ? cur.skill : ""); }).join("") + "</select></div></div>" +
              '<p class="muted small" data-avail="' + sub + '"></p></div>';
          }).join("");
          return '<form class="kcard exam-form" data-g="' + g + '"><h3>' + U.GRADES[g] + "</h3>" +
            '<div class="field"><label>مصدر الاختبار</label><select name="source">' +
              opt("model", "نموذج جاهز", c.source || "model") + opt("bank", "اختبار مولّد من بنك الأسئلة", c.source || "model") + "</select></div>" +
            '<div data-model-fields>' +
            '<div class="field"><label>النموذج</label><select name="model">' + opt("", "— اختر —", c.model) + gm.models.map(function (x) { return opt(x.id, x.title, c.model); }).join("") + "</select></div>" +
            '<div class="field"><label>الأقسام</label><select name="sections">' + opt("all", "الاختبار كاملًا", c.sections) + (m ? m.sections : gm.models[0].sections).map(function (x) { return opt(x.id, x.title + " فقط", c.sections); }).join("") + "</select></div>" +
            "</div>" +
            '<div data-bank-fields hidden>' + bankRows +
            '<div class="field"><label>زمن الاختبار (دقيقة)</label><input name="bank_minutes" type="number" min="5" max="300" value="' + (c.bank ? c.bank.minutes : 60) + '"></div>' +
            '<p class="muted small">كل طالب يحصل على مجموعة أسئلة مختلفة مختارة عشوائيًا دون تكرار من الأسئلة المنشورة في البنك، وتصحيحها في الخادم. أثناء فتح الاختبار يُقفل تدريب بنك الأسئلة لمواده.</p>' +
            '<label class="check"><input type="checkbox" name="bank_reset"> بدء نسخة جديدة من اختبار البنك (تصفير عدد المحاولات)</label>' +
            "</div>" +
            '<div class="field"><label>عنوان يظهر للطلاب (اختياري)</label><input name="title" value="' + esc(c.title || "") + '" placeholder="مثال: الاختبار التجريبي الأول"></div>' +
            '<div class="field"><label>عدد المحاولات (٠ = غير محدود)</label><input name="attempts" type="number" min="0" max="20" value="' + (c.attempts == null ? 1 : c.attempts) + '"></div>' +
            '<label class="check"><input type="checkbox" name="review"' + (c.review ? " checked" : "") + "> عرض مراجعة الإجابات الصحيحة بعد إغلاق الاختبار</label>" +
            '<label class="check"><input type="checkbox" name="reviewImmediate"' + (c.reviewImmediate ? " checked" : "") + "> عرض المراجعة فورًا حتى أثناء فتح الاختبار (غير مستحسن: قد تتسرب الإجابات)</label>" +
            '<label class="switch"><input type="checkbox" name="open"' + (c.open ? " checked" : "") + '><span></span> <b>الاختبار مفتوح للطلاب</b></label>' +
            '<button class="btn btn-primary btn-block">حفظ</button>' + link + "</form>";
        })(g); }).join(""); })() + "</div>";
      $all(".exam-form").forEach(function (f) {
        var g = f.dataset.g;
        function toggleSource() {
          var isBank = f.source.value === "bank";
          $("[data-model-fields]", f).hidden = isBank;
          $("[data-bank-fields]", f).hidden = !isBank;
          updateAvail();
        }
        function updateAvail() {
          U.GRADE_SUBJECTS[g].forEach(function (sub) {
            var el2 = $('[data-avail="' + sub + '"]', f);
            if (!el2) return;
            var skill = f["bank_skill_" + sub].value;
            var avail = bankAvail(g, sub, skill);
            var want = parseInt(U.latin(f["bank_count_" + sub].value), 10) || 0;
            var inc = f["bank_inc_" + sub].checked;
            el2.textContent = "المتاح في البنك: " + ar(avail) + " سؤالًا" +
              (inc && want > avail ? " — ⚠ المطلوب أكبر من المتاح، أضف أسئلة أو قلّل العدد قبل الفتح" : "");
            el2.classList.toggle("form-error", inc && want > avail);
          });
        }
        f.source.onchange = toggleSource;
        U.GRADE_SUBJECTS[g].forEach(function (sub) {
          f["bank_inc_" + sub].onchange = updateAvail;
          f["bank_count_" + sub].oninput = updateAvail;
          f["bank_skill_" + sub].onchange = updateAvail;
        });
        toggleSource();
        f.model.onchange = function () {
          var gm = grade(g), m = gm.models.find(function (x) { return x.id === f.model.value; }) || gm.models[0];
          var cur = f.sections.value;
          f.sections.innerHTML = opt("all", "الاختبار كاملًا", cur) + m.sections.map(function (x) { return opt(x.id, x.title + " فقط", cur); }).join("");
        };
        f.onsubmit = function (e) {
          e.preventDefault();
          var isBank = f.source.value === "bank";
          var bankCfg = null;
          if (isBank) {
            var subjects = U.GRADE_SUBJECTS[g].filter(function (sub) { return f["bank_inc_" + sub].checked; })
              .map(function (sub) {
                return { id: sub, count: parseInt(U.latin(f["bank_count_" + sub].value), 10) || 0, skill: f["bank_skill_" + sub].value };
              });
            if (!subjects.length) { U.toast("اختر مادة واحدة على الأقل لاختبار بنك الأسئلة", true); return; }
            if (subjects.some(function (x) { return !(x.count >= 1); })) { U.toast("اكتب عدد أسئلة صحيحًا لكل مادة مختارة", true); return; }
            var short = subjects.filter(function (x) { return bankAvail(g, x.id, x.skill) < x.count; });
            if (f.open.checked && short.length) {
              U.toast("أسئلة البنك غير كافية للفتح في: " + short.map(function (x) { return U.SUBJECTS[x.id]; }).join("، "), true);
              return;
            }
            bankCfg = { subjects: subjects, minutes: parseInt(U.latin(f.bank_minutes.value), 10) || 60 };
          } else if (f.open.checked && !f.model.value) { U.toast("اختر النموذج أولًا", true); return; }
          else if (f.open.checked && (grade(g).models.find(function (x) { return x.id === f.model.value; }) || {}).placeholder) { U.toast("هذا النموذج قيد الإعداد ولم تصله أسئلة بعد، لا يمكن فتحه", true); return; }
          var btn = $("button.btn-primary", f); busy(btn, true);
          api("saveExamConfig", { grade: g, source: f.source.value, model: f.model.value, sections: f.sections.value,
            bank: bankCfg, resetBankId: isBank && f.bank_reset.checked,
            title: f.title.value, attempts: U.latin(f.attempts.value), review: f.review.checked,
            reviewImmediate: f.reviewImmediate.checked, open: f.open.checked })
            .then(function () {
              busy(btn, false);
              U.toast("تم حفظ إعدادات " + U.GRADES[g] +
                (isBank && !f.open.checked && subjects.some(function (x) { return bankAvail(g, x.id, x.skill) < x.count; })
                  ? " — تنبيه: أسئلة البنك غير كافية بعد لفتح الاختبار" : ""));
              renderExams();
            }).catch(function (er) { busy(btn, false); fail(er); });
        };
      });
      bindCopy();
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }
  function bindCopy() { $all("[data-copy]").forEach(function (b) { b.onclick = function () { copy(b.dataset.copy); }; }); }

  /* ---------- بنك الأسئلة ---------- */
  var BF = { grade: "", subject: "", mine: false, q: "" };
  function renderBank() {
    var el = loading("bank");
    api("listBank").then(function (bank) {
      cache.bank = bank;
      var gs = myGrades();
      if (BF.grade && gs.indexOf(BF.grade) < 0) { BF.grade = ""; BF.subject = ""; }
      var list = bank.filter(function (q) { return (!BF.grade || q.grade === BF.grade) && (!BF.subject || q.subject === BF.subject) && (!BF.mine || q.author === ME.username) && (!BF.q || (q.t + " " + q.skill).indexOf(BF.q) >= 0); });
      var subs = BF.grade ? mySubjects(BF.grade) : ["reading", "math", "science"].filter(function (x) { return myGrades().some(function (g) { return mySubjects(g).indexOf(x) >= 0; }); });
      el.innerHTML = '<h1 class="dtitle">بنك الأسئلة</h1><div class="ptitle-row"><p class="muted">الأسئلة المنشورة تظهر للطلاب في صفحة التدريب لصفها تحت «بنك أسئلة المعلمين».</p><span><button class="btn btn-light" id="qimp">📄 استيراد من إكسل</button> <button class="btn btn-primary" id="qadd">➕ إضافة سؤال</button></span></div>' +
        '<div class="panel"><div class="filters"><div class="field"><label>الصف</label><select id="bg">' + opt("", "الكل", BF.grade) + gradeOptions(gs, BF.grade) + "</select></div>" +
        '<div class="field"><label>المادة</label><select id="bs">' + opt("", "الكل", BF.subject) + subs.map(function (s) { return opt(s, U.SUBJECTS[s], BF.subject); }).join("") + "</select></div>" +
        '<div class="field grow"><label>بحث</label><input id="bq" class="inp" value="' + esc(BF.q) + '"></div>' +
        '<label class="check"><input type="checkbox" id="bm"' + (BF.mine ? " checked" : "") + "> أسئلتي فقط</label></div>" +
        '<p class="muted small">' + ar(list.length) + " سؤالًا</p>" +
        '<div class="qlist">' + (list.map(function (q) {
          var canEdit = isAdmin() || q.author === ME.username;
          return '<div class="qitem' + (q.hidden ? " off" : "") + '"><div class="qmeta"><span class="pill">' + U.GRADE_SHORT[q.grade] + '</span><span class="pill">' + (U.SUBJECTS[q.subject] || q.subject) + "</span>" + (q.skill ? '<span class="pill soft">' + esc(q.skill) + "</span>" : "") + (q.hidden ? '<span class="pill">مخفي</span>' : "") + '<small class="muted">' + esc(q.author) + " · " + ar(esc(q.date)) + "</small></div>" +
            '<div class="qt' + (U.isIntl(q.grade) ? " digits-lat" : "") + '">' + esc(q.t) + "</div>" + (q.img ? '<img class="q-img" src="' + esc(q.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : "") +
            '<ol class="qopts' + (U.isIntl(q.grade) ? " digits-lat" : "") + '">' + q.o.map(function (o, i) { return '<li class="' + (i === q.a ? "ok" : "") + '"><span>' + U.LETTERS[i] + "</span>" + esc(o) + "</li>"; }).join("") + "</ol>" +
            (canEdit ? '<div class="tact"><button class="btn btn-light btn-xs" data-qe="' + esc(q.id) + '">تعديل</button><button class="btn btn-light btn-xs danger" data-qd="' + esc(q.id) + '">حذف</button></div>' : "") + "</div>";
        }).join("") || '<p class="muted">لا توجد أسئلة بعد. اضغط «إضافة سؤال».</p>') + "</div></div>";
      $("#bg").onchange = function () { BF.grade = this.value; BF.subject = ""; renderBank(); };
      $("#bs").onchange = function () { BF.subject = this.value; renderBank(); };
      $("#bm").onchange = function () { BF.mine = this.checked; renderBank(); };
      var t; $("#bq").oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { BF.q = v.trim(); renderBank(); }, 400); };
      $("#qadd").onclick = function () { questionForm(null); };
      $("#qimp").onclick = importQuestions;
      $all("[data-qe]").forEach(function (b) { b.onclick = function () { questionForm(bank.find(function (q) { return q.id === b.dataset.qe; })); }; });
      $all("[data-qd]").forEach(function (b) {
        b.onclick = function () { U.modal("حذف السؤال", "هل تريد حذف هذا السؤال من البنك؟", [{ t: "إلغاء" }, { t: "حذف", cls: "btn-primary", fn: function () { api("deleteQuestion", { id: b.dataset.qd }).then(function () { U.toast("تم الحذف"); renderBank(); }).catch(fail); } }]); };
      });
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }
  function pairOptions(sel) {
    return perms().map(function (p) { var a = p.split(":"); return opt(p, U.GRADE_SHORT[a[0]] + " – " + U.SUBJECTS[a[1]], sel); }).join("");
  }
  function questionForm(q) {
    var isNew = !q;
    q = q || { grade: BF.grade || myGrades()[0], subject: BF.subject || (mySubjects(BF.grade || myGrades()[0])[0]), o: ["", "", "", ""], a: 0 };
    var o = q.o.slice(); while (o.length < 4) o.push("");
    var back = U.modal(isNew ? "إضافة سؤال إلى البنك" : "تعديل السؤال",
      '<div class="form-grid"><div class="field"><label>الصف والمادة</label><select id="q_pair">' + pairOptions(q.grade + ":" + q.subject) + "</select></div>" +
      '<div class="field"><label>المهارة (اختياري)</label><input id="q_skill" value="' + esc(q.skill || "") + '" placeholder="مثال: الكسور"></div></div>' +
      '<div class="field"><label>نص السؤال</label><textarea id="q_t" rows="3" class="inp">' + esc(q.t || "") + "</textarea></div>" +
      '<label class="xlabel">الخيارات (اختر الإجابة الصحيحة)</label><div class="qform-opts">' + o.map(function (x, i) {
        return '<label class="qfo"><input type="radio" name="q_a" value="' + i + '"' + (q.a === i ? " checked" : "") + '><span class="lt">' + (U.lang() === "en" ? U.LETTERS_EN[i] : U.LETTERS[i]) + '</span><input class="inp" id="q_o' + i + '" value="' + esc(x) + '" placeholder="الخيار ' + (U.lang() === "en" ? U.LETTERS_EN[i] : U.LETTERS[i]) + (i > 1 ? " (اختياري)" : "") + '"></label>';
      }).join("") + "</div>" +
      '<div class="field"><label>صورة للسؤال (اختياري)</label><div class="imgrow"><input type="file" id="q_file" accept="image/*"><input id="q_img" class="inp" dir="ltr" placeholder="أو الصق رابط صورة" value="' + esc(q.img || "") + '"></div><div id="q_prev">' + (q.img ? '<img class="q-img" src="' + esc(q.img) + '" referrerpolicy="no-referrer" alt="">' : "") + "</div></div>" +
      '<label class="check"><input type="checkbox" id="q_hidden"' + (q.hidden ? " checked" : "") + "> مخفي (لا يظهر للطلاب)</label>",
      [{ t: "إلغاء" }, { t: "حفظ", cls: "btn-primary", fn: function (b) {
        var pair = $("#q_pair", b).value.split(":");
        var a = $("input[name=q_a]:checked", b);
        var d = { id: q.id, grade: pair[0], subject: pair[1], skill: $("#q_skill", b).value, t: $("#q_t", b).value, o: [0, 1, 2, 3].map(function (i) { return $("#q_o" + i, b).value; }), a: a ? +a.value : -1, img: driveLink($("#q_img", b).value.trim()), hidden: $("#q_hidden", b).checked };
        var btn = $(".actions .btn-primary", b); busy(btn, true);
        api("saveQuestion", { q: d }).then(function () {
          b.remove(); U.toast("تم حفظ السؤال"); BF.grade = d.grade; BF.subject = d.subject; renderBank();
          if (isNew) setTimeout(function () { U.modal("تم الحفظ", "هل تريد إضافة سؤال آخر؟", [{ t: "لا" }, { t: "سؤال جديد", cls: "btn-primary", fn: function () { questionForm(null); } }]); }, 50);
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }], { wide: true, sticky: true });
    $("#q_img", back).onchange = function () { var v = driveLink(this.value.trim()); this.value = v; $("#q_prev", back).innerHTML = v ? '<img class="q-img" src="' + esc(v) + '" referrerpolicy="no-referrer" alt="">' : ""; };
    $("#q_file", back).onchange = function () {
      var f = this.files[0]; if (!f) return;
      $("#q_prev", back).innerHTML = '<p class="muted">⏳ جارٍ رفع الصورة…</p>';
      shrink(f).then(function (data) { return api("uploadImage", { data: data }); }).then(function (r) {
        $("#q_img", back).value = r.url; $("#q_prev", back).innerHTML = '<img class="q-img" src="' + esc(r.url) + '" referrerpolicy="no-referrer" alt="">';
      }).catch(function (e) { $("#q_prev", back).innerHTML = ""; fail(e); });
    };
  }
  /* تحويل رابط مشاركة Google Drive إلى رابط صورة مباشر */
  function driveLink(u) {
    var m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/);
    return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1200" : u;
  }
  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1100 / Math.max(img.width, img.height));
        var c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = function () { rej(new Error("تعذرت قراءة الصورة")); };
      img.src = url;
    });
  }
  function importQuestions() {
    U.modal("استيراد أسئلة من إكسل",
      "<p>الأعمدة بالترتيب: <b>نص السؤال، الخيار أ، الخيار ب، الخيار ج، الخيار د، الإجابة الصحيحة (أ/ب/ج/د)، المهارة</b>. الصف الأول عناوين.</p>" +
      '<p><button class="btn btn-light btn-sm" id="qtpl">⬇ تنزيل نموذج</button></p>' +
      '<div class="field"><label>الصف والمادة</label><select id="qi_pair">' + pairOptions(BF.grade && BF.subject ? BF.grade + ":" + BF.subject : "") + "</select></div>" +
      '<div class="field"><label>الملف</label><input type="file" id="qi_file" accept=".xlsx,.xls,.csv"></div>',
      [{ t: "إلغاء" }, { t: "استيراد", cls: "btn-primary", fn: function (b) {
        var f = $("#qi_file", b).files[0]; if (!f) { U.toast("اختر ملفًا", true); return false; }
        var pair = $("#qi_pair", b).value.split(":");
        var btn = $(".actions .btn-primary", b); busy(btn, true, "جارٍ الاستيراد…");
        loadXLSX().then(function (X) { return f.arrayBuffer().then(function (buf) {
          var wb = X.read(buf, { type: "array" });
          var rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" }).slice(1).filter(function (r) { return String(r[0] || "").trim(); });
          var ok = 0, bad = 0;
          return rows.reduce(function (p, r, k) {
            return p.then(function () {
              btn.textContent = "جارٍ الاستيراد… " + ar(k + 1) + "/" + ar(rows.length);
              var ans = String(r[5] || "").trim(), ai = U.LETTERS.indexOf(ans);
              if (ai < 0) ai = "ABCD".indexOf(ans.toUpperCase()); if (ai < 0) ai = parseInt(U.latin(ans), 10) - 1;
              return api("saveQuestion", { q: { grade: pair[0], subject: pair[1], t: r[0], o: [r[1], r[2], r[3], r[4]], a: ai, skill: r[6] || "" } }).then(function () { ok++; }, function () { bad++; });
            });
          }, Promise.resolve()).then(function () { b.remove(); U.toast("تم استيراد " + ar(ok) + " سؤالًا" + (bad ? "، وتعذر " + ar(bad) : "")); renderBank(); });
        }); }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }]);
    $("#qtpl").onclick = function () { download("نموذج بنك الأسئلة", [["نص السؤال", "الخيار أ", "الخيار ب", "الخيار ج", "الخيار د", "الإجابة الصحيحة", "المهارة"], ["ناتج ٧ × ٨ =", "٥٤", "٥٦", "٦٤", "٤٨", "ب", "الضرب"]]); };
  }

  /* ---------- طباعة الاختبار للمعلم ----------
     ورقة A4 جاهزة للطباعة أو الحفظ PDF من نافذة الطباعة، لمراجعة الاختبار مع الطلاب بعد أدائه.
     نسختان: ورقة الطالب بلا إجابات، ونسخة المعلم بالمفاتيح (تُجلب من الخادم بصلاحية المعلم فقط). */
  var PF = { grade: "", source: "model", model: "", section: "all", version: "student" };
  function printFx(s) {
    return String(s == null ? "" : s).replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g,
      '<span class="fr"><span>$1</span><span>$2</span></span>');
  }
  function printImg(name, wide) {
    if (!name) return "";
    var src = /^https?:\/\//.test(name) ? name : (NAFS.img && NAFS.img[name]) || name;
    return '<img class="paper-img' + (wide ? " wide" : "") + '" src="' + esc(src) + '" alt="">';
  }
  function paperGradeLabel(g, en) {
    if (!en) return (U.GRADES_AR || U.GRADES)[g];
    var n = (g.match(/\d+/) || [""])[0];
    var who = U.isGirls(g) ? "International Girls" : "International Boys";
    return (U.isKangaroo(g) ? "Kangaroo Grade " : "Grade ") + n + " – " + who;
  }
  function buildPaper(o) {
    var en = o.en, teacher = o.version === "teacher";
    var L = en ? U.LETTERS_EN : U.LETTERS;
    var today = new Date(), iso = today.getFullYear() + "-" +
      ("0" + (today.getMonth() + 1)).slice(-2) + "-" + ("0" + today.getDate()).slice(-2);
    var totalQ = o.sections.reduce(function (a, s) { return a + s.questions.length; }, 0);
    var head = '<div class="paper-head"><img src="emblem.jpg" alt=""><div class="paper-head-t">' +
      "<b>" + (en ? "Modern Generations Advanced Schools" : "مدارس أجيال الحديثة المتطورة") + "</b>" +
      "<span>" + (en ? "NAFS Exam &amp; Training Platform" : "منصة نافس للاختبارات والتدريب") + "</span></div>" +
      '<div class="paper-kind' + (teacher ? " teacher" : "") + '">' +
      (teacher ? (en ? "Teacher copy – answer key" : "نسخة المعلم – بالمفاتيح")
               : (en ? "Student paper" : "ورقة الطالب")) + "</div></div>" +
      '<h2 class="paper-title">' + esc(o.title) + "</h2>" +
      '<table class="paper-meta"><tr>' +
      "<td><b>" + (en ? "Grade" : "الصف") + ":</b> " + esc(paperGradeLabel(o.grade, en)) + "</td>" +
      "<td><b>" + (en ? "Subject" : "المادة") + ":</b> " + esc(o.sections.map(function (s) { return s.title; }).join(en ? ", " : "، ")) + "</td>" +
      "<td><b>" + (en ? "Questions" : "عدد الأسئلة") + ":</b> " + totalQ + "</td>" +
      "<td><b>" + (en ? "Date" : "التاريخ") + ":</b> " + iso + "</td></tr></table>" +
      (teacher
        ? '<p class="paper-warn">' + (en
            ? "⚠ Teacher copy with the answer key. Do not hand it to students while the exam is still open."
            : "⚠ نسخة معلم بالمفاتيح. لا تُسلَّم للطلاب ما دام الاختبار مفتوحًا.") + "</p>"
        : '<div class="paper-student"><span>' + (en ? "Student name" : "اسم الطالب") + ': <i></i></span>' +
          "<span>" + (en ? "Class" : "الفصل") + ': <i class="sm"></i></span>' +
          "<span>" + (en ? "Student ID" : "رقم الطالب") + ': <i class="sm"></i></span></div>') +
      (o.note ? '<p class="paper-note">' + esc(o.note) + "</p>" : "");
    var body = o.sections.map(function (sec) {
      var lastP = null;
      var qs = sec.questions.map(function (q, i) {
        var pass = "";
        if (q.p && sec.passages && sec.passages[q.p] && q.p !== lastP) {
          lastP = q.p;
          var p = sec.passages[q.p];
          pass = '<div class="paper-passage"><h4>' + esc(p.title || "") + "</h4>" + (p.text || "") + "</div>";
        }
        var opts = (q.o || []).map(function (op, j) {
          var ok = teacher && q.a === j;
          return '<li class="' + (ok ? "ok" : "") + '"><span class="paper-letter">' + L[j] + "</span>" +
            '<span class="paper-opt">' + (o.escText ? esc(op) : printFx(op)) + "</span>" +
            (ok ? '<b class="paper-check">✓</b>' : "") + "</li>";
        }).join("");
        return pass + '<div class="paper-q"><div class="paper-q-head"><b>' +
          (en ? "Question " : "السؤال ") + (i + 1) + "</b>" +
          (q.skill ? '<span class="paper-skill">' + esc(q.skill) + "</span>" : "") + "</div>" +
          '<div class="paper-q-text q-text">' + (o.escText ? esc(q.t) : printFx(q.t)) + "</div>" +
          printImg(q.img, q.wide) + printImg(q.oimg, true) +
          '<ol class="paper-opts' + (q.oi ? " grid2" : "") + '">' + opts + "</ol>" +
          (teacher && q.explain ? '<p class="paper-explain"><b>' + (en ? "Explanation: " : "الشرح: ") + "</b>" + esc(q.explain) + "</p>" : "") +
          "</div>";
      }).join("");
      var keyTable = "";
      if (teacher) {
        var cells = sec.questions.map(function (q, i) {
          return "<td><small>" + (i + 1) + "</small><b>" + (q.a == null || q.a < 0 ? "–" : L[q.a]) + "</b></td>";
        });
        var rows = [];
        for (var r = 0; r < cells.length; r += 10) rows.push("<tr>" + cells.slice(r, r + 10).join("") + "</tr>");
        keyTable = '<div class="paper-key"><h4>' + (en ? "Answer key" : "مفتاح الإجابة") +
          (o.sections.length > 1 ? " – " + esc(sec.title) : "") + '</h4><table>' + rows.join("") + "</table></div>";
      }
      return (o.sections.length > 1
        ? '<h3 class="paper-sec">' + esc(sec.title) +
          (sec.minutes ? " <small>(" + sec.minutes + (en ? " min" : " دقيقة") + ")</small>" : "") + "</h3>" : "") +
        qs + keyTable;
    }).join("");
    return '<article class="exam-paper ' + (en ? "digits-lat" : "digits-ar") + '" dir="' + (en ? "ltr" : "rtl") +
      '" lang="' + (en ? "en" : "ar") + '">' + head + body +
      '<footer class="paper-foot">' + (en
        ? "Faten Software Solutions · Management: Eng. Faten Elsaid Elbeyaly"
        : "فاتن للحلول البرمجية · إدارة: المهندسة فاتن السعيد البيلي") + "</footer></article>";
  }
  function renderPrint() {
    var el = shell("print", "");
    var gs = myGrades();
    if (!gs.length) { el.innerHTML = '<div class="panel">لم تُحدَّد لك صفوف أو مواد بعد. تواصل مع مشرف المنصة.</div>'; return; }
    if (gs.indexOf(PF.grade) < 0) { PF.grade = gs[0]; PF.model = ""; PF.section = "all"; }
    var g = PF.grade, gm = grade(g), en = U.isIntl(g);
    var models = (gm ? gm.models : []).filter(function (m) { return !m.placeholder; });
    if (PF.source === "model" && !models.some(function (m) { return m.id === PF.model; }))
      PF.model = models.length ? models[0].id : "";
    var model = models.find(function (m) { return m.id === PF.model; });
    var mySecs = model ? model.sections.filter(function (s) { return mySubjects(g).indexOf(s.id) >= 0; }) : [];
    if (PF.source === "model" && PF.section !== "all" && !mySecs.some(function (s) { return s.id === PF.section; }))
      PF.section = "all";
    if (PF.source === "bank" && mySubjects(g).indexOf(PF.section) < 0) PF.section = mySubjects(g)[0] || "";
    el.innerHTML = '<h1 class="dtitle">🖨 طباعة الاختبار</h1>' +
      '<p class="muted">اطبع الاختبار الذي أدّاه الطلاب لمراجعته معهم: <b>ورقة الطالب</b> بلا إجابات، أو <b>نسخة المعلم</b> بالمفاتيح وجدول الإجابات. تظهر لك صفوفك وموادك فقط، والمفاتيح تُجلب من الخادم بصلاحيتك ولا توجد في ملفات الموقع.</p>' +
      '<div class="panel print-controls"><div class="filters">' +
      '<div class="field"><label>الصف / القسم</label><select id="pr_g">' + gradeOptions(gs, g) + "</select></div>" +
      '<div class="field"><label>مصدر الاختبار</label><select id="pr_src">' +
        opt("model", "نموذج جاهز (نافس / كانجارو)", PF.source) +
        opt("bank", "اختبار مولّد من بنك الأسئلة", PF.source) + "</select></div>" +
      (PF.source === "model"
        ? '<div class="field"><label>النموذج</label><select id="pr_m">' +
            (models.length ? models.map(function (m) { return opt(m.id, m.title, PF.model); }).join("")
                           : opt("", "لا نماذج بعد", "")) + "</select></div>" +
          '<div class="field"><label>المادة</label><select id="pr_s">' +
            opt("all", mySecs.length > 1 ? "الاختبار كاملًا (موادك)" : "المادة كاملة", PF.section) +
            mySecs.map(function (s) { return opt(s.id, s.title + " فقط", PF.section); }).join("") + "</select></div>"
        : '<div class="field"><label>المادة</label><select id="pr_s">' +
            mySubjects(g).map(function (s) { return opt(s, U.SUBJECTS[s] || s, PF.section); }).join("") + "</select></div>") +
      '<div class="field"><label>النسخة</label><select id="pr_v">' +
        opt("student", "ورقة الطالب (بلا إجابات)", PF.version) +
        opt("teacher", "نسخة المعلم (بالمفاتيح)", PF.version) + "</select></div>" +
      "</div>" +
      '<div class="quick"><button class="btn btn-primary" id="pr_prep">📄 تحضير الورقة</button>' +
      '<button class="btn btn-dark" id="pr_go" disabled>🖨 طباعة / حفظ PDF</button></div>' +
      '<p class="muted small">من نافذة الطباعة اختر الطابعة، أو «حفظ كـ PDF» لحفظ ملف. الورقة A4 بأرقام صفحات، والأرقام عربية في الأقسام العربية وغربية في العالمية.</p></div>' +
      '<div id="pr_warn"></div><div id="pr_paper"></div>';
    function clearPaper() {
      $("#pr_paper").innerHTML = ""; $("#pr_warn").innerHTML = "";
      $("#pr_go").disabled = true;
      document.body.classList.remove("printing-exam");
    }
    $("#pr_g").onchange = function () { PF.grade = this.value; PF.model = ""; PF.section = "all"; renderPrint(); };
    $("#pr_src").onchange = function () { PF.source = this.value; PF.section = PF.source === "bank" ? "" : "all"; renderPrint(); };
    if ($("#pr_m")) $("#pr_m").onchange = function () { PF.model = this.value; PF.section = "all"; renderPrint(); };
    $("#pr_s").onchange = function () { PF.section = this.value; clearPaper(); };
    $("#pr_v").onchange = function () { PF.version = this.value; clearPaper(); };
    $("#pr_go").onclick = function () { window.print(); };
    $("#pr_prep").onclick = function () {
      var btn = this, teacher = PF.version === "teacher";
      clearPaper();
      function show(paperHTML, open) {
        function render() {
          $("#pr_paper").innerHTML = paperHTML;
          $("#pr_go").disabled = false;
          document.body.classList.add("printing-exam");
          U.applyDigits($("#pr_paper"));
          $("#pr_paper").scrollIntoView({ behavior: "smooth" });
        }
        if (teacher && open) {
          $("#pr_warn").innerHTML = '<div class="panel locked-note">⚠ هذا الاختبار ما زال مفتوحًا للطلاب حاليًا. نسخة المعلم فيها المفاتيح، فلا تُسلَّم ولا تُعرض للطلاب حتى يُغلق الاختبار.</div>';
          U.modal("الاختبار ما زال مفتوحًا",
            "هذا الاختبار مفتوح للطلاب حاليًا، ونسخة المعلم تحتوي مفاتيح الإجابة. تأكد أنها للمراجعة معك فقط ولن تصل إلى الطلاب قبل إغلاق الاختبار.",
            [{ t: "إلغاء" }, { t: "متابعة التحضير", cls: "btn-primary", fn: render }]);
        } else render();
      }
      busy(btn, true, "جارٍ التحضير…");
      var done = function () { busy(btn, false); };
      if (PF.source === "bank") {
        api("printExam", { grade: g, source: "bank", section: PF.section, withKeys: teacher }).then(function (r) {
          done();
          if (!r.questions.length) { U.toast("لا أسئلة منشورة في البنك لهذا الصف والمادة بعد", true); return; }
          show(buildPaper({ grade: g, en: en, version: PF.version, escText: true,
            title: (en ? "Question-bank exam – " : "اختبار مولّد من بنك الأسئلة – ") + (en ? (U.SUBJECTS_EN[PF.section] || PF.section) : (U.SUBJECTS[PF.section] || PF.section)),
            note: en ? "Each student received a different random set from these published bank questions; this paper lists the full set used, for review with the class."
                     : "كل طالب حصل على مجموعة مختلفة مختارة عشوائيًا من أسئلة البنك المنشورة هذه؛ والورقة تعرض المجموعة المستخدمة كاملة للمراجعة مع الطلاب.",
            sections: [{ id: PF.section, title: en ? (U.SUBJECTS_EN[PF.section] || PF.section) : (U.SUBJECTS[PF.section] || PF.section), questions: r.questions }]
          }), r.open);
        }).catch(function (e) { done(); fail(e); });
        return;
      }
      if (!model) { done(); U.toast("لا نماذج جاهزة لهذا الصف بعد", true); return; }
      var secs = PF.section === "all" ? mySecs : mySecs.filter(function (s) { return s.id === PF.section; });
      if (!secs.length) { done(); U.toast("ليست لديك مادة في هذا النموذج", true); return; }
      function paperWith(keys) {
        return buildPaper({ grade: g, en: en, version: PF.version,
          title: model.title + (model.note ? " – " + model.note : ""),
          sections: secs.map(function (s) {
            var key = keys && keys[s.id];
            return { id: s.id, title: s.title, minutes: s.minutes, passages: s.passages,
              questions: s.questions.map(function (q, i) {
                var c = {}; Object.keys(q).forEach(function (k) { c[k] = q[k]; });
                if (teacher && key) c.a = "ABCDE".indexOf(key.charAt(i));
                return c;
              }) };
          }) });
      }
      if (!teacher) { done(); show(paperWith(null), false); return; }
      api("printExam", { grade: g, source: "model", model: PF.model,
        sections: secs.map(function (s) { return s.id; }), withKeys: true })
        .then(function (r) { done(); show(paperWith(r.keys), r.open); })
        .catch(function (e) { done(); fail(e); });
    };
  }


  /* ---------- مراجعة مفاتيح الإجابة (v27) ----------
     تتبّع حالة مراجعة المعلمين للمفاتيح التي حُلّت اجتهادًا: Model 2 وModel 3
     في العالمي، ونماذج كانجارو. لا تُجلب أي مفاتيح هنا ولا تُعرض؛ المراجعة
     تتم من نسخة المعلم (طباعة الاختبار) أو تحليل الأسئلة، وتُسجَّل الحالة فقط.
     الحفظ على هذا الجهاز (localStorage) مع تصدير/استيراد JSON للتجميع. */
  var KR_STATUSES = [["todo", "لم تبدأ"], ["doing", "قيد المراجعة"], ["done", "تمت المراجعة"], ["fix", "تحتاج تصحيحًا"]];
  var KRF = { group: "", status: "" };
  function krLoad() { var s = U.load("nafs:keyReview:v1", {}); return (s && typeof s === "object") ? s : {}; }
  function krSave(s) { U.save("nafs:keyReview:v1", s); }
  function keyReviewItems() {
    var seen = {}, items = [];
    myGrades().forEach(function (g) {
      var dg = U.dataGrade(g), gm = grade(g);
      if (!gm) return;
      gm.models.forEach(function (m) {
        var group = null;
        if (m.id === "m2") group = "Model 2 – عالمي";
        else if (m.id === "m3") group = "Model 3 – عالمي";
        else if (U.isKangaroo(g)) group = U.isIntl(g) ? "كانجارو عالمي" : "كانجارو أهلي";
        if (!group) return;
        m.sections.forEach(function (s) {
          if (mySubjects(g).indexOf(s.id) < 0) return;
          var key = dg + ":" + m.id + ":" + s.id;
          if (seen[key]) return;
          seen[key] = 1;
          var label;
          if (U.isKangaroo(g)) {
            var base = parseInt(String(dg).replace(/\D/g, ""), 10);
            label = group + " – صفوف " + base + "–" + (base + 1);
          } else label = U.GRADES[dg] || dg;
          items.push({ key: key, group: group, grade: dg, gradeTitle: label,
            model: m.id, modelTitle: m.title, subject: s.id,
            subjectTitle: s.title || U.SUBJECTS[s.id] || s.id,
            questions: (s.questions || []).length });
        });
      });
    });
    var order = { "Model 2 – عالمي": 0, "Model 3 – عالمي": 1, "كانجارو أهلي": 2, "كانجارو عالمي": 3 };
    return items.sort(function (a, b) {
      return (order[a.group] - order[b.group]) || a.grade.localeCompare(b.grade) ||
        a.model.localeCompare(b.model) || a.subject.localeCompare(b.subject);
    });
  }
  function renderKeyReview() {
    var el = shell("keys", "");
    var items = keyReviewItems(), state = krLoad();
    var groups = [];
    items.forEach(function (it) { if (groups.indexOf(it.group) < 0) groups.push(it.group); });
    if (KRF.group && groups.indexOf(KRF.group) < 0) KRF.group = "";
    var counts = { todo: 0, doing: 0, done: 0, fix: 0 };
    items.forEach(function (it) {
      var st = (state[it.key] || {}).status;
      counts[counts[st] !== undefined ? st : "todo"]++;
    });
    var shown = items.filter(function (it) {
      var st = (state[it.key] || {}).status || "todo";
      return (!KRF.group || it.group === KRF.group) && (!KRF.status || st === KRF.status);
    });
    var pct = items.length ? Math.round(counts.done / items.length * 100) : 0;
    el.innerHTML = '<h1 class="dtitle">🔑 قائمة مراجعة مفاتيح الإجابة</h1>' +
      '<p class="muted">تتبّع مراجعة المعلمين لمفاتيح النماذج التي حُلّت اجتهادًا (Model 2 وModel 3 عالمي، وكانجارو) قبل اعتمادها نهائيًا. هذه الصفحة لا تعرض أي مفتاح إجابة؛ المراجعة نفسها تتم من نسخة المعلم في «طباعة الاختبار» أو تحليل الأسئلة في التقارير، وتُسجَّل هنا الحالة فقط.</p>' +
      '<div class="notice" style="margin:12px 0">💾 تُحفظ الحالات على هذا الجهاز والمتصفح فقط، ولا تُرسل إلى الخادم. صدّر نسخة JSON وشاركها مع المشرف، أو استورد نسخة وصلتك، حتى تتجمع المراجعات في مكان واحد.</div>' +
      '<p class="muted small">تظهر لك بنود صفوفك وموادك فقط.</p>' +
      '<div class="kpis">' +
      '<div class="kpi"><small>اكتملت</small><b>' + ar(counts.done) + " / " + ar(items.length) + "</b><span>" + ar(pct) + "٪ من بنود نطاقك</span></div>" +
      '<div class="kpi"><small>قيد المراجعة</small><b>' + ar(counts.doing) + "</b></div>" +
      '<div class="kpi"><small>تحتاج تصحيحًا</small><b>' + ar(counts.fix) + "</b></div>" +
      '<div class="kpi"><small>لم تبدأ</small><b>' + ar(counts.todo) + "</b></div></div>" +
      '<div class="bar" style="height:12px;margin:12px 0"><span style="width:' + pct + '%"></span></div>' +
      '<div class="filters panel">' +
      '<div class="field"><label>المجموعة</label><select id="krg">' + opt("", "كل المجموعات", KRF.group) +
        groups.map(function (g) { return opt(g, g, KRF.group); }).join("") + "</select></div>" +
      '<div class="field"><label>الحالة</label><select id="krs">' + opt("", "كل الحالات", KRF.status) +
        KR_STATUSES.map(function (p) { return opt(p[0], p[1], KRF.status); }).join("") + "</select></div>" +
      '<div class="field grow"><label>بحث</label><input id="krq" class="inp" placeholder="بحث في القائمة"></div>' +
      '<button class="btn btn-light" id="krXlsx">⬇ تصدير القائمة إكسل</button>' +
      '<button class="btn btn-light" id="krExport">⬇ تصدير نسخة JSON</button>' +
      '<button class="btn btn-light" id="krImportBtn">⬆ استيراد نسخة JSON</button>' +
      '<input type="file" id="krImport" accept=".json,application/json" hidden></div>' +
      (items.length
        ? '<div class="panel" style="margin-top:14px"><div class="tbl-wrap"><table class="tbl kr-tbl"><thead><tr>' +
          "<th>المجموعة</th><th>الصف</th><th>النموذج</th><th>المادة</th><th>عدد الأسئلة</th><th>الحالة</th><th>المراجع</th><th>تاريخ المراجعة</th><th>ملحوظات</th></tr></thead><tbody>" +
          shown.map(function (it) {
            var r = state[it.key] || {}, st = counts[r.status] !== undefined ? r.status : "todo";
            return '<tr data-kr="' + esc(it.key) + '" data-search="' + esc((it.group + " " + it.gradeTitle + " " + it.modelTitle + " " + it.subjectTitle + " " + (r.reviewer || "")).toLowerCase()) + '">' +
              "<td>" + esc(it.group) + "</td><td>" + esc(it.gradeTitle) + "</td><td>" + esc(it.modelTitle) + "</td><td>" + esc(it.subjectTitle) + "</td><td>" + ar(it.questions) + "</td>" +
              '<td><select class="inp kr-status kr-' + st + '" aria-label="الحالة">' +
                KR_STATUSES.map(function (p) { return opt(p[0], p[1], st); }).join("") + "</select></td>" +
              '<td><input class="inp kr-reviewer" value="' + esc(r.reviewer || "") + '" placeholder="اسم المعلم المراجع"></td>' +
              '<td><input type="date" class="inp kr-date" value="' + esc(r.date || "") + '"></td>' +
              '<td><input class="inp kr-notes" value="' + esc(r.notes || "") + '" placeholder="' + (U.lang() === "en" ? "Short note (optional)" : "ملحوظة قصيرة (اختياري)") + '"></td></tr>';
          }).join("") + "</tbody></table></div></div>"
        : '<div class="panel empty-state"><p>لا بنود مراجعة في نطاقك.</p></div>');
    $("#krg").onchange = function () { KRF.group = this.value; renderKeyReview(); };
    $("#krs").onchange = function () { KRF.status = this.value; renderKeyReview(); };
    $("#krq").oninput = function () {
      var q = this.value.trim().toLowerCase();
      $all("[data-kr]", el).forEach(function (row) {
        row.style.display = (!q || row.getAttribute("data-search").indexOf(q) >= 0) ? "" : "none";
      });
    };
    $all("[data-kr]", el).forEach(function (row) {
      var saveRow = function () {
        var st2 = krLoad(), key = row.getAttribute("data-kr");
        var status = $(".kr-status", row).value;
        var reviewer = $(".kr-reviewer", row).value.trim().slice(0, 80);
        var date = $(".kr-date", row).value;
        var notes = $(".kr-notes", row).value.trim().slice(0, 200);
        if (status !== "todo" && !reviewer) reviewer = ME.name || ME.username || "";
        if (status === "done" && !date) date = new Date().toISOString().slice(0, 10);
        st2[key] = { status: status, reviewer: reviewer, date: date, notes: notes,
          updatedAt: Date.now(), updatedBy: ME.username || "" };
        krSave(st2);
        U.toast("تم حفظ حالة المراجعة على هذا الجهاز");
        renderKeyReview();
      };
      $all("select, input", row).forEach(function (inp) { inp.onchange = saveRow; });
    });
    $("#krXlsx").onclick = function () {
      var st3 = krLoad();
      download("قائمة مراجعة المفاتيح", [["المجموعة", "الصف", "النموذج", "المادة", "عدد الأسئلة", "الحالة", "المراجع", "تاريخ المراجعة", "ملحوظات"]]
        .concat(items.map(function (it) {
          var r = st3[it.key] || {};
          var stt = KR_STATUSES.filter(function (p) { return p[0] === r.status; })[0];
          return [it.group, it.gradeTitle, it.modelTitle, it.subjectTitle, it.questions,
            stt ? stt[1] : "لم تبدأ", r.reviewer || "", r.date || "", r.notes || ""];
        })));
    };
    $("#krExport").onclick = function () {
      var payload = { app: "nafs-key-review", version: 1, exportedAt: new Date().toISOString(), items: krLoad() };
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      a.download = "nafs-key-review.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    };
    $("#krImportBtn").onclick = function () { $("#krImport").click(); };
    $("#krImport").onchange = function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result || ""));
          var incoming = (data && data.items && typeof data.items === "object") ? data.items : data;
          if (!incoming || typeof incoming !== "object") throw new Error("bad");
          var cur = krLoad(), n = 0;
          Object.keys(incoming).forEach(function (k) {
            var r = incoming[k];
            if (!r || typeof r !== "object") return;
            if (!KR_STATUSES.some(function (p) { return p[0] === r.status; })) return;
            if (cur[k] && (+cur[k].updatedAt || 0) > (+r.updatedAt || 0)) return;
            cur[k] = { status: r.status,
              reviewer: String(r.reviewer || "").slice(0, 80),
              date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || "") ? r.date : "",
              notes: String(r.notes || "").slice(0, 200),
              updatedAt: +r.updatedAt || Date.now(),
              updatedBy: String(r.updatedBy || "").slice(0, 40) };
            n++;
          });
          krSave(cur);
          U.toast("تم استيراد " + ar(n) + " بندًا من النسخة");
          renderKeyReview();
        } catch (e) { U.toast("ملف الاستيراد غير صالح", true); }
      };
      reader.readAsText(f);
    };
  }


  /* ---------- خطة التدخل التلقائية (v28) ----------
     تُبنى من نتائج الاختبار وتحليل الأسئلة/المهارات داخل نطاق المستخدم فقط
     (نفس بيانات التقارير وصلاحياتها). الحفظ في جدول المنصة عبر الخادم
     (ورقة «خطط التدخل») مع فرض النطاق خادميًا؛ وإن لم يُلصق سكريبت v28 بعد
     تُحفظ على الجهاز مع تصدير/استيراد JSON وزر رفعها للخادم لاحقًا.
     المجموعات: يحتاج دعمًا <٥٠٪، قيد المتابعة ٥٠–٦٤٪، متمكن ٦٥–٨٤٪، إتقان ≥٨٥٪.
     المستهدفون في خطة المهارة: إتقانهم لها <٦٥٪. */
  var IV_STATUSES = ["لم تبدأ", "جارية", "اكتملت", "مؤجلة"];
  var IVF = { grade: "", subject: "", model: "", cls: "", year: "" };
  var IV = { server: null, plans: [], drafts: [], analysis: null, list: [], modelTitle: "" };
  function ivLocalLoad() { var v = U.load("nafs:interventions:v1", []); return Array.isArray(v) ? v : []; }
  function ivLocalSave(plans) { U.save("nafs:interventions:v1", plans); }
  function ivLoadPlans() {
    return api("listInterventions").then(function (plans) {
      IV.server = true; return Array.isArray(plans) ? plans : [];
    }).catch(function (e) {
      if (/إجراء غير معروف|SESSION/.test(e.message || "") && !/SESSION/.test(e.message || "")) {
        IV.server = false; return ivLocalLoad();
      }
      if (/إجراء غير معروف/.test(e.message || "")) { IV.server = false; return ivLocalLoad(); }
      throw e;
    });
  }
  function ivSavePlan(plan) {
    if (IV.server) return api("saveIntervention", { plan: plan }).then(function (saved) { return saved; });
    var plans = ivLocalLoad(), i = plans.findIndex(function (p) { return p.id === plan.id; });
    plan.updated = new Date().toISOString().slice(0, 16).replace("T", " ");
    if (i >= 0) plans[i] = plan; else plans.push(plan);
    ivLocalSave(plans); return Promise.resolve(plan);
  }
  function ivDeletePlan(id) {
    if (IV.server) return api("deleteIntervention", { id: id });
    ivLocalSave(ivLocalLoad().filter(function (p) { return p.id !== id; }));
    return Promise.resolve(true);
  }
  function ivGroup(pct) {
    return pct < 50 ? "يحتاج دعمًا" : pct < 65 ? "قيد المتابعة" : pct < 85 ? "متمكن" : "إتقان";
  }
  function ivStrip(h) {
    return String(h || "").replace(/<[^>]+>/g, " ").replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g, "$1/$2").replace(/\s+/g, " ").trim();
  }
  /* تحليل مهارات: لكل مهارة إتقان عام وقائمة طلابها المستهدفين، وأصعب الأسئلة */
  function ivAnalyze(list, keysStr, bankQs) {
    var skills = {}, qstats = [];
    function addQ(skill, qi, okByStu) {
      var n = 0, ok = 0;
      list.forEach(function (x) {
        var r = okByStu(x); if (r === null) return;
        n++; if (r) ok++;
        if (skill) {
          var sk = skills[skill] || (skills[skill] = { skill: skill, ok: 0, n: 0, stu: {} });
          sk.n++; if (r) sk.ok++;
          var st = sk.stu[x.id] || (sk.stu[x.id] = { id: x.id, name: x.name, cls: x.cls || "", ok: 0, n: 0, pct: x.pct });
          st.n++; if (r) st.ok++;
        }
      });
      if (n) qstats.push({ i: qi, skill: skill || "", n: n, p: Math.round(ok / n * 100) });
    }
    if (IVF.model === "bank" || String(IVF.model).indexOf("bank-") === 0) {
      var byId = {}; (bankQs || []).forEach(function (q) { byId[q.id] = q; });
      var seen = {};
      list.forEach(function (x) {
        String(x.qids || "").split(",").filter(Boolean).forEach(function (qid, i) {
          if (seen[qid]) return; seen[qid] = 1;
          var q = byId[qid]; if (!q) return;
          addQ(String(q.skill || "").trim(), i, function (y) {
            var ids = String(y.qids || "").split(",").filter(Boolean), j = ids.indexOf(qid);
            if (j < 0) return null;
            var c = (y.answers || "").charAt(j); if (!c) return null;
            return "ABCDE".indexOf(c) === q.a;
          });
        });
      });
    } else {
      var gm = grade(IVF.grade), m = gm && gm.models.find(function (x) { return x.id === IVF.model; });
      var sec = m && m.sections.find(function (x) { return x.id === IVF.subject; });
      if (sec && keysStr) sec.questions.forEach(function (q, i) {
        addQ(String(q.skill || "").trim(), i, function (y) {
          var c = (y.answers || "").charAt(i); if (!c) return null;
          return "ABCDE".indexOf(c) === "ABCDE".indexOf(keysStr.charAt(i));
        });
      });
    }
    var skillList = Object.keys(skills).map(function (k) {
      var sk = skills[k];
      var targets = Object.keys(sk.stu).map(function (id) {
        var t = sk.stu[id]; t.skillPct = t.n ? Math.round(t.ok / t.n * 100) : 0; return t;
      }).filter(function (t) { return t.skillPct < 65; })
        .sort(function (a, b) { return a.skillPct - b.skillPct || a.pct - b.pct; });
      return { skill: sk.skill, ok: sk.ok, n: sk.n, pct: sk.n ? Math.round(sk.ok / sk.n * 100) : 0, targets: targets };
    }).sort(function (a, b) { return a.pct - b.pct; });
    return { skills: skillList, hard: qstats.slice().sort(function (a, b) { return a.p - b.p; }).slice(0, 5),
      hasSkill: skillList.length > 0 };
  }
  function ivActivity(subject, skill, hardQs) {
    var en = U.lang() === "en";
    var subjName = en ? (U.SUBJECTS_EN[subject] || subject) : (U.SUBJECTS[subject] || subject);
    var hard = hardQs && hardQs.length ? hardQs.map(function (q) { return q.i + 1; }).join(en ? ", " : "، ") : "";
    if (en) return [
      "1) Diagnose: review the hardest questions together (" + (hard ? "questions " + hard : "from the item analysis") + ") and name the common error in “" + skill + "”.",
      "2) Guided practice: teacher models two " + subjName + " examples on this skill, thinking aloud step by step.",
      "3) Paired practice: target students solve graded exercises on the skill (easy → medium), teacher circulates and corrects immediately.",
      "4) Independent check: short exit ticket (5 questions on the skill); students below 65% join the next session's support group.",
      "5) Homework: one training set on the skill from the platform training page before the reassessment."
    ].join("\n");
    return [
      "١) تشخيص: مراجعة أصعب الأسئلة مع الطلاب (" + (hard ? "الأسئلة " + hard : "من تحليل الأسئلة") + ") وتسمية الخطأ الشائع في «" + skill + "».",
      "٢) شرح موجّه: يعرض المعلم مثالين في " + subjName + " على المهارة خطوة بخطوة مع التفكير بصوت مرتفع.",
      "٣) تدريب ثنائي: يحل الطلاب المستهدفون تمارين متدرجة على المهارة (سهل ← متوسط) والمعلم يتنقل ويصحح فورًا.",
      "٤) تحقق مستقل: بطاقة خروج قصيرة (٥ أسئلة على المهارة)؛ ومن دون ٦٥٪ ينضم لمجموعة دعم الحصة التالية.",
      "٥) واجب: مجموعة تدريب واحدة على المهارة من صفحة التدريب بالمنصة قبل إعادة القياس."
    ].join("\n");
  }
  function ivReassess(subject, skill) {
    var en = U.lang() === "en";
    var base = U.siteBase() + U.gradePage(IVF.grade) + "#/train";
    if (en) return "Short reassessment (10 questions) on “" + skill + "” — created by the general supervisor from Exam setup (question-bank exam filtered by this skill when available), or the same model section in training: " + base + " — target: at least 65% skill mastery.";
    return "إعادة قياس قصيرة (١٠ أسئلة) على «" + skill + "» — ينشئها المشرف العام من «إعداد الاختبارات» (اختبار بنك أسئلة مصفّى بهذه المهارة إن توفرت)، أو قسم النموذج نفسه في التدريب: " + base + " — الهدف: إتقان مهارة ٦٥٪ على الأقل.";
  }
  function ivMakeDrafts() {
    var a = IV.analysis, list = IV.list;
    var weak = a.skills.filter(function (sk) { return sk.pct < 65 && sk.targets.length; });
    var drafts = [];
    function dose(pct) {
      return pct < 40 ? { sessions: 4, minutes: 45, days: 14 }
        : pct < 55 ? { sessions: 3, minutes: 40, days: 12 } : { sessions: 2, minutes: 35, days: 10 };
    }
    function mk(skill, pct, targets) {
      var d = dose(pct), date = new Date(); date.setDate(date.getDate() + d.days);
      return { id: "IV" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 10000),
        created: new Date().toISOString().slice(0, 16).replace("T", " "), updated: "",
        createdBy: ME.name || ME.username, grade: IVF.grade, subject: IVF.subject,
        section: U.gradeSection(IVF.grade), model: IVF.model, modelTitle: IV.modelTitle,
        cls: IVF.cls || "", year: IVF.year || "", skill: skill, mastery: pct,
        targets: targets.map(function (t) { return { id: t.id, name: t.name, cls: t.cls || "", skillPct: t.skillPct, pct: t.pct }; }),
        activity: ivActivity(IVF.subject, skill, a.hard), sessions: d.sessions, minutes: d.minutes,
        reassessDate: date.toISOString().slice(0, 10), reassess: ivReassess(IVF.subject, skill),
        owner: ME.name || "", status: "لم تبدأ", notes: "" };
    }
    if (weak.length) weak.forEach(function (sk) { drafts.push(mk(sk.skill, sk.pct, sk.targets)); });
    else if (list.length) {
      var avg = Math.round(list.reduce(function (x, y) { return x + y.pct; }, 0) / list.length);
      var targets = list.filter(function (x) { return x.pct < 65; })
        .sort(function (x, y) { return x.pct - y.pct; })
        .map(function (x) { return { id: x.id, name: x.name, cls: x.cls || "", skillPct: x.pct, pct: x.pct }; });
      if (targets.length) drafts.push(mk((U.SUBJECTS[IVF.subject] || IVF.subject) + " – المادة كاملة", avg, targets));
    }
    return drafts;
  }
  function ivPlanCard(p, isDraft) {
    var targets = (p.targets || []).map(function (t, i) {
      return "<tr><td>" + ar(i + 1) + "</td><td><b>" + esc(t.name) + '</b><br><small class="muted no-digits" dir="ltr">' + esc(t.id) + "</small></td><td>" +
        ar(t.cls || "—") + "</td><td>" + ar(t.skillPct) + "٪</td><td>" + ar(t.pct) + "٪</td><td>" + ivGroup(t.skillPct) + "</td>" +
        (isDraft ? '<td><button type="button" class="btn btn-light btn-xs" data-iv-remove="' + esc(p.id) + ":" + esc(t.id) + '">إزالة من القائمة</button></td>' : "") + "</tr>";
    }).join("");
    var f = function (label, inner) { return '<div class="field"><label>' + label + "</label>" + inner + "</div>"; };
    var inp = function (key, val, type) {
      return '<input class="inp" type="' + (type || "text") + '" data-iv="' + key + '" value="' + esc(val == null ? "" : val) + '">';
    };
    return '<div class="panel iv-plan" data-iv-plan="' + esc(p.id) + '">' +
      '<h2 class="ptitle">🧭 ' + esc(U.GRADE_SHORT[p.grade] || p.grade) + " · " + esc(U.SUBJECTS[p.subject] || p.subject) +
      " · " + esc(p.skill) + "</h2>" +
      '<p class="muted small">' + esc(U.SECTIONS[p.section] || "") + (p.modelTitle ? " · " + esc(p.modelTitle) : "") +
      (p.cls ? " · الفصل " + ar(p.cls) : "") + " · إتقان المهارة " + ar(p.mastery) + "٪ · " +
      ar((p.targets || []).length) + " طالبًا مستهدفًا" +
      (p.created ? " · تاريخ الإنشاء " + ar(p.created) : "") + (p.createdBy ? " · أنشأها " + esc(p.createdBy) : "") + "</p>" +
      '<details><summary><b>قائمة الطلاب المستهدفين (' + ar((p.targets || []).length) + ")</b></summary>" +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>الطالب</th><th>الفصل</th><th>نسبة المهارة</th><th>نتيجة الاختبار</th><th>المجموعة</th>' +
      (isDraft ? "<th></th>" : "") + "</tr></thead><tbody>" + targets + "</tbody></table></div></details>" +
      f("النشاط العلاجي المقترح", '<textarea class="inp" rows="6" data-iv="activity">' + esc(p.activity || "") + "</textarea>") +
      '<div class="form-grid">' +
      f("عدد الحصص", inp("sessions", p.sessions, "number")) +
      f("مدة الحصة (دقيقة)", inp("minutes", p.minutes, "number")) +
      f("تاريخ إعادة القياس", inp("reassessDate", p.reassessDate, "date")) +
      f("المسؤول عن التنفيذ", '<input class="inp" data-iv="owner" placeholder="' + (U.lang() === "en" ? "Responsible teacher's name" : "اسم المعلم المسؤول") + '" value="' + esc(p.owner || "") + '">') +
      f("حالة التنفيذ", '<select class="inp" data-iv="status">' + IV_STATUSES.map(function (st) { return opt(st, st, p.status || "لم تبدأ"); }).join("") + "</select>") +
      "</div>" +
      f("اختبار إعادة القياس المقترح", '<textarea class="inp" rows="3" data-iv="reassess">' + esc(p.reassess || "") + "</textarea>") +
      f("ملاحظات المتابعة", '<textarea class="inp" rows="2" data-iv="notes" placeholder="' + (U.lang() === "en" ? "Short note (optional)" : "ملحوظة قصيرة (اختياري)") + '">' + esc(p.notes || "") + "</textarea>") +
      '<div class="quick"><button type="button" class="btn btn-primary" data-iv-save="' + esc(p.id) + '">حفظ الخطة</button>' +
      '<button type="button" class="btn btn-light" data-iv-print="' + esc(p.id) + '">🖨 طباعة الخطة</button>' +
      (isDraft ? "" : '<button type="button" class="btn btn-light" data-iv-delete="' + esc(p.id) + '">حذف الخطة</button>') +
      "</div></div>";
  }
  function ivReadCard(id) {
    var card = document.querySelector('[data-iv-plan="' + id + '"]');
    var src = IV.drafts.find(function (p) { return p.id === id; }) ||
      IV.plans.find(function (p) { return p.id === id; });
    if (!card || !src) return null;
    var p = JSON.parse(JSON.stringify(src));
    card.querySelectorAll("[data-iv]").forEach(function (el) { p[el.dataset.iv] = el.value; });
    p.sessions = parseInt(U.latin(p.sessions), 10) || 0;
    p.minutes = parseInt(U.latin(p.minutes), 10) || 0;
    return p;
  }
  function ivPrint(p) {
    var en = U.lang() === "en";
    var rows = (p.targets || []).map(function (t, i) {
      return "<tr><td>" + ar(i + 1) + "</td><td>" + esc(t.name) + "</td><td>" + ar(t.cls || "—") +
        "</td><td>" + ar(t.skillPct) + "٪</td><td>" + ar(t.pct) + "٪</td><td>" + ivGroup(t.skillPct) + "</td></tr>";
    }).join("");
    var node = document.createElement("div"); node.className = "print-report";
    node.innerHTML = '<div class="print-head"><img src="emblem.jpg" alt=""><div style="text-align:center"><b>مدارس أجيال الحديثة الأهلية</b><br>' +
      "خطة تدخل – " + esc(U.GRADES[p.grade] || p.grade) + " · " + esc(U.SUBJECTS[p.subject] || p.subject) +
      '<br><small>' + ar(new Date().toLocaleDateString("en-GB")) + "</small></div>" +
      '<div style="text-align:left">فاتن للحلول البرمجية<br><small>إدارة: المهندسة فاتن السعيد البيلي</small></div></div>' +
      '<div class="panel"><h2 class="ptitle">المهارة المستهدفة: ' + esc(p.skill) + "</h2>" +
      '<p>القسم: <b>' + esc(U.SECTIONS[p.section] || "") + "</b>" + (p.modelTitle ? " · الاختبار: <b>" + esc(p.modelTitle) + "</b>" : "") +
      (p.cls ? " · الفصل: <b>" + ar(p.cls) + "</b>" : "") + " · إتقان المهارة: <b>" + ar(p.mastery) + "٪</b>" +
      " · الطلاب المستهدفون: <b>" + ar((p.targets || []).length) + "</b></p>" +
      "<p>المسؤول عن التنفيذ: <b>" + esc(p.owner || "—") + "</b> · حالة التنفيذ: <b>" + esc(p.status || "") + "</b>" +
      " · عدد الحصص: <b>" + ar(p.sessions) + "</b> · مدة الحصة (دقيقة): <b>" + ar(p.minutes) + "</b>" +
      " · تاريخ إعادة القياس: <b>" + ar(p.reassessDate || "—") + "</b></p>" +
      '<h3 class="subt">النشاط العلاجي المقترح</h3><p style="white-space:pre-line">' + esc(p.activity || "") + "</p>" +
      '<h3 class="subt">اختبار إعادة القياس المقترح</h3><p style="white-space:pre-line">' + esc(p.reassess || "") + "</p>" +
      (p.notes ? '<h3 class="subt">ملاحظات المتابعة</h3><p style="white-space:pre-line">' + esc(p.notes) + "</p>" : "") +
      '<h3 class="subt">قائمة الطلاب المستهدفين</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>الطالب</th><th>الفصل</th><th>نسبة المهارة</th><th>نتيجة الاختبار</th><th>المجموعة</th></tr></thead><tbody>' +
      rows + "</tbody></table></div></div>";
    var stale = document.getElementById("printRoot"); if (stale) stale.remove();
    var root = document.createElement("div"); root.id = "printRoot"; root.appendChild(node);
    document.body.appendChild(root); document.body.classList.add("printing-report");
    var oldTitle = document.title;
    document.title = (en ? "Intervention plan" : "خطة تدخل") + " - " + (U.GRADE_SHORT[p.grade] || p.grade);
    var cleaned = false;
    var cleanup = function () {
      if (cleaned) return; cleaned = true;
      document.body.classList.remove("printing-report"); document.title = oldTitle;
      if (root.parentNode) root.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setTimeout(function () { try { window.print(); } catch (e) { } setTimeout(cleanup, 30000); }, 250);
  }
  function renderIntervention() {
    var el = loading("intervention");
    Promise.all([getStudents(), getResults(), ivLoadPlans()]).then(function (r) {
      var st = r[0], res = r[1].filter(function (x) { return x.type === "اختبار" || !x.type; });
      IV.plans = r[2];
      var gs = myGrades();
      if (!gs.length) { el.innerHTML = '<div class="panel">لم تُحدَّد لك صفوف أو مواد بعد. تواصل مع مشرف المنصة.</div>'; return; }
      if (!IVF.grade) {
        /* أول فتح: أحدث صف ومادة فيهما نتائج داخل النطاق، حتى لا تفتح على صف فارغ */
        for (var _i = res.length - 1; _i >= 0; _i--) {
          if (gs.indexOf(res[_i].grade) >= 0 && mySubjects(res[_i].grade).indexOf(res[_i].subject) >= 0) {
            IVF.grade = res[_i].grade; IVF.subject = res[_i].subject; IVF.model = res[_i].model; break;
          }
        }
      }
      if (gs.indexOf(IVF.grade) < 0) IVF.grade = gs[0];
      var subs = mySubjects(IVF.grade);
      if (subs.indexOf(IVF.subject) < 0) IVF.subject = subs[0];
      var years = {}; res.forEach(function (x) { if (x.year) years[x.year] = 1; });
      var yearList = Object.keys(years).sort().reverse();
      if (!IVF.year && yearList.length) IVF.year = yearList[0];
      var base = res.filter(function (x) {
        return x.grade === IVF.grade && x.subject === IVF.subject && (IVF.year === "all" || !IVF.year || x.year === IVF.year);
      });
      var models = {}; base.forEach(function (x) { models[x.model] = x.modelTitle || x.model; });
      var mids = Object.keys(models);
      if (mids.indexOf(IVF.model) < 0) IVF.model = mids.length ? mids[mids.length - 1] : "";
      IV.modelTitle = models[IVF.model] || "";
      var rows = base.filter(function (x) { return x.model === IVF.model; });
      var classes = {}; st.forEach(function (s) { if (s.grade === IVF.grade && s.cls) classes[s.cls] = 1; });
      rows.forEach(function (x) { if (x.cls) classes[x.cls] = 1; });
      var clsList = Object.keys(classes).sort();
      if (IVF.cls && clsList.indexOf(IVF.cls) < 0) IVF.cls = "";
      if (IVF.cls) rows = rows.filter(function (x) { return x.cls === IVF.cls; });
      var byStu = {}; rows.forEach(function (x) { byStu[x.id || x.name] = x; });
      var list = Object.keys(byStu).map(function (k) { return byStu[k]; });
      IV.list = list;
      var groups = { "يحتاج دعمًا": [], "قيد المتابعة": [], "متمكن": [], "إتقان": [] };
      list.forEach(function (x) { groups[ivGroup(x.pct)].push(x); });
      var filters = '<div class="filters panel">' +
        '<div class="field"><label>الصف</label><select id="ivg">' + gradeOptions(gs, IVF.grade) + "</select></div>" +
        '<div class="field"><label>المادة</label><select id="ivs">' + subs.map(function (s) { return opt(s, U.SUBJECTS[s], IVF.subject); }).join("") + "</select></div>" +
        '<div class="field"><label>الاختبار</label><select id="ivm">' + (mids.length ? mids.map(function (m) { return opt(m, models[m], IVF.model); }).join("") : opt("", "لا توجد نتائج", "")) + "</select></div>" +
        '<div class="field"><label>الفصل</label><select id="ivc">' + opt("", "جميع الفصول", IVF.cls) + clsList.map(function (c) { return opt(c, ar(c), IVF.cls); }).join("") + "</select></div>" +
        '<div class="field"><label>العام الدراسي</label><select id="ivyear">' + yearList.map(function (y) { return opt(y, ar(y), IVF.year); }).join("") + opt("all", "كل الأعوام", IVF.year) + "</select></div>" +
        '<button class="btn btn-light" id="ivRefresh">⟳ تحديث</button></div>';
      var localPlans = ivLocalLoad();
      var localOnly = IV.server ? localPlans.filter(function (p) {
        return !IV.plans.some(function (q) { return q.id === p.id; });
      }) : [];
      var groupHTML = list.length ? '<div class="panel"><h2 class="ptitle">مجموعات الطلاب حسب نتيجة الاختبار</h2>' +
        '<p class="muted small">آخر محاولة لكل طالب · ' + ar(list.length) + " من أدّوا الاختبار</p>" +
        '<div class="kpis">' + [["يحتاج دعمًا", "أقل من ٥٠٪"], ["قيد المتابعة", "٥٠٪ – ٦٤٪"], ["متمكن", "٦٥٪ – ٨٤٪"], ["إتقان", "٨٥٪ فأعلى"]].map(function (g) {
          return '<div class="kpi"><small>' + g[0] + "</small><b>" + ar(groups[g[0]].length) + "</b><span>" + g[1] + "</span></div>";
        }).join("") + "</div>" +
        ["يحتاج دعمًا", "قيد المتابعة"].map(function (g) {
          return groups[g].length ? '<details><summary><b>' + g + " (" + ar(groups[g].length) + ')</b></summary><div class="chips">' +
            groups[g].slice().sort(function (a, b) { return a.pct - b.pct; }).map(function (x) {
              return '<span class="pill">' + esc(x.name) + (x.cls ? " · " + ar(x.cls) : "") + " · " + ar(x.pct) + "٪</span>";
            }).join("") + "</div></details>" : "";
        }).join("") + "</div>" : "";
      el.innerHTML = '<h1 class="dtitle">🧭 خطة التدخل التلقائية</h1>' +
        '<p class="muted">تُولَّد من نتائج الاختبار وتحليل الأسئلة والمهارات داخل نطاقك فقط: مهارات ضعيفة، ومجموعات طلاب (يحتاج دعمًا / قيد المتابعة / متمكن / إتقان)، وخطوات علاجية وموعد إعادة قياس. راجع المسودة وعدّلها قبل الحفظ.</p>' +
        (IV.server
          ? '<div class="notice" style="margin:12px 0">💾 تُحفظ الخطط في جدول المنصة (ورقة «خطط التدخل») وتظهر لكل من له صلاحية على الصف والمادة فقط.</div>'
          : '<div class="notice bad" style="margin:12px 0">⚠ الخادم لم يُحدَّث بعد بنسخة خطط التدخل، فتُحفظ الخطط على هذا الجهاز والمتصفح فقط الآن. صدّر نسخة JSON للاحتفاظ بها، وبعد لصق السكريبت الجديد ونشره ستُحفظ في الجدول ويمكن رفع الخطط المحلية إليه من هذه الصفحة.</div>') +
        (localOnly.length ? '<div class="notice" style="margin:12px 0">' + ar(localOnly.length) +
          ' خطط محفوظة على هذا الجهاز <button type="button" class="btn btn-primary btn-sm" id="ivUploadLocal">رفع الخطط المحلية إلى الخادم</button></div>' : "") +
        filters + groupHTML +
        '<div id="ivAnalysis"><div class="panel muted">⏳ جارٍ التحميل…</div></div>' +
        '<div class="quick"><button type="button" class="btn btn-primary" id="ivGenerate">🧭 توليد مسودة الخطة</button>' +
        '<span class="muted small">من نافذة الطباعة اختر الطابعة، أو «حفظ كـ PDF» لحفظ الخطة ملفًا</span></div>' +
        '<div id="ivDrafts"></div>' +
        '<h2 class="section-title">الخطط المحفوظة</h2>' +
        '<div class="quick"><button type="button" class="btn btn-light" id="ivExportX">⬇ تصدير الخطط إكسل</button>' +
        '<button type="button" class="btn btn-light" id="ivExportJ">⬇ تصدير نسخة JSON</button>' +
        '<label class="btn btn-light" style="cursor:pointer">⬆ استيراد نسخة JSON<input type="file" id="ivImport" accept=".json,application/json" hidden></label></div>' +
        '<div id="ivSaved"></div>';
      function drawSaved() {
        var host = $("#ivSaved"); if (!host) return;
        var mine = IV.plans.filter(function (p) {
          return gs.indexOf(p.grade) >= 0 && mySubjects(p.grade).indexOf(p.subject) >= 0;
        }).slice().sort(function (a, b) { return String(b.created || "").localeCompare(String(a.created || "")); });
        host.innerHTML = mine.length ? mine.map(function (p) { return ivPlanCard(p, false); }).join("")
          : '<div class="panel"><p class="muted">لا خطط محفوظة في نطاقك بعد</p></div>';
        bindPlanButtons(host);
      }
      function drawDrafts() {
        var host = $("#ivDrafts"); if (!host) return;
        host.innerHTML = IV.drafts.length
          ? '<h2 class="section-title">مسودة الخطة (قابلة للتعديل قبل الحفظ)</h2>' +
            IV.drafts.map(function (p) { return ivPlanCard(p, true); }).join("") +
            '<div class="quick"><button type="button" class="btn btn-primary" id="ivSaveAll">حفظ كل المسودات</button></div>'
          : "";
        bindPlanButtons(host);
        var all = $("#ivSaveAll");
        if (all) all.onclick = function () {
          busy(all, true);
          var chain = Promise.resolve();
          IV.drafts.slice().forEach(function (d) {
            chain = chain.then(function () { return ivSavePlan(ivReadCard(d.id) || d); });
          });
          chain.then(function () {
            IV.drafts = []; U.toast("تم حفظ خطة التدخل"); renderIntervention();
          }).catch(function (e) { busy(all, false); fail(e); });
        };
      }
      function bindPlanButtons(host) {
        $all("[data-iv-save]", host).forEach(function (b) {
          b.onclick = function () {
            var p = ivReadCard(b.dataset.ivSave); if (!p) return;
            busy(b, true);
            ivSavePlan(p).then(function () {
              IV.drafts = IV.drafts.filter(function (d) { return d.id !== p.id; });
              U.toast("تم حفظ خطة التدخل"); renderIntervention();
            }).catch(function (e) { busy(b, false); fail(e); });
          };
        });
        $all("[data-iv-print]", host).forEach(function (b) {
          b.onclick = function () { var p = ivReadCard(b.dataset.ivPrint); if (p) ivPrint(p); };
        });
        $all("[data-iv-delete]", host).forEach(function (b) {
          b.onclick = function () {
            U.modal("حذف الخطة", "حذف هذه الخطة نهائيًا؟", [{ t: "إلغاء" },
              { t: "حذف", cls: "btn-primary", fn: function () {
                ivDeletePlan(b.dataset.ivDelete).then(function () {
                  U.toast("تم حذف الخطة"); renderIntervention();
                }).catch(fail);
              } }]);
          };
        });
        $all("[data-iv-remove]", host).forEach(function (b) {
          b.onclick = function () {
            var parts = b.dataset.ivRemove.split(":");
            var d = IV.drafts.find(function (p) { return p.id === parts[0]; });
            if (d) { d.targets = d.targets.filter(function (t) { return String(t.id) !== parts[1]; }); drawDrafts(); }
          };
        });
      }
      $("#ivg").onchange = function () { IVF.grade = this.value; IVF.subject = ""; IVF.model = ""; IVF.cls = ""; IV.drafts = []; renderIntervention(); };
      $("#ivs").onchange = function () { IVF.subject = this.value; IVF.model = ""; IV.drafts = []; renderIntervention(); };
      $("#ivm").onchange = function () { IVF.model = this.value; IV.drafts = []; renderIntervention(); };
      $("#ivc").onchange = function () { IVF.cls = this.value; IV.drafts = []; renderIntervention(); };
      $("#ivyear").onchange = function () { IVF.year = this.value; IVF.model = ""; IV.drafts = []; renderIntervention(); };
      $("#ivRefresh").onclick = function () { cache.results = null; cache.students = null; renderIntervention(); };
      var up = $("#ivUploadLocal");
      if (up) up.onclick = function () {
        busy(up, true);
        var chain = Promise.resolve(), done = [];
        localOnly.forEach(function (p) {
          chain = chain.then(function () { return ivSavePlan(p).then(function () { done.push(p.id); }); });
        });
        chain.then(function () {
          ivLocalSave(ivLocalLoad().filter(function (p) { return done.indexOf(p.id) < 0; }));
          U.toast("تم رفع الخطط المحلية إلى الخادم"); renderIntervention();
        }).catch(function (e) { busy(up, false); fail(e); });
      };
      $("#ivExportX").onclick = function () {
        download("خطط التدخل", [["القسم", "الصف", "المادة", "الاختبار", "الفصل", "المهارة المستهدفة", "إتقان المهارة ٪",
          "عدد الطلاب المستهدفين", "الطلاب المستهدفون", "النشاط العلاجي المقترح", "عدد الحصص", "مدة الحصة (دقيقة)",
          "تاريخ إعادة القياس", "اختبار إعادة القياس المقترح", "المسؤول عن التنفيذ", "حالة التنفيذ", "ملاحظات المتابعة", "تاريخ الإنشاء"]]
          .concat(IV.plans.map(function (p) {
            return [U.SECTIONS[p.section] || p.section, U.GRADES[p.grade] || p.grade, U.SUBJECTS[p.subject] || p.subject,
              p.modelTitle || p.model, p.cls || "", p.skill, p.mastery, (p.targets || []).length,
              (p.targets || []).map(function (t) { return t.name + " (" + t.id + ")"; }).join("؛ "),
              p.activity, p.sessions, p.minutes, p.reassessDate, p.reassess, p.owner, p.status, p.notes, p.created];
          })));
      };
      $("#ivExportJ").onclick = function () {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify({ plans: IV.plans }, null, 2)], { type: "application/json" }));
        a.download = "nafs-intervention-plans.json"; a.click();
      };
      $("#ivImport").onchange = function () {
        var file = this.files[0]; if (!file) return;
        file.text().then(function (txt) {
          var data; try { data = JSON.parse(txt); } catch (e) { U.toast("ملف خطط التدخل غير صالح", true); return; }
          var plans = Array.isArray(data) ? data : data.plans;
          if (!Array.isArray(plans)) { U.toast("ملف خطط التدخل غير صالح", true); return; }
          var chain = Promise.resolve(), ok = 0;
          plans.forEach(function (p) {
            if (!p || gs.indexOf(p.grade) < 0 || mySubjects(p.grade).indexOf(p.subject) < 0) return;
            chain = chain.then(function () { return ivSavePlan(p).then(function () { ok++; }); });
          });
          chain.then(function () { U.toast("تم استيراد الخطط: " + ar(ok)); renderIntervention(); }).catch(fail);
        });
      };
      drawSaved(); drawDrafts();
      var drawAnalysis = function (keysStr, bankQs) {
        IV.analysis = ivAnalyze(list, keysStr, bankQs);
        var a = IV.analysis, host = $("#ivAnalysis"); if (!host) return;
        if (!list.length) {
          host.innerHTML = '<div class="panel empty-state"><p>لا نتائج لهذا الاختيار بعد، فلا يمكن توليد خطة</p></div>';
          return;
        }
        var weak = a.skills.filter(function (sk) { return sk.pct < 65; });
        host.innerHTML = '<div class="panel"><h2 class="ptitle">المهارات الأضعف</h2>' +
          (a.hasSkill
            ? (weak.length ? '<div class="skills">' + weak.map(function (sk) {
                return '<div class="skill"><span>' + esc(sk.skill) + ' <small class="muted">· ' + ar(sk.targets.length) +
                  ' طالبًا مستهدفًا</small></span><div class="hbar ' + U.levelOf(sk.pct).cls + '"><span style="width:' + sk.pct +
                  '%"></span><b>' + ar(sk.pct) + "٪</b></div></div>";
              }).join("") + "</div>"
              : '<p class="muted">✔ لا مهارات ضعيفة (أقل من ٦٥٪) في هذه النتائج</p>') +
              '<p class="muted small">أُدخلوا في الخطة لأن إتقانهم للمهارة دون الحد المطلوب</p>'
            : '<p class="muted">أسئلة هذا النموذج بلا وسم مهارة، فستُبنى الخطة على المادة كاملة وأصعب أسئلتها. أضف وسم المهارة في بنك الأسئلة لتظهر خطط لكل مهارة.</p>') +
          (a.hard.length ? '<h3 class="subt">أصعب الأسئلة</h3><p class="muted">' + a.hard.map(function (q) {
            return "سؤال " + ar(q.i + 1) + " (" + ar(q.p) + "٪" + (q.skill ? " · " + esc(q.skill) : "") + ")";
          }).join(" · ") + "</p>" : "") + "</div>";
      };
      if (!IVF.model) drawAnalysis(null, null);
      else if (IVF.model === "bank" || String(IVF.model).indexOf("bank-") === 0)
        api("listBank").then(function (bank) { drawAnalysis(null, bank); }, function () { drawAnalysis(null, []); });
      else getKeys(IVF.grade, IVF.model, IVF.subject).then(drawAnalysis, function () { drawAnalysis(null); });
      $("#ivGenerate").onclick = function () {
        if (!list.length) { U.toast("اختر صفًا ومادة واختبارًا فيه نتائج أولًا", true); return; }
        if (!IV.analysis) { U.toast("جارٍ التحميل…", true); return; }
        IV.drafts = ivMakeDrafts();
        if (!IV.drafts.length) U.toast("لا مهارات ضعيفة (أقل من ٦٥٪) في هذه النتائج");
        drawDrafts();
        var host = $("#ivDrafts");
        if (host && IV.drafts.length) host.scrollIntoView({ behavior: "smooth" });
      };
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }

  /* ---------- روابط الطلاب ---------- */
  function renderLinks() {
    var el = shell("links", "");
    var base = U.siteBase();
    el.innerHTML = '<h1 class="dtitle">روابط الطلاب</h1><p class="muted">أرسل الرابط المناسب لطلاب كل صف. رابطا الاختبار والتدريب يطلبان رقم الطالب ورقمه السري، فالمنصة لطلاب المدارس المسجلين فقط، وتُحفظ نتيجة الاختبار.</p>' +
      (function(){ var _ps=""; return myGrades().map(function (g) {
        var _s2=U.gradeSection(g), _h2=""; if(_s2!==_ps){_ps=_s2;_h2='<h2 class="section-title">'+esc(U.SECTIONS[_s2]||"")+"</h2>";}
        var gm = grade(g);
        var rows = [["🧪 الاختبار", base + U.gradePage(g) + "#/exam"], ["🎯 التدريب (جميع النماذج)", base + U.gradePage(g) + "#/train"]];
        gm.models.forEach(function (m) { m.sections.forEach(function (s) { if (isAdmin() || mySubjects(g).indexOf(s.id) >= 0) rows.push(["تدريب: " + m.title + " – " + s.title, base + U.gradePage(g) + "#/train/q/" + m.id + "/" + s.id]); }); });
        return _h2 + '<div class="panel"><h2 class="ptitle">' + U.GRADES[g] + "</h2>" + rows.map(function (r, i) {
          var share = "رابط " + r[0].replace(/^[^\s]+\s/, "") + " – " + U.GRADES[g] + "\n" + r[1];
          return '<div class="linkrow' + (i > 1 ? " sub" : "") + '"><span class="lbl">' + r[0] + '</span><input class="inp" readonly dir="ltr" value="' + esc(r[1]) + '"><button class="btn btn-light btn-xs" data-copy="' + esc(r[1]) + '">نسخ</button><a class="btn btn-wa btn-xs" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(share) + '">واتساب</a></div>';
        }).join("") + "</div>";
      }).join(""); })();
    bindCopy();
  }

  /* ---------- حسابي ---------- */
  function renderAccount() {
    var el = shell("account", "");
    el.innerHTML = '<h1 class="dtitle">حسابي</h1><div class="panel narrow"><div class="kline"><span>الاسم</span><b>' + esc(ME.name) + '</b></div><div class="kline"><span>اسم المستخدم</span><b dir="ltr">' + esc(ME.username) + '</b></div><div class="kline"><span>الصلاحيات</span><b>' + esc(userPermText(ME)) + "</b></div></div>" +
      '<form class="panel narrow" id="pf"><h2 class="ptitle">تغيير كلمة المرور</h2><div class="field"><label>كلمة المرور الحالية</label><input type="password" id="p0" dir="ltr" autocomplete="current-password" required></div>' +
      '<div class="field"><label>كلمة المرور الجديدة (٦ أحرف على الأقل)</label><input type="password" id="p1" dir="ltr" autocomplete="new-password" required minlength="6"></div>' +
      '<div class="field"><label>تأكيد كلمة المرور الجديدة</label><input type="password" id="p2" dir="ltr" autocomplete="new-password" required></div><button class="btn btn-primary">حفظ</button></form>';
    $("#pf").onsubmit = function (e) {
      e.preventDefault();
      if ($("#p1").value !== $("#p2").value) { U.toast("كلمتا المرور غير متطابقتين", true); return; }
      var btn = $("#pf button"); busy(btn, true);
      api("changePassword", { old: $("#p0").value, password: $("#p1").value }).then(function () { busy(btn, false); $("#pf").reset(); U.toast("تم تغيير كلمة المرور"); }).catch(function (er) { busy(btn, false); fail(er); });
    };
  }

  /* ---------- التوجيه ---------- */
  function route() {
    if (!TOKEN || !ME) return renderLogin();
    var t = location.hash.replace(/^#\/?/, "") || (isAdmin() ? "home" : "reports");
    var tab = TABS.find(function (x) { return x.id === t; });
    if (!tab || (tab.admin && !isAdmin())) { location.hash = "#/" + (isAdmin() ? "home" : "reports"); return; }
    ({ home: renderHome, reports: renderReports, intervention: renderIntervention, students: renderStudents, classes: renderClassDist, teachers: renderTeachers, exams: renderExams, bank: renderBank, keys: renderKeyReview, print: renderPrint, links: renderLinks, account: renderAccount })[t]();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
  // تحقق من صلاحية الجلسة وتحديث بيانات الحساب
  if (TOKEN) U.api("me", {}, TOKEN).then(function (u) { ME = u; U.save("nafs:me", u); if (U.adminLangFor(u) !== U.lang()) { location.reload(); return; } var bar = document.querySelector(".auth-top"); if (bar) bar.remove(); U.renderAuthBar(); }).catch(function (e) { if (e.message === "SESSION_EXPIRED") logout(true); });
})();

}
});
