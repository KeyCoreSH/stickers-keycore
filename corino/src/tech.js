// Objetos das seis ações tecnológicas. Coordenadas no espaço local do personagem.
// As poses dependem apenas de t (segundos), inclusive ao retroceder a gravação.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { sin, cos, PI } = Math;
const vec = p => new THREE.Vector3(...p);

function add(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function group(parent, name, x = 0, y = 0, z = 0) {
  const g = add(parent, new THREE.Group(), x, y, z);
  g.name = name;
  return g;
}
function solid(parent, shape, material, x, y, z) {
  return add(parent, new THREE.Mesh(shape, material), x, y, z);
}
function box(parent, mat, x, y, z, w, h, d, r = 0) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  return solid(parent, geo, mat, x, y, z);
}
function orb(parent, mat, x, y, z, radius) {
  return solid(parent, new THREE.SphereGeometry(radius, 20, 14), mat, x, y, z);
}
function disc(parent, mat, x, y, z, radius, height, axis = 'y') {
  const shape = new THREE.CylinderGeometry(radius, radius, height, 32);
  if (axis === 'z') shape.rotateX(PI / 2);
  if (axis === 'x') shape.rotateZ(PI / 2);
  return solid(parent, shape, mat, x, y, z);
}
function ring(parent, mat, x, y, z, radius, thickness, axis = 'z') {
  const shape = new THREE.TorusGeometry(radius, thickness, 8, 36);
  if (axis === 'y') shape.rotateX(PI / 2);
  if (axis === 'x') shape.rotateY(PI / 2);
  return solid(parent, shape, mat, x, y, z);
}
function wire(parent, mat, radius, ...points) {
  const path = points.length === 2
    ? new THREE.LineCurve3(vec(points[0]), vec(points[1]))
    : new THREE.CatmullRomCurve3(points.map(vec));
  return solid(parent, new THREE.TubeGeometry(path, points.length === 2 ? 1 : 24, radius, 8, false), mat, 0, 0, 0);
}
// Agrupa detalhes repetidos (teclas, pinos e ranhuras) numa única malha estática.
function copies(parent, mat, size, positions) {
  const unit = new THREE.BoxGeometry(...size).toNonIndexed().attributes;
  const p = [], n = [];
  for (const [x, y, z, rot = 0] of positions) {
    const c = cos(rot), s = sin(rot);
    for (let i = 0; i < unit.position.count; i++) {
      const a = unit.position.getX(i), b = unit.position.getY(i);
      const u = unit.normal.getX(i), v = unit.normal.getY(i);
      p.push(x + a*c - b*s, y + a*s + b*c, z + unit.position.getZ(i));
      n.push(u*c - v*s, u*s + v*c, unit.normal.getZ(i));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  solid(parent, geometry, mat, 0, 0, 0);
}
function palette() {
  const matte = (color, metalness = 0.07, roughness = 0.44) =>
    new THREE.MeshStandardMaterial({color, metalness, roughness});
  const light = color => new THREE.MeshBasicMaterial({color});
  const translucent = (color, opacity) => new THREE.MeshBasicMaterial({
    color, transparent: true, depthWrite: false, opacity, side: THREE.DoubleSide, forceSinglePass: true
  });
  return {
    ice: matte(0xf1f3f8), silver: matte(0xcad0dc, 0.26, 0.33),
    alloy: matte(0x8c94aa, 0.36, 0.28), dark: matte(0x394050),
    rubber: matte(0x272a36, 0.03, 0.77), black: matte(0x161b2c),
    aqua: light(0x59f3fc), white: light(0xe9ffff), teal: matte(0x1296a9),
    brass: matte(0xf1ba64, 0.28, 0.26), orange: matte(0xff912e),
    board: matte(0x117457), etch: matte(0x4db895),
    glass: translucent(0x93c9ff, 0.13), blur: translucent(0x3b475b, 0.115),
    beam: translucent(0x55e9fb, 0.16), net: light(0x27cde9),
    node: new THREE.MeshStandardMaterial({color: 0x09b4d8, roughness: 0.18, emissive: 0x004d75}),
  };
}

function coding(root, m) {
  const laptop = group(root, 'Notebook', 0.071, 0.381, 0.912);
  laptop.rotation.set(0.20, 0.675, 0, 'YXZ');
  box(laptop, m.silver, 0, 0, 0, 0.96, 0.055, 0.53, 0.026);
  box(laptop, m.alloy, 0, 0.029, 0.063, 0.862, 0.009, 0.306, 0.004);
  const keys = [];
  for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) {
    keys.push([(i - 5)*0.075, 0.038, j*0.07 - 0.04]);
  }
  copies(laptop, m.dark, [0.064, 0.013, 0.057], keys);
  box(laptop, m.alloy, 0, 0.029, -0.174, 0.267, 0.005, 0.128, 0.002);
  disc(laptop, m.alloy, 0, 0.043, 0.235, 0.029, 0.835, 'x');
  for (const z of [-0.06, 0.025]) box(laptop, m.black, -0.479, 0, z, 0.005, 0.015, 0.055, 0.002);
  const lid = group(laptop, 'Tampa', 0, 0.035, 0.235);
  lid.rotation.x = 0.20;
  box(lid, m.silver, 0, 0.291, 0, 0.96, 0.582, 0.044, 0.022);
  box(lid, m.rubber, 0, 0.29, -0.022, 0.918, 0.531, 0.014, 0.007);
  // Código em relevo na tampa e linhas coloridas na tela, visíveis ao girar o modelo.
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) wire(lid, m.aqua, 0.014,
      [side*0.171, 0.29, 0.025], [side*0.087, 0.29 + end*0.07, 0.025]);
  }
  wire(lid, m.aqua, 0.014, [-0.052, 0.19, 0.025], [0.052, 0.39, 0.025]);
  for (let i = 0; i < 8; i++) {
    const w = 0.15 + (i*0.17) % 0.38;
    box(lid, [m.aqua, m.white, m.silver][i%3], 0.375 - w/2 - (i%3)*0.045, 0.475 - i*0.051, -0.031, w, 0.014, 0.004);
  }
  const cursor = box(lid, m.aqua, 0.35, 0.063, -0.031, 0.053, 0.016, 0.004);
  // Não usar localToWorld aqui. As mãos são posicionadas antes da câmera e da rotação externa.
  const hand = (x, y, z) => new THREE.Vector3(x,y,z).applyQuaternion(laptop.quaternion).add(laptop.position).toArray();
  return t => {
    cursor.visible = sin(6.5*t) > 0;
    return {
      left: hand(-0.344 + 0.035*sin(5*t), 0.212 + 0.036*sin(17*t), -0.040 + 0.023*cos(3*t)),
      right: hand(0.236 + 0.035*cos(4*t), 0.211 + 0.037*cos(19*t), -0.003 + 0.031*sin(3*t)),
    };
  };
}

function robot(root, m) {
  const car = group(root, 'Rover', -0.104, 0, 0.95);
  car.rotation.y = -0.24;
  box(car, m.ice, 0, 0.224, 0, 0.51, 0.33, 0.576, 0.055);
  box(car, m.teal, 0, 0.292, 0, 0.517, 0.035, 0.525, 0.017);
  box(car, m.dark, 0, 0.222, 0.285, 0.33, 0.173, 0.055, 0.025);
  disc(car, m.black, 0, 0.222, 0.32, 0.077, 0.033, 'z');
  const lamp = disc(car, m.aqua, 0, 0.222, 0.34, 0.043, 0.008, 'z');
  disc(car, m.white, -0.009, 0.237, 0.347, 0.013, 0.006, 'z');
  const ridges = [];
  for (let i=0;i<20;i++) {
    const a = i*PI/10;
    ridges.push([0.134*cos(a), 0.134*sin(a), 0, a]);
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const wheel = group(car, 'Roda', side*0.313, 0.14, end*0.157);
      wheel.rotation.y = side*PI/2;
      disc(wheel, m.rubber, 0, 0, 0, 0.135, 0.112, 'z');
      copies(wheel, m.dark, [0.011, 0.026, 0.109], ridges);
      disc(wheel, m.silver, 0, 0, 0.058, 0.091, 0.01, 'z');
      disc(wheel, m.alloy, 0, 0, 0.065, 0.035, 0.01, 'z');
      disc(car, m.alloy, side*0.195, 0.223+end*0.109, 0.289, 0.014, 0.009, 'z');
    }
  }
  disc(car, m.alloy, 0, 0.396, 0, 0.047, 0.015);
  const tool = group(root, 'Chave', -0.104, 0.405, 0.95);
  disc(tool, m.alloy, 0, 0.099, 0, 0.015, 0.208);
  disc(tool, m.silver, 0, 0.229, 0, 0.033, 0.094);
  disc(tool, m.orange, 0, 0.406, 0, 0.071, 0.284);
  for (let i=0;i<4;i++) ring(tool, m.brass, 0, 0.305 + i*0.033, 0, 0.071, 0.005, 'y');
  box(tool, m.dark, 0, 0.38, 0.071, 0.028, 0.122, 0.007, 0.003);
  return t => {
    const angle = 0.718 + 0.066*sin(4*t);
    tool.rotation.set(0, 1.25*sin(6*t), angle, 'ZXY');
    lamp.scale.setScalar(0.87 + 0.13*sin(6*t));
    return {
      left: [-0.104 - 0.554*sin(angle), 0.405 + 0.554*cos(angle), 0.95],
      right: [0.217, 0.458 + 0.008*cos(4*t), 0.917],
    };
  };
}

function ai(root, m) {
  const projector = group(root, 'Projetor', 0.98, 0.93, 0.49);
  disc(projector, m.alloy, 0, 0, 0, 0.207, 0.087);
  disc(projector, m.silver, 0, 0.039, 0, 0.199, 0.022);
  disc(projector, m.dark, 0, 0.052, 0, 0.148, 0.012);
  disc(projector, m.aqua, 0, 0.059, 0, 0.096, 0.009);
  box(projector, m.aqua, 0, 0, 0.206, 0.087, 0.016, 0.005, 0.002);
  const beam = solid(projector, new THREE.CylinderGeometry(0.236,0.075,0.284,32,1,true), m.beam, 0,0.206,0);
  const net = group(projector, 'Rede', 0, 0.535, 0);
  const points = [[0,0.30,0],[0,-0.26,0],[0,0,0]];
  for (let i=0; i<5; i++) {
    const a = 2*PI*i/5;
    points.push([0.259*cos(a), 0.049*sin(2*a), 0.259*sin(a)]);
  }
  points.forEach((p, i) => {
    const r = i === 2 ? 0.084 : 0.047;
    orb(net, m.node, ...p, r);
    if (i >= 3) {
      for (const j of [0,1,2,i === 7 ? 3 : i + 1]) wire(net, m.net, 0.006, p, points[j]);
    }
  });
  return t => {
    projector.position.y = 0.93 + 0.023*sin(2.8*t);
    net.position.y = 0.547 + 0.032*sin(2.8*t + 0.8);
    net.rotation.set(0.33 + 0.1*sin(t), 0.8*t, -0.13);
    beam.scale.y = 1 + 0.13*sin(2.8*t);
    return {
      left: [-0.251 + 0.057*sin(2.8*t), 0.721 + 0.037*sin(2.8*t), 0.711],
      right: [0.963, projector.position.y - 0.17, 0.49],
    };
  };
}

function drone(root, m) {
  const craft = group(root, 'Drone', -0.94, 1.94, 0.33);
  craft.scale.setScalar(0.94);
  box(craft, m.ice, 0, 0, 0, 0.246, 0.123, 0.264, 0.05);
  box(craft, m.dark, 0, -0.062, 0.087, 0.164, 0.11, 0.145, 0.035);
  disc(craft, m.black, 0, -0.063, 0.158, 0.055, 0.038, 'z');
  disc(craft, m.teal, 0, -0.063, 0.18, 0.037, 0.008, 'z');
  disc(craft, m.aqua, -0.007, -0.056, 0.187, 0.013, 0.006, 'z');
  const rotors = [];
  for (const i of [-1,1]) for (const j of [-1,1]) {
    const x = i*0.233, z = j*0.198;
    wire(craft, m.alloy, 0.031, [0, 0.002, 0], [x, 0.003, z]);
    disc(craft, m.dark, x, 0.014, z, 0.055, 0.082);
    disc(craft, m.aqua, x, 0, z, 0.056, 0.016);
    disc(craft, m.silver, x, 0.071, z, 0.028, 0.061);
    disc(craft, m.blur, x, 0.082, z, 0.147, 0.004);
    const rotor = box(craft, m.dark, x, 0.087, z, 0.289, 0.009, 0.028, 0.004);
    rotors.push(rotor);
  }
  const remote = group(root, 'Controle', 0, 0.609, 0.82);
  box(remote, m.dark, 0, 0, 0, 0.65, 0.227, 0.234, 0.067);
  box(remote, m.aqua, 0, 0, 0.118, 0.125, 0.021, 0.009, 0.004);
  const sticks = [];
  for (const i of [-1,1]) {
    disc(remote, m.rubber, 0.16*i, 0.113, 0, 0.075, 0.029);
    const stick = group(remote, 'Controle_Eixo', 0.16*i, 0.125, 0);
    disc(stick, m.alloy, 0, 0.043, 0, 0.016, 0.089);
    orb(stick, m.rubber, 0, 0.103, 0, 0.041);
    sticks.push(stick);
  }
  return t => {
    craft.position.set(-0.902 + 0.039*sin(2*t), 1.971 + 0.088*cos(2.9*t), 0.33 + 0.063*sin(1.9*t));
    craft.rotation.set(0.415 + 0.061*cos(3*t), 0.33 + 0.185*cos(2*t), -0.087*sin(2*t));
    rotors.forEach((r,i) => { r.rotation.y = (i === 1 || i === 2 ? 1 : -1)*44*t + i; });
    sticks[0].rotation.z = sin(t*3.5)*0.31;
    sticks[1].rotation.x = cos(t*3.2)*0.35;
    remote.rotation.z = 0.065*sin(2*t);
    return {
      left: [-0.373, 0.602 - 0.024*sin(2*t), 0.863],
      right: [0.373, 0.602 + 0.024*sin(2*t), 0.863],
    };
  };
}

function inspect(root, m) {
  const magnifier = group(root, 'Lupa', -0.296, 1.128, 0.904);
  ring(magnifier, m.alloy, 0, 0, 0, 0.207, 0.023);
  ring(magnifier, m.silver, 0, 0, 0.014, 0.204, 0.013);
  disc(magnifier, m.glass, 0, 0, 0.003, 0.194, 0.01, 'z');
  wire(magnifier, m.white, 0.008, [-0.142,0.075,0.022],[-0.113,0.114,0.022],[-0.067,0.145,0.022]);
  wire(magnifier, m.silver, 0.038, [-0.123,-0.167,0], [-0.203,-0.272,0]);
  wire(magnifier, m.dark, 0.055, [-0.194,-0.258,0], [-0.304,-0.404,0]);
  const pcb = group(root, 'Circuito', 0.256, 0.569, 0.811);
  box(pcb, m.board, 0, 0, 0, 0.604, 0.437, 0.041, 0.019);
  box(pcb, m.black, 0, 0, 0.034, 0.186, 0.188, 0.044, 0.011);
  disc(pcb, m.alloy, -0.063, 0.063, 0.057, 0.013, 0.003, 'z');
  const pins = [], contacts = [], traces = [];
  for (const side of [-1,1]) {
    for (let j=-2; j<=2; j++) {
      pins.push([j*0.034, side*0.108, 0.03], [side*0.108, j*0.034, 0.03, PI/2]);
      traces.push([j*0.034, side*0.143, 0.021], [side*0.143, j*0.034, 0.021, PI/2]);
    }
    for (let i=-4; i<=4; i++) contacts.push([i*0.052, side*0.18, 0.024]);
    for (const sy of [-1,1]) {
      disc(pcb, m.brass, side*0.261, sy*0.18, 0.023, 0.019, 0.004, 'z');
      disc(pcb, m.black, side*0.261, sy*0.18, 0.026, 0.009, 0.002, 'z');
      box(pcb, m.dark, side*0.213, sy*0.088, 0.03, 0.058, 0.056, 0.017);
    }
  }
  copies(pcb, m.brass, [0.015, 0.034, 0.01], pins);
  copies(pcb, m.brass, [0.028, 0.035, 0.007], contacts);
  copies(pcb, m.etch, [0.006, 0.072, 0.003], traces);
  return t => {
    magnifier.position.x = -0.296 + 0.028*sin(1.87*t);
    magnifier.position.y = 1.128 + 0.02*cos(2.25*t);
    pcb.rotation.set(-0.158, -0.21 + 0.126*sin(2*t), 0.21 + 0.043*sin(2.2*t));
    return {
      left: [magnifier.position.x - 0.286, magnifier.position.y - 0.378, 0.904],
      right: [0.593, 0.515 + 0.019*sin(2*t), 0.801],
    };
  };
}

function support(root, m) {
  const phones = group(root, 'Headset');
  wire(phones, m.dark, 0.053, [-0.938,1.159,0.1],[-0.842,1.614,-0.044],
    [-0.581,1.79,-0.294],[0,1.852,-0.452],[0.581,1.79,-0.294],
    [0.842,1.614,-0.044],[0.938,1.159,0.1]);
  for (const i of [-1,1]) {
    const pad = group(phones, 'Fone', i*0.917, 1.13, 0.155);
    pad.rotation.y = -i*0.419;
    disc(pad, m.rubber, 0,0,0,0.235,0.15,'x');
    disc(pad, m.alloy, i*0.083,0,0,0.214,0.046,'x');
    disc(pad, m.aqua, i*0.119,0,0,0.197,0.028,'x');
    disc(pad, m.dark, i*0.151,0,0,0.186,0.052,'x');
  }
  wire(phones, m.alloy, 0.018, [0.944,1.05,0.353],[0.873,0.938,0.535],
    [0.57,0.869,0.757],[0.263,0.871,0.817]);
  const mic = orb(phones, m.rubber, 0.249,0.872,0.819,0.061);
  mic.scale.x = 1.52;
  const tablet = group(root, 'Tablet', 0.356,0.491,0.752);
  box(tablet, m.silver, 0,0,0,0.415,0.544,0.051,0.026);
  disc(tablet, m.black, -0.142,0.209,0.029,0.026,0.011,'z');
  disc(tablet, m.teal, -0.142,0.209,0.036,0.012,0.003,'z');
  box(tablet, m.dark, 0,0,-0.026,0.373,0.493,0.014,0.007);
  return t => {
    tablet.rotation.set(0.256 + 0.054*sin(2*t), -0.27, -0.147);
    return {
      left: [-1.01 - 0.015*sin(4*t), 1.116 + 0.025*cos(3*t), 0.425],
      right: [0.604, 0.445, 0.739],
    };
  };
}

/** Cria os seis conjuntos. update(t, estado) devolve as posições das mãos ou null. */
export function createTech() {
  const root = new THREE.Group();
  root.name = 'Corino_Tech';
  const materials = palette();
  const entries = new Map();
  for (const [key, build] of Object.entries({ coding, robot, ai, drone, inspect, support })) {
    const node = group(root, 'Corino_' + key);
    node.visible = false;
    entries.set(key, {node, pose: build(node, materials)});
  }
  let active;
  function update(t, state) {
    const next = entries.get(state);
    if (next !== active) {
      if (active) active.node.visible = false;
      active = next;
      if (active) active.node.visible = true;
    }
    return active ? active.pose(t) : null;
  }
  return { root, update };
}
