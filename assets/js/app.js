/* اختبارات نافس التفاعلية – منطق التطبيق (بدون أي خادم، يعمل على GitHub Pages) */
(function () {
  "use strict";
  var app = document.getElementById("app");
  var LETTERS = ["أ", "ب", "ج", "د", "هـ"];
  var IMG = "assets/img/q/";
  var timerId = null;
  var keyHandler = null;

  /* ---------- أدوات ---------- */
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function settings() { return load("nafs:settings", { name: "", mode: "exam" }); }
  function setSettings(s) { save("nafs:settings", s); }
  function grade(id) { return NAFS.grades.find(function (g) { return g.id === id; }); }
  function fmtTime(sec) {
    var neg = sec < 0; sec = Math.abs(Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (neg ? "-" : "") + ar((m < 10 ? "0" : "") + m) + ":" + ar((s < 10 ? "0" : "") + s);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function setKeys(fn) { if (keyHandler) document.removeEventListener("keydown", keyHandler); keyHandler = fn; if (fn) document.addEventListener("keydown", fn); }
  /* [[أ/ب]] تتحول إلى كسر رأسي */
  function fx(s) { return String(s).replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>'); }
  function img(name, cls, alt) { return '<img class="' + (cls || "") + '" src="' + IMG + name + '.webp" alt="' + esc(alt || "شكل توضيحي") + '" loading="lazy">'; }

  /* بناء قائمة الأسئلة لاختبار (قسم واحد أو كل الأقسام) */
  function buildTest(g, m, sid) {
    var secs = sid === "all" ? m.sections : m.sections.filter(function (s) { return s.id === sid; });
    var items = [], minutes = 0;
    secs.forEach(function (s) {
      minutes += s.minutes || 45;
      s.questions.forEach(function (q, i) { items.push({ sec: s, q: q, local: i + 1 }); });
    });
    return { grade: g, model: m, sid: sid, sections: secs, items: items, minutes: minutes,
      title: sid === "all" ? "الاختبار كاملًا" : secs[0].title, key: "nafs:" + g.id + ":" + m.id + ":" + sid };
  }

  function levelOf(p) {
    if (p >= 85) return { cls: "l1", t: "متقدم" };
    if (p >= 65) return { cls: "l2", t: "متمكن" };
    return { cls: "l3", t: "بحاجة إلى دعم" };
  }

  function modal(title, body, actions) {
    var back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h3>' + title + "</h3><div>" + body + '</div><div class="actions"></div></div>';
    var box = $(".actions", back);
    actions.forEach(function (a) {
      var b = document.createElement("button");
      b.className = "btn " + (a.cls || "btn-light"); b.textContent = a.t;
      b.onclick = function () { back.remove(); if (a.fn) a.fn(); };
      box.appendChild(b);
    });
    back.addEventListener("click", function (e) { if (e.target === back) back.remove(); });
    document.body.appendChild(back);
    box.lastChild.focus();
  }

  /* ---------- الصفحة الرئيسية ---------- */
  function renderHome() {
    var cards = NAFS.grades.map(function (g) {
      var nq = 0; g.models.forEach(function (m) { m.sections.forEach(function (s) { nq += s.questions.length; }); });
      var subj = [];
      g.models.forEach(function (m) { m.sections.forEach(function (s) { if (subj.indexOf(s.title) < 0) subj.push(s.title); }); });
      return '<a class="grade-card" href="#/g/' + g.id + '"><span class="grade-badge">' + g.icon + '</span><span><h3>' + g.title +
        "</h3><p>" + ar(g.models.length) + " " + (g.models.length > 2 ? "نماذج" : g.models.length === 2 ? "نموذجان" : "نموذج") + " · " + ar(nq) + " سؤالًا</p><p>" + subj.join(" · ") + "</p></span></a>";
    }).join("");
    app.innerHTML =
      '<section class="hero"><div><h1>اختبارات نافس التجريبية التفاعلية</h1>' +
      "<p>نماذج تدريبية تحاكي الاختبارات الوطنية (نافس) في القراءة والرياضيات والعلوم، مع تصحيح فوري وتقرير مفصل لكل طالب.</p>" +
      '<span class="credit-card">إعداد: <b>السعيد البيلي</b> – مشرف القدرات والتحصيل الدراسي</span></div>' +
      '<img class="logo" src="assets/img/logo.jpg" alt="شعار مدارس أجيال الحديثة الأهلية"></section>' +
      '<h2 class="section-title">اختر الصف</h2><div class="grades">' + cards + "</div>" +
      '<h2 class="section-title">كيف تستخدم الاختبار؟</h2><div class="tips">' +
      "<div class=\"tip\"><b>١. اختر الصف والنموذج</b><br>ثم اختر قسمًا واحدًا أو الاختبار كاملًا.</div>" +
      "<div class=\"tip\"><b>٢. وضع الاختبار أو التدريب</b><br>في وضع الاختبار تظهر النتيجة في النهاية، وفي وضع التدريب تظهر الإجابة الصحيحة فور الاختيار.</div>" +
      "<div class=\"tip\"><b>٣. راجع إجاباتك</b><br>علّم السؤال للمراجعة، وتنقّل بين الأسئلة من لوحة الأرقام.</div>" +
      "<div class=\"tip\"><b>٤. تقرير النتيجة</b><br>يظهر مستوى الطالب في كل قسم، ويمكن طباعة التقرير أو حفظه PDF.</div></div>";
  }

  /* ---------- صفحة الصف ---------- */
  function renderGrade(gid) {
    var g = grade(gid); if (!g) return renderHome();
    var st = settings();
    var models = g.models.map(function (m) {
      var secs = m.sections.map(function (s) {
        var r = load("nafs:" + g.id + ":" + m.id + ":" + s.id, null);
        var badge = r && r.done ? '<span class="last-score">آخر نتيجة ' + ar(r.score) + "/" + ar(s.questions.length) + "</span>" : r && Object.keys(r.answers || {}).length ? '<span class="last-score" style="background:#fff4dc;color:#8a5a00">لم يكتمل</span>' : "";
        return '<button class="sec-btn" data-m="' + m.id + '" data-s="' + s.id + '"><span><b>' + s.title + '</b><br><span class="meta">' + ar(s.questions.length) + " سؤالًا · " + ar(s.minutes || 45) + " دقيقة</span></span>" + badge + "</button>";
      }).join("");
      var total = 0, mins = 0; m.sections.forEach(function (s) { total += s.questions.length; mins += s.minutes || 45; });
      var full = m.sections.length > 1 ? '<button class="sec-btn full" data-m="' + m.id + '" data-s="all"><span><b>الاختبار كاملًا</b><br><span class="meta">' + ar(total) + " سؤالًا · " + ar(mins) + " دقيقة</span></span><span>◀</span></button>" : "";
      return '<article class="model-card"><h3>' + m.title + "</h3>" + (m.note ? '<p class="note">' + m.note + "</p>" : "") + '<div class="sec-list">' + secs + full + "</div></article>";
    }).join("");
    app.innerHTML =
      '<nav class="crumbs"><a href="#/">الرئيسية</a> ◂ ' + g.title + "</nav>" +
      '<div class="panel"><div class="student-row">' +
      '<div class="field"><label for="sname">اسم الطالب/ة</label><input id="sname" autocomplete="name" placeholder="اكتب اسمك هنا" value="' + esc(st.name) + '"></div>' +
      '<div class="field" style="flex:0 0 auto"><label>طريقة الحل</label><div class="mode-switch" role="group">' +
      '<button data-mode="exam" aria-pressed="' + (st.mode !== "practice") + '">وضع الاختبار</button>' +
      '<button data-mode="practice" aria-pressed="' + (st.mode === "practice") + '">وضع التدريب</button></div></div></div></div>' +
      '<h2 class="section-title">' + g.title + " – اختر النموذج والقسم</h2>" +
      '<div class="models">' + models + "</div>";
    $("#sname").addEventListener("input", function (e) { var s = settings(); s.name = e.target.value.trim(); setSettings(s); });
    $all(".mode-switch button").forEach(function (b) {
      b.onclick = function () { var s = settings(); s.mode = b.dataset.mode; setSettings(s); $all(".mode-switch button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); };
    });
    $all(".sec-btn").forEach(function (b) {
      b.onclick = function () {
        var key = "nafs:" + g.id + ":" + b.dataset.m + ":" + b.dataset.s;
        var r = load(key, null);
        var go = function () { location.hash = "#/q/" + g.id + "/" + b.dataset.m + "/" + b.dataset.s; };
        if (r && r.done) {
          modal("لديك نتيجة سابقة", "حصلت سابقًا على " + ar(r.score) + " من " + ar(r.total) + ". هل تريد عرض النتيجة أم البدء من جديد؟", [
            { t: "عرض النتيجة", fn: function () { location.hash = "#/r/" + g.id + "/" + b.dataset.m + "/" + b.dataset.s; } },
            { t: "اختبار جديد", cls: "btn-primary", fn: function () { localStorage.removeItem(key); go(); } }]);
        } else if (r && Object.keys(r.answers || {}).length) {
          modal("اختبار غير مكتمل", "لديك إجابات محفوظة في هذا الاختبار. هل تريد المتابعة من حيث توقفت؟", [
            { t: "البدء من جديد", fn: function () { localStorage.removeItem(key); go(); } },
            { t: "متابعة", cls: "btn-primary", fn: go }]);
        } else go();
      };
    });
  }

  /* ---------- شاشة الاختبار (مطابقة لواجهة التدريب على نافس) ---------- */
  function renderQuiz(gid, mid, sid) {
    var g = grade(gid); var m = g && g.models.find(function (x) { return x.id === mid; });
    if (!m) return renderHome();
    var T = buildTest(g, m, sid);
    if (!T.items.length) return renderGrade(gid);
    var st = settings();
    var S = load(T.key, null);
    if (!S || S.done) S = { answers: {}, flags: [], cur: 0, elapsed: 0, mode: st.mode, name: st.name, total: T.items.length, started: false };
    var practice = S.mode === "practice";
    var view = S.started ? "q" : "intro";
    var passageOpen = false;
    var lastTick = Date.now();
    var multi = T.sections.length > 1;

    document.body.classList.add("exam-mode");
    function persist() { save(T.key, S); }
    function isAns(i) { return S.answers[i] !== undefined; }
    function isFlag(i) { return S.flags.indexOf(i) >= 0; }

    function topBar() {
      return '<div class="xbar"><div class="xb-brand"><img src="assets/img/emblem.jpg" alt="شعار المدرسة"><div><b>' + g.title + "</b><small>" + m.title + " · " + T.title + "</small></div></div>" +
        '<div class="xb-end">' + (view === "q" && S.name ? '<div class="xb-name">' + esc(S.name) + "</div>" : "") + '<div class="xb-timer" id="timer"></div></div></div>';
    }

    function drawIntro() {
      var opts = [];
      if (m.sections.length > 1) {
        var all = buildTest(g, m, "all");
        opts.push({ id: "all", t: "اختبار كامل", d: ar(all.items.length) + " سؤالًا من المواد " + (m.sections.length === 3 ? "الثلاث" : "") + " · " + ar(all.minutes) + " دقيقة" });
      }
      m.sections.forEach(function (s) { opts.push({ id: s.id, t: s.title, d: ar(s.questions.length) + (s.questions.length <= 10 ? " أسئلة" : " سؤالًا") + " · " + ar(s.minutes || 45) + " دقيقة" }); });
      var list = opts.map(function (o) {
        return '<button class="xchoice' + (o.id === sid ? " on" : "") + '" data-sid="' + o.id + '"><b>' + o.t + "</b><span>" + o.d + "</span></button>";
      }).join("");
      app.innerHTML = topBar() +
        '<div class="xwrap"><div class="xintro">' +
        '<div class="xcard xstart"><h1>تدرَّب على اختبار نافس</h1>' +
        '<p class="xlead">أسئلة اختيار من متعدد بنفس طريقة الاختبار الإلكتروني: سؤال واحد في كل شاشة، ومؤقت، ولوحة أرقام الأسئلة، وإمكانية تعليم السؤال للمراجعة قبل التسليم.</p>' +
        '<label class="xlabel" for="xname">اسم الطالب</label><input id="xname" class="xinput" placeholder="اكتب اسمك هنا" value="' + esc(S.name || st.name || "") + '">' +
        '<div class="xchoices">' + list + "</div>" +
        '<button class="xbtn-main" id="start">ابدأ الاختبار</button></div>' +
        '<div class="xcard xrules"><h2>تعليمات قبل البدء</h2><ul>' +
        "<li>اقرأ كل سؤال جيدًا ثم اختر إجابة واحدة فقط.</li>" +
        "<li>تستطيع الانتقال بين الأسئلة وتغيير إجابتك في أي وقت.</li>" +
        "<li>اضغط «علّم للمراجعة» على أي سؤال تريد العودة إليه.</li>" +
        "<li>عند انتهاء الوقت يُسلَّم الاختبار تلقائيًّا.</li>" +
        "<li>في النهاية ستظهر نتيجتك ومراجعة كل سؤال مع الإجابة الصحيحة.</li>" +
        (practice ? "<li><b>وضع التدريب مفعَّل:</b> تظهر الإجابة الصحيحة بعد كل اختيار.</li>" : "") +
        '</ul><p class="xnote">نموذج تدريبي من إعداد المدرسة، وليس الاختبار الرسمي.</p>' +
        '<p class="xnote">إعداد: السعيد البيلي – مشرف القدرات والتحصيل الدراسي</p></div>' +
        "</div></div>";
      var nameEl = $("#xname"), startEl = $("#start");
      function upd() { startEl.disabled = !nameEl.value.trim(); }
      nameEl.oninput = function () { var s = settings(); s.name = nameEl.value.trim(); setSettings(s); S.name = s.name; upd(); };
      upd();
      $all(".xchoice", app).forEach(function (b) {
        b.onclick = function () { if (b.dataset.sid !== sid) location.hash = "#/q/" + g.id + "/" + m.id + "/" + b.dataset.sid; };
      });
      startEl.onclick = function () { if (startEl.disabled) return; S.name = nameEl.value.trim(); S.started = true; view = "q"; lastTick = Date.now(); persist(); draw(); window.scrollTo(0, 0); };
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
      modal("هل تريد إنهاء الاختبار؟", msg + "<br>بعد الإنهاء ستظهر النتيجة ولا يمكن تعديل الإجابات.", [
        { t: "العودة للأسئلة" }, { t: "إنهاء الاختبار", cls: "btn-primary", fn: finish }]);
    }

    function draw() { if (view === "intro") drawIntro(); else drawQ(); }

    function finish() {
      stopTimer(); setKeys(null);
      document.body.classList.remove("exam-mode");
      var score = 0; T.items.forEach(function (x, i) { if (S.answers[i] === x.q.a) score++; });
      S.done = true; S.score = score; S.total = T.items.length; S.finishedAt = Date.now();
      persist();
      location.hash = "#/r/" + g.id + "/" + m.id + "/" + sid;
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
        modal("انتهى الوقت", "انتهى الوقت المخصص للاختبار، وسيتم عرض النتيجة الآن.", [{ t: "عرض النتيجة", cls: "btn-primary", fn: finish }]);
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

    S.mode = S.mode || st.mode;
    if (view === "q") persist();
    draw();
  }

  /* ---------- النتيجة ---------- */
  function renderResult(gid, mid, sid) {
    var g = grade(gid); var m = g && g.models.find(function (x) { return x.id === mid; });
    if (!m) return renderHome();
    var T = buildTest(g, m, sid);
    var S = load(T.key, null);
    if (!S || !S.done) { location.hash = "#/q/" + gid + "/" + mid + "/" + sid; return; }
    var total = T.items.length, score = 0;
    T.items.forEach(function (x, i) { if (S.answers[i] === x.q.a) score++; });
    var pct = Math.round(score / total * 100), lv = levelOf(pct);
    var secScores = T.sections.map(function (s) {
      var c = 0, n = 0; T.items.forEach(function (x, i) { if (x.sec === s) { n++; if (S.answers[i] === x.q.a) c++; } });
      var p = Math.round(c / n * 100), l = levelOf(p);
      return '<div class="sec-score"><b>' + s.title + "</b> — " + ar(c) + " من " + ar(n) + ' <span class="level ' + l.cls + '" style="font-size:.8rem;padding:0 10px">' + l.t + '</span><div class="bar"><span style="width:' + p + '%"></span></div></div>';
    }).join("");
    var date = new Date(S.finishedAt || Date.now()).toLocaleDateString("ar-SA-u-ca-islamic-umalqura", { year: "numeric", month: "long", day: "numeric" }); date = ar(date);
    var mins = Math.round((S.elapsed || 0) / 60);
    var filter = "all";

    function reviewHTML() {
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
        return head + '<div class="review-item ' + state + '"><div class="q-head"><span class="q-num">السؤال ' + ar(x.local) + "</span>" + (q.skill ? '<span class="q-skill">' + q.skill + "</span>" : "") + "<b>" + tag + '</b></div><div class="q-text">' + fx(q.t) + "</div>" + (q.img ? img(q.img, "q-img") : "") + (q.oimg ? img(q.oimg, "q-img") : "") + '<div class="options' + (q.oi ? " grid2" : "") + '">' + opts + "</div></div>";
      }).join("") || '<p class="panel">لا توجد أسئلة في هذا التصنيف.</p>';
    }

    function draw() {
      app.innerHTML =
        '<div class="print-head"><img src="assets/img/emblem.jpg" alt=""><div style="text-align:center"><b>مدارس أجيال الحديثة الأهلية</b><br>تقرير نتيجة اختبار نافس التجريبي</div><div style="text-align:left">إعداد: السعيد البيلي<br><small>مشرف القدرات والتحصيل الدراسي</small></div></div>' +
        '<nav class="crumbs no-print"><a href="#/">الرئيسية</a> ◂ <a href="#/g/' + g.id + '">' + g.title + "</a> ◂ النتيجة</nav>" +
        '<section class="result-hero"><div class="ring" style="--p:' + pct + '"><div><span><b>' + ar(pct) + "٪</b><br><small>" + ar(score) + " من " + ar(total) + "</small></span></div></div>" +
        "<div><h2>" + (S.name ? esc(S.name) : "نتيجة الطالب/ة") + "</h2><div>" + g.title + " · " + m.title + " · " + T.title + '</div><span class="level ' + lv.cls + '">المستوى: ' + lv.t + "</span>" +
        '<div style="color:var(--muted);font-size:.9rem">' + date + " · الزمن المستغرق: " + ar(mins) + " دقيقة · " + (S.mode === "practice" ? "وضع التدريب" : "وضع الاختبار") + "</div></div>" +
        '<img class="seal" src="assets/img/emblem.jpg" alt=""></section>' +
        '<div class="sec-scores">' + secScores + "</div>" +
        '<div class="nav-row no-print"><a class="btn btn-light" href="#/g/' + g.id + '">▶ العودة للنماذج</a><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-light" id="print">🖨 طباعة التقرير</button><button class="btn btn-primary" id="retry">إعادة الاختبار</button></span></div>' +
        '<h2 class="section-title">مراجعة الإجابات</h2><div class="filter-row">' +
        ["all:الكل", "ok:الصحيحة", "no:الخاطئة وغير المجاب عنها"].map(function (f) { var p = f.split(":"); return '<button class="chip" data-f="' + p[0] + '" aria-pressed="' + (filter === p[0]) + '">' + p[1] + "</button>"; }).join("") +
        "</div>" + reviewHTML();
      $("#print").onclick = function () { window.print(); };
      $("#retry").onclick = function () { localStorage.removeItem(T.key); location.hash = "#/q/" + gid + "/" + mid + "/" + sid; };
      $all(".chip").forEach(function (c) { c.onclick = function () { filter = c.dataset.f; draw(); }; });
    }
    draw();
  }

  /* ---------- التوجيه ---------- */
  function route() {
    stopTimer(); setKeys(null); document.body.classList.remove("exam-mode");
    var h = location.hash.replace(/^#\/?/, "").split("/");
    if (h[0] === "g" && h[1]) renderGrade(h[1]);
    else if (h[0] === "q" && h[3]) renderQuiz(h[1], h[2], h[3]);
    else if (h[0] === "r" && h[3]) renderResult(h[1], h[2], h[3]);
    else renderHome();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
