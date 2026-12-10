import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const metal = (color, roughness = 0.28, metalness = 0.94) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function assembly() {
  const body = new T.Group(),
    silver = metal(0xb7bec0),
    edge = metal(0xe6eaed, 0.17),
    dark = metal(0x383f45, 0.34),
    inset = metal(0x151f24, 0.42),
    cyan = metal(0x62ccce, 0.24, 0.62);
  function hoop(radius, width, depth, rotation, count) {
    const group = new T.Group();
    group.rotation.set(...rotation);
    body.add(group);
    const r = radius,
      w = width,
      d = depth,
      bevel = 0.027;
    const profile = [
      [r - w, -d + bevel],
      [r - w + bevel, -d],
      [r - bevel, -d],
      [r, -d + bevel],
      [r, d - bevel],
      [r - bevel, d],
      [r - w + bevel, d],
      [r - w, d - bevel],
      [r - w, -d + bevel],
    ];
    const geom = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      180,
    );
    mesh(group, geom, silver);
    function stripe(rad, height, tube, mat) {
      const band = mesh(
        group,
        new T.TorusGeometry(rad, tube, 8, 160),
        mat,
        0,
        height,
      );
      band.rotation.x = Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      stripe(r + 0.002, side * d * 0.56, 0.012, inset);
      stripe(r - w + 0.028, side * d, 0.008, edge);
      stripe(r - 0.036, side * d, 0.008, dark);
    }
    // Instance the etched markings so each ring uses one draw call for its scale.
    const markings = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      metal(0xffffff, 0.42),
      count * 2,
    );
    const stamp = new T.Object3D();
    let index = 0;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2,
        major = i % 5 === 0;
      stamp.rotation.y = angle;
      stamp.scale.set(major ? 0.023 : 0.014, 0.009, w * (major ? 0.67 : 0.42));
      for (const side of [-1, 1]) {
        stamp.position.set(
          Math.sin(angle) * (r - w / 2),
          side * (d + 0.003),
          Math.cos(angle) * (r - w / 2),
        );
        stamp.updateMatrix();
        markings.setMatrixAt(index, stamp.matrix);
        markings.setColorAt(index++, i % 15 === 0 ? cyan.color : inset.color);
      }
    }
    group.add(markings);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const lug = mesh(
        group,
        new RoundedBoxGeometry(0.22, 2 * d + 0.13, 0.37, 2, 0.035),
        dark,
        Math.sin(a) * (r - w / 2),
        0,
        Math.cos(a) * (r - w / 2),
      );
      lug.rotation.y = a;
      for (const sign of [-1, 1])
        mesh(
          lug,
          new T.CylinderGeometry(0.057, 0.057, 0.025, 8),
          edge,
          0,
          sign * (d + 0.074),
          0,
        );
    }
  }
  hoop(2.14, 0.28, 0.155, [0.95, 0.28, -0.64], 120);
  hoop(1.79, 0.23, 0.14, [0.2, 0.2, 1.08], 100);
  hoop(1.43, 0.24, 0.12, [1.12, -0.42, 0.87], 80);
  const core = mesh(body, new T.IcosahedronGeometry(0.98, 0), dark);
  core.rotation.set(0.12, 0.44, 0.1);
  const wire = new T.LineSegments(
    new T.EdgesGeometry(core.geometry),
    new T.LineBasicMaterial({ color: 0x85cbcc }),
  );
  core.add(wire);
  const pos = core.geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 3) {
    const vs = [0, 1, 2].map((k) =>
        new T.Vector3().fromBufferAttribute(pos, i + k),
      ),
      c = vs.reduce((a, v) => a.add(v), new T.Vector3()).multiplyScalar(1 / 3);
    const points = vs.flatMap((v) =>
      v
        .sub(c)
        .multiplyScalar(0.84)
        .add(c.clone().multiplyScalar(1.035))
        .toArray(),
    );
    const panel = new T.BufferGeometry();
    panel.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    panel.computeVertexNormals();
    mesh(core, panel, i % 9 === 0 ? cyan : silver);
  }
  return body;
}
function circuit(select) {
  const model = new T.Group(),
    board = metal(0x175453, 0.55, 0.3),
    black = metal(0x22282b, 0.6, 0.1),
    silver = metal(0xbcc6c7),
    screen = metal(0x95bf82, 0.5, 0.15);
  function part(name, x, y, z, w, h, d, mat) {
    const p = mesh(
      model,
      new RoundedBoxGeometry(w, h, d, 2, 0.035),
      mat,
      x,
      y,
      z,
    );
    p.userData.name = name;
    return p;
  }
  part("Arduino Uno", 0, -0.08, 0, 4.4, 0.15, 2.85, board);
  part("LCD", -0.95, 0.1, -0.3, 1.8, 0.16, 0.83, black);
  part("LCD", -0.95, 0.21, -0.3, 1.5, 0.03, 0.56, screen);
  part("Keypad", 1.04, 0.12, 0, 1.35, 0.14, 1.77, black);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      part(
        "Keypad",
        0.57 + c * 0.31,
        0.23,
        -0.61 + r * 0.39,
        0.23,
        0.09,
        0.29,
        c === 3 ? board : silver,
      );
  const buzzer = mesh(
    model,
    new T.CylinderGeometry(0.25, 0.25, 0.26, 24),
    black,
    -1.35,
    0.15,
    0.73,
  );
  buzzer.userData.name = "Buzzer";
  part("Tilt sensor", -0.4, 0.2, 0.8, 0.57, 0.23, 0.26, silver);
  part("Arduino Uno", -1.9, 0.19, -1, 0.43, 0.36, 0.42, silver);
  model.rotation.set(0.55, -0.28, -0.05);
  return model;
}
export function mount(host, onSelect) {
  const hardware = !!onSelect;
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: !hardware,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  const scene = new T.Scene(),
    env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer),
    map = pmrem.fromScene(env, 0.025);
  scene.environment = map.texture;
  env.dispose();
  pmrem.dispose();
  const model = hardware ? circuit(onSelect) : assembly();
  scene.add(model);
  const light = new T.DirectionalLight(0xe6ffff, 2.5);
  light.position.set(-3, 5, 4);
  scene.add(light);
  const rim = new T.DirectionalLight(0x85dcde, 1.6);
  rim.position.set(4, 1, -3);
  scene.add(rim);
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, hardware ? 2.4 : 0, hardware ? 5.6 : 9.15);
  camera.lookAt(0, 0, 0);
  host.append(renderer.domElement);
  let frame = 0,
    last = 0,
    phase = 0,
    visible = false,
    drag = null,
    turn = 0,
    px = 0,
    py = 0;
  function size() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.position.z = (hardware ? 5.6 : 9.15) / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }
  new ResizeObserver(size).observe(host);
  size();
  function draw(time) {
    if (!visible || document.hidden) return;
    phase += Math.min(0.05, (time - last) / 1000);
    last = time;
    if (!hardware) {
      model.rotation.y +=
        (turn + Math.sin(phase * 0.2) * 0.18 + px * 0.18 - model.rotation.y) *
        0.07;
      model.rotation.x +=
        (py * 0.12 + Math.min(scrollY / 2000, 0.3) - model.rotation.x) * 0.07;
      model.rotation.z = 0.06 * Math.sin(phase * 0.24);
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !hardware)
      frame = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(host);
  document.addEventListener("visibilitychange", sync);
  host.addEventListener("pointermove", (e) => {
    const rect = host.getBoundingClientRect();
    px = (e.clientX - rect.left) / rect.width - 0.5;
    py = (e.clientY - rect.top) / rect.height - 0.5;
    if (drag !== null) {
      turn += (e.clientX - drag) * 0.012;
      drag = e.clientX;
    }
  });
  host.addEventListener("pointerleave", () => {
    px = py = 0;
  });
  if (!hardware) {
    host.tabIndex = 0;
    host.setAttribute("role", "group");
    host.setAttribute(
      "aria-label",
      "Orbital assembly. Drag or use left and right arrow keys to rotate.",
    );
    host.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        turn += e.key === "ArrowLeft" ? -0.25 : 0.25;
      }
    });
    host.onpointerdown = (e) => {
      drag = e.clientX;
      host.setPointerCapture(e.pointerId);
    };
    host.onlostpointercapture = () => (drag = null);
    host.onpointerup = () => (drag = null);
    document.querySelector("#gesture").textContent = "DRAG TO ROTATE";
    host.querySelector("img").hidden = true;
  } else
    host.addEventListener("click", (e) => {
      const b = host.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          1 - ((e.clientY - b.top) / b.height) * 2,
        ),
        camera,
      );
      const hit = ray.intersectObjects(model.children)[0];
      if (hit?.object.userData.name) onSelect(hit.object.userData.name);
    });
  renderer.domElement.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    renderer.domElement.hidden = true;
    const fallback = host.querySelector("img");
    if (fallback) fallback.hidden = false;
    else host.hidden = true;
  });
}
