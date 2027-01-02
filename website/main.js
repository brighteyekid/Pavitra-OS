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

  /* ---- App Runner (interactive compatibility demo) -------------------- */
  (function () {
    var list = doc.querySelector(".runner-list");
    var pre = doc.querySelector("[data-runner-pre]");
    var statusEl = doc.querySelector("[data-runner-status]");
    if (!list || !pre) return;
    // [class, text] per line; class p=prompt, d=detail, ok=success
    var SEQ = {
      win: [["p", "$ open app.exe"], ["d", "  detect  PE32 executable · MS Windows"], ["d", "  route   Wine compatibility layer"], ["d", "  exec    wine app.exe"], ["ok", "  \u25B8 app.exe running"]],
      android: [["p", "$ open game.apk"], ["d", "  detect  Android package · APK"], ["d", "  route   Waydroid container"], ["d", "  exec    waydroid app launch game"], ["ok", "  \u25B8 game running"]],
      linux: [["p", "$ open ./tool"], ["d", "  detect  ELF 64-bit LSB executable"], ["d", "  route   native exec"], ["d", "  exec    ./tool"], ["ok", "  \u25B8 tool running"]],
      deb: [["p", "$ open pkg.deb"], ["d", "  detect  Debian binary package"], ["d", "  route   gdebi installer"], ["d", "  exec    gdebi-gtk pkg.deb"], ["ok", "  \u25B8 pkg installed"]]
    };
    var tabs = [].slice.call(list.querySelectorAll(".layer"));
    var timer = null;
    function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
    function lineSpan(l) { return '<span class="' + l[0] + '">' + esc(l[1]) + "</span>"; }
    function setStatus(running) {
      if (!statusEl) return;
      statusEl.textContent = running ? "● running" : "● ready";
      statusEl.classList.toggle("is-run", running);
    }
    function render(key, animate) {
      var seq = SEQ[key]; if (!seq) return;
      if (timer) { clearTimeout(timer); timer = null; }
      if (!animate) { pre.innerHTML = seq.map(lineSpan).join("\n"); setStatus(true); return; }
      setStatus(false);
      var i = 0, cur = '<span class="runner-cur"></span>';
      (function step() {
        pre.innerHTML = seq.slice(0, i + 1).map(lineSpan).join("\n") + (i < seq.length - 1 ? "\n" + cur : "");
        if (i >= seq.length - 1) { setStatus(true); return; }
        i++; timer = setTimeout(step, seq[i - 1][0] === "p" ? 260 : 300);
      })();
    }
    function select(tab, animate) {
      tabs.forEach(function (t) { t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
      render(tab.getAttribute("data-layer"), animate);
    }
    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () { select(tab, !reduce); });
      tab.addEventListener("keydown", function (e) {
        var n = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
        if (!n) return;
        e.preventDefault();
        var next = tabs[(idx + n + tabs.length) % tabs.length];
        next.focus(); select(next, !reduce);
      });
    });
    render("win", false); // pre-fill first layer's end state, no motion on load
  })();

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
