(function () {
  "use strict";
  var U = window.NU, app = document.getElementById("schoolApp");
  var state = { role: "", items: [], submissions: [], grades: [], subjects: {}, tab: "all", q: "", subject: "",
    catalog: [], catalogSections: [], canManageSubjects: false, assignments: [],
    view: "home", subjSection: "", subjGrade: 1, subjEdit: null,
    teachers: null, classesDist: {}, assignTeacher: "", assignSection: "", assignGrade: 1 };
  /* كتالوج المواد الدراسية وإسناد المعلمين (v29.18) داخل المنصة التعليمية:
     مرجع واحد للمركزية ونافس وكانجارو والدروس والواجبات والجدول والإعلانات
     والتقارير وخطة التدخل. الأهلي بالعربية، والعالمي بالإنجليزية LTR. */
  var SECTION_NAMES = { "national-boys": "أهلي بنين", "national-girls": "أهلي بنات",
    "intl-boys": "عالمي بنين · International Boys", "intl-girls": "عالمي بنات · International Girls" };
  var GRADE_NAMES = { 1: "أول ابتدائي", 2: "ثاني ابتدائي", 3: "ثالث ابتدائي", 4: "رابع ابتدائي",
    5: "خامس ابتدائي", 6: "سادس ابتدائي", 7: "أول متوسط", 8: "ثاني متوسط", 9: "ثالث متوسط" };
  var SUBJECT_ALIASES = { "رياضيات": "math", "الرياضيات": "math", "لغتي": "arabic",
    "لغتي الخالدة": "arabic", "العربية": "arabic", "اللغة العربية": "arabic", "القراءة": "arabic",
    "علوم": "science", "العلوم": "science", "إنجليزي": "english", "اللغة الإنجليزية": "english",
    "دراسات إسلامية": "islamic", "الدراسات الإسلامية": "islamic", "دراسات اجتماعية": "social",
    "الدراسات الاجتماعية": "social", "تقنية رقمية": "digital", "مهارات حياتية": "life-skills",
    "مهارات حياتية وأسرية": "life-skills", "تربية فنية": "art", "تربية بدنية": "pe",
    reading: "arabic" };
  function resolveSubjectId(v, section) {
    var raw = String(v == null ? "" : v).trim();
    if (raw === "computer") return section && section.indexOf("intl-") === 0 ? "computing" : "digital";
    return SUBJECT_ALIASES[raw] || raw.toLowerCase();
  }
  function gradeSectionNum(code) {
    var m = String(code || "").match(/^(ig|g)(\d{1,2})(f?)$/);
    if (!m) return { section: "", grade: 0 };
    return { section: (m[1] === "ig" ? "intl-" : "national-") + (m[3] ? "girls" : "boys"), grade: +m[2] };
  }
  function catalogFor(section, grade, activeOnly) {
    return state.catalog.filter(function (x) {
      return x.section === section && +x.grade === +grade && (!activeOnly || x.active);
    }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }
  function subjectLabel(id, gradeCode) {
    var gn = gradeSectionNum(gradeCode), rid = resolveSubjectId(id, gn.section);
    var hit = state.catalog.filter(function (x) {
      return x.id === rid && (!gn.section || x.section === gn.section) &&
        (!gn.grade || +x.grade === gn.grade);
    })[0] || state.catalog.filter(function (x) { return x.id === rid; })[0];
    if (hit) return gn.section.indexOf("intl-") === 0 ? hit.nameEn : hit.nameAr;
    return state.subjects[id] || state.subjects[rid] || id;
  }
  function isManager() {
    var a = info();
    return state.role === "staff" && a.staff && (a.staff.user.role === "admin" || a.staff.user.role === "supervisor");
  }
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
      if (state.subject && resolveSubjectId(x.subject, gradeSectionNum(x.grade).section) !== state.subject &&
          x.subject !== state.subject) return false;
      if (state.q && (x.title + " " + x.body + " " + subjectLabel(x.subject, x.grade)).indexOf(state.q) < 0) return false;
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
    var seenSub = {}, subOpts = [];
    state.catalog.forEach(function (x) {
      if (x.active && !seenSub[x.id]) { seenSub[x.id] = 1;
        subOpts.push([x.id, x.section.indexOf("intl-") === 0 ? x.nameEn : x.nameAr]); }
    });
    Object.keys(state.subjects).forEach(function (k) {
      var rid = resolveSubjectId(k, "");
      if (!seenSub[rid] && state.items.some(function (x) { return x.subject === k; })) {
        seenSub[rid] = 1; subOpts.push([rid, state.subjects[k]]);
      }
    });
    var subjects = '<option value="">كل المواد</option>' + subOpts.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (state.subject === o[0] ? " selected" : "") + '>' + esc(o[1]) + '</option>';
    }).join("");
    return '<div class="school-tools"><div class="school-tabs">' + tabs + '<a class="school-tab" href="central.html" style="text-decoration:none;color:inherit">📝 الاختبارات المركزية</a></div>' +
      '<input id="schoolQ" type="search" placeholder="ابحث في الدروس والواجبات…" value="' + esc(state.q) + '">' +
      '<select id="schoolSubject">' + subjects + '</select>' +
      (state.role === "staff" ? '<button class="btn btn-primary" id="newItem">➕ نشر محتوى</button><button class="btn btn-light" id="seedLessons">📚 إضافة دروس بداية</button>' : "") +
      (isManager() ? '<button class="btn btn-light" id="goSubjects">📚 المواد الدراسية</button><button class="btn btn-light" id="goAssign">🧑‍🏫 إسناد المعلمين</button>' : "") + '</div>';
  }
  function itemCard(x) {
    var sub = state.role === "student" && x.type === "assignment" ? submissionFor(x.id) : null;
    var late = x.type === "assignment" && x.dueAt && new Date(x.dueAt) < new Date() && !sub;
    var chips = '<span class="school-chip">' + TYPES[x.type] + '</span><span class="school-chip">' + esc(subjectLabel(x.subject, x.grade)) + '</span>' +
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

  function managerNav(active) {
    return '<div class="school-tools"><button class="btn btn-light" data-nav="home">🏫 المنصة التعليمية</button>' +
      '<button class="btn ' + (active === "subjects" ? "btn-primary" : "btn-light") + '" data-nav="subjects">📚 المواد الدراسية</button>' +
      '<button class="btn ' + (active === "assign" ? "btn-primary" : "btn-light") + '" data-nav="assign">🧑‍🏫 إسناد المعلمين</button></div>';
  }
  function bindManagerNav() {
    Array.prototype.forEach.call(app.querySelectorAll("[data-nav]"), function (b) {
      b.onclick = function () { state.view = b.dataset.nav; location.hash = state.view === "home" ? "" : state.view; render(); };
    });
  }
  function sectionGradePickers(secId, gradeId, section, grade) {
    var secs = state.catalogSections.length ? state.catalogSections : Object.keys(SECTION_NAMES);
    return '<label>القسم<select id="' + secId + '">' + secs.map(function (sec) {
        return '<option value="' + sec + '"' + (sec === section ? " selected" : "") + '>' + esc(SECTION_NAMES[sec] || sec) + '</option>';
      }).join("") + '</select></label>' +
      '<label>الصف<select id="' + gradeId + '">' + Object.keys(GRADE_NAMES).map(function (g) {
        return '<option value="' + g + '"' + (+g === +grade ? " selected" : "") + '>' + GRADE_NAMES[g] + '</option>';
      }).join("") + '</select></label>';
  }
  function subjectsView() {
    if (!state.subjSection) state.subjSection = state.catalogSections[0] || "national-boys";
    var list = catalogFor(state.subjSection, state.subjGrade, false);
    var intl = state.subjSection.indexOf("intl-") === 0;
    var e = state.subjEdit;
    var form = e ? '<section class="school-panel"><h2>' + (e.id ? "تعديل مادة" : "إضافة مادة") + ' — ' +
      esc(SECTION_NAMES[state.subjSection]) + ' · ' + GRADE_NAMES[state.subjGrade] + '</h2>' +
      '<form id="subjectForm" class="school-form">' +
      '<label>اسم المادة بالعربية<input name="nameAr" value="' + esc(e.nameAr || "") + '" placeholder="مثال: رياضيات"></label>' +
      '<label>Subject (English)<input name="nameEn" dir="ltr" value="' + esc(e.nameEn || "") + '" placeholder="e.g. Mathematics"></label>' +
      '<label>الترتيب<input name="order" type="number" min="1" max="99" value="' + esc(e.order || list.length + 1) + '"></label>' +
      '<label class="check"><input type="checkbox" name="active"' + (e.active === false ? "" : " checked") + '> مفعّلة</label>' +
      (e.id ? '<p class="muted">معرف المادة الثابت: <bdi dir="ltr">' + esc(e.id) + '</bdi> — لا يتغير بتغيّر الاسم.</p>' : '') +
      '<div class="full school-actions"><button class="btn btn-primary">حفظ المادة</button>' +
      '<button type="button" class="btn btn-light" id="cancelSubject">إلغاء</button></div></form></section>' : "";
    app.innerHTML = hero() + managerNav("subjects") +
      '<section class="school-panel"><h2>📚 المواد الدراسية</h2>' +
      '<p class="muted">كتالوج واحد يحكم الاختبارات المركزية وتدريب نافس وكانجارو والدروس والواجبات والجدول والإعلانات والتقارير وخطة التدخل. ' +
      'مشرف القسم يدير مواد أقسامه فقط، والمشرف العام كل الأقسام. تعطيل مادة يخفيها من قوائم الاختيار ولا يحذف محتوى أو إسنادًا سابقًا.</p>' +
      '<div class="school-form">' + sectionGradePickers("subjSection", "subjGrade", state.subjSection, state.subjGrade) + '</div>' +
      '<p><b>' + esc(SECTION_NAMES[state.subjSection]) + ' · ' + GRADE_NAMES[state.subjGrade] + ':</b> ' +
      list.filter(function (x) { return x.active; }).length + ' مادة مفعّلة من ' + list.length + '</p>' +
      (list.length ? '<div class="subject-list">' + list.map(function (x) {
        return '<div class="subject-row' + (x.active ? "" : " off") + '"><div><b' + (intl ? ' dir="ltr"' : "") + '>' +
          esc(intl ? x.nameEn : x.nameAr) + '</b><small' + (intl ? "" : ' dir="ltr"') + '>' +
          esc(intl ? x.nameAr : x.nameEn) + ' · <bdi dir="ltr">' + esc(x.id) + '</bdi></small></div>' +
          '<span class="school-chip ' + (x.active ? "done" : "late") + '">' + (x.active ? "مفعّلة" : "معطّلة") + '</span>' +
          '<button class="btn btn-light btn-xs" data-subject-edit="' + esc(x.id) + '">تعديل</button>' +
          '<button class="btn btn-light btn-xs" data-subject-toggle="' + esc(x.id) + '">' + (x.active ? "تعطيل" : "تفعيل") + '</button></div>';
      }).join("") + '</div>'
      : '<div class="school-empty">لا مواد محمّلة لهذا القسم والصف بعد. إن ظهرت فارغة في كل الأقسام فانشر سكريبت v29.18 أولًا ثم حدّث الصفحة.</div>') +
      '<div class="school-actions" style="margin-top:14px"><button class="btn btn-primary" id="addSubject">➕ إضافة مادة</button></div></section>' + form;
    bindManagerNav();
    document.getElementById("subjSection").onchange = function () { state.subjSection = this.value; state.subjEdit = null; render(); };
    document.getElementById("subjGrade").onchange = function () { state.subjGrade = +this.value; state.subjEdit = null; render(); };
    document.getElementById("addSubject").onclick = function () {
      state.subjEdit = { id: "", nameAr: "", nameEn: "", active: true, order: list.length + 1 }; render();
    };
    Array.prototype.forEach.call(app.querySelectorAll("[data-subject-edit]"), function (b) {
      b.onclick = function () {
        state.subjEdit = list.filter(function (x) { return x.id === b.dataset.subjectEdit; })[0]; render();
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-subject-toggle]"), function (b) {
      b.onclick = function () {
        b.disabled = true;
        api("subjectToggle", { section: state.subjSection, grade: state.subjGrade, id: b.dataset.subjectToggle })
          .then(function (r) { state.catalog = r.subjects || state.catalog; U.toast("تم التحديث ✓"); render(); })
          .catch(function (er) { b.disabled = false; alert(er.message); });
      };
    });
    var f = document.getElementById("subjectForm");
    if (f) {
      document.getElementById("cancelSubject").onclick = function () { state.subjEdit = null; render(); };
      f.onsubmit = function (ev) {
        ev.preventDefault();
        var btn = f.querySelector("button"); btn.disabled = true;
        api("subjectSave", { id: e.id || "", section: state.subjSection, grade: state.subjGrade,
          nameAr: f.nameAr.value, nameEn: f.nameEn.value, order: +f.order.value || 0, active: f.active.checked })
          .then(function (r) { state.catalog = r.subjects || state.catalog; state.subjEdit = null; U.toast("حُفظت المادة ✓"); render(); })
          .catch(function (er) { btn.disabled = false; alert(er.message); });
      };
    }
  }
  function assignView() {
    if (!state.assignSection) state.assignSection = state.catalogSections[0] || "national-boys";
    if (state.teachers === null) {
      app.innerHTML = hero() + managerNav("assign") + '<div class="school-panel">⏳ جارٍ تحميل المعلمين وإسنادهم…</div>';
      bindManagerNav();
      api("teacherAssignmentsList", {}).then(function (r) {
        state.teachers = r.teachers || []; state.classesDist = r.classes || {};
        if (!state.assignTeacher && state.teachers.length) state.assignTeacher = state.teachers[0].username;
        render();
      }).catch(function (er) {
        state.teachers = [];
        app.innerHTML = hero() + managerNav("assign") + '<div class="school-panel"><div class="school-error">' +
          esc(er.message) + '</div><p class="muted">إن كان الإجراء غير معروف فانشر سكريبت v29.18 أولًا ثم حدّث الصفحة.</p></div>';
        bindManagerNav();
      });
      return;
    }
    var teacher = state.teachers.filter(function (t) { return t.username === state.assignTeacher; })[0];
    var mine = teacher ? teacher.assignments : [];
    var inScope = mine.filter(function (p) {
      var a = p.split(":"); return a[0] === state.assignSection && +a[1] === +state.assignGrade;
    });
    var list = catalogFor(state.assignSection, state.assignGrade, true);
    var intl = state.assignSection.indexOf("intl-") === 0;
    var slot = (state.classesDist[state.assignSection] || {})[state.assignGrade] || {};
    var classes = (slot.classes || []).map(function (c) { return c.cls; });
    app.innerHTML = hero() + managerNav("assign") +
      '<section class="school-panel"><h2>🧑‍🏫 إسناد المعلمين</h2>' +
      '<p class="muted">اختر المعلم ثم القسم والصف، وعلّم مواده من الكتالوج وفصوله اختياريًا (بلا فصل = كل الفصول). ' +
      'هذا الإسناد الواحد يحكم الاختبارات المركزية والدروس والواجبات والجدول والإعلانات والتقارير وخطة التدخل، ' +
      'وصلاحيات نافس الحالية تبقى محسوبة كما هي. الحفظ يمس قسمًا وصفًا واحدًا في كل مرة ولا يحذف إسنادًا آخر.</p>' +
      '<div class="school-form"><label>المعلم<select id="assignTeacher">' +
      (state.teachers.length ? state.teachers.map(function (t) {
        return '<option value="' + esc(t.username) + '"' + (t.username === state.assignTeacher ? " selected" : "") + '>' +
          esc(t.name || t.username) + (t.active ? "" : " (موقوف)") + '</option>';
      }).join("") : '<option value="">لا معلمين في نطاقك بعد</option>') + '</select></label>' +
      sectionGradePickers("assignSection", "assignGrade", state.assignSection, state.assignGrade) + '</div>' +
      (teacher ? '<h3>إسناد ' + esc(teacher.name || teacher.username) + ' الحالي كله</h3><p>' +
        (mine.length ? mine.map(function (p) {
          var a = p.split(":");
          return '<span class="school-chip">' + esc(SECTION_NAMES[a[0]] || a[0]) + ' · ' +
            esc(GRADE_NAMES[a[1]] || a[1]) + ' · ' + esc(subjectLabel(a[2], "")) +
            (a[3] ? ' · فصل ' + esc(a[3]) : ' · كل الفصول') + '</span> ';
        }).join("") : '<span class="muted">لا إسناد صريح بعد — يعمل بصلاحيات نافس الحالية إن وجدت.</span>') + '</p>' +
        '<h3>مواد ' + esc(SECTION_NAMES[state.assignSection]) + ' · ' + GRADE_NAMES[state.assignGrade] + '</h3>' +
        (list.length ? '<div class="subject-list">' + list.map(function (x) {
          var tuples = inScope.filter(function (p) { return p.split(":")[2] === x.id; });
          var allOn = tuples.some(function (p) { return !p.split(":")[3]; });
          return '<div class="subject-row assign-row"><label class="check"><input type="checkbox" class="asg-sub" value="' +
            esc(x.id) + '"' + (tuples.length ? " checked" : "") + '> <b' + (intl ? ' dir="ltr"' : "") + '>' +
            esc(intl ? x.nameEn : x.nameAr) + '</b></label><div class="assign-classes">' +
            '<label class="check"><input type="checkbox" class="asg-all" data-sub="' + esc(x.id) + '"' +
            (allOn || !tuples.length ? " checked" : "") + '> كل الفصول</label>' +
            classes.map(function (cls) {
              var on = tuples.some(function (p) { return p.split(":")[3] === cls; });
              return '<label class="check"><input type="checkbox" class="asg-cls" data-sub="' + esc(x.id) +
                '" value="' + esc(cls) + '"' + (on ? " checked" : "") + '> فصل ' + esc(cls) + '</label>';
            }).join("") +
            (classes.length ? "" : '<span class="muted">لا فصول طلاب في هذا الصف بعد</span>') +
            '</div></div>';
        }).join("") + '</div>' : '<div class="school-empty">لا مواد مفعّلة في هذا القسم والصف. فعّلها من «المواد الدراسية» أولًا.</div>') +
        '<div class="school-actions" style="margin-top:14px"><button class="btn btn-primary" id="saveAssign">حفظ إسناد هذا القسم والصف</button></div>'
      : '<div class="school-empty">أضف حسابات المعلمين من لوحة الحسابات أولًا، ثم ارجع هنا لإسناد موادهم.</div>') +
      '</section>';
    bindManagerNav();
    var ts = document.getElementById("assignTeacher");
    if (ts) ts.onchange = function () { state.assignTeacher = this.value; render(); };
    document.getElementById("assignSection").onchange = function () { state.assignSection = this.value; render(); };
    document.getElementById("assignGrade").onchange = function () { state.assignGrade = +this.value; render(); };
    Array.prototype.forEach.call(app.querySelectorAll(".asg-all"), function (c) {
      c.onchange = function () {
        if (!c.checked) return;
        Array.prototype.forEach.call(app.querySelectorAll('.asg-cls[data-sub="' + c.dataset.sub + '"]'),
          function (x) { x.checked = false; });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll(".asg-cls"), function (c) {
      c.onchange = function () {
        if (!c.checked) return;
        var all = app.querySelector('.asg-all[data-sub="' + c.dataset.sub + '"]');
        if (all) all.checked = false;
        var sub = app.querySelector('.asg-sub[value="' + c.dataset.sub + '"]');
        if (sub) sub.checked = true;
      };
    });
    var save = document.getElementById("saveAssign");
    if (save) save.onclick = function () {
      /* إسناد خارج أقسامي لا يُرسل أصلًا؛ الخادم يبقيه كما هو */
      var kept = mine.filter(function (p) {
        var a = p.split(":");
        return state.catalogSections.indexOf(a[0]) >= 0 &&
          !(a[0] === state.assignSection && +a[1] === +state.assignGrade);
      });
      var entries = kept.slice();
      Array.prototype.forEach.call(app.querySelectorAll(".asg-sub:checked"), function (c) {
        var base = state.assignSection + ":" + state.assignGrade + ":" + c.value;
        var clsOn = Array.prototype.filter.call(
          app.querySelectorAll('.asg-cls[data-sub="' + c.value + '"]:checked'),
          function () { return true; }).map(function (x) { return x.value; });
        var all = app.querySelector('.asg-all[data-sub="' + c.value + '"]');
        if ((all && all.checked) || !clsOn.length) entries.push(base);
        else clsOn.forEach(function (cls) { entries.push(base + ":" + cls); });
      });
      save.disabled = true; save.textContent = "جارٍ الحفظ…";
      api("teacherAssignmentSave", { username: state.assignTeacher, assignments: entries })
        .then(function (r) {
          teacher.assignments = r.assignments || entries;
          U.toast("حُفظ الإسناد ✓"); render();
        }).catch(function (er) { save.disabled = false; save.textContent = "حفظ إسناد هذا القسم والصف"; alert(er.message); });
    };
  }
  function render() {
    if (state.view === "subjects" && isManager()) { subjectsView(); return; }
    if (state.view === "assign" && isManager()) { assignView(); return; }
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
    var gs = document.getElementById("goSubjects");
    if (gs) gs.onclick = function () { state.view = "subjects"; location.hash = "subjects"; render(); };
    var ga = document.getElementById("goAssign");
    if (ga) ga.onclick = function () { state.view = "assign"; location.hash = "assign"; render(); };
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
    function subjectOptsFor(gradeCode, selected) {
      var gn = gradeSectionNum(gradeCode), intl = gn.section.indexOf("intl-") === 0;
      var rid = resolveSubjectId(selected, gn.section);
      var opts = [{ id: "general", label: "عام (إعلان أو موعد للصف كله)" }];
      catalogFor(gn.section, gn.grade, true).forEach(function (c) {
        opts.push({ id: c.id, label: intl ? c.nameEn : c.nameAr });
      });
      if (rid && rid !== "general" && !opts.some(function (o) { return o.id === rid; }))
        opts.push({ id: selected, label: subjectLabel(selected, gradeCode) + " (مادة سابقة)" });
      return opts.map(function (o) {
        return '<option value="' + esc(o.id) + '"' +
          ((o.id === selected || o.id === rid) ? " selected" : "") + '>' + esc(o.label) + '</option>';
      }).join("");
    }
    var subjectOpts = subjectOptsFor(x.grade, x.subject);
    app.innerHTML = hero() + '<section class="school-panel"><h2>' + (x.id ? "تعديل المحتوى" : "نشر محتوى جديد") + '</h2>' +
      '<form id="itemForm" class="school-form">' +
      '<label>النوع<select name="type">' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '"' + (x.type === k ? " selected" : "") + '>' + TYPES[k] + '</option>'; }).join("") + '</select></label>' +
      '<label>الصف / القسم<select name="grade">' + gradeOpts + '</select></label>' +
      '<label>المادة (من كتالوج القسم والصف)<select name="subject">' + subjectOpts + '</select></label>' +
      '<label>الفصل (اتركه فارغًا لكل الفصول)<input name="cls" value="' + esc(x.cls) + '" placeholder="مثال: 1"></label>' +
      '<label class="full">العنوان<input name="title" required value="' + esc(x.title) + '"></label>' +
      '<label class="full">الشرح / التعليمات<textarea name="body" rows="5">' + esc(x.body) + '</textarea></label>' +
      '<label class="full">رابط فيديو أو PDF أو ملف (اختياري)<input name="url" dir="ltr" placeholder="https://…" value="' + esc(x.url) + '"></label>' +
      '<label>موعد تسليم الواجب<input name="dueAt" type="datetime-local" value="' + esc(String(x.dueAt || "").slice(0, 16)) + '"></label>' +
      '<label>موعد الحصة / الحدث<input name="eventAt" type="datetime-local" value="' + esc(String(x.eventAt || "").slice(0, 16)) + '"></label>' +
      '<div class="full school-actions"><button class="btn btn-primary">نشر / حفظ</button><button type="button" class="btn btn-light" id="cancelItem">رجوع</button></div>' +
      '</form></section>';
    document.getElementById("cancelItem").onclick = render;
    var itemFormEl = document.getElementById("itemForm");
    itemFormEl.grade.onchange = function () {
      var cur = itemFormEl.subject.value;
      itemFormEl.subject.innerHTML = subjectOptsFor(this.value, cur);
      itemFormEl.subject.dir = gradeSectionNum(this.value).section.indexOf("intl-") === 0 ? "ltr" : "rtl";
    };
    itemFormEl.subject.dir = gradeSectionNum(x.grade).section.indexOf("intl-") === 0 ? "ltr" : "rtl";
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
      state.catalog = d.catalog || []; state.catalogSections = d.catalogSections || [];
      state.canManageSubjects = !!d.canManageSubjects; state.assignments = d.assignments || [];
      if (location.hash === "#subjects" && isManager()) state.view = "subjects";
      if (location.hash === "#assign" && isManager()) state.view = "assign";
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
