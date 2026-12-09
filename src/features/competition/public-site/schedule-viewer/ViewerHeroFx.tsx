"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RIBBON_BANDS, RIBBON_STREAKS, RIBBON_STREAK_TOKEN, RIBBON_VIEW, type Curve } from "./ribbon-geometry";

// Lớp WebGL (three.js) trên dải lụa băng đầu trang: vệt sáng chạy dọc từng dải + chớp sáng
// hình sao trên dải. Nằm đè đúng lên SVG ViewerRibbons nên phải tính lại phép "xMaxYMid slice"
// trong shader, lệch là vệt sáng chạy ra ngoài dải.
// Màn chiếu mở cả buổi trên mini-PC yếu nên: vị trí hạt tính hoàn toàn trên GPU theo uTime
// (CPU không cập nhật buffer mỗi khung), giới hạn 30fps, dừng hẳn vòng render khi băng đầu
// trang cuộn khỏi màn hoặc tab bị ẩn. Không tạo được WebGL hoặc người xem bật giảm chuyển động
// thì không vẽ gì, SVG tĩnh bên dưới vẫn đủ đẹp.
// File được ViewerHero nạp bằng next/dynamic (ssr: false) nên three tách thành chunk riêng,
// tải sau khi trang đã hiện chữ.

const DPR_CAP = 1.5;
const FRAME_MS = 1000 / 30;
const COMETS_PER_PATH = 3;
// Số điểm vẽ thành một đuôi vệt sáng. Khoảng cách giữa hai điểm phải nhỏ hơn cỡ điểm, không thì
// đuôi thành chuỗi chấm rời: đuôi dài TRAIL_LEN (phần đường cong, ≈ 90px) chia 40 điểm ≈ 2px.
const TRAIL = 40;
const TRAIL_LEN = 0.09;
const SPARKS = 56;

// Mỗi đường (dải lụa hoặc nét sáng) = 2 bezier (mép trên, mép dưới) × 4 điểm; `token` là tên token màu của vệt sáng.
const PATHS: { top: Curve; bottom: Curve; token: string }[] = [
  ...RIBBON_BANDS.map((b) => ({ top: b.top, bottom: b.bottom, token: b.stops[2] })),
  ...RIBBON_STREAKS.map((c) => ({ top: c, bottom: c, token: RIBBON_STREAK_TOKEN })),
];

const COMMON_GLSL = /* glsl */ `
  uniform float uTime;
  uniform vec2 uRes;
  uniform float uDpr;
  uniform vec2 uCurves[${PATHS.length * 8}];

  vec2 bez(int i, float t) {
    float u = 1.0 - t;
    return u * u * u * uCurves[i]
      + 3.0 * u * u * t * uCurves[i + 1]
      + 3.0 * u * t * t * uCurves[i + 2]
      + t * t * t * uCurves[i + 3];
  }

  // Điểm trong lòng dải: s chạy dọc dải (0 trái → 1 phải), lat chạy ngang (0 mép trên → 1 mép dưới).
  vec2 onPath(float path, float s, float lat) {
    int base = int(path + 0.5) * 8;
    return mix(bez(base, s), bez(base + 4, s), lat);
  }

  // viewBox → clip space, đúng phép preserveAspectRatio="xMaxYMid slice" của SVG.
  vec4 toClip(vec2 p) {
    float k = max(uRes.x / ${RIBBON_VIEW.w.toFixed(1)}, uRes.y / ${RIBBON_VIEW.h.toFixed(1)});
    vec2 o = vec2(uRes.x - ${RIBBON_VIEW.w.toFixed(1)} * k, (uRes.y - ${RIBBON_VIEW.h.toFixed(1)} * k) * 0.5);
    vec2 px = o + p * k;
    return vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
  }
`;

// Vật liệu shader cộng sáng (additive), không ghi depth: các điểm chồng nhau sáng dần thay vì che nhau.
function additive(params: THREE.ShaderMaterialParameters) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    ...params,
  });
}

// Points không có position thật (shader tự tính), nên phải tắt frustum culling và vẫn khai
// attribute position để three biết số điểm cần vẽ.
function pointsGeometry(count: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(count * 3), 3),
  );
  return g;
}

type Uniforms = Record<string, THREE.IUniform>;

// Vệt sáng chạy dọc từng đường; `colorOf` đổi tên token sang màu thật (shader không đọc được biến CSS).
function makeComets(uniforms: Uniforms, colorOf: (token: string) => string) {
  const count = PATHS.length * COMETS_PER_PATH * TRAIL;
  const path = new Float32Array(count);
  const seed = new Float32Array(count * 4);
  const trail = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const c = new THREE.Color();
  let i = 0;
  PATHS.forEach((p, pi) => {
    c.set(colorOf(p.token));
    for (let k = 0; k < COMETS_PER_PATH; k++) {
      // Các vệt trên cùng dải lệch pha nhau, tốc độ khác nhau để không chạy thành hàng.
      const phase = k / COMETS_PER_PATH + Math.random() * 0.3;
      const speed = 0.07 + Math.random() * 0.06;
      const lat = 0.25 + Math.random() * 0.5;
      const wob = Math.random();
      for (let t = 0; t < TRAIL; t++, i++) {
        path[i] = pi;
        seed.set([phase, speed, lat, wob], i * 4);
        trail[i] = t / (TRAIL - 1);
        color.set([c.r, c.g, c.b], i * 3);
      }
    }
  });
  const g = pointsGeometry(count);
  g.setAttribute("aPath", new THREE.BufferAttribute(path, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  g.setAttribute("aTrail", new THREE.BufferAttribute(trail, 1));
  g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));

  const m = additive({
    uniforms,
    vertexShader: /* glsl */ `
      ${COMMON_GLSL}
      attribute float aPath;
      attribute vec4 aSeed;   // pha, tốc độ, vị trí ngang, pha lượn
      attribute float aTrail; // 0 = đầu vệt, 1 = cuối đuôi
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float s = fract(aSeed.x + uTime * aSeed.y) - aTrail * ${TRAIL_LEN.toFixed(3)};
        float lat = clamp(aSeed.z + sin(uTime * 1.2 + aSeed.w * 6.2831 + s * 8.0) * 0.08, 0.0, 1.0);
        gl_Position = toClip(onPath(aPath, clamp(s, 0.0, 1.0), lat));
        float tail = 1.0 - aTrail;
        // Hiện dần ở nửa trái (dải lụa mờ dần về trái), tắt ở mép phải.
        // Cộng dồn (additive) 40 điểm chồng nhau nên mỗi điểm chỉ cần mờ.
        vAlpha = step(0.0, s) * smoothstep(0.1, 0.4, s) * (1.0 - smoothstep(0.9, 1.0, s))
          * pow(tail, 1.4) * 0.5;
        // Gần như trắng: tô đúng màu dải lụa thì vệt sáng chìm vào chính dải đó.
        vColor = mix(aColor, vec3(1.0), 0.55 + 0.45 * pow(tail, 4.0));
        gl_PointSize = (2.5 + 8.0 * tail * tail) * uDpr;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vColor, a * a * vAlpha);
      }
    `,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return points;
}

// Chớp sáng hình sao rải trên 5 dải lụa.
function makeSparks(uniforms: Uniforms) {
  const path = new Float32Array(SPARKS);
  const seed = new Float32Array(SPARKS * 4);
  for (let i = 0; i < SPARKS; i++) {
    // Chỉ chớp trên 5 dải lụa (không trên nét sáng mảnh), nghiêng về nửa phải nơi dải đậm màu.
    path[i] = i % RIBBON_BANDS.length;
    seed.set(
      [
        0.35 + Math.random() * 0.62, // vị trí dọc dải
        Math.random(), // vị trí ngang
        0.35 + Math.random() * 0.6, // nhịp chớp
        Math.random() * 100, // pha
      ],
      i * 4,
    );
  }
  const g = pointsGeometry(SPARKS);
  g.setAttribute("aPath", new THREE.BufferAttribute(path, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));

  const m = additive({
    uniforms,
    vertexShader: /* glsl */ `
      ${COMMON_GLSL}
      attribute float aPath;
      attribute vec4 aSeed;
      varying float vAlpha;
      void main() {
        gl_Position = toClip(onPath(aPath, aSeed.x, aSeed.y));
        // sin mũ cao: phần lớn thời gian tắt, chỉ lóe lên ngắn → lấp lánh chứ không nhấp nháy.
        vAlpha = pow(max(0.0, sin(uTime * aSeed.z + aSeed.w)), 18.0);
        gl_PointSize = (14.0 + 12.0 * fract(aSeed.w)) * uDpr;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        float core = smoothstep(0.22, 0.0, r);
        float rays = (smoothstep(0.05, 0.0, abs(d.x)) + smoothstep(0.05, 0.0, abs(d.y)))
          * smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(vec3(1.0, 0.98, 0.9), (core + rays * 0.7) * vAlpha);
      }
    `,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return points;
}

// Lớp canvas WebGL phủ lên dải lụa; không WebGL hoặc bật giảm chuyển động thì không vẽ gì.
export default function ViewerHeroFx() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    // Shader tự ra clip space nên camera chỉ để thoả API render.
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    const uniforms: Uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uDpr: { value: 1 },
      uCurves: {
        value: PATHS.flatMap((p) =>
          [...p.top, ...p.bottom].map(([x, y]) => new THREE.Vector2(x, y)),
        ),
      },
    };
    // Màu token đọc tại canvas (nằm trong .sv-root) để lấy cả token khai ở .sv-root.
    const style = getComputedStyle(canvas);
    scene.add(makeComets(uniforms, (token) => style.getPropertyValue(token).trim()));
    scene.add(makeSparks(uniforms));
    const render = () => renderer.render(scene, camera);

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
      uniforms.uDpr.value = dpr;
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    // Chỉ chạy vòng render khi băng đầu trang còn trên màn VÀ tab đang hiện.
    let raf = 0;
    let inView = true;
    let last = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      uniforms.uTime.value = (now - t0) / 1000;
      render();
    };
    const sync = () => {
      const run = inView && document.visibilityState === "visible";
      if (run && !raf) raf = requestAnimationFrame(loop);
      if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      sync();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      scene.traverse((obj) => {
        const o = obj as THREE.Points;
        o.geometry?.dispose();
        (o.material as THREE.Material | undefined)?.dispose();
      });
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-60 md:opacity-100"
    />
  );
}
