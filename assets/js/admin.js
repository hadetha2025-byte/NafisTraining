/* منصة نافس – لوحة المشرف والمعلمين */
(function () {
  "use strict";
  var U = window.NU, ar = U.ar, esc = U.esc, $ = U.$, $all = U.$all;
  var app = document.getElementById("app");
  var TOKEN = localStorage.getItem("nafs:token") || "";
  var ME = U.load("nafs:me", null);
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
    if (TOKEN && !expired) U.api("logout", {}, TOKEN).catch(function () { });
    TOKEN = ""; ME = null; cache = {};
    localStorage.removeItem("nafs:token"); localStorage.removeItem("nafs:me");
    location.hash = "#/"; renderLogin();
  }
  function isAdmin() { return ME && ME.role === "admin"; }
  function perms() {
    if (isAdmin()) { var all = []; Object.keys(U.GRADE_SUBJECTS).forEach(function (g) { U.GRADE_SUBJECTS[g].forEach(function (s) { all.push(g + ":" + s); }); }); return all; }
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
  function grade(id) { return NAFS.grades.find(function (g) { return g.id === id; }); }
  function getStudents(force) {
    if (cache.students && !force && Date.now() - cache.studentsAt < 60000) return Promise.resolve(cache.students);
    return api("listStudents").then(function (d) { cache.students = d; cache.studentsAt = Date.now(); return d; });
  }
  function getResults(force) {
    if (cache.results && !force && Date.now() - cache.resultsAt < 30000) return Promise.resolve(cache.results);
    return api("results").then(function (d) { cache.results = d; cache.resultsAt = Date.now(); return d; });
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
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { U.toast("تم النسخ"); }, function () {
      var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); U.toast("تم النسخ"); } catch (e) { } t.remove();
    });
  }
  function download(name, rows) {
    loadXLSX().then(function (X) {
      var ws = X.utils.aoa_to_sheet(rows); ws["!dir"] = "rtl";
      var wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
      X.utils.book_append_sheet(wb, ws, "البيانات");
      X.writeFile(wb, name + ".xlsx");
    }).catch(function () {
      var csv = "\ufeff" + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = name + ".csv"; a.click();
    });
  }

  /* ---------- الدخول ---------- */
  function renderLogin() {
    document.body.classList.remove("has-dash");
    if (!U.hasApi()) {
      app.innerHTML = '<div class="login-box panel"><img src="assets/img/emblem.jpg" class="login-logo" alt=""><h2>لم يتم ربط المنصة بعد</h2><p>لتفعيل لوحة المعلمين والمشرف يجب ربط المنصة بجدول Google. اتبع خطوات «ربط المنصة بجدول Google» في ملف README.md، ثم ضع رابط الخادم في الملف <code>assets/js/config.js</code>.</p><a class="btn btn-light" href="index.html">العودة إلى الرئيسية</a></div>';
      return;
    }
    app.innerHTML = '<div class="login-box panel"><img src="assets/img/emblem.jpg" class="login-logo" alt=""><h2>دخول المعلمين والمشرف</h2>' +
      '<form id="f"><div class="field"><label for="u">اسم المستخدم</label><input id="u" autocomplete="username" dir="ltr" required></div>' +
      '<div class="field"><label for="p">كلمة المرور</label><input id="p" type="password" autocomplete="current-password" dir="ltr" required></div>' +
      '<p class="form-error" id="err" hidden></p><button class="btn btn-primary btn-block" id="go">دخول</button></form>' +
      '<p class="muted small">نسيت كلمة المرور؟ تواصل مع مشرف المنصة لإعادة تعيينها.</p></div>';
    $("#f").onsubmit = function (e) {
      e.preventDefault();
      var btn = $("#go"); busy(btn, true, "جارٍ الدخول…");
      U.api("login", { username: U.latin($("#u").value.trim()), password: $("#p").value }).then(function (d) {
        TOKEN = d.token; ME = d.user;
        localStorage.setItem("nafs:token", TOKEN); U.save("nafs:me", ME);
        location.hash = "#/" + (isAdmin() ? "home" : "reports"); route();
      }).catch(function (er) { busy(btn, false); var el = $("#err"); el.hidden = false; el.textContent = er.message; });
    };
  }

  /* ---------- الهيكل ---------- */
  var TABS = [
    { id: "home", t: "الرئيسية", i: "🏠", admin: true },
    { id: "reports", t: "التقارير", i: "📊" },
    { id: "students", t: "الطلاب", i: "👥" },
    { id: "teachers", t: "المعلمون", i: "🧑‍🏫", admin: true },
    { id: "exams", t: "إعداد الاختبارات", i: "⚙️", admin: true },
    { id: "bank", t: "بنك الأسئلة", i: "📚" },
    { id: "links", t: "روابط الطلاب", i: "🔗" },
    { id: "account", t: "حسابي", i: "👤" }
  ];
  function shell(tab, html) {
    document.body.classList.add("has-dash");
    var tabs = TABS.filter(function (t) { return !t.admin || isAdmin(); }).map(function (t) {
      return '<a href="#/' + t.id + '" class="' + (t.id === tab ? "on" : "") + '"><span>' + t.i + "</span>" + t.t + "</a>";
    }).join("");
    app.innerHTML = '<div class="dash"><aside class="dnav"><div class="dme"><b>' + esc(ME.name || ME.username) + "</b><small>" + (isAdmin() ? "مشرف المنصة" : "معلم") + "</small></div>" + tabs +
      '<button class="dout" id="logout">↩ تسجيل الخروج</button></aside><section class="dmain" id="dmain">' + html + "</section></div>";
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
      var cards = Object.keys(U.GRADES).map(function (g) {
        var n = st.filter(function (s) { return s.grade === g; }).length;
        var c = cfg[g], gm = grade(g), m = c.model && gm.models.find(function (x) { return x.id === c.model; });
        var tested = {}; res.forEach(function (x) { if (x.grade === g && x.model === c.model && x.type === "اختبار") tested[x.id] = 1; });
        var nt = Object.keys(tested).length;
        return '<div class="kcard"><h3>' + U.GRADES[g] + "</h3><div class=\"kline\"><span>الطلاب</span><b>" + ar(n) + "</b></div>" +
          '<div class="kline"><span>الاختبار</span><b>' + (m ? esc(c.title || m.title) : "لم يُحدَّد") + "</b></div>" +
          '<div class="kline"><span>الحالة</span><b class="' + (c.open ? "st-open" : "st-closed") + '">' + (c.open ? "● مفتوح" : "○ مغلق") + "</b></div>" +
          '<div class="kline"><span>أدّوا الاختبار</span><b>' + ar(nt) + " من " + ar(n) + "</b></div>" +
          '<div class="bar"><span style="width:' + (n ? Math.round(nt / n * 100) : 0) + '%"></span></div></div>';
      }).join("");
      var last = res.slice(-8).reverse().map(function (x) {
        return "<tr><td>" + esc(x.name) + "</td><td>" + U.GRADE_SHORT[x.grade] + "</td><td>" + (U.SUBJECTS[x.subject] || x.subject) + "</td><td>" + ar(x.score) + "/" + ar(x.total) + '</td><td><span class="level ' + U.levelOf(x.pct).cls + ' sm">' + x.level + "</span></td><td>" + ar(x.date) + "</td></tr>";
      }).join("");
      el.innerHTML = '<h1 class="dtitle">لوحة المشرف</h1>' +
        '<div class="kpis"><div class="kpi"><small>الطلاب المسجلون</small><b>' + ar(st.length) + '</b></div><div class="kpi"><small>المعلمون</small><b>' + ar(users.filter(function (u) { return u.role === "teacher"; }).length) + '</b></div><div class="kpi"><small>نتائج مسجلة</small><b>' + ar(res.length) + "</b></div></div>" +
        '<div class="kcards">' + cards + "</div>" +
        '<div class="panel"><h2 class="ptitle">آخر النتائج</h2>' + (last ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الطالب</th><th>الصف</th><th>المادة</th><th>الدرجة</th><th>المستوى</th><th>التاريخ</th></tr></thead><tbody>' + last + "</tbody></table></div>" : '<p class="muted">لا توجد نتائج بعد.</p>') + "</div>" +
        '<div class="quick"><a class="btn btn-primary" href="#/students">➕ إضافة طلاب</a><a class="btn btn-light" href="#/teachers">➕ إضافة معلم</a><a class="btn btn-light" href="#/exams">⚙️ فتح أو إغلاق اختبار</a><a class="btn btn-light" href="#/reports">📊 التقارير</a></div>';
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }

  /* ---------- التقارير ---------- */
  var RF = { grade: "", subject: "", model: "", cls: "", mode: "last" };
  function renderReports() {
    var el = loading("reports");
    Promise.all([getStudents(), getResults()]).then(function (r) {
      var st = r[0], res = r[1].filter(function (x) { return x.type === "اختبار" || !x.type; });
      var gs = myGrades();
      if (!gs.length) { el.innerHTML = '<div class="panel">لم تُحدَّد لك صفوف أو مواد بعد. تواصل مع مشرف المنصة.</div>'; return; }
      if (gs.indexOf(RF.grade) < 0) RF.grade = gs[0];
      var subs = mySubjects(RF.grade);
      if (subs.indexOf(RF.subject) < 0) RF.subject = subs[0];
      var base = res.filter(function (x) { return x.grade === RF.grade && x.subject === RF.subject; });
      var models = {}; base.forEach(function (x) { models[x.model] = x.modelTitle || x.model; });
      var mids = Object.keys(models);
      if (mids.indexOf(RF.model) < 0) RF.model = mids.length ? mids[mids.length - 1] : "";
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
        '<div class="field"><label>الصف</label><select id="fg">' + gs.map(function (g) { return opt(g, U.GRADES[g], RF.grade); }).join("") + "</select></div>" +
        '<div class="field"><label>المادة</label><select id="fs">' + subs.map(function (s) { return opt(s, U.SUBJECTS[s], RF.subject); }).join("") + "</select></div>" +
        '<div class="field"><label>الاختبار</label><select id="fm">' + (mids.length ? mids.map(function (m) { return opt(m, models[m], RF.model); }).join("") : opt("", "لا توجد نتائج", "")) + "</select></div>" +
        '<div class="field"><label>الفصل</label><select id="fc">' + opt("", "جميع الفصول", RF.cls) + clsList.map(function (c) { return opt(c, ar(c), RF.cls); }).join("") + "</select></div>" +
        '<div class="field"><label>عند تكرار المحاولة</label><select id="fmode">' + opt("last", "آخر محاولة", RF.mode) + opt("best", "أفضل محاولة", RF.mode) + "</select></div>" +
        '<button class="btn btn-light" id="refresh" title="جلب أحدث النتائج من الجدول">⟳ تحديث</button></div>';

      var title = '<h1 class="dtitle">التقرير العام – ' + U.SUBJECTS[RF.subject] + " · " + U.GRADES[RF.grade] + (RF.cls ? " · الفصل " + ar(RF.cls) : "") + "</h1>";
      if (!list.length) {
        el.innerHTML = title + filters + '<div class="panel empty-state"><p>لا توجد نتائج لهذا الاختيار بعد.</p></div>' + missingHTML(missing);
        bindFilters(); return;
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
          var n = lv[p[0]]; if (!n) return "";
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

      el.innerHTML = title + filters + kpis + dist + clsHTML + itemAnalysis(list) + studentsTable(list) + missingHTML(missing);
      bindFilters();
      bindStudentsTable(list);
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });

    function bindFilters() {
      $("#fg").onchange = function () { RF.grade = this.value; RF.subject = ""; RF.model = ""; RF.cls = ""; renderReports(); };
      $("#fs").onchange = function () { RF.subject = this.value; RF.model = ""; renderReports(); };
      $("#fm").onchange = function () { RF.model = this.value; renderReports(); };
      $("#fc").onchange = function () { RF.cls = this.value; renderReports(); };
      $("#fmode").onchange = function () { RF.mode = this.value; renderReports(); };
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
  function itemAnalysis(list) {
    var gm = grade(RF.grade), m = gm && gm.models.find(function (x) { return x.id === RF.model; });
    var sec = m && m.sections.find(function (s) { return s.id === RF.subject; });
    if (!sec) return "";
    var qs = sec.questions;
    var stats = qs.map(function (q, i) {
      var ok = 0, n = 0, wrong = {};
      list.forEach(function (x) {
        var c = (x.answers || "").charAt(i); if (!c) return;
        n++; var a = "ABCDE".indexOf(c);
        if (a === q.a) ok++; else if (a >= 0) wrong[a] = (wrong[a] || 0) + 1;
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
      return '<tr><td>' + ar(s.i + 1) + '</td><td class="qtxt">' + esc(strip(s.q.t).slice(0, 110)) + (s.q.skill ? '<small class="muted"> · ' + esc(s.q.skill) + "</small>" : "") +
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
        return "<tr><td><b>" + esc(x.name) + '</b><br><small class="muted">' + ar(x.id) + "</small></td><td>" + ar(x.cls || "—") + "</td><td>" + ar(x.score) + "/" + ar(x.total) + "</td><td>" + ar(x.pct) + '٪</td><td><span class="level sm ' + U.levelOf(x.pct).cls + '">' + U.levelOf(x.pct).t + "</span></td><td>" + ar(Math.round(x.minutes)) + " د</td><td>" + ar(x.date) + "</td>" +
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
      var list = st.filter(function (s) { return (!SF.grade || s.grade === SF.grade) && (!SF.cls || s.cls === SF.cls) && (!SF.q || (s.name + " " + s.id).indexOf(SF.q) >= 0); });
      var classes = {}; st.forEach(function (s) { if ((!SF.grade || s.grade === SF.grade) && s.cls) classes[s.cls] = 1; });
      var counts = gs.map(function (g) { return '<span class="pill">' + U.GRADE_SHORT[g] + ": <b>" + ar(st.filter(function (s) { return s.grade === g; }).length) + "</b></span>"; }).join("");
      el.innerHTML = '<h1 class="dtitle">الطلاب</h1>' +
        (isAdmin() ? '<div class="add-ways"><button class="way" id="addOne"><span>➕</span><b>إضافة طالب</b><small>من خلال المنصة</small></button><button class="way" id="addFile"><span>📄</span><b>رفع ملف إكسل</b><small>xlsx أو csv</small></button><button class="way" id="addPaste"><span>📋</span><b>نسخ ولصق</b><small>من إكسل أو جوجل شيت</small></button><button class="way" id="addSheet"><span>🟩</span><b>داخل جدول جوجل</b><small>الكتابة في ورقة «الطلاب»</small></button></div>' : "") +
        '<div class="panel"><div class="ptitle-row"><div class="chips">' + counts + '</div><span><button class="btn btn-light btn-sm" id="srefresh">⟳ تحديث</button> <button class="btn btn-light btn-sm" id="sexport">⬇ تصدير</button></span></div>' +
        '<div class="filters"><div class="field"><label>الصف</label><select id="sg">' + opt("", "جميع الصفوف", SF.grade) + gs.map(function (g) { return opt(g, U.GRADES[g], SF.grade); }).join("") + "</select></div>" +
        '<div class="field"><label>الفصل</label><select id="sc">' + opt("", "جميع الفصول", SF.cls) + Object.keys(classes).sort().map(function (c) { return opt(c, ar(c), SF.cls); }).join("") + "</select></div>" +
        '<div class="field grow"><label>بحث</label><input id="sq" class="inp" value="' + esc(SF.q) + '" placeholder="الاسم أو الرقم"></div></div>' +
        '<p class="muted small">المعروض: ' + ar(list.length) + " طالبًا</p>" +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + (isAdmin() ? '<th><input type="checkbox" id="sall" aria-label="تحديد الكل"></th>' : "") + "<th>رقم الطالب</th><th>اسم الطالب</th><th>الصف</th><th>الفصل</th><th>جوال ولي الأمر</th>" + (isAdmin() ? "<th></th>" : "") + "</tr></thead><tbody>" +
        list.slice(0, 500).map(function (s) {
          return "<tr>" + (isAdmin() ? '<td><input type="checkbox" class="schk" value="' + esc(s.id) + '"></td>' : "") + "<td>" + ar(s.id) + "</td><td>" + esc(s.name) + "</td><td>" + (U.GRADE_SHORT[s.grade] || esc(s.grade)) + "</td><td>" + ar(esc(s.cls)) + "</td><td dir=\"ltr\">" + ar(esc(s.phone)) + "</td>" +
            (isAdmin() ? '<td><button class="btn btn-light btn-xs" data-edit="' + esc(s.id) + '">تعديل</button></td>' : "") + "</tr>";
        }).join("") + "</tbody></table></div>" + (list.length > 500 ? '<p class="muted small">يُعرض أول ٥٠٠ طالب، استخدم البحث أو التصفية.</p>' : "") +
        (isAdmin() ? '<button class="btn btn-light btn-sm danger" id="sdel" disabled>🗑 حذف المحدد</button>' : "") + "</div>";
      $("#sg").onchange = function () { SF.grade = this.value; SF.cls = ""; renderStudents(); };
      $("#sc").onchange = function () { SF.cls = this.value; renderStudents(); };
      var t; $("#sq").oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { SF.q = U.latin(v.trim()); renderStudents(); setTimeout(function () { var i = $("#sq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 350); };
      $("#srefresh").onclick = function () { cache.students = null; renderStudents(); };
      $("#sexport").onclick = function () { download("الطلاب", [["رقم الطالب", "اسم الطالب", "الصف", "الفصل", "جوال ولي الأمر"]].concat(list.map(function (s) { return [s.id, s.name, U.GRADES[s.grade] || s.grade, s.cls, s.phone]; }))); };
      if (!isAdmin()) return;
      $("#addOne").onclick = function () { studentForm(null); };
      $("#addFile").onclick = importFile;
      $("#addPaste").onclick = importPaste;
      $("#addSheet").onclick = function () {
        U.modal("إضافة الطلاب داخل جدول Google مباشرة", "<p>افتح جدول بيانات المنصة في Google Drive، ثم ورقة <b>«الطلاب»</b>، واكتب أو الصق البيانات بدءًا من الصف الثاني بهذا الترتيب:</p>" +
          '<table class="tbl mini"><tr><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr><tr><td>رقم الطالب</td><td>اسم الطالب</td><td>الصف</td><td>الفصل</td><td>جوال ولي الأمر</td></tr></table>' +
          "<p>في عمود الصف يكفي أن تكتب: ثالث ابتدائي أو سادس أو ثالث متوسط (أو ٣ / ٦ / ٩).</p><p>بعد اللصق يُستحسن اختيار <b>منصة نافس ← تنسيق ورقة الطلاب بعد اللصق</b> من قائمة الجدول، ثم اضغط «تحديث» هنا.</p>");
      };
      function selIds() { return $all(".schk:checked").map(function (c) { return c.value; }); }
      $all(".schk").concat($("#sall") ? [$("#sall")] : []).forEach(function (c) { c.onchange = function () { if (c.id === "sall") $all(".schk").forEach(function (x) { x.checked = c.checked; }); $("#sdel").disabled = !selIds().length; }; });
      $("#sdel").onclick = function () {
        var ids = selIds();
        U.modal("حذف الطلاب", "سيُحذف " + ar(ids.length) + " طالبًا من المنصة (تبقى نتائجهم السابقة في الجدول). هل أنت متأكد؟", [{ t: "إلغاء" }, { t: "حذف", cls: "btn-primary", fn: function () {
          api("deleteStudents", { ids: ids }).then(function (r) { cache.students = null; U.toast("تم حذف " + ar(r.deleted) + " طالبًا"); renderStudents(); }).catch(fail);
        } }]);
      };
      $all("[data-edit]").forEach(function (b) { b.onclick = function () { studentForm(st.find(function (s) { return s.id === b.dataset.edit; })); }; });
    }).catch(function (e) { el.innerHTML = '<div class="panel form-error">' + esc(e.message) + "</div>"; });
  }

  function studentForm(s) {
    var isNew = !s; s = s || { grade: SF.grade || "g3" };
    U.modal(isNew ? "إضافة طالب" : "تعديل بيانات الطالب",
      '<div class="form-grid"><div class="field"><label>رقم الطالب (الهوية أو رقم المدرسة)</label><input id="f_id" inputmode="numeric" value="' + esc(s.id || "") + '"' + (isNew ? "" : " readonly") + "></div>" +
      '<div class="field"><label>اسم الطالب</label><input id="f_name" value="' + esc(s.name || "") + '"></div>' +
      '<div class="field"><label>الصف</label><select id="f_grade">' + Object.keys(U.GRADES).map(function (g) { return opt(g, U.GRADES[g], s.grade); }).join("") + "</select></div>" +
      '<div class="field"><label>الفصل</label><input id="f_cls" value="' + esc(s.cls || "") + '" placeholder="مثال: ١ أو أ"></div>' +
      '<div class="field"><label>جوال ولي الأمر (اختياري)</label><input id="f_phone" inputmode="tel" dir="ltr" value="' + esc(s.phone || "") + '" placeholder="05xxxxxxxx"></div></div>' +
      (isNew ? '<label class="check"><input type="checkbox" id="f_more" checked> إضافة طالب آخر بعد الحفظ</label>' : ""),
      [{ t: "إلغاء" }, { t: "حفظ", cls: "btn-primary", fn: function (back) {
        var d = { id: U.latin($("#f_id", back).value.trim()), name: $("#f_name", back).value.trim(), grade: $("#f_grade", back).value, cls: U.latin($("#f_cls", back).value.trim()), phone: $("#f_phone", back).value };
        if (!d.id || !d.name) { U.toast("اكتب رقم الطالب واسمه", true); return false; }
        if (isNew && cache.students && cache.students.some(function (x) { return x.id === d.id; })) { U.toast("رقم الطالب مسجل من قبل", true); return false; }
        var btn = $(".actions .btn-primary", back); busy(btn, true);
        api("saveStudents", { students: [d] }).then(function () {
          cache.students = null; U.toast("تم حفظ " + d.name);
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
  function normGrade(s) {
    s = U.latin(s).trim();
    if (!s) return "";
    if (U.GRADES[s]) return s;
    if (/متوسط|^9$/.test(s)) return "g9";
    if (/سادس|^6$/.test(s)) return "g6";
    if (/ثالث|^3$/.test(s)) return "g3";
    return "";
  }
  function previewImport(students, title) {
    var ok = students.filter(function (s) { return s.id && s.name && s.grade; });
    var bad = students.length - ok.length;
    var existing = {}; (cache.students || []).forEach(function (s) { existing[s.id] = 1; });
    var upd = ok.filter(function (s) { return existing[s.id]; }).length;
    U.modal(title || "مراجعة البيانات قبل الحفظ",
      '<p>جاهز للحفظ: <b>' + ar(ok.length) + "</b> طالبًا (" + ar(ok.length - upd) + " جديد، " + ar(upd) + " تحديث لبيانات موجودة)" + (bad ? '<br><span class="form-error">سيتم تجاهل ' + ar(bad) + " صفًا لنقص الرقم أو الاسم أو الصف.</span>" : "") + "</p>" +
      '<div class="tbl-wrap" style="max-height:300px"><table class="tbl mini"><thead><tr><th>الرقم</th><th>الاسم</th><th>الصف</th><th>الفصل</th><th>الجوال</th></tr></thead><tbody>' +
      students.slice(0, 50).map(function (s) { var b = !(s.id && s.name && s.grade); return '<tr class="' + (b ? "bad" : "") + '"><td>' + ar(esc(s.id)) + "</td><td>" + esc(s.name) + "</td><td>" + (U.GRADE_SHORT[s.grade] || '<span class="form-error">؟</span>') + "</td><td>" + ar(esc(s.cls)) + "</td><td>" + ar(esc(s.phone)) + "</td></tr>"; }).join("") +
      "</tbody></table></div>" + (students.length > 50 ? '<p class="muted small">يُعرض أول ٥٠ صفًا.</p>' : ""),
      [{ t: "إلغاء" }, { t: "حفظ " + ar(ok.length) + " طالبًا", cls: "btn-primary", fn: function (back) {
        if (!ok.length) return false;
        var btn = $(".actions .btn-primary", back); busy(btn, true);
        var chunks = [], tot = { added: 0, updated: 0 };
        for (var i = 0; i < ok.length; i += 300) chunks.push(ok.slice(i, i + 300));
        chunks.reduce(function (p, c, k) {
          return p.then(function () { btn.textContent = "جارٍ الحفظ… " + ar(Math.min((k + 1) * 300, ok.length)) + "/" + ar(ok.length); return api("saveStudents", { students: c }).then(function (r) { tot.added += r.added; tot.updated += r.updated; }); });
        }, Promise.resolve()).then(function () {
          back.remove(); cache.students = null;
          U.toast("تمت إضافة " + ar(tot.added) + " وتحديث " + ar(tot.updated));
          renderStudents();
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }], { wide: true });
  }
  function gradeSelect(id) { return '<div class="field"><label>الصف (إن لم يكن في الملف)</label><select id="' + id + '">' + opt("", "— من الملف —", "") + Object.keys(U.GRADES).map(function (g) { return opt(g, U.GRADES[g], SF.grade); }).join("") + "</select></div>"; }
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
    $("#tpl").onclick = function () { download("نموذج الطلاب", [["رقم الطالب", "اسم الطالب", "الصف", "الفصل", "جوال ولي الأمر"], ["1100000001", "محمد أحمد", "ثالث ابتدائي", "1", "0500000000"], ["1100000002", "سارة علي", "سادس ابتدائي", "2", ""]]); };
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

  /* ---------- المعلمون ---------- */
  function renderTeachers() {
    var el = loading("teachers");
    api("listUsers").then(function (users) {
      cache.users = users;
      el.innerHTML = '<h1 class="dtitle">المعلمون والحسابات</h1><div class="ptitle-row"><p class="muted">يضيف المشرف المعلم ويحدد صفوفه ومواده، فتُنشأ كلمة مرور تلقائيًّا وتُرسل إليه عبر واتساب.</p><button class="btn btn-primary" id="addT">➕ إضافة معلم</button></div>' +
        '<div class="tcards">' + users.map(function (u) {
          return '<div class="tcard' + (u.active ? "" : " off") + '"><div class="who"><span class="avatar">' + esc((u.name || u.username).charAt(0)) + "</span><div><b>" + esc(u.name || u.username) + '</b><small dir="ltr">' + esc(u.username) + "</small></div>" + (u.role === "admin" ? '<span class="pill">مشرف</span>' : "") + (u.active ? "" : '<span class="pill">موقوف</span>') + "</div>" +
            '<div class="kline"><span>الصلاحيات</span><b>' + esc(permText(u.perms)) + "</b></div>" +
            '<div class="kline"><span>الجوال</span><b dir="ltr">' + (u.phone ? ar(esc(u.phone)) : "—") + "</b></div>" +
            '<div class="kline"><span>آخر دخول</span><b>' + (u.lastLogin ? ar(esc(u.lastLogin)) : "لم يدخل بعد") + "</b></div>" +
            '<div class="tact"><button class="btn btn-light btn-xs" data-e="' + esc(u.username) + '">تعديل</button><button class="btn btn-light btn-xs" data-r="' + esc(u.username) + '">🔑 كلمة مرور جديدة وإرسالها</button>' +
            (u.username !== "admin" && u.username !== ME.username ? '<button class="btn btn-light btn-xs danger" data-d="' + esc(u.username) + '">حذف</button>' : "") + "</div></div>";
        }).join("") + "</div>";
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
      Object.keys(U.GRADES).map(function (g) {
        return "<tr><td>" + U.GRADE_SHORT[g] + "</td>" + Object.keys(U.SUBJECTS).map(function (s) {
          return U.GRADE_SUBJECTS[g].indexOf(s) >= 0 ? '<td><input type="checkbox" class="pchk" value="' + g + ":" + s + '"' + (sel.indexOf(g + ":" + s) >= 0 ? " checked" : "") + ' aria-label="' + U.GRADE_SHORT[g] + " " + U.SUBJECTS[s] + '"></td>' : '<td class="muted">—</td>';
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function teacherForm(u) {
    var isNew = !u; u = u || { role: "teacher", perms: "", active: true };
    var back = U.modal(isNew ? "إضافة معلم" : "تعديل الحساب",
      '<div class="form-grid"><div class="field"><label>اسم المعلم</label><input id="t_name" value="' + esc(u.name || "") + '" placeholder="مثال: أ. خالد العتيبي"></div>' +
      '<div class="field"><label>اسم المستخدم (بالإنجليزية)</label><input id="t_user" dir="ltr" value="' + esc(u.username || "") + '"' + (isNew ? "" : " readonly") + ' placeholder="k.otaibi"></div>' +
      '<div class="field"><label>رقم الجوال (واتساب)</label><input id="t_phone" dir="ltr" inputmode="tel" value="' + esc(u.phone || "") + '" placeholder="05xxxxxxxx"></div>' +
      '<div class="field"><label>نوع الحساب</label><select id="t_role">' + opt("teacher", "معلم", u.role) + opt("admin", "مشرف (جميع الصلاحيات)", u.role) + "</select></div></div>" +
      '<div id="t_perm"><label class="xlabel">الصفوف والمواد التي يطّلع عليها</label>' + permMatrix(u.perms) + "</div>" +
      (isNew ? "" : '<label class="check"><input type="checkbox" id="t_active"' + (u.active ? " checked" : "") + "> الحساب فعّال</label>"),
      [{ t: "إلغاء" }, { t: isNew ? "إضافة وإنشاء كلمة مرور" : "حفظ", cls: "btn-primary", fn: function (b) {
        var d = { isNew: isNew, name: $("#t_name", b).value.trim(), username: U.latin($("#t_user", b).value.trim()).toLowerCase(), phone: $("#t_phone", b).value, role: $("#t_role", b).value,
          perms: $all(".pchk:checked", b).map(function (c) { return c.value; }), active: isNew ? true : $("#t_active", b).checked };
        if (!d.name) { U.toast("اكتب اسم المعلم", true); return false; }
        if (d.role === "teacher" && !d.perms.length) { U.toast("حدد صفًا ومادة واحدة على الأقل", true); return false; }
        var btn = $(".actions .btn-primary", b); busy(btn, true);
        api("saveUser", d).then(function (r) {
          b.remove(); renderTeachers();
          if (r.password) credentials(r.user, r.password, true); else U.toast("تم الحفظ");
        }).catch(function (e) { busy(btn, false); fail(e); });
        return false;
      } }], { wide: true });
    var role = $("#t_role", back), perm = $("#t_perm", back);
    role.onchange = function () { perm.hidden = role.value === "admin"; }; role.onchange();
    if (isNew) {
      var nm = $("#t_name", back), us = $("#t_user", back), touched = false;
      us.oninput = function () { touched = true; };
      nm.oninput = function () { if (!touched) us.value = "t" + Date.now().toString().slice(-5); };
    }
  }
  function credMessage(user, pass, isNew) {
    var lines = ["السلام عليكم ورحمة الله", (isNew ? "تمت إضافتك في" : "تم تحديث بيانات دخولك إلى") + " منصة نافس – مدارس أجيال الحديثة الأهلية.", "",
      "رابط الدخول: " + U.siteBase() + "admin.html", "اسم المستخدم: " + user.username, "كلمة المرور: " + pass];
    if (user.role !== "admin") lines.push("صلاحياتك: " + permText(user.perms));
    lines.push("", "يُرجى تغيير كلمة المرور من «حسابي» بعد أول دخول.", "إعداد: السعيد البيلي – مشرف القدرات والتحصيل الدراسي");
    return lines.join("\n");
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
    api("getExamConfigs").then(function (cfg) {
      el.innerHTML = '<h1 class="dtitle">إعداد الاختبارات</h1><p class="muted">حدد لكل صف النموذج الذي يظهر للطلاب في صفحة «الاختبار»، وافتحه أو أغلقه. صفحة التدريب تبقى مفتوحة دائمًا لجميع النماذج.</p>' +
        '<div class="kcards">' + Object.keys(U.GRADES).map(function (g) {
          var c = cfg[g], gm = grade(g);
          var m = gm.models.find(function (x) { return x.id === c.model; });
          return '<form class="kcard exam-form" data-g="' + g + '"><h3>' + U.GRADES[g] + "</h3>" +
            '<div class="field"><label>النموذج</label><select name="model">' + opt("", "— اختر —", c.model) + gm.models.map(function (x) { return opt(x.id, x.title, c.model); }).join("") + "</select></div>" +
            '<div class="field"><label>الأقسام</label><select name="sections">' + opt("all", "الاختبار كاملًا", c.sections) + (m ? m.sections : gm.models[0].sections).map(function (s) { return opt(s.id, s.title + " فقط", c.sections); }).join("") + "</select></div>" +
            '<div class="field"><label>عنوان يظهر للطلاب (اختياري)</label><input name="title" value="' + esc(c.title || "") + '" placeholder="مثال: الاختبار التجريبي الأول"></div>' +
            '<div class="field"><label>عدد المحاولات (٠ = غير محدود)</label><input name="attempts" type="number" min="0" max="20" value="' + (c.attempts == null ? 1 : c.attempts) + '"></div>' +
            '<label class="check"><input type="checkbox" name="review"' + (c.review ? " checked" : "") + "> عرض الإجابات الصحيحة للطالب بعد الإنهاء</label>" +
            '<label class="switch"><input type="checkbox" name="open"' + (c.open ? " checked" : "") + '><span></span> <b>الاختبار مفتوح للطلاب</b></label>' +
            '<button class="btn btn-primary btn-block">حفظ</button>' +
            '<div class="linkrow"><input class="inp" readonly value="' + esc(U.siteBase() + g + ".html#/exam") + '"><button type="button" class="btn btn-light btn-xs" data-copy="' + esc(U.siteBase() + g + ".html#/exam") + '">نسخ</button></div></form>';
        }).join("") + "</div>";
      $all(".exam-form").forEach(function (f) {
        f.model.onchange = function () {
          var gm = grade(f.dataset.g), m = gm.models.find(function (x) { return x.id === f.model.value; }) || gm.models[0];
          var cur = f.sections.value;
          f.sections.innerHTML = opt("all", "الاختبار كاملًا", cur) + m.sections.map(function (s) { return opt(s.id, s.title + " فقط", cur); }).join("");
        };
        f.onsubmit = function (e) {
          e.preventDefault();
          if (f.open.checked && !f.model.value) { U.toast("اختر النموذج أولًا", true); return; }
          var btn = $("button.btn-primary", f); busy(btn, true);
          api("saveExamConfig", { grade: f.dataset.g, model: f.model.value, sections: f.sections.value, title: f.title.value, attempts: U.latin(f.attempts.value), review: f.review.checked, open: f.open.checked })
            .then(function () { busy(btn, false); U.toast("تم حفظ إعدادات " + U.GRADES[f.dataset.g]); }).catch(function (er) { busy(btn, false); fail(er); });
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
      var list = bank.filter(function (q) { return (!BF.grade || q.grade === BF.grade) && (!BF.subject || q.subject === BF.subject) && (!BF.mine || q.author === ME.username) && (!BF.q || (q.t + " " + q.skill).indexOf(BF.q) >= 0); });
      var subs = BF.grade ? mySubjects(BF.grade) : Object.keys(U.SUBJECTS);
      el.innerHTML = '<h1 class="dtitle">بنك الأسئلة</h1><div class="ptitle-row"><p class="muted">الأسئلة المنشورة تظهر للطلاب في صفحة التدريب لصفها تحت «بنك أسئلة المعلمين».</p><span><button class="btn btn-light" id="qimp">📄 استيراد من إكسل</button> <button class="btn btn-primary" id="qadd">➕ إضافة سؤال</button></span></div>' +
        '<div class="panel"><div class="filters"><div class="field"><label>الصف</label><select id="bg">' + opt("", "الكل", BF.grade) + gs.map(function (g) { return opt(g, U.GRADES[g], BF.grade); }).join("") + "</select></div>" +
        '<div class="field"><label>المادة</label><select id="bs">' + opt("", "الكل", BF.subject) + subs.map(function (s) { return opt(s, U.SUBJECTS[s], BF.subject); }).join("") + "</select></div>" +
        '<div class="field grow"><label>بحث</label><input id="bq" class="inp" value="' + esc(BF.q) + '"></div>' +
        '<label class="check"><input type="checkbox" id="bm"' + (BF.mine ? " checked" : "") + "> أسئلتي فقط</label></div>" +
        '<p class="muted small">' + ar(list.length) + " سؤالًا</p>" +
        '<div class="qlist">' + (list.map(function (q) {
          var canEdit = isAdmin() || q.author === ME.username;
          return '<div class="qitem' + (q.hidden ? " off" : "") + '"><div class="qmeta"><span class="pill">' + U.GRADE_SHORT[q.grade] + '</span><span class="pill">' + (U.SUBJECTS[q.subject] || q.subject) + "</span>" + (q.skill ? '<span class="pill soft">' + esc(q.skill) + "</span>" : "") + (q.hidden ? '<span class="pill">مخفي</span>' : "") + '<small class="muted">' + esc(q.author) + " · " + ar(esc(q.date)) + "</small></div>" +
            '<div class="qt">' + esc(q.t) + "</div>" + (q.img ? '<img class="q-img" src="' + esc(q.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : "") +
            '<ol class="qopts">' + q.o.map(function (o, i) { return '<li class="' + (i === q.a ? "ok" : "") + '"><span>' + U.LETTERS[i] + "</span>" + esc(o) + "</li>"; }).join("") + "</ol>" +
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
        return '<label class="qfo"><input type="radio" name="q_a" value="' + i + '"' + (q.a === i ? " checked" : "") + '><span class="lt">' + U.LETTERS[i] + '</span><input class="inp" id="q_o' + i + '" value="' + esc(x) + '" placeholder="الخيار ' + U.LETTERS[i] + (i > 1 ? " (اختياري)" : "") + '"></label>';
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

  /* ---------- روابط الطلاب ---------- */
  function renderLinks() {
    var el = shell("links", "");
    var base = U.siteBase();
    el.innerHTML = '<h1 class="dtitle">روابط الطلاب</h1><p class="muted">أرسل الرابط المناسب لطلاب كل صف. رابط الاختبار يطلب رقم الطالب وتُحفظ نتيجته، ورابط التدريب مفتوح للتدريب فقط.</p>' +
      myGrades().map(function (g) {
        var gm = grade(g);
        var rows = [["🧪 الاختبار", base + g + ".html#/exam"], ["🎯 التدريب (جميع النماذج)", base + g + ".html#/train"]];
        gm.models.forEach(function (m) { m.sections.forEach(function (s) { if (isAdmin() || mySubjects(g).indexOf(s.id) >= 0) rows.push(["تدريب: " + m.title + " – " + s.title, base + g + ".html#/train/q/" + m.id + "/" + s.id]); }); });
        return '<div class="panel"><h2 class="ptitle">' + U.GRADES[g] + "</h2>" + rows.map(function (r, i) {
          var share = "رابط " + r[0].replace(/^[^\s]+\s/, "") + " – " + U.GRADES[g] + "\n" + r[1];
          return '<div class="linkrow' + (i > 1 ? " sub" : "") + '"><span class="lbl">' + r[0] + '</span><input class="inp" readonly dir="ltr" value="' + esc(r[1]) + '"><button class="btn btn-light btn-xs" data-copy="' + esc(r[1]) + '">نسخ</button><a class="btn btn-wa btn-xs" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(share) + '">واتساب</a></div>';
        }).join("") + "</div>";
      }).join("");
    bindCopy();
  }

  /* ---------- حسابي ---------- */
  function renderAccount() {
    var el = shell("account", "");
    el.innerHTML = '<h1 class="dtitle">حسابي</h1><div class="panel narrow"><div class="kline"><span>الاسم</span><b>' + esc(ME.name) + '</b></div><div class="kline"><span>اسم المستخدم</span><b dir="ltr">' + esc(ME.username) + '</b></div><div class="kline"><span>الصلاحيات</span><b>' + esc(permText(ME.perms)) + "</b></div></div>" +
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
    ({ home: renderHome, reports: renderReports, students: renderStudents, teachers: renderTeachers, exams: renderExams, bank: renderBank, links: renderLinks, account: renderAccount })[t]();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
  // تحقق من صلاحية الجلسة وتحديث بيانات الحساب
  if (TOKEN) U.api("me", {}, TOKEN).then(function (u) { ME = u; U.save("nafs:me", u); }).catch(function (e) { if (e.message === "SESSION_EXPIRED") logout(true); });
})();
