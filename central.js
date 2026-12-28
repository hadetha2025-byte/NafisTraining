/* الاختبارات المركزية: صف ← فصل دراسي ← مادة ← اختبار تفاعلي.
   الأسئلة في data-central.js دون إجابات؛ التصحيح والمراجعة من الخادم
   (centralSubmit) حيث تعيش المفاتيح، والنتيجة تُحفظ في جدول المدرسة. */
(function () {
  "use strict";
  var U = window.NU, app = document.getElementById("centralApp");
  var GRADES = { 1: "الصف الأول الابتدائي", 2: "الصف الثاني الابتدائي", 3: "الصف الثالث الابتدائي",
    4: "الصف الرابع الابتدائي", 5: "الصف الخامس الابتدائي", 6: "الصف السادس الابتدائي",
    7: "الصف الأول المتوسط", 8: "الصف الثاني المتوسط", 9: "الصف الثالث المتوسط" };
  var SHORT = { 1: "أول ابتدائي", 2: "ثاني ابتدائي", 3: "ثالث ابتدائي", 4: "رابع ابتدائي",
    5: "خامس ابتدائي", 6: "سادس ابتدائي", 7: "أول متوسط", 8: "ثاني متوسط", 9: "ثالث متوسط" };
  var SUBJECTS = { arabic: "📖 لغتي", math: "➗ رياضيات", science: "🔬 علوم", english: "🔤 إنجليزي" };
  /* أقسام الاختبارات المركزية: لكل اختبار حقل sections اختياري في data-central.js
     (قيمه من هذه الأربعة)؛ غيابه يعني القسم العربي بنين وبنات، وهو حال الاختبارات
     الحالية. اختبارات العالمي مستقبلًا تُوسم intl-boys / intl-girls فتظهر لأهلها
     فقط دون أي تغيير في الكود. */
  var SECTIONS = { "national-boys": "القسم العربي بنين", "national-girls": "القسم العربي بنات",
    "intl-boys": "القسم العالمي بنين", "intl-girls": "القسم العالمي بنات" };
  var ALL_SECTIONS = Object.keys(SECTIONS);
  function subjectsOf(grade) {
    return grade <= 3 ? ["arabic", "math"] : ["arabic", "math", "science", "english"];
  }
  var EXAMS = (Array.isArray(window.CENTRAL_EXAMS) ? window.CENTRAL_EXAMS : [])
    .concat(Array.isArray(window.CENTRAL_EXAMS_2) ? window.CENTRAL_EXAMS_2 : []);
  var examState = null; /* {exam, answers, cur, deadline, timerId, submitted} */
  var guardHash = "", guardLeaving = false; /* حارس زر الرجوع أثناء الاختبار */

  function esc(v) { return U.esc(v == null ? "" : v); }
  /* الكسور: تُعرض بسطًا فوق مقام بخط واضح (لا شرطة مائلة)،
     والأعداد الكسرية بعددها الصحيح، و__نص__ لخط تحت رقم */
  function fracSpan(sign, whole, num, den) {
    var label = (whole ? whole + " و" : "") + (sign ? "سالب " : "") + num + " على " + den;
    return '<span class="cfrac-wrap" role="img" aria-label="' + label + '">' +
      (whole ? '<span class="cfrac-whole" aria-hidden="true">' + whole + "</span>" : "") +
      '<span class="cfrac" aria-hidden="true"><span class="cfrac-num">' + (sign || "") + num +
      '</span><span class="cfrac-den">' + den + "</span></span></span>";
  }
  function fracHTML(v) {
    return esc(v)
      .replace(/\[\[([^\]\/]{1,12})\/([^\]]{1,12})\]\]/g, function (_, n, d) { return fracSpan("", "", n, d); })
      .replace(/(^|[^\d٠-٩□])(-)?(\d{1,3}|[٠-٩]{1,3}|□)(?:\s+(\d{1,3}|[٠-٩]{1,3}))?[\/⁄](\d{1,3}|[٠-٩]{1,3}|□)(?![\d٠-٩])/g,
        function (_, pre, sign, a, b, den) { return pre + (b ? fracSpan(sign, a, b, den) : fracSpan(sign, "", a, den)); })
      .replace(/__([^_]{1,12})__/g, "<u>$1</u>");
  }
  function ar(n) { return U.ar(n); }
  function info() { return U.authInfo(); }
  function examSections(x) {
    var list = Array.isArray(x.sections) ? x.sections.filter(function (sec) { return SECTIONS[sec]; }) : [];
    return list.length ? list : ["national-boys", "national-girls"];
  }
  function examsOf(grade, term, subject) {
    return EXAMS.filter(function (x) {
      return +x.grade === +grade && +x.term === +term && x.subject === subject && canExam(x);
    });
  }
  function countOf(grade) {
    return EXAMS.filter(function (x) { return +x.grade === +grade && canExam(x); }).length;
  }
  /* قسم الطالب وصفه من رمز تسجيله: g6 عربي بنين، g6f عربي بنات،
     ig6 عالمي بنين، ig6f عالمي بنات. رموز كانجارو ليست قسمًا مركزيًا. */
  function studentSection() {
    var a = info();
    if (!a.student) return "";
    var code = String(a.student.student.grade || "");
    var m = code.match(/^(ig|g)(\d{1,2})(f?)$/);
    if (!m) return "";
    return (m[1] === "ig" ? "intl-" : "national-") + (m[3] ? "girls" : "boys");
  }
  function studentGradeNum() {
    var a = info();
    if (!a.student || !studentSection()) return 0;
    var m = String(a.student.student.grade || "").match(/(\d{1,2})f?$/);
    return m ? +m[1] : 0;
  }
  /* إسناد المعلم المركزي: قسم:صف:مادة[:فصل]، وغياب الفصل = كل فصول الصف.
     مصدره صلاحيات نافس الحالية (كل الفصول) وإسناد المركزية الصريح
     centralPerms من لوحة الحسابات؛ والصريح لقسم وصف ومادة يحكم وحده ذلك
     الثلاثي حتى يُقيَّد المعلم بفصوله. لا إسناد = لا دخول مركزي للمعلم. */
  function teacherAssignments(u) {
    var out = [], seen = {};
    function add(sec, grade, subject, cls) {
      if (!SECTIONS[sec] || !(grade >= 1 && grade <= 9) || !SUBJECTS[subject]) return;
      cls = String(cls || "*").trim() || "*";
      var k = sec + ":" + grade + ":" + subject + ":" + cls;
      if (!seen[k]) { seen[k] = 1; out.push({ section: sec, grade: grade, subject: subject, cls: cls }); }
    }
    var explicit = (Array.isArray(u.centralPerms) ? u.centralPerms : String(u.centralPerms || "").split(","))
      .filter(Boolean), explicitTuples = {};
    explicit.forEach(function (p) { explicitTuples[String(p).split(":").slice(0, 3).join(":")] = 1; });
    String(u.perms || "").split(",").forEach(function (p) {
      var parts = p.split(":"), m = String(parts[0] || "").match(/^(ig|g)(\d{1,2})(f?)$/);
      if (!m) return;
      var sec = (m[1] === "ig" ? "intl-" : "national-") + (m[3] ? "girls" : "boys");
      var sub = parts[1] === "reading" ? (m[1] === "ig" ? "english" : "arabic") : parts[1];
      if (explicitTuples[sec + ":" + (+m[2]) + ":" + sub]) return;
      add(sec, +m[2], sub, "*");
    });
    explicit.forEach(function (p) {
      var parts = String(p).split(":");
      add(parts[0], +parts[1], parts[2], parts[3] || "*");
    });
    return out;
  }
  /* نطاق الموظف المركزي: المشرف العام كل الأقسام والصفوف والمواد، مشرف القسم
     أقسامه فقط بكل صفوفها وموادها، المعلم إسناده قسمًا وصفًا ومادة. */
  function staffScope() {
    var a = info();
    if (!a.staff) return null;
    var u = a.staff.user;
    if (u.perms === "*" || u.role === "admin")
      return { all: true, sections: ALL_SECTIONS.slice(), assignments: null };
    if (u.role === "supervisor") {
      var secs = (Array.isArray(u.scope) ? u.scope : String(u.scope || "").split(","))
        .filter(function (sec) { return SECTIONS[sec]; });
      return { all: false, supervisor: true, sections: secs, assignments: null };
    }
    var asg = teacherAssignments(u), secs2 = [];
    asg.forEach(function (x) { if (secs2.indexOf(x.section) < 0) secs2.push(x.section); });
    return { all: false, supervisor: false, sections: secs2, assignments: asg };
  }
  function accountSections() {
    var a = info();
    if (a.student) { var sec = studentSection(); return sec ? [sec] : []; }
    var sc = staffScope();
    return sc ? sc.sections : [];
  }
  function canGradeSubject(grade, subject) {
    var a = info();
    if (a.student) return !!studentSection() && studentGradeNum() === +grade;
    var sc = staffScope();
    if (!sc || !sc.sections.length) return false;
    if (sc.all || sc.supervisor) return true;
    return sc.assignments.some(function (x) { return x.grade === +grade && x.subject === subject; });
  }
  function canGrade(grade) {
    return subjectsOf(grade).some(function (s) { return canGradeSubject(grade, s); });
  }
  function canSubject(grade, subject) { return canGradeSubject(grade, subject); }
  function canExam(x) {
    var secs = accountSections();
    if (!examSections(x).some(function (sec) { return secs.indexOf(sec) >= 0; })) return false;
    var a = info();
    if (a.student) return studentGradeNum() === +x.grade;
    var sc = staffScope();
    if (!sc) return false;
    if (sc.all || sc.supervisor) return true;
    return sc.assignments.some(function (asg) {
      return asg.grade === +x.grade && asg.subject === x.subject &&
        examSections(x).indexOf(asg.section) >= 0;
    });
  }
  function visibleExams() { return EXAMS.filter(canExam); }
  function isIntlOnly() {
    var secs = accountSections();
    return secs.length > 0 && secs.every(function (sec) { return sec.indexOf("intl-") === 0; });
  }
  function hero() {
    var a = info(), who = "";
    if (a.staff) who = "<b>" + esc(a.staff.user.name || a.staff.user.username) + "</b><br><small>" + esc(U.roleText(a.staff.user)) + "</small>";
    else if (a.student) who = "<b>" + esc(a.student.student.name) + "</b><br><small>" +
      esc(SECTIONS[studentSection()] || "") + " · " +
      esc(U.GRADE_SHORT[a.student.student.grade] || "") +
      (a.student.student.cls ? " · فصل " + esc(a.student.student.cls) : "") + "</small>";
    return '<section class="central-hero"><div><h1>📝 الاختبارات المركزية</h1>' +
      '<p>اختبارات مركزية تفاعلية مرتبطة بقسمك وصفك ومادتك، من أول ابتدائي إلى ثالث متوسط، في الفصلين الدراسيين الأول والثاني. اختر الصف ثم الفصل ثم المادة وابدأ.</p></div>' +
      (who ? '<div class="who">' + who + "</div>" : "") + "</section>";
  }
  function crumbs(parts) {
    return '<nav class="central-crumbs"><a href="#/">الاختبارات المركزية</a>' +
      parts.map(function (p) {
        return "<span>←</span>" + (p.href ? '<a href="' + p.href + '">' + esc(p.label) + "</a>" : "<span>" + esc(p.label) + "</span>");
      }).join("") + "</nav>";
  }
  function loginGate() {
    app.innerHTML = hero() +
      '<section class="central-panel"><h2>سجّل دخولك أولًا</h2>' +
      '<p>الاختبارات المركزية لطلاب مدارس أجيال الحديثة المسجلين فقط. الطالب برقم الطالب والرقم السري، والمعلم والمشرف باسم المستخدم وكلمة المرور.</p>' +
      '<div id="centralLogin"></div></section>';
    U.unifiedLoginForm(document.getElementById("centralLogin"), {
      onStaff: function () { location.reload(); },
      onStudent: function () { location.reload(); }
    });
  }
  function homeView() {
    var a = info(), my = studentGradeNum();
    if (a.staff && a.staff.user.role === "teacher" && !staffScope().assignments.length) {
      app.innerHTML = hero() + crumbs([]) +
        '<div class="central-empty"><h2>لم يُسند إليك صف ومادة بعد</h2>' +
        "<p>الاختبارات المركزية للمعلمين والمعلمات بحسب إسناد القسم والصف والفصل والمادة. " +
        "اطلب من المشرف إسنادك من لوحة الحسابات ← تعديل الحساب ← إسناد الاختبارات المركزية.</p></div>";
      return;
    }
    if (!visibleExams().length && isIntlOnly()) {
      app.innerHTML = hero() + crumbs([]) +
        '<div class="central-empty"><h2>لا توجد اختبارات للعالمي بعد</h2>' +
        "<p>الاختبارات المركزية المرفوعة حاليًا للقسم العربي بنين وبنات. " +
        "عند رفع اختبارات القسم العالمي ستظهر هنا تلقائيًا لقسمك وصفك.</p>" +
        "<p dir=\"ltr\">No central exams for the International section yet.</p></div>" +
        (a.staff ? '<p style="margin-top:18px"><a class="btn btn-light" href="#/results">📊 نتائج الاختبارات المركزية</a></p>' : "");
      return;
    }
    var cards = "";
    for (var g = 1; g <= 9; g++) {
      var ok = canGrade(g), n = countOf(g);
      var subs = subjectsOf(g).map(function (s) { return SUBJECTS[s].replace(/^\S+\s/, ""); }).join(" · ");
      var inner = '<span class="ico">🎓</span><h3>' + GRADES[g] + "</h3><p>" + subs + "</p>" +
        '<span><span class="central-chip">' + (n ? ar(n) + " اختبارًا مركزيًا" : "الاختبارات تُضاف قريبًا") + "</span>" +
        (a.student && my === g ? ' <span class="central-chip">صفك</span>' : "") + "</span>";
      cards += ok
        ? '<a class="central-card" href="#/g' + g + '">' + inner + "</a>"
        : '<div class="central-card locked" aria-disabled="true">' + inner +
          "<p>" + (a.student ? "هذا ليس صفك" : "خارج نطاقك") + "</p></div>";
    }
    cards += '<div class="central-card locked"><span class="ico">🏫</span><h3>المرحلة الثانوية</h3>' +
      '<p>أول وثاني وثالث ثانوي</p><span><span class="central-chip soon">قريبًا</span></span></div>';
    app.innerHTML = hero() + crumbs([]) +
      '<h2 class="central-title">اختر الصف</h2><div class="central-grid">' + cards + "</div>" +
      (a.staff ? '<p style="margin-top:18px"><a class="btn btn-light" href="#/results">📊 نتائج الاختبارات المركزية</a></p>' : "");
  }
  function gradeView(g) {
    if (!GRADES[g]) return homeView();
    if (!canGrade(g)) { app.innerHTML = hero() + crumbs([{ label: GRADES[g] }]) +
      '<div class="central-empty"><h2>هذا الصف خارج نطاقك</h2><p>الطالب يرى اختبارات قسمه وصفه فقط، والمعلم يرى إسناده قسمًا وصفًا ومادة، ومشرف القسم يرى أقسامه.</p></div>'; return; }
    var cards = [1, 2].map(function (t) {
      var n = EXAMS.filter(function (x) { return +x.grade === g && +x.term === t && canExam(x); }).length;
      return '<a class="central-card" href="#/g' + g + "/t" + t + '"><span class="ico">' + (t === 1 ? "🍂" : "🌸") +
        "</span><h3>الفصل الدراسي " + (t === 1 ? "الأول" : "الثاني") + "</h3><p>" +
        subjectsOf(g).map(function (s) { return SUBJECTS[s].replace(/^\S+\s/, ""); }).join(" · ") +
        '</p><span><span class="central-chip">' + (n ? ar(n) + " اختبارًا" : "لا اختبارات بعد") + "</span></span></a>";
    }).join("");
    app.innerHTML = hero() + crumbs([{ label: GRADES[g] }]) +
      '<h2 class="central-title">' + GRADES[g] + ' – اختر الفصل الدراسي</h2><div class="central-grid">' + cards + "</div>";
  }
  function termView(g, t) {
    if (!GRADES[g] || (t !== 1 && t !== 2)) return homeView();
    if (!canGrade(g)) return gradeView(g);
    var cards = subjectsOf(g).map(function (s) {
      var n = examsOf(g, t, s).length, ok = canSubject(g, s);
      var inner = '<span class="ico">' + SUBJECTS[s].split(" ")[0] + "</span><h3>" +
        SUBJECTS[s].replace(/^\S+\s/, "") + '</h3><p>' + SHORT[g] + " · الفصل " + (t === 1 ? "الأول" : "الثاني") +
        '</p><span><span class="central-chip">' + (n ? ar(n) + " اختبارًا مركزيًا" : "لا اختبارات بعد") + "</span></span>";
      return ok ? '<a class="central-card" href="#/g' + g + "/t" + t + "/" + s + '">' + inner + "</a>"
        : '<div class="central-card locked">' + inner + "<p>خارج موادك</p></div>";
    }).join("");
    app.innerHTML = hero() + crumbs([{ label: GRADES[g], href: "#/g" + g },
      { label: "الفصل الدراسي " + (t === 1 ? "الأول" : "الثاني") }]) +
      '<h2 class="central-title">اختر المادة</h2><div class="central-grid">' + cards + "</div>";
  }
  function subjectView(g, t, s) {
    if (!GRADES[g] || !SUBJECTS[s]) return homeView();
    if (!canSubject(g, s)) return termView(g, t);
    var list = examsOf(g, t, s);
    var body = list.length
      ? '<div class="central-grid">' + list.map(function (x) {
          return '<a class="central-card" href="#/exam/' + encodeURIComponent(x.id) + '"><span class="ico">📝</span><h3>' +
            esc(x.title) + "</h3><p>" + ar((x.questions || []).length) + " سؤالًا" +
            (x.minutes ? " · " + ar(x.minutes) + " دقيقة" : " · بلا مؤقت") +
            '</p><span><span class="central-chip">ابدأ الاختبار</span></span></a>';
        }).join("") + "</div>"
      : '<div class="central-empty"><h2>لا توجد اختبارات مركزية مضافة بعد لهذه المادة</h2>' +
        "<p>اختبارات " + SUBJECTS[s].replace(/^\S+\s/, "") + " للصف " + SHORT[g] +
        " – الفصل الدراسي " + (t === 1 ? "الأول" : "الثاني") +
        " جاهزة في المنصة بمجرد رفع ملفاتها وتحويلها، وستظهر هنا تلقائيًا.</p></div>";
    app.innerHTML = hero() + crumbs([{ label: GRADES[g], href: "#/g" + g },
      { label: "الفصل " + (t === 1 ? "الأول" : "الثاني"), href: "#/g" + g + "/t" + t },
      { label: SUBJECTS[s].replace(/^\S+\s/, "") }]) +
      '<h2 class="central-title">اختبارات ' + SUBJECTS[s].replace(/^\S+\s/, "") + " المركزية – " +
      SHORT[g] + " – الفصل " + (t === 1 ? "الأول" : "الثاني") + "</h2>" + body;
  }
  /* ---------- محرك الاختبار ---------- */
  function saveDraft() {
    if (!examState) return;
    try {
      sessionStorage.setItem("central:draft:" + examState.exam.id,
        JSON.stringify({ answers: examState.answers, cur: examState.cur, deadline: examState.deadline }));
    } catch (e) { }
  }
  function loadDraft(id) {
    try { return JSON.parse(sessionStorage.getItem("central:draft:" + id) || "null"); } catch (e) { return null; }
  }
  function clearDraft(id) { try { sessionStorage.removeItem("central:draft:" + id); } catch (e) { } }
  function fmtClock(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return ar(Math.floor(s / 60)) + ":" + ar(("0" + (s % 60)).slice(-2));
  }
  function examView(id) {
    var exam = EXAMS.filter(function (x) { return x.id === id; })[0];
    if (!exam) { app.innerHTML = hero() + '<div class="central-empty"><h2>الاختبار غير موجود</h2></div>'; return; }
    if (!canExam(exam)) { homeView(); return; }
    var draft = loadDraft(id);
    examState = { exam: exam, cur: draft ? Math.min(draft.cur || 0, exam.questions.length - 1) : 0,
      answers: draft && Array.isArray(draft.answers) ? draft.answers : exam.questions.map(function () { return null; }),
      deadline: draft && draft.deadline ? draft.deadline : (exam.minutes ? Date.now() + exam.minutes * 60000 : 0),
      timerId: null, submitted: false };
    /* مصيدة تاريخ: زر رجوع الجوال يصل هنا أولًا فيُسأل الطالب قبل الخروج */
    guardHash = location.hash; guardLeaving = false;
    try { history.pushState({ centralExam: id }, "", guardHash); } catch (e) { }
    renderQuestion();
    if (examState.deadline) {
      examState.timerId = setInterval(function () {
        var el = document.getElementById("centralTimer");
        if (!el || !examState || examState.submitted) { clearInterval(examState && examState.timerId); return; }
        var left = examState.deadline - Date.now();
        el.textContent = "⏱️ " + fmtClock(left);
        el.classList.toggle("low", left < 60000);
        if (left <= 0) { clearInterval(examState.timerId); submitExam(true); }
      }, 1000);
    }
  }
  function renderQuestion() {
    var st = examState, exam = st.exam, q = exam.questions[st.cur];
    var answered = st.answers.filter(function (x) { return x != null; }).length;
    var nav = exam.questions.map(function (x, i) {
      return '<button type="button" data-q="' + i + '" class="' +
        (i === st.cur ? "cur" : st.answers[i] != null ? "done" : "") + '">' + ar(i + 1) + "</button>";
    }).join("");
    var opts = (q.options || []).map(function (o, i) {
      return '<button type="button" class="central-opt' + (st.answers[st.cur] === i ? " sel" : "") +
        '" data-opt="' + i + '"><span class="letter">' + ["أ","ب","ج","د","هـ","و","ز","ح","ط","ي","ك"][i] + "</span><span>" + fracHTML(o) + "</span></button>";
    }).join("");
    app.innerHTML =
      '<div class="central-exam-head"><h2>📝 ' + esc(exam.title) + "</h2>" +
      (st.deadline ? '<span class="central-timer" id="centralTimer">⏱️ ' + fmtClock(st.deadline - Date.now()) + "</span>" : "") +
      "<span>أجبت عن " + ar(answered) + " من " + ar(exam.questions.length) + "</span></div>" +
      '<div class="central-progress"><i style="width:' + Math.round(answered / exam.questions.length * 100) + '%"></i></div>' +
      '<div class="central-qnav">' + nav + "</div>" +
      '<section class="central-panel">' +
      (q.passage ? '<div class="central-passage">' + fracHTML(q.passage) + "</div>" : "") +
      '<div class="central-qtext">السؤال ' + ar(st.cur + 1) + " من " + ar(exam.questions.length) + ": " + fracHTML(q.text) + "</div>" +
      (q.image ? '<img class="central-qimg" src="' + esc(q.image) + '" alt="صورة السؤال ' + ar(st.cur + 1) + '" draggable="false">' : "") +
      '<div class="central-opts">' + opts + "</div>" +
      '<div id="centralExamErr"></div>' +
      '<div class="central-actions">' +
      '<button type="button" class="btn btn-light" id="centralPrev"' + (st.cur === 0 ? " disabled" : "") + ">السابق</button>" +
      (st.cur < exam.questions.length - 1
        ? '<button type="button" class="btn btn-primary" id="centralNext">التالي</button>'
        : '<button type="button" class="btn btn-primary" id="centralSubmit">تسليم الاختبار</button>') +
      "</div>" +
      (st.cur < exam.questions.length - 1
        ? '<div class="central-actions"><span></span><button type="button" class="btn btn-light" id="centralSubmit">تسليم الاختبار الآن</button></div>' : "") +
      "</section>";
    Array.prototype.forEach.call(app.querySelectorAll("[data-q]"), function (b) {
      b.onclick = function () { st.cur = +b.dataset.q; saveDraft(); renderQuestion(); };
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-opt]"), function (b) {
      b.onclick = function () { st.answers[st.cur] = +b.dataset.opt; saveDraft(); renderQuestion(); };
    });
    var prev = document.getElementById("centralPrev"), next = document.getElementById("centralNext"),
      sub = document.getElementById("centralSubmit");
    if (prev) prev.onclick = function () { st.cur--; saveDraft(); renderQuestion(); };
    if (next) next.onclick = function () { st.cur++; saveDraft(); renderQuestion(); };
    if (sub) sub.onclick = function () { submitExam(false); };
    window.scrollTo(0, 0);
  }
  function submitExam(auto) {
    var st = examState;
    if (!st || st.submitted) return;
    var unanswered = st.answers.filter(function (x) { return x == null; }).length;
    if (!auto && unanswered && !confirm("بقي " + unanswered + " سؤالًا بلا إجابة. تسليم الاختبار الآن؟")) return;
    st.submitted = true;
    if (st.timerId) clearInterval(st.timerId);
    var a = info(), data = { examId: st.exam.id, answers: st.answers };
    if (a.student) {
      data.id = a.student.student.id;
      data.grade = a.student.student.grade;
      data.studentToken = a.student.studentToken;
    }
    var errBox = document.getElementById("centralExamErr");
    if (errBox) errBox.innerHTML = '<p class="central-panel">⏳ جارٍ تسليم الاختبار وتصحيحه…</p>';
    U.api("centralSubmit", data, a.staff ? a.staff.token : "").then(function (r) {
      clearDraft(st.exam.id);
      resultView(st.exam, st.answers, r);
      examState = null;
    }).catch(function (e) {
      st.submitted = false;
      var msg = String(e.message || "");
      if (msg.indexOf("إجراء غير معروف") >= 0)
        msg = "خادم المنصة لم يُحدَّث بعد بتصحيح الاختبارات المركزية (سكريبت v29.4). إجاباتك محفوظة في هذه الصفحة، راجع مشرف المنصة ثم أعد التسليم.";
      if (errBox) errBox.innerHTML = '<div class="central-error">' + esc(msg) + "</div>";
    });
  }
  function resultView(exam, answers, r) {
    var review = exam.questions.map(function (q, i) {
      var right = "ABCDEFGHIJK".indexOf(String(r.answers || "").charAt(i));
      var mine = answers[i];
      var opts = (q.options || []).map(function (o, j) {
        var cls = j === right ? " right" : (j === mine ? " wrong" : "");
        return '<div class="central-opt' + cls + '"><span class="letter">' + ["أ","ب","ج","د","هـ","و","ز","ح","ط","ي","ك"][j] + "</span><span>" +
          fracHTML(o) + (j === right ? " ✓" : j === mine ? " ✗ إجابتك" : "") + "</span></div>";
      }).join("");
      return '<div class="central-review-q"><div class="central-qtext">السؤال ' + ar(i + 1) + ": " + fracHTML(q.text) +
        " " + (mine === right ? "✅" : "❌") + "</div>" +
        (q.image ? '<img class="central-qimg" src="' + esc(q.image) + '" alt="" draggable="false">' : "") +
        '<div class="central-opts">' + opts + "</div></div>";
    }).join("");
    app.innerHTML = hero() + crumbs([{ label: GRADES[exam.grade], href: "#/g" + exam.grade },
      { label: "الفصل " + (+exam.term === 1 ? "الأول" : "الثاني"), href: "#/g" + exam.grade + "/t" + exam.term },
      { label: SUBJECTS[exam.subject].replace(/^\S+\s/, ""), href: "#/g" + exam.grade + "/t" + exam.term + "/" + exam.subject },
      { label: "النتيجة" }]) +
      '<section class="central-panel"><div class="central-score"><h2>نتيجة: ' + esc(exam.title) + "</h2>" +
      '<div class="big">' + ar(r.score) + " / " + ar(r.total) + "</div>" +
      "<p>النسبة: <b>" + ar(r.pct) + "٪</b> · " + esc(r.level || "") +
      (r.preview ? "<br><small>معاينة معلم/مشرف – لم تُحفظ كنتيجة طالب</small>" : "<br><small>حُفظت نتيجتك في سجل المدرسة</small>") +
      '</p><p><a class="btn btn-primary" href="#/g' + exam.grade + "/t" + exam.term + "/" + exam.subject +
      '">رجوع لاختبارات المادة</a></p></div></section>' +
      '<section class="central-panel"><h2>مراجعة الإجابات</h2>' + review + "</section>";
    window.scrollTo(0, 0);
  }
  function resultsView() {
    var a = info();
    if (!a.staff) return homeView();
    app.innerHTML = hero() + crumbs([{ label: "نتائج الاختبارات المركزية" }]) +
      '<section class="central-panel"><h2>📊 نتائج الاختبارات المركزية</h2><p>⏳ جارٍ تحميل النتائج…</p></section>';
    U.api("centralResults", {}, a.staff.token).then(function (r) {
      var all = r.results || [];
      var secs = accountSections();
      function opts(map, allLabel) {
        return '<option value="">' + allLabel + "</option>" + Object.keys(map).map(function (k) {
          return '<option value="' + esc(k) + '">' + esc(map[k]) + "</option>";
        }).join("");
      }
      var secMap = {}; secs.forEach(function (sec) { secMap[sec] = SECTIONS[sec]; });
      var subMap = {}; Object.keys(SUBJECTS).forEach(function (k) { subMap[k] = SUBJECTS[k].replace(/^\S+\s/, ""); });
      var clsSet = {};
      all.forEach(function (x) { if (x.cls) clsSet[x.cls] = x.cls; });
      Object.keys(r.classes || {}).forEach(function (sec) {
        Object.keys(r.classes[sec] || {}).forEach(function (g) {
          ((r.classes[sec][g] || {}).classes || []).forEach(function (c) { clsSet[c.cls] = c.cls; });
        });
      });
      var clsMap = {}; Object.keys(clsSet).sort().forEach(function (c) { clsMap[c] = "فصل " + c; });
      app.innerHTML = hero() + crumbs([{ label: "نتائج الاختبارات المركزية" }]) +
        '<section class="central-panel"><h2>📊 نتائج الاختبارات المركزية</h2>' +
        '<p>تظهر نتائج نطاقك فقط: ' + esc(secs.map(function (sec) { return SECTIONS[sec]; }).join("، ") || "لا قسم مسند") + "</p>" +
        '<div class="central-filters">' +
        '<label>القسم <select id="cfSection">' + opts(secMap, "كل أقسامي") + "</select></label>" +
        '<label>الصف <select id="cfGrade">' + opts(SHORT, "كل الصفوف") + "</select></label>" +
        '<label>المادة <select id="cfSubject">' + opts(subMap, "كل المواد") + "</select></label>" +
        '<label>الفصل <select id="cfClass">' + opts(clsMap, "كل فصولي") + "</select></label></div>" +
        '<div id="centralResultsBody"></div></section>';
      function draw() {
        var fs = document.getElementById("cfSection").value;
        var fg = document.getElementById("cfGrade").value;
        var fu = document.getElementById("cfSubject").value;
        var fc = document.getElementById("cfClass").value;
        var rows = all.filter(function (x) {
          return (!fs || x.section === fs) && (!fg || +x.grade === +fg) &&
            (!fu || x.subject === fu) && (!fc || String(x.cls || "") === fc);
        }).map(function (x) {
          return "<tr><td>" + esc(x.date) + "</td><td>" + esc(x.studentName) + "</td><td>" +
            esc(SECTIONS[x.section] || x.section || "—") + "</td><td>" +
            esc(SHORT[x.grade] || x.grade) + "</td><td>" + esc(x.cls || "—") + "</td><td>" +
            esc((SUBJECTS[x.subject] || x.subject).replace(/^\S+\s/, "")) + "</td><td>" + esc(x.title) +
            "</td><td>" + ar(x.score) + "/" + ar(x.total) + "</td><td>" + ar(x.pct) + "٪</td></tr>";
        }).join("");
        document.getElementById("centralResultsBody").innerHTML = rows
          ? '<div class="central-table-wrap"><table class="central-table"><thead><tr><th>التاريخ</th><th>الطالب</th><th>القسم</th><th>الصف</th><th>الفصل</th><th>المادة</th><th>الاختبار</th><th>الدرجة</th><th>النسبة</th></tr></thead><tbody>' +
            rows + "</tbody></table></div>"
          : "<p>لا توجد نتائج مسلّمة بعد داخل نطاقك ومرشحاتك. ستظهر هنا نتائج الطلاب فور تسليم أول اختبار مركزي.</p>";
      }
      ["cfSection", "cfGrade", "cfSubject", "cfClass"].forEach(function (id) {
        document.getElementById(id).onchange = draw;
      });
      draw();
    }).catch(function (e) {
      var msg = String(e.message || "");
      if (msg.indexOf("إجراء غير معروف") >= 0)
        msg = "خادم المنصة لم يُحدَّث بعد بنتائج الاختبارات المركزية.";
      app.innerHTML = hero() + crumbs([{ label: "نتائج الاختبارات المركزية" }]) +
        '<section class="central-panel"><h2>📊 نتائج الاختبارات المركزية</h2><div class="central-error">' + esc(msg) + "</div></section>";
    });
  }
  /* حماية أثناء الاختبار: لا كليك يمين ولا نسخ ولا حفظ صفحة */
  ["contextmenu", "copy", "cut", "selectstart", "dragstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (examState && !examState.submitted) e.preventDefault(); }, true);
  });
  document.addEventListener("keydown", function (e) {
    if (!examState || examState.submitted) return;
    var k = String(e.key || "").toLowerCase();
    if (k === "f12" || k === "printscreen" || ((e.ctrlKey || e.metaKey) && ["s", "p", "u"].indexOf(k) >= 0)) e.preventDefault();
  }, true);
  window.addEventListener("beforeunload", function (e) {
    if (examState && !examState.submitted) { e.preventDefault(); e.returnValue = ""; }
  });
  /* تأكيد الخروج بزر الرجوع/رابط أثناء اختبار جارٍ؛ البقاء يحفظ الإجابات
     والمؤقت (يُمدَّد الموعد بمدة نافذة التأكيد)، والخروج يترك المسودة محفوظة */
  function confirmLeaveExam() {
    var t0 = Date.now();
    var leave = confirm("هتخرج من الاختبار بدون حفظ إجاباتك، متأكد؟");
    if (!leave && examState && examState.deadline) {
      examState.deadline += Date.now() - t0; saveDraft();
    }
    return leave;
  }
  window.addEventListener("popstate", function () {
    if (!examState || examState.submitted || guardLeaving) return;
    if (confirmLeaveExam()) { guardLeaving = true; history.back(); }
    else { try { history.pushState({ centralExam: examState.exam.id }, "", guardHash); } catch (e) { } }
  });
  function route() {
    if (examState && !examState.submitted && !guardLeaving && location.hash !== guardHash) {
      if (!confirmLeaveExam()) {
        try { history.pushState({ centralExam: examState.exam.id }, "", guardHash); } catch (e) { }
        return; /* بقي في الاختبار: الحالة والإجابات والمؤقت كما هي */
      }
      guardLeaving = true;
    }
    if (examState && examState.timerId) clearInterval(examState.timerId);
    examState = null; guardHash = ""; guardLeaving = false;
    var a = info();
    if (!a.staff && !a.student) return loginGate();
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    if (!parts.length) return homeView();
    if (parts[0] === "results") return resultsView();
    if (parts[0] === "exam" && parts[1]) return examView(decodeURIComponent(parts.slice(1).join("/")));
    var g = /^g(\d)$/.test(parts[0] || "") ? +parts[0].slice(1) : 0;
    if (!g) return homeView();
    if (!parts[1]) return gradeView(g);
    var t = /^t([12])$/.test(parts[1]) ? +parts[1].slice(1) : 0;
    if (!t) return gradeView(g);
    if (!parts[2]) return termView(g, t);
    return subjectView(g, t, parts[2]);
  }
  window.addEventListener("hashchange", route);
  /* تحديث بيانات الموظف من الخادم مرة عند الفتح حتى يصل إسناد الاختبارات
     المركزية الجديد دون إعادة تسجيل دخول */
  (function refreshStaff() {
    var a = info();
    if (!a.staff || !U.hasApi || !U.hasApi()) return;
    U.api("me", {}, a.staff.token).then(function (u) {
      if (!u || !u.username) return;
      var old = JSON.stringify(a.staff.user.centralPerms || "");
      try { localStorage.setItem("nafs:me", JSON.stringify(u)); } catch (e) { }
      if (JSON.stringify(u.centralPerms || "") !== old) route();
    }).catch(function () { });
  })();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", route); else route();
})();
