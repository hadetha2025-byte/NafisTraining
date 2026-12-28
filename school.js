(function () {
  "use strict";
  var U = window.NU, app = document.getElementById("schoolApp");
  var state = { role: "", items: [], submissions: [], grades: [], subjects: {}, tab: "all", q: "", subject: "" };
  var TYPES = { lesson: "📖 درس", assignment: "✍️ واجب", announcement: "📣 إعلان", schedule: "🗓️ جدول / موعد" };
  function esc(v) { return U.esc(v == null ? "" : v); }
  function info() { return U.authInfo(); }
  function api(action, data) {
    var a = info();
    return U.api(action, data || {}, a.staff ? a.staff.token : "");
  }
  function studentData(extra) {
    var a = info(), d = extra || {};
    if (a.student) { d.id = a.student.student.id; d.grade = a.student.student.grade; d.studentToken = a.student.studentToken; }
    return d;
  }
  function fmtDate(v) {
    if (!v) return "";
    var d = new Date(v);
    return isNaN(d.getTime()) ? v : d.toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short" });
  }
  function submissionFor(itemId) {
    return state.submissions.filter(function (s) { return s.itemId === itemId; })[0] || null;
  }
  function visibleItems() {
    return state.items.filter(function (x) {
      if (state.tab !== "all" && x.type !== state.tab) return false;
      if (state.subject && x.subject !== state.subject) return false;
      if (state.q && (x.title + " " + x.body + " " + (state.subjects[x.subject] || "")).indexOf(state.q) < 0) return false;
      return true;
    }).sort(function (a, b) {
      var av = a.type === "schedule" ? a.eventAt : a.type === "assignment" ? a.dueAt : a.createdAt;
      var bv = b.type === "schedule" ? b.eventAt : b.type === "assignment" ? b.dueAt : b.createdAt;
      return String(av || "").localeCompare(String(bv || ""));
    });
  }
  function hero() {
    var a = info(), who = state.role === "staff"
      ? "<b>" + esc(a.staff.user.name || a.staff.user.username) + "</b><br><small>" + esc(U.roleText(a.staff.user)) + "</small>"
      : "<b>" + esc(a.student.student.name) + "</b><br><small>" + esc(U.GRADES[a.student.student.grade] || "") + (a.student.student.cls ? " · فصل " + esc(a.student.student.cls) : "") + "</small>";
    return '<section class="school-hero"><div><h1>🏫 منصة أجيال التعليمية</h1>' +
      '<p>دروسك وواجباتك وإعلانات مدرستك ومواعيدك في مكان واحد، وبجانبها نافس وكانجارو بنفس حسابك.</p></div>' +
      '<div class="who">' + who + '</div></section>';
  }
  function announcementBoard() {
    var anns = state.items.filter(function (x) { return x.type === "announcement"; })
      .sort(function (a, b) { return String(b.createdAt || "").localeCompare(String(a.createdAt || "")); }).slice(0, 5);
    return '<section class="announcement-board"><div class="board-head"><h2>📣 لوحة الإعلانات</h2>' +
      (state.role === "staff" ? '<button class="btn btn-primary" id="newAnnouncement">➕ إضافة إعلان</button>' : "") + '</div>' +
      (anns.length ? '<div class="board-list">' + anns.map(function (x) {
        return '<article class="board-item"><h3>' + esc(x.title) + '</h3>' +
          (x.body ? '<p>' + esc(x.body) + '</p>' : "") +
          '<small>' + esc(U.GRADE_SHORT[x.grade] || U.GRADES[x.grade] || x.grade) +
          (x.cls ? ' · فصل ' + esc(x.cls) : ' · كل الفصول') + ' · ' + esc(fmtDate(x.createdAt)) + '</small>' +
          (x.url ? '<p><a href="' + esc(x.url) + '" target="_blank" rel="noopener">فتح رابط الإعلان</a></p>' : "") + '</article>';
      }).join("") + '</div>' : '<p class="board-empty">لا توجد إعلانات بعد.' +
        (state.role === "staff" ? ' اضغط «إضافة إعلان» لنشر أول إعلان.' : "") + '</p>') + '</section>';
  }
  function stats() {
    var c = { lesson: 0, assignment: 0, announcement: 0, schedule: 0 };
    state.items.forEach(function (x) { if (c[x.type] != null) c[x.type]++; });
    return '<div class="school-stats">' +
      [["📖 الدروس", c.lesson], ["✍️ الواجبات", c.assignment], ["📣 الإعلانات", c.announcement], ["🗓️ المواعيد", c.schedule]]
        .map(function (x) { return '<div class="school-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join("") + '</div>';
  }
  function tools() {
    var tabs = [["all", "الكل"], ["lesson", "📖 دروسي"], ["assignment", "✍️ واجباتي"], ["announcement", "📣 الإعلانات"], ["schedule", "🗓️ جدولي"]]
      .map(function (t) { return '<button type="button" class="school-tab' + (state.tab === t[0] ? " on" : "") + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join("");
    var subjects = '<option value="">كل المواد</option>' + Object.keys(state.subjects).map(function (k) {
      return '<option value="' + k + '"' + (state.subject === k ? " selected" : "") + '>' + esc(state.subjects[k]) + '</option>';
    }).join("");
    return '<div class="school-tools"><div class="school-tabs">' + tabs + '<a class="school-tab" href="central.html" style="text-decoration:none;color:inherit">📝 الاختبارات المركزية</a></div>' +
      '<input id="schoolQ" type="search" placeholder="ابحث في الدروس والواجبات…" value="' + esc(state.q) + '">' +
      '<select id="schoolSubject">' + subjects + '</select>' +
      (state.role === "staff" ? '<button class="btn btn-primary" id="newItem">➕ نشر محتوى</button><button class="btn btn-light" id="seedLessons">📚 إضافة دروس بداية</button>' : "") + '</div>';
  }
  function itemCard(x) {
    var sub = state.role === "student" && x.type === "assignment" ? submissionFor(x.id) : null;
    var late = x.type === "assignment" && x.dueAt && new Date(x.dueAt) < new Date() && !sub;
    var chips = '<span class="school-chip">' + TYPES[x.type] + '</span><span class="school-chip">' + esc(state.subjects[x.subject] || x.subject) + '</span>' +
      '<span class="school-chip">' + esc(U.GRADE_SHORT[x.grade] || U.GRADES[x.grade] || x.grade) + (x.cls ? " · فصل " + esc(x.cls) : " · كل الفصول") + '</span>';
    if (x.dueAt) chips += '<span class="school-chip ' + (late ? "late" : "due") + '">التسليم: ' + esc(fmtDate(x.dueAt)) + '</span>';
    if (x.eventAt) chips += '<span class="school-chip due">الموعد: ' + esc(fmtDate(x.eventAt)) + '</span>';
    if (sub) chips += '<span class="school-chip done">' + esc(sub.status) + (sub.score !== "" ? " · الدرجة " + esc(sub.score) : "") + '</span>';
    var extra = "";
    if (sub && sub.feedback) extra += '<p><b>ملاحظة المعلم:</b> ' + esc(sub.feedback) + '</p>';
    if (state.role === "student" && x.type === "assignment") {
      extra += '<form class="submit-form" data-id="' + esc(x.id) + '"><label>إجابتك<textarea name="answer" rows="3" placeholder="اكتب إجابتك هنا">' + esc(sub ? sub.answer : "") + '</textarea></label>' +
        '<label>رابط صورة أو ملف التسليم (اختياري)<input name="url" dir="ltr" placeholder="https://…" value="' + esc(sub ? sub.url : "") + '"></label>' +
        '<button class="btn btn-primary">' + (sub ? "تحديث التسليم" : "تسليم الواجب") + '</button></form>';
    }
    if (state.role === "staff") {
      var subs = state.submissions.filter(function (s) { return s.itemId === x.id; });
      if (x.type === "assignment") extra += '<p><b>التسليمات:</b> ' + subs.length + '</p>' + subs.map(function (s) {
        return '<div class="submission"><b>' + esc(s.studentName) + '</b> · ' + esc(s.cls || "") + '<br><small>' + esc(fmtDate(s.submittedAt)) + ' · ' + esc(s.status) + '</small>' +
          (s.answer ? '<p>' + esc(s.answer) + '</p>' : "") +
          (s.url ? '<p><a href="' + esc(s.url) + '" target="_blank" rel="noopener">فتح ملف التسليم</a></p>' : "") +
          '<form class="grade-form" data-id="' + esc(s.id) + '"><input name="score" type="number" min="0" max="100" placeholder="الدرجة من 100" value="' + esc(s.score) + '">' +
          '<input name="feedback" placeholder="ملاحظة للطالب" value="' + esc(s.feedback) + '"><button class="btn btn-light">حفظ التصحيح</button></form></div>';
      }).join("");
      extra += '<div class="school-actions"><button class="btn btn-light" data-edit="' + esc(x.id) + '">تعديل</button>' +
        '<button class="btn btn-light" data-delete="' + esc(x.id) + '">حذف</button></div>';
    }
    return '<article class="school-card"><div class="school-meta">' + chips + '</div><h3>' + esc(x.title) + '</h3>' +
      (x.body ? '<p>' + esc(x.body) + '</p>' : "") +
      (x.url ? '<p><a class="btn btn-light" href="' + esc(x.url) + '" target="_blank" rel="noopener">فتح الدرس / الملف</a></p>' : "") +
      '<small>نشره ' + esc(x.createdByName || "") + ' · ' + esc(fmtDate(x.createdAt)) + '</small>' + extra + '</article>';
  }
  function render() {
    var items = visibleItems();
    app.innerHTML = hero() + announcementBoard() + stats() + tools() +
      (items.length ? '<div class="school-grid">' + items.map(itemCard).join("") + '</div>'
        : '<div class="school-empty"><h2>لا يوجد محتوى هنا بعد</h2><p>' +
          (state.role === "staff" ? "اضغط «نشر محتوى» لإضافة أول درس أو واجب أو إعلان أو موعد." : "عندما ينشر معلمك درسًا أو واجبًا سيظهر هنا.") + '</p></div>');
    bind();
  }
  function bind() {
    Array.prototype.forEach.call(app.querySelectorAll("[data-tab]"), function (b) {
      b.onclick = function () { state.tab = b.dataset.tab; render(); };
    });
    var q = document.getElementById("schoolQ");
    if (q) q.oninput = function () { state.q = q.value.trim(); var pos = q.selectionStart; render(); var nq = document.getElementById("schoolQ"); nq.focus(); nq.setSelectionRange(pos, pos); };
    var sub = document.getElementById("schoolSubject");
    if (sub) sub.onchange = function () { state.subject = sub.value; render(); };
    var nw = document.getElementById("newItem");
    if (nw) nw.onclick = function () { itemForm(null); };
    var na = document.getElementById("newAnnouncement");
    if (na) na.onclick = function () {
      itemForm({ type: "announcement", subject: "general", grade: state.grades[0] || "", cls: "",
        title: "", body: "", url: "", dueAt: "", eventAt: "" });
    };
    var seed = document.getElementById("seedLessons");
    if (seed) seed.onclick = function () {
      if (!confirm("إضافة دروس بداية للصفوف والمواد داخل نطاقك؟ لن تتكرر الدروس الموجودة.")) return;
      seed.disabled = true; seed.textContent = "جارٍ إضافة الدروس…";
      api("seedLearningLessons", {}).then(function (r) {
        U.toast("أُضيف " + r.created + " درسًا، وتخطينا " + r.skipped + " موجودًا");
        return load();
      }).catch(function (e) { seed.disabled = false; alert(e.message); });
    };
    Array.prototype.forEach.call(app.querySelectorAll("[data-edit]"), function (b) {
      b.onclick = function () { itemForm(state.items.filter(function (x) { return x.id === b.dataset.edit; })[0]); };
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-delete]"), function (b) {
      b.onclick = function () {
        if (!confirm("حذف هذا المحتوى؟")) return;
        api("deleteLearningItem", { id: b.dataset.delete }).then(load).catch(function (e) { alert(e.message); });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll(".submit-form"), function (f) {
      f.onsubmit = function (e) {
        e.preventDefault();
        var btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "جارٍ التسليم…";
        api("submitAssignment", studentData({ itemId: f.dataset.id, answer: f.answer.value, url: f.url.value }))
          .then(function () { U.toast("تم تسليم الواجب ✓"); return load(); })
          .catch(function (er) { btn.disabled = false; alert(er.message); });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll(".grade-form"), function (f) {
      f.onsubmit = function (e) {
        e.preventDefault();
        api("gradeSubmission", { id: f.dataset.id, score: f.score.value, feedback: f.feedback.value })
          .then(function () { U.toast("حُفظ التصحيح ✓"); return load(); })
          .catch(function (er) { alert(er.message); });
      };
    });
  }
  function itemForm(x) {
    x = x || { type: "lesson", subject: "general", grade: state.grades[0] || "", cls: "", title: "", body: "", url: "", dueAt: "", eventAt: "" };
    var gradeOpts = state.grades.map(function (g) {
      return '<option value="' + g + '"' + (x.grade === g ? " selected" : "") + '>' + esc(U.GRADES[g] || g) + '</option>';
    }).join("");
    var subjectOpts = Object.keys(state.subjects).map(function (k) {
      return '<option value="' + k + '"' + (x.subject === k ? " selected" : "") + '>' + esc(state.subjects[k]) + '</option>';
    }).join("");
    app.innerHTML = hero() + '<section class="school-panel"><h2>' + (x.id ? "تعديل المحتوى" : "نشر محتوى جديد") + '</h2>' +
      '<form id="itemForm" class="school-form">' +
      '<label>النوع<select name="type">' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '"' + (x.type === k ? " selected" : "") + '>' + TYPES[k] + '</option>'; }).join("") + '</select></label>' +
      '<label>المادة<select name="subject">' + subjectOpts + '</select></label>' +
      '<label>الصف / القسم<select name="grade">' + gradeOpts + '</select></label>' +
      '<label>الفصل (اتركه فارغًا لكل الفصول)<input name="cls" value="' + esc(x.cls) + '" placeholder="مثال: 1"></label>' +
      '<label class="full">العنوان<input name="title" required value="' + esc(x.title) + '"></label>' +
      '<label class="full">الشرح / التعليمات<textarea name="body" rows="5">' + esc(x.body) + '</textarea></label>' +
      '<label class="full">رابط فيديو أو PDF أو ملف (اختياري)<input name="url" dir="ltr" placeholder="https://…" value="' + esc(x.url) + '"></label>' +
      '<label>موعد تسليم الواجب<input name="dueAt" type="datetime-local" value="' + esc(String(x.dueAt || "").slice(0, 16)) + '"></label>' +
      '<label>موعد الحصة / الحدث<input name="eventAt" type="datetime-local" value="' + esc(String(x.eventAt || "").slice(0, 16)) + '"></label>' +
      '<div class="full school-actions"><button class="btn btn-primary">نشر / حفظ</button><button type="button" class="btn btn-light" id="cancelItem">رجوع</button></div>' +
      '</form></section>';
    document.getElementById("cancelItem").onclick = render;
    document.getElementById("itemForm").onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "جارٍ الحفظ…";
      api("saveLearningItem", { item: { id: x.id || "", type: f.type.value, subject: f.subject.value, grade: f.grade.value,
        cls: f.cls.value, title: f.title.value, body: f.body.value, url: f.url.value,
        dueAt: f.dueAt.value, eventAt: f.eventAt.value } })
        .then(function () { U.toast("تم النشر ✓"); return load(); })
        .catch(function (er) { btn.disabled = false; alert(er.message); });
    };
  }
  function load() {
    app.innerHTML = '<div class="school-panel">⏳ جارٍ تحميل منصة أجيال التعليمية…</div>';
    return api("learningBootstrap", studentData({})).then(function (d) {
      state.role = d.role; state.items = d.items || []; state.submissions = d.submissions || [];
      state.grades = d.grades || []; state.subjects = d.subjects || {};
      render();
    }).catch(function (e) {
      if (String(e.message || "").indexOf("SESSION_EXPIRED") >= 0 || String(e.message || "").indexOf("انتهت جلستك") >= 0) {
        U.clearAuthLocal();
        app.innerHTML = '<section class="school-hero"><div><h1>🏫 منصة أجيال التعليمية</h1><p>انتهت جلستك السابقة. سجّل دخولك مرة أخرى بحسابك الحالي.</p></div></section><div id="schoolLogin"></div>';
        U.unifiedLoginForm(document.getElementById("schoolLogin"), {
          onStaff: function () { location.reload(); },
          onStudent: function () { location.reload(); }
        });
        return;
      }
      app.innerHTML = '<div class="school-panel"><h2>تعذر فتح المنصة التعليمية</h2><div class="school-error">' + esc(e.message) + '</div>' +
        '<p>إن كانت هذه أول مرة، يحتاج المشرف لصق سكريبت v29 في Apps Script ونشر نسخة جديدة من نفس النشر، ثم تحديث الصفحة.</p>' +
        '<button class="btn btn-primary" onclick="location.reload()">إعادة المحاولة</button></div>';
    });
  }
  function start() {
    var a = info();
    if (!a.staff && !a.student) {
      app.innerHTML = '<section class="school-hero"><div><h1>🏫 منصة أجيال التعليمية</h1><p>سجّل دخولك بحسابك الحالي: المعلم والمشرف باسم المستخدم، والطالب برقم الطالب والرقم السري.</p></div></section><div id="schoolLogin"></div>';
      U.unifiedLoginForm(document.getElementById("schoolLogin"), {
        onStaff: function () { location.reload(); },
        onStudent: function () { location.reload(); }
      });
      return;
    }
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
