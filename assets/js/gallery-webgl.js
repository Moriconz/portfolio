/* ============================================================
   Riccardo Moricone — Gallery WebGL
   One shared perspective camera/scene for the whole page. Every gallery
   photo is a real 3D plane positioned to match its DOM box (not a CSS
   transform approximation) — the mouse tilts the plane you're over AND
   subtly parallaxes the whole scene, so it reads as one coherent 3D space
   rather than isolated hover effects.
   Progressive enhancement over the flat DOM grid: images stay the real
   click/keyboard/screen-reader target; the canvas only fades in on top
   after a first successful frame. Runs on every device — pointer-fine
   (mouse) gets hover-tilt + cursor ripple; touch gets tap ripple and a
   scroll-proximity "focus" instead of hover, so the water/color reveal
   reads the same everywhere without needing a mouse.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pointerFine = window.matchMedia("(pointer: fine)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduceMotion || saveData) return;

  // Video tiles (.is-video) opt out: the water/tilt effect is built for a
  // still photo coming alive under the cursor, not for something already
  // moving — they get a plain poster + play badge instead (see style.css).
  var items = Array.prototype.slice.call(document.querySelectorAll(".g3d-item:not(.is-video)"));
  if (!items.length) return;

  init().catch(function (e) { console.error("[gallery-webgl]", e); });

  async function init() {
    var ogl = await import("https://cdn.jsdelivr.net/npm/ogl@1.0.11/src/index.js");
    var Renderer = ogl.Renderer, Camera = ogl.Camera, Transform = ogl.Transform,
      Program = ogl.Program, Mesh = ogl.Mesh, Plane = ogl.Plane, Texture = ogl.Texture;

    // Fragment cost scales with pixel count (~dpr²) — mobile GPUs get a much
    // lower render resolution so the same shader stays cheap everywhere.
    var renderer = new Renderer({ alpha: true, dpr: Math.min(window.devicePixelRatio || 1, pointerFine ? 2 : 1.3) });
    var gl = renderer.gl;
    gl.canvas.className = "gallery-gl-canvas";
    document.body.appendChild(gl.canvas);

    var camera = new Camera(gl, { fov: 35, near: 1, far: 3000 });
    camera.position.set(0, 0, 600);
    var baseCamRotX = 0, baseCamRotY = 0, camTiltX = 0, camTiltY = 0;

    var scene = new Transform();
    var geometry = new Plane(gl);

    var planes = items.map(function (item) {
      var img = item.querySelector("img");
      var texture = new Texture(gl, { generateMipmaps: false });

      var program = new Program(gl, {
        vertex: VERT, fragment: FRAG, transparent: true,
        uniforms: {
          tMap: { value: texture },
          uImgRes: { value: [img.naturalWidth || 1, img.naturalHeight || 1] },
          uBoxRes: { value: [1, 1] },
          uHover: { value: 0 },
          uReveal: { value: 0 },
          uTime: { value: 0 },
          uMouseUV: { value: [0.5, 0.5] },
          uClickTime: { value: -999 },
          uClickUV: { value: [0.5, 0.5] },
          uActive: { value: 0 },
        },
      });

      function setImage() { texture.image = img; program.uniforms.uImgRes.value = [img.naturalWidth, img.naturalHeight]; }
      if (img.complete && img.naturalWidth) setImage();
      else img.addEventListener("load", setImage, { once: true });

      var mesh = new Mesh(gl, { geometry: geometry, program: program });
      mesh.setParent(scene);
      // Persistent, mutated-in-place — a new array literal here every frame
      // (there used to be one, in layout()) is enough allocation churn across
      // 20 planes at 60fps to cause visible GC-pause stutter.
      var boxRes = [1, 1];
      program.uniforms.uBoxRes.value = boxRes;
      return { item: item, mesh: mesh, program: program, rect: null, boxRes: boxRes,
        hover: 0, tiltX: 0, tiltY: 0, targetTiltX: 0, targetTiltY: 0, reveal: 0,
        mouseUV: [0.5, 0.5] };
    });

    var pxToWorld = 1;
    function resize() {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.perspective({ aspect: window.innerWidth / window.innerHeight });
      var fovRad = (camera.fov * Math.PI) / 180;
      pxToWorld = (2 * Math.tan(fovRad / 2) * camera.position.z) / window.innerHeight;
    }
    window.addEventListener("resize", resize, { passive: true });
    resize();

    function layout() {
      var vw = window.innerWidth, vh = window.innerHeight;
      planes.forEach(function (p) {
        var r = p.item.getBoundingClientRect();
        p.rect = r;
        p.mesh.position.set((r.left + r.width / 2 - vw / 2) * pxToWorld, -(r.top + r.height / 2 - vh / 2) * pxToWorld, 0);
        p.mesh.scale.set(Math.max(r.width, 1) * pxToWorld, Math.max(r.height, 1) * pxToWorld, 1);
        p.boxRes[0] = r.width || 1;
        p.boxRes[1] = r.height || 1;
      });
    }

    var mouseX = 0, mouseY = 0, hovered = null;
    // Mouse-follow tilt/ripple only makes sense with a persistent pointer
    // position — touch gets an equivalent "focus" driver from scroll
    // proximity instead (see tick()), so this stays pointer-fine only.
    if (pointerFine) {
      window.addEventListener("pointermove", function (e) {
        mouseX = e.clientX / window.innerWidth - 0.5;
        mouseY = e.clientY / window.innerHeight - 0.5;
        hovered = null;
        for (var i = 0; i < planes.length; i++) {
          var r = planes[i].rect;
          if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
            hovered = planes[i];
            var lu = (e.clientX - r.left) / r.width, lv = (e.clientY - r.top) / r.height;
            hovered.targetTiltX = lv - 0.5;
            hovered.targetTiltY = lu - 0.5;
            hovered.mouseUV[0] = lu;
            hovered.mouseUV[1] = 1 - lv;
            break;
          }
        }
      }, { passive: true });
    }

    // "Drop in water": the clicked photo gets the ripple centered where you
    // clicked; nearby photos get the same ripple with a short delay scaled
    // by screen distance, so it visibly spreads across the grid like a
    // stone breaking the surface rather than staying on one tile.
    window.addEventListener("pointerdown", function (e) {
      var clicked = null, r;
      for (var i = 0; i < planes.length; i++) {
        r = planes[i].rect;
        if (r && r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { clicked = planes[i]; break; }
      }
      if (!clicked) return;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var now = clock;
      planes.forEach(function (p) {
        if (!p.rect || !p.rect.width) return;
        if (p === clicked) {
          p.program.uniforms.uClickUV.value = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
          p.program.uniforms.uClickTime.value = now;
        } else {
          var pcx = p.rect.left + p.rect.width / 2, pcy = p.rect.top + p.rect.height / 2;
          var dist = Math.hypot(pcx - cx, pcy - cy);
          if (dist > window.innerWidth * 0.9) return; // pond has an edge
          p.program.uniforms.uClickUV.value = [0.5, 0.5];
          p.program.uniforms.uClickTime.value = now + dist * 0.0016;
        }
      });
    }, { passive: true });

    // The lightbox (main.js) opens on the same click and would otherwise cover
    // the ripple before it's even seen. Hold the click one beat — long enough
    // to feel the "drop" — then let an equivalent click through untouched.
    var releasing = false;
    document.addEventListener("click", function (e) {
      if (releasing) { releasing = false; return; }
      var figure = e.target.closest(".g3d-item");
      if (!figure || !planes.some(function (p) { return p.item === figure; })) return;
      e.stopPropagation();
      e.preventDefault();
      setTimeout(function () {
        releasing = true;
        figure.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      }, 300);
    }, true);

    var visible = true;
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; },
      { threshold: 0 }).observe(document.body);

    var raf, ready = false, clock = 0, lastT = null;
    function tick(t) {
      raf = requestAnimationFrame(tick);
      if (document.hidden || !visible) return;
      if (lastT === null) lastT = t;
      clock += Math.min(t - lastT, 100) * 0.001;
      lastT = t;

      layout();

      camTiltX += (-mouseY * 0.05 - camTiltX) * 0.06;
      camTiltY += (mouseX * 0.06 - camTiltY) * 0.06;
      camera.rotation.x = baseCamRotX + camTiltX;
      camera.rotation.y = baseCamRotY + camTiltY;

      var vh = window.innerHeight;
      planes.forEach(function (p) {
        var hidden = !p.rect || !p.rect.width;
        var hoverTarget;
        if (pointerFine) {
          var isHovered = p === hovered;
          hoverTarget = isHovered ? 1 : 0;
          var tx = isHovered ? p.targetTiltX : 0;
          var ty = isHovered ? p.targetTiltY : 0;
          p.tiltX += (tx - p.tiltX) * 0.14;
          p.tiltY += (ty - p.tiltY) * 0.14;
          p.mesh.rotation.x = -p.tiltX * 0.6;
          p.mesh.rotation.y = p.tiltY * 0.6;
        } else {
          // No mouse to hover with — the photo nearest the viewport center
          // "comes alive" (color + ambient water) as it takes center stage
          // while scrolling, so the water/color reveal reads the same as
          // desktop's hover without needing a pointer.
          var centerDist = hidden ? 1 : Math.abs(p.rect.top + p.rect.height / 2 - vh / 2) / (vh * 0.55);
          hoverTarget = hidden ? 0 : Math.max(1 - centerDist, 0);
          p.mouseUV[0] = 0.5; p.mouseUV[1] = 0.5;
        }
        p.hover += (hoverTarget - p.hover) * 0.1;
        p.program.uniforms.uHover.value = p.hover;
        p.program.uniforms.uTime.value = clock;
        p.program.uniforms.uMouseUV.value = p.mouseUV;
        // Uniform (not per-fragment) branch — cheap on the GPU. Most of the
        // ~20 photos are idle at any moment, so most draw calls skip the
        // shader's 3-tap chromatic-fringe sampling entirely.
        var clickActive = clock - p.program.uniforms.uClickTime.value < 1.4;
        p.program.uniforms.uActive.value = (p.hover > 0.02 || clickActive) ? 1 : 0;

        // Boudoir's items sit display:none until the gate unlocks — their rect
        // collapses to 0, which would otherwise read as "already scrolled past".
        var reveal = hidden ? 0 : Math.min(Math.max((vh * 0.96 - p.rect.top) / (vh * 0.5), 0), 1);
        p.reveal += (reveal - p.reveal) * 0.1;
        p.program.uniforms.uReveal.value = p.reveal;
        p.mesh.position.z = (1 - p.reveal) * -80;
      });

      renderer.render({ scene: scene, camera: camera });
      if (!ready) {
        ready = true;
        gl.canvas.classList.add("show");
        document.body.classList.add("gallery-gl-ready");
      }
    }
    raf = requestAnimationFrame(tick);
  }

  var VERT = "attribute vec3 position;attribute vec2 uv;" +
    "uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;" +
    "varying vec2 vUv;" +
    "void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";

  var FRAG = "precision highp float;" +
    "uniform sampler2D tMap;uniform vec2 uImgRes;uniform vec2 uBoxRes;" +
    "uniform float uHover;uniform float uReveal;uniform float uTime;" +
    "uniform vec2 uMouseUV;uniform float uClickTime;uniform vec2 uClickUV;uniform float uActive;" +
    "varying vec2 vUv;" +
    "vec2 coverUv(vec2 uv,vec2 res,vec2 imgRes){" +
    "  vec2 ratio=vec2(" +
    "    min((res.x/res.y)/(imgRes.x/imgRes.y),1.0)," +
    "    min((res.y/res.x)/(imgRes.y/imgRes.x),1.0));" +
    "  return vec2(uv.x*ratio.x+(1.0-ratio.x)*0.5, uv.y*ratio.y+(1.0-ratio.y)*0.5);" +
    "}" +
    "void main(){" +
    "  vec2 duv=vec2(0.0);" +
    // ambient water flow — two crossed swells, always present, swells on hover
    "  float flowAmt=mix(0.003,0.01,uHover);" +
    "  duv+=vec2(sin((vUv.x+vUv.y)*7.0+uTime*0.7), cos((vUv.x-vUv.y)*9.0-uTime*0.9))*flowAmt;" +
    "  duv+=vec2(sin(vUv.y*17.0+uTime*1.4),cos(vUv.x*15.0-uTime*1.1))*flowAmt*0.5;" +
    // cursor ripple — concentric rings pushed out from wherever the mouse sits,
    // wide reach so hovering anywhere on the photo visibly disturbs it
    "  float dMouse=distance(vUv,uMouseUV);" +
    "  float rippleFall=smoothstep(0.0,0.03,dMouse)*exp(-dMouse*2.6);" +
    "  float ripple=(sin(dMouse*34.0-uTime*6.0)*0.6+sin(dMouse*60.0-uTime*9.0)*0.4)*0.05*uHover*rippleFall;" +
    "  vec2 rippleDir=(vUv-uMouseUV)/max(dMouse,0.03);" +
    "  duv+=rippleDir*ripple;" +
    // click "drop" — a sharp expanding ring released from the click point,
    // felt (with a short delay) by every tile near it, not just the one clicked
    "  float dt=uTime-uClickTime;" +
    "  float clickMag=0.0;" +
    "  vec2 clickDir=vec2(0.0);" +
    "  if(dt>0.0&&dt<1.4){" +
    "    float dClick=distance(vUv,uClickUV);" +
    "    float ringR=dt*1.15;" +
    "    float ring=exp(-pow((dClick-ringR)*11.0,2.0))*exp(-dt*1.3)*smoothstep(0.0,0.03,dClick);" +
    "    clickMag=ring*0.11;" +
    "    clickDir=(vUv-uClickUV)/max(dClick,0.03);" +
    "    duv+=clickDir*clickMag;" +
    "  }" +
    "  vec2 uv=coverUv(vUv+duv,uBoxRes,uImgRes);" +
    "  vec3 tex;" +
    "  if(uActive>0.5){" +
    // a whisper of chromatic fringing riding the water distortion — just enough
    // to read as light refracting through moving water, not a broken TV.
    // uActive is a per-draw-call uniform (not a per-fragment value), so this
    // branch is free on the GPU — idle photos (most of them, most of the
    // time) take the single-tap path below instead.
    "    float fringe=abs(ripple)*0.55+clickMag*0.4;" +
    "    vec2 fringeDir=length(rippleDir)>0.0?rippleDir:vec2(1.0,0.0);" +
    "    float r=texture2D(tMap,coverUv(vUv+duv+fringeDir*fringe,uBoxRes,uImgRes)).r;" +
    "    float g=texture2D(tMap,uv).g;" +
    "    float b=texture2D(tMap,coverUv(vUv+duv-fringeDir*fringe,uBoxRes,uImgRes)).b;" +
    "    tex=vec3(r,g,b);" +
    "  }else{" +
    "    tex=texture2D(tMap,uv).rgb;" +
    "  }" +
    "  float gray=dot(tex,vec3(0.299,0.587,0.114));" +
    "  vec3 color=mix(vec3(gray)*0.82,tex,uHover);" +
    "  float sheen=smoothstep(0.42,0.58,fract((vUv.x+vUv.y)*0.5-uHover*0.35))*uHover*0.12;" +
    "  color+=sheen;" +
    "  color+=clickMag*0.35;" +
    "  color*=mix(0.88,1.08,uHover);" +
    "  gl_FragColor=vec4(color,uReveal);" +
    "}";
})();
