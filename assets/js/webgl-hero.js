/* ============================================================
   Riccardo Moricone — Hero WebGL
   OGL shader: cover-fit distortion, mouse ripple, scroll zoom/fade.
   Progressive enhancement over the existing <img class="hero-bg">:
   the img always paints first (LCP, no-JS, reduced-motion, WebGL
   failure). The canvas only fades in after a successful first frame.
   ============================================================ */
(function () {
  "use strict";

  var hero = document.querySelector(".hero");
  var img = hero && hero.querySelector(".hero-bg img");
  if (!hero || !img) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduceMotion || saveData) return; // static img fallback is enough

  var pointerFine = window.matchMedia("(pointer: fine)").matches;

  init().catch(function (e) { console.error("[hero-webgl]", e); });

  async function init() {
    var ogl = await import("https://cdn.jsdelivr.net/npm/ogl@1.0.11/src/index.js");
    var Renderer = ogl.Renderer, Program = ogl.Program, Mesh = ogl.Mesh, Triangle = ogl.Triangle, Texture = ogl.Texture;

    var renderer = new Renderer({ alpha: false, dpr: Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2) });
    var gl = renderer.gl;
    gl.clearColor(0.043, 0.043, 0.047, 1);
    gl.canvas.className = "hero-gl";
    hero.querySelector(".hero-bg").appendChild(gl.canvas);

    var texture = new Texture(gl, { generateMipmaps: false });
    if (img.complete && img.naturalWidth) texture.image = img;
    else img.addEventListener("load", function () { texture.image = img; }, { once: true });

    var program = new Program(gl, {
      vertex: VERT,
      fragment: FRAG,
      uniforms: {
        tMap: { value: texture },
        uRes: { value: [1, 1] },
        uImgRes: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
        uScroll: { value: 0 },
        uTime: { value: 0 },
      },
    });
    var mesh = new Mesh(gl, { geometry: new Triangle(gl), program: program });

    function resize() {
      var w = hero.clientWidth, h = hero.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      program.uniforms.uRes.value = [w, h];
      if (img.naturalWidth) program.uniforms.uImgRes.value = [img.naturalWidth, img.naturalHeight];
    }
    window.addEventListener("resize", resize, { passive: true });
    resize();

    var mouse = [0.5, 0.5], targetMouse = [0.5, 0.5];
    if (pointerFine) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        targetMouse[0] = (e.clientX - r.left) / r.width;
        targetMouse[1] = 1 - (e.clientY - r.top) / r.height;
      }, { passive: true });
    }

    var scrollProgress = 0;
    function onScroll() {
      var h = hero.offsetHeight || 1;
      scrollProgress = Math.min(Math.max(window.scrollY / h, 0), 1);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var visible = true;
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0 }).observe(hero);

    var raf, ready = false;
    function tick(t) {
      raf = requestAnimationFrame(tick);
      if (document.hidden || !visible) return;
      mouse[0] += (targetMouse[0] - mouse[0]) * 0.08;
      mouse[1] += (targetMouse[1] - mouse[1]) * 0.08;
      program.uniforms.uMouse.value = mouse;
      program.uniforms.uScroll.value = scrollProgress;
      program.uniforms.uTime.value = t * 0.001;
      renderer.render({ scene: mesh });
      if (!ready && texture.image) {
        ready = true;
        hero.classList.add("hero-gl-ready");
      }
    }
    raf = requestAnimationFrame(tick);
  }

  var VERT = "attribute vec2 uv;attribute vec2 position;varying vec2 vUv;" +
    "void main(){vUv=uv;gl_Position=vec4(position,0.0,1.0);}";

  var FRAG = "precision highp float;" +
    "uniform sampler2D tMap;uniform vec2 uRes;uniform vec2 uImgRes;" +
    "uniform vec2 uMouse;uniform float uScroll;uniform float uTime;" +
    "varying vec2 vUv;" +
    "vec2 coverUv(vec2 uv,vec2 res,vec2 imgRes){" +
    "  vec2 ratio=vec2(" +
    "    min((res.x/res.y)/(imgRes.x/imgRes.y),1.0)," +
    "    min((res.y/res.x)/(imgRes.y/imgRes.x),1.0));" +
    "  return vec2(uv.x*ratio.x+(1.0-ratio.x)*0.5, uv.y*ratio.y+(1.0-ratio.y)*0.5);" +
    "}" +
    "void main(){" +
    "  vec2 uv=coverUv(vUv,uRes,uImgRes);" +
    "  float zoom=1.0+uScroll*0.12;" +
    "  vec2 c=(uv-0.5)/zoom+0.5;" +
    "  c.y+=uScroll*0.05;" +
    "  vec2 m=uMouse;" +
    "  float dist=distance(vUv,m);" +
    "  float ripple=sin(dist*18.0-uTime*1.3)*0.0018*(1.0-smoothstep(0.0,0.5,dist));" +
    "  vec2 dir=normalize(vUv-m+0.0001);" +
    "  vec2 duv=c+dir*ripple;" +
    "  float ca=0.0022+uScroll*0.004;" +
    "  float r=texture2D(tMap,duv+dir*ca).r;" +
    "  float g=texture2D(tMap,duv).g;" +
    "  float b=texture2D(tMap,duv-dir*ca).b;" +
    "  vec3 color=vec3(r,g,b);" +
    "  float grain=(fract(sin(dot(vUv*uRes+uTime,vec2(12.9898,78.233)))*43758.5453)-0.5)*0.035;" +
    "  color+=grain;" +
    "  float vig=1.0-smoothstep(0.35,0.92,distance(vUv,vec2(0.5)));" +
    "  color*=mix(0.8,1.0,vig);" +
    "  color=mix(color,vec3(0.043,0.043,0.047),smoothstep(0.5,1.0,uScroll)*0.92);" +
    "  gl_FragColor=vec4(color,1.0);" +
    "}";
})();
