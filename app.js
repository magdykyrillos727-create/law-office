/* مكتب الميزان: سكربت الموقع (بدون مكتبات خارجية) */
(function () {
  "use strict";

  /* ===== إعدادات سريعة =====
     رقم واتساب المكتب بالصيغة الدولية بدون + وبدون مسافات.
     في هذا النموذج رقم توضيحي: استبدله برقم المكتب الحقيقي. */
  var OFFICE_WHATSAPP = "201000000000";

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
    message: { input: document.getElementById("message"), box: document.getElementById("f-message") }
  };
  var status = document.getElementById("form-status");
  var success = document.getElementById("success");
  var again = document.getElementById("again");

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

  function validate() {
    var bad = [];
    var name = fields.name.input.value.trim();
    var phone = normalizePhone(fields.phone.input.value);
    var subject = fields.subject.input.value;
    var message = fields.message.input.value.trim();

    setError("name", name.length < 3); if (name.length < 3) bad.push(fields.name.input);
    setError("phone", !validPhone(phone)); if (!validPhone(phone)) bad.push(fields.phone.input);
    setError("subject", !subject); if (!subject) bad.push(fields.subject.input);
    setError("message", message.length < 20); if (message.length < 20) bad.push(fields.message.input);

    return { ok: bad.length === 0, first: bad[0], data: { name: name, phone: phone, subject: subject, message: message } };
  }

  Object.keys(fields).forEach(function (k) {
    var f = fields[k];
    if (!f.input) return;
    f.input.addEventListener("input", function () { if (f.box.classList.contains("invalid")) setError(k, false); });
    f.input.addEventListener("change", function () { if (f.box.classList.contains("invalid")) setError(k, false); });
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
      status.textContent = "راجع الحقول المظللة بالأحمر، ثم أعد الإرسال.";
      if (res.first) res.first.focus();
      return;
    }

    status.className = "form-status";
    status.textContent = "";

    var ref = refNumber();
    try {
      var all = JSON.parse(localStorage.getItem("mizan_requests") || "[]");
      all.push({ ref: ref, at: new Date().toISOString(), name: res.data.name, subject: res.data.subject, phone: res.data.phone });
      localStorage.setItem("mizan_requests", JSON.stringify(all.slice(-50)));
    } catch (err) { /* التخزين المحلي غير متاح، لا مشكلة */ }

    document.getElementById("ref").textContent = ref;
    document.getElementById("s-name").textContent = res.data.name;
    document.getElementById("s-subject").textContent = res.data.subject;
    document.getElementById("s-phone").textContent = res.data.phone;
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
