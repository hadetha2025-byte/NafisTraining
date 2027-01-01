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
  /* الطالب يرى صفه وفصله فقط حتى لو وصلته بيانات أوسع (الخادم يفرضها أصلًا) */
  function ownItem(x) {
    if (state.role !== "student") return true;
    var a = info(); if (!a.student) return false;
    var me = a.student.student;
    return x.grade === me.grade &&
      (!x.cls || String(x.cls).trim() === String(me.cls || "").trim());
  }
  function visibleItems() {
    return state.items.filter(ownItem).filter(function (x) {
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
    var anns = state.items.filter(ownItem).filter(function (x) { return x.type === "announcement"; })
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
    state.items.filter(ownItem).forEach(function (x) { if (c[x.type] != null) c[x.type]++; });
    return '<div class="school-stats">' +
      [["📖 الدروس", c.lesson], ["✍️ الواجبات", c.assignment], ["📣 الإعلانات", c.announcement], ["🗓️ المواعيد", c.schedule]]
        .map(function (x) { return '<div class="school-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join("") + '</div>';
  }
  function tools() {
    var tabs = [["all", "الكل"], ["lesson", "📖 دروسي"], ["assignment", "✍️ واجباتي"], ["announcement", "📣 الإعلانات"], ["schedule", "🗓️ جدولي"]]
      .map(function (t) { return '<button type="button" class="school-tab' + (state.tab === t[0] ? " on" : "") + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join("");
    var seenSub = {}, subOpts = [];
    var myGn = state.role === "student" && info().student
      ? gradeSectionNum(info().student.student.grade) : null;
    state.catalog.forEach(function (x) {
      if (myGn && (x.section !== myGn.section || +x.grade !== myGn.grade)) return;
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
      (state.role === "staff" ? '<button class="btn btn-primary" id="newItem">➕ نشر محتوى</button><button class="btn btn-light" id="seedLessons">📚 إضافة دروس بداية</button>' +
        '<button class="btn btn-light" data-sp-nav="activities">📝 واجبات واختبارات دورية</button>' +
        '<button class="btn btn-light" data-sp-nav="behavior">⭐ السلوك والمخالفات</button>' +
         '<button class="btn btn-light" data-sp-nav="attendance">🗓️ غياب الحصص</button>' : "") +
      /* حسابات أولياء الأمور للمشرف فقط (قرار سامي 2027-01-01): لا زر للمعلم */
      (isManager() ? '<button class="btn btn-light" data-sp-nav="parents">👨‍👩‍👧 أولياء الأمور</button>' +
        '<button class="btn btn-light" id="goSubjects">📚 المواد الدراسية</button><button class="btn btn-light" id="goAssign">🧑‍🏫 إسناد المعلمين</button>' : "") + '</div>';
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
  /* ===== صفحة الطالب والأنشطة الدورية والسلوك وغياب الحصص (v29.20) ===== */
  var sp = { cache: {}, loading: "", activities: null, bank: [], selected: {},
    solve: null, answers: {}, timer: null, left: 0, confirmSubmit: false,
    preview: null, results: null, roster: [], behavior: null, attendance: null,
    report: null, msg: "", form: { grade: "", subject: "", cls: "", date: "", period: 1 } };
  function spToday() { return new Date().toISOString().slice(0, 10); }
  function spGrades() {
    var out = state.grades.slice();
    (state.assignments || []).forEach(function (a) {
      var code = (a.section.indexOf("intl-") === 0 ? "ig" : "g") + a.grade +
        (a.section.slice(-5) === "girls" ? "f" : "");
      if ([3, 6, 9].indexOf(+a.grade) >= 0 && out.indexOf(code) < 0) out.push(code);
    });
    return out.filter(function (g) { return /^(ig|g)[369]f?$/.test(g); });
  }
  function spSubjectsFor(grade) {
    var gn = gradeSectionNum(grade), list = catalogFor(gn.section, gn.grade, true);
    if (list.length) return list.map(function (x) {
      return { id: x.id, label: gn.section.indexOf("intl-") === 0 ? x.nameEn : x.nameAr };
    });
    return Object.keys(state.subjects).filter(function (k) { return k !== "general"; })
      .map(function (k) { return { id: k, label: state.subjects[k] }; });
  }
  function spGradeSubjectFields(prefix, grade, subject, cls) {
    var grades = spGrades();
    if (!grade || grades.indexOf(grade) < 0) grade = grades[0] || "";
    var subs = spSubjectsFor(grade);
    if (!subject || !subs.some(function (x) { return x.id === subject; }))
      subject = subs.length ? subs[0].id : "";
    return { grade: grade, subject: subject, html:
      '<label>الصف / القسم<select id="' + prefix + 'Grade">' + grades.map(function (g) {
        return '<option value="' + g + '"' + (g === grade ? " selected" : "") + '>' +
          esc(U.GRADE_SHORT[g] || U.GRADES[g] || g) + '</option>';
      }).join("") + '</select></label>' +
      '<label>المادة<select id="' + prefix + 'Subject">' + subs.map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === subject ? " selected" : "") + '>' +
          esc(x.label) + '</option>';
      }).join("") + '</select></label>' +
      '<label>الفصل (فارغ = كل الفصول)<input id="' + prefix + 'Cls" value="' + esc(cls || "") +
      '" placeholder="مثال: 1"></label>' };
  }
  function spBindGradeSubject(prefix, onChange) {
    var g = document.getElementById(prefix + "Grade"), s = document.getElementById(prefix + "Subject"),
      c = document.getElementById(prefix + "Cls");
    if (g) g.onchange = function () { onChange(g.value, "", c ? c.value : ""); };
    if (s) s.onchange = function () { onChange(g.value, s.value, c ? c.value : ""); };
    if (c) c.onchange = function () { onChange(g.value, s.value, c.value); };
  }
  function spMsg() {
    return sp.msg ? '<div class="school-panel sp-msg">' + esc(sp.msg) + '</div>' : "";
  }
  function spActivityCard(a) {
    var chips = '<span class="school-chip">' + (a.type === "test" ? "📝 اختبار دوري" : "✍️ واجب") + '</span>' +
      '<span class="school-chip">' + esc(subjectLabel(a.subject, a.grade)) + '</span>' +
      '<span class="school-chip">' + (a.kind === "written" ? "كتابي" : a.questionCount + " سؤالًا") + '</span>' +
      '<span class="school-chip">المحاولات: ' + a.myAttempts + " / " + a.attempts + '</span>';
    if (a.duration) chips += '<span class="school-chip due">المدة: ' + a.duration + " دقيقة</span>";
    if (a.closesAt) chips += '<span class="school-chip due">الإغلاق: ' + esc(fmtDate(a.closesAt)) + '</span>';
    if (a.myStatus) chips += '<span class="school-chip done">' + esc(a.myStatus) +
      (a.myScore !== "" ? " · " + a.myScore + " / " + a.myTotal + " (" + a.myPct + "٪)" : "") + '</span>';
    if (a.resultHidden) chips += '<span class="school-chip late">النتيجة مخفية حتى إغلاق النشاط لأن الإعادة مسموحة</span>';
    if (a.attempts <= 1 && a.myAttempts) chips += '<span class="school-chip">محاولة واحدة — لا إعادة</span>';
    var canSolve = a.status === "published" && a.attemptsLeft > 0;
    return '<article class="school-card"><div class="school-meta">' + chips + '</div><h3>' + esc(a.title) +
      '</h3>' + (a.body ? '<p>' + esc(a.body) + '</p>' : "") +
      '<small>' + esc(a.teacherName || "") + '</small>' +
      (a.myFeedback ? '<p><b>ملاحظة المعلم:</b> ' + esc(a.myFeedback) + '</p>' : "") +
      '<div class="school-actions">' +
      (canSolve ? '<button class="btn btn-primary" data-sp-solve="' + esc(a.id) + '">' +
        (a.myAttempts ? "إعادة المحاولة" : "بدء الحل") + '</button>' : "") +
      '</div></article>';
  }
  function spStudentLoad(section) {
    if (sp.cache[section] || sp.loading === section) return;
    sp.loading = section;
    api("studentPage", studentData({ section: section })).then(function (r) {
      sp.cache[section] = r; sp.loading = ""; render();
    }).catch(function (e) { sp.loading = ""; sp.msg = e.message; render(); });
  }
  function spStudentView() {
    var section = state.tab;
    if (sp.solve) { spSolveView(); return; }
    var tabs = [["home", "🏠 الرئيسية"], ["homework", "✍️ واجباتي"], ["tests", "📝 اختباراتي"],
      ["lessons", "📖 دروسي وإعلاناتي"], ["grades", "🏅 درجاتي"], ["behavior", "⭐ سلوكي"],
      ["absence", "🗓️ غيابي"]]
      .map(function (t) {
        return '<button type="button" class="school-tab' + (section === t[0] ? " on" : "") +
          '" data-sp-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join("") + '<a class="school-tab" href="central.html" style="text-decoration:none;color:inherit">📝 المركزية</a>';
    var head = hero() + '<div class="school-tools"><div class="school-tabs">' + tabs + '</div></div>' + spMsg();
    var data = sp.cache[section];
    if (!data) {
      app.innerHTML = head + '<div class="school-panel">⏳ جارٍ تحميل صفحتك…</div>';
      bindSpTabs(); spStudentLoad(section); return;
    }
    var body = "";
    if (section === "home") {
      var c = data.counters || {};
      body = '<div class="school-stats">' +
        [["✍️ واجبات لم تُسلَّم", c.homework || 0], ["📝 اختبارات مفتوحة", c.tests || 0],
         ["📣 إعلانات", c.announcements || 0], ["⭐ نقاط سلوكي", c.behaviorPoints || 0]]
        .map(function (x) { return '<div class="school-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join("") + '</div>' +
        (c.absentToday ? '<div class="school-error">تنبيه: سُجّل عليك غياب أو تأخر اليوم في ' +
          c.absentToday + ' حصة. راجع تبويب «غيابي».</div>' : "") +
        announcementBoard();
    } else if (section === "homework") {
      var learn = state.items.filter(ownItem).filter(function (x) { return x.type === "assignment"; });
      body = (data.activities.length || learn.length)
        ? '<div class="school-grid">' + data.activities.map(spActivityCard).join("") +
          learn.map(itemCard).join("") + '</div>'
        : '<div class="school-empty"><h2>لا واجبات منشورة الآن</h2><p>عندما ينشر معلمك واجبًا سيظهر هنا.</p></div>';
    } else if (section === "tests") {
      body = data.activities.length
        ? '<div class="school-grid">' + data.activities.map(spActivityCard).join("") + '</div>'
        : '<div class="school-empty"><h2>لا اختبارات دورية منشورة الآن</h2>' +
          '<p>الاختبارات المركزية ونافس وكانجارو من روابطها أعلى الصفحة.</p></div>';
    } else if (section === "lessons") {
      body = data.items.length ? '<div class="school-grid">' + data.items.map(itemCard).join("") + '</div>'
        : '<div class="school-empty"><h2>لا دروس أو إعلانات بعد</h2></div>';
    } else if (section === "grades") {
      body = data.grades.length ? '<section class="school-panel"><h2>🏅 درجاتي</h2>' +
        '<div class="sp-table-wrap"><table class="sp-table"><thead><tr><th>النشاط</th><th>المادة</th>' +
        '<th>التاريخ</th><th>الحالة</th><th>الدرجة</th></tr></thead><tbody>' +
        data.grades.map(function (g) {
          return '<tr><td>' + esc(g.title) + '</td><td>' + esc(subjectLabel(g.subject, "")) +
            '</td><td>' + esc(fmtDate(g.date)) + '</td><td>' + esc(g.status || "") + '</td><td>' +
            (g.resultHidden ? "مخفية حتى الإغلاق" :
              g.score === "" || g.score == null ? "بانتظار التصحيح" :
              esc(g.score) + " / " + esc(g.total) + " (" + esc(g.pct) + "٪)") +
            (g.feedback ? '<br><small>' + esc(g.feedback) + '</small>' : "") + '</td></tr>';
        }).join("") + '</tbody></table></div></section>'
        : '<div class="school-empty"><h2>لا درجات بعد</h2></div>';
    } else if (section === "behavior") {
      body = '<section class="school-panel"><h2>⭐ سلوكي — نقاطي: ' + data.points + '</h2>' +
        (data.behavior.length ? data.behavior.map(function (r) {
          return '<div class="submission"><b>' + esc(r.item) + '</b> · ' + (r.points > 0 ? "+" : "") + r.points +
            '<br><small>' + esc(r.date) + ' · ' + esc(subjectLabel(r.subject, r.grade)) + ' · ' +
            esc(r.teacherName) + '</small>' + (r.note ? '<p>' + esc(r.note) + '</p>' : "") + '</div>';
        }).join("") : '<p class="muted">لا تسجيلات سلوك عليك بعد. أحسنت!</p>') + '</section>';
    } else if (section === "absence") {
      body = '<section class="school-panel"><h2>🗓️ غيابي — غياب: ' + data.absent +
        ' حصة · تأخر: ' + data.late + ' حصة</h2>' +
        (data.absence.length ? data.absence.map(function (r) {
          var st = { absent: "غائب", late: "متأخر" + (r.lateMinutes ? " " + r.lateMinutes + " دقيقة" : ""),
            excused: "غائب بعذر" }[r.status] || r.status;
          return '<div class="submission"><b>' + esc(st) + '</b> · ' + esc(r.date) +
            ' · الحصة ' + r.period + '<br><small>' + esc(subjectLabel(r.subject, r.grade)) +
            ' · ' + esc(r.teacherName) + '</small>' +
            (r.note ? '<p>' + esc(r.note) + '</p>' : "") + '</div>';
        }).join("") : '<p class="muted">لا غياب مسجل عليك. استمر!</p>') + '</section>';
    }
    app.innerHTML = head + body;
    bindSpTabs(); bind();
    Array.prototype.forEach.call(app.querySelectorAll("[data-sp-solve]"), function (b) {
      b.onclick = function () { spStartSolve(b.dataset.spSolve); };
    });
  }
  function bindSpTabs() {
    Array.prototype.forEach.call(app.querySelectorAll("[data-sp-tab]"), function (b) {
      b.onclick = function () { state.tab = b.dataset.spTab; sp.msg = ""; render(); };
    });
  }
  function spStartSolve(id) {
    sp.msg = "";
    api("activityStart", studentData({ activityId: id })).then(function (r) {
      sp.solve = r; sp.answers = {}; sp.confirmSubmit = false;
      sp.left = (r.activity.duration || 0) * 60;
      if (sp.timer) clearInterval(sp.timer);
      if (sp.left > 0) sp.timer = setInterval(function () {
        sp.left--;
        var el = document.getElementById("spTimer");
        if (el) el.textContent = "⏱️ " + Math.floor(sp.left / 60) + ":" +
          ("0" + (sp.left % 60)).slice(-2);
        if (sp.left <= 0) { clearInterval(sp.timer); spSubmitSolve(true); }
      }, 1000);
      render();
    }).catch(function (e) { sp.msg = e.message; render(); });
  }
  function spSolveView() {
    var a = sp.solve.activity;
    var qs = sp.solve.questions || [];
    app.innerHTML = hero() + spMsg() + '<section class="school-panel sp-solve">' +
      '<h2>' + esc(a.title) + '</h2><p class="muted">' +
      (a.attempts <= 1 ? "محاولة واحدة فقط، والنتيجة تظهر فور التسليم." :
        "يسمح بـ" + a.attempts + " محاولات، والنتيجة مخفية حتى إغلاق النشاط.") +
      (a.duration ? ' <b id="spTimer">⏱️ ' + a.duration + ':00</b>' : "") + '</p>' +
      (a.body ? '<p>' + esc(a.body) + '</p>' : "") +
      (a.kind === "written"
        ? '<label>إجابتك<textarea id="spWritten" rows="6" placeholder="اكتب إجابتك هنا"></textarea></label>' +
          '<label>رابط صورة أو ملف (اختياري)<input id="spWrittenUrl" dir="ltr" placeholder="https://…"></label>'
        : qs.map(function (q, i) {
            return '<div class="sp-question"><p><b>' + (i + 1) + '.</b> ' + esc(q.t) + '</p>' +
              (q.img ? '<img class="sp-qimg" src="' + esc(q.img) + '" alt="">' : "") +
              q.o.map(function (o, j) {
                return '<label class="check sp-option"><input type="radio" name="spq' + i +
                  '" value="' + j + '"' + (sp.answers[i] === j ? " checked" : "") + '> ' +
                  "أبجد"[j] + " – " + esc(o) + '</label>';
              }).join("") + '</div>';
          }).join("")) +
      '<p id="spAnswered" class="muted"></p>' +
      (sp.confirmSubmit
        ? '<div class="school-error">تسليم نهائي؟ ' +
          (a.attempts <= 1 ? "لا توجد إعادة بعد التسليم." : "ستُحسب هذه محاولة من محاولاتك.") +
          '</div><div class="school-actions"><button class="btn btn-primary" id="spSubmitYes">نعم، سلّم الآن</button>' +
          '<button class="btn btn-light" id="spSubmitNo">رجوع للحل</button></div>'
        : '<div class="school-actions"><button class="btn btn-primary" id="spSubmit">تسليم</button>' +
          '<button class="btn btn-light" id="spCancelSolve">خروج دون تسليم</button></div>') +
      '</section>';
    var panel = app.querySelector(".sp-solve");
    if (panel) panel.oncontextmenu = function (e) { e.preventDefault(); };
    function answered() {
      var el = document.getElementById("spAnswered");
      if (el && qs.length) el.textContent = "أجبت عن " + Object.keys(sp.answers).length +
        " من " + qs.length + " سؤالًا";
    }
    answered();
    Array.prototype.forEach.call(app.querySelectorAll('input[type="radio"]'), function (r) {
      r.onchange = function () { sp.answers[+r.name.slice(3)] = +r.value; answered(); };
    });
    var sub = document.getElementById("spSubmit");
    if (sub) sub.onclick = function () { sp.confirmSubmit = true; render(); };
    var no = document.getElementById("spSubmitNo");
    if (no) no.onclick = function () { sp.confirmSubmit = false; render(); };
    var yes = document.getElementById("spSubmitYes");
    if (yes) yes.onclick = function () { spSubmitSolve(false); };
    var cancel = document.getElementById("spCancelSolve");
    if (cancel) cancel.onclick = function () {
      if (sp.timer) clearInterval(sp.timer);
      sp.solve = null; render();
    };
  }
  function spSubmitSolve(auto) {
    if (!sp.solve) return;
    var a = sp.solve.activity, qs = sp.solve.questions || [];
    var data = { activityId: a.id, durationSec: a.duration ? a.duration * 60 - sp.left : 0 };
    if (a.kind === "written") {
      data.answer = (document.getElementById("spWritten") || {}).value || "";
      data.url = (document.getElementById("spWrittenUrl") || {}).value || "";
    } else {
      data.answers = qs.map(function (q, i) { return sp.answers[i] == null ? -1 : sp.answers[i]; });
    }
    if (sp.timer) clearInterval(sp.timer);
    api("activitySubmit", studentData(data)).then(function (r) {
      sp.solve = null; sp.cache = {};
      sp.msg = r.resultHidden
        ? "تم التسليم ✓ النتيجة مخفية حتى إغلاق النشاط لأن الإعادة مسموحة. محاولات متبقية: " + r.attemptsLeft
        : r.score != null
          ? "تم التسليم ✓ نتيجتك: " + r.score + " / " + r.total + " (" + r.pct + "٪)"
          : "تم التسليم ✓ بانتظار تصحيح المعلم.";
      if (auto) sp.msg = "انتهى الوقت وسُلّم تلقائيًا. " + sp.msg;
      state.tab = a.type === "test" ? "tests" : "homework";
      render();
    }).catch(function (e) { sp.msg = e.message; sp.confirmSubmit = false; render(); });
  }

  /* ----- واجهة المعلم: الأنشطة الدورية ----- */
  function spStaffNav(active) {
    return '<div class="school-tools">' +
      [["home", "🏫 المنصة التعليمية"], ["activities", "📝 واجبات واختبارات دورية"],
       ["behavior", "⭐ السلوك والمخالفات"], ["attendance", "🗓️ غياب الحصص"]]
      .concat(isManager() ? [["parents", "👨‍👩‍👧 أولياء الأمور"]] : [])
      .map(function (t) {
        return '<button class="btn ' + (active === t[0] ? "btn-primary" : "btn-light") +
          '" data-sp-nav="' + t[0] + '">' + t[1] + '</button>';
      }).join("") +
      (isManager() ? '<button class="btn btn-light" data-nav="subjects">📚 المواد الدراسية</button>' +
        '<button class="btn btn-light" data-nav="assign">🧑‍🏫 إسناد المعلمين</button>' : "") + '</div>';
  }
  function bindSpNav() {
    Array.prototype.forEach.call(app.querySelectorAll("[data-sp-nav]"), function (b) {
      b.onclick = function () {
        state.view = b.dataset.spNav; sp.msg = "";
        location.hash = state.view === "home" ? "" : state.view; render();
      };
    });
    bindManagerNav();
  }
  function spActivitiesView() {
    if (sp.activities === null) {
      app.innerHTML = hero() + spStaffNav("activities") + '<div class="school-panel">⏳ جارٍ تحميل الأنشطة…</div>';
      bindSpNav();
      api("activityList", {}).then(function (r) { sp.activities = r.activities || []; render(); })
        .catch(function (e) { sp.activities = []; sp.msg = e.message; render(); });
      return;
    }
    var f = sp.form;
    var gs = spGradeSubjectFields("ac", f.grade, f.subject, f.cls);
    f.grade = gs.grade; f.subject = gs.subject;
    var skills = {};
    sp.bank.forEach(function (q) { if (q.skill) skills[q.skill] = 1; });
    app.innerHTML = hero() + spStaffNav("activities") + spMsg() +
      '<section class="school-panel"><h2>📝 إنشاء واجب / اختبار دوري من بنك مادتك</h2>' +
      '<p class="muted">اختر أسئلة بعينها من بنكك مصنفة بالمهارة/الدرس، أو ولّد عشوائيًا بعدد. ' +
      'النتيجة فورية فقط إن كانت محاولة واحدة؛ وإن سمحت بأكثر من محاولة تُخفى حتى الإغلاق.</p>' +
      '<form id="activityForm" class="school-form">' +
      '<label>النوع<select name="type"><option value="homework">✍️ واجب</option>' +
      '<option value="test">📝 اختبار دوري</option></select></label>' +
      '<label>الطريقة<select name="kind"><option value="electronic">إلكتروني من البنك</option>' +
      '<option value="written">كتابي (إجابة نصية/رابط)</option></select></label>' +
      gs.html +
      '<label class="full">العنوان<input name="title" required placeholder="مثال: واجب الدرس الثالث"></label>' +
      '<label class="full">التعليمات<textarea name="body" rows="3"></textarea></label>' +
      '<label>عدد المحاولات<select name="attempts"><option value="1">محاولة واحدة — نتيجة فورية، لا إعادة</option>' +
      '<option value="2">محاولتان — النتيجة مخفية حتى الإغلاق</option>' +
      '<option value="3">3 محاولات — النتيجة مخفية حتى الإغلاق</option></select></label>' +
      '<label>المدة بالدقائق (0 = بلا مؤقت)<input name="duration" type="number" min="0" max="300" value="0"></label>' +
      '<label>الفتح<input name="opensAt" type="datetime-local"></label>' +
      '<label>الإغلاق / موعد التسليم<input name="closesAt" type="datetime-local"></label>' +
      '<label>توليد عشوائي: عدد الأسئلة<input name="randomCount" type="number" min="0" max="100" value="0"></label>' +
      '<label>تصنيف المهارة/الدرس<select id="acSkill"><option value="">كل التصنيفات</option>' +
      Object.keys(skills).map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join("") +
      '</select></label>' +
      '<div class="full school-actions"><button type="button" class="btn btn-light" id="acLoadBank">🔎 عرض أسئلة بنكي</button>' +
      '<button class="btn btn-primary">حفظ كمسودة</button>' +
      '<button type="button" class="btn btn-primary" id="acPublish">حفظ ونشر للطلاب</button></div>' +
      '</form><div id="acBank">' + spBankHtml() + '</div></section>' +
      '<section class="school-panel"><h2>أنشطتي</h2>' +
      (sp.activities.length ? sp.activities.map(function (a) {
        var st = { draft: "مسودة — غير ظاهرة للطلاب", published: "منشور للطلاب", closed: "مغلق" }[a.status] || a.status;
        return '<div class="submission"><b>' + esc(a.title) + '</b> · ' +
          (a.type === "test" ? "اختبار دوري" : "واجب") + ' · ' + esc(subjectLabel(a.subject, a.grade)) +
          ' · ' + esc(U.GRADE_SHORT[a.grade] || a.grade) + (a.cls ? " فصل " + esc(a.cls) : " كل الفصول") +
          '<br><small>' + st + ' · ' + a.questionCount + ' سؤالًا · محاولات ' + a.attempts +
          ' · سلّم ' + a.studentsSubmitted + ' طالبًا (' + a.submissions + ' تسليمًا)</small>' +
          '<div class="school-actions">' +
          '<button class="btn btn-light btn-xs" data-ac-preview="' + esc(a.id) + '">👁 معاينة الطالب</button>' +
          '<button class="btn btn-light btn-xs" data-ac-preview-ans="' + esc(a.id) + '">👁 معاينة بالإجابات</button>' +
          '<button class="btn btn-light btn-xs" data-ac-results="' + esc(a.id) + '">النتائج/التسليمات</button>' +
          (a.status !== "published" ? '<button class="btn btn-primary btn-xs" data-ac-status="published" data-ac-id="' + esc(a.id) + '">نشر للطلاب</button>' : "") +
          (a.status === "published" ? '<button class="btn btn-light btn-xs" data-ac-status="closed" data-ac-id="' + esc(a.id) + '">إغلاق (إظهار النتائج)</button>' +
            '<button class="btn btn-light btn-xs" data-ac-status="draft" data-ac-id="' + esc(a.id) + '">إخفاء</button>' : "") +
          '<button class="btn btn-light btn-xs" data-ac-status="deleted" data-ac-id="' + esc(a.id) + '">حذف</button>' +
          '</div></div>';
      }).join("") : '<p class="muted">لا أنشطة بعد. أنشئ أول واجب أو اختبار دوري من بنكك أعلاه.</p>') +
      '</section><div id="acDetail">' + spActivityDetailHtml() + '</div>';
    bindSpNav();
    spBindGradeSubject("ac", function (g, s, c) {
      sp.form.grade = g; sp.form.subject = s; sp.form.cls = c; sp.bank = []; sp.selected = {}; render();
    });
    var loadBank = document.getElementById("acLoadBank");
    if (loadBank) loadBank.onclick = function () {
      loadBank.disabled = true;
      api("activityBank", { grade: sp.form.grade, subject: sp.form.subject, cls: sp.form.cls })
        .then(function (r) { sp.bank = r.questions || []; render(); })
        .catch(function (e) { sp.msg = e.message; render(); });
    };
    Array.prototype.forEach.call(app.querySelectorAll(".ac-q"), function (c) {
      c.onchange = function () {
        if (c.checked) sp.selected[c.value] = 1; else delete sp.selected[c.value];
        var el = document.getElementById("acSelectedCount");
        if (el) el.textContent = Object.keys(sp.selected).length;
      };
    });
    var form = document.getElementById("activityForm");
    function saveActivity(status) {
      var btns = form.querySelectorAll("button");
      Array.prototype.forEach.call(btns, function (b) { b.disabled = true; });
      api("activitySave", { activity: {
        type: form.type.value, kind: form.kind.value, grade: sp.form.grade,
        subject: sp.form.subject, cls: document.getElementById("acCls").value,
        title: form.title.value, body: form.body.value,
        attempts: +form.attempts.value, duration: +form.duration.value || 0,
        opensAt: form.opensAt.value, closesAt: form.closesAt.value,
        questionIds: Object.keys(sp.selected), randomCount: +form.randomCount.value || 0,
        skill: (document.getElementById("acSkill") || {}).value || "", status: status
      } }).then(function () {
        sp.activities = null; sp.selected = {}; sp.bank = [];
        sp.msg = status === "published" ? "نُشر للطلاب ✓ يظهر الآن في صفحة الطالب" : "حُفظ كمسودة ✓";
        render();
      }).catch(function (e) {
        Array.prototype.forEach.call(btns, function (b) { b.disabled = false; });
        alert(e.message);
      });
    }
    form.onsubmit = function (e) { e.preventDefault(); saveActivity("draft"); };
    document.getElementById("acPublish").onclick = function () {
      if (!form.title.value.trim()) { alert("اكتب العنوان أولًا"); return; }
      saveActivity("published");
    };
    Array.prototype.forEach.call(app.querySelectorAll("[data-ac-status]"), function (b) {
      b.onclick = function () {
        if (b.dataset.acStatus === "deleted" && !confirm("حذف هذا النشاط؟")) return;
        b.disabled = true;
        api("activityStatus", { activityId: b.dataset.acId, status: b.dataset.acStatus })
          .then(function () { sp.activities = null; sp.msg = "تم التحديث ✓"; render(); })
          .catch(function (e) { b.disabled = false; alert(e.message); });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-ac-preview],[data-ac-preview-ans]"), function (b) {
      b.onclick = function () {
        var withAns = b.hasAttribute("data-ac-preview-ans");
        api("activityPreview", { activityId: withAns ? b.dataset.acPreviewAns : b.dataset.acPreview,
          withAnswers: withAns }).then(function (r) {
            sp.preview = r; sp.results = null; render();
            var el = document.getElementById("acDetail");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }).catch(function (e) { alert(e.message); });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-ac-results]"), function (b) {
      b.onclick = function () {
        api("activityResults", { activityId: b.dataset.acResults }).then(function (r) {
          sp.results = r; sp.preview = null; render();
          var el = document.getElementById("acDetail");
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }).catch(function (e) { alert(e.message); });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll(".ac-grade-form"), function (fm) {
      fm.onsubmit = function (e) {
        e.preventDefault();
        api("activityGradeWritten", { id: fm.dataset.id, score: fm.score.value,
          feedback: fm.feedback.value }).then(function () {
            sp.msg = "حُفظ التصحيح ✓"; sp.results = null; sp.activities = null; render();
          }).catch(function (er) { alert(er.message); });
      };
    });
  }
  function spBankHtml() {
    if (!sp.bank.length) return '<p class="muted">اضغط «عرض أسئلة بنكي» لاختيار أسئلة بعينها، ' +
      'أو حدد عددًا للتوليد العشوائي. إن كان بنكك فارغًا أضف أسئلة من بنك الأسئلة أولًا.</p>';
    return '<h3>أسئلة بنكي (' + sp.bank.length + ') — اخترت <b id="acSelectedCount">' +
      Object.keys(sp.selected).length + '</b></h3>' + sp.bank.map(function (q) {
        return '<label class="check sp-bank-q"><input type="checkbox" class="ac-q" value="' + esc(q.id) + '"' +
          (sp.selected[q.id] ? " checked" : "") + '> <span>' +
          (q.skill ? '<span class="school-chip">' + esc(q.skill) + '</span> ' : "") + esc(q.t) +
          '<br><small>' + q.o.map(function (o, j) {
            return (j === q.a ? "✅ " : "") + "أبجد"[j] + " – " + esc(o);
          }).join(" · ") + '</small></span></label>';
      }).join("");
  }
  function spActivityDetailHtml() {
    if (sp.preview) {
      var a = sp.preview.activity;
      return '<section class="school-panel"><h2>👁 معاينة: ' + esc(a.title) + '</h2>' +
        (a.body ? '<p>' + esc(a.body) + '</p>' : "") +
        (sp.preview.questions.length ? sp.preview.questions.map(function (q, i) {
          return '<div class="sp-question"><p><b>' + (i + 1) + '.</b> ' + esc(q.t) + '</p>' +
            (q.img ? '<img class="sp-qimg" src="' + esc(q.img) + '" alt="">' : "") +
            q.o.map(function (o, j) {
              return '<div class="sp-option">' + (q.a === j ? "✅ " : "") + "أبجد"[j] + " – " + esc(o) + '</div>';
            }).join("") + '</div>';
        }).join("") : '<p class="muted">نشاط كتابي: الطالب يكتب إجابته أو يضع رابطًا، وتصححه من النتائج.</p>') +
        '</section>';
    }
    if (sp.results) {
      var r = sp.results;
      return '<section class="school-panel"><h2>النتائج/التسليمات: ' + esc(r.activity.title) + '</h2>' +
        r.roster.map(function (st) {
          return '<div class="submission"><b>' + esc(st.name) + '</b> · فصل ' + esc(st.cls || "—") +
            ' · محاولات ' + st.attempts +
            (st.submissions.length ? st.submissions.map(function (s) {
              return '<br><small>محاولة ' + s.attempt + ' · ' + esc(fmtDate(s.submittedAt)) + ' · ' +
                esc(s.status) + (s.score !== "" ? " · " + s.score + " / " + s.total + " (" + s.pct + "٪)" : "") +
                '</small>' + (s.kind === "written"
                  ? '<p>' + esc(s.answers) + '</p>' +
                    '<form class="grade-form ac-grade-form" data-id="' + esc(s.id) + '">' +
                    '<input name="score" type="number" min="0" max="100" placeholder="الدرجة من 100" value="' + esc(s.score) + '">' +
                    '<input name="feedback" placeholder="ملاحظة للطالب" value="' + esc(s.feedback) + '">' +
                    '<button class="btn btn-light">حفظ التصحيح</button></form>' : "");
            }).join("") : ' · <span class="muted">لم يسلّم بعد</span>') + '</div>';
        }).join("") + '</section>';
    }
    return "";
  }

  /* ----- واجهة المعلم: السلوك ----- */
  function spBehaviorView() {
    var f = sp.form;
    if (!f.date) f.date = spToday();
    var gs = spGradeSubjectFields("bh", f.grade, f.subject, f.cls);
    f.grade = gs.grade; f.subject = gs.subject;
    app.innerHTML = hero() + spStaffNav("behavior") + spMsg() +
      '<section class="school-panel"><h2>⭐ السلوك والمخالفات</h2>' +
      '<p class="muted">اختر الفصل ثم علّم طالبًا أو أكثر وبندًا واحدًا — تسجيل جماعي بضغطة. ' +
      'الطالب يرى سلوكه هو فقط في صفحته.</p>' +
      '<div class="school-form">' + gs.html +
      '<label>التاريخ<input id="bhDate" type="date" value="' + esc(f.date) + '"></label>' +
      '<label>البند<select id="bhItem"></select></label>' +
      '<label class="full">ملاحظة (اختيارية)<input id="bhNote" placeholder="ملاحظة قصيرة"></label>' +
      '<label class="full">بحث طالب<input id="bhQ" type="search" placeholder="اكتب اسم الطالب"></label></div>' +
      '<div class="school-actions" style="margin:12px 0">' +
      '<button class="btn btn-light" id="bhLoad">عرض طلاب الفصل</button>' +
      '<button class="btn btn-primary" id="bhSave">تسجيل للمعلّمين</button></div>' +
      '<div id="bhRoster">' + (sp.roster.length ? sp.roster.map(function (st) {
        return '<label class="check sp-bank-q bh-row" data-name="' + esc(st.name) + '">' +
          '<input type="checkbox" class="bh-student" value="' + esc(st.id) + '"> ' +
          esc(st.name) + ' <small>فصل ' + esc(st.cls || "—") + '</small></label>';
      }).join("") : '<p class="muted">اضغط «عرض طلاب الفصل».</p>') + '</div></section>' +
      '<section class="school-panel"><h2>سجل السلوك</h2><div id="bhList">' +
      (sp.behavior ? spBehaviorListHtml() : '<p class="muted">جارٍ التحميل…</p>') + '</div></section>';
    bindSpNav();
    spBindGradeSubject("bh", function (g, s, c) {
      sp.form.grade = g; sp.form.subject = s; sp.form.cls = c; sp.roster = []; sp.behavior = null; render();
    });
    var itemSel = document.getElementById("bhItem");
    function fillItems() {
      if (sp.behavior && sp.behavior.items)
        itemSel.innerHTML = sp.behavior.items.map(function (x) {
          return '<option value="' + esc(x.id) + '">' + esc(x.title) + " (" +
            (x.points > 0 ? "+" : "") + x.points + ')</option>';
        }).join("");
    }
    fillItems();
    if (!sp.behavior) api("behaviorList", { grade: f.grade }).then(function (r) {
      sp.behavior = r; render();
    }).catch(function (e) { sp.behavior = { items: [], behavior: [], alerts: [] }; sp.msg = e.message; render(); });
    document.getElementById("bhLoad").onclick = function () {
      api("classRoster", { grade: f.grade, subject: f.subject,
        cls: document.getElementById("bhCls").value }).then(function (r) {
          sp.roster = r.students || []; sp.form.cls = document.getElementById("bhCls").value; render();
        }).catch(function (e) { alert(e.message); });
    };
    document.getElementById("bhQ").oninput = function () {
      var q = this.value.trim();
      Array.prototype.forEach.call(app.querySelectorAll(".bh-row"), function (row) {
        row.style.display = !q || row.dataset.name.indexOf(q) >= 0 ? "" : "none";
      });
    };
    document.getElementById("bhSave").onclick = function () {
      var ids = Array.prototype.map.call(app.querySelectorAll(".bh-student:checked"),
        function (c) { return c.value; });
      if (!ids.length) { alert("علّم طالبًا واحدًا على الأقل"); return; }
      api("behaviorSave", { grade: f.grade, subject: f.subject,
        cls: document.getElementById("bhCls").value, date: document.getElementById("bhDate").value,
        itemId: itemSel.value, note: document.getElementById("bhNote").value, studentIds: ids })
        .then(function (r) {
          sp.msg = "سُجّل السلوك لـ" + r.saved + " طالبًا ✓"; sp.behavior = null; render();
        }).catch(function (e) { alert(e.message); });
    };
    Array.prototype.forEach.call(app.querySelectorAll("[data-bh-delete]"), function (b) {
      b.onclick = function () {
        if (!confirm("حذف هذا التسجيل؟")) return;
        api("behaviorDelete", { id: b.dataset.bhDelete }).then(function () {
          sp.behavior = null; render();
        }).catch(function (e) { alert(e.message); });
      };
    });
  }
  function spBehaviorListHtml() {
    var b = sp.behavior;
    return (b.alerts && b.alerts.length
      ? '<div class="school-error">تنبيه تكرار مخالفات (3 فأكثر): ' +
        b.alerts.map(function (x) { return esc(x.studentId) + " (" + x.count + ")"; }).join("، ") + '</div>' : "") +
      (b.behavior.length ? b.behavior.map(function (r) {
        return '<div class="submission"><b>' + esc(r.studentName) + '</b> · ' + esc(r.item) +
          ' · ' + (r.points > 0 ? "+" : "") + r.points + '<br><small>' + esc(r.date) + ' · ' +
          esc(subjectLabel(r.subject, r.grade)) + ' · ' + esc(r.teacherName) + '</small>' +
          (r.note ? '<p>' + esc(r.note) + '</p>' : "") +
          ' <button class="btn btn-light btn-xs" data-bh-delete="' + esc(r.id) + '">حذف</button></div>';
      }).join("") : '<p class="muted">لا تسجيلات بعد.</p>');
  }

  /* ----- واجهة المعلم: غياب الحصص ----- */
  function spAttendanceView() {
    var f = sp.form;
    if (!f.date) f.date = spToday();
    var gs = spGradeSubjectFields("at", f.grade, f.subject, f.cls);
    f.grade = gs.grade; f.subject = gs.subject;
    app.innerHTML = hero() + spStaffNav("attendance") + spMsg() +
      '<section class="school-panel"><h2>🗓️ غياب الحصة — كل معلم يرصد حصته</h2>' +
      '<p class="muted">الكل حاضر افتراضيًا؛ علّم الغائب والمتأخر فقط ثم احفظ. أقل من دقيقة للحصة.</p>' +
      '<div class="school-form">' + gs.html +
      '<label>التاريخ<input id="atDate" type="date" value="' + esc(f.date) + '"></label>' +
      '<label>الحصة<select id="atPeriod">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (p) {
        return '<option value="' + p + '"' + (+f.period === p ? " selected" : "") + '>الحصة ' + p + '</option>';
      }).join("") + '</select></label></div>' +
      '<div class="school-actions" style="margin:12px 0">' +
      '<button class="btn btn-light" id="atLoad">عرض طلاب الحصة</button>' +
      '<button class="btn btn-primary" id="atSave">حفظ رصد الحصة</button>' +
      '<button class="btn btn-light" id="atReport">تقرير غياب اليوم</button></div>' +
      '<div id="atRoster">' + spAttendanceRosterHtml() + '</div></section>' +
      '<div id="atReportBox">' + spAttendanceReportHtml() + '</div>';
    bindSpNav();
    spBindGradeSubject("at", function (g, s, c) {
      sp.form.grade = g; sp.form.subject = s; sp.form.cls = c; sp.attendance = null; render();
    });
    function params() {
      return { grade: f.grade, subject: f.subject, cls: document.getElementById("atCls").value,
        date: document.getElementById("atDate").value, period: +document.getElementById("atPeriod").value };
    }
    document.getElementById("atLoad").onclick = function () {
      var p = params(); sp.form.cls = p.cls; sp.form.date = p.date; sp.form.period = p.period;
      api("attendanceLoad", p).then(function (r) { sp.attendance = r; render(); })
        .catch(function (e) { alert(e.message); });
    };
    document.getElementById("atSave").onclick = function () {
      if (!sp.attendance) { alert("اعرض طلاب الحصة أولًا"); return; }
      var p = params();
      p.records = sp.attendance.students.map(function (st) {
        var sel = app.querySelector('[data-at-status="' + st.id + '"]');
        var late = app.querySelector('[data-at-late="' + st.id + '"]');
        return { studentId: st.id, status: sel ? sel.value : "present",
          lateMinutes: late ? +late.value || 0 : 0 };
      });
      api("attendanceSave", p).then(function (r) {
        sp.msg = "حُفظ رصد الحصة " + r.period + " لـ" + r.saved + " طالبًا ✓";
        sp.attendance.recorded = true; render();
      }).catch(function (e) { alert(e.message); });
    };
    document.getElementById("atReport").onclick = function () {
      api("attendanceReport", { date: document.getElementById("atDate").value })
        .then(function (r) { sp.report = r; render(); })
        .catch(function (e) { alert(e.message); });
    };
  }
  function spAttendanceRosterHtml() {
    if (!sp.attendance) return '<p class="muted">اختر التاريخ والحصة والفصل ثم «عرض طلاب الحصة».</p>';
    return (sp.attendance.recorded ? '<p class="muted">هذه الحصة مرصودة من قبل — التعديل والحفظ يحدّثها دون تكرار.</p>' : "") +
      sp.attendance.students.map(function (st) {
        return '<div class="subject-row"><div><b>' + esc(st.name) + '</b><small>فصل ' +
          esc(st.cls || "—") + '</small></div>' +
          '<select data-at-status="' + esc(st.id) + '">' +
          [["present", "حاضر"], ["absent", "غائب"], ["late", "متأخر"], ["excused", "غائب بعذر"]]
          .map(function (o) {
            return '<option value="' + o[0] + '"' + (st.status === o[0] ? " selected" : "") + '>' + o[1] + '</option>';
          }).join("") + '</select>' +
          '<input data-at-late="' + esc(st.id) + '" type="number" min="0" max="300" ' +
          'placeholder="دقائق التأخر" value="' + esc(st.lateMinutes || "") + '" style="width:120px"></div>';
      }).join("");
  }
  function spAttendanceReportHtml() {
    if (!sp.report) return "";
    var r = sp.report;
    return '<section class="school-panel"><h2>تقرير غياب ' + esc(r.date) + '</h2>' +
      (r.groups.length ? '<div class="sp-table-wrap"><table class="sp-table"><thead><tr>' +
        '<th>الحصة</th><th>الصف/الفصل</th><th>المادة</th><th>المعلم</th><th>حاضر</th><th>غائب</th><th>متأخر</th><th>بعذر</th>' +
        '</tr></thead><tbody>' + r.groups.map(function (g) {
          return '<tr><td>' + g.period + '</td><td>' + esc(U.GRADE_SHORT[g.grade] || g.grade) +
            (g.cls ? " فصل " + esc(g.cls) : "") + '</td><td>' + esc(subjectLabel(g.subject, g.grade)) +
            '</td><td>' + esc(g.teacherName) + '</td><td>' + g.present + '</td><td>' + g.absent +
            '</td><td>' + g.late + '</td><td>' + g.excused + '</td></tr>';
        }).join("") + '</tbody></table></div>' +
        '<h3>الغائبون والمتأخرون</h3>' + (r.absent.length ? r.absent.map(function (x) {
          return '<div class="submission"><b>' + esc(x.studentName) + '</b> · حصة ' + x.period +
            ' · ' + esc(subjectLabel(x.subject, x.grade)) + ' · ' +
            ({ absent: "غائب", late: "متأخر", excused: "غائب بعذر" }[x.status] || x.status) + '</div>';
        }).join("") : '<p class="muted">لا غياب اليوم.</p>')
      : '<p class="muted">لا رصد مسجل في هذا اليوم داخل نطاقك بعد.</p>') + '</section>';
  }

  /* ----- حساب ولي الأمر: دخول وتقارير الابن ----- */
  sp.parent = null; sp.parentReport = null; sp.parentChild = "";
  sp.parents = null; sp.generatedParent = null;
  function spParentToken() {
    try { return localStorage.getItem("ajyalParentToken") || ""; } catch (e) { return ""; }
  }
  function spParentLoginHtml() {
    return '<section class="school-panel"><h2>👨‍👩‍👧 دخول ولي الأمر</h2>' +
      '<p class="muted">بجوالك والرقم السري الذي أعطتك إياه المدرسة، لمتابعة مستوى ابنك وتقدمه ومخالفاته وغيابه.</p>' +
      '<form id="parentLoginForm" class="school-form">' +
      '<label>جوال ولي الأمر<input name="phone" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" required></label>' +
      '<label>الرقم السري<input name="pin" dir="ltr" inputmode="numeric" maxlength="6" required></label>' +
      '<div class="full school-actions"><button class="btn btn-primary">دخول ولي الأمر</button></div>' +
      '</form><div id="parentLoginMsg"></div></section>';
  }
  function bindParentLogin() {
    var f = document.getElementById("parentLoginForm");
    if (!f) return;
    f.onsubmit = function (e) {
      e.preventDefault();
      var btn = f.querySelector("button"); btn.disabled = true;
      U.api("parentLogin", { phone: f.phone.value, pin: f.pin.value }, "")
        .then(function (r) {
          try { localStorage.setItem("ajyalParentToken", r.parentToken); } catch (err) { }
          sp.parent = r.parent; sp.parentChild = r.parent.children.length ? r.parent.children[0].id : "";
          state.role = "parent"; sp.parentReport = null; render();
        }).catch(function (er) {
          btn.disabled = false;
          document.getElementById("parentLoginMsg").innerHTML =
            '<div class="school-error">' + esc(er.message) + '</div>';
        });
    };
  }
  function spParentLoad() {
    if (sp.loading === "parent") return;
    sp.loading = "parent";
    U.api("parentReport", { parentToken: spParentToken(), childId: sp.parentChild }, "")
      .then(function (r) {
        sp.loading = ""; sp.parentReport = r; sp.parent = r.parent;
        sp.parentChild = r.child.id; render();
      }).catch(function (e) {
        sp.loading = ""; sp.msg = e.message;
        try { localStorage.removeItem("ajyalParentToken"); } catch (err) { }
        state.role = ""; start();
      });
  }
  function spParentView() {
    if (!sp.parentReport) {
      app.innerHTML = hero() + '<div class="school-panel">⏳ جارٍ تحميل تقرير ابنك…</div>';
      spParentLoad(); return;
    }
    var r = sp.parentReport, lv = r.level;
    var childTabs = r.parent.children.map(function (c) {
      return '<button type="button" class="school-tab' + (c.id === r.child.id ? " on" : "") +
        '" data-parent-child="' + esc(c.id) + '">' + esc(c.name) + '</button>';
    }).join("");
    app.innerHTML = '<section class="school-hero"><div><h1>👨‍👩‍👧 متابعة ولي الأمر</h1>' +
      '<p>' + esc(r.parent.name) + ' — تقرير ' + esc(r.child.name) +
      (r.child.grade ? " · " + esc(U.GRADE_SHORT[r.child.grade] || r.child.grade) : "") +
      (r.child.cls ? " · فصل " + esc(r.child.cls) : "") + '</p></div>' +
      '<div class="who"><button class="btn btn-light" id="parentLogout">خروج</button></div></section>' +
      '<div class="school-tools"><div class="school-tabs">' + childTabs + '</div></div>' + spMsg() +
      '<div class="school-stats">' +
      [["🏅 المستوى العام", lv.overallPct == null ? "—" : lv.overallPct + "٪"],
       ["📈 التقدير", lv.level], ["🚫 مخالفات", r.violations],
       ["🗓️ غياب / تأخر", r.absentCount + " / " + r.lateCount]]
      .map(function (x) { return '<div class="school-stat"><b>' + esc(x[1]) + '</b><span>' + x[0] + '</span></div>'; }).join("") + '</div>' +
      '<section class="school-panel"><h2>📈 المستوى والتقدم بالمادة</h2>' +
      (lv.subjects.length ? lv.subjects.map(function (s) {
        return '<div class="submission"><b>' + esc(subjectLabel(s.subject, r.child.grade)) + '</b> · متوسط ' +
          s.avgPct + '٪ · ' + esc(s.level) + ' · آخر نتيجة ' + esc(s.lastPct) + '٪' +
          '<div class="sp-bar"><span style="width:' + Math.min(100, s.avgPct) + '%"></span></div>' +
          '<small>' + esc(s.lastTitle) + ' · ' + esc(fmtDate(s.lastDate)) + ' · ' + s.count + ' نتيجة</small></div>';
      }).join("") : '<p class="muted">لا نتائج مسجلة بعد.</p>') +
      (r.pending.length ? '<h3>⏳ واجبات واختبارات لم تُسلَّم</h3>' + r.pending.map(function (a) {
        return '<div class="submission"><b>' + esc(a.title) + '</b> · ' +
          esc(subjectLabel(a.subject, a.grade)) +
          (a.closesAt ? ' · الإغلاق ' + esc(fmtDate(a.closesAt)) : "") + '</div>';
      }).join("") : "") +
      '<h3>آخر النتائج</h3>' + (r.progress.length ? r.progress.map(function (g) {
        return '<div class="submission"><b>' + esc(g.title) + '</b> · ' + esc(g.score) + " / " +
          esc(g.total) + " (" + esc(g.pct) + '٪)<br><small>' + esc(fmtDate(g.date)) + '</small></div>';
      }).join("") : '<p class="muted">لا نتائج بعد.</p>') + '</section>' +
      '<section class="school-panel"><h2>⭐ السلوك والمخالفات — النقاط: ' + r.behaviorPoints + '</h2>' +
      (r.behavior.length ? r.behavior.map(function (b) {
        return '<div class="submission"><b>' + esc(b.item) + '</b> · ' + (b.points > 0 ? "+" : "") + b.points +
          '<br><small>' + esc(b.date) + ' · ' + esc(subjectLabel(b.subject, b.grade)) + ' · ' +
          esc(b.teacherName) + '</small>' + (b.note ? '<p>' + esc(b.note) + '</p>' : "") + '</div>';
      }).join("") : '<p class="muted">لا مخالفات أو تسجيلات سلوك. أحسنت!</p>') + '</section>' +
      '<section class="school-panel"><h2>🗓️ الغياب والتأخر بالحصص</h2>' +
      (r.absence.length ? r.absence.map(function (x) {
        return '<div class="submission"><b>' +
          ({ absent: "غائب", late: "متأخر" + (x.lateMinutes ? " " + x.lateMinutes + " دقيقة" : ""),
             excused: "غائب بعذر" }[x.status] || x.status) + '</b> · ' + esc(x.date) +
          ' · الحصة ' + x.period + '<br><small>' + esc(subjectLabel(x.subject, x.grade)) +
          ' · ' + esc(x.teacherName) + '</small></div>';
      }).join("") : '<p class="muted">لا غياب مسجل. استمر!</p>') + '</section>';
    Array.prototype.forEach.call(app.querySelectorAll("[data-parent-child]"), function (b) {
      b.onclick = function () {
        sp.parentChild = b.dataset.parentChild; sp.parentReport = null; render();
      };
    });
    document.getElementById("parentLogout").onclick = function () {
      U.api("parentLogout", { parentToken: spParentToken() }, "").catch(function () { });
      try { localStorage.removeItem("ajyalParentToken"); } catch (e) { }
      sp.parent = null; sp.parentReport = null; state.role = ""; start();
    };
  }

  /* ----- واجهة المشرف فقط: حسابات أولياء الأمور (المعلم لا يراها) ----- */
  function spParentsView() {
    if (!isManager()) { state.view = "home"; render(); return; }
    var f = sp.form;
    var gs = spGradeSubjectFields("pr", f.grade, f.subject, f.cls);
    f.grade = gs.grade; f.subject = gs.subject;
    if (sp.parents === null) {
      api("parentList", {}).then(function (r) { sp.parents = r.parents || []; render(); })
        .catch(function (e) { sp.parents = []; sp.msg = e.message; render(); });
    }
    var gen = sp.generatedParent;
    app.innerHTML = hero() + spStaffNav("parents") + spMsg() +
      '<section class="school-panel"><h2>👨‍👩‍👧 حساب ولي أمر — توليد رقم سري وربط الأبناء</h2>' +
      '<p class="muted">اختر الفصل وعلّم الأبناء (يمكن ربط أكثر من ابن)، واكتب اسم ولي الأمر وجواله. ' +
      'الرقم السري 6 أرقام يظهر مرة واحدة بعد التوليد ولا يُحفظ صريحًا؛ أرسله لولي الأمر بنفسك.</p>' +
      '<div class="school-form">' + gs.html +
      '<label>اسم ولي الأمر<input id="prName" placeholder="مثال: والد الطالب"></label>' +
      '<label>جوال ولي الأمر<input id="prPhone" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx"></label>' +
      '<label class="full">بحث طالب<input id="prQ" type="search" placeholder="اكتب اسم الطالب"></label></div>' +
      '<div class="school-actions" style="margin:12px 0">' +
      '<button class="btn btn-light" id="prLoad">عرض طلاب الفصل</button>' +
      '<button class="btn btn-primary" id="prGenerate">توليد الرقم السري وربط الأبناء</button></div>' +
      '<div id="prRoster">' + (sp.roster.length ? sp.roster.map(function (st) {
        return '<label class="check sp-bank-q pr-row" data-name="' + esc(st.name) + '">' +
          '<input type="checkbox" class="pr-student" value="' + esc(st.id) + '"> ' +
          esc(st.name) + ' <small>فصل ' + esc(st.cls || "—") + '</small></label>';
      }).join("") : '<p class="muted">اضغط «عرض طلاب الفصل» لاختيار الأبناء.</p>') + '</div>' +
      (gen ? '<div class="school-panel sp-msg"><h3>بيانات دخول ولي الأمر — تظهر مرة واحدة</h3>' +
        '<p>' + esc(gen.name) + '<br>الجوال: <bdi dir="ltr">' + esc(gen.phone) + '</bdi>' +
        '<br>الرقم السري: <bdi dir="ltr">' + esc(gen.pin) + '</bdi>' +
        '<br>الأبناء: ' + gen.children.map(function (c) { return esc(c.name); }).join("، ") + '</p>' +
        '<div class="school-actions"><button class="btn btn-light" id="prCopy">نسخ رسالة واتساب</button>' +
        '<a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/' +
        esc(gen.phone) + '?text=' + encodeURIComponent(spParentMessage(gen)) +
        '">إرسال واتساب يدويًا</a></div></div>' : "") +
      '</section><section class="school-panel"><h2>أولياء الأمور المرتبطون</h2>' +
      (sp.parents === null ? '<p class="muted">جارٍ التحميل…</p>' :
        sp.parents.length ? sp.parents.map(function (p) {
          return '<div class="submission"><b>' + esc(p.name) + '</b> · <bdi dir="ltr">' + esc(p.phone) +
            '</bdi> · ' + (p.active ? "مفعّل" : "موقوف") + '<br><small>الأبناء: ' +
            p.children.map(function (c) { return esc(c.name); }).join("، ") + '</small>' +
            '<div class="school-actions">' +
            '<button class="btn btn-light btn-xs" data-pr-reset="' + esc(p.id) + '">رقم سري جديد</button>' +
            '<button class="btn btn-light btn-xs" data-pr-toggle="' + esc(p.id) +
              '" data-pr-active="' + (p.active ? "0" : "1") + '">' +
              (p.active ? "إيقاف" : "تفعيل") + '</button>' +
            '</div></div>';
        }).join("") : '<p class="muted">لا حسابات أولياء أمور بعد.</p>') + '</section>';
    bindSpNav();
    spBindGradeSubject("pr", function (g, s, c) {
      sp.form.grade = g; sp.form.subject = s; sp.form.cls = c; sp.roster = []; render();
    });
    document.getElementById("prLoad").onclick = function () {
      api("classRoster", { grade: f.grade, subject: f.subject,
        cls: document.getElementById("prCls").value }).then(function (r) {
          sp.roster = r.students || []; sp.form.cls = document.getElementById("prCls").value; render();
        }).catch(function (e) { alert(e.message); });
    };
    document.getElementById("prQ").oninput = function () {
      var q = this.value.trim();
      Array.prototype.forEach.call(app.querySelectorAll(".pr-row"), function (row) {
        row.style.display = !q || row.dataset.name.indexOf(q) >= 0 ? "" : "none";
      });
    };
    document.getElementById("prGenerate").onclick = function () {
      var ids = Array.prototype.map.call(app.querySelectorAll(".pr-student:checked"),
        function (c) { return c.value; });
      if (!ids.length) { alert("علّم ابنًا واحدًا على الأقل"); return; }
      api("parentGenerate", { name: document.getElementById("prName").value,
        phone: document.getElementById("prPhone").value, childIds: ids })
        .then(function (r) {
          sp.generatedParent = r; sp.parents = null;
          sp.msg = "تم توليد الرقم السري ✓ انسخه أو أرسله واتساب الآن، لن يظهر مرة أخرى."; render();
        }).catch(function (e) { alert(e.message); });
    };
    var copy = document.getElementById("prCopy");
    if (copy) copy.onclick = function () {
      var text = spParentMessage(sp.generatedParent);
      if (navigator.clipboard) navigator.clipboard.writeText(text)
        .then(function () { U.toast("نُسخت الرسالة ✓"); })
        .catch(function () { prompt("انسخ الرسالة:", text); });
      else prompt("انسخ الرسالة:", text);
    };
    Array.prototype.forEach.call(app.querySelectorAll("[data-pr-reset]"), function (b) {
      b.onclick = function () {
        var p = (sp.parents || []).filter(function (x) { return x.id === b.dataset.prReset; })[0];
        if (!p || !confirm("توليد رقم سري جديد يلغي القديم. متابعة؟")) return;
        api("parentGenerate", { name: p.name, phone: p.phone,
          childIds: p.children.map(function (c) { return c.id; }) })
          .then(function (r) { sp.generatedParent = r; sp.parents = null; render(); })
          .catch(function (e) { alert(e.message); });
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-pr-toggle]"), function (b) {
      b.onclick = function () {
        api("parentDisable", { id: b.dataset.prToggle, active: b.dataset.prActive === "1" })
          .then(function () { sp.parents = null; render(); })
          .catch(function (e) { alert(e.message); });
      };
    });
  }
  function spParentMessage(gen) {
    return "السلام عليكم " + gen.name + "،\nحساب متابعة ابنك في منصة أجيال التعليمية:\n" +
      "الرابط: https://hadetha2025-byte.github.io/NafisTraining/school.html\n" +
      "الجوال: " + gen.phone + "\nالرقم السري: " + gen.pin +
      "\nمنه تتابع مستوى ابنك وتقدمه ومخالفاته وغيابه.";
  }

  function render() {
    if (state.view === "subjects" && isManager()) { subjectsView(); return; }
    if (state.view === "assign" && isManager()) { assignView(); return; }
    if (state.role === "parent") { spParentView(); return; }
    if (state.role === "student") { spStudentView(); return; }
    if (state.view === "activities") { spActivitiesView(); return; }
    if (state.view === "behavior") { spBehaviorView(); return; }
    if (state.view === "attendance") { spAttendanceView(); return; }
    if (state.view === "parents" && isManager()) { spParentsView(); return; }
    var items = visibleItems();
    app.innerHTML = hero() + announcementBoard() + stats() + tools() +
      (items.length ? '<div class="school-grid">' + items.map(itemCard).join("") + '</div>'
        : '<div class="school-empty"><h2>لا يوجد محتوى هنا بعد</h2><p>' +
          (state.role === "staff" ? "اضغط «نشر محتوى» لإضافة أول درس أو واجب أو إعلان أو موعد." : "عندما ينشر معلمك درسًا أو واجبًا سيظهر هنا.") + '</p></div>');
    bind();
  }
  function bind() {
    bindSpNav();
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
      if (["#activities", "#behavior", "#attendance"].indexOf(location.hash) >= 0 && state.role === "staff")
        state.view = location.hash.slice(1);
      if (location.hash === "#parents" && isManager()) state.view = "parents";
      if (state.role === "student") state.tab = "home";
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
    if (!a.staff && !a.student && spParentToken()) {
      state.role = "parent"; spParentView(); return;
    }
    if (!a.staff && !a.student) {
      app.innerHTML = '<section class="school-hero"><div><h1>🏫 منصة أجيال التعليمية</h1><p>سجّل دخولك بحسابك الحالي: المعلم والمشرف باسم المستخدم، والطالب برقم الطالب والرقم السري، وولي الأمر بجواله ورقمه السري.</p></div></section><div id="schoolLogin"></div>' + spParentLoginHtml();
      U.unifiedLoginForm(document.getElementById("schoolLogin"), {
        onStaff: function () { location.reload(); },
        onStudent: function () { location.reload(); }
      });
      bindParentLogin();
      return;
    }
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
