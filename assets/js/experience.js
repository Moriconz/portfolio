/* ============================================================
   Riccardo Moricone — Scroll Experience
   Lenis smooth scroll (desktop only) + GSAP ScrollTrigger 3D
   gallery reveals + boudoir gate + custom cursor.
   Degrades to native scroll + simple reveals on touch / reduced-motion.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pointerFine = window.matchMedia("(pointer: fine)").matches;

  init().catch(function (e) { console.error("[experience]", e); });

  async function init() {
    var gsapMod = await import("https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm");
    var stMod = await import("https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger/+esm");
    var gsap = gsapMod.gsap || gsapMod.default || gsapMod;
    var ScrollTrigger = stMod.ScrollTrigger || stMod.default;
    gsap.registerPlugin(ScrollTrigger);

    if (!reduceMotion && pointerFine) {
      try {
        var LenisMod = await import("https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.mjs");
        var Lenis = LenisMod.default || LenisMod;
        var lenis = new Lenis({ duration: 1.05, smoothWheel: true });
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
        window.__lenis = lenis;
      } catch (e) { /* native scroll fallback */ }
    }

    setupNav(gsap);
    setupGalleries(gsap, ScrollTrigger);
    setupBoudoirGate(gsap, ScrollTrigger);
    if (pointerFine && !reduceMotion) { setupCursor(); setupNavPreview(); }

    // Lenis takes over the scrollbar on init; the browser's native jump to
    // a URL hash on load can happen before or get overridden, so redo it here.
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) {
        requestAnimationFrame(function () {
          if (window.__lenis) window.__lenis.scrollTo(target, { immediate: true });
          else target.scrollIntoView();
        });
      }
    }
  }

  /* ---------- Nav: smooth anchor scroll + active link ---------- */
  function setupNav(gsap) {
    var links = document.querySelectorAll('.nav-links a[href^="#"], .nav-links a[href^="index.html#"]');
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        var hash = a.getAttribute("href").split("#")[1];
        var target = hash && document.getElementById(hash);
        if (!target) return;
        e.preventDefault();
        document.body.classList.remove("menu-open");
        // A click-triggered scroll never fires mouseleave, so the hover preview would stay stuck open.
        var preview = document.querySelector(".nav-preview");
        if (preview) preview.classList.remove("show");
        if (window.__lenis) window.__lenis.scrollTo(target, { offset: -20, duration: 1.2 });
        else target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    var sections = document.querySelectorAll("main section[id]");
    if (!sections.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href").indexOf("#" + entry.target.id) !== -1);
        });
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- 3D galleries ---------- */
  function setupGalleries(gsap, ScrollTrigger) {
    var sections = document.querySelectorAll(".g3d:not([data-gated])");
    sections.forEach(function (s) { mountGallery(s, gsap, ScrollTrigger); });
    // expose for the gate to call after unlock
    window.__mountGallery = function (s) { mountGallery(s, gsap, ScrollTrigger); };
  }

  function mountGallery(section, gsap, ScrollTrigger) {
    if (section.__mounted) return;
    section.__mounted = true;

    var head = section.querySelector(".g3d-head");
    if (head) {
      gsap.utils.toArray(head.querySelectorAll(".eyebrow")).forEach(function (el) {
        gsap.from(el, { opacity: 0, y: 20, duration: 0.7, ease: "power2.out",
          scrollTrigger: { trigger: head, start: "top 88%", once: true } });
      });
      var h2 = head.querySelector("h2");
      if (h2) {
        var inner = wrapMask(h2);
        // Single target, plain pixel y, no stagger — deliberately as simple as the
        // eyebrow tween above. A per-character split+stagger version was tried here
        // first but proved to sometimes stall mid-tween (GSAP tween left parked at
        // its "from" state); this simpler shape has shown no such issue.
        gsap.from(inner, { y: "110%", duration: 0.8, ease: "power3.out",
          scrollTrigger: { trigger: head, start: "top 88%", once: true } });
        // Safety net regardless: never let a heading depend on a tween completing.
        setTimeout(function () { inner.style.transform = "none"; }, 2500);
      }
    }

    // Plain responsive grid everywhere — no pin, no horizontal scroll-jacking.
    // gallery-webgl.js (now active on every device, not just desktop) draws
    // each photo as a real 3D plane over this grid and hides the flat <img>;
    // the real depth/tilt is entirely its job. This entrance is deliberately
    // a flat opacity+y fade (no rotateY/scale/perspective): a second CSS 3D
    // transform system fighting the WebGL layer's per-frame layout reads on
    // the same elements was the actual cause of the scroll stutter reported
    // on Safari, not just extra cost — a plain fade is what's briefly visible
    // before WebGL's first frame lands, and the permanent fallback when it
    // can't run at all (reduced-motion, save-data, WebGL failure).
    section.querySelectorAll(".g3d-item").forEach(function (item) {
      gsap.fromTo(item,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, ease: "none",
          scrollTrigger: { trigger: item, start: "top 94%", end: "top 65%", scrub: 0.4 } }
      );
    });
  }

  /* ---------- Wrap heading text in a masked, animatable inner span ---------- */
  function wrapMask(el) {
    var text = el.textContent;
    el.setAttribute("aria-label", text);
    el.classList.add("head-mask");
    var inner = document.createElement("span");
    inner.className = "head-mask-inner";
    inner.setAttribute("aria-hidden", "true");
    inner.textContent = text;
    el.textContent = "";
    el.appendChild(inner);
    return inner;
  }

  /* ---------- Boudoir content gate ---------- */
  function setupBoudoirGate(gsap, ScrollTrigger) {
    var section = document.querySelector(".g3d[data-gated]");
    if (!section) return;
    var btn = section.querySelector(".gate-enter");
    if (!btn) return;

    if (sessionStorage.getItem("rmf-boudoir-ok") === "1") unlock();

    btn.addEventListener("click", function () {
      sessionStorage.setItem("rmf-boudoir-ok", "1");
      unlock();
    });

    function unlock() {
      if (section.classList.contains("unlocked")) return;
      section.classList.add("unlocked");
      section.removeAttribute("data-gated");
      window.__mountGallery(section);
      requestAnimationFrame(function () { ScrollTrigger.refresh(); });
    }
  }

  /* ---------- Nav hover preview (desktop only) ---------- */
  function setupNavPreview() {
    var links = document.querySelectorAll(".nav-links a[data-preview]");
    if (!links.length) return;
    var preview = document.createElement("div");
    preview.className = "nav-preview";
    var img = document.createElement("img");
    preview.appendChild(img);
    document.body.appendChild(preview);
    var active = false;
    window.addEventListener("pointermove", function (e) {
      if (!active) return;
      preview.style.left = e.clientX + "px";
      preview.style.top = e.clientY + "px";
    }, { passive: true });
    links.forEach(function (a) {
      a.addEventListener("mouseenter", function () {
        img.src = a.getAttribute("data-preview");
        preview.classList.add("show");
        active = true;
      });
      a.addEventListener("mouseleave", function () {
        preview.classList.remove("show");
        active = false;
      });
    });
  }

  /* ---------- Custom cursor (desktop only) ---------- */
  function setupCursor() {
    var dot = document.createElement("div");
    dot.className = "cursor-dot";
    document.body.appendChild(dot);
    var x = 0, y = 0, tx = 0, ty = 0;
    window.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    // Delegated (not bound once at setup) so it also covers elements added later, like the lightbox controls.
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest("a, button, .g3d-item")) dot.classList.add("hover");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest("a, button, .g3d-item")) dot.classList.remove("hover");
    });
    (function raf() {
      x += (tx - x) * 0.18; y += (ty - y) * 0.18;
      dot.style.transform = "translate(" + x + "px," + y + "px)";
      requestAnimationFrame(raf);
    })();
  }
})();
