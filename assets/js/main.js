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
  function slide(dir) {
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
    }, SLIDE_MS);
  }

  // Opens with the clicked thumbnail visually growing into the full photo
  // (FLIP: measure the thumbnail's box, start the lightbox image transformed
  // to match it, then let it transition back to its natural centered size).
  function open(i, sourceImg) {
    show(i);
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    if (!sourceImg) return;
    var startRect = sourceImg.getBoundingClientRect();
    var ready = lbImg.complete ? Promise.resolve() : new Promise(function (res) { lbImg.onload = res; });
    ready.then(function () {
      requestAnimationFrame(function () {
        var endRect = lbImg.getBoundingClientRect();
        var dx = (startRect.left + startRect.width / 2) - (endRect.left + endRect.width / 2);
        var dy = (startRect.top + startRect.height / 2) - (endRect.top + endRect.height / 2);
        var sx = startRect.width / endRect.width, sy = startRect.height / endRect.height;
        lbImg.style.transition = "none";
        lbImg.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
        lbImg.style.opacity = "0.5";
        lbImg.offsetHeight;
        lbImg.style.transition = "transform 0.45s var(--ease), opacity 0.3s var(--ease)";
        lbImg.style.transform = "";
        lbImg.style.opacity = "1";
      });
    });
  }

  function close() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    lbImg.style.transition = "";
    lbImg.style.transform = "";
    lbImg.style.opacity = "";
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
     completes the slide transition (past the threshold) or snaps back. */
  var dragging = false, dragStartX = 0, dragX = 0;
  lb.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    dragging = true;
    dragStartX = e.touches[0].clientX;
    lbImg.style.transition = "none";
  }, { passive: true });
  lb.addEventListener("touchmove", function (e) {
    if (!dragging) return;
    dragX = e.touches[0].clientX - dragStartX;
    lbImg.style.transform = "translateX(" + dragX + "px)";
    lbImg.style.opacity = String(Math.max(1 - Math.abs(dragX) / 400, 0.5));
  }, { passive: true });
  lb.addEventListener("touchend", function () {
    if (!dragging) return;
    dragging = false;
    var dx = dragX; dragX = 0;
    if (Math.abs(dx) > 60) {
      slide(dx < 0 ? 1 : -1);
    } else {
      lbImg.style.transition = "transform 0.25s var(--ease), opacity 0.25s var(--ease)";
      lbImg.style.transform = "translateX(0)";
      lbImg.style.opacity = "1";
    }
  }, { passive: true });

})();
