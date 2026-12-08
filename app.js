/* مكتب الميزان: سكربت الموقع (بدون مكتبات خارجية) */
(function () {
  "use strict";

  /* ===== إعدادات سريعة =====
     رقم واتساب المكتب بالصيغة الدولية بدون + وبدون مسافات.
     في هذا النموذج رقم توضيحي: استبدله برقم المكتب الحقيقي. */
  var OFFICE_WHATSAPP = "201000000000";

  /* مواعيد العمل: السبت إلى الخميس، 10:00 إلى 18:00. الجمعة إجازة. */
  var OPEN_HOUR = 10;
  var CLOSE_HOUR = 18;
  var SLOT_MINUTES = 30;
  var BOOKING_DAYS_AHEAD = 60;
  var WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  /* سنة الحقوق */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* قائمة الموبايل */
  var toggle = document.querySelector(".nav-toggle");
  var mnav = document.getElementById("mnav");
  if (toggle && mnav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.setAttribute("aria-label", open ? "فتح القائمة" : "إغلاق القائمة");
      mnav.classList.toggle("open", !open);
    });
    mnav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        toggle.setAttribute("aria-expanded", "false");
        mnav.classList.remove("open");
      }
    });
  }

  /* ظهور تدريجي للأقسام */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ===== نموذج الاستشارة ===== */
  var form = document.getElementById("consult-form");
  if (!form) return;

  var fields = {
    name: { input: document.getElementById("name"), box: document.getElementById("f-name") },
    phone: { input: document.getElementById("phone"), box: document.getElementById("f-phone") },
    subject: { input: document.getElementById("subject"), box: document.getElementById("f-subject") },
    date: { input: document.getElementById("date"), box: document.getElementById("f-date") },
    time: { input: document.getElementById("time"), box: document.getElementById("f-time") },
    message: { input: document.getElementById("message"), box: document.getElementById("f-message") }
  };
  var status = document.getElementById("form-status");
  var success = document.getElementById("success");
  var again = document.getElementById("again");

  /* ---------- التواريخ ---------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function startOfToday() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function lastBookableDay() {
    var d = startOfToday(); d.setDate(d.getDate() + BOOKING_DAYS_AHEAD); return d;
  }
  function parseIso(v) {
    if (!v) return null;
    var p = String(v).split("-");
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setHours(0, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }
  function formatSlotDate(d) {
    return WEEKDAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function isFriday(d) { return d.getDay() === 5; }

  /* ---------- أوقات المواعيد ---------- */
  function buildSlots() {
    var sel = fields.time.input;
    if (!sel) return;
    for (var h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
      for (var m = 0; m < 60; m += SLOT_MINUTES) {
        var val = pad(h) + ":" + pad(m);
        var opt = document.createElement("option");
        opt.value = val;
        opt.textContent = val;
        sel.appendChild(opt);
      }
    }
  }
  buildSlots();

  var dateInput = fields.date.input;
  if (dateInput) {
    dateInput.min = isoDate(startOfToday());
    dateInput.max = isoDate(lastBookableDay());
    dateInput.addEventListener("change", function () {
      var d = parseIso(dateInput.value);
      if (d && isFriday(d)) {
        setError("date", true);
        status.className = "form-status show bad";
        status.textContent = "الجمعة إجازة في المكتب. اختر يوماً من السبت إلى الخميس.";
      } else {
        setError("date", false);
        status.className = "form-status";
        status.textContent = "";
      }
    });
  }

  /* ---------- التحقق ---------- */
  function normalizePhone(raw) {
    var v = String(raw || "").replace(/[\s\-()]/g, "");
    if (v.indexOf("+20") === 0) v = "0" + v.slice(3);
    else if (v.indexOf("0020") === 0) v = "0" + v.slice(4);
    else if (v.indexOf("20") === 0 && v.length === 12) v = "0" + v.slice(2);
    return v;
  }
  function validPhone(v) { return /^01[0125][0-9]{8}$/.test(v); }

  function setError(key, on) {
    var f = fields[key];
    if (!f || !f.box) return;
    f.box.classList.toggle("invalid", on);
    if (f.input) f.input.setAttribute("aria-invalid", on ? "true" : "false");
  }

  function validDate(d) {
    if (!d) return false;
    if (isFriday(d)) return false;
    if (d < startOfToday()) return false;
    if (d > lastBookableDay()) return false;
    return true;
  }
  function validTime(v) {
    if (!v) return false;
    var p = v.split(":");
    if (p.length !== 2) return false;
    var h = Number(p[0]), m = Number(p[1]);
    if (isNaN(h) || isNaN(m)) return false;
    if (h < OPEN_HOUR || h >= CLOSE_HOUR) return false;
    if (m % SLOT_MINUTES !== 0) return false;
    return true;
  }

  function validate() {
    var bad = [];
    var name = fields.name.input.value.trim();
    var phone = normalizePhone(fields.phone.input.value);
    var subject = fields.subject.input.value;
    var dateVal = fields.date.input.value;
    var dateObj = parseIso(dateVal);
    var timeVal = fields.time.input.value;
    var message = fields.message.input.value.trim();

    var nameOk = name.length >= 3;
    var phoneOk = validPhone(phone);
    var subjectOk = !!subject;
    var dateOk = validDate(dateObj);
    var timeOk = validTime(timeVal);
    var msgOk = message.length >= 20;

    setError("name", !nameOk); if (!nameOk) bad.push(fields.name.input);
    setError("phone", !phoneOk); if (!phoneOk) bad.push(fields.phone.input);
    setError("subject", !subjectOk); if (!subjectOk) bad.push(fields.subject.input);
    setError("date", !dateOk); if (!dateOk) bad.push(fields.date.input);
    setError("time", !timeOk); if (!timeOk) bad.push(fields.time.input);
    setError("message", !msgOk); if (!msgOk) bad.push(fields.message.input);

    return {
      ok: bad.length === 0,
      first: bad[0],
      dateInvalid: !dateOk,
      dateIsFriday: !!dateObj && isFriday(dateObj),
      data: {
        name: name, phone: phone, subject: subject, message: message,
        date: dateVal, time: timeVal,
        dateLabel: dateObj ? formatSlotDate(dateObj) : ""
      }
    };
  }

  Object.keys(fields).forEach(function (k) {
    var f = fields[k];
    if (!f.input) return;
    var clear = function () { if (f.box.classList.contains("invalid")) setError(k, false); };
    f.input.addEventListener("input", clear);
    f.input.addEventListener("change", clear);
  });

  function refNumber() {
    var n = Math.floor(1000 + Math.random() * 9000);
    var d = new Date();
    var yy = String(d.getFullYear()).slice(2);
    return "MZ-" + yy + String(d.getMonth() + 1).padStart(2, "0") + "-" + n;
  }

  function whatsappLink(d, ref) {
    var lines = [
      "طلب استشارة من موقع مكتب الميزان",
      "رقم الطلب: " + ref,
      "الاسم: " + d.name,
      "الموضوع: " + d.subject,
      "الهاتف: " + d.phone,
      "الموعد المطلوب: " + d.dateLabel + " الساعة " + d.time,
      "",
      "تفاصيل الموضوع:",
      d.message
    ];
    return "https://wa.me/" + OFFICE_WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var res = validate();

    if (!res.ok) {
      status.className = "form-status show bad";
      if (res.dateIsFriday) status.textContent = "الجمعة إجازة في المكتب. اختر يوماً من السبت إلى الخميس.";
      else status.textContent = "راجع الحقول المظللة بالأحمر، ثم أعد الإرسال.";
      if (res.first) res.first.focus();
      return;
    }

    status.className = "form-status";
    status.textContent = "";

    var ref = refNumber();
    try {
      var all = JSON.parse(localStorage.getItem("mizan_requests") || "[]");
      all.push({
        ref: ref, at: new Date().toISOString(), name: res.data.name, subject: res.data.subject,
        phone: res.data.phone, date: res.data.date, time: res.data.time
      });
      localStorage.setItem("mizan_requests", JSON.stringify(all.slice(-50)));
    } catch (err) { /* التخزين المحلي غير متاح، لا مشكلة */ }

    document.getElementById("ref").textContent = ref;
    document.getElementById("s-name").textContent = res.data.name;
    document.getElementById("s-subject").textContent = res.data.subject;
    document.getElementById("s-phone").textContent = res.data.phone;
    document.getElementById("s-slot").textContent = res.data.dateLabel + "، الساعة " + res.data.time;
    document.getElementById("wa-link").href = whatsappLink(res.data, ref);

    form.style.display = "none";
    success.classList.add("show");
    success.scrollIntoView({ behavior: "smooth", block: "center" });
    success.querySelector("h2").setAttribute("tabindex", "-1");
    success.querySelector("h2").focus({ preventScroll: true });
  });

  if (again) {
    again.addEventListener("click", function () {
      form.reset();
      Object.keys(fields).forEach(function (k) { setError(k, false); });
      success.classList.remove("show");
      form.style.display = "";
      fields.name.input.focus();
    });
  }
})();
