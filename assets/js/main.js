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

  /* ---------- Lightbox ----------
     Handles both photos ([data-full]) and videos ([data-video]) through the
     same open/slide/close machinery. `activeEl` points at whichever of the
     two content elements (lbImg or lbVideo) is currently the visible one;
     every animation function reads/writes through it instead of assuming
     an image, so a video gets the identical grow-in/slide/shrink-out
     treatment as a photo. Video playback itself stays deliberately plain
     (native controls, no WebGL water/tilt) — that effect is built for a
     still photo coming alive, not for something already moving. */
  var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-full], [data-video]"));
  if (!triggers.length) return;

  var lb = document.createElement("div");
  lb.className = "lb";
  lb.innerHTML =
    '<button class="lb-close" aria-label="Chiudi">&times;</button>' +
    '<button class="lb-nav prev" aria-label="Precedente">&#8249;</button>' +
    '<img alt="">' +
    '<video playsinline controls></video>' +
    '<button class="lb-nav next" aria-label="Successiva">&#8250;</button>' +
    '<div class="lb-counter"></div>';
  document.body.appendChild(lb);

  var lbImg = lb.querySelector("img");
  var lbVideo = lb.querySelector("video");
  var counter = lb.querySelector(".lb-counter");
  var current = 0;
  var activeEl = lbImg;
  var SLIDE_MS = 280;

  // Clears an element's animation-related inline styles once it's no longer
  // the visible one, so it starts clean the next time it becomes active.
  function resetEl(el) {
    el.style.transition = "";
    el.style.transform = "";
    el.style.opacity = "";
  }

  function show(i) {
    current = (i + triggers.length) % triggers.length;
    var el = triggers[current];
    var videoSrc = el.getAttribute("data-video");
    lbVideo.pause();
    if (videoSrc) {
      activeEl = lbVideo;
      resetEl(lbImg);
      lbImg.style.display = "none";
      lbVideo.style.display = "block"; // CSS defaults .lb video to display:none — clearing to "" would just fall back to that
      var poster = el.querySelector("img");
      if (poster) lbVideo.poster = poster.getAttribute("src");
      lbVideo.src = videoSrc;
      lbVideo.play().catch(function () {}); // a blocked autoplay here just leaves it paused on the poster, not an error
    } else {
      activeEl = lbImg;
      resetEl(lbVideo);
      lbVideo.style.display = "none";
      lbVideo.removeAttribute("src");
      lbVideo.load();
      lbImg.style.display = "";
      lbImg.src = el.getAttribute("data-full");
      lbImg.alt = el.getAttribute("alt") || el.getAttribute("data-alt") || "";
    }
    counter.textContent = (current + 1) + " / " + triggers.length;
    // Preload neighbouring photos only — a video plays fine loaded on demand,
    // and preloading a whole clip on the chance it's opened next isn't worth the data.
    [current + 1, current - 1].forEach(function (n) {
      var t = triggers[(n + triggers.length) % triggers.length];
      var full = t.getAttribute("data-full");
      if (full) { var pre = new Image(); pre.src = full; }
    });
  }

  // Shared navigation animation for buttons, arrow keys and swipe alike: the
  // current item slides out in the given direction, the next one slides in
  // from the opposite edge. dir: 1 = next (left), -1 = previous (right).
  // sliding guards against a rapid-fire second call (e.g. mashing the arrow
  // key) landing its setTimeout mid-way through the first and clobbering it.
  var sliding = false;
  function slide(dir) {
    if (sliding) return;
    sliding = true;
    var outEl = activeEl;
    outEl.style.transition = "transform " + SLIDE_MS + "ms var(--ease), opacity " + SLIDE_MS + "ms var(--ease)";
    outEl.style.transform = "translateX(" + dir * -70 + "px)";
    outEl.style.opacity = "0";
    setTimeout(function () {
      resetEl(outEl);
      show(current + dir);
      var inEl = activeEl;
      inEl.style.transition = "none";
      inEl.style.transform = "translateX(" + dir * 70 + "px)";
      inEl.offsetHeight; // force reflow so the slide-in below actually animates
      inEl.style.transition = "transform " + SLIDE_MS + "ms var(--ease), opacity " + SLIDE_MS + "ms var(--ease)";
      inEl.style.transform = "translateX(0)";
      inEl.style.opacity = "1";
      sliding = false;
    }, SLIDE_MS);
  }

  var OPEN_MS = 480, CLOSE_MS = 350; // CLOSE_MS matches .lb's own opacity transition in style.css

  // Opens with the clicked thumbnail visually growing into the full photo/video
  // (FLIP: measure the thumbnail's box, start the lightbox element transformed
  // to match it, then let it transition back to its natural centered size).
  // The end box is computed analytically from the *thumbnail's* own natural
  // size (same aspect ratio as the full image, or as the video its poster
  // represents) rather than by measuring the lightbox element after it loads
  // — waiting for the full-res image/video let the dark overlay fade in first
  // and finish well before the content itself started moving, which is why
  // the effect barely read as "growing out of the grid": start and reveal
  // now happen on the same frame, so the two motions stay in sync.
  function open(i, sourceImg) {
    show(i);
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    if (!sourceImg || !sourceImg.naturalWidth) return;
    var el = activeEl;
    var startRect = sourceImg.getBoundingClientRect();
    var maxW = window.innerWidth * 0.92, maxH = window.innerHeight * 0.86;
    var scale = Math.min(maxW / sourceImg.naturalWidth, maxH / sourceImg.naturalHeight, 1);
    var endW = sourceImg.naturalWidth * scale, endH = sourceImg.naturalHeight * scale;
    var endLeft = (window.innerWidth - endW) / 2, endTop = (window.innerHeight - endH) / 2;
    var dx = (startRect.left + startRect.width / 2) - (endLeft + endW / 2);
    var dy = (startRect.top + startRect.height / 2) - (endTop + endH / 2);
    var sx = startRect.width / endW, sy = startRect.height / endH;
    el.style.transition = "none";
    el.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
    el.style.opacity = "0.6";
    el.offsetHeight; // force reflow before releasing the transition below
    // A single rAF isn't reliable here: the forced-reflow start state and this
    // callback's end state can both land in the same rendering opportunity,
    // so the browser paints only the end state and the "grow" never shows.
    // Nesting two rAFs guarantees a frame actually gets painted at the start
    // state before the transition to the end state is released.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        // Guards a rare but real race: if close() (or another open) ran before
        // this frame landed — very fast tap, or a throttled/backgrounded tab
        // delaying the frame — applying the fly-in here would silently
        // overwrite whatever state should actually be showing.
        if (!lb.classList.contains("open") || activeEl !== el) return;
        el.style.transition = "transform " + OPEN_MS + "ms var(--ease), opacity " + (OPEN_MS * 0.7) + "ms var(--ease)";
        el.style.transform = "";
        el.style.opacity = "1";
      });
    });
  }

  function close() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    lbVideo.pause();
    var el = activeEl;
    el.style.transition = "transform " + CLOSE_MS + "ms var(--ease), opacity " + CLOSE_MS + "ms var(--ease)";
    el.style.transform = "scale(0.88)";
    el.style.opacity = "0";
    setTimeout(function () { resetEl(el); }, CLOSE_MS);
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

  /* Swipe on touch — the item follows the finger in real time, then either
     completes the slide transition (past the threshold) or snaps back.
     A horizontal drag starting anywhere in the lightbox (including near the
     screen edge) was also being read by the browser itself as its native
     swipe-back/forward gesture, closing the whole page instead of just
     changing photos. Once a drag is confirmed horizontal we preventDefault()
     on touchmove to claim the gesture for the lightbox — that requires a
     non-passive listener, since passive ones can't call preventDefault. A
     short axis-lock (skip until the finger has clearly moved one way or the
     other) keeps this from misfiring on an incidental vertical touch.
     Skipped entirely while a video is active: its native controls (seek bar,
     volume) need the touch surface for themselves, and swiping over them to
     navigate would fight with scrubbing/dragging the video's own UI. */
  var dragging = false, dragStartX = 0, dragStartY = 0, dragX = 0, dragAxis = null;
  lb.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1 || activeEl === lbVideo) return;
    dragging = true;
    dragAxis = null;
    dragStartX = e.touches[0].clientX;
    dragStartY = e.touches[0].clientY;
    activeEl.style.transition = "none";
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
    activeEl.style.transform = "translateX(" + dragX + "px)";
    activeEl.style.opacity = String(Math.max(1 - Math.abs(dragX) / 400, 0.5));
  }, { passive: false });
  lb.addEventListener("touchend", function () {
    if (!dragging) return;
    dragging = false;
    var dx = dragAxis === "x" ? dragX : 0;
    dragX = 0; dragAxis = null;
    if (Math.abs(dx) > 60) {
      slide(dx < 0 ? 1 : -1);
    } else {
      activeEl.style.transition = "transform 0.25s var(--ease), opacity 0.25s var(--ease)";
      activeEl.style.transform = "translateX(0)";
      activeEl.style.opacity = "1";
    }
  }, { passive: true });

})();
