const THREE_CDN = 'https://unpkg.com/three@0.170.0';

/**
 * The GLB has no skeleton or clips and every part's origin sits at the feet, so the page re-pivots
 * the limbs onto joints (shoulders, hips, neck, wing roots) and drives the animation from JS.
 *
 * `dance` loops four dance moves; `think` sits the bot down, chin on hand, with a thought bubble.
 */
export type BotAnimationMode = 'dance' | 'think';

export function buildDancingBotHtml(modelBase64: string, mode: BotAnimationMode = 'dance'): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; height: 100%; }
  canvas { display: block; width: 100%; height: 100%; }
  .bubble { position: absolute; top: 6%; right: 4%; display: ${mode === 'think' ? 'flex' : 'none'}; gap: 4px;
    padding: 5px 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.92); }
  .bubble::after { content: ''; position: absolute; left: 2px; bottom: -7px; width: 7px; height: 7px;
    border-radius: 50%; background: rgba(255, 255, 255, 0.92); }
  .bubble span { width: 5px; height: 5px; border-radius: 50%; background: #0f766e; animation: dot 1.2s infinite ease-in-out; }
  .bubble span:nth-child(2) { animation-delay: 0.2s; }
  .bubble span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes dot { 0%, 80%, 100% { opacity: 0.3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
</style>
<script type="importmap">
  { "imports": { "three": "${THREE_CDN}/build/three.module.js", "three/addons/": "${THREE_CDN}/examples/jsm/" } }
</script>
</head>
<body>
<div class="bubble"><span></span><span></span><span></span></div>
<script>
  window.__paused = false;
  window.setBotPaused = function (p) {
    window.__paused = Boolean(p);
    if (!window.__paused && window.__resumeBot) window.__resumeBot();
  };
</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const b64 = ${JSON.stringify(modelBase64)};
const bin = atob(b64);
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const THINK = ${mode === 'think'};
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
// Thinking: closer, framing the seated bot left of centre so the bubble has room on the right.
if (THINK) { camera.position.set(0.12, 0.5, 2.3); camera.lookAt(0.12, 0.42, 0); }
else { camera.position.set(0, 0.62, 3.1); camera.lookAt(0, 0.5, 0); }
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2.2));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(1.5, 2.5, 2.5);
scene.add(key);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Soft blob shadow on the floor.
const sc = document.createElement('canvas');
sc.width = sc.height = 64;
const g = sc.getContext('2d');
const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
grad.addColorStop(0, 'rgba(0,0,0,0.45)');
grad.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(0.7, 0.7),
  new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2;
scene.add(shadow);

/** Moves obj under a new group whose origin is the joint, so rotating the group swings obj around it. */
function pivot(obj, parent, joint, parentOrigin) {
  const group = new THREE.Group();
  group.position.copy(joint).sub(parentOrigin);
  parent.add(group);
  for (const o of Array.isArray(obj) ? obj : [obj]) {
    if (!o) continue;
    o.position.sub(joint);
    group.add(o);
  }
  return group;
}

const rig = {};
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes.buffer, '', (gltf) => {
  const model = gltf.scene;
  const root = new THREE.Group();
  scene.add(root);
  const parts = [];
  model.traverse((o) => { if (o.isMesh) parts.push(o); });

  // The GLB's screen-left lower arm ("_R") was exported turned flat, fingers aimed at the camera.
  // Rebuild that forearm, wrist and hand as a mirror of the good side so the hand reads as 3D.
  function mirrorGeometry(src) {
    const geo = src.clone();
    geo.scale(-1, 1, 1);
    const index = geo.index;
    if (index) {
      const a = index.array;
      for (let i = 0; i < a.length; i += 3) {
        const tmp = a[i + 1];
        a[i + 1] = a[i + 2];
        a[i + 2] = tmp;
      }
      index.needsUpdate = true;
    }
    return geo;
  }
  const axleL = parts.find((o) => o.name === 'ShoulderAxle_L');
  const axleR = parts.find((o) => o.name === 'ShoulderAxle_R');
  if (axleL && axleR) {
    const mirrorX = (axleL.position.x + axleR.position.x) / 2;
    const sources = ['Forearm_L', 'WristCuffG_L', 'WristCuffY_L', 'Palm_L', 'Thumb_L'];
    for (let i = 0; i < 4; i++) sources.push('Finger_L' + i, 'Knuckle_L' + i);
    for (const lName of sources) {
      const L = parts.find((o) => o.name === lName);
      const R = parts.find((o) => o.name === lName.replace('_L', '_R'));
      if (!L || !R) continue;
      R.geometry = mirrorGeometry(L.geometry);
      R.position.set(mirrorX * 2 - L.position.x, L.position.y, L.position.z);
      R.scale.copy(L.scale);
      R.rotation.set(0, 0, 0);
    }
  }

  const zero = new THREE.Vector3();
  const taken = new Set();
  const take = (re) => parts.filter((o) => !taken.has(o) && re.test(o.name)).map((o) => { taken.add(o); return o; });
  const boxOf = (list) => { const b = new THREE.Box3(); list.forEach((o) => b.expandByObject(o)); return b; };
  const centerOf = (list) => boxOf(list).getCenter(new THREE.Vector3());

  // The GLB's "_R" parts sit at -x (screen left); rig.*L means screen left so pose() signs stay simple.
  const limbs = (s) => {
    const shoulder = centerOf(take(new RegExp('^Shoulder(Axle|Gear)_' + s + '$')));
    const hip = centerOf(parts.filter((o) => o.name === 'HipJoint_' + s));
    const wingRoot = centerOf(parts.filter((o) => o.name === 'WingRoot_' + s));
    return {
      shoulder, hip, wingRoot,
      arm: take(new RegExp('^((UpperArm|Elbow|ElbowCuff|Forearm|WristCuffG|WristCuffY|Palm|Thumb)_' + s + '|(Finger|Knuckle)_' + s + '[0-9])$')),
      leg: take(new RegExp('^(HipJoint|Thigh|KneeCap|KneeJoint|KneeRim|Shin|ShinCuff|Boot|Sole|ToeCap)_' + s + '$')),
      wing: take(new RegExp('^((Feather|FeatherVein)_' + s + '[0-9].*|WingRoot_' + s + ')$')),
      eye: take(new RegExp('^Eye_' + s + '$')),
    };
  };
  const left = limbs('R'), right = limbs('L');
  const headParts = take(/^(Head|Bezel|Bracket.*|Screen|Ear(Cap|Disc|Rim)_[LR])$/);
  const headBox = boxOf(headParts);
  const neckCenter = centerOf(parts.filter((o) => o.name === 'Neck'));
  const neck = new THREE.Vector3(neckCenter.x, headBox.min.y, neckCenter.z);

  // Torso, pelvis, neck and shoulder pads pivot at the feet so the whole bot can lean and bounce.
  const body = pivot(parts.filter((o) => !taken.has(o)), root, zero, zero);
  rig.head = pivot(headParts, body, neck, zero);
  rig.armL = pivot(left.arm, body, left.shoulder, zero);
  rig.armR = pivot(right.arm, body, right.shoulder, zero);
  rig.legL = pivot(left.leg, root, left.hip, zero);
  rig.legR = pivot(right.leg, root, right.hip, zero);
  rig.wingL = pivot(left.wing, rig.head, left.wingRoot, neck);
  rig.wingR = pivot(right.wing, rig.head, right.wingRoot, neck);
  rig.eyeL = pivot(left.eye, rig.head, centerOf(left.eye), neck);
  rig.eyeR = pivot(right.eye, rig.head, centerOf(right.eye), neck);
  rig.root = root;
  rig.body = body;
});

const BEAT = 0.5;           // seconds per beat (120 BPM)
const BEATS_PER_MOVE = 8;
const MOVES = 4;
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const smooth = (p) => p * p * (3 - 2 * p);
const pos = (v) => Math.max(0, v);

// A pose is a flat set of joint angles/offsets; moves are blended across boundaries.
function pose(move, b) {
  const p = b % 1;
  const s = Math.sin(Math.PI * b);
  const o = { x: 0, y: 0, yaw: 0, roll: 0, squash: 0, armL: 0, armR: 0, armLx: 0, armRx: 0, armLy: 0,
    legL: 0, legR: 0, legLx: 0, legRx: 0, headTilt: 0, headNod: 0, headTurn: 0, wing: 0 };
  if (move === 0) {
    // Sway and wave: lean side to side, raising the arm on the side you lean away from.
    o.x = s * 0.12; o.roll = -s * 0.14; o.y = Math.abs(s) * 0.02;
    o.armL = -(0.25 + 2.0 * pos(s)); o.armR = 0.25 + 2.0 * pos(-s);
    o.legL = -pos(-s) * 0.35; o.legR = pos(s) * 0.35;
    o.headTilt = s * 0.18;
    o.wing = Math.abs(s) * 0.25;
  } else if (move === 1) {
    // Jumping jacks: arms up and legs out on every hop, squash on landing.
    const h = Math.sin(Math.PI * p);
    o.y = h * 0.16; o.squash = Math.pow(1 - h, 4);
    // Arms stop at a diagonal "yay" so the big head doesn't hide them.
    o.armL = -(0.2 + 1.8 * h); o.armR = 0.2 + 1.8 * h;
    o.legL = -h * 0.4; o.legR = h * 0.4;
    o.headNod = -h * 0.12;
    o.wing = h * 0.6;
  } else if (move === 2) {
    // Spin with arms out, one full turn and a hop every two beats.
    const q = (b % 2) / 2;
    const lift = Math.sin(Math.PI * q);
    o.yaw = Math.PI * 2 * ease(q); o.y = lift * 0.12;
    o.armL = -(0.3 + 1.2 * lift); o.armR = 0.3 + 1.2 * lift;
    o.legL = -lift * 0.15; o.legR = lift * 0.15;
    o.wing = lift * 0.45;
  } else {
    // Disco groove: hip twist, one hand pointing up, alternating knee kicks, head nods.
    o.yaw = s * 0.45; o.y = Math.abs(s) * 0.03;
    const point = 0.5 + 0.5 * Math.sin(2 * Math.PI * b);
    o.armR = 0.3 + 1.9 * point; o.armRx = -0.3 * point;
    o.armL = -0.5; o.armLx = 0.6 * Math.abs(s);
    o.legLx = -pos(s) * 0.7; o.legRx = -pos(-s) * 0.7;
    o.headNod = Math.sin(2 * Math.PI * b) * 0.14; o.headTurn = -s * 0.25;
    o.wing = Math.abs(Math.sin(2 * Math.PI * b)) * 0.3;
  }
  return o;
}

// Seated on the floor with legs out front, chin resting on the (pre-bent) screen-left hand,
// other hand on the lap, head tilted up and slowly turning as if mulling something over.
function thinkPose(time) {
  const o = pose(0, 0);
  for (const k in o) o[k] = 0;
  const breathe = Math.sin(time * 1.6);
  o.y = -0.2;
  o.legLx = -1.45; o.legRx = -1.45; o.legL = -0.1; o.legR = 0.1;
  o.armLx = -0.75; o.armLy = 0.75; o.armL = 0.05;
  o.armRx = -1.1; o.armR = -0.3;
  o.headTilt = 0.16 + 0.03 * breathe;
  o.headNod = -0.12;
  o.headTurn = 0.22 + 0.12 * Math.sin(time * 0.5);
  o.squash = 0.12 * (breathe + 1) / 2;
  o.wing = 0.1 + 0.06 * breathe;
  return o;
}

function blend(a, c, w) {
  const out = {};
  for (const k in a) out[k] = a[k] + (c[k] - a[k]) * w;
  return out;
}

let last = performance.now(), t = 0, wobbleVel = 0, wobble = 0, prevRoll = 0;
let nextBlink = 2.5, blinkT = -1, running = true;

// While paused the loop stops entirely; resuming restarts it without a time jump.
window.__resumeBot = () => {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
};

function frame(now) {
  if (window.__paused) { running = false; return; }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;

  if (rig.root) {
    let o;
    if (THINK) {
      o = thinkPose(t);
    } else {
      const b = t / BEAT;
      const move = Math.floor(b / BEATS_PER_MOVE) % MOVES;
      const intoMove = b % BEATS_PER_MOVE;
      o = pose(move, b);
      if (intoMove < 1 && b >= BEATS_PER_MOVE) {
        o = blend(pose((move + MOVES - 1) % MOVES, b), o, smooth(intoMove));
      }
    }

    rig.root.position.set(o.x, o.y, 0);
    rig.root.rotation.set(0, o.yaw, 0);
    rig.body.rotation.set(0, 0, o.roll);
    rig.body.scale.set(1 + 0.1 * o.squash, 1 - 0.12 * o.squash, 1 + 0.1 * o.squash);
    rig.armL.rotation.set(o.armLx, o.armLy, o.armL);
    rig.armR.rotation.set(o.armRx, 0, o.armR);
    rig.legL.rotation.set(o.legLx, 0, o.legL);
    rig.legR.rotation.set(o.legRx, 0, o.legR);
    rig.head.rotation.set(o.headNod, o.headTurn, o.headTilt);

    // Wings flap outward on the beat and lag behind body sway like a spring.
    const roll = o.roll + o.headTilt + o.x * 2;
    wobbleVel += (-wobble * 120 - wobbleVel * 9 - (roll - prevRoll) / Math.max(dt, 1e-3) * 4) * dt;
    wobble += wobbleVel * dt;
    prevRoll = roll;
    const sway = Math.max(-0.4, Math.min(0.4, wobble));
    rig.wingL.rotation.z = o.wing + sway;
    rig.wingR.rotation.z = -o.wing + sway;

    // Blink every few seconds.
    if (blinkT < 0 && t > nextBlink) { blinkT = 0; nextBlink = t + 2 + Math.random() * 3; }
    let eyeY = 1;
    if (blinkT >= 0) { blinkT += dt; eyeY = Math.max(0.1, Math.abs(1 - blinkT / 0.08)); if (blinkT > 0.16) blinkT = -1; }
    rig.eyeL.scale.y = eyeY; rig.eyeR.scale.y = eyeY;

    shadow.position.set(o.x, 0.001, THINK ? 0.12 : 0);
    const lift = Math.max(0, Math.min(1, o.y / 0.16));
    shadow.scale.setScalar(1 - 0.35 * lift);
    shadow.material.opacity = 1 - 0.5 * lift;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script>
</body>
</html>`;
}
