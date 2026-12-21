import * as T from 'three';
const $ = i => document.getElementById(i);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const BG = 0x00419a;

// ---------- the drum: a lathed 55-gallon profile, in metres
const prof = [[0, .02], [.26, .02], [.272, 0], [.294, 0], [.298, .012], [.298, .03], [.286, .042], [.285, .05], [.285, .27], [.288, .282], [.299, .3], [.288, .318], [.285, .33], [.285, .56], [.288, .572], [.299, .59], [.288, .608], [.285, .62], [.285, .835], [.286, .843], [.298, .853], [.299, .874], [.294, .882], [.282, .882], [.277, .876], [.275, .862], [.268, .856], [0, .856]].map(p => new T.Vector2(...p));
const drumG = new T.LatheGeometry(prof, 40);
const bungG = new T.CylinderGeometry(.034, .034, .022, 18).translate(.17, .867, .02);
const bung2 = new T.CylinderGeometry(.02, .02, .018, 14).translate(-.17, .865, -.02);
const paint = c => new T.MeshPhysicalMaterial({ color: c, roughness: .3, metalness: .25, clearcoat: .7, clearcoatRoughness: .18 });
const blue = paint(0x0b55c8), green = paint(0x43c41b);
const zinc = new T.MeshStandardMaterial({ color: 0xcfd8e6, roughness: .3, metalness: .9 });

// placard label made from the company's own diamond mark
const tex = new T.CanvasTexture(document.createElement('canvas'));
tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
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
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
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
  l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 5; l.shadow.normalBias = .02;
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ color: 0x001640, opacity: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  s.add(l, l.target, floor);
  return { r, s, c, l };
}
const frustum = (l, w, near) => { const q = l.shadow.camera; q.left = -w; q.right = w; q.top = w; q.bottom = -near; q.far = 26; };

// ---------- hero: a yard of blue drums, one lifted out
if ($('sea')) try {
  const cv = $('sea'), { r, s, c, l } = stage(cv, 30);
  s.fog = new T.Fog(BG, 9.5, 17); l.position.set(-4, 8, 5); frustum(l, 8.5, 6);
  const MAX = 620, yard = [];
  const inst = [[drumG, blue], [bungG, blue], [bung2, blue]].map(([g, m]) => {
    const i = new T.InstancedMesh(g, m, MAX); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; s.add(i); return i;
  });
  const star = drum(green); s.add(star);
  const M = new T.Matrix4, Q = new T.Quaternion, E = new T.Euler, O = new T.Vector3, ONE = new T.Vector3(1, 1, 1);
  const ray = new T.Raycaster, lid = new T.Plane(new T.Vector3(0, 1, 0), -.85), mouse = new T.Vector2(9, 9), hit = new T.Vector3(99, 0, 99);
  let small = false, vis = true, raf = 0, hero = { x: 0, z: 0 };
  const t0 = performance.now();

  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    r.setSize(w, h, false); small = w < 600; c.aspect = w / h;
    c.fov = small ? 36 : 30; c.position.set(0, 3, small ? 8.6 : 8.2); c.lookAt(0, small ? 2.55 : 2.02, 0); c.updateProjectionMatrix();
    const half = Math.min(7.6, Math.tan(c.fov * Math.PI / 360) * c.aspect * 15);
    const hx = small ? 0 : Math.min(1.75, c.aspect * 1.25 - .45), hz = small ? 2.2 : 3.05;
    yard.length = 0;
    for (let k = 0; k < 21; k++) for (let i = -13; i <= 13; i++) {
      const x = i * .64 + (k % 2 ? .32 : 0), z = 3.6 - k * .555;
      if (Math.abs(x) <= half) yard.push({ x, z, y: 0, r: ((i * 73 + k * 37) % 60) / 10 });
    }
    let best = 9;
    for (const p of yard) { const d = Math.hypot(p.x - hx, p.z - hz); if (d < best) { best = d; hero = p; } }
    yard.splice(yard.indexOf(hero), 1); yard.length = Math.min(yard.length, MAX);
    inst.forEach(m => m.count = yard.length);
    frame(performance.now());
  }
  function frame(now) {
    const t = (now - t0) / 1000, sc = Math.min(1.2, scrollY / (cv.clientHeight || 1));
    const ease = still ? 1 : 1 - (1 - Math.min(1, t / 1.5)) ** 4;
    if (mouse.x < 5) { ray.setFromCamera(mouse, c); ray.ray.intersectPlane(lid, hit); }
    yard.forEach((p, i) => {
      const near = (p.x - hit.x) ** 2 + (p.z - hit.z) ** 2, far = Math.hypot(p.x - hero.x, p.z - hero.z);
      const wave = Math.max(0, sc * 2.6 - .35 - far * .14); // scrolling collects the rest of the yard
      p.y += (.34 * Math.exp(-near * 1.6) + wave * wave * 4.2 - p.y) * (still ? 1 : .14);
      M.compose(O.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.r, 0)), ONE);
      inst.forEach(m => m.setMatrixAt(i, M));
    });
    inst.forEach(m => m.instanceMatrix.needsUpdate = true);
    const bob = still ? 0 : Math.sin(t * 1.1) * .03, sway = still ? 0 : Math.sin(t * .55) * .16;
    star.position.set(hero.x, (small ? .95 : 1.3) * ease + bob + sc * sc * 5, hero.z);
    star.rotation.set(.1 * ease, sway - (hero.x > 1 ? .3 : 0), -.09 * ease);
    r.render(s, c);
  }
  const loop = n => { frame(n); raf = vis && !still ? requestAnimationFrame(loop) : 0; };
  const ro = new ResizeObserver(size); ro.observe(cv);
  const seen = new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !raf && !still) raf = requestAnimationFrame(loop); }); seen.observe(cv);
  cv.parentNode.addEventListener('pointermove', e => {
    if (e.pointerType == 'touch') return;
    const b = cv.getBoundingClientRect(); mouse.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  });
  cv.parentNode.addEventListener('pointerleave', () => { mouse.set(9, 9); hit.set(99, 0, 99); });
  redraw.push(() => frame(performance.now()));
} catch (e) { console.warn(e); document.querySelector('.hero').classList.add('flat'); $('sea').remove(); }

// ---------- quote builder: draws the load the visitor describes
try {
  const cv = $('pal'), { r, s, c, l } = stage(cv, 26);
  l.position.set(-4, 8, 6); frustum(l, 7, 7);
  const wood = new T.MeshStandardMaterial({ color: 0xd9a566, roughness: .8 }), card = new T.MeshStandardMaterial({ color: 0xc99559, roughness: .85 });
  const white = new T.MeshPhysicalMaterial({ color: 0xf4f7fb, roughness: .35, clearcoat: .3 }), tyre = new T.MeshStandardMaterial({ color: 0x16202e, roughness: .8 });
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const B = (w, h, d, m, x = 0, y = 0, z = 0) => at(mesh(new T.BoxGeometry(w, h, d), m), x, y, z);
  const Y = (a, b, h, m, x = 0, y = 0, z = 0) => at(mesh(new T.CylinderGeometry(a, b, h, 40), m), x, y, z);
  const sign = (w, y, z) => at(new T.Mesh(new T.PlaneGeometry(w, w * 1.515), labelM), 0, y, z);
  const group = f => () => { const g = new T.Group; f(g); return g; };
  const pallet = group(g => {
    for (let i = 0; i < 6; i++) g.add(B(1.22, .022, .13, wood, 0, .133, -.53 + i * .212));
    for (const x of [-.54, 0, .54]) g.add(B(.09, .1, 1.2, wood, x, .072));
  });
  const pail = group(g => g.add(Y(.15, .135, .36, white, 0, .18), Y(.158, .158, .025, green, 0, .37)));
  const tote = group(g => {
    g.add(B(1.02, .9, .92, white, 0, .5), Y(.12, .12, .06, blue, 0, .98));
    for (let i = 0; i < 5; i++) { g.add(B(1.09, .025, .99, zinc, 0, .1 + i * .2)); for (const x of [-.54, .54]) g.add(B(.022, .92, .022, zinc, x, .5, -.4 + i * .2)); }
    for (let i = 0; i < 6; i++) for (const z of [-.49, .49]) g.add(B(.022, .92, .022, zinc, -.53 + i * .212, .5, z));
  });
  const carton = group(g => g.add(B(.95, .9, .95, card, 0, .45), B(.99, .1, .99, card, 0, .87), sign(.36, .42, .479)));
  const tank = group(g => {
    const o = mesh(new T.CapsuleGeometry(.72, 2.9, 16, 48), white); o.rotation.z = Math.PI / 2; o.position.y = 1.05;
    g.add(o, B(3.6, .12, .8, blue, 0, .3), Y(.2, .2, .14, zinc, 0, 1.8), sign(.5, 1.05, .725));
    for (const x of [-1.4, -.88, .88, 1.4]) for (const z of [-.5, .5]) { const w = Y(.24, .24, .2, tyre, x, .24, z); w.rotation.x = Math.PI / 2; g.add(w); }
  });
  // per pallet, columns, spacing, maker
  const K = {
    steel: [4, 2, .605, () => drum(blue)], poly: [4, 2, .605, () => drum(green)], other: [4, 2, .605, () => drum(blue)],
    d30: [4, 2, .56, () => { const d = drum(blue); d.scale.set(.82, .84, .82); return d; }],
    pail: [12, 4, .31, pail], tote: [1, 1, 1, tote], box: [1, 1, 1, carton], bulk: [0, 1, 1, tank]
  };
  let root = new T.Group, rad = 2;
  const draw = () => {
    if (!cv.clientWidth) return;
    c.aspect = cv.clientWidth / cv.clientHeight;
    const d = rad / Math.sin(13 * Math.PI / 180) / Math.min(1, c.aspect);
    c.position.set(-.34 * d, .42 * d, .84 * d); c.lookAt(0, rad * .2, 0); c.updateProjectionMatrix(); r.render(s, c);
  };
  function fill({ t, q }) {
    const [per, cols, gap, make] = K[t];
    s.remove(root); root = new T.Group; s.add(root);
    if (!per) {
      const n = Math.min(q, 3);
      for (let i = 0; i < n; i++) root.add(at(make(), 0, 0, (i - (n - 1) / 2) * 1.9));
      rad = n > 1 ? 2.9 : 2.1;
    } else {
      const n = Math.min(9, Math.ceil(q / per)), pc = Math.ceil(Math.sqrt(n)), pr = Math.ceil(n / pc), rows = per / cols;
      for (let i = 0, left = q; i < n; i++, left -= per) {
        const g = pallet();
        for (let j = 0; j < Math.min(per, left); j++) g.add(at(make(), (j % cols - (cols - 1) / 2) * gap, .145, ((rows - 1) / 2 - Math.floor(j / cols)) * gap));
        root.add(at(g, (i % pc - (pc - 1) / 2) * 1.42, 0, ((pr - 1) / 2 - Math.floor(i / pc)) * 1.42));
      }
      rad = [0, 1.05, 1.6, 1.85, 1.85, 2.2, 2.3, 2.6, 2.65, 2.7][n];
    }
    draw();
  }
  addEventListener('load3d', e => fill(e.detail));
  const ro = new ResizeObserver(() => { if (cv.clientWidth) { r.setSize(cv.clientWidth, cv.clientHeight, false); draw(); } }); ro.observe(cv);
  redraw.push(draw);
  $('qty').dispatchEvent(new Event('change', { bubbles: true }));
} catch (e) { console.warn(e); document.querySelector('.load').remove(); }
img.src = new URL('img/logo.webp', import.meta.url);
