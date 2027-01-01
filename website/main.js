/* =============================================================================
 * Pavitra OS — site interactions
 * Zero dependencies. The hero is a real-time 3D ASCII torus rendered to canvas.
 * ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------------------
   * 3D ASCII torus. Classic donut math (rotate a torus in 3D, project to 2D,
   * shade each surface point by its normal against a light, map luminance to an
   * ASCII ramp) painted into a <canvas> as coloured monospace glyphs.
   * ------------------------------------------------------------------------ */
  function AsciiTorus(canvas) {
    var RAMP = ".,-~:;=!*#$@";            // dim -> bright
    var COLORS = [
      "#0c3b38", "#115e58", "#0f766e", "#14857b",
      "#17a394", "#1fb8a6", "#2dd4bf", "#4fe0cf",
      "#6ee7d8", "#8ff0e3", "#b4f7ee", "#d7fdf8"
    ];
    var ctx = canvas.getContext("2d", { alpha: true });
    var A = 0, B = 0;                      // rotation angles
    var cols = 0, rows = 0, cell = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var px = 0, py = 0;                    // pointer parallax (-1..1)
    var running = false, rafId = 0, last = 0;

    function layout() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      // Target px per column. The canvas is small (it sits in the eye's iris),
      // so keep it dense enough to read as a torus.
      var target = w < 150 ? 5.2 : w < 260 ? 5.8 : 6.6;
      cols = Math.max(24, Math.floor(w / target));
      cell = w / cols;
      rows = Math.max(16, Math.floor(h / cell));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = Math.round(cell * 1.35) + "px ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace";
    }

    function frame() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || !cols) return;
      ctx.clearRect(0, 0, w, h);

      var out = new Int8Array(cols * rows);        // luminance index +1, 0 = empty
      var zbuf = new Float32Array(cols * rows);

      // Torus geometry + projection constants. Scale to the row count (height)
      // so the donut stays round and vertically centred on wide terminals.
      var R1 = 1, R2 = 2, K2 = 5;
      var K1 = rows * 0.62;
      var cA = Math.cos(A + py * 0.6), sA = Math.sin(A + py * 0.6);
      var cB = Math.cos(B + px * 0.6), sB = Math.sin(B + px * 0.6);

      for (var theta = 0; theta < 6.283; theta += 0.10) {
        var ct = Math.cos(theta), st = Math.sin(theta);
        for (var phi = 0; phi < 6.283; phi += 0.025) {
          var cp = Math.cos(phi), sp = Math.sin(phi);
          var ox = R2 + R1 * ct, oy = R1 * st;
          var x = ox * (cB * cp + sA * sB * sp) - oy * cA * sB;
          var y = ox * (sB * cp - sA * cB * sp) + oy * cA * cB;
          var z = K2 + cA * ox * sp + oy * sA;
          var ooz = 1 / z;
          var xp = Math.floor(cols / 2 + K1 * ooz * x);
          var yp = Math.floor(rows / 2 - K1 * ooz * y);
          if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;
          var L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
          if (L > 0) {
            var idx = yp * cols + xp;
            if (ooz > zbuf[idx]) {
              zbuf[idx] = ooz;
              out[idx] = Math.min(11, Math.floor(L * 8)) + 1;
            }
          }
        }
      }

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var v = out[r * cols + c];
          if (!v) continue;
          ctx.fillStyle = COLORS[v - 1];
          ctx.fillText(RAMP[v - 1], c * cell + cell / 2, r * cell + cell / 2);
        }
      }
    }

    function loop(t) {
      if (!running) return;
      rafId = requestAnimationFrame(loop);
      if (t - last < 33) return;          // ~30fps, gentle on battery
      last = t;
      A += 0.035;
      B += 0.017;
      frame();
    }

    function start() {
      if (running) return;
      running = true;
      last = 0;
      rafId = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    }

    // Pointer parallax (desktop only; pointer: fine).
    if (window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("mousemove", function (e) {
        px = (e.clientX / window.innerWidth) * 2 - 1;
        py = (e.clientY / window.innerHeight) * 2 - 1;
      }, { passive: true });
    }

    var ro = new ResizeObserver(function () { layout(); frame(); });
    ro.observe(canvas);

    // Pause when off-screen or tab hidden.
    var io = new IntersectionObserver(function (entries) {
      if (reduceMotion) return;
      if (entries[0].isIntersecting) start(); else stop();
    }, { threshold: 0.05 });
    io.observe(canvas);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else if (!reduceMotion) start();
    });

    layout();
    frame();                              // always paint one static frame
    if (!reduceMotion) start();
  }

  /* ---------------------------------------------------------------------------
   * Copy-to-clipboard for command blocks.
   * ------------------------------------------------------------------------ */
  function wireCopy() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        var done = function () {
          var old = btn.getAttribute("data-label") || btn.textContent;
          btn.textContent = "copied \u2713";
          btn.classList.add("is-copied");
          setTimeout(function () { btn.textContent = old; btn.classList.remove("is-copied"); }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); } catch (e) {}
          document.body.removeChild(ta); done();
        }
      });
    });
  }

  /* ---------------------------------------------------------------------------
   * Mobile nav toggle.
   * ------------------------------------------------------------------------ */
  function wireNav() {
    var btn = document.querySelector("[data-nav-toggle]");
    var menu = document.getElementById("nav-menu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    Array.prototype.forEach.call(menu.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function init() {
    var canvas = document.getElementById("ascii");
    if (canvas) { try { new AsciiTorus(canvas); } catch (e) { /* no-op */ } }
    wireCopy();
    wireNav();
    var y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
