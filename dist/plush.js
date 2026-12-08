import * as T from './vendor/three.module.min.js';

const sphere = new T.SphereGeometry(1, 32, 22);
const smallSphere = new T.SphereGeometry(1, 18, 14);
const cone = new T.ConeGeometry(1, 1, 20, 2);
const cyl = new T.CylinderGeometry(1, 1, 1, 20);

const badgeShape = new T.Shape();
for (let i = 0; i < 10; i++) {
  const a = Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 ? 0.45 : 1;
  badgeShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
}
badgeShape.closePath();
const badge = new T.ExtrudeGeometry(badgeShape, {
  depth: 0.28,
  bevelEnabled: true,
  bevelThickness: 0.09,
  bevelSize: 0.07,
  bevelSegments: 2,
  curveSegments: 8,
});
badge.center();

const crescentShape = new T.Shape();
crescentShape.absarc(0, 0, 1, 0.35, 4.75, false);
crescentShape.quadraticCurveTo(0.84, -0.52, Math.cos(0.35), Math.sin(0.35));
crescentShape.closePath();
const moonPatch = new T.ExtrudeGeometry(crescentShape, {
  depth: 0.16,
  bevelEnabled: true,
  bevelThickness: 0.05,
  bevelSize: 0.045,
  bevelSegments: 2,
  curveSegments: 12,
});
moonPatch.center();

// Sculpted scalloped bat / dragon wing geometry (right side; mirror with negative X scale).
const wingShape = new T.Shape();
wingShape.moveTo(0, 0.05);
wingShape.quadraticCurveTo(0.45, 0.62, 1.0, 0.48);
wingShape.quadraticCurveTo(0.88, 0.08, 0.94, -0.26);
wingShape.quadraticCurveTo(0.68, -0.06, 0.56, -0.34);
wingShape.quadraticCurveTo(0.36, -0.10, 0.24, -0.32);
wingShape.quadraticCurveTo(0.10, -0.14, 0, -0.18);
wingShape.closePath();
const wingGeo = new T.ExtrudeGeometry(wingShape, {
  depth: 0.14,
  bevelEnabled: true,
  bevelThickness: 0.06,
  bevelSize: 0.045,
  bevelSegments: 2,
  curveSegments: 10,
});
wingGeo.translate(0, 0, -0.07);

// Scalloped seashell geometry for otter & coral octo.
const shellShape = new T.Shape();
shellShape.moveTo(-0.32, -0.65);
shellShape.quadraticCurveTo(-0.98, 0.05, -0.78, 0.58);
shellShape.quadraticCurveTo(-0.42, 0.95, 0, 0.98);
shellShape.quadraticCurveTo(0.42, 0.95, 0.78, 0.58);
shellShape.quadraticCurveTo(0.98, 0.05, 0.32, -0.65);
shellShape.lineTo(-0.32, -0.65);
const shellGeo = new T.ExtrudeGeometry(shellShape, {
  depth: 0.28,
  bevelEnabled: true,
  bevelThickness: 0.09,
  bevelSize: 0.06,
  bevelSegments: 2,
  curveSegments: 10,
});
shellGeo.center();

// Spiraled pearlescent horn for narwhal.
const hornPts = [];
for (let i = 0; i <= 18; i++) {
  const f = i / 18;
  const ridge = 1 + 0.12 * Math.sin(f * Math.PI * 10);
  const r = Math.max(0.06, (1 - f * 0.92) * ridge);
  hornPts.push(new T.Vector2(r, f * 2 - 1));
}
const hornGeo = new T.LatheGeometry(hornPts, 20);

let weaveMap;
let weaveBump;
function fabricTextures() {
  if (weaveMap && weaveBump) return { map: weaveMap, bump: weaveBump };
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#fbf7f2';
  x.fillRect(0, 0, w, h);

  const bc = document.createElement('canvas');
  bc.width = w; bc.height = h;
  const bx = bc.getContext('2d');
  bx.fillStyle = '#808080';
  bx.fillRect(0, 0, w, h);

  let seed = 73;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Soft cloudy tonal minky variation so fabric feels warm and creamy instead of noisy.
  for (let i = 0; i < 180; i++) {
    const u = rnd() * w, v = rnd() * h, rad = 14 + rnd() * 28;
    const g = x.createRadialGradient(u, v, 0, u, v, rad);
    const warm = i % 2 === 0;
    g.addColorStop(0, warm ? 'rgba(255,251,244,0.16)' : 'rgba(222,208,198,0.10)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(u - rad, v - rad, rad * 2, rad * 2);
  }

  // Fine directional minky plush pile strokes (gentle in albedo, crisp in bump).
  for (let i = 0; i < 36000; i++) {
    const u = rnd() * w, v = rnd() * h;
    const len = 1.4 + 3.2 * rnd();
    const ang = Math.sin(u * 0.028 + v * 0.036) * 0.75 + Math.cos(u * 0.015 - v * 0.072) * 0.4 + (rnd() - 0.5) * 0.55;
    const du = len * Math.cos(ang), dv = len * Math.sin(ang);
    const bright = i % 3 === 0;
    x.strokeStyle = bright ? 'rgba(255,253,249,0.44)' : 'rgba(162,142,132,0.085)';
    x.lineWidth = 0.45 + rnd() * 0.75;
    x.beginPath(); x.moveTo(u, v); x.lineTo(u + du, v + dv); x.stroke();

    bx.strokeStyle = bright ? 'rgba(235,235,235,0.46)' : 'rgba(42,42,42,0.38)';
    bx.lineWidth = 0.6 + rnd() * 0.9;
    bx.beginPath(); bx.moveTo(u, v); bx.lineTo(u + du, v + dv); bx.stroke();
  }

  // Delicate plush panel stitch seams.
  for (const u of [34, 248, 430]) {
    const drawSeam = (ctx, offset, color, width, dash) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let v = -2; v <= h + 2; v += 3) {
        const a = u + offset + 6 * Math.sin((Math.PI * v) / h);
        if (v === -2) ctx.moveTo(a, v);
        else ctx.lineTo(a, v);
      }
      ctx.stroke();
    };
    drawSeam(x, 0, 'rgba(150,130,120,0.22)', 1.9, []);
    drawSeam(x, 1.4, 'rgba(255,250,242,0.52)', 1.0, []);
    drawSeam(x, -1.5, 'rgba(165,146,136,0.34)', 1.1, [2.5, 4.5]);
    drawSeam(bx, 0, 'rgba(25,25,25,0.55)', 2.4, []);
    drawSeam(bx, 1.6, 'rgba(220,220,220,0.45)', 1.3, []);
  }
  x.setLineDash([]);
  bx.setLineDash([]);

  weaveMap = new T.CanvasTexture(c);
  weaveMap.colorSpace = T.SRGBColorSpace;
  weaveMap.wrapS = weaveMap.wrapT = T.RepeatWrapping;
  weaveMap.anisotropy = 4;

  weaveBump = new T.CanvasTexture(bc);
  weaveBump.wrapS = weaveBump.wrapT = T.RepeatWrapping;
  weaveBump.anisotropy = 4;
  return { map: weaveMap, bump: weaveBump };
}

// Material tag helpers: bucket 0 = minky plush, 1 = glossy safety eye/gem, 2 = metallic satin/gold charm
const eyeMat = new T.MeshStandardMaterial({ color: 0x221728, roughness: 0.12 });
eyeMat.userData.bucket = 1;
const glintMat = new T.MeshBasicMaterial({ color: 0xffffff });
// Live (unbaked) glossy eye bead material: deep candy-black with a lacquered clearcoat.
const eyeGlossMat = new T.MeshPhysicalMaterial({ color: 0x1c1222, roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 });
glintMat.userData.bucket = 1;
const noseMat = new T.MeshStandardMaterial({ color: 0x3a2535, roughness: 0.45 });
noseMat.userData.bucket = 0;
const rosyMat = new T.MeshStandardMaterial({ color: 0xf49ba1, roughness: 0.88 });
rosyMat.userData.bucket = 0;
const mouthMat = new T.MeshStandardMaterial({ color: 0x3b2434, roughness: 0.48 });
mouthMat.userData.bucket = 0;
const tongueMat = new T.MeshStandardMaterial({ color: 0xf07f95, roughness: 0.72 });
tongueMat.userData.bucket = 0;

function makeColorMat(color, bucket = 0) {
  const m = new T.MeshStandardMaterial({ color, roughness: bucket === 2 ? 0.25 : 0.94 });
  m.userData.bucket = bucket;
  return m;
}

export function makePlush(d) {
  const g = new T.Group();
  const baseCol = new T.Color(d.color);
  const trimCol = new T.Color(d.trim);
  const darkCol = baseCol.clone().multiplyScalar(0.74);
  const deepCol = baseCol.clone().multiplyScalar(0.58);
  const lightCol = baseCol.clone().lerp(new T.Color(0xfff8f0), 0.38);

  const base = makeColorMat(baseCol, 0);
  const trim = makeColorMat(trimCol, 0);
  const dark = makeColorMat(darkCol, 0);
  const deep = makeColorMat(deepCol, 0);
  const light = makeColorMat(lightCol, 0);
  const milk = makeColorMat(0xfff2e4, 0);
  const cream = makeColorMat(0xffe8ce, 0);
  const leaf = makeColorMat(0x7fc47d, 0);
  const berry = makeColorMat(0xe85a6f, 0);
  const cherry = makeColorMat(0xd9364f, 1);
  const blueberry = makeColorMat(0x5264a8, 1);
  const cocoa = makeColorMat(0x6c4a3c, 0);
  const gold = makeColorMat(0xffd269, 2);
  const brass = makeColorMat(0xd8a85e, 2);
  const pearl = makeColorMat(0xfff5ec, 2);
  const made = [base, trim, dark, deep, light, milk, cream, leaf, berry, cherry, blueberry, cocoa, gold, brass, pearl];

  const ell = (x, y, z, a, b, c, m = base, tilt = 0, geo = sphere) => {
    const useGeo = geo === sphere && Math.max(a, b, c) < 0.095 ? smallSphere : geo;
    const o = new T.Mesh(useGeo, m);
    o.position.set(x, y, z);
    o.scale.set(a, b, c);
    o.rotation.z = tilt;
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const star = (x, y, z, size, mat = gold, tilt = -0.14) => {
    const o = ell(x, y, z, size, size, size * 0.6, mat, tilt, badge);
    return o;
  };
  const bow = (x, y, z, s = 1, mat = trim, centerMat = gold) => {
    ell(x - 0.044 * s, y, z, 0.056 * s, 0.036 * s, 0.026 * s, mat, -0.28);
    ell(x + 0.044 * s, y, z, 0.056 * s, 0.036 * s, 0.026 * s, mat, 0.28);
    ell(x - 0.022 * s, y - 0.038 * s, z - 0.004, 0.020 * s, 0.044 * s, 0.014 * s, mat, 0.24);
    ell(x + 0.022 * s, y - 0.038 * s, z - 0.004, 0.020 * s, 0.044 * s, 0.014 * s, mat, -0.24);
    ell(x, y, z + 0.014 * s, 0.025 * s, 0.025 * s, 0.022 * s, centerMat);
  };
  const cape = (mat = dark, hemMat = gold, y = -0.09) => {
    // Cozy plush shoulder cape wrapping around the upper torso.
    const cMesh = new T.Mesh(new T.CylinderGeometry(0.185, 0.295, 0.18, 22, 1, false, -Math.PI * 0.72, Math.PI * 1.44), mat);
    cMesh.position.set(0, y, -0.025);
    cMesh.rotation.y = Math.PI;
    cMesh.scale.set(1.02, 1, 0.86);
    cMesh.userData.unique = true;
    g.add(cMesh);
    for (const s of [-1, 1]) {
      ell(s * 0.21, y - 0.01, 0.04, 0.088, 0.095, 0.11, mat, -s * 0.22);
    }
    if (hemMat) {
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.48;
        star(Math.sin(a) * 0.255, y - 0.055, -Math.cos(a) * 0.215, 0.022, hemMat, a * 0.3);
      }
    }
  };
  const flower = (x, y, z, size = 1, petalMat = milk, centerMat = gold) => {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ell(x + Math.cos(a) * 0.024 * size, y + Math.sin(a) * 0.024 * size, z, 0.019 * size, 0.019 * size, 0.012 * size, petalMat);
    }
    ell(x, y, z + 0.010 * size, 0.016 * size, 0.016 * size, 0.012 * size, centerMat);
  };

  const k = d.kind;
  const HEROES = [
    'liubei', 'guanyu', 'zhangfei', 'zhuge', 'zhaoyun', 'caocao', 'zhouyu', 'lubu',
    'songjiang', 'luzhishen', 'wusong', 'linchong', 'likui', 'wuyong', 'husanniang', 'yanqing',
  ];
  const isHero = HEROES.includes(k);
  const TRAINS = ['steam', 'greensleeper', 'fuxing', 'harmony', 'sakuratram', 'orient', 'snowtrain'];
  const MODELS = ['biplane', 'jetliner', 'fighter', 'heli', 'camera', 'console', 'walkman', 'espresso'];
  const isTrain = TRAINS.includes(k);
  const isModel = MODELS.includes(k);
  const fish = ['whale', 'narwhal', 'seal'].includes(k);
  const round = ['octopus', 'star', 'mushroom', 'donut', 'snail', 'crab', 'sunorigin'].includes(k);
  const chibi = !fish && !round && !isTrain && !isModel;

  let headY = 0.145;
  let faceZ = 0.236;
  let eyeSpan = 0.098;
  let eyeY = headY + 0.022;
  let eyeSize = 0.033;
  let mouthStyle = 'cat'; // 'cat', 'open', 'smile', 'none', 'fangs'
  let eyeStyle = 'glossy'; // 'glossy', 'happy', 'sleepy'
  let hasWhiskers = false;

  // Chibi plush core silhouette: bigger squishier cheeks & plush pear body.
  if (chibi) {
    // Chubby pear torso
    ell(0, -0.125, -0.005, 0.265, 0.215, 0.205, base);
    // Soft plush tummy patch
    if (!isHero && !['penguin', 'cupcake', 'rocket', 'sunboy', 'collie', 'lamb', 'sunchick'].includes(k)) {
      ell(0, -0.115, 0.168, 0.155, 0.145, 0.055, k === 'otter' || k === 'dragon' ? milk : trim);
    }
    // Adorable big wide-cheeked chibi head
    const headMat = ['cat', 'rocket', 'alien'].includes(k) ? milk : base;
    ell(0, 0.138, 0.014, 0.282, 0.238, 0.232, headMat);
    // Soft chubby lower cheeks for maximum squishiness
    for (const s of [-1, 1]) {
      ell(s * 0.142, 0.088, 0.115, 0.135, 0.105, 0.125, headMat);
    }
    headY = 0.135;
    faceZ = 0.244;
    eyeY = 0.152;
  } else if (fish) {
    // Plump oval aquatic plush body
    ell(0, -0.022, 0, 0.322, 0.268, 0.252, base);
    ell(0, -0.115, 0.158, 0.225, 0.142, 0.092, milk);
    headY = 0.018;
    faceZ = 0.252;
    eyeY = 0.036;
    eyeSpan = 0.105;
  } else if (round) {
    // Round whimsical plush body
    if (k !== 'star') {
      ell(0, -0.11, 0, 0.255, 0.19, 0.20, base);
    }
    if (k !== 'snail' && k !== 'star') {
      ell(0, 0.055, 0.01, 0.286, 0.228, 0.228, k === 'mushroom' ? milk : base);
    }
    headY = 0.055;
    faceZ = 0.238;
    eyeY = 0.072;
  }

  // Ears helper
  const ears = (type, outerMat = base, innerMat = trim) => {
    for (const s of [-1, 1]) {
      if (type === 'long') {
        ell(s * 0.138, 0.365, -0.018, 0.076, 0.195, 0.055, outerMat, -s * 0.18);
        ell(s * 0.142, 0.375, 0.026, 0.046, 0.138, 0.018, innerMat, -s * 0.18);
      } else if (type === 'round') {
        ell(s * 0.205, 0.312, -0.004, 0.102, 0.102, 0.068, outerMat);
        ell(s * 0.205, 0.314, 0.048, 0.062, 0.064, 0.024, innerMat);
      } else if (type === 'triangle') {
        ell(s * 0.192, 0.335, -0.012, 0.112, 0.188, 0.072, outerMat, -s * 0.26, cone);
        ell(s * 0.190, 0.326, 0.046, 0.062, 0.112, 0.024, innerMat, -s * 0.26, cone);
      } else if (type === 'flop') {
        ell(s * 0.258, 0.165, 0.008, 0.078, 0.168, 0.078, outerMat, s * 0.34);
      }
    }
  };

  // Standard chubby seated arms & stubby legs with cute embroidered paw beans
  if (chibi && !isHero && !['cupcake', 'rocket', 'sunboy'].includes(k)) {
    for (const s of [-1, 1]) {
      // Plump feet
      const footMat = ['panda', 'penguin', 'fox', 'dog', 'duck'].includes(k) ? dark : ['collie', 'lamb', 'calf'].includes(k) ? milk : k === 'sunchick' ? gold : base;
      ell(s * 0.162, -0.258, 0.105, 0.102, 0.078, 0.122, footMat, s * 0.14);
      // Toe-bean pad & tiny embroidered toe stitches
      ell(s * 0.162, -0.262, 0.205, 0.062, 0.046, 0.024, k === 'penguin' ? gold : trim, -s * 0.14);
      for (let j = -1; j <= 1; j++) {
        ell(s * 0.162 + j * 0.026, -0.228 + Math.abs(j) * 0.005, 0.214, 0.014, 0.014, 0.010, k === 'penguin' ? gold : trim);
      }
      // Stubby arms hugging slightly inward
      const armMat = k === 'panda' ? dark : base;
      ell(s * 0.242, -0.095, 0.052, 0.076, 0.122, 0.080, armMat, s * 0.48);
    }
  }

  // Aquatic flippers & flukes
  if (fish) {
    for (const s of [-1, 1]) {
      const finMat = k === 'seal' ? base : trim;
      ell(s * 0.278, -0.085, 0.032, 0.138, 0.056, 0.096, finMat, s * 0.26);
      if (k !== 'seal') {
        ell(s * 0.092, -0.005, -0.295, 0.118, 0.042, 0.135, base, s * 0.46);
      }
    }
  }

  // ===== CHARACTER-SPECIFIC HANDCRAFTED PLUSH DETAILS =====

  if (k === 'rabbit') {
    // Big drooping starry bunny ears curving softly outwards + moon forehead badge + starry cape + cotton tail
    for (const s of [-1, 1]) {
      ell(s * 0.125, 0.342, -0.006, 0.088, 0.112, 0.076, base, s * 0.24);
      ell(s * 0.248, 0.286, 0.012, 0.098, 0.228, 0.068, base, s * 0.44);
      ell(s * 0.252, 0.285, 0.066, 0.056, 0.168, 0.022, trim, s * 0.44);
      star(s * 0.282, 0.165, 0.072, 0.032, gold);
    }
    const moon = ell(0, 0.262, 0.222, 0.042, 0.042, 0.025, gold, -0.35, moonPatch);
    moon.rotation.y = 0.05;
    cape(dark, gold, -0.095);
    bow(0, -0.032, 0.205, 1.05, trim, gold);
    ell(0, -0.21, -0.235, 0.105, 0.105, 0.105, milk); // fluffy cottontail
  }

  if (k === 'fox') {
    ears('triangle', base, milk);
    // Creamy fox cheeks & forehead blaze
    ell(0, 0.105, 0.205, 0.168, 0.095, 0.068, milk);
    cape(cocoa, gold, -0.095);
    flower(0, -0.035, 0.215, 1.25, milk, gold);
    // Big lush bushy tail with cream tip
    ell(-0.245, -0.145, -0.175, 0.145, 0.215, 0.128, base, -0.62);
    ell(-0.345, -0.005, -0.162, 0.112, 0.125, 0.102, milk, -0.62);
    eyeStyle = 'happy'; // adorable joyful dusk fox smile!
  }

  if (k === 'narwhal') {
    const hMesh = ell(0.032, 0.275, 0.045, 0.054, 0.155, 0.054, pearl, -0.18, hornGeo);
    hMesh.rotation.x = 0.22;
    star(-0.145, 0.135, 0.205, 0.032, gold);
    star(0.155, 0.105, 0.188, 0.024, gold);
    star(-0.22, 0.03, 0.13, 0.025, milk);
    mouthStyle = 'smile';
  }

  if (k === 'bat') {
    ears('triangle', base, trim);
    for (const s of [-1, 1]) {
      const wMesh = new T.Mesh(wingGeo, dark);
      wMesh.position.set(s * 0.21, 0.01, -0.055);
      wMesh.scale.set(s * 0.34, 0.30, 0.28);
      wMesh.rotation.y = -s * 0.28;
      wMesh.castShadow = true;
      g.add(wMesh);
      star(s * 0.38, 0.05, -0.01, 0.026, gold);
    }
    bow(0, -0.025, 0.208, 1.05, trim, pearl);
    const moon = ell(0, -0.115, 0.216, 0.036, 0.036, 0.022, gold, -0.35, moonPatch);
    moon.rotation.y = 0.05;
    mouthStyle = 'fangs';
  }

  if (k === 'wizard') {
    ears('triangle', milk, trim);
    // Pointed tilted wizard hat with wide brim, curled tip & gold tassel
    const brim = new T.Mesh(new T.TorusGeometry(0.225, 0.042, 10, 28), trim);
    brim.rotation.x = Math.PI / 2 - 0.12;
    brim.position.set(0, 0.312, 0.008);
    brim.userData.unique = true;
    g.add(brim);
    ell(0, 0.312, 0.008, 0.235, 0.046, 0.225, trim);
    ell(-0.022, 0.455, -0.008, 0.135, 0.245, 0.135, trim, 0.22, cone);
    ell(-0.118, 0.545, -0.012, 0.052, 0.052, 0.052, gold); // golden pom tassel
    star(0.015, 0.425, 0.105, 0.036, gold);
    star(-0.065, 0.365, 0.125, 0.022, gold);
    cape(trim, gold, -0.095);
    bow(0, -0.022, 0.208, 0.95, dark, gold);
    ell(0, -0.068, 0.226, 0.034, 0.034, 0.032, gold); // gleaming golden bell!
    ell(0.21, -0.18, -0.16, 0.068, 0.125, 0.068, milk, -0.55); // curled cat tail
    hasWhiskers = true;
  }

  if (k === 'axolotl') {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const yy = 0.075 + j * 0.088;
        const ang = s * (0.12 + j * 0.24);
        ell(s * (0.285 + j * 0.022), yy, -0.012, 0.115, 0.044, 0.058, trim, ang);
        ell(s * (0.335 + j * 0.028), yy + 0.016, -0.012, 0.056, 0.036, 0.044, berry, ang);
      }
    }
    // Starry spots & ruffled tail
    star(-0.145, -0.135, 0.195, 0.026, gold);
    star(0.145, -0.105, 0.195, 0.022, gold);
    ell(-0.22, -0.22, -0.17, 0.135, 0.072, 0.115, base, 0.25);
    ell(-0.25, -0.18, -0.19, 0.115, 0.045, 0.065, trim, 0.25);
    mouthStyle = 'open';
  }

  if (k === 'frog') {
    for (const s of [-1, 1]) {
      ell(s * 0.148, 0.305, 0.048, 0.105, 0.098, 0.098, base);
    }
    // Lily pad beret + pink lotus bloom on top
    ell(0, 0.352, -0.015, 0.225, 0.048, 0.195, dark, 0.05);
    flower(0, 0.398, 0.015, 1.45, trim, gold);
    cape(dark, null, -0.095);
    bow(0, -0.028, 0.208, 1.05, milk, cream);
    eyeSpan = 0.145;
    eyeY = 0.305;
    mouthStyle = 'smile';
  }

  if (k === 'bear') {
    ears('round', base, light);
    // Cozy moss scarf wrapped around neck + wooden button + clover on forehead
    const scarf = new T.Mesh(new T.TorusGeometry(0.198, 0.056, 12, 26), trim);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, -0.018, 0.015);
    scarf.userData.unique = true;
    g.add(scarf);
    ell(-0.185, -0.125, 0.155, 0.064, 0.118, 0.036, trim, 0.25); // scarf tail
    ell(0.115, -0.018, 0.228, 0.038, 0.038, 0.020, brass); // wooden button
    star(-0.04, -0.018, 0.245, 0.024, gold);
    // Four-leaf clover on forehead
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      ell(-0.075 + Math.cos(a) * 0.026, 0.275 + Math.sin(a) * 0.026, 0.205, 0.024, 0.024, 0.014, leaf);
    }
  }

  if (k === 'mushroom') {
    // Huge charming spotted domed mushroom cap + gills + leafy collar + postal satchel
    ell(0, 0.258, -0.01, 0.365, 0.175, 0.305, trim);
    ell(0, 0.175, -0.01, 0.315, 0.055, 0.265, cream); // underside gills
    [
      [-0.22, 0.285, 0.175, 0.055],
      [-0.04, 0.365, 0.185, 0.062],
      [0.16, 0.315, 0.195, 0.052],
      [0.24, 0.245, 0.145, 0.042],
      [-0.14, 0.345, -0.14, 0.055],
      [0.12, 0.335, -0.16, 0.052],
    ].forEach(([x, y, z, r]) => ell(x, y, z, r, r * 0.8, r * 0.55, milk));
    // Leaf collar + cross-body postal satchel
    for (let i = -2; i <= 2; i++) ell(i * 0.078, -0.038, 0.185 - Math.abs(i) * 0.022, 0.062, 0.036, 0.028, leaf, -i * 0.2);
    ell(-0.185, -0.175, 0.145, 0.078, 0.068, 0.046, cocoa, 0.18); // leather satchel
    ell(-0.185, -0.165, 0.188, 0.022, 0.022, 0.014, brass); // buckle
    for (const s of [-1, 1]) ell(s * 0.115, -0.258, 0.065, 0.088, 0.072, 0.095, cream);
    headY = 0.035;
    eyeY = 0.052;
    mouthStyle = 'smile';
  }

  if (k === 'hedgehog') {
    ears('round', light, trim);
    // Lush layered spiky plush quilt framing head & back + tiny flowers
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 11 : 9;
      for (let j = 0; j < count; j++) {
        const a = -Math.PI * 0.78 + (j / (count - 1)) * Math.PI * 1.56;
        const rad = ring === 0 ? 0.295 : 0.255;
        const zOff = ring === 0 ? -0.04 : -0.135;
        ell(Math.sin(a) * rad, 0.115 + Math.cos(a) * (rad * 0.92), zOff, 0.082, 0.115, 0.092, trim, -a, cone);
      }
    }
    flower(-0.175, 0.305, 0.115, 1.35, milk, gold);
    flower(-0.245, 0.175, 0.115, 1.0, gold, milk);
    flower(0.215, 0.255, 0.105, 1.05, milk, gold);
    bow(0, -0.025, 0.208, 0.95, base, gold);
  }

  if (k === 'snail') {
    // Plush body + coiled spiral shell + eye stalks + daisy collar
    ell(0.05, -0.12, 0.02, 0.285, 0.135, 0.175, base);
    ell(0.155, 0.025, 0.085, 0.172, 0.162, 0.172, base);
    for (const s of [-1, 1]) {
      ell(0.162 + s * 0.062, 0.235, 0.098, 0.032, 0.105, 0.032, base, -s * 0.32);
      ell(0.175 + s * 0.092, 0.315, 0.105, 0.048, 0.048, 0.048, light);
    }
    // Coiled decorative shell
    ell(-0.115, 0.075, -0.035, 0.235, 0.245, 0.205, trim);
    const coil = new T.Mesh(new T.TorusGeometry(0.145, 0.042, 10, 26), dark);
    coil.position.set(-0.115, 0.085, 0.145);
    coil.userData.unique = true;
    g.add(coil);
    const coil2 = new T.Mesh(new T.TorusGeometry(0.072, 0.032, 10, 20), milk);
    coil2.position.set(-0.115, 0.085, 0.175);
    coil2.userData.unique = true;
    g.add(coil2);
    star(-0.185, 0.145, 0.195, 0.028, gold);
    flower(0.045, -0.065, 0.195, 1.35, milk, gold);
    headY = 0.025;
    eyeY = 0.055;
    faceZ = 0.258;
    eyeSpan = 0.072;
    mouthStyle = 'smile';
  }

  if (k === 'dino') {
    // Two-leaf sprout on top of head + yellow neck ribbon + dorsal ridge scales + spotted tail
    ell(0, 0.395, 0, 0.018, 0.065, 0.018, leaf);
    ell(-0.055, 0.445, 0.01, 0.068, 0.034, 0.026, leaf, 0.45);
    ell(0.055, 0.445, 0.01, 0.068, 0.034, 0.026, leaf, -0.45);
    bow(0, -0.025, 0.206, 1.05, trim, gold);
    for (let j = 0; j < 5; j++) {
      ell(0, 0.19 - j * 0.102, -0.195 - j * 0.022, 0.056, 0.085, 0.058, trim, 0, cone);
    }
    ell(0, -0.195, -0.245, 0.112, 0.105, 0.215, base);
    mouthStyle = 'open';
  }

  if (k === 'cat') {
    // Strawberry hood + leafy green top + yellow seeds + berry cloak + strawberry pendant!
    ell(0, 0.162, -0.042, 0.308, 0.264, 0.236, berry);
    ears('triangle', berry, trim);
    // Green strawberry calyx leaves on crown
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ell(Math.cos(a) * 0.062, 0.405, Math.sin(a) * 0.052, 0.055, 0.024, 0.036, leaf, -Math.cos(a) * 0.3);
    }
    ell(0, 0.445, 0, 0.022, 0.055, 0.022, leaf);
    // Tiny cream strawberry seeds on hood
    [[-0.22, 0.22, 0.16], [0.22, 0.22, 0.16], [-0.14, 0.32, 0.15], [0.14, 0.32, 0.15], [0, 0.35, 0.17]].forEach(([x, y, z]) => {
      ell(x, y, z, 0.016, 0.024, 0.012, cream);
    });
    cape(berry, null, -0.095);
    bow(0, -0.025, 0.212, 1.0, trim, berry);
    ell(0.065, -0.088, 0.225, 0.036, 0.044, 0.028, berry); // tiny strawberry charm
    ell(0.065, -0.052, 0.228, 0.026, 0.014, 0.016, leaf);
    hasWhiskers = true;
  }

  if (k === 'duck') {
    // Caramel drizzle cap + whipped cream swirl + glossy red cherry + duck bill + cocoa bow!
    ell(0, 0.262, 0.005, 0.258, 0.112, 0.225, cocoa);
    for (let i = -3; i <= 3; i++) {
      ell(i * 0.072, 0.195 - (i % 2) * 0.022, 0.195 - Math.abs(i) * 0.022, 0.036, 0.052, 0.028, cocoa);
    }
    ell(0, 0.365, 0.005, 0.105, 0.055, 0.095, milk); // whipped cream base
    ell(0, 0.405, 0.005, 0.068, 0.044, 0.068, milk); // swirl
    ell(0.018, 0.448, 0.012, 0.048, 0.046, 0.046, cherry); // glossy red cherry!
    ell(0, 0.098, 0.256, 0.095, 0.042, 0.068, gold); // plush duck bill
    bow(0, -0.028, 0.208, 1.05, cocoa, gold);
    mouthStyle = 'none';
  }

  if (k === 'dog') {
    ears('flop', cocoa, cocoa);
    // Flaky layered golden croissant beret across the crown!
    for (let i = -2; i <= 2; i++) {
      const s = 1 - Math.abs(i) * 0.16;
      ell(i * 0.102, 0.325 - Math.abs(i) * 0.035, 0.025, 0.092 * s, 0.098 * s, 0.125 * s, trim, -i * 0.34);
    }
    // White-cream muzzle & chest
    ell(0, 0.108, 0.188, 0.215, 0.155, 0.095, milk);
    bow(0, -0.025, 0.208, 1.0, cocoa, gold);
    // Mini croissant held on belly
    ell(0, -0.098, 0.228, 0.088, 0.048, 0.042, trim, 0.08);
  }

  if (k === 'seal') {
    // Dumpling (Baozi) pleated crown + green bamboo leaf wrap + cream ribbon bow!
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      ell(Math.cos(a) * 0.072, 0.255, Math.sin(a) * 0.062, 0.058, 0.075, 0.058, base, -Math.cos(a) * 0.38);
    }
    ell(0, 0.295, 0, 0.065, 0.055, 0.065, base);
    // Bamboo leaf wrap around lower body
    for (const s of [-1, 1]) {
      ell(s * 0.195, -0.105, 0.125, 0.155, 0.085, 0.115, leaf, s * 0.32);
    }
    bow(0.055, -0.155, 0.232, 1.15, cream, milk);
    hasWhiskers = true;
  }

  if (k === 'donut') {
    ears('round', base, cream);
    // Big frosted donut floatie ring around belly + colorful candy sprinkles!
    ell(0, 0.115, 0.015, 0.242, 0.205, 0.205, base);
    const donutBase = new T.Mesh(new T.TorusGeometry(0.245, 0.095, 14, 30), cream);
    donutBase.rotation.x = Math.PI / 2;
    donutBase.position.set(0, -0.095, 0.015);
    donutBase.userData.unique = true;
    g.add(donutBase);
    const icing = new T.Mesh(new T.TorusGeometry(0.245, 0.082, 12, 30), cocoa);
    icing.rotation.x = Math.PI / 2;
    icing.position.set(0, -0.062, 0.015);
    icing.userData.unique = true;
    g.add(icing);
    const spMats = [trim, gold, milk, leaf];
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * Math.PI * 2;
      const sp = ell(Math.cos(a) * 0.265, -0.015, Math.sin(a) * 0.265 + 0.015, 0.032, 0.013, 0.014, spMats[j % 4], a);
      sp.rotation.y = a;
    }
    for (const s of [-1, 1]) ell(s * 0.125, -0.258, 0.055, 0.086, 0.072, 0.092, base);
    headY = 0.118;
    eyeY = 0.132;
    faceZ = 0.228;
  }

  if (k === 'cupcake') {
    ears('long', base, trim);
    // Fluted lavender cupcake wrapper
    const cup = new T.Mesh(new T.CylinderGeometry(0.268, 0.215, 0.255, 22), trim);
    cup.position.set(0, -0.175, 0.008);
    cup.userData.unique = true;
    g.add(cup);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      ell(Math.cos(a) * 0.242, -0.175, Math.sin(a) * 0.242 + 0.008, 0.022, 0.125, 0.022, j % 2 ? milk : dark);
    }
    // Fluffy frosting swirls + glossy blueberry + sprinkles
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2;
      ell(Math.cos(a) * 0.175, 0.295, Math.sin(a) * 0.145, 0.088, 0.068, 0.088, milk);
    }
    ell(0, 0.345, 0, 0.115, 0.075, 0.105, milk);
    ell(0.01, 0.388, 0.035, 0.052, 0.048, 0.048, blueberry); // glossy blueberry!
    bow(0, -0.055, 0.255, 1.15, dark, pearl);
  }

  if (k === 'whale') {
    // Two cute curling water spout droplets + star embroidery
    ell(-0.048, 0.305, 0.02, 0.034, 0.095, 0.034, trim, 0.42);
    ell(0.048, 0.305, 0.02, 0.034, 0.095, 0.034, trim, -0.42);
    ell(-0.098, 0.355, 0.02, 0.042, 0.028, 0.028, trim, 0.85);
    ell(0.098, 0.355, 0.02, 0.042, 0.028, 0.028, trim, -0.85);
    star(0.155, -0.045, 0.215, 0.036, gold);
    mouthStyle = 'smile';
  }

  if (k === 'octopus') {
    // 8 plump curled tentacles + seashell & coral crown!
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4 + 0.2;
      const o = ell(Math.cos(a) * 0.245, -0.215, Math.sin(a) * 0.235, 0.108, 0.072, 0.135, j % 2 ? base : trim);
      o.rotation.y = -a;
      ell(Math.cos(a) * 0.315, -0.178, Math.sin(a) * 0.305, 0.052, 0.052, 0.052, trim); // curled tip
    }
    const sh = ell(-0.095, 0.295, 0.095, 0.072, 0.068, 0.052, milk, 0.28, shellGeo);
    sh.rotation.y = -0.2;
    // Branching coral sprigs
    ell(0.085, 0.325, 0.045, 0.028, 0.088, 0.028, berry, -0.22);
    ell(0.128, 0.345, 0.045, 0.022, 0.058, 0.022, berry, -0.65);
    star(-0.185, 0.185, 0.175, 0.032, gold);
  }

  if (k === 'star') {
    // Puffy 5-pointed plush starfish with warm pastel trim
    ell(0, 0.04, 0, 0.225, 0.215, 0.175, base);
    for (let j = 0; j < 5; j++) {
      const a = (j * Math.PI * 2) / 5;
      ell(Math.sin(a) * 0.215, Math.cos(a) * 0.215 + 0.04, 0, 0.118, 0.185, 0.115, base, -a);
      ell(Math.sin(a) * 0.255, Math.cos(a) * 0.255 + 0.04, 0.055, 0.052, 0.065, 0.032, trim, -a);
    }
    const sh = ell(0.065, 0.235, 0.115, 0.058, 0.055, 0.038, leaf, -0.35, shellGeo);
    sh.rotation.y = 0.15;
    headY = 0.045;
    eyeY = 0.068;
    faceZ = 0.185;
    mouthStyle = 'open';
  }

  if (k === 'penguin') {
    // Cream heart face + tummy + golden beak + retro brass aviator goggles + scarf + explorer backpack!
    ell(0, -0.105, 0.168, 0.185, 0.165, 0.072, milk);
    for (const s of [-1, 1]) ell(s * 0.075, 0.145, 0.195, 0.125, 0.125, 0.068, milk);
    ell(0, 0.095, 0.258, 0.062, 0.034, 0.052, gold); // beak
    // Retro aviator goggles on forehead!
    const strap = new T.Mesh(new T.TorusGeometry(0.245, 0.022, 8, 28), cocoa);
    strap.rotation.x = Math.PI / 2 - 0.18;
    strap.position.set(0, 0.268, 0.005);
    strap.userData.unique = true;
    g.add(strap);
    for (const s of [-1, 1]) {
      const rim = new T.Mesh(new T.TorusGeometry(0.068, 0.018, 10, 20), brass);
      rim.position.set(s * 0.095, 0.285, 0.195);
      rim.rotation.x = -0.35;
      rim.rotation.y = s * 0.28;
      rim.userData.unique = true;
      g.add(rim);
      ell(s * 0.095, 0.285, 0.185, 0.055, 0.055, 0.022, light); // goggle lens
    }
    // Explorer scarf + backpack
    const scarf = new T.Mesh(new T.TorusGeometry(0.192, 0.048, 10, 26), cocoa);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, -0.022, 0.015);
    scarf.userData.unique = true;
    g.add(scarf);
    star(0.115, -0.095, 0.215, 0.028, gold);
    ell(0, -0.095, -0.225, 0.145, 0.155, 0.088, cocoa); // backpack
    ell(0, 0.005, -0.235, 0.155, 0.048, 0.055, cream); // bedroll
    mouthStyle = 'none';
  }

  if (k === 'seahorse') {
    // Scalloped lilac crest + cute snout + pearl necklace + delicate fin + curled tail
    ell(0, 0.098, 0.245, 0.058, 0.046, 0.075, base); // cute seahorse snout
    for (let j = 0; j < 6; j++) {
      const a = -0.4 + j * 0.35;
      ell(0, 0.335 - j * 0.088, -0.105 - Math.sin(a) * 0.095, 0.052, 0.062, 0.072, trim);
    }
    // Pearl necklace
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.36;
      ell(Math.sin(a) * 0.185, -0.015 - Math.cos(a) * 0.035, Math.cos(a) * 0.195, 0.022, 0.022, 0.022, pearl);
    }
    // Delicate dorsal fin + curled tail + blossom clip
    ell(0, -0.095, -0.235, 0.036, 0.145, 0.125, light);
    const tail = new T.Mesh(new T.TorusGeometry(0.085, 0.048, 10, 20, Math.PI * 1.45), base);
    tail.position.set(0, -0.255, -0.065);
    tail.rotation.y = Math.PI / 2;
    tail.userData.unique = true;
    g.add(tail);
    flower(0.145, 0.285, 0.165, 1.15, gold, pearl);
    mouthStyle = 'smile';
  }

  if (k === 'otter') {
    ears('round', base, dark);
    // Hugging a scalloped lilac-pink seashell to its chest!
    const sh = ell(0, -0.105, 0.238, 0.118, 0.105, 0.055, trim, 0, shellGeo);
    sh.rotation.x = -0.15;
    ell(0, -0.205, -0.225, 0.088, 0.078, 0.185, base); // otter tail
    hasWhiskers = true;
    eyeStyle = 'happy';
  }

  if (k === 'sheep') {
    // Fluffy scalloped pink wool halo + curled caramel ram horns + ribbon bow with star!
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * Math.PI * 2;
      ell(Math.sin(a) * 0.245, 0.135 + Math.cos(a) * 0.225, -0.035, 0.108, 0.108, 0.102, base);
    }
    // Cream face inside the wool hood
    ell(0, 0.128, 0.085, 0.215, 0.185, 0.175, milk);
    // Curled caramel ram horns
    for (const s of [-1, 1]) {
      const horn = new T.Mesh(new T.TorusGeometry(0.082, 0.034, 10, 20, Math.PI * 1.45), cream);
      horn.position.set(s * 0.235, 0.165, 0.065);
      horn.rotation.y = s * 0.35;
      horn.rotation.z = s * 0.5;
      horn.userData.unique = true;
      g.add(horn);
    }
    bow(0, -0.025, 0.212, 1.05, milk, gold);
    star(0, -0.075, 0.228, 0.032, gold);
  }

  if (k === 'lion') {
    ears('round', base, trim);
    // Layered scalloped sun-ray mane!
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      ell(Math.sin(a) * 0.268, 0.138 + Math.cos(a) * 0.248, -0.042, 0.082, 0.132, 0.078, j % 2 ? trim : gold, -a, cone);
    }
    // Sun medallion collar + tufted tail
    ell(0, -0.035, 0.218, 0.056, 0.056, 0.028, gold);
    star(0, -0.035, 0.235, 0.042, brass);
    ell(-0.22, -0.16, -0.17, 0.038, 0.145, 0.038, base, 0.55);
    ell(-0.27, -0.06, -0.16, 0.062, 0.068, 0.062, trim);
  }

  if (k === 'alien') {
    // Mint cosmic cat hoodie + twin antennae + alien chest badge!
    ell(0, 0.152, -0.015, 0.305, 0.258, 0.245, base);
    ears('triangle', base, trim);
    for (const s of [-1, 1]) {
      ell(s * 0.095, 0.425, -0.02, 0.022, 0.095, 0.022, base, -s * 0.28);
      ell(s * 0.125, 0.505, -0.02, 0.054, 0.054, 0.054, trim);
    }
    // Alien chest emblem + star patches
    ell(0, -0.085, 0.215, 0.052, 0.064, 0.026, leaf);
    star(0.21, 0.16, 0.16, 0.028, gold);
    star(-0.18, -0.15, 0.18, 0.026, trim);
  }

  if (k === 'panda') {
    ears('round', dark, dark);
    for (const s of [-1, 1]) {
      ell(s * 0.105, 0.152, 0.205, 0.088, 0.102, 0.048, dark, s * 0.22);
    }
    star(-0.155, 0.315, 0.115, 0.038, gold);
    // Tilted Saturn planetary ring studded with tiny gold stars!
    const hoop = new T.Mesh(new T.TorusGeometry(0.315, 0.048, 12, 34), trim);
    hoop.rotation.x = 1.32;
    hoop.rotation.y = 0.22;
    hoop.position.y = -0.075;
    hoop.userData.unique = true;
    g.add(hoop);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      star(Math.cos(a) * 0.315, -0.075 + Math.sin(a) * 0.08, Math.sin(a) * 0.29, 0.026, gold);
    }
  }

  if (k === 'rocket') {
    // Red-panda face peeking inside a cream & crimson retro rocket costume!
    ell(0, -0.02, -0.015, 0.275, 0.345, 0.245, milk); // rocket fuselage
    ell(0, 0.355, -0.015, 0.225, 0.245, 0.215, berry, 0, cone); // crimson nose cone
    star(0, 0.355, 0.145, 0.044, gold);
    // Helmet window bezel
    const bezel = new T.Mesh(new T.TorusGeometry(0.185, 0.036, 12, 28), berry);
    bezel.position.set(0, 0.115, 0.175);
    bezel.userData.unique = true;
    g.add(bezel);
    // Red panda inner face + white eyebrows
    ell(0, 0.115, 0.135, 0.175, 0.165, 0.115, base);
    ell(0, 0.075, 0.215, 0.125, 0.082, 0.052, milk);
    // Side rocket fins + glowing plush booster flame
    for (const s of [-1, 1]) {
      ell(s * 0.285, -0.185, -0.02, 0.095, 0.175, 0.065, berry, -s * 0.32, cone);
    }
    ell(0, -0.355, -0.015, 0.098, 0.125, 0.098, gold, Math.PI, cone);
    headY = 0.115;
    eyeY = 0.132;
    faceZ = 0.245;
    eyeSpan = 0.076;
  }

  if (k === 'dragon') {
    ears('triangle', base, trim);
    // Curved cream horns + glowing golden forehead crescent + starry dragon wings + ribbed belly!
    for (const s of [-1, 1]) {
      ell(s * 0.115, 0.365, 0.025, 0.046, 0.135, 0.046, cream, -s * 0.35, cone);
      const wMesh = new T.Mesh(wingGeo, trim);
      wMesh.position.set(s * 0.205, 0.025, -0.065);
      wMesh.scale.set(s * 0.36, 0.32, 0.30);
      wMesh.rotation.y = -s * 0.26;
      wMesh.castShadow = true;
      g.add(wMesh);
      star(s * 0.38, 0.06, -0.015, 0.026, gold);
    }
    const moon = ell(0, 0.258, 0.228, 0.044, 0.044, 0.024, gold, -0.35, moonPatch);
    moon.rotation.y = 0.05;
    for (let j = 0; j < 5; j++) {
      ell(0, 0.20 - j * 0.10, -0.195 - j * 0.02, 0.048, 0.082, 0.052, trim, 0, cone);
    }
    ell(0, -0.205, -0.245, 0.105, 0.098, 0.215, base);
    star(0, -0.165, -0.315, 0.028, gold);
    eyeStyle = 'sleepy'; // peaceful dreamy midnight dragon!
  }

  // ===== IP RESIDENTS =====
  const pisces = (x, y, z, sc = 1) => {
    // Two tiny embroidered fish swimming in a circle: the Pisces pin.
    ell(x - 0.014 * sc, y + 0.008 * sc, z, 0.016 * sc, 0.009 * sc, 0.008 * sc, gold, 0.5);
    ell(x + 0.014 * sc, y - 0.008 * sc, z, 0.016 * sc, 0.009 * sc, 0.008 * sc, gold, 0.5);
    ell(x - 0.030 * sc, y + 0.016 * sc, z, 0.007 * sc, 0.007 * sc, 0.006 * sc, gold);
    ell(x + 0.030 * sc, y - 0.016 * sc, z, 0.007 * sc, 0.007 * sc, 0.006 * sc, gold);
  };
  const polo = (shirt, y = -0.118) => {
    // Signature POLO shirt: body panel, rib collar, placket and two buttons.
    ell(0, y, 0.004, 0.274, 0.205, 0.214, shirt);
    const white = makeColorMat(0xffffff, 0);
    made.push(white);
    for (const s of [-1, 1]) {
      const flap = ell(s * 0.058, y + 0.172, 0.168, 0.07, 0.03, 0.022, white, s * 0.55);
      flap.rotation.x = -0.35;
    }
    const collar = new T.Mesh(new T.TorusGeometry(0.13, 0.022, 10, 26), white);
    collar.rotation.x = Math.PI / 2 - 0.25;
    collar.position.set(0, y + 0.172, 0.02);
    collar.userData.unique = true;
    g.add(collar);
    ell(0, y + 0.11, 0.208, 0.022, 0.06, 0.012, white);
    ell(0, y + 0.135, 0.216, 0.011, 0.011, 0.008, pearl);
    ell(0, y + 0.098, 0.218, 0.011, 0.011, 0.008, pearl);
    for (const s of [-1, 1]) ell(s * 0.244, y + 0.06, 0.03, 0.09, 0.08, 0.095, shirt, s * 0.4); // short sleeves
  };

  if (k === 'glider') {
    // Sugar glider: big round ears, forehead stripe, star-stitched gliding cape, honey jar.
    ears('round', base, trim);
    for (const s of [-1, 1]) ell(s * 0.225, 0.33, -0.01, 0.118, 0.118, 0.06, base);
    ell(0, 0.31, 0.12, 0.03, 0.12, 0.05, deep, 0); // dark forehead stripe
    ell(0, 0.2, 0.2, 0.024, 0.06, 0.03, deep);
    for (const s of [-1, 1]) {
      const wing = ell(s * 0.24, -0.11, -0.02, 0.12, 0.17, 0.05, dark, s * 0.35);
      wing.rotation.y = s * 0.3;
      star(s * 0.29, -0.08, 0.03, 0.02, gold);
      star(s * 0.26, -0.17, 0.03, 0.016, gold);
    }
    ell(0, -0.1, 0.22, 0.075, 0.08, 0.06, gold); // honey jar
    ell(0, -0.035, 0.225, 0.07, 0.02, 0.055, cocoa); // lid cloth
    ell(0, -0.2, -0.22, 0.07, 0.07, 0.17, deep, 0); // fluffy tail
    eyeSize = 0.04;
    eyeSpan = 0.108;
  }

  if (k === 'sunorigin') {
    // The origin sun: felt ray petals, sleepy smile, night cap and a starry blanket.
    const rayA = makeColorMat(0xffb83f, 0), rayB = makeColorMat(0xffdc78, 0), ncap = makeColorMat(0x9f84dc, 0);
    made.push(rayA, rayB, ncap);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      ell(Math.sin(a) * 0.295, 0.06 + Math.cos(a) * 0.275, 0.0, 0.072, 0.125, 0.062, j % 2 ? rayB : rayA, -a, cone);
    }
    ell(-0.02, 0.285, 0.02, 0.205, 0.075, 0.185, milk);
    ell(-0.075, 0.385, 0.0, 0.135, 0.21, 0.125, ncap, 0.48, cone);
    star(-0.195, 0.445, 0.02, 0.028, gold);
    const blanket = makeColorMat(0x6353a2, 0);
    made.push(blanket);
    ell(0, -0.17, 0.06, 0.29, 0.13, 0.22, blanket);
    star(-0.12, -0.13, 0.27, 0.022, gold);
    star(0.1, -0.16, 0.27, 0.018, gold);
    star(0.0, -0.1, 0.28, 0.014, gold);
    eyeStyle = 'sleepy';
    mouthStyle = 'smile';
  }

  if (k === 'collie') {
    // Boss collie: black coat, white blaze and muzzle, folded-tip ears, suit vest and red tie.
    ears('triangle', base, deep);
    for (const s of [-1, 1]) ell(s * 0.205, 0.43, 0.02, 0.05, 0.04, 0.05, base, s * 0.8); // folded tips
    ell(0, 0.24, 0.205, 0.05, 0.12, 0.04, milk); // white blaze
    ell(0, 0.09, 0.2, 0.17, 0.11, 0.08, milk); // white muzzle
    const shirt = makeColorMat(0xffffff, 0), vest = makeColorMat(0x2b3a66, 0), tie = makeColorMat(0xd2384a, 0);
    made.push(shirt, vest, tie);
    ell(0, -0.12, 0.01, 0.272, 0.21, 0.212, vest);
    ell(0, -0.02, 0.19, 0.075, 0.09, 0.03, shirt);
    ell(0, -0.04, 0.215, 0.022, 0.07, 0.012, tie);
    ell(0, 0.012, 0.218, 0.026, 0.018, 0.014, tie);
    for (const y of [-0.1, -0.15, -0.2]) ell(0.05, y, 0.21, 0.01, 0.01, 0.008, gold);
    // Tiny takeaway coffee in the right paw.
    const cup = new T.Mesh(new T.CylinderGeometry(0.035, 0.028, 0.08, 14), milk);
    cup.position.set(0.25, -0.06, 0.12);
    cup.userData.unique = true;
    g.add(cup);
    ell(0.25, -0.016, 0.12, 0.038, 0.012, 0.038, cocoa);
    ell(0.25, -0.06, 0.155, 0.036, 0.016, 0.006, tie);
  }

  if (k === 'lamb') {
    // Woolly: cloud of curls, flop ears, pink cardigan, lanyard badge and a folder.
    for (let j = 0; j < 11; j++) {
      const a = (j / 11) * Math.PI * 2;
      ell(Math.sin(a) * 0.24, 0.17 + Math.cos(a) * 0.2, -0.05, 0.095, 0.095, 0.09, milk);
    }
    ell(0, 0.33, 0.05, 0.12, 0.07, 0.09, milk); // fringe curl
    ears('flop', light, trim);
    ell(0, -0.12, 0.01, 0.27, 0.205, 0.21, trim); // cardigan
    ell(0, -0.12, 0.18, 0.07, 0.17, 0.04, milk); // blouse
    for (const y of [-0.06, -0.12, -0.18]) ell(0.075, y, 0.205, 0.011, 0.011, 0.008, pearl);
    const strap = makeColorMat(0x5b7bd1, 0);
    made.push(strap);
    for (const s of [-1, 1]) ell(s * 0.05, -0.04, 0.2, 0.008, 0.07, 0.008, strap, s * 0.35);
    ell(0, -0.13, 0.225, 0.04, 0.05, 0.008, milk); // ID badge
    const folder = makeColorMat(0x8fb3ff, 0);
    made.push(folder);
    ell(-0.22, -0.13, 0.15, 0.08, 0.1, 0.018, folder, 0.25);
    ell(0, 0.09, 0.2, 0.12, 0.08, 0.06, milk);
  }

  if (k === 'hamster') {
    // Hanbao: burger-bun hat with sesame, patty, cheese and tomato; stuffed cheeks; a fry.
    ears('round', base, trim);
    const bun = makeColorMat(0xe29b4b, 0), cheese = makeColorMat(0xffcf48, 0), tomato = makeColorMat(0xe54d3a, 0);
    made.push(bun, cheese, tomato);
    ell(0, 0.345, 0.01, 0.228, 0.105, 0.20, bun);
    for (let j = 0; j < 7; j++) ell(-0.12 + j * 0.04, 0.41 + (j % 2) * 0.018, 0.12 - Math.abs(j - 3) * 0.02, 0.013, 0.007, 0.007, milk);
    ell(0, 0.282, 0.01, 0.238, 0.024, 0.21, tomato);
    ell(0.015, 0.262, 0.025, 0.246, 0.018, 0.218, cheese, 0.06);
    ell(0, 0.242, 0.01, 0.242, 0.030, 0.212, cocoa); // grilled burger patty!
    for (const s of [-1, 1]) ell(s * 0.172, 0.068, 0.152, 0.102, 0.09, 0.09, milk); // stuffed cheeks
    ell(0.205, -0.06, 0.155, 0.018, 0.078, 0.018, cheese, -0.3); // golden fry
  }

  if (k === 'calf') {
    // Moubao: black spots, pink nose, little horns, bell, milk bottle.
    ears('flop', base, trim);
    for (const s of [-1, 1]) ell(s * 0.1, 0.375, 0, 0.026, 0.05, 0.026, cream, -s * 0.3, cone);
    for (const [x, y, z, r] of [[-0.15, 0.25, 0.15, 0.06], [0.18, 0.18, 0.13, 0.05], [0.16, -0.16, 0.14, 0.06], [-0.2, -0.08, 0.1, 0.05]]) ell(x, y, z, r, r * 0.85, r * 0.5, trim);
    const nose = makeColorMat(0xf5a5b5, 0);
    made.push(nose);
    ell(0, 0.075, 0.205, 0.13, 0.08, 0.07, nose);
    for (const s of [-1, 1]) ell(s * 0.035, 0.08, 0.27, 0.012, 0.016, 0.008, deep);
    ell(0, -0.025, 0.205, 0.04, 0.04, 0.035, gold); // bell
    const bottle = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.13, 14), milk);
    bottle.position.set(0, -0.13, 0.23);
    bottle.userData.unique = true;
    g.add(bottle);
    ell(0, -0.055, 0.23, 0.03, 0.03, 0.03, nose);
    headY = 0.165;
    eyeY = 0.19;
    mouthStyle = 'none';
  }

  if (k === 'crab') {
    // Sandy crab: eye stalks, one big proud claw, little legs, gold growth star.
    for (const s of [-1, 1]) {
      ell(s * 0.08, 0.28, 0.05, 0.022, 0.07, 0.022, base);
      ell(s * 0.08, 0.35, 0.06, 0.055, 0.055, 0.055, milk);
      const big = s > 0;
      ell(s * (big ? 0.33 : 0.28), big ? 0.18 : 0.02, 0.05, big ? 0.12 : 0.085, big ? 0.1 : 0.07, 0.08, trim, s * 0.5);
      ell(s * (big ? 0.38 : 0.31), big ? 0.27 : 0.08, 0.05, big ? 0.07 : 0.05, big ? 0.05 : 0.035, 0.06, trim, s * 1.0);
      for (let j = 0; j < 3; j++) ell(s * (0.24 + j * 0.02), -0.2 - j * 0.03, 0.05 - j * 0.07, 0.07, 0.025, 0.03, dark, s * 0.6);
    }
    star(0, -0.1, 0.205, 0.035, gold);
    headY = 0.05;
    eyeY = 0.09;
    eyeSpan = 0.09;
    mouthStyle = 'open';
  }

  if (k === 'turtle') {
    // Yuanbao: caramel shell, sailor scarf, brass telescope.
    const shell = new T.Mesh(new T.SphereGeometry(0.27, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), trim);
    shell.rotation.x = -Math.PI / 2 + 0.25;
    shell.position.set(0, -0.08, -0.06);
    shell.userData.unique = true;
    g.add(shell);
    for (const [x, y] of [[0, -0.05], [-0.12, 0.02], [0.12, 0.02], [-0.12, -0.15], [0.12, -0.15]]) ell(x, y, -0.29, 0.06, 0.06, 0.02, deep);
    const navy = makeColorMat(0x26407a, 0);
    made.push(navy);
    const scarf = new T.Mesh(new T.TorusGeometry(0.19, 0.04, 10, 26), navy);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, -0.02, 0.015);
    scarf.userData.unique = true;
    g.add(scarf);
    ell(0.04, -0.07, 0.205, 0.05, 0.06, 0.02, navy, -0.3);
    ell(0.05, -0.04, 0.215, 0.024, 0.012, 0.01, milk);
    const scope = new T.Mesh(new T.CylinderGeometry(0.025, 0.035, 0.18, 14), brass);
    scope.position.set(0.25, -0.03, 0.13);
    scope.rotation.z = -0.9;
    scope.userData.unique = true;
    g.add(scope);
    mouthStyle = 'smile';
  }

  if (k === 'sunboy') {
    // Mr Sun Yubao: plush golden sun-ray hair, signature sky-blue POLO, lazy sit, game controller, fang grin, Pisces pin.
    const hair = makeColorMat(0xf5be49, 0), shorts = makeColorMat(0x2c3856, 0), shoe = makeColorMat(0xffffff, 0), padMat = makeColorMat(0x292d3e, 0);
    made.push(hair, shorts, shoe, padMat);
    ell(0, 0.23, -0.025, 0.292, 0.175, 0.252, hair); // plush hair cap
    for (let j = 0; j < 9; j++) {
      const a = -1.25 + j * 0.31;
      ell(Math.sin(a) * 0.275, 0.23 + Math.cos(a) * 0.18, -0.035, 0.065, 0.11, 0.062, hair, -a, cone);
    }
    for (let j = -2; j <= 2; j++) ell(j * 0.062, 0.295, 0.175, 0.048, 0.058, 0.042, hair, -j * 0.22, cone); // sunny fringe bangs
    for (const s of [-1, 1]) ell(s * 0.272, 0.12, 0.01, 0.042, 0.056, 0.036, base); // ears
    polo(trim);
    pisces(-0.10, -0.058, 0.212, 1.05);
    for (const s of [-1, 1]) {
      // Legs stretched out lazily in front: hates walking!
      ell(s * 0.115, -0.25, 0.12, 0.09, 0.07, 0.14, shorts);
      ell(s * 0.12, -0.268, 0.265, 0.068, 0.058, 0.08, base);
      ell(s * 0.12, -0.268, 0.325, 0.076, 0.062, 0.062, shoe);
      ell(s * 0.245, -0.065, 0.09, 0.062, 0.072, 0.062, base);
    }
    // Dark tech game controller held in front
    ell(0, -0.12, 0.252, 0.105, 0.046, 0.038, padMat);
    for (const s of [-1, 1]) ell(s * 0.088, -0.132, 0.252, 0.042, 0.054, 0.04, padMat);
    ell(-0.048, -0.115, 0.292, 0.014, 0.014, 0.008, trim);
    ell(0.048, -0.115, 0.292, 0.014, 0.014, 0.008, berry);
    mouthStyle = 'fangs';
  }

  if (k === 'sunchick') {
    // Yubao's animal form: sun-ray crest, tiny polo, wing hands, fang grin.
    for (let j = -2; j <= 2; j++) ell(j * 0.05, 0.4 - Math.abs(j) * 0.025, 0, 0.035, 0.09, 0.03, j % 2 ? trim : gold, -j * 0.35, cone);
    polo(trim, -0.13);
    pisces(0.1, -0.07, 0.205, 1);
    for (const s of [-1, 1]) ell(s * 0.27, -0.03, 0.04, 0.05, 0.1, 0.07, base, s * 0.6); // wings
    const beak = makeColorMat(0xff9a3c, 0);
    made.push(beak);
    ell(0, 0.105, 0.255, 0.05, 0.028, 0.04, beak);
    mouthStyle = 'none';
  }

  // ===== THREE KINGDOMS & WATER MARGIN CLASSICAL HERO SERIES =====
  if (isHero) {
    const inkHair = makeColorMat(0x28232b, 0);
    const bootMat = makeColorMat(0x2c2732, 0);
    const steelMat = makeColorMat(0xdce2ea, 2);
    const crimson = makeColorMat(0xc93838, 0);
    const jade = makeColorMat(0x4f9c7a, 0);
    made.push(inkHair, bootMat, steelMat, crimson, jade);

    // Chibi classical Hanfu / battle robe torso, crossed lapels, waist belt & plush boots
    ell(0, -0.125, 0.005, 0.275, 0.212, 0.212, trim);
    // Crossed V-lapel collar
    ell(-0.045, -0.005, 0.185, 0.085, 0.032, 0.024, milk, -0.48);
    ell(0.045, -0.005, 0.185, 0.085, 0.032, 0.024, milk, 0.48);
    // Waist sash & gilt buckle
    const sash = new T.Mesh(new T.TorusGeometry(0.218, 0.026, 8, 26), dark);
    sash.rotation.x = Math.PI / 2;
    sash.position.set(0, -0.135, 0.01);
    sash.userData.unique = true;
    g.add(sash);
    ell(0, -0.135, 0.222, 0.034, 0.028, 0.018, gold);

    // Wide plush sleeves, tiny hands & seated boots
    for (const s of [-1, 1]) {
      ell(s * 0.248, -0.085, 0.045, 0.088, 0.115, 0.095, trim, s * 0.42);
      ell(s * 0.258, -0.135, 0.105, 0.048, 0.048, 0.048, base);
      ell(s * 0.148, -0.262, 0.115, 0.092, 0.068, 0.115, bootMat, s * 0.1);
      ell(s * 0.272, 0.125, 0.008, 0.040, 0.055, 0.034, base); // ears
    }

    // Hair cap & sidelocks (except bald monk Lu Zhishen!)
    if (k !== 'luzhishen') {
      ell(0, 0.235, -0.032, 0.292, 0.175, 0.248, inkHair);
      for (const s of [-1, 1]) ell(s * 0.235, 0.155, 0.075, 0.048, 0.095, 0.055, inkHair, s * 0.15);
    }

    const propPole = (x, z, rotZ = -0.18, len = 0.54, mat = cocoa) => {
      const pole = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, len, 10), mat);
      pole.position.set(x, -0.02, z);
      pole.rotation.z = rotZ;
      pole.userData.unique = true;
      g.add(pole);
      return pole;
    };

    if (k === 'liubei') {
      // Royal gilt crown + twin swords + gentle ^ ^ smile
      ell(0, 0.365, -0.01, 0.115, 0.075, 0.105, gold);
      ell(0, 0.395, 0.085, 0.026, 0.026, 0.018, jade);
      for (const s of [-1, 1]) {
        ell(s * 0.24, -0.15, 0.15, 0.018, 0.14, 0.012, steelMat, s * 0.35);
        ell(s * 0.21, -0.07, 0.16, 0.034, 0.014, 0.018, gold, s * 0.35);
      }
      eyeStyle = 'happy';
      mouthStyle = 'smile';
    }
    if (k === 'guanyu') {
      // Green robe + gold armor shoulders + green-gold cap + iconic long 3-strand plush beard + Green Dragon Crescent Blade!
      ell(0, 0.355, -0.01, 0.165, 0.095, 0.155, trim);
      ell(0, 0.345, 0.135, 0.042, 0.042, 0.02, gold);
      for (const s of [-1, 1]) ell(s * 0.23, -0.04, 0.04, 0.085, 0.055, 0.095, gold, s * 0.3);
      // Long flowing black plush beard!
      ell(0, -0.045, 0.235, 0.058, 0.135, 0.028, inkHair);
      for (const s of [-1, 1]) ell(s * 0.048, -0.035, 0.228, 0.036, 0.115, 0.024, inkHair, s * 0.18);
      propPole(0.285, 0.11, -0.14, 0.56, brass);
      ell(0.325, 0.28, 0.11, 0.048, 0.125, 0.016, steelMat, -0.24, cone);
      ell(0.305, 0.21, 0.11, 0.036, 0.036, 0.024, gold);
      mouthStyle = 'smile';
    }
    if (k === 'zhangfei') {
      // Bristling 360 beard ruff + crimson war headband + Serpent Spear!
      for (let j = -3; j <= 3; j++) {
        ell(j * 0.052, 0.035 + Math.abs(j) * 0.014, 0.215 - Math.abs(j) * 0.018, 0.046, 0.055, 0.032, inkHair, j * 0.25, cone);
      }
      const band = new T.Mesh(new T.TorusGeometry(0.258, 0.024, 8, 26), crimson);
      band.rotation.x = Math.PI / 2 - 0.12;
      band.position.set(0, 0.255, 0.01);
      band.userData.unique = true;
      g.add(band);
      propPole(0.285, 0.11, -0.15, 0.55, cocoa);
      ell(0.325, 0.28, 0.11, 0.028, 0.115, 0.016, steelMat, 0.15, cone);
      mouthStyle = 'open';
    }
    if (k === 'zhuge') {
      // Scholar Guan-jin tall cap + snowy crane cloak + plush white feather fan!
      const sCap = new T.Mesh(new T.CylinderGeometry(0.115, 0.145, 0.15, 16), trim);
      sCap.position.set(0, 0.365, -0.005);
      sCap.userData.unique = true;
      g.add(sCap);
      ell(0, 0.335, 0.138, 0.026, 0.026, 0.016, pearl);
      cape(milk, null, -0.095);
      // White feather fan in right hand
      ell(0.235, -0.035, 0.185, 0.092, 0.115, 0.022, milk, -0.32);
      ell(0.205, -0.115, 0.185, 0.016, 0.055, 0.016, brass, -0.32);
      eyeStyle = 'happy';
      mouthStyle = 'smile';
    }
    if (k === 'zhaoyun') {
      // Silver helmet crest + azure commander cape + bright silver spear!
      ell(0, 0.335, -0.005, 0.225, 0.115, 0.215, steelMat);
      ell(0, 0.435, -0.02, 0.042, 0.088, 0.065, milk, -0.25, cone);
      const azure = makeColorMat(0x4a7fc2, 0);
      made.push(azure);
      cape(azure, null, -0.095);
      propPole(0.285, 0.11, -0.14, 0.58, steelMat);
      ell(0.325, 0.295, 0.11, 0.032, 0.11, 0.022, steelMat, -0.14, cone);
      ell(0.312, 0.225, 0.11, 0.034, 0.028, 0.034, crimson);
      mouthStyle = 'smile';
    }
    if (k === 'caocao') {
      // Imperial black-and-gold crown + dark cape + gilt royal sword!
      ell(0, 0.365, 0, 0.175, 0.082, 0.155, trim);
      ell(0, 0.418, 0.01, 0.215, 0.018, 0.145, gold);
      for (let j = -2; j <= 2; j++) ell(j * 0.042, 0.39, 0.145, 0.010, 0.022, 0.010, pearl);
      cape(trim, gold, -0.095);
      ell(0.255, -0.11, 0.155, 0.022, 0.165, 0.014, gold, -0.35);
      mouthStyle = 'smile';
    }
    if (k === 'zhouyu') {
      // Scarlet commander cape + gilt circlet + miniature wooden Guqin across lap!
      const circ = new T.Mesh(new T.TorusGeometry(0.252, 0.020, 8, 26), gold);
      circ.rotation.x = Math.PI / 2 - 0.12;
      circ.position.set(0, 0.265, 0.01);
      circ.userData.unique = true;
      g.add(circ);
      ell(0, 0.375, 0.02, 0.055, 0.075, 0.045, crimson, 0, cone);
      cape(crimson, gold, -0.095);
      // Miniature Guqin zither held across lap
      ell(0, -0.115, 0.228, 0.215, 0.045, 0.036, cocoa, 0.06);
      for (const x of [-0.12, 0.12]) ell(x, -0.115, 0.255, 0.016, 0.036, 0.012, gold);
      mouthStyle = 'smile';
    }
    if (k === 'lubu') {
      // Golden crown with dramatic twin sweeping pheasant plumes + Sky Piercer Halberd!
      ell(0, 0.36, 0, 0.115, 0.078, 0.105, gold);
      for (const s of [-1, 1]) {
        ell(s * 0.165, 0.475, -0.04, 0.035, 0.185, 0.025, crimson, -s * 0.58);
        ell(s * 0.285, 0.535, -0.06, 0.026, 0.135, 0.020, gold, -s * 0.92);
      }
      propPole(0.295, 0.11, -0.14, 0.58, brass);
      ell(0.335, 0.295, 0.11, 0.028, 0.105, 0.018, steelMat, -0.14, cone);
      ell(0.285, 0.245, 0.11, 0.042, 0.065, 0.014, steelMat, 0.25, moonPatch);
      mouthStyle = 'fangs';
    }
    if (k === 'songjiang') {
      // Official square cap + miniature apricot "替天行道" banner!
      const capBox = new T.Mesh(new T.CylinderGeometry(0.165, 0.175, 0.11, 16), inkHair);
      capBox.position.set(0, 0.345, -0.005);
      capBox.userData.unique = true;
      g.add(capBox);
      propPole(0.275, 0.12, -0.1, 0.54, brass);
      const flagMat = makeColorMat(0xf4be52, 0);
      made.push(flagMat);
      ell(0.195, 0.215, 0.13, 0.095, 0.072, 0.014, flagMat, -0.1);
      star(0.195, 0.215, 0.146, 0.024, crimson);
      mouthStyle = 'smile';
    }
    if (k === 'luzhishen') {
      // Smooth bald monk head with 6 incense dots + giant prayer beads + heavy Buddhist staff!
      for (const sx of [-0.04, 0, 0.04]) {
        for (const sy of [0.305, 0.335]) ell(sx, sy, 0.165 - (sy - 0.305) * 0.5, 0.011, 0.011, 0.008, cocoa);
      }
      for (const s of [-1, 1]) ell(s * 0.185, 0.055, 0.155, 0.055, 0.058, 0.042, inkHair);
      // Giant prayer-bead necklace
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * Math.PI * 2;
        ell(Math.sin(a) * 0.195, -0.035 - Math.cos(a) * 0.045, Math.cos(a) * 0.195 + 0.02, 0.032, 0.032, 0.032, cocoa);
      }
      propPole(0.285, 0.11, -0.14, 0.56, steelMat);
      ell(0.325, 0.275, 0.11, 0.055, 0.055, 0.022, gold);
      mouthStyle = 'open';
    }
    if (k === 'wusong') {
      // Crimson martial headband + tiger-stripe sash + crimson wine gourd!
      const band = new T.Mesh(new T.TorusGeometry(0.258, 0.026, 8, 26), crimson);
      band.rotation.x = Math.PI / 2 - 0.12;
      band.position.set(0, 0.26, 0.01);
      band.userData.unique = true;
      g.add(band);
      ell(0, 0.275, 0.248, 0.032, 0.032, 0.018, gold);
      const tiger = makeColorMat(0xf0a83e, 0);
      made.push(tiger);
      ell(0, -0.15, 0.02, 0.282, 0.095, 0.218, tiger);
      // Crimson wine gourd at right hip
      ell(0.245, -0.095, 0.165, 0.056, 0.056, 0.056, crimson);
      ell(0.245, -0.035, 0.165, 0.038, 0.042, 0.038, crimson);
      ell(0.245, 0.01, 0.165, 0.016, 0.018, 0.016, gold);
      mouthStyle = 'smile';
    }
    if (k === 'linchong') {
      // Wide-brimmed snow-dusted winter felt hat + red-tasseled spear!
      const brim = new T.Mesh(new T.CylinderGeometry(0.12, 0.34, 0.11, 24), inkHair);
      brim.position.set(0, 0.345, 0.01);
      brim.userData.unique = true;
      g.add(brim);
      ell(0, 0.415, 0.01, 0.045, 0.055, 0.045, crimson, 0, cone);
      propPole(0.295, 0.11, -0.14, 0.58, cocoa);
      ell(0.33, 0.285, 0.11, 0.028, 0.10, 0.022, steelMat, -0.14, cone);
      ell(0.318, 0.22, 0.11, 0.038, 0.032, 0.038, crimson);
      mouthStyle = 'smile';
    }
    if (k === 'likui') {
      // Wild dark beard + topknot + twin miniature broadaxes!
      ell(0, 0.375, -0.01, 0.068, 0.072, 0.068, inkHair);
      for (let j = -3; j <= 3; j++) {
        ell(j * 0.052, 0.032 + Math.abs(j) * 0.015, 0.215 - Math.abs(j) * 0.018, 0.048, 0.052, 0.032, inkHair);
      }
      for (const s of [-1, 1]) {
        ell(s * 0.275, -0.04, 0.145, 0.016, 0.135, 0.016, cocoa, s * 0.3);
        ell(s * 0.305, 0.015, 0.155, 0.062, 0.052, 0.018, steelMat, s * 0.3);
      }
      mouthStyle = 'open';
    }
    if (k === 'wuyong') {
      // Scholar cap + feather fan + gleaming brass abacus!
      const sCap = new T.Mesh(new T.CylinderGeometry(0.125, 0.145, 0.14, 16), trim);
      sCap.position.set(0, 0.36, -0.005);
      sCap.userData.unique = true;
      g.add(sCap);
      ell(-0.235, -0.04, 0.18, 0.082, 0.105, 0.02, milk, 0.3); // fan
      ell(0.215, -0.095, 0.195, 0.078, 0.055, 0.018, gold, -0.2); // golden abacus!
      eyeStyle = 'happy';
      mouthStyle = 'smile';
    }
    if (k === 'husanniang') {
      // Female general crimson pom-poms & golden plumes + twin Sun-Moon sabers!
      ell(0, 0.345, 0.01, 0.115, 0.068, 0.105, gold);
      for (const s of [-1, 1]) {
        ell(s * 0.125, 0.355, 0.065, 0.052, 0.052, 0.052, crimson);
        ell(s * 0.185, 0.455, -0.03, 0.028, 0.155, 0.02, gold, -s * 0.52);
        ell(s * 0.265, -0.03, 0.155, 0.024, 0.145, 0.014, steelMat, -s * 0.35);
      }
      mouthStyle = 'smile';
    }
    if (k === 'yanqing') {
      // Topknot + pink blossom tucked by right temple + miniature plush Pipa lute!
      ell(0, 0.37, -0.01, 0.068, 0.072, 0.068, inkHair);
      flower(0.205, 0.255, 0.135, 1.25, rosyMat, gold);
      // Miniature Pipa lute held diagonally across chest
      ell(0.035, -0.105, 0.228, 0.092, 0.118, 0.042, cream, -0.38);
      ell(-0.045, 0.015, 0.235, 0.024, 0.095, 0.022, cocoa, -0.38);
      mouthStyle = 'cat';
    }
  }

  // ===== MACHINE 08: MIDNIGHT EXPRESS TRAIN SERIES (56..63) =====
  if (isTrain) {
    const steelMat = makeColorMat(0xd6dde6, 0);
    const darkWheel = makeColorMat(0x28242e, 0);
    const windowGlow = makeColorMat(0xfff1c4, 0);
    const crimson = makeColorMat(0xc93438, 0);
    made.push(steelMat, darkWheel, windowGlow, crimson);

    // Chubby, huggable Q-version plush locomotive chassis & rounded cab!
    const isBullet = k === 'fuxing' || k === 'harmony';
    ell(0, -0.03, -0.02, 0.258, 0.195, 0.285, base);
    if (isBullet) {
      // Aerodynamic curved high-speed bullet nose
      ell(0, -0.045, 0.145, 0.215, 0.155, 0.195, base);
      // Sleek curved dark cockpit glass band above the eyes
      ell(0, 0.085, 0.185, 0.165, 0.052, 0.085, darkWheel);
      // Side lightning/wave accent stripes
      for (const s of [-1, 1]) {
        ell(s * 0.235, -0.035, 0.02, 0.036, 0.042, 0.245, trim);
        ell(s * 0.215, 0.02, -0.08, 0.034, 0.045, 0.075, windowGlow);
      }
      // Roof diamond pantograph
      for (const s of [-1, 1]) {
        ell(s * 0.045, 0.225, -0.09, 0.014, 0.068, 0.014, trim, s * 0.45);
      }
      ell(0, 0.275, -0.09, 0.115, 0.014, 0.024, steelMat);
    } else {
      // Classic rounded locomotive roof cab & side glowing windows
      ell(0, 0.115, -0.065, 0.225, 0.125, 0.195, k === 'steam' ? darkWheel : base);
      ell(0, 0.215, -0.065, 0.238, 0.036, 0.215, trim);
      for (const s of [-1, 1]) {
        for (const wz of [-0.12, 0.02]) {
          ell(s * 0.235, 0.075, wz, 0.026, 0.056, 0.048, windowGlow);
        }
        // Waist livery stripe
        ell(s * 0.248, -0.045, 0.0, 0.024, 0.034, 0.245, trim);
      }
    }

    // 4 cute plump plush wheels with brass/cream hubcaps
    for (const s of [-1, 1]) {
      for (const wz of [-0.145, 0.095]) {
        const wh = new T.Mesh(new T.CylinderGeometry(0.078, 0.078, 0.048, 16), darkWheel);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(s * 0.235, -0.175, wz);
        wh.userData.unique = true;
        g.add(wh);
        ell(s * 0.262, -0.175, wz, 0.016, 0.036, 0.036, k === 'steam' || k === 'orient' ? gold : milk);
      }
    }

    // Front glowing twin brass headlights / bumper
    for (const s of [-1, 1]) {
      ell(s * 0.115, -0.115, 0.258, 0.038, 0.038, 0.024, gold);
      ell(s * 0.115, -0.115, 0.275, 0.026, 0.026, 0.014, windowGlow);
    }

    if (k === 'steam') {
      // Classic tall smokestack + cotton puff cloud + red cowcatcher + brass boiler bell!
      const stack = new T.Mesh(new T.CylinderGeometry(0.058, 0.042, 0.17, 16), darkWheel);
      stack.position.set(0, 0.235, 0.135);
      stack.userData.unique = true;
      g.add(stack);
      ell(0, 0.315, 0.135, 0.068, 0.022, 0.068, gold);
      // Cotton-candy steam puff floating above funnel!
      ell(0, 0.385, 0.11, 0.075, 0.058, 0.068, milk);
      ell(-0.055, 0.415, 0.06, 0.055, 0.044, 0.052, milk);
      ell(0, 0.195, 0.025, 0.042, 0.042, 0.042, gold); // boiler dome bell
      ell(0, -0.175, 0.268, 0.185, 0.048, 0.065, crimson); // red cowcatcher bumper
      mouthStyle = 'open';
    }
    if (k === 'greensleeper') {
      // Cozy plush sleeper pillow strapped on roof!
      ell(0, 0.275, -0.05, 0.135, 0.055, 0.095, milk, 0.08);
      ell(0, 0.275, -0.05, 0.032, 0.058, 0.098, trim, 0.08);
      eyeStyle = 'happy';
      mouthStyle = 'smile';
    }
    if (k === 'fuxing') {
      // Iconic golden CR nose badge & crimson nose band
      ell(0, -0.01, 0.285, 0.058, 0.032, 0.018, gold);
      ell(0, -0.135, 0.255, 0.195, 0.035, 0.085, crimson);
      mouthStyle = 'smile';
    }
    if (k === 'harmony') {
      ell(0, -0.135, 0.255, 0.195, 0.035, 0.085, trim);
      eyeStyle = 'happy';
      mouthStyle = 'smile';
    }
    if (k === 'sakuratram') {
      // Cherry blossom flowers blooming on the tram roof + golden pantograph!
      for (const s of [-1, 1]) ell(s * 0.045, 0.275, -0.06, 0.014, 0.065, 0.014, gold, s * 0.48);
      ell(0, 0.325, -0.06, 0.12, 0.014, 0.022, gold);
      flower(-0.12, 0.255, 0.06, 1.35, base, gold);
      flower(0.11, 0.265, 0.02, 1.15, milk, gold);
      mouthStyle = 'cat';
    }
    if (k === 'orient') {
      // Luxury champagne-gold crown emblem on roof + gilt headlight trim
      ell(0, 0.275, -0.04, 0.095, 0.042, 0.085, gold);
      for (let j = -1; j <= 1; j++) ell(j * 0.052, 0.322, -0.01, 0.024, 0.052, 0.022, gold, -j * 0.22, cone);
      star(0, 0.145, 0.235, 0.038, gold);
      mouthStyle = 'smile';
    }
    if (k === 'snowtrain') {
      // Silver V-shaped arctic snowplow blade + top searchlight!
      ell(0, -0.165, 0.275, 0.225, 0.068, 0.082, steelMat);
      ell(0, -0.125, 0.272, 0.205, 0.025, 0.072, trim);
      ell(0, 0.265, 0.095, 0.055, 0.048, 0.055, trim);
      ell(0, 0.265, 0.142, 0.040, 0.040, 0.016, windowGlow);
      mouthStyle = 'smile';
    }

    headY = 0.005;
    faceZ = isBullet ? 0.325 : 0.278;
    eyeSpan = 0.092;
    eyeY = 0.018;
  }

  if (k === 'conductorcat') {
    // Cozy ginger railway stationmaster cat in navy peaked cap, red bowtie & brass whistle!
    const crimson = makeColorMat(0xc93438, 0);
    made.push(crimson);
    for (const s of [-1, 1]) {
      ell(s * 0.165, 0.335, -0.005, 0.072, 0.105, 0.048, base, -s * 0.28, cone);
      ell(s * 0.165, 0.322, 0.03, 0.036, 0.058, 0.02, cream, -s * 0.28, cone);
    }
    // Navy conductor peaked cap with golden badge & visor
    const cap = new T.Mesh(new T.CylinderGeometry(0.185, 0.145, 0.095, 18), trim);
    cap.position.set(0, 0.365, -0.005);
    cap.userData.unique = true;
    g.add(cap);
    ell(0, 0.315, 0.125, 0.145, 0.022, 0.095, cocoa); // cap visor
    star(0, 0.365, 0.165, 0.034, gold);
    // Navy conductor jacket collar & red bowtie + brass whistle!
    cape(trim, gold, -0.105);
    bow(0, -0.025, 0.215, 1.05, crimson, gold);
    ell(0.215, -0.095, 0.185, 0.048, 0.032, 0.032, gold, -0.35);
    mouthStyle = 'cat';
  }

  // ===== MACHINE 09: AERO & RETRO DIE-CAST / DESIGNER SCALE MODELS (64..71) =====
  if (isModel) {
    const paintGloss = makeColorMat(baseCol, 1);
    const trimGloss = makeColorMat(trimCol, 1);
    const chrome = makeColorMat(0xe6ebf2, 2);
    const darkMetal = makeColorMat(0x282d36, 2);
    const glassBlue = makeColorMat(0x6bb8f5, 1);
    const amberGlass = makeColorMat(0xf5b841, 1);
    const screenGreen = makeColorMat(0x9bc487, 1);
    const redAccent = makeColorMat(0xe03e44, 1);
    made.push(paintGloss, trimGloss, chrome, darkMetal, glassBlue, amberGlass, screenGreen, redAccent);
    const boxPart = (x, y, z, w, h, dep, mat, rx = 0, ry = 0, rz = 0) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, dep), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.userData.unique = true;
      g.add(m);
      return m;
    };
    const cylPart = (x, y, z, rt, rb, h, mat, rx = 0, rz = 0) => {
      const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, 18), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, 0, rz);
      m.userData.unique = true;
      g.add(m);
      return m;
    };

    if (k === 'biplane') {
      // Vintage red & cream propeller biplane miniature!
      ell(0, -0.02, -0.01, 0.115, 0.105, 0.295, paintGloss);
      ell(0, 0.055, -0.04, 0.068, 0.052, 0.085, darkMetal); // open cockpit
      boxPart(0, 0.115, 0.04, 0.56, 0.022, 0.135, trimGloss); // upper wing
      boxPart(0, -0.045, 0.04, 0.50, 0.022, 0.125, paintGloss); // lower wing
      for (const s of [-1, 1]) {
        cylPart(s * 0.175, 0.035, 0.04, 0.010, 0.010, 0.16, chrome); // wing struts
        cylPart(s * 0.095, -0.155, 0.09, 0.048, 0.048, 0.024, darkMetal, 0, Math.PI / 2); // landing wheels
      }
      boxPart(0, 0.045, -0.255, 0.022, 0.125, 0.095, paintGloss); // tail fin
      boxPart(0, -0.005, -0.255, 0.21, 0.016, 0.075, trimGloss); // tailplane
      cylPart(0, -0.02, 0.285, 0.036, 0.045, 0.055, chrome, Math.PI / 2); // spinner
      boxPart(0, -0.02, 0.305, 0.24, 0.024, 0.010, chrome, 0, 0, 0.35); // propeller blade
    }
    if (k === 'jetliner') {
      // Sleek pearl-white commercial airliner model with azure tail & twin turbofans!
      ell(0, -0.02, 0.0, 0.105, 0.105, 0.335, paintGloss);
      ell(0, 0.025, 0.215, 0.078, 0.038, 0.065, darkMetal); // cockpit visor
      for (const s of [-1, 1]) {
        boxPart(s * 0.20, -0.045, -0.01, 0.34, 0.018, 0.115, paintGloss, 0, -s * 0.38, 0); // swept wings
        cylPart(s * 0.155, -0.088, 0.045, 0.036, 0.032, 0.095, trimGloss, Math.PI / 2); // turbofan pods
        cylPart(s * 0.155, -0.088, 0.094, 0.028, 0.028, 0.012, darkMetal, Math.PI / 2);
      }
      boxPart(0, 0.085, -0.265, 0.020, 0.165, 0.115, trimGloss, -0.28); // azure tail fin
      boxPart(0, -0.005, -0.275, 0.22, 0.014, 0.075, paintGloss); // horizontal stabilizer
    }
    if (k === 'fighter') {
      // Titanium-gray delta-wing stealth fighter jet with amber canopy!
      ell(0, -0.03, 0.02, 0.105, 0.068, 0.345, paintGloss);
      ell(0, 0.042, 0.115, 0.058, 0.048, 0.115, amberGlass); // golden-tinted stealth canopy
      for (const s of [-1, 1]) {
        boxPart(s * 0.165, -0.035, -0.04, 0.28, 0.016, 0.21, paintGloss, 0, -s * 0.52, 0); // delta wings
        boxPart(s * 0.075, 0.055, -0.235, 0.016, 0.125, 0.105, paintGloss, -0.25, 0, -s * 0.28); // twin angled tail fins
        cylPart(s * 0.042, -0.03, -0.295, 0.026, 0.030, 0.065, darkMetal, Math.PI / 2); // twin afterburners
      }
    }
    if (k === 'heli') {
      // High-visibility orange & white rescue helicopter miniature!
      ell(0, -0.02, 0.065, 0.145, 0.135, 0.205, paintGloss);
      ell(0, 0.015, 0.155, 0.118, 0.082, 0.115, glassBlue); // panoramic bubble canopy
      cylPart(0, 0.005, -0.175, 0.028, 0.046, 0.28, trimGloss, Math.PI / 2); // tail boom
      boxPart(0, 0.055, -0.305, 0.018, 0.115, 0.065, paintGloss); // tail fin
      cylPart(0.025, 0.055, -0.305, 0.042, 0.042, 0.012, chrome, 0, Math.PI / 2); // tail rotor
      cylPart(0, 0.135, 0.04, 0.022, 0.026, 0.065, chrome); // main rotor mast
      boxPart(0, 0.172, 0.04, 0.52, 0.012, 0.034, darkMetal); // main rotor cross 1
      boxPart(0, 0.172, 0.04, 0.034, 0.012, 0.52, darkMetal); // main rotor cross 2
      for (const s of [-1, 1]) {
        cylPart(s * 0.115, -0.175, 0.05, 0.012, 0.012, 0.32, chrome, Math.PI / 2); // landing skids
        cylPart(s * 0.095, -0.135, 0.05, 0.010, 0.010, 0.095, chrome, 0, s * 0.25);
      }
    }
    if (k === 'camera') {
      // Classic silver & black rangefinder film camera model!
      boxPart(0, -0.025, 0, 0.42, 0.24, 0.16, paintGloss); // black leatherette body
      boxPart(0, 0.105, 0, 0.425, 0.075, 0.165, trimGloss); // brushed silver top plate
      cylPart(0.015, -0.025, 0.115, 0.105, 0.112, 0.11, chrome, Math.PI / 2); // outer lens barrel
      cylPart(0.015, -0.025, 0.165, 0.088, 0.088, 0.045, darkMetal, Math.PI / 2); // focus ring
      cylPart(0.015, -0.025, 0.185, 0.068, 0.068, 0.018, glassBlue, Math.PI / 2); // coated glass lens
      cylPart(-0.135, 0.155, 0.01, 0.034, 0.034, 0.035, chrome); // rewind dial
      cylPart(0.145, 0.155, 0.01, 0.024, 0.024, 0.032, redAccent); // iconic red shutter button
      boxPart(-0.125, 0.105, 0.085, 0.068, 0.042, 0.014, darkMetal); // viewfinder window
    }
    if (k === 'console') {
      // Retro handheld game console miniature!
      boxPart(0, 0.0, 0, 0.30, 0.44, 0.11, paintGloss);
      boxPart(0, 0.095, 0.058, 0.235, 0.175, 0.014, darkMetal); // screen bezel
      boxPart(0, 0.095, 0.065, 0.185, 0.135, 0.010, screenGreen); // classic green LCD screen
      boxPart(-0.078, -0.085, 0.062, 0.082, 0.026, 0.018, darkMetal); // D-pad horiz
      boxPart(-0.078, -0.085, 0.062, 0.026, 0.082, 0.018, darkMetal); // D-pad vert
      cylPart(0.055, -0.098, 0.064, 0.024, 0.024, 0.018, trimGloss, Math.PI / 2); // B button
      cylPart(0.105, -0.068, 0.064, 0.024, 0.024, 0.018, trimGloss, Math.PI / 2); // A button
    }
    if (k === 'walkman') {
      // Cobalt-blue brushed metal cassette Walkman with twin reels & mini headphones!
      boxPart(0, -0.01, 0, 0.30, 0.38, 0.115, paintGloss);
      boxPart(-0.105, -0.01, 0.005, 0.095, 0.385, 0.12, trimGloss); // silver accent stripe
      boxPart(0.035, 0.015, 0.062, 0.165, 0.215, 0.012, darkMetal); // cassette window
      for (const ry of [-0.04, 0.065]) {
        cylPart(0.035, ry, 0.068, 0.032, 0.032, 0.010, chrome, Math.PI / 2); // cassette reels
      }
      for (let bx = 0; bx < 3; bx++) boxPart(-0.06 + bx * 0.06, 0.195, 0, 0.042, 0.032, 0.042, chrome); // top transport keys
    }
    if (k === 'espresso') {
      // Retro crimson Italian espresso machine with chrome group head & tiny white cup!
      boxPart(0, 0.01, -0.04, 0.32, 0.38, 0.24, paintGloss); // main chassis
      boxPart(0, -0.17, 0.03, 0.33, 0.05, 0.34, chrome); // drip tray base
      boxPart(0, 0.145, 0.075, 0.26, 0.11, 0.14, chrome); // upper chrome head
      cylPart(0, 0.145, 0.148, 0.042, 0.042, 0.016, trimGloss, Math.PI / 2); // pressure gauge dial
      cylPart(0, 0.065, 0.085, 0.055, 0.048, 0.048, darkMetal); // portafilter basket
      cylPart(0.085, 0.065, 0.145, 0.016, 0.018, 0.13, darkMetal, Math.PI / 2, -0.45); // portafilter handle
      cylPart(0, -0.095, 0.10, 0.048, 0.036, 0.075, trimGloss); // tiny ceramic espresso cup!
    }
  }

  // ===== UGC / AI PLUSH CREATOR CUSTOMIZATION LAYER =====
  if (d.custom) {
    const c = d.custom;
    const accMat = makeColorMat(c.outfitColor || d.trim, 0);
    made.push(accMat);
    if (c.outfit === 'polo') polo(accMat);
    else if (c.outfit === 'cape') cape(accMat, gold, -0.095);
    else if (c.outfit === 'scarf') {
      const sc = new T.Mesh(new T.TorusGeometry(0.195, 0.052, 10, 26), accMat);
      sc.rotation.x = Math.PI / 2;
      sc.position.set(0, -0.02, 0.015);
      sc.userData.unique = true;
      g.add(sc);
    } else if (c.outfit === 'bow') bow(0, -0.025, 0.208, 1.1, accMat, gold);

    if (c.hat === 'crown') {
      ell(0, 0.37, 0.01, 0.125, 0.055, 0.115, gold);
      for (let j = -1; j <= 1; j++) ell(j * 0.065, 0.425, 0.05, 0.032, 0.065, 0.028, gold, -j * 0.2, cone);
    } else if (c.hat === 'wizard') {
      ell(0, 0.32, 0.01, 0.235, 0.042, 0.22, accMat);
      ell(-0.02, 0.455, 0, 0.13, 0.23, 0.13, accMat, 0.2, cone);
      star(0.01, 0.42, 0.105, 0.034, gold);
    } else if (c.hat === 'halo') {
      const halo = new T.Mesh(new T.TorusGeometry(0.145, 0.018, 10, 28), gold);
      halo.rotation.x = Math.PI / 2 - 0.15;
      halo.position.set(0, 0.425, 0.01);
      halo.userData.unique = true;
      g.add(halo);
    } else if (c.hat === 'flower') {
      flower(0.14, 0.34, 0.13, 1.45, accMat, gold);
    }

    if (c.prop === 'boba' || c.prop === 'coffee') {
      const cup = new T.Mesh(new T.CylinderGeometry(0.042, 0.034, 0.095, 14), milk);
      cup.position.set(0.24, -0.07, 0.14);
      cup.userData.unique = true;
      g.add(cup);
      ell(0.24, -0.02, 0.14, 0.044, 0.018, 0.044, accMat);
      ell(0.25, 0.025, 0.14, 0.009, 0.045, 0.009, cocoa, -0.2);
    } else if (c.prop === 'star') {
      star(0, -0.095, 0.228, 0.058, gold);
    } else if (c.prop === 'sword') {
      ell(0.26, -0.05, 0.15, 0.022, 0.165, 0.014, pearl, -0.32);
      ell(0.23, -0.11, 0.15, 0.042, 0.014, 0.02, gold, -0.32);
    } else if (c.prop === 'controller') {
      const pMat = makeColorMat(0x2a2e3f, 0);
      made.push(pMat);
      ell(0, -0.115, 0.245, 0.10, 0.045, 0.036, pMat);
    }
    if (c.eyeStyle) eyeStyle = c.eyeStyle;
    if (c.mouthStyle) mouthStyle = c.mouthStyle;
  }

  // Soft plush cream muzzle for animals that have one
  if (chibi && !isHero && !['duck', 'penguin', 'axolotl', 'frog', 'seahorse', 'rocket', 'fox', 'dog', 'dragon', 'bat', 'sunboy', 'sunchick', 'turtle', 'calf', 'lamb'].includes(k)) {
    ell(0, headY - 0.042, faceZ - 0.045, 0.138, 0.084, 0.064, milk);
  }

  // ===== RAYCASTED EXPRESSIVE FACE (skip for hard-surface scale models!) =====
  if (!isModel) {
  const ex = k === 'snail' ? 0.145 : 0;
  g.updateMatrixWorld(true);
  const faceParts = g.children.filter(
    (o) => o.isMesh && o.position.z >= -0.05 && o.material.userData.bucket === 0 && o.material !== berry
  );
  const probe = new T.Raycaster();
  const toward = new T.Vector3(0, 0, -1);
  const axis = new T.Vector3(0, 0, 1);
  const faceAt = (x, y) => {
    probe.set(new T.Vector3(x, y, 0.9), toward);
    const hit = probe.intersectObjects(faceParts, false)[0];
    if (!hit) return { p: new T.Vector3(x, y, faceZ), n: axis.clone() };
    return {
      p: hit.point,
      n: hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize(),
    };
  };
  const stud = (x, y, w, h, depth, mat, offset = 0) => {
    const { p, n } = faceAt(x, y);
    p.addScaledVector(n, offset);
    const o = ell(p.x, p.y, p.z, w, h, depth, mat);
    o.quaternion.setFromUnitVectors(axis, n);
    return o;
  };
  const stitchArc = (pts2d, radius = 0.0052, mat = mouthMat, lift = 0.0038) => {
    const pts3d = pts2d.map(([u, v]) => {
      const f = faceAt(u, v);
      return f.p.addScaledVector(f.n, lift);
    });
    const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts3d), 14, radius, 6, false), mat);
    m.userData.unique = true;
    g.add(m);
    return m;
  };

  for (const s of [-1, 1]) {
    const ux = ex + s * eyeSpan;
    if (eyeStyle === 'glossy') {
      const bead = stud(ux, eyeY, eyeSize, eyeSize * 1.12, eyeSize * 0.72, eyeMat, -0.002);
      bead.userData.eye = 'bead';
      // Primary big upper-left sparkle catchlight + tiny lower-right jewel sparkle!
      const g1 = new T.Vector3(-eyeSize * 0.28, eyeSize * 0.34, eyeSize * 0.64).applyQuaternion(bead.quaternion).add(bead.position);
      const gl1 = ell(g1.x, g1.y, g1.z, eyeSize * 0.30, eyeSize * 0.32, eyeSize * 0.16, glintMat);
      gl1.quaternion.copy(bead.quaternion);
      gl1.userData.eye = 'glint';
      const g2 = new T.Vector3(eyeSize * 0.24, -eyeSize * 0.24, eyeSize * 0.62).applyQuaternion(bead.quaternion).add(bead.position);
      const gl2 = ell(g2.x, g2.y, g2.z, eyeSize * 0.14, eyeSize * 0.14, eyeSize * 0.10, glintMat);
      gl2.quaternion.copy(bead.quaternion);
      gl2.userData.eye = 'glint';
    } else if (eyeStyle === 'happy') {
      // Adorable upturned ^ ^ plush smile eyes
      stitchArc([
        [ux - 0.036, eyeY - 0.008],
        [ux, eyeY + 0.018],
        [ux + 0.036, eyeY - 0.008],
      ], 0.0072, mouthMat, 0.004);
    } else if (eyeStyle === 'sleepy') {
      // Peaceful sleeping U U embroidered eyes
      stitchArc([
        [ux - 0.036, eyeY + 0.006],
        [ux, eyeY - 0.014],
        [ux + 0.036, eyeY + 0.006],
      ], 0.0068, mouthMat, 0.004);
    }
    // Rosy plush cheek blushes
    stud(ex + s * (eyeSpan + 0.056), eyeY - 0.044, 0.044, 0.024, 0.007, rosyMat, 0.001);
  }

  // Cute plush button nose & embroidered smile
  if (mouthStyle !== 'none') {
    if (!isHero && !['axolotl', 'frog', 'star', 'snail', 'whale', 'narwhal', 'sunchick', 'crab', 'sunorigin', 'turtle', 'sunboy'].includes(k)) {
      stud(ex, headY - 0.014, 0.026, 0.019, 0.014, k === 'rabbit' || k === 'cat' ? rosyMat : noseMat, 0.001);
    }
    if (mouthStyle === 'cat' || mouthStyle === 'fangs') {
      stitchArc([
        [ex - 0.042, headY - 0.042],
        [ex - 0.020, headY - 0.054],
        [ex, headY - 0.038],
        [ex + 0.020, headY - 0.054],
        [ex + 0.042, headY - 0.042],
      ], 0.0052, mouthMat, 0.0038);
      if (mouthStyle === 'fangs') {
        for (const s of [-1, 1]) {
          stud(ex + s * 0.026, headY - 0.052, 0.009, 0.013, 0.008, milk, 0.003);
        }
      }
    } else if (mouthStyle === 'open') {
      stitchArc([
        [ex - 0.038, headY - 0.028],
        [ex, headY - 0.046],
        [ex + 0.038, headY - 0.028],
      ], 0.0055, mouthMat, 0.0038);
      stud(ex, headY - 0.044, 0.028, 0.020, 0.009, tongueMat, 0.002);
    } else if (mouthStyle === 'smile') {
      stitchArc([
        [ex - 0.036, headY - 0.030],
        [ex, headY - 0.045],
        [ex + 0.036, headY - 0.030],
      ], 0.0052, mouthMat, 0.0038);
    }
  }

  // Cute stitched whiskers for cats, seal, otter
  if (hasWhiskers) {
    for (const s of [-1, 1]) {
      for (const dy of [-0.012, 0.008]) {
        stitchArc([
          [ex + s * 0.135, headY - 0.028 + dy],
          [ex + s * 0.185, headY - 0.032 + dy * 1.35],
        ], 0.0034, mouthMat, 0.0035);
      }
    }
  }

  // Little sewn cloth tush tag on flank (signature handcrafted plush touch!)
  const tag = ell(0.245, -0.195, -0.025, 0.046, 0.068, 0.010, milk, -0.45);
  tag.rotation.y = 0.58;
  }

  g.userData.dispose = () => {
    made.forEach((m) => m.dispose());
    g.traverse((o) => {
      if (o.userData.unique) o.geometry.dispose();
    });
  };
  return g;
}

// Bake the stitched parts once per design. Copies share buffers for fabric, glossy eyes, gold charms, and soft nap.
const patterns = new Map();
export function stuffedToy(d) {
  const cacheKey = d.cacheKey ?? d.id;
  if (!patterns.has(cacheKey)) {
    const source = makePlush(d);
    source.updateMatrixWorld(true);
    const { map, bump } = fabricTextures();
    const patches = [[], [], []]; // 0 = velvety minky plush, 1 = glossy eyes/gems, 2 = satin/metallic gold charms
    const v = new T.Vector3();
    const n = new T.Vector3();
    const nm = new T.Matrix3();

    const ellipsoids = [];
    source.traverse((o) => {
      if (o.isMesh && o.geometry === sphere && Math.min(...o.scale.toArray()) > 0.045) {
        ellipsoids.push(o);
      }
    });

    const pile = [];
    const pileColors = [];
    let seed = 113 + (Number.isInteger(d.id) ? d.id : 79) * 37;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const eyeParts = [];
    source.traverse((o) => {
      if (!o.isMesh) return;
      // Glossy safety eyes stay as separate live parts so they can blink, widen and squeeze shut.
      if (o.userData.eye) {
        eyeParts.push({ kind: o.userData.eye, matrix: o.matrixWorld.clone() });
        return;
      }
      const geo = o.geometry;
      const attrs = geo.attributes;
      const bucket = o.material.userData?.bucket ?? 0;
      const part = patches[bucket];
      const data = { p: [], n: [], c: [], uv: [], idx: [] };
      nm.getNormalMatrix(o.matrixWorld);
      const wool = bucket === 0;
      const col = o.material.color.clone();
      // Gently warm pastel lift so plush colors stay lush and appetizing under arcade lights.
      if (wool) col.lerp(new T.Color(0xfff4ea), 0.08);

      const near = ellipsoids
        .filter((e) => e !== o && e.position.distanceTo(o.position) < Math.max(...o.scale.toArray()) + Math.max(...e.scale.toArray()) + 0.055)
        .map((e) => ({
          x: e.position.x,
          y: e.position.y,
          z: e.position.z,
          cs: Math.cos(e.rotation.z),
          sn: Math.sin(e.rotation.z),
          ix: 1 / e.scale.x,
          iy: 1 / e.scale.y,
          iz: 1 / e.scale.z,
        }));

      for (let i = 0; i < attrs.position.count; i++) {
        v.fromBufferAttribute(attrs.position, i).applyMatrix4(o.matrixWorld);
        n.fromBufferAttribute(attrs.normal, i).applyNormalMatrix(nm).normalize();
        data.p.push(v.x, v.y, v.z);
        data.n.push(n.x, n.y, n.z);

        let shade = 0.96 + 0.055 * n.y;
        if (wool) {
          let ao = 1;
          for (const e of near) {
            const dx = v.x - e.x, dy = v.y - e.y;
            const a = (dx * e.cs + dy * e.sn) * e.ix;
            const b = (dy * e.cs - dx * e.sn) * e.iy;
            const c = (v.z - e.z) * e.iz;
            ao = Math.min(ao, 0.72 + 0.28 * Math.min(1, Math.max(0, (a * a + b * b + c * c - 1) * 2.5)));
          }
          shade *= ao;
        }
        data.c.push(Math.min(1, col.r * shade), Math.min(1, col.g * shade), Math.min(1, col.b * shade));
        if (attrs.uv) {
          data.uv.push(attrs.uv.getX(i), attrs.uv.getY(i));
        } else {
          data.uv.push(0.5, 0.5);
        }
      }

      // Delicate velvety fuzz fibers around plush silhouettes.
      if (wool && o.geometry === sphere) {
        const num = Math.min(1400, Math.floor((o.scale.x * o.scale.y + o.scale.y * o.scale.z + o.scale.x * o.scale.z) * 5200));
        for (let j = 0; j < num; j++) {
          const h = 2 * rand() - 1;
          const a = 2 * Math.PI * rand();
          const r = Math.sqrt(Math.max(0, 1 - h * h));
          n.set(r * Math.cos(a), h, r * Math.sin(a));
          v.copy(n).applyMatrix4(o.matrixWorld);
          n.applyNormalMatrix(nm).normalize();
          const len = 0.004 + rand() * 0.007;
          const tint = 0.90 + rand() * 0.16;
          pile.push(v.x, v.y, v.z, v.x + n.x * len, v.y + n.y * len - 0.001, v.z + n.z * len);
          for (let k = 0; k < 2; k++) {
            pileColors.push(Math.min(1, col.r * tint), Math.min(1, col.g * tint), Math.min(1, col.b * tint));
          }
        }
      }

      const rawIdx = geo.index ? Array.from(geo.index.array) : Array.from({ length: attrs.position.count }, (_, idx) => idx);
      if (o.matrixWorld.determinant() < 0) {
        data.idx = [];
        for (let i = 0; i < rawIdx.length; i += 3) {
          data.idx.push(rawIdx[i], rawIdx[i + 2], rawIdx[i + 1]);
        }
      } else {
        data.idx = rawIdx;
      }
      part.push(data);
    });

    const sheenTint = new T.Color(d.color).lerp(new T.Color(0xfff5ec), 0.72);
    const mats = [
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        map,
        bumpMap: bump,
        bumpScale: 0.0032,
        roughness: 0.92,
        sheen: 1.0,
        sheenColor: sheenTint,
        sheenRoughness: 0.62,
      }),
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.07,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.25,
        metalness: 0.68,
      }),
    ];

    const meshes = [];
    patches.forEach((parts, i) => {
      if (!parts.length) return;
      const geo = new T.BufferGeometry();
      const idx = [];
      let start = 0;
      for (const p of parts) {
        for (const j of p.idx) idx.push(start + j);
        start += p.p.length / 3;
      }
      for (const [key, attr, size] of [
        ['p', 'position', 3],
        ['n', 'normal', 3],
        ['c', 'color', 3],
        ['uv', 'uv', 2],
      ]) {
        const flat = [];
        for (const p of parts) {
          for (let q = 0; q < p[key].length; q++) flat.push(p[key][q]);
        }
        geo.setAttribute(attr, new T.Float32BufferAttribute(flat, size));
      }
      geo.setIndex(idx);
      meshes.push(new T.Mesh(geo, mats[i]));
    });

    const nap = new T.BufferGeometry();
    nap.setAttribute('position', new T.Float32BufferAttribute(pile, 3));
    nap.setAttribute('color', new T.Float32BufferAttribute(pileColors, 3));
    meshes.push(
      new T.LineSegments(
        nap,
        new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false })
      )
    );

    source.userData.dispose();
    patterns.set(cacheKey, { meshes, eyes: eyeParts });
  }

  const { meshes, eyes } = patterns.get(cacheKey);
  const root = new T.Group();
  for (const piece of meshes) {
    const mesh = piece.clone();
    mesh.castShadow = mesh.receiveShadow = !!mesh.isMesh;
    root.add(mesh);
  }
  const liveEyes = [];
  for (const e of eyes) {
    const mesh = new T.Mesh(sphere, e.kind === 'bead' ? eyeGlossMat : glintMat);
    e.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    root.add(mesh);
    liveEyes.push({ mesh, kind: e.kind, sy: mesh.scale.y });
  }
  root.userData.eyes = liveEyes;
  root.userData.dispose = () => {};
  return root;
}
