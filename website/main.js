/* Pavitra OS — editorial papercut. Minimal progressive enhancement:
 * copy-to-clipboard, mobile nav, current year, and a subtle paper-depth
 * tilt on the seal. Everything works without JS; nothing is hidden by it. */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Copy build command -------------------------------------------------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function () {
        var label = btn.getAttribute("data-label") || btn.textContent;
        btn.textContent = "copied";
        btn.classList.add("is-copied");
        setTimeout(function () { btn.textContent = label; btn.classList.remove("is-copied"); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var t = document.createElement("textarea");
        t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(t); done();
      }
    });
  });

  /* Mobile nav ---------------------------------------------------------- */
  var toggle = document.querySelector("[data-nav-toggle]");
  var menu = document.getElementById("nav-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) { menu.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }

  /* Year ---------------------------------------------------------------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* Paper-depth tilt on the seal --------------------------------------- */
  var tilt = document.querySelector("[data-tilt]");
  if (tilt && !reduce && matchMedia("(pointer: fine)").matches) {
    var medal = tilt.querySelector(".medallion");
    var raf = 0, tx = 0, ty = 0;
    tilt.addEventListener("pointermove", function (e) {
      var r = tilt.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;   // -1..1
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    tilt.addEventListener("pointerleave", function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(apply); });
    function apply() {
      raf = 0;
      medal.style.transform = "rotateY(" + (tx * 6).toFixed(2) + "deg) rotateX(" + (-ty * 6).toFixed(2) + "deg)";
    }
  }
})();
