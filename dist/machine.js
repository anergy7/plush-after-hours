import { layout } from './challenge.js';
import * as T from './vendor/three.module.min.js';
import * as C from './vendor/cannon-es.js';
import { stuffedToy } from './plush.js';
import { studio, tiles, plaque, mural, arcadeRoom, lightRoom, contactMap } from './cabinet-art.js';
import { CanvasRenderer } from './software.js';
import { themes, toys } from './catalog.js';
import { gripScore, inChute, CHUTE as SLOT, TURN as STEPS, LIMITS, SHINY_RATE } from './rules.js';
import { DEFAULT_CONFIG, TOURNAMENT_CONFIG } from './config.js';

let sparkleTex;
function sparkleTexture() {
  if (sparkleTex) return sparkleTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,236,170,0.9)');
  g.addColorStop(1, 'rgba(255,210,120,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(255,255,255,0.95)';
  x.beginPath();
  x.moveTo(32, 2); x.lineTo(35, 29); x.lineTo(62, 32); x.lineTo(35, 35);
  x.lineTo(32, 62); x.lineTo(29, 35); x.lineTo(2, 32); x.lineTo(29, 29);
  x.closePath();
  x.fill();
  sparkleTex = new T.CanvasTexture(c);
  sparkleTex.colorSpace = T.SRGBColorSpace;
  return sparkleTex;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const smooth5 = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// Constant-speed DC gearmotor winch profile with soft cosine acceleration & braking (< 0.45g so load never overshoots!)
function winchCurve(t) {
  const r = 0.24;
  const v = 1 / (1 - r);
  if (t < r) return 0.5 * v * (t - (r / Math.PI) * Math.sin((Math.PI * t) / r));
  if (t > 1 - r) {
    const u = t - (1 - r);
    return v * (0.5 * r + (1 - 2 * r) + 0.5 * (u + (r / Math.PI) * Math.sin((Math.PI * u) / r)));
  }
  return v * (0.5 * r + (t - r));
}
const P = new T.Vector3();
const Qv = new T.Vector3();
const UP = new T.Vector3(0, 1, 0);
const bodyUp = new C.Vec3();
const worldUp = new C.Vec3(0, 1, 0);
const tmpV1 = new C.Vec3();
const tmpV2 = new C.Vec3();
const tmpV3 = new C.Vec3();
const tmpForce = new C.Vec3();
const HOME = { theta: 0.045, phi: 0.245, zoom: 1.26 };

const geometries = {
  box: new T.BoxGeometry(1, 1, 1),
  sphere: new T.SphereGeometry(1, 24, 16),
  cylinder: new T.CylinderGeometry(1, 1, 1, 24),
};
const paint = (opts) => new T.MeshStandardMaterial(opts);
const emit = (c) => new T.MeshBasicMaterial({ color: c });

function attach(g, geometry, m, x, y, z, scx, scy, scz, shadow = true) {
  const mesh = new T.Mesh(geometry, m);
  mesh.position.set(x, y, z);
  mesh.scale.set(scx, scy, scz);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  g.add(mesh);
  return mesh;
}
function meshBox(g, m, x, y, z, a, b, c, shadow = true) {
  return attach(g, geometries.box, m, x, y, z, a, b, c, shadow);
}
function disc(g, m, x, y, z, r, h, shadow = true) {
  return attach(g, geometries.cylinder, m, x, y, z, r, h, r, shadow);
}
function rounded(w, h, r) {
  const s = new T.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function backglass(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 768;
  mural(canvas.getContext('2d'), theme, canvas.width, canvas.height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// Sculpted curved arcade steel claw finger profiles (upper strut & lower tapered curved talon).
function makeUpperLinkGeo() {
  const s = new T.Shape();
  s.moveTo(-0.024, 0.018);
  s.quadraticCurveTo(0.085, -0.028, 0.168, -0.105);
  s.quadraticCurveTo(0.180, -0.122, 0.165, -0.136);
  s.quadraticCurveTo(0.145, -0.148, 0.125, -0.132);
  s.quadraticCurveTo(0.055, -0.068, -0.022, -0.024);
  s.quadraticCurveTo(-0.036, -0.004, -0.024, 0.018);
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -0.016);
  return g;
}

function makeLowerTalonGeo() {
  // Curved precision stainless talon with inner bite contour
  const s = new T.Shape();
  s.moveTo(0.142, -0.106);
  s.quadraticCurveTo(0.194, -0.195, 0.162, -0.305);
  s.quadraticCurveTo(0.132, -0.376, 0.055, -0.432);
  s.quadraticCurveTo(0.034, -0.440, 0.026, -0.422);
  s.quadraticCurveTo(0.024, -0.402, 0.044, -0.388);
  s.quadraticCurveTo(0.102, -0.342, 0.124, -0.285);
  s.quadraticCurveTo(0.144, -0.205, 0.114, -0.125);
  s.quadraticCurveTo(0.122, -0.104, 0.142, -0.106);
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 12,
  });
  g.translate(0, 0, -0.014);
  return g;
}

export const MACHINE_TRAITS = {
  4: { id: 'lowg', gravity: -4.2, friction: 0.44, restitution: 0.14, key: 'traitLowG' },
  7: { id: 'glide', gravity: -9.81, friction: 0.10, restitution: 0.05, key: 'traitGlide' },
  8: { id: 'metal', gravity: -10.5, friction: 0.52, restitution: 0.02, key: 'traitMetal' },
};

export class Machine {
  constructor(el, { onPhase, onCatch, onSound, onTarget, onCallout, onOrb, casual = true, config, mode = 'gallery' }) {
    this.el = el;
    this.mode = mode;
    this.casual = casual;
    this.cfg = casual ? { ...DEFAULT_CONFIG, ...config } : { ...TOURNAMENT_CONFIG };
    this.clawMode = 'normal';
    this.orbRespawn = 0;
    this.sweptInClose = false;
    this.sweepFrom = null;
    this.sweepTo = null;
    this.pityActive = false;
    this.perfectReady = false;
    this.perfectDrop = false;
    this.aimedRef = null;
    this.carrySlip = false;
    this.holdNeed = casual ? 0.44 : 0.25;
    this.luck = 0;
    this.onPhase = onPhase;
    this.onCatch = onCatch;
    this.onSound = onSound;
    this.onTarget = onTarget || (() => {});
    this.onCallout = onCallout || (() => {});
    this.onOrb = onOrb || (() => {});
    this.running = true;
    this.look = { ...HOME };
    this.curLook = { ...HOME };
    this.lookCenter = new T.Vector3(0, 0.98, 0);
    this.curCenter = new T.Vector3(0, 0.98, 0);
    this.phase = 'ready';
    this.pointers = new Map();
    this.moving = new Set();
    this.shake = 0;
    this.chuteFlash = 0;
    this.sparks = [];
    this.sway = { x: 0, z: 0, vx: 0, vz: 0 };
    this.prevAim = { x: -0.38, z: 0.56, vx: 0, vz: 0 };
    this.yBounce = 0;
    this.yBounceVel = 0;
    this.joyTilt = { x: 0, z: 0 };
    this.btnPress = 0;
    this.lastTargetId = -1;
    this.lastLockStrong = false;
    this.touchSounded = false;
    this.slipSounded = false;
    this.acquiredInClose = false;
    this.commandOpen = 1;
    this.tipPoints = [new C.Vec3(), new C.Vec3(), new C.Vec3()];
    this.clawPos = new C.Vec3(0, 2.22, 0);
    this.prevClawPos = new C.Vec3(0, 2.22, 0);
    this.clawVel = new C.Vec3();
    this.holdOffset = new C.Vec3();
    this.targetHoldY = -0.41;
    this.slipProgress = 0;
    this.loadReaction = { x: 0, y: 0, z: 0 };

    let gl;
    const canvas = document.createElement('canvas');
    const attrs = { antialias: true, powerPreference: 'high-performance', alpha: false };
    const context = canvas.getContext('webgl2', attrs);
    try {
      gl = context ? new T.WebGLRenderer({ ...attrs, canvas, context }) : new CanvasRenderer();
    } catch {
      gl = new CanvasRenderer();
    }
    this.gl = gl;
    gl.setPixelRatio(this.pixelRatio());
    gl.shadowMap.enabled = !gl.software;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.09;
    el.append(gl.domElement);

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(41, 1, 0.08, 55);
    if (!gl.software) {
      this.contactTexture = contactMap();
      this.contactPlane = new T.PlaneGeometry(1, 1);
      this.scene.environment = studio(gl);
      this.scene.environmentIntensity = 0.92;
    }

    // Layered boutique showcase lighting
    this.scene.add(new T.HemisphereLight(0xfff4e6, 0x7e6879, 1.08));
    this.key = new T.DirectionalLight(0xffeed9, 2.25);
    this.key.position.set(-2.6, 4.6, 4.9);
    this.key.castShadow = true;
    const small = Math.min(innerWidth || 1024, innerHeight || 1024) < 700;
    this.key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(this.key.shadow.camera, { left: -2.85, right: 2.85, top: 3.25, bottom: -2.7, far: 14.5 });
    this.key.shadow.normalBias = 0.011;
    this.key.shadow.bias = -0.00018;
    this.scene.add(this.key);

    const rim = new T.DirectionalLight(0xd4e0ff, 1.85);
    rim.position.set(4.1, 2.4, -3.2);
    this.scene.add(rim);

    if (!gl.software) {
      // Warm interior canopy showcase light that makes plush sheen & chrome claw gleam
      this.showcaseLight = new T.PointLight(0xfff0d4, 2.3, 6.2, 1.5);
      this.showcaseLight.position.set(0.1, 2.15, 0.35);
      this.scene.add(this.showcaseLight);

      // Subtle themed chute rim accent light (flashes warmly on catch!)
      this.chuteLight = new T.PointLight(0xffc9a8, 0.9, 2.6, 1.8);
      this.chuteLight.position.set(SLOT.x, 0.25, SLOT.z);
      this.scene.add(this.chuteLight);

      // Theatrical follow-spotlight tracking the steel claw & aimed plush!
      this.clawSpot = new T.SpotLight(0xfff1cf, 2.4, 5.2, 0.40, 0.58, 1.3);
      this.clawSpot.position.set(0, 2.35, 0);
      this.scene.add(this.clawSpot);
      this.scene.add(this.clawSpot.target);
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(el);
    this.bindOrbit();
    this.last = performance.now();
    this.tick = this.tick.bind(this);
    requestAnimationFrame(this.tick);
    gl.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.running = false;
      this.el.dispatchEvent(new Event('lost3d'));
    });
  }

  pixelRatio() {
    return Math.min(devicePixelRatio || 1, 2, Math.sqrt(2200000 / Math.max(1, this.el.clientWidth * this.el.clientHeight)));
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.el;
    if (!w || !h) return;
    this.gl.setPixelRatio(this.pixelRatio());
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  bindOrbit() {
    const c = this.gl.domElement;
    let prevDist = 0;
    let startPoint = null;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      startPoint = this.pointers.size === 1 ? [e.clientX, e.clientY] : null;
      prevDist = 0;
    });
    c.addEventListener('pointermove', (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (prevDist) this.zoom((dist - prevDist) * 0.006);
        prevDist = dist;
      } else if (this.pointers.size === 1) {
        this.look.theta = clamp(this.look.theta - (e.clientX - prev[0]) * 0.009, -0.88, 0.88);
        this.look.phi = clamp(this.look.phi + (e.clientY - prev[1]) * 0.007, 0.06, 0.94);
      }
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      c.addEventListener(event, (e) => {
        if (
          event === 'pointerup' &&
          startPoint &&
          this.pointers.size === 1 &&
          Math.hypot(e.clientX - startPoint[0], e.clientY - startPoint[1]) < 5
        ) {
          this.pointAim(e);
        }
        this.pointers.delete(e.pointerId);
        startPoint = null;
        prevDist = 0;
      });
    }
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom(-e.deltaY * 0.0018);
      },
      { passive: false }
    );
  }

  pointAim(e) {
    if (this.phase !== 'ready' || !this.toys) return;
    const bounds = this.gl.domElement.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - bounds.left) / bounds.width) * 2 - 1, 1 - ((e.clientY - bounds.top) / bounds.height) * 2),
      this.camera
    );
    let near = null;
    let dist = Infinity;
    for (const q of this.toys) {
      const center = new T.Vector3(q.b.position.x, q.b.position.y + 0.03, q.b.position.z);
      const p = ray.ray.intersectSphere(new T.Sphere(center, 0.29 * q.scale), new T.Vector3());
      if (p && p.distanceTo(ray.ray.origin) < dist) {
        near = q;
        dist = p.distanceTo(ray.ray.origin);
      }
    }
    if (near) {
      const jit = this.casual ? (this.cfg.tapJitter ?? 0.065) : 0;
      const jAng = Math.random() * Math.PI * 2;
      const jRad = jit * (0.45 + Math.random() * 0.55);
      const tx = near.b.position.x + Math.cos(jAng) * jRad;
      const tz = near.b.position.z + Math.sin(jAng) * jRad;
      const dx = tx - this.aim.x;
      const dz = tz - this.aim.z;
      this.aim.x = clamp(tx, -LIMITS.x, LIMITS.x);
      this.aim.z = clamp(tz, LIMITS.minZ, LIMITS.maxZ);
      this.autoAim = false;
      // Give the claw cable a lively gentle swing when snapping to a tapped plushie
      this.sway.vx = clamp(this.sway.vx - dx * 2.1, -1.6, 1.6);
      this.sway.vz = clamp(this.sway.vz - dz * 2.1, -1.6, 1.6);
      this.onSound('tick');
    }
  }

  zoom(v) {
    this.look.zoom = clamp(this.look.zoom + v, 0.77, 1.44);
  }
  resetView() {
    this.look = { ...HOME };
    this.viewIdx = 0;
  }
  // Cinematic opening: camera sweeps in from a high side angle and settles on the cabinet.
  playIntro() {
    this.curLook = { theta: 0.92, phi: 0.66, zoom: 0.74 };
    this.curCenter.set(0.35, 1.35, 0);
    this.intro = 1;
  }
  cycleView() {
    this.viewIdx = ((this.viewIdx || 0) + 1) % 3;
    this.look = [{ ...HOME }, { theta: -0.62, phi: 0.36, zoom: 1.04 }, { theta: 0.07, phi: 0.88, zoom: 1.1 }][this.viewIdx];
  }

  // Gallery = neutral Pop Mart studio; light = pastel boutique; night = warm midnight arcade parlor.
  applyBackdrop(t = themes[this.index ?? 0]) {
    const night = this.mode === 'night';
    const neutral = this.mode === 'gallery';
    const fogCol = night
      ? new T.Color(t[6]).lerp(new T.Color(0x584b55), 0.55)
      : neutral
        ? new T.Color(0xf3f4f7)
        : new T.Color(t[4]).lerp(new T.Color(0xfff6ef), 0.85);
    this.scene.fog = new T.Fog(fogCol, 7, 18);
    const room = night ? arcadeRoom(t) : lightRoom(t, neutral);
    this.scene.userData.room = room;
    if (!this.gl.software) {
      this.roomTex?.dispose();
      this.roomTex = new T.CanvasTexture(room);
      this.roomTex.colorSpace = T.SRGBColorSpace;
      this.scene.background = this.roomTex;
      this.gl.toneMappingExposure = night ? 1.09 : 1.16;
    }
  }
  setMode(mode) {
    this.mode = mode;
    if (this.scene && this.index !== undefined) this.applyBackdrop();
  }

  setTheme(i, seed, relayState) {
    if (this.phase !== 'ready') return false;
    this.index = i;
    const t = themes[i];
    if (this.cabinet) {
      this.scene.remove(this.cabinet);
      this.cabinet.traverse((o) => {
        if (o.userData.dispose) o.userData.dispose();
      });
    }
    this.sparks = [];
    this.cabinet = new T.Group();
    this.scene.add(this.cabinet);
    this.scene.background = new T.Color(t[6]).lerp(new T.Color(0x584b55), 0.55);
    this.applyBackdrop(t);
    if (!this.gl.software) {
      if (this.chuteLight) this.chuteLight.color.set(t[4]);
    }

    this.buildCabinet(t);
    this.el.dataset.renderer = this.gl.software ? 'canvas' : 'webgl';

    const trait = this.casual ? MACHINE_TRAITS[i] : null;
    this.world = new C.World({ gravity: new C.Vec3(0, trait ? trait.gravity : -9.81, 0) });
    this.world.broadphase = new C.SAPBroadphase(this.world);
    this.world.solver.iterations = 12;
    this.world.allowSleep = true;
    // Soft cotton-stuffed SPOOK contact parameters (with per-machine signature physics in casual mode!)
    const cm = this.world.defaultContactMaterial;
    cm.friction = trait ? trait.friction : 0.64;
    cm.restitution = trait ? trait.restitution : 0.0;
    cm.contactEquationStiffness = 2.4e6;
    cm.contactEquationRelaxation = 4;
    cm.frictionEquationStiffness = 1.2e6;
    cm.frictionEquationRelaxation = 4;

    for (const [x, y, z, a, b, c] of [
      // Playfield floor slabs (right/center + back-left behind chute)
      [0.42, -0.07, 0, 2.5, 0.14, 2.94],
      [-1.25, -0.07, -0.515, 0.84, 0.14, 1.9],
      // Full-height cabinet glass & rear walls (inward 0.09m buffer so ears/horns never clip through glass!)
      [-1.63, 0.9, 0, 0.08, 3.6, 3.0],
      [1.63, 0.9, 0, 0.08, 3.6, 3.0],
      [0, 0.9, -1.38, 3.36, 3.6, 0.08],
      [0, 0.9, 1.41, 3.36, 3.6, 0.08],
      // Chute acrylic guard fence + chute well inner walls down to chute floor
      [-0.83, -0.34, 0.96, 0.05, 1.04, 1.03],
      [-1.25, -0.34, 0.45, 0.86, 1.04, 0.05],
      // Chute floor aligned with visual well bottom
      [-1.25, -0.54, 0.96, 0.90, 0.12, 1.04],
    ]) {
      this.staticBox(x, y, z, a, b, c);
    }

    const sRate = this.casual ? (this.cfg.shinyRate ?? SHINY_RATE) : 0;
    this.toys = [];
    if (relayState?.items?.length) {
      relayState.items.forEach((it, idx) => {
        this.spawn(it.id, it.x, it.z, it.y, idx, !!it.shiny);
        const q = this.toys[this.toys.length - 1];
        if (q) {
          q.b.quaternion.setFromAxisAngle(worldUp, it.yaw || 0);
          q.b.velocity.setZero();
          q.b.angularVelocity.setZero();
        }
      });
      for (let step = 0; step < 3; step++) this.world.step(1 / 100);
      for (const q of this.toys) {
        q.b.velocity.setZero();
        q.b.angularVelocity.setZero();
        q.prevVy = 0;
      }
    } else {
      for (const row of layout(i, seed)) this.spawn(...row, this.casual && Math.random() < sRate);

      // Pre-settle the plush pile so every resident rests with natural heavy weight from frame 1.
      for (let step = 0; step < 52; step++) {
        for (const q of this.toys) {
          if (q.b.position.y <= 0.75) {
            q.b.quaternion.vmult(worldUp, bodyUp);
            q.b.torque.x -= bodyUp.z * 0.85;
            q.b.torque.z += bodyUp.x * 0.85;
          }
        }
        this.world.step(1 / 80);
      }
      for (const q of this.toys) {
        q.b.velocity.scale(0.15, q.b.velocity);
        q.b.angularVelocity.scale(0.15, q.b.angularVelocity);
        q.prevVy = q.b.velocity.y;
      }
      if (this.casual && !relayState?.items?.length) {
        this.orbRespawn = 0;
        this.spawnOrb();
      }
    }

    // Run compliant force-limited claw-plush physics at 100 Hz inside Cannon's substep loop.
    this.world.addEventListener('preStep', () => this.stepClawPhysics(1 / 100));

    let initX = -0.38, initZ = 0.56, autoAim = true;
    if (relayState?.items?.length && this.toys.length) {
      const tgt = this.toys.find((q) => q.d.id === relayState.target) || this.toys[0];
      initX = clamp(tgt.b.position.x + 0.035, -LIMITS.x, LIMITS.x);
      initZ = clamp(tgt.b.position.z + 0.035, LIMITS.minZ, LIMITS.maxZ);
      autoAim = false;
    }
    this.aim = { x: initX, z: initZ };
    this.prevAim = { x: initX, z: initZ, vx: 0, vz: 0 };
    this.sway = { x: 0, z: 0, vx: 0, vz: 0 };
    this.yBounce = 0;
    this.yBounceVel = 0;
    this.loadReaction = { x: 0, y: 0, z: 0 };
    this.autoAim = autoAim;
    this.settle = 0;
    this.angle = 0;
    this.y = 2.22;
    this.openness = 1;
    this.commandOpen = 1;
    this.lastT = 0;
    this.held = null;
    this.slipProgress = 0;
    this.lastTargetId = -1;
    this.buildClaw(t);
    this.clawPos.set(this.aim.x, this.y, this.aim.z);
    this.prevClawPos.copy(this.clawPos);
    this.clawVel.setZero();
    this.updateClaw(0.016);
    return true;
  }

  buildCabinet(t) {
    const g = this.cabinet;
    const primary = paint({ color: t[5], roughness: 0.38, metalness: 0.24 });
    const dark = paint({ color: t[6], roughness: 0.38, metalness: 0.22 });
    const bright = paint({ color: t[4], roughness: 0.30, metalness: 0.16 });
    const led = emit(t[4]);
    const warm = emit(0xffebc8);
    const black = paint({ color: 0x1d1626, roughness: 0.58, metalness: 0.18 });
    const metal = paint({ color: 0xdfe3df, roughness: 0.20, metalness: 0.86 });
    const brass = paint({ color: 0xdfb67e, roughness: 0.24, metalness: 0.82 });
    const well = paint({ color: 0x132022, roughness: 0.88 });
    const matSet = [primary, dark, bright, led, warm, black, metal, brass, well];
    const extraDisposables = [];

    const buildRounded = (w, h, depth, r, x, y, z, m) => {
      const geo = new T.ExtrudeGeometry(rounded(w, h, r), {
        depth,
        bevelEnabled: true,
        bevelSize: 0.045,
        bevelThickness: 0.045,
        bevelSegments: 3,
        curveSegments: 7,
        steps: 1,
      });
      const o = attach(g, geo, m, x, y, z, 1, 1, 1);
      extraDisposables.push(geo);
      return o;
    };

    // Main lower cabinet body & rear bulkhead
    buildRounded(3.6, 1.1, 0.08, 0.12, 0, -0.74, 1.35, primary).userData.layer = 4;
    for (const side of [-1, 1]) meshBox(g, primary, side * 1.77, -0.74, -0.02, 0.12, 1.07, 2.83).userData.layer = 4;
    meshBox(g, dark, 0, -0.74, -1.42, 3.49, 1.07, 0.1).userData.layer = 4;

    // Rear bulkhead & header cornice
    meshBox(g, primary, 0, 2.13, -1.445, 3.48, 0.54, 0.12).userData.layer = 2;
    meshBox(g, brass, 0, 2.40, -1.39, 3.46, 0.028, 0.036).userData.layer = 2.1;

    // Overhead cylindrical X-Y gantry perimeter frame
    for (const z of [-1.44, 1.44]) {
      const tube = disc(g, metal, 0, 2.49, z, 0.032, 3.54);
      tube.rotation.z = Math.PI / 2;
      for (const x of [-1.55, 1.55]) {
        const collar = disc(g, dark, x, 2.49, z, 0.042, 0.042);
        collar.rotation.z = Math.PI / 2;
      }
    }
    for (const x of [-1.72, 1.72]) {
      meshBox(g, metal, x, 2.49, 0, 0.062, 0.056, 2.92);
      // Side drive-rail guide rod
      if (!this.gl.software) {
        const rod = disc(g, brass, x * 0.96, 2.46, 0, 0.015, 2.84);
        rod.rotation.x = Math.PI / 2;
      }
    }

    // Lower plinth & deck trim
    buildRounded(3.78, 0.08, 2.99, 0.04, 0, -1.3, -1.49, dark).userData.layer = 13;
    buildRounded(3.61, 0.08, 0.045, 0.04, 0, -0.19, 1.421, metal).userData.layer = 6;
    meshBox(g, bright, 0.43, -0.065, 0, 2.52, 0.13, 2.94).userData.layer = 5;
    meshBox(g, bright, -1.25, -0.065, -0.51, 0.84, 0.13, 1.9).userData.layer = 5;

    // Corner mullions & machined brass clamps
    for (const x of [-1.72, 1.72]) {
      for (const z of [-1.43, 1.43]) {
        disc(g, metal, x, 1.2, z, z > 0 ? 0.016 : 0.036, 2.54);
      }
    }
    meshBox(g, metal, 0, 0.025, 1.47, 3.49, 0.036, 0.049);
    for (const x of [-1.72, 1.72]) {
      for (const y of [0.09, 2.48]) {
        meshBox(g, brass, x, y, 1.44, 0.102, 0.118, 0.096);
        const pin = disc(g, metal, x, y, 1.494, 0.020, 0.012);
        pin.rotation.x = Math.PI / 2;
      }
    }

    // Glazed ceramic playfield tiles
    for (const [x, z, w, h] of [
      [0.43, 0, 2.51, 2.93],
      [-1.25, -0.51, 0.83, 1.9],
    ]) {
      const map = new T.CanvasTexture(tiles(t, x, z, w, h));
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const geo = new T.PlaneGeometry(w, h);
      const mat = paint({ map, roughness: 0.36, metalness: 0.08 });
      const o = attach(g, geo, mat, x, 0.014, z, 1, 1, 1, false);
      o.rotation.x = -Math.PI / 2;
      o.receiveShadow = true;
      o.userData.layer = 5.5;
      extraDisposables.push(geo, mat, map);
    }

    // Recessed prize chute well + subtle glowing LED rim + clear acrylic chute guard
    meshBox(g, well, -1.681, -0.24, 0.958, 0.016, 0.5, 1.025).userData.layer = 5.45;
    meshBox(g, well, -1.265, -0.49, 0.958, 0.84, 0.026, 1.025).userData.layer = 5.4;
    meshBox(g, well, -0.842, -0.24, 0.958, 0.016, 0.5, 1.025).userData.layer = 5.45;
    meshBox(g, well, -1.265, -0.24, 0.448, 0.84, 0.5, 0.016).userData.layer = 5.45;

    // Brass chute framing & illuminated chute accent strip
    meshBox(g, brass, -0.83, 0.018, 0.96, 0.038, 0.036, 1.03);
    meshBox(g, brass, -1.25, 0.018, 0.45, 0.85, 0.036, 0.038);
    this.chuteLed = emit(t[4]);
    matSet.push(this.chuteLed);
    meshBox(g, this.chuteLed, -0.848, -0.02, 0.96, 0.012, 0.018, 0.98, false);
    meshBox(g, this.chuteLed, -1.25, -0.02, 0.468, 0.80, 0.018, 0.012, false);

    // Clear acrylic low guard rail around prize chute (authentic arcade detail!)
    if (!this.gl.software) {
      const acrylic = new T.MeshPhysicalMaterial({
        color: 0xf4fbff,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
      });
      extraDisposables.push(acrylic);
      meshBox(g, acrylic, -0.83, 0.092, 0.96, 0.014, 0.115, 1.01, false).renderOrder = 3;
      meshBox(g, acrylic, -1.25, 0.092, 0.45, 0.84, 0.115, 0.014, false).renderOrder = 3;
      // Polished glowing acrylic top bevel edge
      meshBox(g, warm, -0.83, 0.150, 0.96, 0.015, 0.008, 1.01, false);
      meshBox(g, warm, -1.25, 0.150, 0.45, 0.84, 0.008, 0.015, false);
      // Corner brass pillar on chute fence
      disc(g, brass, -0.83, 0.088, 0.45, 0.024, 0.135);
    }

    // Header marquee nameplate + glowing boutique sconces
    const label = (map, w, h, x, y, z, layer) => {
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const mat = new T.MeshBasicMaterial({ map });
      const geo = new T.PlaneGeometry(w, h);
      const o = attach(g, geo, mat, x, y, z, 1, 1, 1, false);
      o.userData.layer = layer;
      extraDisposables.push(geo, mat, map);
    };
    meshBox(g, brass, 0, 2.13, -1.35, 1.98, 0.295, 0.058).userData.layer = 3;
    label(new T.CanvasTexture(plaque(t, 960, 144)), 1.91, 0.255, 0, 2.13, -1.313, 3.1);
    for (const x of [-1.37, 1.37]) {
      meshBox(g, black, x, 2.13, -1.35, 0.32, 0.138, 0.072).userData.layer = 3;
      meshBox(g, warm, x, 2.13, -1.30, 0.275, 0.095, 0.026, false).userData.layer = 3.1;
      for (let j = -2; j <= 2; j++) meshBox(g, brass, x + j * 0.048, 2.13, -1.28, 0.009, 0.112, 0.014).userData.layer = 3.2;
    }

    // Overhead showcase LED lightbars with diffuser strips
    for (const side of [-1, 1]) {
      meshBox(g, metal, side * 1.58, 2.24, 0, 0.072, 0.068, 2.74);
      meshBox(g, warm, side * 1.58, 2.195, 0, 0.042, 0.020, 2.62, false);
      meshBox(g, brass, side * 1.58, 2.24, 1.37, 0.082, 0.076, 0.032);
    }

    // Backglass scenic mural
    label(backglass(t), 3.35, 1.77, 0, 0.939, -1.39, 3);
    meshBox(g, dark, 0, 1.12, -1.466, 3.47, 2.53, 0.101).userData.layer = 2;

    // Showcase glass panels & subtle architectural specular reflection streaks
    const glass = new T.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0.085,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.85,
      depthWrite: false,
      side: T.DoubleSide,
    });
    for (const side of [-1, 1]) meshBox(g, glass, side * 1.686, 1.16, 0, 0.013, 2.27, 2.84, false).renderOrder = 4;
    const rh = new T.MeshBasicMaterial({ color: 0xfff8f4, transparent: true, opacity: 0.042, depthWrite: false, side: T.DoubleSide });
    for (const k of [0, 1]) {
      const reflection = meshBox(g, rh, 1.36 - k * 0.127, 1.25, 1.528, 0.042 + k * 0.014, 1.92, 0.001, false);
      reflection.rotation.z = -0.10;
      reflection.renderOrder = 5;
    }
    extraDisposables.push(glass, rh);

    // Lower front arcade console + LIVE 3D JOYSTICK & ILLUMINATED PUSH BUTTON!
    const controlsStart = g.children.length;
    meshBox(g, black, -1.15, -0.68, 1.51, 0.95, 0.51, 0.065);
    buildRounded(1.02, 0.52, 0.043, 0.12, -1.15, -0.665, 1.532, dark);
    meshBox(g, black, -1.15, -0.668, 1.594, 0.79, 0.33, 0.033);
    meshBox(g, led, -1.15, -0.484, 1.616, 0.69, 0.014, 0.012, false);
    label(new T.CanvasTexture(plaque(t, 600, 140, true)), 0.79, 0.18, -1.13, -0.245, 1.534, 14);
    for (let j = 0; j < 9; j++) meshBox(g, black, -0.32 + j * 0.082, -0.25, 1.515, 0.037, 0.105, 0.031);
    meshBox(g, brass, 0.98, -0.25, 1.515, 0.48, 0.026, 0.018);

    // Live interactive 3D arcade control shelf protruding on lower front right
    if (!this.gl.software) {
      meshBox(g, dark, 0.68, -0.52, 1.62, 1.32, 0.14, 0.34);
      meshBox(g, brass, 0.68, -0.448, 1.62, 1.34, 0.016, 0.36);

      // 3D Ball-top arcade joystick (tilts live when moving!)
      disc(g, black, 0.34, -0.432, 1.64, 0.095, 0.018);
      this.joystickPivot = new T.Group();
      this.joystickPivot.position.set(0.34, -0.43, 1.64);
      g.add(this.joystickPivot);
      disc(this.joystickPivot, metal, 0, 0.085, 0, 0.016, 0.17);
      const ballMat = new T.MeshPhysicalMaterial({ color: t[4], roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.08 });
      extraDisposables.push(ballMat);
      attach(this.joystickPivot, geometries.sphere, ballMat, 0, 0.185, 0, 0.068, 0.068, 0.068);

      // Illuminated 3D arcade Grab push button (depresses live when pressing Grab!)
      disc(g, brass, 0.88, -0.432, 1.65, 0.105, 0.026);
      const btnMat = new T.MeshPhysicalMaterial({
        color: t[4],
        emissive: new T.Color(t[4]),
        emissiveIntensity: 0.38,
        roughness: 0.18,
        clearcoat: 0.85,
      });
      extraDisposables.push(btnMat);
      this.arcadeBtn = disc(g, btnMat, 0.88, -0.412, 1.65, 0.082, 0.036);

      // Illuminated retro coin acceptor plate on front right
      meshBox(g, black, 1.24, -0.78, 1.50, 0.26, 0.34, 0.045);
      meshBox(g, brass, 1.24, -0.72, 1.525, 0.14, 0.12, 0.018);
      meshBox(g, warm, 1.24, -0.72, 1.536, 0.08, 0.045, 0.008, false);
    }

    for (const x of [-1.62, 1.62]) {
      for (const y of [-0.35, -1.13]) {
        const bolt = disc(g, brass, x, y, 1.478, 0.034, 0.03);
        bolt.rotation.x = Math.PI / 2;
      }
    }
    for (let j = 0; j < 7; j++) meshBox(g, black, 0.18 + j * 0.125, -1.07, 1.481, 0.071, 0.074, 0.02);
    meshBox(g, brass, 0, -1.204, 1.478, 3.31, 0.018, 0.018);
    for (const o of g.children.slice(controlsStart)) o.userData.layer = 14;
    for (const x of [-1.39, 1.39]) {
      for (const z of [-1.13, 1.13]) disc(g, black, x, -1.42, z, 0.162, 0.21).userData.layer = 4;
    }

    // Keep the canopy from blocking the light that its own lamps represent.
    for (const part of g.children) if (part.position.y > 2.32) part.castShadow = false;

    // Moving X-axis twin bridge gantry rails + brass pillow blocks + drive belt
    this.visualRail = new T.Group();
    g.add(this.visualRail);
    for (const z of [-0.095, 0.095]) {
      const rod = disc(this.visualRail, metal, 0, 2.46, z, 0.030, 3.36, false);
      rod.rotation.z = Math.PI / 2;
    }
    // Dark toothed drive belt running along the bridge
    meshBox(this.visualRail, black, 0, 2.505, 0, 3.24, 0.012, 0.028, false);
    for (const x of [-1.62, 1.62]) {
      meshBox(this.visualRail, brass, x, 2.46, 0, 0.095, 0.105, 0.285, false);
      const pulley = disc(this.visualRail, dark, x * 0.96, 2.505, 0, 0.032, 0.036, false);
      pulley.rotation.x = Math.PI / 2;
    }

    // Subtle drifting warm dust motes inside the showcase light beam (WebGL only)
    if (!this.gl.software) {
      const count = 42;
      const pos = new Float32Array(count * 3);
      this.dustBase = [];
      for (let i = 0; i < count; i++) {
        const px = (Math.random() - 0.5) * 3.0;
        const py = 0.35 + Math.random() * 1.85;
        const pz = (Math.random() - 0.5) * 2.4;
        pos[i * 3] = px;
        pos[i * 3 + 1] = py;
        pos[i * 3 + 2] = pz;
        this.dustBase.push({ px, py, pz, ph: Math.random() * Math.PI * 2, sp: 0.4 + Math.random() * 0.7 });
      }
      const dGeo = new T.BufferGeometry();
      dGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const dMat = new T.PointsMaterial({
        color: 0xffeccf,
        size: 0.026,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      this.dust = new T.Points(dGeo, dMat);
      g.add(this.dust);
      extraDisposables.push(dGeo, dMat);
    }

    g.userData.dispose = () => {
      matSet.forEach((m) => m.dispose());
      extraDisposables.forEach((d) => d.dispose());
    };
  }

  staticBox(x, y, z, a, b, c) {
    const shape = new C.Box(new C.Vec3(a / 2, b / 2, c / 2));
    const body = new C.Body({ mass: 0, shape, position: new C.Vec3(x, y, z) });
    this.world.addBody(body);
  }

  spawn(id, x, z, y, j, shiny = false) {
    const d = typeof id === 'object' ? id : toys[id];
    const o = this.gl.software ? new T.Group() : stuffedToy(d);
    if (this.gl.software) {
      o.userData.art = d;
      o.userData.dispose = () => {};
    }
    let sparkles = null;
    if (shiny && !this.gl.software) {
      // Shiny variant: golden sheen on the fabric and a slow orbit of glints.
      const owned = [];
      for (const m of o.children) {
        if (m.isMesh && m.material.sheen !== undefined && m.material.map) {
          const mat = m.material.clone();
          mat.sheenColor = new T.Color(0xffd36b);
          mat.sheen = 1;
          mat.sheenRoughness = 0.38;
          mat.emissive = new T.Color(0x5a3c08);
          mat.emissiveIntensity = 0.32;
          m.material = mat;
          owned.push(mat);
        }
      }
      const n = 16;
      const pos = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const h = ((k * 7) % n) / n - 0.5;
        const r = 0.34 + (k % 3) * 0.035;
        pos[k * 3] = Math.cos(a) * r;
        pos[k * 3 + 1] = 0.02 + h * 0.62;
        pos[k * 3 + 2] = Math.sin(a) * r;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const pm = new T.PointsMaterial({
        map: sparkleTexture(),
        color: 0xffe6a0,
        size: 0.075,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      sparkles = new T.Points(geo, pm);
      const base = o.userData.dispose;
      o.userData.dispose = () => {
        base?.();
        owned.forEach((m) => m.dispose());
        geo.dispose();
        pm.dispose();
      };
    }
    const scale = 0.91 + (j % 4) * 0.035;
    o.scale.setScalar(scale);
    this.cabinet.add(o);

    // Weighted bean-pellet & PP-cotton stuffed plush mass (~580g to 850g) with high rotational damping.
    const b = new C.Body({
      mass: 0.58 + d.level * 0.09,
      position: new C.Vec3(x, y, z),
      linearDamping: 0.28,
      angularDamping: 0.78,
      sleepTimeLimit: 0.42,
      sleepSpeedLimit: 0.08,
      collisionFilterGroup: 1,
      collisionFilterMask: -1,
    });
    b.angularFactor.set(0.45, 0.82, 0.45);
    b.addShape(new C.Sphere(0.252 * scale), new C.Vec3(0, -0.08, 0));
    b.addShape(new C.Sphere(0.234 * scale), new C.Vec3(0, 0.15, 0));
    b.quaternion.setFromEuler(j % 3 === 0 ? 0.18 : -0.12, ((j * 1.01) % 1.3) - 0.65, j % 2 ? 0.12 : -0.05);
    this.world.addBody(b);

    let shadow;
    if (!this.gl.software) {
      const pose = new T.Group();
      pose.add(...[...o.children]);
      o.add(pose);
      pose.rotation.set([0.03, -0.16, 0.16, -0.19][j % 4], 0, [0.05, -0.54, 0.86, -0.14, 0.3, -0.98, 0.13][j % 7]);
      o.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(pose, true);
      pose.position.y += (-0.313 * scale - bounds.min.y) / scale;
      shadow = new T.Mesh(
        this.contactPlane,
        new T.MeshBasicMaterial({ map: this.contactTexture, transparent: true, depthWrite: false, opacity: 0.68 })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.renderOrder = 1;
      this.cabinet.add(shadow);
      shadow.userData.dispose = () => shadow.material.dispose();
    }
    if (sparkles) o.add(sparkles);
    this.toys.push({ d, o, b, scale, shadow, shiny, sparkles, squash: 0, squashVel: 0, prevVy: 0, eyes: o.userData.eyes || [], eyeOpen: 1, blinkIn: 1.5 + Math.random() * 3.5, blinkT: 0 });
  }

  buildClaw(t) {
    const g = this.cabinet;
    const chrome = new T.MeshPhysicalMaterial({ color: 0xebeeea, metalness: 0.92, roughness: 0.16, clearcoat: 0.4 });
    const steel = paint({ color: 0xbac0c7, metalness: 0.84, roughness: 0.28 });
    const brass = paint({ color: 0xdcb374, metalness: 0.80, roughness: 0.24 });
    const gunmetal = paint({ color: 0x2c2536, metalness: 0.45, roughness: 0.42 });
    const rubber = paint({ color: 0x241d2c, metalness: 0.06, roughness: 0.88 });
    const clawLedMat = new T.MeshBasicMaterial({ color: t[4] });
    this.clawLedMat = clawLedMat;
    this.clawAccent = new T.Color(t[4]);

    const disposables = [chrome, steel, brass, gunmetal, rubber, clawLedMat];

    // Braided steel hoist wire (dynamically connects trolley spool to swinging claw swivel!)
    this.wire = disc(g, steel, 0, 2.21, 0, 0.015, 1, false);

    // Dynamic helical coiled umbilical power cord next to hoist wire (WebGL only)
    if (!this.gl.software) {
      const cTurns = 14;
      const cPts = Array.from({ length: cTurns * 8 + 1 }, (_, i) => {
        const f = i / (cTurns * 8);
        const a = f * cTurns * Math.PI * 2;
        return new T.Vector3(0.032 * Math.cos(a), -f, 0.032 * Math.sin(a));
      });
      const cordGeo = new T.TubeGeometry(new T.CatmullRomCurve3(cPts), cTurns * 8, 0.0065, 5, false);
      this.cord = new T.Mesh(cordGeo, gunmetal);
      this.cord.castShadow = false;
      g.add(this.cord);
      disposables.push(cordGeo);
    } else {
      this.cord = null;
    }

    // ===== OVERHEAD TROLLEY CARRIAGE & ROTATING WINCH SPOOL =====
    this.carrier = new T.Group();
    g.add(this.carrier);
    meshBox(this.carrier, chrome, 0, 0.058, 0, 0.38, 0.092, 0.30, false);
    meshBox(this.carrier, brass, 0, 0.108, 0, 0.32, 0.018, 0.25, false);
    // Side servo motor housing & bearing blocks
    for (const x of [-0.155, 0.155]) {
      meshBox(this.carrier, gunmetal, x, -0.025, 0, 0.036, 0.155, 0.23, false);
      const bBlock = disc(this.carrier, steel, x, 0.02, -0.095, 0.044, 0.065, false);
      bBlock.rotation.z = Math.PI / 2;
      const bBlock2 = disc(this.carrier, steel, x, 0.02, 0.095, 0.044, 0.065, false);
      bBlock2.rotation.z = Math.PI / 2;
    }
    const motor = disc(this.carrier, gunmetal, -0.225, -0.02, 0.04, 0.058, 0.12, false);
    motor.rotation.z = Math.PI / 2;
    const motorCap = disc(this.carrier, brass, -0.288, -0.02, 0.04, 0.052, 0.018, false);
    motorCap.rotation.z = Math.PI / 2;

    // Rotating winch spool drum + wound steel cable turns!
    this.spool = new T.Group();
    this.spool.position.set(0, -0.038, 0.045);
    this.carrier.add(this.spool);
    const drum = disc(this.spool, gunmetal, 0, 0, 0, 0.056, 0.265, false);
    drum.rotation.z = Math.PI / 2;
    for (const x of [-0.128, 0.128]) {
      const flange = disc(this.spool, brass, x, 0, 0, 0.082, 0.014, false);
      flange.rotation.z = Math.PI / 2;
    }
    const turns = 11;
    const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
      const f = i / (turns * 10);
      const a = f * turns * Math.PI * 2;
      return new T.Vector3((f - 0.5) * 0.22, 0.062 * Math.sin(a), 0.062 * Math.cos(a));
    });
    const coilGeo = new T.TubeGeometry(new T.CatmullRomCurve3(points), turns * 10, 0.0072, 5, false);
    attach(this.spool, coilGeo, steel, 0, 0, 0, 1, 1, 1, false);
    disposables.push(coilGeo);

    // ===== HERO STEEL CLAW HEAD (Machined Solenoid Bell, Compression Spring, LED Ring, Live Plunger & Struts) =====
    this.claw = new T.Group();
    g.add(this.claw);

    // Sculpted chrome solenoid bell housing
    const bellGeo = new T.LatheGeometry(
      [
        [0.088, -0.084],
        [0.126, -0.068],
        [0.152, -0.042],
        [0.165, -0.014],
        [0.165, 0.014],
        [0.148, 0.032],
        [0.128, 0.098],
        [0.094, 0.146],
        [0.062, 0.162],
        [0.046, 0.172],
      ].map(([r, y]) => new T.Vector2(r, y)),
      42
    );
    attach(this.claw, bellGeo, chrome, 0, 0.006, 0, 1, 1, 1);
    disposables.push(bellGeo);

    // Glowing frosted-acrylic status LED ring embedded in the bell waist!
    const ledRingGeo = new T.TorusGeometry(0.162, 0.014, 10, 36);
    const ledRing = new T.Mesh(ledRingGeo, clawLedMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.004;
    this.claw.add(ledRing);
    disposables.push(ledRingGeo);

    // Brass chamfered retaining collars & 6 machined perimeter rivets
    disc(this.claw, brass, 0, 0.025, 0, 0.162, 0.016);
    disc(this.claw, brass, 0, -0.022, 0, 0.160, 0.016);
    disc(this.claw, gunmetal, 0, -0.068, 0, 0.106, 0.048);
    if (!this.gl.software) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const rv = disc(this.claw, brass, Math.cos(a) * 0.155, 0.062, Math.sin(a) * 0.155, 0.011, 0.016);
        rv.rotation.z = -Math.cos(a) * 0.4;
        rv.rotation.x = Math.sin(a) * 0.4;
      }
    }

    // Upper anti-twist swivel neck + actual coiled steel compression spring!
    disc(this.claw, steel, 0, 0.178, 0, 0.054, 0.068);
    disc(this.claw, gunmetal, 0, 0.228, 0, 0.044, 0.028);
    disc(this.claw, brass, 0, 0.246, 0, 0.026, 0.022);
    if (!this.gl.software) {
      const sTurns = 6;
      const sPts = Array.from({ length: sTurns * 10 + 1 }, (_, i) => {
        const f = i / (sTurns * 10);
        const a = f * sTurns * Math.PI * 2;
        return new T.Vector3(0.064 * Math.cos(a), 0.145 + f * 0.088, 0.064 * Math.sin(a));
      });
      const springGeo = new T.TubeGeometry(new T.CatmullRomCurve3(sPts), sTurns * 10, 0.0085, 6, false);
      attach(this.claw, springGeo, chrome, 0, 0, 0, 1, 1, 1);
      disposables.push(springGeo);
    }

    // Live vertical sliding central solenoid plunger (moves as fingers open/close!)
    this.plunger = new T.Group();
    this.claw.add(this.plunger);
    disc(this.plunger, chrome, 0, -0.115, 0, 0.042, 0.095);
    disc(this.plunger, brass, 0, -0.158, 0, 0.064, 0.028);
    disc(this.plunger, gunmetal, 0, -0.180, 0, 0.032, 0.022);

    // ===== 3 ARTICULATED SCULPTED STAINLESS STEEL TALONS + PUSH-ROD LINKAGES + RIBBED SILICONE PADS =====
    const upperGeo = makeUpperLinkGeo();
    const lowerGeo = makeLowerTalonGeo();
    disposables.push(upperGeo, lowerGeo);

    this.fingers = [];
    for (let j = 0; j < 3; j++) {
      const p = new T.Group();
      p.rotation.y = (j * Math.PI * 2) / 3;
      this.claw.add(p);

      // Shoulder clevis mount under bell
      meshBox(p, gunmetal, 0.095, -0.062, 0, 0.068, 0.042, 0.056);

      const arm = new T.Group();
      arm.position.set(0.11, -0.062, 0);
      p.add(arm);

      // Sculpted beveled chrome upper arm + curved lower steel talon
      attach(arm, upperGeo, chrome, 0, 0, 0, 1, 1, 1);
      attach(arm, lowerGeo, chrome, 0, 0, 0, 1, 1, 1);

      // Machined pivot bushings & gleaming brass hex bolts at shoulder, elbow, and wrist
      for (const [jx, jy, rad] of [
        [0, 0, 0.034],
        [0.148, -0.118, 0.032],
        [0.142, -0.295, 0.024],
      ]) {
        const bush = disc(arm, gunmetal, jx, jy, 0, rad, 0.056);
        bush.rotation.x = Math.PI / 2;
        for (const side of [-1, 1]) {
          const bolt = disc(arm, brass, jx, jy, side * 0.032, rad * 0.62, 0.012);
          bolt.rotation.x = Math.PI / 2;
        }
      }

      // High-grip ribbed silicone/rubber fingertip pad wrapping the curved inner tip
      const padGroup = new T.Group();
      padGroup.position.set(0.044, -0.408, 0);
      padGroup.rotation.z = 0.52;
      arm.add(padGroup);
      meshBox(padGroup, rubber, 0, 0, 0, 0.095, 0.034, 0.056);
      if (!this.gl.software) {
        for (let r = -2; r <= 2; r++) {
          meshBox(padGroup, gunmetal, r * 0.017, 0.019, 0, 0.008, 0.008, 0.058, false);
        }
      }

      // Real articulated push-rod linkage connecting sliding central plunger to finger knuckle!
      const strut = meshBox(p, steel, 0.08, -0.15, 0, 0.018, 0.14, 0.018, false);
      const elbowAnchor = new T.Object3D();
      elbowAnchor.position.set(0.105, -0.085, 0);
      arm.add(elbowAnchor);

      const tip = new T.Object3D();
      tip.position.set(0.038, -0.415, 0);
      arm.add(tip);
      this.fingers.push({ arm, tip, strut, elbowAnchor, parent: p });
    }

    // ===== OPTICAL TARGET RETICLE (Pulsing ring + 3 rotating prong ticks + subtle vertical aim beam) =====
    this.ring = new T.Group();
    g.add(this.ring);
    const rg = new T.RingGeometry(0.245, 0.278, 48);
    this.ringMat = new T.MeshBasicMaterial({ color: t[4], side: T.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false });
    const innerRing = new T.Mesh(rg, this.ringMat);
    innerRing.rotation.x = -Math.PI / 2;
    this.ring.add(innerRing);

    const rg2 = new T.RingGeometry(0.305, 0.318, 48);
    this.ringOuterMat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, transparent: true, opacity: 0.38, depthWrite: false });
    const outerRing = new T.Mesh(rg2, this.ringOuterMat);
    outerRing.rotation.x = -Math.PI / 2;
    this.ring.add(outerRing);

    // 3 prong-orientation ticks that rotate with claw angle so player can line up fingers precisely!
    this.ringTicks = new T.Group();
    this.ring.add(this.ringTicks);
    const tickGeo = new T.PlaneGeometry(0.085, 0.026);
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3;
      const tick = new T.Mesh(tickGeo, this.ringMat);
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = -a;
      tick.position.set(Math.cos(a) * 0.22, 0.002, Math.sin(a) * 0.22);
      this.ringTicks.add(tick);
    }

    // Subtle soft vertical optical aim beam (WebGL only)
    if (!this.gl.software) {
      const beamGeo = new T.CylinderGeometry(0.028, 0.21, 1, 20, 1, true);
      this.beamMat = new T.MeshBasicMaterial({
        color: t[4],
        transparent: true,
        opacity: 0.036,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      this.beam = new T.Mesh(beamGeo, this.beamMat);
      g.add(this.beam);
      disposables.push(beamGeo, this.beamMat);
    } else {
      this.beam = null;
    }

    disposables.push(rg, rg2, tickGeo, this.ringMat, this.ringOuterMat);
    this.ring.userData.dispose = () => disposables.forEach((d) => d.dispose());
  }

  spawnChuteSparks() {
    if (this.gl.software) return;
    const colors = [0xffaeac, 0xffee91, 0xa6e7df, 0xe3b6ff, 0xffffff];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + Math.random() * 0.3;
      const sp = 0.65 + Math.random() * 1.25;
      const m = new T.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 });
      const mesh = new T.Mesh(geometries.sphere, m);
      mesh.scale.setScalar(0.024 + Math.random() * 0.024);
      mesh.position.set(SLOT.x + (Math.random() - 0.5) * 0.35, 0.15, SLOT.z + (Math.random() - 0.5) * 0.35);
      this.cabinet.add(mesh);
      this.sparks.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 1.7 + Math.random() * 1.5,
        vz: Math.sin(a) * sp,
        life: 0,
        max: 0.75 + Math.random() * 0.45,
      });
    }
  }

  spawnAimSparks(ax, az) {
    if (this.gl.software || !this.cabinet) return;
    const colors = [0xffe484, 0xfff6cf, 0x9ef5ca];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const sp = 0.45 + Math.random() * 0.55;
      const m = new T.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 });
      const mesh = new T.Mesh(geometries.sphere, m);
      mesh.scale.setScalar(0.018 + Math.random() * 0.014);
      mesh.position.set(ax, 0.26, az);
      this.cabinet.add(mesh);
      this.sparks.push({ mesh, vx: Math.cos(a) * sp, vy: 1.0 + Math.random() * 0.7, vz: Math.sin(a) * sp, life: 0, max: 0.52 });
    }
  }

  nudge(dir, amount = 0.125) {
    if (this.phase !== 'ready') return;
    this.autoAim = false;
    if (dir === 'up') this.aim.z -= amount;
    if (dir === 'down') this.aim.z += amount;
    if (dir === 'left') this.aim.x -= amount;
    if (dir === 'right') this.aim.x += amount;
    this.aim.z = clamp(this.aim.z, LIMITS.minZ, LIMITS.maxZ);
    this.aim.x = clamp(this.aim.x, -LIMITS.x, LIMITS.x);
  }

  rotate(s) {
    if (this.phase === 'ready') {
      this.angle += (s * Math.PI) / 12;
      this.onSound('rotate');
    }
  }

  // Export live 3D board snapshot for the "摇人补一爪" endgame relay link!
  exportSnapshot(preferredId) {
    const official = (this.toys || []).filter((q) => Number.isInteger(q.d.id));
    if (!official.length) return null;
    let best = official[0];
    let bestDist = Infinity;
    for (const q of official) {
      const d = Math.hypot(q.b.position.x - SLOT.x, q.b.position.z - SLOT.z);
      if (d < bestDist) {
        bestDist = d;
        best = q;
      }
    }
    if (Number.isInteger(preferredId)) {
      const pref = official.find((q) => q.d.id === preferredId && Math.hypot(q.b.position.x - SLOT.x, q.b.position.z - SLOT.z) < 1.15);
      if (pref) best = pref;
    }
    const items = official.slice(0, 16).map((q) => {
      const qn = q.b.quaternion;
      const yaw = Math.atan2(2 * (qn.w * qn.y + qn.x * qn.z), 1 - 2 * (qn.y * qn.y + qn.z * qn.z));
      return {
        id: q.d.id,
        shiny: !!q.shiny,
        x: q.b.position.x,
        y: Math.max(0.18, q.b.position.y),
        z: q.b.position.z,
        yaw,
      };
    });
    return { machine: this.index, target: best.d.id, items };
  }

  setClawMode(mode) {
    this.clawMode = mode === 'magnet' || mode === 'sweep' ? mode : 'normal';
  }

  spawnOrb() {
    if (!this.world || !this.cabinet || this.toys.some((q) => q.isOrb)) return;
    const g = new T.Group();
    const coreGeo = new T.IcosahedronGeometry(0.185, 1);
    const coreMat = new T.MeshStandardMaterial({
      color: 0xffe45e,
      emissive: 0xff2a8a,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.35,
    });
    const core = new T.Mesh(coreGeo, coreMat);
    g.add(core);
    const haloGeo = new T.TorusGeometry(0.255, 0.022, 8, 32);
    const haloMat = new T.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.96 });
    const halo = new T.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI * 0.42;
    g.add(halo);
    g.userData.dispose = () => {
      coreGeo.dispose();
      coreMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
    };
    const px = 0.05 + (Math.random() - 0.5) * 0.36;
    const pz = 0.32 + Math.random() * 0.28;
    const py = 1.18;
    g.position.set(px, py, pz);
    this.cabinet.add(g);

    const b = new C.Body({
      mass: 0.42,
      position: new C.Vec3(px, py, pz),
      linearDamping: 0.28,
      angularDamping: 0.35,
    });
    b.addShape(new C.Sphere(0.165));
    this.world.addBody(b);

    const d = { id: 'orb', zh: '震荡弹力球', en: 'Shock Orb', level: 2, isOrb: true, image: './icons/icon-192.png' };
    this.toys.push({
      d,
      o: g,
      b,
      scale: 1,
      shadow: null,
      shiny: true,
      sparkles: halo,
      isOrb: true,
      squash: 0,
      squashVel: 0,
      prevVy: 0,
      eyes: [],
      eyeOpen: 1,
      blinkIn: 99,
      blinkT: 0,
    });
  }

  detonateOrb(orb) {
    if (!orb || !this.toys.includes(orb)) return;
    const ox = orb.b.position.x;
    const oy = orb.b.position.y;
    const oz = orb.b.position.z;
    this.take(orb);
    this.orbRespawn = 2;
    this.shake = Math.max(this.shake, 0.055);
    this.chuteFlash = 1.0;
    this.onSound('perfect');
    this.onSound('win');
    this.onCallout('orb');

    // Burst of 24 golden/magenta shockwave sparks
    const geo = new T.SphereGeometry(0.022, 6, 6);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.25;
      const sp = 1.4 + Math.random() * 1.4;
      const mat = new T.MeshBasicMaterial({ color: i % 2 ? 0xff4fa8 : 0xffe066, transparent: true, opacity: 1 });
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(ox, oy + 0.1, oz);
      this.cabinet.add(mesh);
      this.sparks.push({ mesh, vx: Math.cos(a) * sp, vy: 1.4 + Math.random() * 1.2, vz: Math.sin(a) * sp, life: 0, max: 0.65 });
    }

    // Physical shockwave impulse: blasts nearby plushies upward & biased toward the prize chute!
    for (const q of this.toys) {
      if (q.isOrb) continue;
      const dx = q.b.position.x - ox;
      const dz = q.b.position.z - oz;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.55) continue;
      const falloff = 1 - dist / 1.55;
      const toChuteX = SLOT.x - q.b.position.x;
      const toChuteZ = SLOT.z - q.b.position.z;
      const cLen = Math.hypot(toChuteX, toChuteZ) || 1;
      const radX = dist > 0.05 ? dx / dist : 0;
      const radZ = dist > 0.05 ? dz / dist : 0;
      const ix = (radX * 0.35 + (toChuteX / cLen) * 0.95) * (2.6 + falloff * 2.2) * q.b.mass;
      const iz = (radZ * 0.35 + (toChuteZ / cLen) * 0.95) * (2.6 + falloff * 2.2) * q.b.mass;
      const iy = (2.1 + falloff * 1.9) * q.b.mass;
      q.b.wakeUp();
      q.b.applyImpulse(new C.Vec3(ix, iy, iz));
      q.squashVel += 1.2;
    }
    this.onOrb();
  }

  performSweep() {
    if (this.sweptInClose) return;
    this.sweptInClose = true;
    const toX = SLOT.x - this.aim.x;
    const toZ = SLOT.z - this.aim.z;
    const len = Math.hypot(toX, toZ) || 1;
    const ux = toX / len;
    const uz = toZ / len;
    const sweepDist = Math.min(0.68, Math.max(0.28, len * 0.55));
    this.sweepFrom = { x: this.aim.x, z: this.aim.z };
    this.sweepTo = {
      x: clamp(this.aim.x + ux * sweepDist, -LIMITS.x, LIMITS.x),
      z: clamp(this.aim.z + uz * sweepDist, LIMITS.minZ, LIMITS.maxZ),
    };
    this.onSound('grabbed');
    this.onCallout('sweep');
    this.shake = Math.max(this.shake, 0.022);
    this.spawnAimSparks(this.aim.x, this.aim.z);

    // Apply physical directional sweep impulse toward the chute to all plushies in front of the wide claw!
    for (const q of [...this.toys]) {
      const dist = Math.hypot(q.b.position.x - this.aim.x, q.b.position.z - this.aim.z);
      if (dist > 0.62) continue;
      if (q.isOrb) {
        this.detonateOrb(q);
        continue;
      }
      const strength = (1 - dist / 0.68) * 1.1 + 0.55;
      q.b.wakeUp();
      q.b.applyImpulse(new C.Vec3(ux * 3.8 * strength * q.b.mass, 1.35 * strength * q.b.mass, uz * 3.8 * strength * q.b.mass));
      q.squashVel -= 0.9;
    }
  }

  spawnCustom(dna) {
    if (!this.world || !this.cabinet) return;
    const x = clamp((Math.random() - 0.5) * 0.7 + 0.15, -0.7, 0.9);
    const z = clamp((Math.random() - 0.5) * 0.6 + 0.1, -0.5, 0.65);
    this.spawn(dna, x, z, 0.95, this.toys.length % 7, false);
    if (this.phase === 'ready') {
      this.aim.x = clamp(x + 0.05, -LIMITS.x, LIMITS.x);
      this.aim.z = clamp(z + 0.05, LIMITS.minZ, LIMITS.maxZ);
      this.autoAim = false;
    }
  }

  start() {
    if (this.phase !== 'ready') return false;
    if (this.autoAim) {
      this.aim.x = this.toys[0].b.position.x;
      this.aim.z = this.toys[0].b.position.z;
      this.prevAim.x = this.aim.x;
      this.prevAim.z = this.aim.z;
      this.autoAim = false;
    }
    this.startAim = { ...this.aim };
    this.y = 2.22;
    this.openness = 1;
    this.commandOpen = 1;
    this.held = null;
    this.awarded = null;
    this.turnCaught = false;
    this.acquiredInClose = false;
    this.slipProgress = 0;
    this.touchSounded = false;
    this.slipSounded = false;
    this.sweptInClose = false;
    this.sweepFrom = null;
    this.sweepTo = null;
    this.btnPress = 1;
    this.perfectDrop = !!(this.casual && this.lastLockStrong && this.perfectReady);
    if (this.casual && this.clawMode === 'magnet') {
      this.onSound('perfect');
      this.onCallout('magnet');
      this.spawnAimSparks(this.aim.x, this.aim.z);
    } else if (this.perfectDrop) {
      this.onSound('perfect');
      this.onCallout('perfect');
      this.spawnAimSparks(this.aim.x, this.aim.z);
    } else if (this.casual && this.pityActive) {
      this.onCallout('power');
    }
    this.startAt('lower');

    const near = this.toys.filter((q) => Math.hypot(q.b.position.x - this.aim.x, q.b.position.z - this.aim.z) < (this.clawMode === 'sweep' ? 0.55 : 0.39));
    const top = near.length ? Math.max(...near.map((q) => q.b.position.y)) : 0.22;
    this.low = clamp(top + (this.clawMode === 'sweep' ? 0.38 : 0.45), 0.52, 1.46);
    return true;
  }

  startAt(p) {
    this.phase = p;
    this.lastT = 0;
    this.onPhase(p);
    if (p !== 'ready') this.onSound(p);
  }

  acquire() {
    if (this.held) return;
    if (this.casual && this.clawMode === 'sweep') return;
    let pick = null;
    let best = -Infinity;
    const isMag = this.casual && this.clawMode === 'magnet';
    const sw = this.casual ? (isMag ? 1.18 : (this.cfg.sweetSpot ?? 0.84)) : 1;
    const rw = this.casual ? (this.cfg.rarityWeight ?? 0.10) : 0.075;
    for (const q of this.toys) {
      let score;
      if (!this.casual) {
        score = gripScore(q.b.position, { ...this.aim, y: this.y, angle: this.angle }, q.d.level);
      } else {
        const dx = (q.b.position.x - this.aim.x) / sw;
        const dz = (q.b.position.z - this.aim.z) / sw;
        const dist = Math.hypot(dx, dz);
        const dy = Math.abs(q.b.position.y - (this.y - 0.46));
        if (dist > (isMag ? 0.52 : 0.43) || dy > (isMag ? 0.45 : 0.37)) score = -Infinity;
        else score = 1 - dist * (isMag ? 1.7 : 2.3) - dy * 0.6 + 0.05 * Math.cos(3 * (Math.atan2(dz, dx) + this.angle)) - q.d.level * rw + (q.isOrb ? 0.22 : 0);
      }
      if (score > best) {
        best = score;
        pick = q;
      }
    }
    if (!pick || best < 0.16) return;
    if (pick.isOrb) {
      this.detonateOrb(pick);
      return;
    }

    let effGrip = best;
    this.carrySlip = false;
    if (this.casual) {
      const power = this.cfg.clawPower ?? 0.72;
      const skillBonus = this.perfectDrop ? 0.12 : 0;
      const isMetal = pick.shiny || pick.d.series === 'express' || pick.d.series === 'aero' || pick.d.series === 'kingdoms' || pick.d.series === 'marsh';
      const magBonus = isMag ? (isMetal ? 0.46 : 0.22) : 0;
      effGrip = (best + this.luck + skillBonus + magBonus) * power;
      if (this.pityActive || (isMag && isMetal)) {
        effGrip = Math.max(effGrip + 0.36, 0.78);
      } else {
        const shake = (this.cfg.carryShake ?? 0.30) * (isMag ? 0.35 : 1);
        const slipProb = shake * clamp(1.06 - effGrip, 0.08, 0.92);
        if (effGrip >= this.holdNeed && Math.random() < slipProb) {
          this.carrySlip = true;
        }
      }
    }

    this.held = pick;
    this.grip = effGrip;
    this.slipProgress = 0;
    // Upper-torso grab point in plush local frame (so the weighted bottom hangs naturally downward).
    tmpV1.set(0, 0.075 * pick.scale, 0);
    pick.b.quaternion.vmult(tmpV1, tmpV2);
    // ZERO-SNAP INITIALIZATION: record exact current offset between plush grab point and claw so initial spring error is 0.000 m!
    const initY = pick.b.position.y + tmpV2.y - this.clawPos.y;
    this.holdOffset.set(
      pick.b.position.x + tmpV2.x - this.clawPos.x,
      initY,
      pick.b.position.z + tmpV2.z - this.clawPos.z
    );
    // Natural slack & weight sag: claw rises ~2cm taking up fabric slack before peeling the heavy plush off the floor!
    this.targetHoldY = clamp(Math.min(initY, -0.37) - pick.b.mass * 0.028, -0.44, -0.38);
    pick.b.wakeUp();
    pick.squashVel += 0.65;
    this.shake = Math.max(this.shake, 0.010);
    this.onSound('grabbed');
  }

  release() {
    this.held = null;
    this.slipProgress = 0;
  }

  // 100 Hz compliant claw-plush interaction solver: force-limited silicone prong contacts + weight-bearing viscoelastic cradle.
  stepClawPhysics(subDt) {
    this.loadReaction.x = 0;
    this.loadReaction.y = 0;
    this.loadReaction.z = 0;
    if (this.phase === 'ready' || this.phase === 'return') return;

    const activeProngs = this.phase === 'lower' || this.phase === 'close' || this.phase === 'lift' || this.phase === 'carry';
    if (activeProngs) {
      // Effective inner concave cage radius of the 3 curved talons at current openness
      const cageRadius = 0.085 + 0.185 * this.openness;

      for (const q of this.toys) {
        if (q === this.held) continue;
        // Horizontal distance from claw centerline to plush center
        const rx = q.b.position.x - this.clawPos.x;
        const rz = q.b.position.z - this.clawPos.z;
        const rHoriz = Math.hypot(rx, rz);
        const dyCenter = q.b.position.y - (this.clawPos.y - 0.36);
        if (rHoriz > cageRadius + 0.28 || Math.abs(dyCenter) > 0.36) continue;

        const plushRad = 0.205 * q.scale;
        if (this.phase === 'close' && rHoriz < cageRadius + 0.05) {
          // Plush is INSIDE the 3 concave talon blades: blades push gently INWARD toward claw axis (centering, never ejecting!)
          const overlap = plushRad + 0.03 - cageRadius;
          if (overlap > 0 && rHoriz > 1e-3) {
            const inX = -rx / rHoriz;
            const inZ = -rz / rHoriz;
            const vRad = (q.b.velocity.x - this.clawVel.x) * inX + (q.b.velocity.z - this.clawVel.z) * inZ;
            const fn = clamp(overlap * 85 - vRad * 4.5, 0, 4.2);
            if (fn > 0.04) {
              q.b.wakeUp();
              tmpForce.set(inX * fn, 0, inZ * fn);
              q.b.applyForce(tmpForce);
            }
          }
        } else if (rHoriz >= cageRadius + 0.05) {
          // Neighboring plush OUTSIDE the prongs: outer back of the 3 fingers gently parts neighbors aside without upward pop
          for (let j = 0; j < 3; j++) {
            const tip = this.tipPoints[j];
            const dx = q.b.position.x - tip.x;
            const dy = q.b.position.y - tip.y;
            const dz = q.b.position.z - tip.z;
            const d = Math.hypot(dx, dy, dz);
            const pen = plushRad + 0.048 - d;
            if (pen > 0 && d > 1e-4) {
              const nx = dx / d;
              const ny = clamp(dy / d, -0.5, 0.05);
              const nz = dz / d;
              const vn = (q.b.velocity.x - this.clawVel.x) * nx + (q.b.velocity.y - this.clawVel.y) * ny + (q.b.velocity.z - this.clawVel.z) * nz;
              const fn = clamp(pen * 95 - vn * 4.0, 0, 4.0);
              if (fn > 0.04) {
                q.b.wakeUp();
                tmpForce.set(nx * fn, ny * fn, nz * fn);
                q.b.applyForce(tmpForce);
              }
            }
          }
        }
      }
    }

    // Viscoelastic cradle suspension for the captured plushie (with gravity sag, slip-through-fingers & Newton 3rd-law reaction)
    if (this.held) {
      const q = this.held;
      const m = q.b.mass;
      const weight = m * 9.81;

      if (this.phase === 'lift' || this.phase === 'carry') {
        // Gradually center the plush inside the curved talons as it peels off the floor (no sudden jump!)
        const relax = 1 - Math.exp(-subDt * 2.8);
        this.holdOffset.x = mix(this.holdOffset.x, 0, relax);
        this.holdOffset.z = mix(this.holdOffset.z, 0, relax);
        const dyTarget = this.targetHoldY - this.holdOffset.y;
        this.holdOffset.y += clamp(dyTarget, -0.22 * subDt, 0.22 * subDt);
      }

      // World location & velocity of the upper-torso grab point on the plush
      tmpV1.set(0, 0.075 * q.scale, 0);
      q.b.quaternion.vmult(tmpV1, tmpV2);
      const gx = q.b.position.x + tmpV2.x;
      const gy = q.b.position.y + tmpV2.y;
      const gz = q.b.position.z + tmpV2.z;

      const wx = q.b.angularVelocity.x, wy = q.b.angularVelocity.y, wz = q.b.angularVelocity.z;
      const vgx = q.b.velocity.x + (wy * tmpV2.z - wz * tmpV2.y);
      const vgy = q.b.velocity.y + (wz * tmpV2.x - wx * tmpV2.z);
      const vgz = q.b.velocity.z + (wx * tmpV2.y - wy * tmpV2.x);

      const tx = this.clawPos.x + this.holdOffset.x;
      const ty = this.clawPos.y + this.holdOffset.y;
      const tz = this.clawPos.z + this.holdOffset.z;

      const ex = tx - gx, ey = ty - gy, ez = tz - gz;
      // Velocity-bounded overdamped winch coupling: prevents rubber-band slingshot jumps when a heavy plush frees from a pile!
      const desVx = this.clawVel.x + clamp(ex * 3.6, -0.55, 0.55);
      const desVy = this.clawVel.y + clamp(ey * 3.4, -0.35, 0.20);
      const desVz = this.clawVel.z + clamp(ez * 3.6, -0.55, 0.55);

      let fx = (desVx - vgx) * 28 * m;
      let fy = Math.max(-weight * 0.12, weight * 0.74 + (desVy - vgy) * 34 * m);
      let fz = (desVz - vgz) * 28 * m;

      let fMax;
      const holdCut = this.holdNeed;
      const slippingInCarry = this.carrySlip && this.phase === 'carry';
      if (this.grip >= holdCut && !slippingInCarry) {
        // Secure grip: holds plush weight + smooth lift/carry inertia while still bounding peak force
        fMax = weight * (2.55 + this.grip * 1.5);
      } else {
        // Weak/marginal grip or gantry-carry shake slip: friction capacity gradually yields to plush weight!
        const margin = clamp((this.grip - 0.14) / Math.max(0.08, holdCut - 0.14), 0, 1);
        const fCap = weight * (1.36 + margin * 0.24) * (1 - this.slipProgress * 0.48);
        if ((this.phase === 'lift' || slippingInCarry) && fy > fCap * 0.70) {
          this.slipProgress += subDt * (slippingInCarry ? 1.85 : 0.95 + (1 - margin) * 1.35);
          this.holdOffset.y -= subDt * (0.11 + this.slipProgress * 0.16);
          q.b.torque.x += Math.sin(this.settle * 14) * 0.18 * m;
          q.b.torque.z += Math.cos(this.settle * 12) * 0.18 * m;
        }
        fMax = Math.max(0, fCap);
        if (this.slipProgress >= 1.0) {
          if (!this.slipSounded) {
            this.slipSounded = true;
            this.onSound('slip');
            if (this.phase === 'carry') this.onCallout('close');
          }
          this.release();
          return;
        }
      }

      const fMag = Math.hypot(fx, fy, fz);
      if (fMag > fMax && fMag > 1e-5) {
        const s = fMax / fMag;
        fx *= s;
        fy *= s;
        fz *= s;
      }

      q.b.wakeUp();
      tmpForce.set(fx, fy, fz);
      // In Cannon-es, the 2nd argument to applyForce is relativePoint = worldPoint - body.position (i.e. tmpV2)!
      q.b.applyForce(tmpForce, tmpV2);
      // Soft silicone pad rotational damping so the heavy plush hangs and swings naturally without spinning wildly
      const rotDamp = Math.exp(-subDt * 2.4);
      q.b.angularVelocity.x *= rotDamp;
      q.b.angularVelocity.y *= Math.exp(-subDt * 3.2);
      q.b.angularVelocity.z *= rotDamp;

      // Equal and opposite load reaction back onto the claw cable & pendulum!
      this.loadReaction.x -= fx;
      this.loadReaction.y -= fy;
      this.loadReaction.z -= fz;
    }
  }

  evaluateTarget() {
    if (!this.toys || !this.toys.length) return;
    let bestToy = null;
    let bestScore = -Infinity;
    for (const q of this.toys) {
      const dist = Math.hypot(q.b.position.x - this.aim.x, q.b.position.z - this.aim.z);
      if (dist < 0.38) {
        const s = 1 - dist * 2.3 - q.d.level * 0.06;
        if (s > bestScore) {
          bestScore = s;
          bestToy = q;
        }
      }
    }
    this.aimedRef = bestToy;
    const tid = bestToy ? String(bestToy.d.id) + (bestToy.shiny ? ':s' : '') : '';
    const strong = bestScore > 0.42;
    if (tid !== this.lastTargetId || strong !== this.lastLockStrong) {
      this.lastTargetId = tid;
      this.lastLockStrong = strong;
      this.onTarget(bestToy ? bestToy.d : null, strong, !!bestToy?.shiny);
    }
  }

  updateClaw(dt) {
    const safeDt = Math.max(0.004, dt || 0.016);
    const { x, z } = this.aim;

    // Compute gantry velocity & acceleration to drive true cable pendulum sway!
    const vx = (x - this.prevAim.x) / safeDt;
    const vz = (z - this.prevAim.z) / safeDt;
    const ax = clamp((vx - this.prevAim.vx) / safeDt, -26, 26);
    const az = clamp((vz - this.prevAim.vz) / safeDt, -26, 26);
    this.prevAim.x = x;
    this.prevAim.z = z;
    this.prevAim.vx = vx;
    this.prevAim.vz = vz;

    const cableLen = Math.max(0.28, 2.38 - this.y);
    const omega2 = 9.81 / (cableLen + 0.34);
    const damping = this.phase === 'ready' ? 5.6 : 3.4;
    // Couple plush weight horizontal reaction back into the steel claw's cable pendulum!
    const rx = clamp(this.loadReaction.x, -18, 18) * 0.042;
    const rz = clamp(this.loadReaction.z, -18, 18) * 0.042;
    this.sway.vx += (-omega2 * this.sway.x - damping * this.sway.vx - ax * 0.08 + rx) * safeDt;
    this.sway.vz += (-omega2 * this.sway.z - damping * this.sway.vz - az * 0.08 + rz) * safeDt;
    this.sway.x = clamp(this.sway.x + this.sway.vx * safeDt, -0.24, 0.24);
    this.sway.z = clamp(this.sway.z + this.sway.vz * safeDt, -0.24, 0.24);

    // Vertical cable stretch/recoil driven directly by actual plush weight tension (loadReaction.y)!
    const ry = clamp(this.loadReaction.y, -24, 12) * 0.24;
    this.yBounceVel += (-76 * this.yBounce - 12.5 * this.yBounceVel + ry) * safeDt;
    this.yBounce = clamp(this.yBounce + this.yBounceVel * safeDt, -0.075, 0.055);

    const swayOffsetX = Math.sin(this.sway.x) * Math.min(0.42, cableLen * 0.52);
    const swayOffsetZ = Math.sin(this.sway.z) * Math.min(0.42, cableLen * 0.52);
    const clawX = x + swayOffsetX;
    const clawY = this.y + this.yBounce;
    const clawZ = z + swayOffsetZ;

    this.prevClawPos.copy(this.clawPos);
    this.clawPos.set(clawX, clawY, clawZ);
    this.clawVel.set(
      (clawX - this.prevClawPos.x) / safeDt,
      (clawY - this.prevClawPos.y) / safeDt,
      (clawZ - this.prevClawPos.z) / safeDt
    );

    // Position gantry & trolley + spin winch spool proportionally to cable payout!
    this.carrier.position.set(x, 2.44, z);
    this.visualRail.position.z = z;
    if (this.spool) this.spool.rotation.x = (2.22 - this.y) * 10.5;

    // Position and tilt swinging steel claw head
    this.claw.position.set(clawX, clawY, clawZ);
    this.claw.rotation.set(this.sway.z * 0.65, this.angle, -this.sway.x * 0.65);
    this.claw.updateMatrixWorld(true);

    // Orient steel hoist wire cleanly from winch spool down to swinging claw swivel!
    const topAnchor = P.set(x, 2.385, z);
    const botAnchor = Qv.set(clawX, clawY + 0.235, clawZ);
    const wireLen = Math.max(0.03, topAnchor.distanceTo(botAnchor));
    this.wire.position.copy(topAnchor).lerp(botAnchor, 0.5);
    this.wire.scale.set(0.015, wireLen, 0.015);
    const dir = Qv.clone().sub(topAnchor).normalize();
    this.wire.quaternion.setFromUnitVectors(UP, dir.negate());

    // Stretch coiled umbilical power cord smoothly along the hoist span
    if (this.cord) {
      this.cord.position.set(x + 0.06, 2.38, z - 0.04);
      this.cord.scale.set(1, Math.max(0.14, 2.38 - (clawY + 0.16)), 1);
    }

    // Update claw LED status ring color & theatrical follow-spotlight!
    if (this.clawSpot) {
      this.clawSpot.position.set(clawX, 2.34, clawZ);
      this.clawSpot.target.position.set(clawX, 0.05, clawZ);
      const activeStage = this.phase !== 'ready' && this.phase !== 'return';
      const targetSpot = activeStage ? (this.perfectDrop || this.pityActive ? 7.6 : 5.8) : 2.3;
      this.clawSpot.intensity = mix(this.clawSpot.intensity, targetSpot, clamp(safeDt * 6, 0, 1));
      this.clawSpot.color.setHex(this.perfectDrop || this.pityActive ? 0xffe294 : 0xfff1cf);
      if (this.showcaseLight) {
        this.showcaseLight.intensity = mix(this.showcaseLight.intensity, activeStage ? 1.35 : 2.3, clamp(safeDt * 5, 0, 1));
      }
    }
    if (this.clawLedMat) {
      if (this.casual && this.clawMode === 'magnet') {
        this.clawLedMat.color.setHex(0x38bdf8); // Electric Magnet cyan!
      } else if (this.casual && this.clawMode === 'sweep') {
        this.clawLedMat.color.setHex(0xf97316); // Bumper Sweep orange!
      } else if (this.perfectDrop || (this.casual && this.pityActive && this.phase !== 'ready')) {
        this.clawLedMat.color.setHex(0xffe074); // Overdrive gold!
      } else if (this.held && (this.phase === 'lift' || this.phase === 'carry')) {
        this.clawLedMat.color.setHex(0x98f7c8); // Emerald grip lock!
      } else if (this.phase === 'lower' || this.phase === 'close') {
        this.clawLedMat.color.setHex(0xffd088); // Active amber solenoid!
      } else {
        this.clawLedMat.color.copy(this.clawAccent);
      }
    }

    // Optical aiming reticle + breathing Perfect-Timing window + target lock glow
    const showAim = this.phase === 'ready';
    this.ring.visible = showAim;
    if (this.beam) this.beam.visible = showAim;
    if (showAim) {
      this.evaluateTarget();
      let level = 0.021;
      for (const q of this.toys) {
        if (Math.hypot(q.b.position.x - x, q.b.position.z - z) < 0.26) {
          level = Math.max(level, q.b.position.y + 0.30);
        }
      }
      this.ring.position.set(x, level, z);
      const wave = Math.sin(this.settle * 3.8);
      this.perfectReady = this.lastLockStrong && wave > 0.35;
      const pulse = 1 + wave * (this.lastLockStrong ? 0.085 : 0.035);
      const lockScale = this.lastLockStrong ? 0.90 * pulse : 1.0 * pulse;
      this.ring.scale.set(lockScale, 1, lockScale);
      this.ringTicks.rotation.y = this.angle;
      if (this.casual && this.clawMode === 'magnet') {
        this.ringMat.color.setHex(0x38bdf8);
        this.ringMat.opacity = 0.96;
      } else if (this.casual && this.clawMode === 'sweep') {
        this.ringMat.color.setHex(0xf97316);
        this.ringMat.opacity = 0.96;
      } else if (this.perfectReady) {
        this.ringMat.color.setHex(0xffe07d);
        this.ringMat.opacity = 1.0;
      } else if (this.lastLockStrong) {
        this.ringMat.color.setHex(0x9ef5ca);
        this.ringMat.opacity = 0.95;
      } else {
        this.ringMat.color.copy(this.clawAccent);
        this.ringMat.opacity = 0.78;
      }
      if (this.beam) {
        const bLen = Math.max(0.2, clawY - 0.36 - level);
        this.beam.position.set(x, level + bLen * 0.5, z);
        this.beam.scale.set(1, bLen, 1);
        this.beamMat.color.copy(this.ringMat.color);
      }
    }

    // Compliant finger aperture: fingers smoothly stop against the plush body instead of slicing through or snapping backward!
    let minOpen = 0.05;
    if (this.held) {
      minOpen = clamp(0.25 + (this.held.scale - 0.91) * 0.42 + Math.sin(this.slipProgress * Math.PI) * 0.08, 0.20, 0.38);
    } else if (this.phase === 'close' && this.toys) {
      for (const q of this.toys) {
        const d = Math.hypot(q.b.position.x - clawX, q.b.position.z - clawZ);
        const dy = Math.abs(q.b.position.y - (clawY - 0.39));
        if (d < 0.25 && dy < 0.28) {
          minOpen = Math.max(minOpen, clamp(0.25 + (q.scale - 0.91) * 0.4 - d * 0.28, 0.14, 0.33));
        }
      }
    }
    const targetOpen = Math.max(this.commandOpen, minOpen);
    this.openness = mix(this.openness, targetOpen, 1 - Math.exp(-safeDt * 13));

    // Live vertical plunger motion & articulated 3-prong finger + push-rod kinematics
    if (this.plunger) {
      this.plunger.position.y = mix(0.055, -0.028, this.openness);
    }

    for (let j = 0; j < 3; j++) {
      const { arm, tip, strut, elbowAnchor, parent } = this.fingers[j];
      arm.rotation.z = 0.58 * this.openness - 0.33;
      arm.updateMatrixWorld(true);

      // Connect push-rod strut between sliding plunger collar and finger elbow!
      if (strut && this.plunger) {
        const pLocalX = 0.048;
        const pLocalY = -0.158 + this.plunger.position.y;
        const eWorld = elbowAnchor.getWorldPosition(P);
        const eLocal = parent.worldToLocal(eWorld.clone());
        const midX = (pLocalX + eLocal.x) * 0.5;
        const midY = (pLocalY + eLocal.y) * 0.5;
        const dist = Math.hypot(eLocal.x - pLocalX, eLocal.y - pLocalY);
        strut.position.set(midX, midY, 0);
        strut.scale.set(0.018, Math.max(0.02, dist), 0.018);
        strut.rotation.z = Math.atan2(eLocal.y - pLocalY, eLocal.x - pLocalX) - Math.PI / 2;
      }

      tip.getWorldPosition(P);
      this.tipPoints[j].set(P.x, P.y, P.z);
    }

    // Animate live 3D front-deck joystick & arcade push button!
    if (this.joystickPivot) {
      const tx = (this.moving.has('right') ? 1 : 0) - (this.moving.has('left') ? 1 : 0);
      const tz = (this.moving.has('down') ? 1 : 0) - (this.moving.has('up') ? 1 : 0);
      this.joyTilt.x = mix(this.joyTilt.x, tx * 0.36, clamp(safeDt * 14, 0, 1));
      this.joyTilt.z = mix(this.joyTilt.z, tz * 0.36, clamp(safeDt * 14, 0, 1));
      this.joystickPivot.rotation.set(this.joyTilt.z, 0, -this.joyTilt.x);
    }
    if (this.arcadeBtn) {
      this.btnPress = Math.max(0, this.btnPress - safeDt * 4.5);
      this.arcadeBtn.position.y = -0.412 - this.btnPress * 0.018;
    }
  }

  updateState(dt) {
    if (this.phase === 'ready') {
      if (this.autoAim && this.toys[0]) {
        this.aim.x = this.toys[0].b.position.x;
        this.aim.z = this.toys[0].b.position.z;
      }
      for (const dir of this.moving) this.nudge(dir, dt * 1.32);
      return;
    }

    const phase = this.phase;
    this.lastT += dt;
    const t = clamp(this.lastT / STEPS[phase], 0, 1);
    const u = ease(t);

    if (phase === 'lower') {
      this.commandOpen = 1;
      this.y = mix(2.22, this.low, winchCurve(t));
      if (t > 0.92 && !this.touchSounded) {
        this.touchSounded = true;
        this.yBounceVel -= 0.18;
        this.onSound('touch');
        for (const q of this.toys) {
          const dist = Math.hypot(q.b.position.x - this.aim.x, q.b.position.z - this.aim.z);
          if (dist < 0.38) {
            q.squashVel -= 0.65 * (1 - dist / 0.38);
          }
        }
      }
    }

    if (phase === 'close') {
      if (this.casual && this.clawMode === 'sweep') {
        this.commandOpen = 1;
        if (!this.sweptInClose) this.performSweep();
        if (this.sweepFrom && this.sweepTo) {
          this.aim.x = mix(this.sweepFrom.x, this.sweepTo.x, u);
          this.aim.z = mix(this.sweepFrom.z, this.sweepTo.z, u);
        }
      } else {
        this.commandOpen = mix(1, 0.05, u);
        if (t >= 0.55 && !this.acquiredInClose) {
          this.acquiredInClose = true;
          this.acquire();
        }
      }
    }

    if (phase === 'lift') {
      this.commandOpen = 0.05;
      // Steady DC gearmotor winch lift: low acceleration & <0.45g braking so the plush stays heavy in the talons at all times!
      this.y = mix(this.low, 2.22, winchCurve(t));
      if (this.held) {
        this.held.squash = mix(this.held.squash, 0.075, clamp(dt * 6, 0, 1));
      }
    }

    if (phase === 'carry') {
      this.commandOpen = 0.05;
      const w = winchCurve(t);
      this.aim.x = mix(this.startAim.x, SLOT.x, w);
      this.aim.z = mix(this.startAim.z, SLOT.z, w);
      if (this.held) {
        this.held.squash = mix(this.held.squash, 0.07, clamp(dt * 7, 0, 1));
      }
    }

    if (phase === 'release') {
      this.commandOpen = u;
      if (t > 0.18 && this.held) {
        const dropToy = this.held;
        this.awarded = dropToy;
        this.release();
        // Let the plush drop naturally under gravity from its current carriage velocity without artificial jumps
        dropToy.b.velocity.x *= 0.35;
        dropToy.b.velocity.z *= 0.35;
        dropToy.b.velocity.y = Math.min(dropToy.b.velocity.y, -0.35);
      }
    }

    if (phase === 'return') {
      this.commandOpen = 1;
      const w = smooth5(t);
      this.aim.x = mix(SLOT.x, this.startAim.x, w);
      this.aim.z = mix(SLOT.z, this.startAim.z, w);
    }

    if (t < 1) return;

    if (phase === 'lower') this.startAt('close');
    if (phase === 'close') {
      if (!this.acquiredInClose) {
        this.acquiredInClose = true;
        this.acquire();
      }
      this.startAt('lift');
    }
    if (phase === 'lift') this.startAt('carry');
    if (phase === 'carry') this.startAt('release');
    if (phase === 'release') {
      if (!this.turnCaught) {
        const hit =
          (this.awarded && this.toys.includes(this.awarded) && inChute(this.awarded.b.position) && this.awarded) ||
          this.toys.find((q) => q !== this.held && inChute(q.b.position));
        if (hit) {
          this.awardPlush(hit);
        } else {
          this.onCatch(null);
        }
      }
      this.startAt('return');
    }
    if (phase === 'return') {
      if (this.casual && this.orbRespawn > 0) {
        this.orbRespawn--;
        if (this.orbRespawn === 0) this.spawnOrb();
      }
      this.startAt('ready');
    }
  }

  awardPlush(hit) {
    if (!hit || !this.toys.includes(hit)) return;
    if (hit.isOrb) {
      this.detonateOrb(hit);
      return;
    }
    this.turnCaught = true;
    if (this.awarded === hit) this.awarded = null;
    if (this.held === hit) this.release();
    this.chuteFlash = 1.0;
    this.shake = Math.max(this.shake, 0.036);
    this.spawnChuteSparks();
    this.take(hit);
    this.onCatch(hit.d, { shiny: !!hit.shiny });
    if (Number.isInteger(hit.d.id)) {
      const sRate = this.casual ? (this.cfg.shinyRate ?? SHINY_RATE) : 0;
      this.spawn(hit.d.id, -0.32, -0.7, 1.15, (this.toys.length + 3) % 7, this.casual && Math.random() < sRate);
    }
  }

  take(q) {
    this.toys.splice(this.toys.indexOf(q), 1);
    this.world.removeBody(q.b);
    this.cabinet.remove(q.o);
    q.o.userData.dispose();
    if (q.shadow) {
      this.cabinet.remove(q.shadow);
      q.shadow.userData.dispose();
    }
  }

  tick(now) {
    if (!this.running) return;
    requestAnimationFrame(this.tick);
    const dt = clamp((now - this.last) / 1000, 0, 0.035);
    this.last = now;
    if (!this.world || document.hidden) return;
    this.settle += dt;

    this.updateState(dt);
    this.updateClaw(dt);

    for (const q of this.toys) {
      if (q === this.held || q.b.sleepState === C.Body.SLEEPING || q.b.position.y > 0.7) continue;
      q.b.quaternion.vmult(worldUp, bodyUp);
      // Mass-scaled damped self-righting so heavy plushies settle gently without roly-poly oscillation
      const spring = 0.95 * q.b.mass;
      q.b.torque.x -= bodyUp.z * spring;
      q.b.torque.z += bodyUp.x * spring;
    }

    this.world.step(1 / 100, dt, 4);

    for (const q of this.toys) {
      // Detect landing impacts for squishy plush bounce & soft muffled thud sound!
      const vy = q.b.velocity.y;
      const dvY = vy - q.prevVy;
      q.prevVy = vy;
      if (dvY > 1.35 && this.settle > 0.8 && q !== this.held) {
        q.squashVel -= Math.min(3.5, dvY * 0.72);
        if (dvY > 2.2) this.onSound('thud');
      }

      // Harmonic soft-body squash-and-stretch oscillator on the visual plushie!
      q.squashVel += (-95 * q.squash - 9.2 * q.squashVel) * dt;
      q.squash = clamp(q.squash + q.squashVel * dt, -0.22, 0.22);

      const isAimed = q === this.aimedRef && this.phase === 'ready';
      // Living eyes: idle blinks, wide-eyed when targeted, squeezed shut while dangling from the claw.
      if (q.eyes.length) {
        let target = 1;
        if (q === this.held) target = 0.12;
        else if (isAimed) target = 1.22;
        if (q.blinkT > 0) {
          q.blinkT -= dt;
          target = Math.min(target, 0.08);
        } else if (q !== this.held) {
          q.blinkIn -= dt;
          if (q.blinkIn <= 0) {
            q.blinkT = 0.13;
            q.blinkIn = 2.2 + Math.random() * 4.2;
          }
        }
        q.eyeOpen = mix(q.eyeOpen, target, clamp(dt * 22, 0, 1));
        for (const e of q.eyes) {
          if (e.kind === 'bead') e.mesh.scale.y = e.sy * q.eyeOpen;
          else e.mesh.visible = q.eyeOpen > 0.45;
        }
      }
      const breath = isAimed ? Math.sin(this.settle * 8.4) * 0.032 : Math.sin(this.settle * 2.2 + q.scale * 31) * 0.007;
      const sq = q.squash + breath;
      q.o.position.copy(q.b.position);
      q.o.quaternion.copy(q.b.quaternion);
      if (isAimed) {
        q.o.rotateZ(Math.sin(this.settle * 6.5) * 0.035);
      }
      if (q.sparkles) {
        q.sparkles.rotation.y = this.settle * 0.9;
        q.sparkles.material.opacity = 0.62 + Math.sin(this.settle * 5.2) * 0.3;
      }
      q.o.scale.set(q.scale * (1 - sq * 0.55), q.scale * (1 + sq * 0.78), q.scale * (1 - sq * 0.55));

      if (q.shadow) {
        const { x, y, z } = q.b.position;
        q.shadow.visible = !(x < -0.82 && z > 0.44) && y < 1.25;
        q.shadow.position.set(x, 0.019, z);
        q.shadow.scale.set(0.81 + y * 0.28, 0.66 + y * 0.28, 1);
        q.shadow.material.opacity = Math.min(0.84, Math.max(0, 1.12 - y));
      }
      if (q.b.position.y < -0.8) {
        q.b.position.set(0.57, 0.71, -0.47);
        q.b.velocity.setZero();
        q.b.wakeUp();
      }
    }

    // Real-time optical chute drop sensor: any plush falling into the prize chute triggers catch FX & reward immediately!
    if (this.settle > 0.5) {
      for (let i = this.toys.length - 1; i >= 0; i--) {
        const q = this.toys[i];
        if (q === this.held) continue;
        if (q.b.position.y < 0.08 && inChute(q.b.position)) {
          this.awardPlush(q);
          break;
        }
      }
    }

    // Animate drifting dust motes in showcase light
    if (this.dust && this.dustBase) {
      const pos = this.dust.geometry.attributes.position.array;
      for (let i = 0; i < this.dustBase.length; i++) {
        const d = this.dustBase[i];
        pos[i * 3] = d.px + Math.sin(this.settle * d.sp + d.ph) * 0.09;
        pos[i * 3 + 1] = d.py + Math.cos(this.settle * d.sp * 0.7 + d.ph) * 0.06;
        pos[i * 3 + 2] = d.pz + Math.sin(this.settle * d.sp * 0.5 - d.ph) * 0.08;
      }
      this.dust.geometry.attributes.position.needsUpdate = true;
    }

    // Animate 3D chute celebration sparkles & chute flash
    if (this.chuteFlash > 0) {
      this.chuteFlash = Math.max(0, this.chuteFlash - dt * 1.4);
      if (this.chuteLight) this.chuteLight.intensity = 0.9 + this.chuteFlash * 4.2;
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.max) {
        this.cabinet.remove(s.mesh);
        s.mesh.material.dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 4.8 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      const frac = 1 - s.life / s.max;
      s.mesh.material.opacity = frac;
      s.mesh.scale.setScalar((0.02 + frac * 0.024));
    }

    // Smoothly interpolated camera with subtle dynamic action framing & damped micro-shake
    const userDragging = this.pointers.size > 0;
    let actionZoom = 0;
    let targetX = 0;
    let targetY = 0.98;
    let targetZ = 0;
    if (!userDragging) {
      if (this.phase === 'close' || this.phase === 'lift') {
        actionZoom = 0.055;
        targetX = this.aim.x * 0.14;
        targetY = 0.92;
        targetZ = this.aim.z * 0.10;
      } else if (this.phase === 'release') {
        actionZoom = 0.03;
        targetX = SLOT.x * 0.14;
        targetY = 0.88;
      }
    }

    const introSlow = this.intro > 0;
    if (introSlow) this.intro = Math.max(0, this.intro - dt / 2.6);
    const camAlpha = clamp(1 - Math.exp(-dt * (userDragging ? 22 : introSlow ? 2.1 : 8.5)), 0, 1);
    this.curLook.theta = mix(this.curLook.theta, this.look.theta, camAlpha);
    this.curLook.phi = mix(this.curLook.phi, this.look.phi, camAlpha);
    this.curLook.zoom = mix(this.curLook.zoom, this.look.zoom + actionZoom, camAlpha);
    this.curCenter.lerp(this.lookCenter.set(targetX, targetY, targetZ), camAlpha * 0.7);

    this.shake = Math.max(0, this.shake - dt * 0.16);
    const shX = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const shY = this.shake ? (Math.random() - 0.5) * this.shake : 0;

    const v = this.curLook;
    const r = (this.camera.aspect < 1.08 ? 7.5 / Math.min(1, this.camera.aspect + 0.11) : 7.05) / v.zoom;
    this.camera.position.set(
      this.curCenter.x + r * Math.cos(v.phi) * Math.sin(v.theta) + shX,
      this.curCenter.y + r * Math.sin(v.phi) + shY,
      this.curCenter.z + r * Math.cos(v.phi) * Math.cos(v.theta)
    );
    this.camera.lookAt(this.curCenter);
    this.gl.render(this.scene, this.camera);
  }
}
