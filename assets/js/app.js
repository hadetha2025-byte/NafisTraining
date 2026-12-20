/* منصة نافس – صفحة الصف: الاختبار (تُرفع نتيجته إلى جدول Google) والتدريب */
(function () {
  "use strict";
  var U = window.NU, ar = U.ar, esc = U.esc, $ = U.$, $all = U.$all, load = U.load, save = U.save, LETTERS = U.LETTERS;
  var app = document.getElementById("app");
  var GID = document.body.getAttribute("data-grade");
  var G = NAFS.grades.find(function (g) { return g.id === GID; });
  var IMG = "assets/img/q/";
  var timerId = null, keyHandler = null;
  var bankCache = null, infoCache = null;

  /* ---------- أدوات ---------- */
  function settings() { return load("nafs:settings", { name: "", mode: "practice" }); }
  function setSettings(s) { save("nafs:settings", s); }
  function fmtTime(sec) {
    var neg = sec < 0; sec = Math.abs(Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (neg ? "-" : "") + ar((m < 10 ? "0" : "") + m) + ":" + ar((s < 10 ? "0" : "") + s);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function setKeys(fn) { if (keyHandler) document.removeEventListener("keydown", keyHandler); keyHandler = fn; if (fn) document.addEventListener("keydown", fn); }
  function fx(s) { return String(s).replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>'); }
  function img(name, cls, alt) {
    var src = /^https?:\/\//.test(name) ? name : IMG + name + (/\.\w+$/.test(name) ? "" : ".webp");
    return '<img class="' + (cls || "") + '" src="' + esc(src) + '" alt="' + esc(alt || "شكل توضيحي") + '" loading="lazy" referrerpolicy="no-referrer">';
  }
  function student() { return load("nafs:student", null, sessionStorage); }
  function setStudent(s) { if (s) save("nafs:student", s, sessionStorage); else sessionStorage.removeItem("nafs:student"); }
  function modelById(mid) {
    if (mid === "bank") return bankModel();
    return G.models.find(function (x) { return x.id === mid; });
  }

  function buildTest(m, sid) {
    var secs = sid === "all" ? m.sections : m.sections.filter(function (s) { return s.id === sid; });
    var items = [], minutes = 0;
    secs.forEach(function (s) {
      minutes += s.minutes || 45;
      s.questions.forEach(function (q, i) { items.push({ sec: s, q: q, local: i + 1 }); });
    });
    return { model: m, sid: sid, sections: secs, items: items, minutes: minutes, title: sid === "all" ? "الاختبار كاملًا" : (secs[0] ? secs[0].title : "") };
  }

  /* أسئلة بنك المعلمين تتحول إلى نموذج تدريبي */
  function bankModel() {
    if (!bankCache || !bankCache.length) return null;
    var secs = [];
    U.GRADE_SUBJECTS[GID].forEach(function (sub) {
      var qs = bankCache.filter(function (q) { return q.subject === sub; });
      if (qs.length) secs.push({ id: sub, title: U.SUBJECTS[sub], minutes: Math.max(10, Math.ceil(qs.length * 1.5)), questions: qs.map(function (q) {
        return { t: esc(q.t), o: q.o.map(esc), a: q.a, skill: q.skill, img: q.img || undefined };
      }) });
    });
    return { id: "bank", title: "بنك أسئلة المعلمين", note: "أسئلة أضافها معلمو المواد للتدريب", sections: secs };
  }
  function loadInfo() {
    if (infoCache) return Promise.resolve(infoCache);
    if (!U.hasApi()) return Promise.resolve(null);
    var c = load("nafs:info:" + GID, null, sessionStorage);
    if (c && Date.now() - c.at < 5 * 60 * 1000) { infoCache = c.data; bankCache = c.data.bank; return Promise.resolve(infoCache); }
    return U.api("gradeInfo", { grade: GID }).then(function (d) {
      infoCache = d; bankCache = d.bank || [];
      save("nafs:info:" + GID, { at: Date.now(), data: d }, sessionStorage);
      return d;
    }).catch(function () { return null; });
  }

  /* ---------- إرسال النتائج (مع حفظ احتياطي عند انقطاع الإنترنت) ---------- */
  function outbox() { return load("nafs:outbox", []); }
  function flushOutbox() {
    var box = outbox(); if (!box.length || !U.hasApi()) return Promise.resolve(0);
    var p = Promise.resolve(), sent = 0;
    box.slice().forEach(function (item) {
      p = p.then(function () {
        return U.api("submitResult", item).then(function () {
          sent++;
          save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== item.attemptId; }));
        }).catch(function (e) {
          if (!/تعذر الاتصال/.test(e.message)) save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== item.attemptId; }));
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
      if (!/تعذر الاتصال/.test(e.message)) save("nafs:outbox", outbox().filter(function (x) { return x.attemptId !== payload.attemptId; }));
      throw e;
    });
  }

  function header(crumbs) {
    return '<nav class="crumbs"><a href="index.html">الرئيسية</a> ◂ ' + (crumbs ? '<a href="#/">' + G.title + "</a> ◂ " + crumbs : G.title) + "</nav>";
  }

  /* ---------- صفحة الصف ---------- */
  function renderLanding() {
    app.innerHTML = header() +
      '<section class="hero grade-hero"><div><span class="grade-badge big">' + G.icon + "</span><h1>" + G.title + "</h1>" +
      "<p>اختبارات تجريبية تحاكي الاختبارات الوطنية (نافس)، مع تدريب مفتوح على جميع النماذج.</p></div>" +
      '<img class="logo" src="assets/img/logo.jpg" alt="شعار مدارس أجيال الحديثة الأهلية"></section>' +
      '<div class="entry-cards">' +
      '<a class="entry-card exam" href="#/exam"><span class="ico">📝</span><h2>الاختبار</h2><p>يدخل الطالب برقمه، وتُرسل نتيجته مباشرة إلى المدرسة.</p><span class="go">دخول الاختبار ◀</span></a>' +
      '<a class="entry-card train" href="#/train"><span class="ico">🎯</span><h2>التدريب</h2><p>تدريب حر على النماذج وبنك أسئلة المعلمين، مع إظهار الإجابة الصحيحة.</p><span class="go">ابدأ التدريب ◀</span></a>' +
      "</div>";
  }

  function renderTrain() {
    var st = settings();
    function sectionButtons(m) {
      var secs = m.sections.map(function (s) {
        var r = load("nafs:" + GID + ":" + m.id + ":" + s.id, null);
        var badge = r && r.done ? '<span class="last-score">آخر نتيجة ' + ar(r.score) + "/" + ar(s.questions.length) + "</span>" : r && Object.keys(r.answers || {}).length ? '<span class="last-score" style="background:#fff4dc;color:#8a5a00">لم يكتمل</span>' : "";
        return '<button class="sec-btn" data-m="' + m.id + '" data-s="' + s.id + '"><span><b>' + s.title + '</b><br><span class="meta">' + ar(s.questions.length) + " سؤالًا · " + ar(s.minutes || 45) + " دقيقة</span></span>" + badge + "</button>";
      }).join("");
      var total = 0, mins = 0; m.sections.forEach(function (s) { total += s.questions.length; mins += s.minutes || 45; });
      var full = m.sections.length > 1 ? '<button class="sec-btn full" data-m="' + m.id + '" data-s="all"><span><b>' + (m.id === "bank" ? "جميع أسئلة البنك" : "الاختبار كاملًا") + '</b><br><span class="meta">' + ar(total) + " سؤالًا · " + ar(mins) + " دقيقة</span></span><span>◀</span></button>" : "";
      return '<article class="model-card' + (m.id === "bank" ? " bank-card" : "") + '"><h3>' + m.title + "</h3>" + (m.note ? '<p class="note">' + m.note + "</p>" : "") + '<div class="sec-list">' + secs + full + "</div></article>";
    }
    function draw() {
      var bm = bankModel();
      app.innerHTML = header("التدريب") +
        '<div class="panel"><div class="student-row">' +
        '<div class="field"><label for="sname">اسم الطالب/ة</label><input id="sname" autocomplete="name" placeholder="اكتب اسمك هنا" value="' + esc(st.name) + '"></div>' +
        '<div class="field" style="flex:0 0 auto"><label>طريقة التدريب</label><div class="mode-switch" role="group">' +
        '<button data-mode="practice" aria-pressed="' + (st.mode !== "exam") + '">إظهار الإجابة فورًا</button>' +
        '<button data-mode="exam" aria-pressed="' + (st.mode === "exam") + '">محاكاة بوقت</button></div></div></div></div>' +
        '<h2 class="section-title">' + G.title + " – اختر النموذج والقسم</h2>" +
        '<div class="models">' + (bm ? sectionButtons(bm) : "") + G.models.map(sectionButtons).join("") + "</div>";
      $("#sname").addEventListener("input", function (e) { st = settings(); st.name = e.target.value.trim(); setSettings(st); });
      $all(".mode-switch button").forEach(function (b) {
        b.onclick = function () { st = settings(); st.mode = b.dataset.mode; setSettings(st); $all(".mode-switch button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); };
      });
      $all(".sec-btn").forEach(function (b) {
        b.onclick = function () {
          var key = "nafs:" + GID + ":" + b.dataset.m + ":" + b.dataset.s;
          var r = load(key, null);
          var go = function () { location.hash = "#/train/q/" + b.dataset.m + "/" + b.dataset.s; };
          if (r && r.done) {
            U.modal("لديك نتيجة سابقة", "حصلت سابقًا على " + ar(r.score) + " من " + ar(r.total) + ". هل تريد عرض النتيجة أم البدء من جديد؟", [
              { t: "عرض النتيجة", fn: function () { location.hash = "#/train/r/" + b.dataset.m + "/" + b.dataset.s; } },
              { t: "تدريب جديد", cls: "btn-primary", fn: function () { localStorage.removeItem(key); go(); } }]);
          } else if (r && Object.keys(r.answers || {}).length) {
            U.modal("تدريب غير مكتمل", "لديك إجابات محفوظة. هل تريد المتابعة من حيث توقفت؟", [
              { t: "البدء من جديد", fn: function () { localStorage.removeItem(key); go(); } },
              { t: "متابعة", cls: "btn-primary", fn: go }]);
          } else go();
        };
      });
    }
    draw();
    if (!bankCache) loadInfo().then(function () { if (/^#\/train\/?$/.test(location.hash) && bankModel()) draw(); });
  }

  /* ---------- الاختبار: دخول الطالب ---------- */
  function renderExamLogin() {
    if (!U.hasApi()) {
      app.innerHTML = header("الاختبار") + '<div class="panel empty-state"><h2>الاختبار غير متاح حاليًا</h2><p>لم يتم ربط المنصة بجدول بيانات المدرسة بعد. يمكنك التدريب على النماذج من صفحة التدريب.</p><a class="btn btn-primary" href="#/train">الذهاب إلى التدريب</a></div>';
      return;
    }
    var s = student();
    if (s && s.student.grade === GID) return renderExamHome(s);
    app.innerHTML = header("الاختبار") +
      '<div class="login-box panel"><img src="assets/img/emblem.jpg" alt="" class="login-logo"><h2>دخول الطالب إلى الاختبار</h2>' +
      '<p class="muted">اكتب رقمك كما سجّلته المدرسة (رقم الهوية أو رقم الطالب).</p>' +
      '<form id="f"><div class="field"><label for="sid">رقم الطالب</label><input id="sid" inputmode="numeric" autocomplete="off" required placeholder="مثال: ١١٢٣٤٥٦٧٨٩"></div>' +
      '<p class="form-error" id="err" hidden></p><button class="btn btn-primary btn-block" id="go">دخول</button></form></div>';
    $("#f").onsubmit = function (e) {
      e.preventDefault();
      var id = U.latin($("#sid").value).replace(/\s/g, "");
      if (!id) return;
      var btn = $("#go"); btn.disabled = true; btn.textContent = "جارٍ التحقق…";
      U.api("studentLogin", { id: id, grade: GID }).then(function (d) {
        setStudent(d); renderExamHome(d);
      }).catch(function (er) {
        btn.disabled = false; btn.textContent = "دخول";
        var el = $("#err"); el.hidden = false; el.textContent = er.message;
      });
    };
  }

  function examKey(s) { return "nafs:exam:" + GID + ":" + s.student.id + ":" + s.exam.model + ":" + s.exam.sections; }

  function renderExamHome(s) {
    var cfg = s.exam, st = s.student;
    var m = cfg.model && modelById(cfg.model);
    var T = m && buildTest(m, cfg.sections === "all" ? "all" : cfg.sections);
    var left = cfg.attempts ? cfg.attempts - s.attempts : Infinity;
    var saved = load(examKey(s), null);
    var body;
    if (!m || !T.items.length) body = '<div class="notice">لم يُحدَّد اختبار لهذا الصف بعد. تابع مع معلمك، ويمكنك التدريب الآن.</div><a class="btn btn-light" href="#/train">الذهاب إلى التدريب</a>';
    else if (!cfg.open) body = '<div class="notice">الاختبار مغلق حاليًا، وسيفتحه المشرف في موعده.</div><a class="btn btn-light" href="#/train">الذهاب إلى التدريب</a>';
    else if (left <= 0 && !(saved && saved.started && !saved.done)) body = '<div class="notice ok">أكملت هذا الاختبار، ووصلت نتيجتك إلى المدرسة. شكرًا لك.</div><a class="btn btn-light" href="#/train">الذهاب إلى التدريب</a>';
    else {
      body = '<div class="exam-meta"><div><small>الاختبار</small><b>' + esc(cfg.title || m.title) + "</b></div><div><small>الأقسام</small><b>" + T.sections.map(function (x) { return x.title; }).join("، ") + "</b></div>" +
        "<div><small>عدد الأسئلة</small><b>" + ar(T.items.length) + "</b></div><div><small>الزمن</small><b>" + ar(T.minutes) + " دقيقة</b></div>" +
        (cfg.attempts ? "<div><small>المحاولات المتبقية</small><b>" + ar(left) + "</b></div>" : "") + "</div>" +
        '<button class="btn btn-primary btn-block" id="start">' + (saved && saved.started && !saved.done ? "متابعة الاختبار" : "ابدأ الاختبار") + "</button>";
    }
    app.innerHTML = header("الاختبار") +
      '<div class="login-box panel wide"><div class="who"><span class="avatar">' + esc(st.name.charAt(0)) + "</span><div><b>" + esc(st.name) + "</b><small>" + G.title + (st.cls ? " · الفصل " + esc(ar(st.cls)) : "") + " · رقم " + ar(st.id) + '</small></div><button class="btn btn-light btn-sm" id="out">ليس أنا</button></div>' +
      body + "</div>";
    $("#out").onclick = function () { setStudent(null); renderExamLogin(); };
    if ($("#start")) $("#start").onclick = function () { location.hash = "#/exam/q"; };
  }

  function examCtx() {
    var s = student();
    if (!s || s.student.grade !== GID) return null;
    var m = s.exam.model && modelById(s.exam.model);
    if (!m) return null;
    var T = buildTest(m, s.exam.sections === "all" ? "all" : s.exam.sections);
    return {
      s: s, T: T, key: examKey(s), mode: "exam", name: s.student.name, lockName: true, kind: "exam",
      titleText: s.exam.title || m.title,
      resultHash: "#/exam/r"
    };
  }

  function trainCtx(mid, sid) {
    var m = modelById(mid); if (!m) return null;
    var T = buildTest(m, sid); if (!T.items.length) return null;
    return { T: T, key: "nafs:" + GID + ":" + mid + ":" + sid, mode: null, kind: "train", titleText: m.title,
      resultHash: "#/train/r/" + mid + "/" + sid, switchHash: function (x) { return "#/train/q/" + mid + "/" + x; } };
  }

  /* ---------- شاشة الأسئلة (مطابقة لواجهة التدريب على نافس) ---------- */
  function renderQuiz(C) {
    var T = C.T, m = T.model;
    var st = settings();
    var S = load(C.key, null);
    if (!S || S.done) S = { answers: {}, flags: [], cur: 0, elapsed: 0, mode: C.mode || st.mode, name: C.name || st.name, total: T.items.length, started: false, attemptId: U.uid() };
    if (C.mode) S.mode = C.mode;
    var practice = S.mode === "practice";
    var view = S.started ? "q" : "intro";
    var passageOpen = false, lastTick = Date.now();

    document.body.classList.add("exam-mode");
    function persist() { save(C.key, S); }
    function isAns(i) { return S.answers[i] !== undefined; }
    function isFlag(i) { return S.flags.indexOf(i) >= 0; }

    function topBar() {
      return '<div class="xbar"><div class="xb-brand"><img src="assets/img/emblem.jpg" alt="شعار المدرسة"><div><b>' + G.title + "</b><small>" + esc(C.titleText) + " · " + T.title + "</small></div></div>" +
        '<div class="xb-end">' + (view === "q" && S.name ? '<div class="xb-name">' + esc(S.name) + "</div>" : "") + '<div class="xb-timer" id="timer"></div></div></div>';
    }

    function drawIntro() {
      var list = "";
      if (C.switchHash && m.sections.length > 1) {
        var opts = [];
        var all = buildTest(m, "all");
        opts.push({ id: "all", t: m.id === "bank" ? "جميع الأسئلة" : "اختبار كامل", d: ar(all.items.length) + " سؤالًا · " + ar(all.minutes) + " دقيقة" });
        m.sections.forEach(function (s) { opts.push({ id: s.id, t: s.title, d: ar(s.questions.length) + (s.questions.length <= 10 ? " أسئلة" : " سؤالًا") + " · " + ar(s.minutes || 45) + " دقيقة" }); });
        list = '<div class="xchoices">' + opts.map(function (o) {
          return '<button class="xchoice' + (o.id === T.sid ? " on" : "") + '" data-sid="' + o.id + '"><b>' + o.t + "</b><span>" + o.d + "</span></button>";
        }).join("") + "</div>";
      } else {
        list = '<div class="xchoices"><div class="xchoice on"><b>' + T.title + "</b><span>" + ar(T.items.length) + " سؤالًا · " + ar(T.minutes) + " دقيقة</span></div></div>";
      }
      app.innerHTML = topBar() +
        '<div class="xwrap"><div class="xintro">' +
        '<div class="xcard xstart"><h1>' + (C.kind === "exam" ? "اختبار نافس التجريبي" : "تدرَّب على اختبار نافس") + "</h1>" +
        '<p class="xlead">أسئلة اختيار من متعدد بنفس طريقة الاختبار الإلكتروني: سؤال واحد في كل شاشة، ومؤقت، ولوحة أرقام الأسئلة، وإمكانية تعليم السؤال للمراجعة قبل التسليم.</p>' +
        '<label class="xlabel" for="xname">اسم الطالب</label><input id="xname" class="xinput" placeholder="اكتب اسمك هنا" value="' + esc(S.name || st.name || "") + '"' + (C.lockName ? " readonly" : "") + ">" +
        list + '<button class="xbtn-main" id="start">ابدأ ' + (C.kind === "exam" ? "الاختبار" : "التدريب") + "</button>" +
        (C.kind === "exam" ? '<a class="xback" href="#/exam">رجوع</a>' : '<a class="xback" href="#/train">رجوع إلى النماذج</a>') + "</div>" +
        '<div class="xcard xrules"><h2>تعليمات قبل البدء</h2><ul>' +
        "<li>اقرأ كل سؤال جيدًا ثم اختر إجابة واحدة فقط.</li>" +
        "<li>تستطيع الانتقال بين الأسئلة وتغيير إجابتك في أي وقت.</li>" +
        "<li>اضغط «علّم للمراجعة» على أي سؤال تريد العودة إليه.</li>" +
        "<li>عند انتهاء الوقت يُسلَّم الاختبار تلقائيًّا.</li>" +
        (C.kind === "exam" ? "<li><b>تُرسل نتيجتك إلى المدرسة بعد الإنهاء.</b> لا تغلق الصفحة حتى تظهر رسالة «تم إرسال النتيجة».</li>" : "<li>في النهاية ستظهر نتيجتك ومراجعة كل سؤال مع الإجابة الصحيحة.</li>") +
        (practice ? "<li><b>وضع التدريب مفعَّل:</b> تظهر الإجابة الصحيحة بعد كل اختيار.</li>" : "") +
        '</ul><p class="xnote">نموذج تدريبي من إعداد المدرسة، وليس الاختبار الرسمي.</p>' +
        '<p class="xnote">إعداد: السعيد البيلي – مشرف القدرات والتحصيل الدراسي</p></div>' +
        "</div></div>";
      var nameEl = $("#xname"), startEl = $("#start");
      function upd() { startEl.disabled = !nameEl.value.trim(); }
      nameEl.oninput = function () { if (C.lockName) return; var s = settings(); s.name = nameEl.value.trim(); setSettings(s); S.name = s.name; upd(); };
      upd();
      $all("button.xchoice", app).forEach(function (b) {
        b.onclick = function () { if (b.dataset.sid !== T.sid) location.hash = C.switchHash(b.dataset.sid); };
      });
      startEl.onclick = function () { if (startEl.disabled) return; S.name = nameEl.value.trim(); S.started = true; S.startedAt = Date.now(); view = "q"; lastTick = Date.now(); persist(); draw(); window.scrollTo(0, 0); };
      tick();
    }

    function drawQ() {
      var it = T.items[S.cur], q = it.q, sec = it.sec;
      var passage = q.p && sec.passages ? sec.passages[q.p] : null;
      var chosen = S.answers[S.cur];
      var locked = practice && chosen !== undefined;
      var opts = q.o.map(function (o, i) {
        var cls = "xopt";
        if (chosen === i) cls += " sel";
        if (locked) { if (i === q.a) cls += " ok"; else if (i === chosen) cls += " no"; }
        var content = q.oi && q.oi[i] ? img(q.oi[i], "", "الخيار " + LETTERS[i]) + (o ? "<span>" + o + "</span>" : "") : "<span>" + fx(o) + "</span>";
        return '<button class="' + cls + '" data-i="' + i + '"' + (locked ? " disabled" : "") + ' role="radio" aria-checked="' + (chosen === i) + '"><span class="lt">' + LETTERS[i] + "</span>" + content + "</button>";
      }).join("");
      var fb = "";
      if (locked) fb = chosen === q.a ? '<div class="feedback ok">✔ إجابة صحيحة، أحسنت!</div>' : '<div class="feedback bad">✘ إجابة غير صحيحة. الإجابة الصحيحة: (' + LETTERS[q.a] + ")</div>";
      var flagged = isFlag(S.cur);
      var cells = T.items.map(function (x, i) {
        var c = "nb";
        if (isAns(i)) c += practice ? (S.answers[i] === x.q.a ? " a" : " w") : " a";
        if (isFlag(i)) c += " f";
        if (i === S.cur) c += " cur";
        return '<button class="' + c + '" data-go="' + i + '" title="' + x.sec.title + '" aria-label="السؤال ' + ar(i + 1) + '">' + ar(i + 1) + "</button>";
      }).join("");
      var answered = Object.keys(S.answers).length;
      var passHTML = passage ? '<aside class="xcard xpass' + (passageOpen ? " open" : "") + '"><h3>' + passage.title + "</h3>" + passage.text + "</aside>" : "";
      app.innerHTML = topBar() +
        '<div class="xwrap"><div class="xlayout' + (passage ? " has-pass" : "") + '">' +
        '<div class="xcol">' + passHTML +
        '<section class="xcard xq">' +
        (passage ? '<button class="xbtn xptoggle" id="ptoggle">' + (passageOpen ? "إخفاء النص" : "📖 عرض النص: " + passage.title) + "</button>" : "") +
        '<div class="xq-head"><span class="xchip">' + sec.title + "</span>" +
        '<button class="xflag' + (flagged ? " on" : "") + '" id="flag">⚐ ' + (flagged ? "معلَّم للمراجعة" : "علّم للمراجعة") + "</button></div>" +
        '<div class="q-text">' + fx(q.t) + "</div>" + (q.img ? img(q.img, "q-img" + (q.wide ? " wide" : "")) : "") + (q.oimg ? img(q.oimg, "q-img wide") : "") +
        '<div class="xopts' + (q.oi ? " grid2" : "") + '" role="radiogroup">' + opts + "</div>" + fb +
        '<div class="xnav"><button class="xbtn" id="prev"' + (S.cur === 0 ? " disabled" : "") + ">→ السابق</button>" +
        (S.cur === T.items.length - 1 ? '<button class="xbtn xbtn-go" id="end2">إنهاء الاختبار</button>' : '<button class="xbtn xbtn-go" id="next">التالي ←</button>') + "</div>" +
        "</section></div>" +
        '<aside class="xcard xside"><h3>أسئلة الاختبار <small>' + ar(answered) + " / " + ar(T.items.length) + "</small></h3>" +
        '<div class="xgrid">' + cells + "</div>" +
        '<div class="xlegend"><span><i class="sw a"></i>تمت الإجابة</span><span><i class="sw f"></i>معلَّم للمراجعة</span></div>' +
        '<button class="xbtn-main" id="end">إنهاء الاختبار</button></aside>' +
        "</div></div>";

      $all(".xopt", app).forEach(function (b) { b.onclick = function () { S.answers[S.cur] = +b.dataset.i; persist(); draw(); }; });
      $all("[data-go]", app).forEach(function (b) { b.onclick = function () { S.cur = +b.dataset.go; persist(); draw(); window.scrollTo(0, 0); }; });
      $("#prev").onclick = function () { if (S.cur > 0) { S.cur--; persist(); draw(); window.scrollTo(0, 0); } };
      if ($("#next")) $("#next").onclick = function () { S.cur++; persist(); draw(); window.scrollTo(0, 0); };
      $("#flag").onclick = function () { var k = S.flags.indexOf(S.cur); if (k >= 0) S.flags.splice(k, 1); else S.flags.push(S.cur); persist(); draw(); };
      $("#end").onclick = confirmEnd;
      if ($("#end2")) $("#end2").onclick = confirmEnd;
      if ($("#ptoggle")) $("#ptoggle").onclick = function () { passageOpen = !passageOpen; draw(); };
      tick();
    }

    function confirmEnd() {
      var left = T.items.length - Object.keys(S.answers).length, fl = S.flags.length;
      var msg = left ? "يوجد <b>" + ar(left) + "</b> سؤال/أسئلة لم تُجب عنها." : "أجبت عن جميع الأسئلة.";
      if (fl) msg += "<br>لديك " + ar(fl) + " سؤال/أسئلة معلَّمة للمراجعة.";
      U.modal("هل تريد إنهاء الاختبار؟", msg + "<br>بعد الإنهاء ستظهر النتيجة ولا يمكن تعديل الإجابات.", [
        { t: "العودة للأسئلة" }, { t: "إنهاء الاختبار", cls: "btn-primary", fn: finish }]);
    }

    function draw() { if (view === "intro") drawIntro(); else drawQ(); }

    function finish() {
      stopTimer(); setKeys(null);
      document.body.classList.remove("exam-mode");
      var score = 0; T.items.forEach(function (x, i) { if (S.answers[i] === x.q.a) score++; });
      S.done = true; S.score = score; S.total = T.items.length; S.finishedAt = Date.now();
      persist();
      if (C.kind === "exam") {
        var st2 = C.s.student;
        S.payload = {
          attemptId: S.attemptId || U.uid(), studentId: st2.id, name: st2.name, grade: GID, type: "اختبار",
          model: m.id, modelTitle: C.titleText, minutes: Math.round(S.elapsed / 6) / 10,
          sections: T.sections.map(function (sec) {
            var c = 0, n = 0, ans = "";
            T.items.forEach(function (x, i) { if (x.sec === sec) { n++; var a = S.answers[i]; if (a === x.q.a) c++; ans += a === undefined ? "-" : "ABCDE".charAt(a); } });
            return { id: sec.id, title: sec.title, score: c, total: n, answers: ans };
          })
        };
        S.sent = false; persist();
      }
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
        U.modal("انتهى الوقت", "انتهى الوقت المخصص للاختبار، وسيتم عرض النتيجة الآن.", [{ t: "عرض النتيجة", cls: "btn-primary", fn: finish }], { sticky: true });
      }
    }, 1000);

    setKeys(function (e) {
      if ($(".modal-back") || view !== "q") return;
      var k = e.key;
      var map = { "1": 0, "2": 1, "3": 2, "4": 3, "١": 0, "٢": 1, "٣": 2, "٤": 3 };
      if (map[k] !== undefined) { var b = $all(".xopt", app)[map[k]]; if (b && !b.disabled) b.click(); }
      else if (k === "ArrowLeft" && $("#next")) $("#next").click();
      else if (k === "ArrowRight" && !$("#prev").disabled) $("#prev").click();
    });

    if (view === "q") persist();
    draw();
  }

  /* ---------- النتيجة ---------- */
  function renderResult(C) {
    var T = C.T, m = T.model;
    var S = load(C.key, null);
    if (!S || !S.done) { location.hash = C.kind === "exam" ? "#/exam" : "#/train"; return; }
    var total = T.items.length, score = 0;
    T.items.forEach(function (x, i) { if (S.answers[i] === x.q.a) score++; });
    var pct = Math.round(score / total * 100), lv = U.levelOf(pct);
    var secScores = T.sections.map(function (s) {
      var c = 0, n = 0; T.items.forEach(function (x, i) { if (x.sec === s) { n++; if (S.answers[i] === x.q.a) c++; } });
      var p = Math.round(c / n * 100), l = U.levelOf(p);
      return '<div class="sec-score"><b>' + s.title + "</b> — " + ar(c) + " من " + ar(n) + ' <span class="level ' + l.cls + '" style="font-size:.8rem;padding:0 10px">' + l.t + '</span><div class="bar"><span style="width:' + p + '%"></span></div></div>';
    }).join("");
    var date = ar(new Date(S.finishedAt || Date.now()).toLocaleDateString("ar-SA-u-ca-islamic-umalqura", { year: "numeric", month: "long", day: "numeric" }));
    var mins = Math.round((S.elapsed || 0) / 60);
    var filter = "all";
    var isExam = C.kind === "exam";
    var showReview = !isExam || C.s.exam.review;

    function sendBox() {
      if (!isExam) return "";
      if (S.sent) return '<div class="send-box ok no-print">✔ تم إرسال النتيجة إلى المدرسة.</div>';
      return '<div class="send-box no-print" id="sendbox"><span id="sendmsg">⏳ جارٍ إرسال النتيجة…</span> <button class="btn btn-light btn-sm" id="resend" hidden>إعادة المحاولة</button></div>';
    }
    function trySend() {
      if (!isExam || S.sent) return;
      var msg = $("#sendmsg"), btn = $("#resend");
      if (msg) msg.textContent = "⏳ جارٍ إرسال النتيجة…"; if (btn) btn.hidden = true;
      submit(S.payload).then(function () {
        S.sent = true; save(C.key, S);
        var s = student(); if (s) { s.attempts = (s.attempts || 0) + 1; setStudent(s); }
        var box = $("#sendbox"); if (box) { box.className = "send-box ok no-print"; box.innerHTML = "✔ تم إرسال النتيجة إلى المدرسة."; }
      }).catch(function (e) {
        var offline = /تعذر الاتصال/.test(e.message);
        if (msg) msg.textContent = offline ? "⚠ لم تُرسل النتيجة بسبب الاتصال. ستُرسل تلقائيًّا عند عودة الإنترنت، أو اضغط إعادة المحاولة." : "⚠ " + e.message;
        if (btn) btn.hidden = !offline;
      });
    }

    function reviewHTML() {
      if (!showReview) return '<p class="panel">تُعرض مراجعة الإجابات بعد اعتمادها من المدرسة.</p>';
      var lastSec = null;
      return T.items.map(function (x, i) {
        var a = S.answers[i], q = x.q;
        var state = a === undefined ? "skip" : a === q.a ? "ok" : "no";
        if (filter !== "all" && filter !== state && !(filter === "no" && state === "skip")) return "";
        var head = "";
        if (T.sections.length > 1 && x.sec !== lastSec) { head = '<h3 class="section-title">' + x.sec.title + "</h3>"; lastSec = x.sec; }
        var opts = q.o.map(function (o, j) {
          var c = "opt"; if (j === q.a) c += " correct"; else if (j === a) c += " wrong";
          var content = q.oi && q.oi[j] ? img(q.oi[j], "", "الخيار " + LETTERS[j]) : "<span>" + fx(o) + "</span>";
          return '<div class="' + c + '"><span class="letter">' + LETTERS[j] + "</span>" + content + "</div>";
        }).join("");
        var tag = state === "ok" ? "✔ صحيحة" : state === "no" ? "✘ خاطئة" : "— لم يُجب";
        return head + '<div class="review-item ' + state + '"><div class="q-head"><span class="q-num">السؤال ' + ar(x.local) + "</span>" + (q.skill ? '<span class="q-skill">' + esc(q.skill) + "</span>" : "") + "<b>" + tag + '</b></div><div class="q-text">' + fx(q.t) + "</div>" + (q.img ? img(q.img, "q-img") : "") + (q.oimg ? img(q.oimg, "q-img") : "") + '<div class="options' + (q.oi ? " grid2" : "") + '">' + opts + "</div></div>";
      }).join("") || '<p class="panel">لا توجد أسئلة في هذا التصنيف.</p>';
    }

    function draw() {
      var retry = isExam ? "" : '<button class="btn btn-primary" id="retry">إعادة التدريب</button>';
      app.innerHTML =
        '<div class="print-head"><img src="assets/img/emblem.jpg" alt=""><div style="text-align:center"><b>مدارس أجيال الحديثة الأهلية</b><br>تقرير نتيجة اختبار نافس التجريبي</div><div style="text-align:left">إعداد: السعيد البيلي<br><small>مشرف القدرات والتحصيل الدراسي</small></div></div>' +
        '<nav class="crumbs no-print"><a href="index.html">الرئيسية</a> ◂ <a href="#/">' + G.title + "</a> ◂ النتيجة</nav>" + sendBox() +
        '<section class="result-hero"><div class="ring" style="--p:' + pct + '"><div><span><b>' + ar(pct) + "٪</b><br><small>" + ar(score) + " من " + ar(total) + "</small></span></div></div>" +
        "<div><h2>" + (S.name ? esc(S.name) : "نتيجة الطالب/ة") + "</h2><div>" + G.title + " · " + esc(C.titleText) + " · " + T.title + '</div><span class="level ' + lv.cls + '">المستوى: ' + lv.t + "</span>" +
        '<div style="color:var(--muted);font-size:.9rem">' + date + " · الزمن المستغرق: " + ar(mins) + " دقيقة · " + (isExam ? "اختبار" : S.mode === "practice" ? "تدريب" : "تدريب بوقت") + "</div></div>" +
        '<img class="seal" src="assets/img/emblem.jpg" alt=""></section>' +
        '<div class="sec-scores">' + secScores + "</div>" +
        '<div class="nav-row no-print"><span style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary" href="index.html">🏠 العودة إلى الصفحة الرئيسية</a><a class="btn btn-light" href="#/train">التدريب</a></span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-light" id="print">🖨 طباعة التقرير</button>' + retry + "</span></div>" +
        '<h2 class="section-title">مراجعة الإجابات</h2>' + (showReview ? '<div class="filter-row">' +
        ["all:الكل", "ok:الصحيحة", "no:الخاطئة وغير المجاب عنها"].map(function (f) { var p = f.split(":"); return '<button class="chip" data-f="' + p[0] + '" aria-pressed="' + (filter === p[0]) + '">' + p[1] + "</button>"; }).join("") +
        "</div>" : "") + reviewHTML() +
        '<div class="nav-row no-print" style="justify-content:center;margin-top:24px"><a class="btn btn-primary" href="index.html">🏠 العودة إلى الصفحة الرئيسية</a></div>';
      $("#print").onclick = function () { window.print(); };
      if ($("#retry")) $("#retry").onclick = function () { localStorage.removeItem(C.key); location.hash = C.resultHash.replace("/r/", "/q/"); };
      if ($("#resend")) $("#resend").onclick = trySend;
      $all(".chip").forEach(function (c) { c.onclick = function () { filter = c.dataset.f; draw(); }; });
    }
    draw();
    trySend();
  }

  /* ---------- التوجيه ---------- */
  function route() {
    stopTimer(); setKeys(null); document.body.classList.remove("exam-mode");
    var h = location.hash.replace(/^#\/?/, "").split("/");
    var C;
    if (h[0] === "train" && (h[1] === "q" || h[1] === "r") && h[3]) {
      if (h[2] === "bank" && !bankCache) { app.innerHTML = '<p class="panel">جارٍ تحميل الأسئلة…</p>'; loadInfo().then(function () { if (bankModel()) route(); else location.hash = "#/train"; }); return; }
      C = trainCtx(h[2], h[3]);
      if (!C) { location.hash = "#/train"; return; }
      if (h[1] === "q") renderQuiz(C); else renderResult(C);
    }
    else if (h[0] === "train") renderTrain();
    else if (h[0] === "exam" && (h[1] === "q" || h[1] === "r")) {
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
      var s = student();
      if (s) {
        // نتيجة اختبار سابق لم تُعرض بعد أو أراد إعادة الاختبار
        var sv = load(examKey(s), null);
        if (sv && sv.done && sv.sent) localStorage.removeItem(examKey(s));
        else if (sv && sv.done && !sv.sent) { location.hash = "#/exam/r"; return; }
        // تحديث بيانات الطالب من الخادم (حالة الاختبار والمحاولات)
        U.api("studentLogin", { id: s.student.id, grade: GID }).then(function (d) { setStudent(d); if (/^#\/exam\/?$/.test(location.hash)) renderExamHome(d); }).catch(function () { });
      }
      renderExamLogin();
    }
    else renderLanding();
    window.scrollTo(0, 0);
  }
  if (!G) { app.innerHTML = '<p class="panel">الصف غير موجود.</p>'; return; }
  document.title = G.title + " – منصة نافس – مدارس أجيال الحديثة الأهلية";
  window.addEventListener("hashchange", route);
  window.addEventListener("online", flushOutbox);
  flushOutbox();
  route();
})();
