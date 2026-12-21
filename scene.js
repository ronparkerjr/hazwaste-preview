import * as T from 'three';
const $ = i => document.getElementById(i);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const BG = 0x00419a;

// ---------- the drum: a lathed 55-gallon profile, in metres
// The lifted green drum gets the detailed geometry; the yard of blue drums
// uses a lighter version — at their size the difference is invisible, but
// it cuts the triangle count (and the shadow pass) by roughly 40%.
const prof = [[0, .02], [.26, .02], [.272, 0], [.294, 0], [.298, .012], [.298, .03], [.286, .042], [.285, .05], [.285, .27], [.288, .282], [.299, .3], [.288, .318], [.285, .33], [.285, .56], [.288, .572], [.299, .59], [.288, .608], [.285, .62], [.285, .835], [.286, .843], [.298, .853], [.299, .874], [.294, .882], [.282, .882], [.277, .876], [.275, .862], [.268, .856], [0, .856]].map(p => new T.Vector2(...p));
const drumG = new T.LatheGeometry(prof, 40);
const drumGLow = new T.LatheGeometry(prof, 24);
const bungG = new T.CylinderGeometry(.034, .034, .022, 18).translate(.17, .867, .02);
const bung2 = new T.CylinderGeometry(.02, .02, .018, 14).translate(-.17, .865, -.02);
const bungGLow = new T.CylinderGeometry(.034, .034, .022, 10).translate(.17, .867, .02);
const bung2Low = new T.CylinderGeometry(.02, .02, .018, 8).translate(-.17, .865, -.02);
// Clearcoat physical paint only on the one hero drum. The yard uses the
// cheaper standard material — same colour and reflections, far less
// fragment work across a full-screen canvas.
const paint = c => new T.MeshPhysicalMaterial({ color: c, roughness: .3, metalness: .25, clearcoat: .7, clearcoatRoughness: .18 });
const green = paint(0x43c41b);
const blue = new T.MeshStandardMaterial({ color: 0x0b55c8, roughness: .28, metalness: .25, envMapIntensity: 1.15 });
const zinc = new T.MeshStandardMaterial({ color: 0xcfd8e6, roughness: .3, metalness: .9 });

// placard label made from the company's own diamond mark
const tex = new T.CanvasTexture(document.createElement('canvas'));
tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
const labelM = new T.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: .35, clearcoat: .5, polygonOffset: true, polygonOffsetFactor: -2 });
const labelG = new T.CylinderGeometry(.301, .301, .62, 28, 1, true, -.68, 1.36).translate(0, .445, 0);
const redraw = [];
const img = new Image;
img.onload = () => {
  const c = tex.image, W = c.width = 660, h = c.height = 1000, x = c.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W / 2, 4); x.lineTo(W - 3, h / 2); x.lineTo(W / 2, h - 4); x.lineTo(3, h / 2); x.fill();
  const k = img.naturalWidth / 1920, mh = 720, mw = mh * 342 / 525;
  x.drawImage(img, 0, 0, 342 * k, 525 * k, (W - mw) / 2, (h - mh) / 2, mw, mh);
  tex.dispose(); tex.needsUpdate = true; redraw.forEach(f => f());
};

const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const drum = m => { const g = new T.Group; g.add(mesh(drumG, m), mesh(bungG, zinc), mesh(bung2, zinc), new T.Mesh(labelG, labelM)); return g; };

function stage(cv, fov) {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // Shadows only re-render when something actually moves (see frame()).
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  const s = new T.Scene, c = new T.PerspectiveCamera(fov, 1, .1, 60);
  // softbox studio for reflections
  const e = new T.Scene, box = new T.BoxGeometry;
  e.background = new T.Color(0x1d4f9e);
  for (const [x, y, z, a, b, d, i] of [[0, 9, -2, 9, .2, 5, 7], [-9, 3, 3, .2, 5, 3, 9], [9, 4, -3, .2, 6, 2, 6], [2, 4, 10, 5, 3, .2, 3.2], [4.5, 4.2, -9, 5, 2.6, .2, 3.4], [-7, 2.6, -9, 2.5, 1.4, .2, 3]]) {
    const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(i, i, i) }));
    m.position.set(x, y, z); m.scale.set(a, b, d); e.add(m);
  }
  s.environment = new T.PMREMGenerator(r).fromScene(e, .03).texture; s.environmentIntensity = .75;
  const l = new T.DirectionalLight(0xffffff, 2.6);
  l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = .02;
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ color: 0x001640, opacity: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  s.add(l, l.target, floor);
  return { r, s, c, l };
}
const frustum = (l, w, near) => { const q = l.shadow.camera; q.left = -w; q.right = w; q.top = w; q.bottom = -near; q.far = 26; };

// ---------- hero: a yard of blue drums, one lifted out
if ($('sea')) try {
  const cv = $('sea'), { r, s, c, l } = stage(cv, 30);
  // Solid backdrop: the canvas fully covers the still photo of the yard behind it (.hero in style.css),
  // so that photo only shows while the canvas is loading or running late.
  r.setClearColor(BG, 1);
  s.fog = new T.Fog(BG, 9.5, 17); l.position.set(-4, 8, 5); frustum(l, 8.5, 6);
  const MAX = 570, yard = [];
  const inst = [[drumGLow, blue], [bungGLow, blue], [bung2Low, blue]].map(([g, m]) => {
    const i = new T.InstancedMesh(g, m, MAX); i.castShadow = g === drumGLow; i.frustumCulled = false; s.add(i); return i;
  });
  const star = drum(green); s.add(star);
  const M = new T.Matrix4, O = new T.Vector3, ONE = new T.Vector3(1, 1, 1);
  const ray = new T.Raycaster, lid = new T.Plane(new T.Vector3(0, 1, 0), -.85), mouse = new T.Vector2(9, 9), hit = new T.Vector3(99, 0, 99);
  let small = false, vis = true, raf = 0, hero = { x: 0, z: 0 };
  // Render-resolution budget: the drums are a backdrop (the text over them
  // is ordinary page text and stays sharp), so cap the total pixels drawn
  // instead of rendering at up to 1.75x screen size. If a machine still
  // can't hold frame rate, scale down further in steps (see loop()).
  let maxPr = 1, scale = 1, last = 0, lastRender = 0, lastSc = -1, shadowTick = 0;
  let adaptFrames = 0, adaptMs = 0, prevAvg = 0, settled = false, busy = true, lastTick = 0, lastY = 0;
  const t0 = performance.now();
  const applyPr = () => { r.setPixelRatio(maxPr * scale); r.setSize(cv.clientWidth, cv.clientHeight, false); };

  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    small = w < 600;
    maxPr = Math.max(.85, Math.min(devicePixelRatio || 1, small ? 1.6 : 1.35, Math.sqrt((small ? 1.6e6 : 2.6e6) / (w * h))));
    applyPr();
    c.aspect = w / h;
    c.fov = small ? 36 : 30; c.position.set(0, 3, small ? 8.6 : 8.2); c.lookAt(0, small ? 2.55 : 2.02, 0); c.updateProjectionMatrix();
    const half = Math.min(7.6, Math.tan(c.fov * Math.PI / 360) * c.aspect * 15);
    const hx = small ? 0 : Math.min(1.75, c.aspect * 1.25 - .45), hz = small ? 2.2 : 3.05;
    yard.length = 0;
    for (let k = 0; k < 21; k++) for (let i = -13; i <= 13; i++) {
      const x = i * .64 + (k % 2 ? .32 : 0), z = 3.6 - k * .555;
      if (Math.abs(x) <= half) yard.push({ x, z, y: 0, ry: -1, r: ((i * 73 + k * 37) % 60) / 10 });
    }
    let best = 9;
    for (const p of yard) { const d = Math.hypot(p.x - hx, p.z - hz); if (d < best) { best = d; hero = p; } }
    yard.splice(yard.indexOf(hero), 1); yard.length = Math.min(yard.length, MAX);
    // Rotation and distance from the hero drum never change — precompute
    // both instead of redoing them for every drum on every frame.
    for (const p of yard) {
      p.far = Math.hypot(p.x - hero.x, p.z - hero.z);
      p.q = new T.Quaternion().setFromEuler(new T.Euler(0, p.r, 0));
    }
    inst.forEach(m => m.count = yard.length);
    lastSc = -1;
    frame(performance.now());
  }
  function frame(now) {
    // Time-based smoothing: the old fixed step per frame made the motion
    // itself slow down whenever the frame rate dropped, which is exactly
    // what "sluggish" feels like. This keeps real-time speed at any rate.
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    const k = still ? 1 : 1 - Math.exp(-dt * 9);
    const t = (now - t0) / 1000, sc = Math.min(1.2, scrollY / (cv.clientHeight || 1));
    const ease = still ? 1 : 1 - (1 - Math.min(1, t / 1.5)) ** 4;
    if (mouse.x < 5) { ray.setFromCamera(mouse, c); ray.ray.intersectPlane(lid, hit); }
    let moved = false;
    for (let i = 0; i < yard.length; i++) {
      const p = yard[i];
      const near = (p.x - hit.x) ** 2 + (p.z - hit.z) ** 2;
      const wave = Math.max(0, sc * 2.6 - .35 - p.far * .14); // scrolling collects the rest of the yard
      const target = (near < 4 ? .34 * Math.exp(-near * 1.6) : 0) + wave * wave * 4.2;
      if (Math.abs(target - p.y) < .0004) p.y = target; else p.y += (target - p.y) * k;
      // Only drums that actually moved get a new matrix, and the buffers
      // are only re-uploaded when at least one did. At rest, none do.
      if (Math.abs(p.y - p.ry) > .0004) {
        M.compose(O.set(p.x, p.y, p.z), p.q, ONE);
        inst.forEach(m => m.setMatrixAt(i, M));
        p.ry = p.y; moved = true;
      }
    }
    if (moved) inst.forEach(m => m.instanceMatrix.needsUpdate = true);
    const bob = still ? 0 : Math.sin(t * 1.1) * .03, sway = still ? 0 : Math.sin(t * .55) * .16;
    star.position.set(hero.x, (small ? .95 : 1.3) * ease + bob + sc * sc * 5, hero.z);
    star.rotation.set(.1 * ease, sway - (hero.x > 1 ? .3 : 0), -.09 * ease);
    // Shadow map: refresh while the yard or scroll is moving, and every
    // third frame otherwise — plenty for the hero drum's gentle bob.
    shadowTick++;
    r.shadowMap.needsUpdate = moved || sc !== lastSc || t < 1.6 || shadowTick % 3 === 0;
    lastSc = sc; busy = moved || t < 1.6;
    r.render(s, c);
  }
  const loop = n => {
    raf = vis && !still ? requestAnimationFrame(loop) : 0;
    const gap = lastTick ? n - lastTick : 16.7; lastTick = n;
    // ~60fps while the drums move; ~30fps at rest, when only the green drum gently sways
    if (n - lastRender < (busy || scrollY !== lastY || mouse.x < 5 ? 15 : 31)) return;
    lastRender = n; lastY = scrollY;
    adapt(n, gap); // before drawing: changing the resolution wipes the canvas
    frame(n);
  };
  const adapt = (n, gap) => {
    if (settled) return;
    // Adaptive resolution: after a warm-up, if frames are consistently
    // missing 60fps, step the render scale down until they don't.
    if (n - t0 < 2500 || gap > 100) { adaptFrames = 0; adaptMs = 0; return; }
    adaptFrames++; adaptMs += gap;
    if (adaptFrames >= 40) {
      const avg = adaptMs / adaptFrames; adaptFrames = 0; adaptMs = 0;
      // Fewer pixels did not help, so the browser itself is limiting the rate
      // (battery saver, 30 Hz screen): go back up a step and stay sharp.
      if (prevAvg && avg > prevAvg * .92) { scale = Math.min(1, scale / .82); settled = true; applyPr(); }
      else if (avg > 21 && scale > .62) { prevAvg = avg; scale = Math.max(.62, scale * .82); applyPr(); }
      else prevAvg = 0;
    }
  };
  const ro = new ResizeObserver(size); ro.observe(cv);
  const seen = new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !raf && !still) raf = requestAnimationFrame(loop); }); seen.observe(cv);
  cv.parentNode.addEventListener('pointermove', e => {
    if (e.pointerType == 'touch') return;
    const b = cv.getBoundingClientRect(); mouse.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  });
  cv.parentNode.addEventListener('pointerleave', () => { mouse.set(9, 9); hit.set(99, 0, 99); });
  redraw.push(() => frame(performance.now()));
} catch (e) { console.warn(e); document.querySelector('.hero').classList.add('flat'); $('sea').remove(); }

img.src = new URL('img/logo.webp', import.meta.url);
