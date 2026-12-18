// Layered LiCoO2 in the R-centred hexagonal setting. Source: Table 2,
// Pinsard-Gaudart et al., J. Cryst. Growth 334 (2011), doi:10.1016/j.jcrysgro.2011.07.024.
(() => {
  "use strict";

  const viewer = document.querySelector("[data-crystal]");
  const canvas = viewer.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const a = 2.8128;
  const c = 14.0272;
  const oxygenHeight = c * (5 / 6 - 0.7604);
  const row = Math.sqrt(3) / 2;
  const atoms = [];
  const bonds = [];
  const faces = [];
  const oxygenSites = new Map();

  function addAtom(type, x, y, z) {
    const index = atoms.length;
    atoms.push({type, x, y, z});
    return index;
  }

  // Six oxygens form an octahedron. Adjacent Co sites share its edges.
  function addOctahedron(x, y, z) {
    const centre = addAtom("Co", x, y, z);
    const vertices = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i + 0.5) * Math.PI / 3;
      const ox = x + a / Math.sqrt(3) * Math.cos(angle);
      const oy = y + a / Math.sqrt(3) * Math.sin(angle);
      const oz = z + (i % 2 ? -oxygenHeight : oxygenHeight);
      const key = [ox, oy, oz].map(value => Math.round(value * 1000)).join(",");
      if (!oxygenSites.has(key)) oxygenSites.set(key, addAtom("O", ox, oy, oz));
      const site = oxygenSites.get(key);
      vertices.push(site);
      bonds.push([centre, site]);
    }
    for (let i = 0; i < 6; i++) {
      faces.push([vertices[i], vertices[(i + 1) % 6], vertices[(i + 2) % 6]]);
    }
    faces.push([vertices[0], vertices[2], vertices[4]], [vertices[1], vertices[3], vertices[5]]);
  }

  // One repeat of the stacking sequence. Clip to a finite illustrative slab.
  for (let layer = -1; layer <= 1; layer++) {
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const x = (i + j / 2 + layer / 2) * a;
        const y = (j + layer / 3) * row * a;
        const z = layer * c / 3;
        if (Math.abs(x) <= 2.65 * a && Math.abs(y) <= 1.10 * a) {
          addOctahedron(x, y, z);
        }
        const lx = x - a / 2;
        const ly = y - a * row / 3;
        if (layer < 1 && Math.abs(lx) <= 2.65 * a && Math.abs(ly) <= 1.10 * a) {
          addAtom("Li", lx, ly, z + c / 6);
        }
      }
    }
  }

  const palette = {
    Co: {radius: 0.535, colors: ["#b7ddff", "#4e99ff", "#1754d7", "#072475", "#3564b2"]},
    O: {radius: 0.27, colors: ["#ffffff", "#f3f9ff", "#c5d9f1", "#7894bd", "#a2b9db"]},
    Li: {radius: 0.395, colors: ["#fffadd", "#ffdb69", "#f6a323", "#c55b0b", "#ffc264"]}
  };
  const initial = {azimuth: 0.29, elevation: 0.29};
  let view = {...initial};
  let frame = 0;

  function project(atom) {
    const u = atom.x * Math.cos(view.azimuth) - atom.y * Math.sin(view.azimuth);
    const v = atom.x * Math.sin(view.azimuth) + atom.y * Math.cos(view.azimuth);
    return {
      x: u,
      y: v * Math.sin(view.elevation) - atom.z * Math.cos(view.elevation),
      depth: v * Math.cos(view.elevation) + atom.z * Math.sin(view.elevation)
    };
  }

  function drawAtom(point, type) {
    const {radius, colors} = palette[type];
    const light = context.createRadialGradient(
      point.x - 0.38 * radius, point.y - 0.47 * radius, 0, point.x, point.y, radius
    );
    const stops = [0, 0.24, 0.60, 0.92, 1];
    colors.forEach((color, index) => light.addColorStop(stops[index], color));
    context.fillStyle = light;
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(18, 55, 107, 0.26)";
    context.lineWidth = 0.018;
    context.stroke();
  }

  function drawFace(p, q, r) {
    const area = (q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y);
    context.beginPath();
    context.moveTo(p.x, p.y);
    context.lineTo(q.x, q.y);
    context.lineTo(r.x, r.y);
    context.closePath();
    context.fillStyle = area > 0 ? "rgba(56, 129, 232, .13)" : "rgba(112, 186, 255, .12)";
    context.fill();
    context.lineWidth = 0.018;
    context.strokeStyle = "rgba(42, 98, 176, .33)";
    context.stroke();
  }

  function drawBond(p, q) {
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy);
    if (length <= palette.Co.radius + palette.O.radius) return;
    context.beginPath();
    const start = (palette.Co.radius - 0.03) / length;
    const end = (palette.O.radius - 0.03) / length;
    context.moveTo(p.x + dx * start, p.y + dy * start);
    context.lineTo(q.x - dx * end, q.y - dy * end);
    context.strokeStyle = "#7199c9";
    context.lineWidth = 0.105;
    context.stroke();
    context.strokeStyle = "#c8dff8";
    context.lineWidth = 0.035;
    context.stroke();
  }

  function render() {
    frame = 0;
    const projected = atoms.map(project);
    const halfWidth = Math.max(10, ...projected.map(point => Math.abs(point.x) + 0.72));
    const halfHeight = Math.max(8.65, ...projected.map(point => Math.abs(point.y) + 0.72));
    const scale = Math.min(canvas.width / (2 * halfWidth), canvas.height / (2 * halfHeight));
    context.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    context.clearRect(-canvas.width / scale, -canvas.height / scale, 2 * canvas.width / scale, 2 * canvas.height / scale);
    const layers = projected.map((point, i) => ({
      depth: point.depth + palette[atoms[i].type].radius * 1.15,
      draw: () => drawAtom(point, atoms[i].type)
    }));
    for (const [i, j, k] of faces) {
      const [p, q, r] = [projected[i], projected[j], projected[k]];
      layers.push({depth: (p.depth + q.depth + r.depth) / 3, draw: () => drawFace(p, q, r)});
    }
    for (const [i, j] of bonds) {
      const [p, q] = [projected[i], projected[j]];
      layers.push({depth: (p.depth + q.depth) / 2 - 0.21, draw: () => drawBond(p, q)});
    }
    layers.sort((a, b) => a.depth - b.depth);
    for (const layer of layers) layer.draw();
  }

  function rotate(dx, dy) {
    view.azimuth += dx;
    view.elevation = Math.min(1.57, Math.max(-1.57, view.elevation + dy));
    if (!frame) frame = requestAnimationFrame(render);
  }

  let drag = null;
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {x: event.clientX, y: event.clientY};
  });
  canvas.addEventListener("pointermove", event => {
    if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    rotate((event.clientX - drag.x) * 0.009, (event.clientY - drag.y) * 0.008);
    drag = {x: event.clientX, y: event.clientY};
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("keydown", event => {
    const shifts = {
      ArrowRight: [0.15, 0],
      ArrowLeft: [-0.15, 0],
      ArrowUp: [0, -0.12],
      ArrowDown: [0, 0.12]
    };
    if (!Object.hasOwn(shifts, event.key)) return;
    event.preventDefault();
    rotate(...shifts[event.key]);
  });
  viewer.querySelector("button").addEventListener("click", () => {
    view = {...initial};
    rotate(0, 0);
  });

  function resize() {
    const density = Math.min(3, Math.max(1.5, window.devicePixelRatio));
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    if (canvas.width && canvas.height) render();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();
  viewer.classList.add("is-ready");
})();
