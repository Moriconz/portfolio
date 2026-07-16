/* ============================================================
   Riccardo Moricone — Portfolio JS
   Nav, scroll reveal, lightbox
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Navbar scroll state ---------- */
  var nav = document.querySelector(".nav");
  function onScroll() {
    if (!nav) return;
    if (window.scrollY > 30) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      document.body.classList.toggle("menu-open");
    });
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("menu-open"); });
    });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Stagger gallery items ---------- */
  document.querySelectorAll(".masonry").forEach(function (grid) {
    grid.querySelectorAll(".shot").forEach(function (shot, i) {
      shot.style.setProperty("--d", (i % 4) * 0.06 + "s");
    });
  });

  /* ---------- Lightbox ---------- */
  var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-full]"));
  if (!triggers.length) return;

  var lb = document.createElement("div");
  lb.className = "lb";
  lb.innerHTML =
    '<button class="lb-close" aria-label="Chiudi">&times;</button>' +
    '<button class="lb-nav prev" aria-label="Precedente">&#8249;</button>' +
    '<img alt="">' +
    '<button class="lb-nav next" aria-label="Successiva">&#8250;</button>' +
    '<div class="lb-counter"></div>';
  document.body.appendChild(lb);

  var lbImg = lb.querySelector("img");
  var counter = lb.querySelector(".lb-counter");
  var current = 0;
  var SLIDE_MS = 280;

  function show(i) {
    current = (i + triggers.length) % triggers.length;
    var el = triggers[current];
    lbImg.src = el.getAttribute("data-full");
    lbImg.alt = el.getAttribute("alt") || el.getAttribute("data-alt") || "";
    counter.textContent = (current + 1) + " / " + triggers.length;
    // preload neighbours
    [current + 1, current - 1].forEach(function (n) {
      var t = triggers[(n + triggers.length) % triggers.length];
      var pre = new Image(); pre.src = t.getAttribute("data-full");
    });
  }

  // Shared navigation animation for buttons, arrow keys and swipe alike: the
  // current photo slides out in the given direction, the next one slides in
  // from the opposite edge. dir: 1 = next (left), -1 = previous (right).
  // sliding guards against a rapid-fire second call (e.g. mashing the arrow
  // key) landing its setTimeout mid-way through the first and clobbering it.
  var sliding = false;
  function slide(dir) {
    if (sliding) return;
    sliding = true;
    lbImg.style.transition = "transform " + SLIDE_MS + "ms var(--ease), opacity " + SLIDE_MS + "ms var(--ease)";
    lbImg.style.transform = "translateX(" + dir * -70 + "px)";
    lbImg.style.opacity = "0";
    setTimeout(function () {
      show(current + dir);
      lbImg.style.transition = "none";
      lbImg.style.transform = "translateX(" + dir * 70 + "px)";
      lbImg.offsetHeight; // force reflow so the slide-in below actually animates
      lbImg.style.transition = "transform " + SLIDE_MS + "ms var(--ease), opacity " + SLIDE_MS + "ms var(--ease)";
      lbImg.style.transform = "translateX(0)";
      lbImg.style.opacity = "1";
      sliding = false;
    }, SLIDE_MS);
  }

  var OPEN_MS = 480, CLOSE_MS = 350; // CLOSE_MS matches .lb's own opacity transition in style.css

  // Opens with the clicked thumbnail visually growing into the full photo
  // (FLIP: measure the thumbnail's box, start the lightbox image transformed
  // to match it, then let it transition back to its natural centered size).
  // The end box is computed analytically from the *thumbnail's* own natural
  // size (same photo, same aspect ratio as the full image) rather than by
  // measuring the lightbox <img> after it loads — waiting for the full-res
  // image let the dark overlay fade in first and finish well before the
  // photo itself started moving, which is why the effect barely read as
  // "growing out of the grid": start and reveal now happen on the same
  // frame, so the two motions stay in sync.
  function open(i, sourceImg) {
    show(i);
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    if (!sourceImg || !sourceImg.naturalWidth) return;
    var startRect = sourceImg.getBoundingClientRect();
    var maxW = window.innerWidth * 0.92, maxH = window.innerHeight * 0.86;
    var scale = Math.min(maxW / sourceImg.naturalWidth, maxH / sourceImg.naturalHeight, 1);
    var endW = sourceImg.naturalWidth * scale, endH = sourceImg.naturalHeight * scale;
    var endLeft = (window.innerWidth - endW) / 2, endTop = (window.innerHeight - endH) / 2;
    var dx = (startRect.left + startRect.width / 2) - (endLeft + endW / 2);
    var dy = (startRect.top + startRect.height / 2) - (endTop + endH / 2);
    var sx = startRect.width / endW, sy = startRect.height / endH;
    lbImg.style.transition = "none";
    lbImg.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
    lbImg.style.opacity = "0.6";
    lbImg.offsetHeight; // force reflow before releasing the transition below
    // A single rAF isn't reliable here: the forced-reflow start state and this
    // callback's end state can both land in the same rendering opportunity,
    // so the browser paints only the end state and the "grow" never shows.
    // Nesting two rAFs guarantees a frame actually gets painted at the start
    // state before the transition to the end state is released.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        // Guards a rare but real race: if close() ran before this frame landed
        // (very fast tap, or a throttled/backgrounded tab delaying the frame),
        // applying the fly-in here would silently overwrite the close animation.
        if (!lb.classList.contains("open")) return;
        lbImg.style.transition = "transform " + OPEN_MS + "ms var(--ease), opacity " + (OPEN_MS * 0.7) + "ms var(--ease)";
        lbImg.style.transform = "";
        lbImg.style.opacity = "1";
      });
    });
  }

  function close() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    lbImg.style.transition = "transform " + CLOSE_MS + "ms var(--ease), opacity " + CLOSE_MS + "ms var(--ease)";
    lbImg.style.transform = "scale(0.88)";
    lbImg.style.opacity = "0";
    setTimeout(function () {
      lbImg.style.transition = "";
      lbImg.style.transform = "";
      lbImg.style.opacity = "";
    }, CLOSE_MS);
  }

  triggers.forEach(function (el, i) {
    el.addEventListener("click", function () { open(i, el.querySelector("img")); });
  });

  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".prev").addEventListener("click", function () { slide(-1); });
  lb.querySelector(".next").addEventListener("click", function () { slide(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });

  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") slide(1);
    else if (e.key === "ArrowLeft") slide(-1);
  });

  /* Swipe on touch — the photo follows the finger in real time, then either
     completes the slide transition (past the threshold) or snaps back.
     A horizontal drag starting anywhere in the lightbox (including near the
     screen edge) was also being read by the browser itself as its native
     swipe-back/forward gesture, closing the whole page instead of just
     changing photos. Once a drag is confirmed horizontal we preventDefault()
     on touchmove to claim the gesture for the lightbox — that requires a
     non-passive listener, since passive ones can't call preventDefault. A
     short axis-lock (skip until the finger has clearly moved one way or the
     other) keeps this from misfiring on an incidental vertical touch. */
  var dragging = false, dragStartX = 0, dragStartY = 0, dragX = 0, dragAxis = null;
  lb.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    dragging = true;
    dragAxis = null;
    dragStartX = e.touches[0].clientX;
    dragStartY = e.touches[0].clientY;
    lbImg.style.transition = "none";
  }, { passive: true });
  lb.addEventListener("touchmove", function (e) {
    if (!dragging) return;
    var x = e.touches[0].clientX, y = e.touches[0].clientY;
    if (!dragAxis) {
      if (Math.abs(x - dragStartX) < 8 && Math.abs(y - dragStartY) < 8) return;
      dragAxis = Math.abs(x - dragStartX) > Math.abs(y - dragStartY) ? "x" : "y";
    }
    if (dragAxis !== "x") return;
    e.preventDefault();
    dragX = x - dragStartX;
    lbImg.style.transform = "translateX(" + dragX + "px)";
    lbImg.style.opacity = String(Math.max(1 - Math.abs(dragX) / 400, 0.5));
  }, { passive: false });
  lb.addEventListener("touchend", function () {
    if (!dragging) return;
    dragging = false;
    var dx = dragAxis === "x" ? dragX : 0;
    dragX = 0; dragAxis = null;
    if (Math.abs(dx) > 60) {
      slide(dx < 0 ? 1 : -1);
    } else {
      lbImg.style.transition = "transform 0.25s var(--ease), opacity 0.25s var(--ease)";
      lbImg.style.transform = "translateX(0)";
      lbImg.style.opacity = "1";
    }
  }, { passive: true });

})();
