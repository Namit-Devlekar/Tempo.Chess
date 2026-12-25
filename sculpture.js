// The six chess figures are geometry, with a small, procedurally lit studio material.
const figures = (() => {
  let scene,
    cam,
    renderer,
    current,
    canvas,
    frame,
    disabled = false,
    aim = 0;
  const T = Orbit3D,
    sculptures = {},
    TAU = Math.PI * 2;
  function surface(gold) {
    const c = document.createElement('canvas');
    c.width = c.height = 384;
    const ctx = c.getContext('2d'),
      img = ctx.createImageData(384, 384);
    for (let i = 0; i < 384 * 384; i++) {
      let x = ((i % 384) - 191.5) / 192,
        y = (191.5 - Math.floor(i / 384)) / 192;
      const r = Math.hypot(x, y),
        nz = 1 - 2 * r * r,
        nx = 2 * x * Math.sqrt(Math.max(0, 1 - r * r)),
        ny = 2 * y * Math.sqrt(Math.max(0, 1 - r * r));
      const light = (a, b, c, p) => Math.max(0, (nx * a + ny * b + nz * c) / Math.hypot(a, b, c)) ** p;
      const soft = light(-0.7, 0.86, 0.37, 1.06),
        edge = light(0.91, 0.28, -0.56, 6),
        rim = Math.pow(Math.min(1, r * 1.42), 9);
      const glint =
        light(-0.63, 0.8, 0.23, 43) + light(0.59, 0.6, -0.37, 70) + 0.65 * light(-0.94, -0.24, 0.2, 23);
      const reflected = 0.5 + 0.5 * Math.cos(9 * nx - 3 * ny);
      const l = 0.17 + 0.56 * soft + 0.19 * ny + 0.13 * (1 - nx) + 0.1 * reflected;
      const gl = gold
        ? 0.42 + 0.18 * ny + 0.35 * Math.sin(11 * nx - 2 * ny) + 0.32 * Math.sin(ny * 8) + 0.26 * soft
        : 0;
      const rgb = gold
        ? [142 + gl * 120, 71 + gl * 139, 20 + gl * 117]
        : [78 + 163 * l, 62 + 181 * l, 123 + 135 * l];
      for (let k = 0; k < 3; k++)
        img.data[4 * i + k] =
          rgb[k] +
          glint * 124 +
          edge * (gold ? 112 : 87) +
          rim * (gold ? 55 : 59) +
          light(0.85, -0.43, 0, 8) * [36, 33, 67][k];
      img.data[4 * i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.MeshMatcapMaterial({ matcap: tex, side: T.DoubleSide });
  }
  let ivory, metal;
  function build(kind) {
    const body = new T.Group(),
      root = new T.Group();
    root.add(body);
    const put = (geometry, m = ivory, x = 0, y = 0, z = 0) => {
      const a = new T.Mesh(geometry, m);
      a.position.set(x, y, z);
      body.add(a);
      return a;
    };
    const revolve = (profile, m = ivory, count = 88, start = 0, arc = TAU) =>
      put(
        new T.LatheGeometry(
          profile.map(([x, y]) => new T.Vector2(x, y)),
          count,
          start,
          arc,
        ),
        m,
      );
    const ball = (r, y, m = ivory, x = 0, z = 0) => put(new T.SphereGeometry(r, 52, 32), m, x, y, z);
    const trim = (r, y, h = 0.05) =>
      revolve(
        [
          [r - 0.05, y - h / 2],
          [r, y - h / 2],
          [r + 0.009, y - h * 0.32],
          [r + 0.009, y + h * 0.32],
          [r, y + h / 2],
          [r - 0.05, y + h / 2],
        ],
        metal,
      );
    revolve([
      [0, 0],
      [0.72, 0],
      [0.8, 0.015],
      [0.846, 0.055],
      [0.85, 0.103],
      [0.816, 0.16],
      [0.77, 0.186],
      [0.762, 0.215],
      [0.802, 0.26],
      [0.8, 0.31],
      [0.75, 0.4],
      [0.67, 0.465],
      [0.569, 0.5],
      [0, 0.5],
    ]);
    trim(0.847, 0.095, 0.036);
    trim(0.793, 0.221, 0.038);
    trim(0.608, 0.49, 0.055);
    let height = 2.89;
    if (kind === 'n') {
      height = 2.83;
      revolve([
        [0, 0.48],
        [0.6, 0.48],
        [0.71, 0.54],
        [0.7, 0.63],
        [0.56, 0.72],
        [0, 0.72],
      ]);
      const horse = new T.Shape();
      horse.moveTo(-0.51, 0.7);
      horse.bezierCurveTo(-0.52, 1.18, 0.08, 1.26, -0.026, 1.77);
      horse.lineTo(-0.65, 1.4);
      horse.quadraticCurveTo(-0.83, 1.36, -0.94, 1.62);
      horse.lineTo(-0.61, 2.08);
      horse.lineTo(-0.56, 2.25);
      horse.lineTo(-0.26, 2.45);
      horse.lineTo(-0.28, 2.77);
      horse.lineTo(0.027, 2.56);
      horse.bezierCurveTo(0.92, 2.42, 0.71, 1.23, 0.65, 0.7);
      horse.closePath();
      put(
        new T.ExtrudeGeometry(horse, {
          depth: 0.35,
          bevelSize: 0.082,
          bevelThickness: 0.135,
          bevelSegments: 6,
          curveSegments: 24,
        }),
        ivory,
        0,
        0,
        -0.175,
      );
      const mane = new T.Shape();
      mane.moveTo(0.05, 2.48);
      mane.bezierCurveTo(0.77, 2.24, 0.679, 1.31, 0.615, 0.77);
      mane.lineTo(0.38, 0.77);
      mane.bezierCurveTo(0.61, 1.82, 0.25, 2.34, 0.05, 2.48);
      for (const s of [-1, 1]) {
        put(new T.ExtrudeGeometry(mane, { depth: 0.012, bevelEnabled: false }), metal, 0, 0, s * 0.312);
        ball(0.065, 2.14, metal, -0.36, s * 0.325);
        ball(0.038, 1.65, metal, -0.75, s * 0.32);
      }
    } else if (kind === 'r') {
      height = 2.65;
      revolve([
        [0, 0.5],
        [0.565, 0.5],
        [0.612, 0.56],
        [0.6, 0.63],
        [0.536, 0.68],
        [0.444, 1.82],
        [0.453, 1.94],
        [0.65, 2.06],
        [0.68, 2.13],
        [0.68, 2.29],
        [0.61, 2.3],
        [0.52, 2.2],
        [0, 2.2],
      ]);
      trim(0.686, 2.14, 0.076);
      trim(0.605, 0.61, 0.038);
      for (let i = 0; i < 6; i++) {
        const tooth = new T.Shape(),
          a = (TAU * i) / 6,
          b = a + 0.67;
        tooth.absarc(0, 0, 0.65, a, b, false);
        tooth.absarc(0, 0, 0.46, b, a, true);
        tooth.closePath();
        put(
          new T.ExtrudeGeometry(tooth, {
            depth: 0.32,
            bevelSegments: 3,
            bevelSize: 0.026,
            bevelThickness: 0.025,
          }),
          ivory,
          0,
          2.278,
          0,
        ).rotation.x = -Math.PI / 2;
      }
    } else {
      const neck = kind === 'p' ? 1.69 : 2.02;
      revolve([
        [0, 0.5],
        [0.583, 0.5],
        [0.6, 0.564],
        [0.567, 0.625],
        [0.475, 0.69],
        [0.4, 0.82],
        [0.306, 1.07],
        [0.253, neck - 0.32],
        [0.248, neck - 0.2],
        [0.28, neck - 0.105],
        [0.468, neck - 0.013],
        [0.465, neck + 0.075],
        [0.381, neck + 0.139],
        [0, neck + 0.137],
      ]);
      trim(0.476, neck + 0.026, 0.072);
      trim(0.338, neck + 0.14, 0.035);
      if (kind === 'p') {
        ball(0.52, 2.32);
        height = 2.84;
      }
      if (kind === 'q') {
        height = 3.18;
        revolve([
          [0.28, 2.11],
          [0.35, 2.21],
          [0.45, 2.41],
          [0.55, 2.57],
          [0.57, 2.64],
          [0, 2.64],
        ]);
        trim(0.446, 2.406, 0.04);
        for (let j = 0; j < 9; j++) {
          const a = (j * TAU) / 9;
          const prong = put(
            new T.BoxGeometry(0.22, 0.45, 0.12),
            metal,
            Math.sin(a) * 0.534,
            2.735,
            Math.cos(a) * 0.534,
          );
          prong.rotation.order = 'YXZ';
          prong.rotation.y = a;
          prong.rotation.x = 0.42;
          ball(0.095, 2.99, metal, Math.sin(a) * 0.645, Math.cos(a) * 0.645);
        }
        ball(0.333, 2.76);
        ball(0.085, 3.14, metal);
      }
      if (kind === 'k') {
        height = 3.39;
        revolve([
          [0.32, 2.12],
          [0.55, 2.5],
          [0.58, 2.72],
          [0.51, 2.8],
          [0.35, 2.834],
          [0, 2.87],
        ]);
        trim(0.564, 2.55);
        put(new T.BoxGeometry(0.15, 0.65, 0.15), metal, 0, 3.09);
        put(new T.BoxGeometry(0.55, 0.15, 0.15), metal, 0, 3.16);
      }
      if (kind === 'b') {
        height = 3.38;
        revolve([
          [0, 2.115],
          [0.28, 2.12],
          [0.412, 2.25],
          [0.45, 2.436],
          [0.412, 2.64],
          [0.3, 2.838],
          [0.09, 3.154],
          [0, 3.236],
        ]);
        ball(0.124, 3.28, metal);
        const stripe = put(new T.BoxGeometry(0.073, 0.54, 0.23), metal, -0.14, 2.715, 0.272);
        stripe.rotation.z = 0.66;
        stripe.rotation.x = -0.38;
      }
    }
    body.position.y = -height / 2;
    root.scale.setScalar(2.9 / height);
    return root;
  }
  // Software projection for browsers that disable WebGL. Rasterize the same meshes
  // once and let the compositor handle the continuous idle animation.
  const stills = {};
  function softFigure(host, kind) {
    if (!window.CanvasRenderingContext2D) return;
    let c = stills[kind];
    if (c) {
      host.append(c);
      host.classList.add('hasModel');
      return;
    }
    const n = 850;
    c = document.createElement('canvas');
    c.width = c.height = n;
    c.className = 'software';
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pixels = ctx.createImageData(n, n),
      dest = new Uint32Array(pixels.data.buffer),
      depth = new Float32Array(n * n);
    ivory ??= surface(false);
    metal ??= surface(true);
    const root = build(kind);
    root.rotation.y = kind === 'n' ? -0.42 : 0.27;
    root.rotation.x = 0.153;
    root.rotation.z = -0.028;
    root.updateMatrixWorld(true);
    root.traverse((node) => {
      if (!node.isMesh) return;
      const material = node.material.matcap.image.getContext('2d');
      const ink = new Uint32Array(material.getImageData(0, 0, 384, 384).data.buffer);
      const geom = node.geometry,
        indices = geom.index?.array;
      const { normal, position } = geom.attributes,
        e = node.matrixWorld.elements;
      const rows = [];
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i);
        const a = normal.getX(i),
          b = normal.getY(i),
          d = normal.getZ(i);
        const Z = e[2] * x + e[6] * y + e[10] * z + e[14],
          scale = (n * 0.27) / (1 - Z / 6.6);
        rows.push([
          n * 0.5 + (e[0] * x + e[4] * y + e[8] * z + e[12]) * scale,
          n * 0.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) * scale,
          Z + 4,
          e[0] * a + e[4] * b + e[8] * d,
          e[1] * a + e[5] * b + e[9] * d,
          e[2] * a + e[6] * b + e[10] * d,
        ]);
      }
      for (let i = 0; i < (indices?.length ?? rows.length); i += 3) {
        const A = rows[indices ? indices[i] : i],
          B = rows[indices ? indices[i + 1] : i + 1],
          C = rows[indices ? indices[i + 2] : i + 2];
        const dx = B[0] - A[0],
          dy = B[1] - A[1],
          ex = C[0] - A[0],
          ey = C[1] - A[1],
          area = dx * ey - dy * ex;
        if (Math.abs(area) < 0.00001) continue;
        const left = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))),
          right = Math.min(n - 1, Math.max(A[0], B[0], C[0]));
        const top = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))),
          bottom = Math.min(n - 1, Math.max(A[1], B[1], C[1]));
        for (let y = top; y <= bottom; y++)
          for (let x = left; x <= right; x++) {
            const u = ((x - A[0]) * ey - (y - A[1]) * ex) / area,
              v = ((y - A[1]) * dx - (x - A[0]) * dy) / area,
              w = 1 - u - v;
            if (u < 0 || v < 0 || w < 0) continue;
            const index = y * n + x,
              Z = A[2] * w + B[2] * u + C[2] * v;
            if (depth[index] >= Z) continue;
            depth[index] = Z;
            const a = A[3] * w + B[3] * u + C[3] * v,
              b = A[4] * w + B[4] * u + C[4] * v,
              d = A[5] * w + B[5] * u + C[5] * v;
            const s = 134 / Math.sqrt(1e-7 + a * a + b * b + d * d);
            dest[index] = ink[Math.floor(192 + a * s) + 384 * Math.floor(192 - b * s)];
          }
      }
    });
    ctx.putImageData(pixels, 0, 0);
    stills[kind] = c;
    host.append(c);
    host.classList.add('hasModel');
  }
  function fallback(host, kind) {
    try {
      softFigure(host, kind);
    } catch {
      host.classList.remove('hasModel');
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    aim = 0;
  }
  function display(host, kind) {
    stop();
    if (disabled || !window.WebGL2RenderingContext) return fallback(host, kind);
    try {
      if (!renderer) {
        canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
        if (!gl) {
          disabled = true;
          return fallback(host, kind);
        }
        renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
        renderer.setSize(680, 680, false);
        scene = new T.Scene();
        cam = new T.PerspectiveCamera(32, 1, 0.1, 24);
        cam.position.set(0, 1.13, 6.45);
        cam.lookAt(0, 0, 0);
        ivory = surface(false);
        metal = surface(true);
      }
      if (current) scene.remove(current);
      current = sculptures[kind] ??= build(kind);
      scene.add(current);
      let prev = -100;
      const start = performance.now(),
        still = reduced();
      const paint = (now) => {
        if (!host.isConnected || page !== 'home') return;
        if (!still) frame = requestAnimationFrame(paint);
        if (!still && (now - prev < 32 || document.hidden || $('cosmos') || modal.open)) return;
        prev = now;
        const t = (now - start) / 1000;
        current.rotation.y =
          (kind === 'n' ? -0.4 : 0) +
          Math.sin(t * 0.72) * 0.25 +
          aim * 0.44 +
          (still ? 0 : Math.exp(-t * 6) * 1.2);
        current.rotation.z = Math.sin(t * 0.83) * 0.047 + aim * 0.09;
        current.rotation.x = 0.06 * Math.sin(0.86 * t);
        current.position.y = 0.064 * Math.sin(1.53 * t);
        renderer.render(scene, cam);
      };
      host.onpointermove = (e) => {
        const rect = host.getBoundingClientRect();
        aim = (e.clientX - rect.left) / rect.width - 0.5;
      };
      host.onpointerleave = () => (aim = 0);
      host.append(canvas);
      paint(start);
      host.classList.add('hasModel');
    } catch {
      disabled = true;
      stop();
      canvas?.remove();
      fallback(host, kind);
    }
  }
  return { display, stop };
})();
