/* Pavitra OS — progressive enhancement for the dark schematic site:
 * a one-time boot-sequence hero reveal, scroll reveals, copy, mobile nav.
 * Everything works with JS off; nothing is hidden from crawlers. */
(function () {
  "use strict";
  var doc = document, body = doc.body;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  body.classList.add("js"); // enables scroll-reveal hiding (no-JS keeps it visible)

  /* ---- Boot-sequence reveal ------------------------------------------- */
  var BOOT = [
    "pavitra boot loader — v1.0",
    "",
    "> bootstrapping debian 12 (bookworm) ........ ok",
    "> mounting compatibility layers",
    "    windows  (.exe) ...... ok",
    "    android  (.apk) ...... ok",
    "    linux    (elf)  ...... ok",
    "    debian   (.deb) ...... ok",
    "> starting xfce desktop ............. ok",
    "",
    "SYSTEM READY \u25B8"
  ];
  function lineHTML(l) {
    if (l.indexOf("SYSTEM READY") === 0) return '<span class="ready">' + l + "</span>";
    return l.replace(/ ok$/, ' <span class="ok">ok</span>');
  }
  function finishBoot(boot) {
    body.classList.remove("booting");
    body.classList.add("booted");
    if (boot) { boot.classList.add("done"); setTimeout(function () { boot.remove(); }, 650); }
  }
  function runBoot() {
    var boot = doc.getElementById("boot"), term = doc.getElementById("boot-term");
    // Skip the sequence for reduced-motion, repeat visits, or if markup is absent.
    var seen = false;
    try { seen = sessionStorage.getItem("pv-booted") === "1"; } catch (e) {}
    if (!boot || !term || reduce || seen) { finishBoot(boot); return; }
    try { sessionStorage.setItem("pv-booted", "1"); } catch (e) {}

    body.classList.add("booting");
    boot.hidden = false;
    var cursor = '<span class="boot-cursor"></span>';
    var i = 0;
    (function step() {
      if (i >= BOOT.length) {
        term.innerHTML = BOOT.map(lineHTML).join("\n");
        setTimeout(function () { finishBoot(boot); }, 520);
        return;
      }
      term.innerHTML = BOOT.slice(0, i + 1).map(lineHTML).join("\n") + cursor;
      var prev = BOOT[i]; i++;
      setTimeout(step, prev === "" ? 80 : /ok$/.test(prev) ? 140 : 210);
    })();
  }
  runBoot();

  /* ---- Scroll reveal --------------------------------------------------- */
  var reveals = [].slice.call(doc.querySelectorAll(".reveal"));
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---- Copy build command --------------------------------------------- */
  doc.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function () {
        var label = btn.getAttribute("data-label") || "copy";
        btn.textContent = "copied"; btn.classList.add("is-copied");
        setTimeout(function () { btn.textContent = label; btn.classList.remove("is-copied"); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
      else {
        var t = doc.createElement("textarea"); t.value = text; body.appendChild(t); t.select();
        try { doc.execCommand("copy"); } catch (e) {} body.removeChild(t); done();
      }
    });
  });

  /* ---- Mobile nav ------------------------------------------------------ */
  var toggle = doc.querySelector("[data-nav-toggle]"), menu = doc.getElementById("nav-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) { menu.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---- Year ------------------------------------------------------------ */
  var year = doc.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
