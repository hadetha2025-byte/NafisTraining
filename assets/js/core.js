/* أدوات مشتركة بين صفحات المنصة: الأرقام العربية، النوافذ، والاتصال بخادم Google */
(function () {
  "use strict";
  var U = {};
  U.LETTERS = ["أ", "ب", "ج", "د", "هـ"];
  U.GRADES = { g3: "الصف الثالث الابتدائي", g6: "الصف السادس الابتدائي", g9: "الصف الثالث المتوسط" };
  U.GRADE_SHORT = { g3: "ثالث ابتدائي", g6: "سادس ابتدائي", g9: "ثالث متوسط" };
  U.SUBJECTS = { reading: "القراءة", math: "الرياضيات", science: "العلوم" };
  U.GRADE_SUBJECTS = { g3: ["reading", "math"], g6: ["reading", "math", "science"], g9: ["reading", "math", "science"] };
  U.ar = function (n) { return String(n == null ? "" : n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  U.latin = function (s) { return String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }); };
  U.$ = function (sel, root) { return (root || document).querySelector(sel); };
  U.$all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  U.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  U.load = function (k, d, store) { try { var v = (store || localStorage).getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  U.save = function (k, v, store) { try { (store || localStorage).setItem(k, JSON.stringify(v)); } catch (e) { } };
  U.levelOf = function (p) {
    if (p >= 85) return { cls: "l1", t: "متقدم" };
    if (p >= 65) return { cls: "l2", t: "متمكن" };
    return { cls: "l3", t: "بحاجة إلى دعم" };
  };
  U.uid = function () { return "A" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };

  U.modal = function (title, body, actions, opts) {
    var back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = '<div class="modal' + (opts && opts.wide ? " wide" : "") + '" role="dialog" aria-modal="true"><h3>' + title + "</h3><div class=\"modal-body\">" + body + '</div><div class="actions"></div></div>';
    var box = U.$(".actions", back);
    (actions || [{ t: "إغلاق" }]).forEach(function (a) {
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
  U.api = function (action, data, token) {
    if (!U.hasApi()) return Promise.reject(new Error("لم يتم ربط المنصة بجدول Google بعد (ملف assets/js/config.js)."));
    return fetch(NAFS_CONFIG.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, data: data || {}, token: token || "" })
    }).then(function (r) { return r.json(); }).catch(function () {
      throw new Error("تعذر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.");
    }).then(function (j) {
      if (!j.ok) throw new Error(j.error || "حدث خطأ");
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

  window.NU = U;
})();
