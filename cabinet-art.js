// Painted backglass, glazed tiles, studio softbox reflections and boutique arcade room backdrop.
import * as T from './vendor/three.module.min.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// High-contrast studio HDRI-like environment map so chrome claws, brass fasteners and glossy eyes gleam.
export function studio(renderer) {
  const c = canvas(1024, 512);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  for (const [k, v] of [
    [0.0, '#ffe8cd'],
    [0.18, '#d4c3b4'],
    [0.42, '#4a3d52'],
    [0.54, '#241e2b'],
    [0.74, '#332934'],
    [1.0, '#857063'],
  ]) {
    g.addColorStop(k, v);
  }
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 512);

  // Crisp bright overhead softbox tubes & side key windows for strong metallic specular bands.
  const drawStrip = (l, top, w, h, col, blur = 12) => {
    x.save();
    x.shadowColor = col;
    x.shadowBlur = blur;
    x.fillStyle = col;
    x.fillRect(l, top, w, h);
    x.restore();
  };
  drawStrip(64, 58, 340, 42, '#fff9ee', 18);
  drawStrip(560, 58, 360, 42, '#fff5e4', 18);
  drawStrip(120, 148, 84, 155, '#eef4ff', 14);
  drawStrip(492, 130, 62, 175, '#fff3dc', 14);
  drawStrip(790, 140, 130, 130, '#e3e8ff', 16);
  // Warm lower bounce accent
  drawStrip(180, 390, 640, 26, '#ffd2a355', 22);

  const env = new T.CanvasTexture(c);
  env.colorSpace = T.SRGBColorSpace;
  env.mapping = T.EquirectangularReflectionMapping;
  const gen = new T.PMREMGenerator(renderer);
  const map = gen.fromEquirectangular(env);
  gen.dispose();
  env.dispose();
  return map.texture;
}

// Glazed ceramic tile floor in cabinet coordinates, with subtle bevel shine and corner diamond inlays.
export function tiles(theme, cx, cz, w, h) {
  const px = 260;
  const c = canvas(Math.round(w * px), Math.round(h * px));
  const x = c.getContext('2d');
  const palette = {
    MOONLIGHT: ['#96b2ab', '#8aa5a0'],
    MOSS: ['#94ac95', '#879e88'],
    SUGAR: ['#d4b29c', '#c8a38d'],
    TIDE: ['#88aeb6', '#7ba1aa'],
    ORBIT: ['#a8b0c4', '#9aa2b8'],
    KINGDOMS: ['#b89b82', '#ab8d74'],
    MARSH: ['#8ba698', '#7d988a'],
    EXPRESS: ['#9ea9b5', '#8f9ba8'],
    AERO: ['#a8bed1', '#99b0c4'],
  };
  const [cA, cB] = palette[theme[0]] || ['#98b0aa', '#8ca49e'];
  x.fillStyle = '#ddd3bc';
  x.fillRect(0, 0, c.width, c.height);

  const size = 0.36;
  const ox = cx - w / 2;
  const oz = cz - h / 2;
  const i0 = Math.floor(ox / size);
  const j0 = Math.floor(oz / size);
  for (let j = j0; j < (oz + h) / size; j++) {
    for (let i = i0; i < (ox + w) / size; i++) {
      const a = (i * size - ox) * px;
      const b = (j * size - oz) * px;
      const d = size * px;
      const gap = 2.0;
      x.fillStyle = (i + j) & 1 ? cA : cB;
      x.fillRect(a + gap, b + gap, d - gap * 2, d - gap * 2);

      // Ceramic glaze bevel highlight
      const grad = x.createLinearGradient(a, b, a + d, b + d);
      grad.addColorStop(0, 'rgba(255,255,255,0.34)');
      grad.addColorStop(0.16, 'rgba(255,255,255,0.12)');
      grad.addColorStop(0.84, 'rgba(38,34,42,0.06)');
      grad.addColorStop(1, 'rgba(30,28,36,0.22)');
      x.fillStyle = grad;
      x.fillRect(a + gap, b + gap, d - gap * 2, d - gap * 2);

      // Subtle inner glazed border
      x.strokeStyle = 'rgba(255,250,240,0.18)';
      x.lineWidth = 1;
      x.strokeRect(a + gap + 3, b + gap + 3, d - gap * 2 - 6, d - gap * 2 - 6);

      // Subtle organic ceramic glaze variation
      const v = (Math.sin(i * 56 + j * 19) + 1) * 0.032;
      x.fillStyle = `rgba(255,252,244,${v.toFixed(3)})`;
      x.fillRect(a + gap, b + gap, d - gap * 2, d - gap * 2);
    }
  }
  // Tiny brass-ivory corner dots at tile intersections
  x.fillStyle = '#c8b28a';
  for (let j = j0; j <= Math.ceil((oz + h) / size); j++) {
    for (let i = i0; i <= Math.ceil((ox + w) / size); i++) {
      const a = (i * size - ox) * px;
      const b = (j * size - oz) * px;
      x.save();
      x.translate(a, b);
      x.rotate(Math.PI / 4);
      x.fillRect(-3, -3, 6, 6);
      x.restore();
    }
  }
  return c;
}

// Boutique brass-framed enamel plaque for machine header & prize chute.
export function plaque(theme, w, h, front = false) {
  const c = canvas(w, h);
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f3e7ce');
  bg.addColorStop(0.5, '#eadbc0');
  bg.addColorStop(1, '#decba8');
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);

  // Outer & inner hairline gilt rules
  x.strokeStyle = '#997c52';
  x.lineWidth = h * 0.026;
  x.strokeRect(5, 5, w - 10, h - 10);
  x.strokeStyle = '#b99b6d';
  x.lineWidth = h * 0.012;
  x.strokeRect(12, 12, w - 24, h - 24);

  // Subtle decorative theme icon flanking the title
  x.fillStyle = '#483d4d';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = 'bold ' + Math.round(h * 0.40) + 'px "Songti SC", "Noto Serif SC", Georgia, serif';
  x.fillText(front ? '取  偶  口' : theme[1], w * 0.5, h * 0.42);
  x.fillStyle = '#6f5c47';
  x.font = '600 ' + Math.round(h * 0.145) + 'px Georgia, serif';
  const sub = front ? 'P R I Z E   C H U T E' : theme[2].toUpperCase().split('').join(' ');
  x.fillText(sub, w * 0.5, h * 0.77);

  // Brass mounting rivets with tiny highlight
  for (const a of [0.032, 0.968]) {
    const rx = w * a, ry = h * 0.5;
    x.fillStyle = '#8b6f47';
    x.beginPath(); x.arc(rx, ry, h * 0.032, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#dfc391';
    x.beginPath(); x.arc(rx - 1, ry - 1, h * 0.022, 0, Math.PI * 2); x.fill();
  }
  return c;
}

export function mural(x, t, w, h) {
  const grad = x.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, t[6]);
  grad.addColorStop(0.58, t[5]);
  grad.addColorStop(1, t[4]);
  x.fillStyle = grad;
  x.fillRect(0, 0, w, h);

  x.save();
  x.scale(w / 768, h / 512);
  const oval = (a, b, r, s, col) => {
    x.fillStyle = col;
    x.beginPath();
    x.ellipse(a, b, r, s, 0, 0, Math.PI * 2);
    x.fill();
  };

  if (t[0] === 'MOONLIGHT' || t[0] === 'ORBIT') {
    // Screen-printed gilded celestial enamel atlas.
    const plate = x.createLinearGradient(0, 0, 768, 512);
    if (t[0] === 'MOONLIGHT') {
      plate.addColorStop(0, '#1e2c42');
      plate.addColorStop(0.55, '#354563');
      plate.addColorStop(1, '#262f4b');
    } else {
      plate.addColorStop(0, '#221c42');
      plate.addColorStop(0.55, '#3e3368');
      plate.addColorStop(1, '#241e44');
    }
    x.fillStyle = plate;
    x.fillRect(0, 0, 768, 512);

    // Soft nebula bloom behind celestial rings
    const neb = x.createRadialGradient(510, 240, 20, 510, 240, 260);
    neb.addColorStop(0, t[0] === 'MOONLIGHT' ? 'rgba(251,181,168,0.16)' : 'rgba(211,182,250,0.20)');
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = neb;
    x.fillRect(220, 0, 548, 512);

    x.strokeStyle = '#d3b883';
    x.lineWidth = 2.2;
    x.strokeRect(10, 10, 748, 492);
    x.lineWidth = 0.9;
    x.strokeRect(18, 18, 732, 476);

    for (let i = 0; i < 280; i++) {
      const a = 24 + ((i * 317.27) % 720);
      const b = 22 + ((i * 193.19) % 466);
      const big = i % 13 === 0;
      oval(a, b, big ? 2.1 : 0.8, big ? 2.1 : 0.8, big ? '#fff0c9cc' : '#e8dcb98a');
    }

    x.save();
    x.translate(508, 244);
    x.rotate(t[0] === 'ORBIT' ? -0.24 : -0.32);
    for (let j = 1; j <= 5; j++) {
      x.strokeStyle = j % 2 ? '#d7c299' : '#d7c29977';
      x.lineWidth = j === 3 ? 1.8 : 1.1;
      x.beginPath();
      x.ellipse(0, 0, 32 + j * 32, 18 + j * 18, 0, 0, Math.PI * 2);
      x.stroke();
      const a = j * 2.22;
      oval(Math.cos(a) * (32 + j * 32), Math.sin(a) * (18 + j * 18), 2.5 + j * 1.1, 2.5 + j * 1.1, '#f3d8a3');
    }
    const sunHalo = x.createRadialGradient(0, 0, 4, 0, 0, 40);
    sunHalo.addColorStop(0, '#ffe6b088');
    sunHalo.addColorStop(1, '#ffe6b000');
    x.fillStyle = sunHalo;
    x.beginPath(); x.arc(0, 0, 40, 0, Math.PI * 2); x.fill();
    oval(0, 0, 16, 16, '#fae0a8');
    x.restore();

    const stars = [[67, 144], [116, 192], [192, 160], [236, 206], [212, 258], [160, 286]];
    x.strokeStyle = '#d9c396aa';
    x.lineWidth = 1.2;
    x.beginPath();
    stars.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.stroke();
    stars.forEach(([a, b]) => {
      oval(a, b, 6.5, 6.5, '#ffe8b824');
      oval(a, b, 3.2, 3.2, '#f3dca8');
    });

    x.fillStyle = '#ebd4a8';
    x.font = '15px Georgia';
    x.fillText('N O C T U R N E   •   ' + t[0], 39, 55);
    x.font = '11px Georgia';
    x.fillText(t[0] === 'ORBIT' ? 'FIG. 05   /   THE LAST SHUTTLE' : 'FIG. 01   /   THE NIGHT SKY', 39, 456);
    x.restore();
    return;
  }

  // Twinkling twilight stars
  for (let i = 0; i < 72; i++) {
    oval((i * 173) % 748 + 10, 22 + ((i * 97) % 245), i % 4 === 0 ? 2.1 : 1.0, i % 4 === 0 ? 2.1 : 1.0, '#fff4d4bb');
  }
  const moon = x.createRadialGradient(545, 108, 16, 545, 108, 118);
  moon.addColorStop(0, '#ffebb588');
  moon.addColorStop(0.5, '#ffebb524');
  moon.addColorStop(1, '#ffe7ad00');
  x.fillStyle = moon;
  x.fillRect(420, 0, 250, 235);
  oval(545, 108, 42, 42, '#fff0c4');

  // Layered scenic silhouettes
  for (let j = 0; j < 3; j++) {
    x.fillStyle = [t[5], t[6], '#262439'][j];
    x.globalAlpha = 0.78;
    x.beginPath();
    x.moveTo(0, 512);
    for (let a = 0; a <= 768; a += 8) {
      x.lineTo(a, 270 + j * 64 + Math.sin(a / (83 + j * 16) + j * 2) * 32 + Math.cos(a / 48 + j) * 11);
    }
    x.lineTo(768, 512);
    x.fill();
  }
  x.globalAlpha = 1;

  for (let i = 0; i < 7; i++) {
    const a = 24 + i * 112;
    const b = 344 + Math.sin(i * 4) * 17;
    x.fillStyle = t[6];
    if (t[0] === 'MOSS') {
      x.beginPath(); x.moveTo(a, b + 12); x.lineTo(a + 26, b - 82); x.lineTo(a + 52, b + 12); x.fill();
      x.fillRect(a + 23, b, 6, 35);
      // Tiny glowing fireflies in the pine forest
      oval(a + 38, b - 42, 6, 6, '#ffe99e33');
      oval(a + 38, b - 42, 2.2, 2.2, '#fff2bc');
    } else if (t[0] === 'KINGDOMS' || t[0] === 'MARSH') {
      // Classical Chinese upturned flying-eave pavilions & warm hanging red/amber lanterns
      const ww = 54 + (i % 2) * 10;
      const hh = 40 + (i % 3) * 14;
      const top = b - hh;
      x.fillStyle = t[6];
      x.fillRect(a + 4, top, ww - 8, hh + 44);
      x.beginPath();
      x.moveTo(a - 12, top + 4);
      x.quadraticCurveTo(a + ww * 0.25, top - 4, a + ww * 0.5, top - 22);
      x.quadraticCurveTo(a + ww * 0.75, top - 4, a + ww + 12, top + 4);
      x.closePath();
      x.fill();
      x.strokeStyle = '#e8c88b';
      x.lineWidth = 1.6;
      x.stroke();
      // Hanging warm lanterns under the flying eaves
      for (const lx of [a - 6, a + ww + 6]) {
        oval(lx, top + 11, 4.2, 5.5, t[0] === 'KINGDOMS' ? '#ff7d5c' : '#ffd57a');
      }
      x.fillStyle = '#ffe3a8';
      x.fillRect(a + ww * 0.5 - 6, top + 12, 12, 16);
    } else if (t[0] === 'EXPRESS') {
      // Grand stone viaduct arches, glowing midnight train cars & floating steam puffs
      x.fillStyle = '#182433';
      x.fillRect(a - 10, b - 18, 114, 120);
      x.fillStyle = t[5];
      x.beginPath();
      x.arc(a + 44, b + 36, 32, Math.PI, 0);
      x.lineTo(a + 76, b + 96);
      x.lineTo(a + 12, b + 96);
      x.closePath();
      x.fill();
      // Illuminated vintage railway coach windows passing on the viaduct
      x.fillStyle = '#24354a';
      x.fillRect(a - 2, b - 44, 96, 26);
      x.strokeStyle = '#e6b96a';
      x.lineWidth = 1.4;
      x.strokeRect(a - 2, b - 44, 96, 26);
      for (let wj = 0; wj < 4; wj++) {
        x.fillStyle = '#ffe4a6';
        x.fillRect(a + 8 + wj * 21, b - 38, 13, 12);
      }
      if (i % 2 === 0) {
        oval(a + 32, b - 68, 22, 11, '#fff6e026');
        oval(a + 52, b - 82, 16, 8, '#fff6e01c');
      }
    } else if (t[0] === 'AERO') {
      // Modern aviation hangar arches & runway beacon lights
      x.fillStyle = '#1b2c3d';
      x.beginPath();
      x.arc(a + 44, b + 16, 46, Math.PI, 0);
      x.lineTo(a + 90, b + 96);
      x.lineTo(a - 2, b + 96);
      x.closePath();
      x.fill();
      x.strokeStyle = '#7cc6fe66';
      x.lineWidth = 1.5;
      x.stroke();
      oval(a + 44, b - 28, 3.2, 3.2, '#7cc6fe');
      oval(a + 44, b - 28, 9, 9, '#7cc6fe33');
    } else {
      const tower = t[0] === 'TIDE';
      const ww = tower ? 22 : 48 + (i % 3) * 7;
      const hh = tower ? 78 : 42 + (i % 3) * 12;
      const top = b - hh;
      const roof = top - 17 - (i % 3) * 5;
      x.fillStyle = t[6];
      x.fillRect(a, top, ww, hh + 44);
      x.beginPath(); x.moveTo(a - 5, top); x.lineTo(a + ww * 0.5, roof); x.lineTo(a + ww + 5, top); x.fill();
      x.strokeStyle = '#dec6a8';
      x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(a - 5, top); x.lineTo(a + ww * 0.5, roof); x.lineTo(a + ww + 5, top); x.stroke();
      x.fillStyle = '#ffe2a6';
      for (let k = 0; k < (tower ? 1 : 3); k++) {
        for (let j = 0; j < 2; j++) {
          const wx = a + (ww * (k + 0.6)) / (tower ? 1 : 3);
          const wy = top + 12 + j * 17;
          x.beginPath(); x.roundRect(wx - 3.7, wy - 4, 7.4, 10, [3, 3, 0, 0]); x.fill();
          x.fillStyle = '#96765d'; x.fillRect(wx - 0.5, wy - 3, 1, 8); x.fillRect(wx - 3.5, wy, 7, 1);
          x.fillStyle = '#ffe2a6';
        }
      }
      if (tower && i === 3) {
        // Lighthouse light beam!
        const beam = x.createLinearGradient(a + 11, roof, a + 220, roof - 40);
        beam.addColorStop(0, '#fff2be88');
        beam.addColorStop(1, '#fff2be00');
        x.fillStyle = beam;
        x.beginPath(); x.moveTo(a + 11, roof + 4); x.lineTo(a + 240, roof - 58); x.lineTo(a + 240, roof + 26); x.closePath(); x.fill();
      }
    }
  }
  x.strokeStyle = '#edd8b699';
  x.lineWidth = 2;
  x.strokeRect(11, 11, 746, 490);
  x.strokeStyle = '#edd8b644';
  x.lineWidth = 1;
  x.strokeRect(18, 18, 732, 476);
  x.restore();
}

// Cozy warm midnight arcade parlor with subtle out-of-focus depth and warm brass sconces.
export function arcadeRoom(t) {
  const c = canvas(1000, 660);
  const x = c.getContext('2d');
  let seed = 91;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  x.fillStyle = '#382a26';
  x.fillRect(0, 0, 1000, 660);

  const timber = (l, y, w, h, horiz = false) => {
    const grad = x.createLinearGradient(l, y, horiz ? l : l + w, horiz ? y + h : y);
    grad.addColorStop(0, '#221a18');
    grad.addColorStop(0.06, '#846244');
    grad.addColorStop(0.14, '#654832');
    grad.addColorStop(0.7, '#453225');
    grad.addColorStop(0.95, '#2b2019');
    grad.addColorStop(1, '#846848');
    x.fillStyle = grad;
    x.fillRect(l, y, w, h);
    x.save();
    x.beginPath(); x.rect(l, y, w, h); x.clip();
    for (let i = 0; i < 80; i++) {
      const f = rnd();
      x.strokeStyle = rnd() > 0.5 ? '#24181326' : '#c598711c';
      x.lineWidth = 0.4 + rnd();
      x.beginPath();
      if (horiz) {
        x.moveTo(l, y + h * f);
        x.bezierCurveTo(l + w * 0.3, y + h * f - 4, l + w * 0.65, y + h * f + 4, l + w, y + h * f);
      } else {
        x.moveTo(l + w * f, y);
        x.bezierCurveTo(l + w * f - 3, y + h * 0.25, l + w * f + 5, y + h * 0.67, l + w * f, y + h);
      }
      x.stroke();
    }
    x.restore();
  };

  for (let col = -1; col <= 5; col++) {
    const a = col * 190 + 25;
    const g = x.createLinearGradient(0, 38, 0, 475);
    g.addColorStop(0, '#72604d');
    g.addColorStop(0.54, '#8b7255');
    g.addColorStop(1, '#523b2c');
    x.fillStyle = g;
    x.fillRect(a, 36, 165, 442);
    for (let j = 0; j < 2; j++) {
      const yy = 66 + j * 190;
      x.fillStyle = '#4c3a2c'; x.fillRect(a + 14, yy, 136, 156);
      x.fillStyle = '#9a7e5c'; x.fillRect(a + 18, yy + 3, 128, 148);
      x.fillStyle = j ? '#503b2b' : '#665641'; x.fillRect(a + 23, yy + 9, 118, 135);
    }
    timber(a - 15, 0, 20, 505);
  }
  timber(0, 0, 1000, 32, true);
  timber(0, 374, 1000, 28, true);
  for (let i = 0; i < 8; i++) {
    timber(i * 136 - 9, 403, 135, 200);
    x.fillStyle = '#30241d'; x.fillRect(i * 136 + 4, 423, 105, 110);
  }
  timber(0, 546, 1000, 27, true);
  x.fillStyle = '#312620'; x.fillRect(0, 573, 1000, 90);

  // Subtle theme accent wash on the parlor walls
  const wash = x.createRadialGradient(500, 260, 40, 500, 260, 520);
  wash.addColorStop(0, t[4] + '26');
  wash.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = wash;
  x.fillRect(0, 0, 1000, 660);

  // Warm brass wall sconces + bokeh glow
  for (const a of [88, 912]) {
    const light = x.createRadialGradient(a, 185, 6, a, 185, 175);
    light.addColorStop(0, '#ffd796cc');
    light.addColorStop(0.45, '#ffc67638');
    light.addColorStop(1, '#ffc06b00');
    x.fillStyle = light;
    x.fillRect(a - 175, 10, 350, 350);
    x.fillStyle = '#5c3d27'; x.fillRect(a - 5, 177, 10, 54);
    x.fillStyle = '#edd099';
    x.beginPath(); x.moveTo(a - 27, 186); x.lineTo(a - 17, 148); x.lineTo(a + 17, 148); x.lineTo(a + 27, 186); x.fill();
  }

  // Soft out-of-focus string light bokeh pearls across upper arcade ceiling
  for (let i = 0; i < 12; i++) {
    const bx = 40 + i * 84;
    const by = 48 + Math.sin(i * 0.9) * 18;
    const bg = x.createRadialGradient(bx, by, 2, bx, by, 24);
    bg.addColorStop(0, i % 3 === 0 ? t[4] + '99' : '#ffe8b8aa');
    bg.addColorStop(1, 'rgba(255,232,184,0)');
    x.fillStyle = bg;
    x.beginPath(); x.arc(bx, by, 24, 0, Math.PI * 2); x.fill();
  }

  const vign = x.createRadialGradient(500, 275, 80, 500, 310, 620);
  vign.addColorStop(0, 'rgba(28,19,16,0)');
  vign.addColorStop(1, 'rgba(18,13,20,0.72)');
  x.fillStyle = vign;
  x.fillRect(0, 0, 1000, 660);

  const out = canvas(1000, 660);
  const ctx = out.getContext('2d');
  ctx.filter = 'blur(3.6px)';
  ctx.drawImage(c, -6, -6, 1012, 672);
  return out;
}

// Bright blind-box boutique backdrop for light mode: pastel wall tinted by the machine accent,
// white arched display niches, warm light-wood floor and soft out-of-focus bokeh.
function mixHex(a, b, f) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - f) + ((pb >> s) & 255) * f);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
export function lightRoom(t, neutral = false) {
  const c = canvas(1000, 660);
  const x = c.getContext('2d');
  const accent = neutral ? '#e8e8ee' : t[4];
  const wall = x.createLinearGradient(0, 0, 0, 470);
  wall.addColorStop(0, neutral ? '#f7f7f9' : mixHex(accent, '#fffaf6', 0.80));
  wall.addColorStop(1, neutral ? '#eef0f4' : mixHex(accent, '#fff3ea', 0.90));
  x.fillStyle = wall;
  x.fillRect(0, 0, 1000, 470);
  // Arched display niches
  for (let i = 0; i < 6; i++) {
    const a = 22 + i * 166;
    x.fillStyle = mixHex(accent, '#ffffff', 0.93);
    x.beginPath();
    x.moveTo(a, 420);
    x.lineTo(a, 140);
    x.arc(a + 66, 140, 66, Math.PI, 0);
    x.lineTo(a + 132, 420);
    x.closePath();
    x.fill();
    x.strokeStyle = mixHex(accent, '#ffffff', 0.62);
    x.lineWidth = 3;
    x.stroke();
    for (const sy of [240, 340]) {
      x.fillStyle = '#ffffff';
      x.fillRect(a + 8, sy, 116, 9);
      x.fillStyle = mixHex(accent, '#ffffff', 0.55);
      // Soft rounded toy silhouettes on shelves
      for (let k = 0; k < 3; k++) {
        x.globalAlpha = 0.35;
        x.beginPath();
        x.ellipse(a + 32 + k * 34, sy - 18, 14, 18, 0, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = 1;
      }
    }
  }
  // Light oak floor
  const floor = x.createLinearGradient(0, 470, 0, 660);
  floor.addColorStop(0, '#f1dcc6');
  floor.addColorStop(1, '#e2c4a6');
  x.fillStyle = floor;
  x.fillRect(0, 470, 1000, 190);
  x.fillStyle = '#ffffffaa';
  x.fillRect(0, 466, 1000, 6);
  // Bokeh
  for (let i = 0; i < 14; i++) {
    const bx = 30 + i * 73, by = 60 + ((i * 53) % 90);
    const g = x.createRadialGradient(bx, by, 2, bx, by, 34);
    g.addColorStop(0, i % 3 ? '#ffffffcc' : accent + '88');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.beginPath(); x.arc(bx, by, 34, 0, Math.PI * 2); x.fill();
  }
  const out = canvas(1000, 660);
  const ctx = out.getContext('2d');
  ctx.filter = 'blur(4px)';
  ctx.drawImage(c, -6, -6, 1012, 672);
  return out;
}

export function contactMap() {
  const c = canvas(128, 128);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, 'rgba(38,26,34,0.74)');
  g.addColorStop(0.35, 'rgba(50,36,42,0.48)');
  g.addColorStop(0.72, 'rgba(58,44,46,0.16)');
  g.addColorStop(1, 'rgba(58,44,46,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
