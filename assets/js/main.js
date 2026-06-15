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
  function open(i) { show(i); lb.classList.add("open"); document.body.style.overflow = "hidden"; }
  function close() { lb.classList.remove("open"); document.body.style.overflow = ""; }

  triggers.forEach(function (el, i) {
    el.addEventListener("click", function () { open(i); });
  });

  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".prev").addEventListener("click", function () { show(current - 1); });
  lb.querySelector(".next").addEventListener("click", function () { show(current + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });

  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
  });

  /* swipe on touch */
  var x0 = null;
  lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    x0 = null;
  }, { passive: true });

})();
