// AI Plush Creator Workshop (UGC): converts a player's natural-language prompt into a structured
// 3D Plush DNA using either an OpenAI-compatible LLM API (configured in /admin.html) or an instant
// built-in semantic parser, renders a live 3D preview & portrait, and saves caught creations.
import * as T from './vendor/three.module.min.js';
import { stuffedToy } from './plush.js';
import { studio } from './cabinet-art.js';

const UGC_KEY = 'plush-after-hours:ugc:v1';

const KINDS = [
  ['猫|喵|cat|kitty', 'cat', '#f4a97a', '#fff0e0', '喵'],
  ['狗|犬|柴|边牧|dog|pup', 'dog', '#e09d67', '#fce6cc', '汪'],
  ['兔|bunny|rabbit', 'rabbit', '#d9b5f2', '#ffe0ef', '兔'],
  ['熊|熊猫|bear|panda', 'bear', '#a67b5b', '#f2dfc8', '熊'],
  ['狐|fox', 'fox', '#ef9c66', '#fff2d9', '狐'],
  ['龙|dragon|dino', 'dragon', '#6d67a8', '#c8bef2', '龙'],
  ['企鹅|penguin', 'penguin', '#5a729c', '#eef0f5', '鹅'],
  ['羊|绵羊|sheep|lamb', 'lamb', '#f7efe6', '#f5b8ca', '羊'],
  ['牛|犊|calf|cow', 'calf', '#f7f3ee', '#3b3236', '牛'],
  ['仓鼠|鼠|hamster', 'hamster', '#e8b36d', '#fff0d6', '鼠'],
  ['鲸|海豚|whale|narwhal', 'whale', '#6dc7d9', '#dcf5f2', '鲸'],
  ['水獭|otter', 'otter', '#d6b696', '#fce0d4', '獭'],
  ['海龟|龟|turtle', 'turtle', '#70cfc4', '#c98e55', '龟'],
  ['小鸡|鸭|啾|chick|duck', 'sunchick', '#ffd45e', '#7cc4f0', '啾'],
  ['蛙|frog', 'frog', '#8ec779', '#ffe8a8', '蛙'],
  ['刺猬|hedgehog', 'hedgehog', '#d6ae7a', '#967556', '猬'],
  ['关羽|武圣', 'guanyu', '#e28479', '#2f7a55', '将'],
  ['诸葛|军师|孔明', 'zhuge', '#fae0c8', '#5c7da3', '仙'],
  ['吕布|战神', 'lubu', '#f7dac2', '#c9343e', '将'],
  ['女侠|女将|仙子|公主|girl', 'husanniang', '#fde2d2', '#e05a74', '侠'],
  ['侠|武士|将军|古风|大侠', 'zhaoyun', '#fae2cc', '#5c8ec9', '侠'],
  ['少年|男孩|人|打工人|boy|kid', 'sunboy', '#ffd9bf', '#7cc4f0', '宝'],
];

const COLORS = [
  ['粉|樱|桃|pink', '#f4a9bc', '#ffe6ee'],
  ['橘|橙|orange', '#f29f58', '#fff0d6'],
  ['白|雪|奶|white|cream', '#f7f2eb', '#f2c6cf'],
  ['黑|夜|玄|black|dark', '#38343f', '#e8dcc8'],
  ['金|黄|日|gold|yellow', '#f5c254', '#fff3cf'],
  ['紫|星|芋|purple|lilac', '#b69ae8', '#f2d9f7'],
  ['蓝|海|空|blue|sky', '#72b6e8', '#e3f2fd'],
  ['青|薄荷|绿|green|mint', '#7ec9a4', '#e8f7ee'],
  ['红|赤|绯|草莓|red', '#df5a62', '#ffe3d8'],
  ['棕|咖|焦糖|茶|brown', '#b07d56', '#f5e1c8'],
];

const hexOk = (s, fb) => (typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.trim()) ? s.trim() : fb);

export function sanitizeDNA(raw = {}, prompt = '') {
  let baseKind = 'cat', defCol = '#f4a9bc', defTrim = '#ffe8f0', suffix = '宝';
  for (const [re, k, c1, c2, sf] of KINDS) {
    if (new RegExp(re, 'i').test(prompt)) {
      baseKind = k; defCol = c1; defTrim = c2; suffix = sf; break;
    }
  }
  for (const [re, c1, c2] of COLORS) {
    if (new RegExp(re, 'i').test(prompt)) {
      defCol = c1; defTrim = c2; break;
    }
  }
  const allowedKinds = new Set(KINDS.map((r) => r[1]).concat(['bat', 'wizard', 'axolotl', 'octopus', 'star', 'mushroom', 'seal', 'donut', 'cupcake', 'sheep', 'lion', 'alien', 'panda', 'rocket', 'glider', 'collie', 'crab']));
  const kind = allowedKinds.has(raw.kind) ? raw.kind : baseKind;

  const hat = ['crown', 'wizard', 'halo', 'flower', 'none'].includes(raw.hat)
    ? raw.hat
    : /皇冠|王冠|帝|王|crown/i.test(prompt) ? 'crown'
    : /巫师|魔法|帽|wizard|hat/i.test(prompt) ? 'wizard'
    : /光环|天使|神|仙|halo/i.test(prompt) ? 'halo'
    : /花|簪|flower/i.test(prompt) ? 'flower' : 'none';

  const outfit = ['polo', 'cape', 'scarf', 'bow', 'none'].includes(raw.outfit)
    ? raw.outfit
    : /polo|衬衫|工牌|T恤/i.test(prompt) ? 'polo'
    : /披风|斗篷|大衣|cape/i.test(prompt) ? 'cape'
    : /围巾|scarf/i.test(prompt) ? 'scarf'
    : /蝴蝶结|领结|bow/i.test(prompt) ? 'bow' : 'cape';

  const prop = ['boba', 'coffee', 'star', 'sword', 'controller', 'none'].includes(raw.prop)
    ? raw.prop
    : /奶茶|珍珠|boba|tea/i.test(prompt) ? 'boba'
    : /咖啡|美式|拿铁|coffee/i.test(prompt) ? 'coffee'
    : /剑|刀|武器|枪|sword/i.test(prompt) ? 'sword'
    : /手柄|游戏|科技|电竞|game/i.test(prompt) ? 'controller'
    : /星|魔法棒|仙女棒|star/i.test(prompt) ? 'star' : 'star';

  const eyeStyle = ['glossy', 'happy', 'sleepy'].includes(raw.eyeStyle)
    ? raw.eyeStyle
    : /睡|困|懒|sleep/i.test(prompt) ? 'sleepy'
    : /笑|开心|眯眼|温柔|happy/i.test(prompt) ? 'happy' : 'glossy';

  const mouthStyle = ['cat', 'fangs', 'open', 'smile'].includes(raw.mouthStyle)
    ? raw.mouthStyle
    : /傲娇|坏笑|虎牙|魔丸|整蛊|fang/i.test(prompt) ? 'fangs'
    : /大笑|吃货|开心|open/i.test(prompt) ? 'open' : 'cat';

  const cleanPrompt = prompt.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '').slice(0, 6);
  const zh = (typeof raw.zh === 'string' && raw.zh.trim() ? raw.zh.trim() : (cleanPrompt ? cleanPrompt.slice(0, 4) + suffix : '星愿绒' + suffix)).slice(0, 10);
  const en = (typeof raw.en === 'string' && raw.en.trim() ? raw.en.trim() : 'Custom Plush').slice(0, 22);
  const bio = (typeof raw.bio === 'string' && raw.bio.trim() ? raw.bio.trim() : (prompt.trim() || '由玩家在「一起抓娃娃」造娃工坊亲手诞生的独一无二毛绒角色。')).slice(0, 80);

  const id = raw.id || 'ugc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  return {
    id,
    cacheKey: id,
    zh,
    en,
    kind,
    color: hexOk(raw.color, defCol),
    trim: hexOk(raw.trim, defTrim),
    level: Number.isInteger(raw.level) && raw.level >= 0 && raw.level <= 3 ? raw.level : 2,
    ip: true,
    ugc: true,
    bio,
    custom: {
      hat,
      outfit,
      outfitColor: hexOk(raw.outfitColor, defTrim),
      prop,
      eyeStyle,
      mouthStyle,
    },
  };
}

// Call configured OpenAI-compatible LLM API if available; gracefully fall back to instant local parser.
export async function generatePlushFromPrompt(prompt, cfg = {}) {
  const text = (prompt || '').trim();
  if (!text) throw new Error('Empty prompt');

  if (cfg.ugcEndpoint) {
    try {
      const headers = { 'content-type': 'application/json' };
      if (cfg.ugcApiKey) headers.authorization = 'Bearer ' + cfg.ugcApiKey;
      const sys = [
        'You are a chibi 3D plush toy designer for a boutique claw machine game.',
        'Convert the user concept into ONLY a compact JSON object (no markdown fences) with keys:',
        '{"zh":"<=6 Chinese chars cute name","en":"<=18 chars English name",',
        '"kind":"one of cat|dog|rabbit|bear|fox|dragon|penguin|lamb|calf|hamster|whale|otter|turtle|sunchick|frog|hedgehog|sunboy|guanyu|zhuge|lubu|husanniang|zhaoyun",',
        '"color":"#RRGGBB main plush hex","trim":"#RRGGBB secondary hex","outfitColor":"#RRGGBB accent hex",',
        '"hat":"crown|wizard|halo|flower|none","outfit":"polo|cape|scarf|bow|none",',
        '"prop":"boba|coffee|star|sword|controller|none","eyeStyle":"glossy|happy|sleepy","mouthStyle":"cat|fangs|open|smile",',
        '"level":2,"bio":"<=45 Chinese chars charming backstory"}',
      ].join(' ');
      const res = await fetch(cfg.ugcEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: cfg.ugcModel || 'gpt-4o-mini',
          temperature: 0.8,
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: text },
          ],
        }),
      });
      if (res.ok) {
        const body = await res.json();
        const rawTxt = body?.choices?.[0]?.message?.content || '';
        const match = rawTxt.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          const dna = sanitizeDNA(parsed, text);
          dna.source = 'llm';
          return dna;
        }
      }
    } catch {
      // Fall through cleanly to local semantic synthesis
    }
  }
  const dna = sanitizeDNA({}, text);
  dna.source = 'local';
  return dna;
}

// Render a 256x256 transparent portrait dataURL from the 3D plush DNA so cards, badges & share polaroids work seamlessly!
let snapRenderer, snapScene, snapCam;
export function renderPlushPortrait(dna) {
  try {
    if (!snapRenderer) {
      snapRenderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      snapRenderer.setSize(256, 256);
      snapRenderer.setPixelRatio(1);
      snapRenderer.toneMapping = T.ACESFilmicToneMapping;
      snapRenderer.toneMappingExposure = 1.14;
      snapRenderer.setClearColor(0, 0);
      snapScene = new T.Scene();
      snapScene.environment = studio(snapRenderer);
      snapScene.environmentIntensity = 0.92;
      snapScene.add(new T.HemisphereLight(0xfff5e8, 0x7d6c7e, 1.2));
      const key = new T.DirectionalLight(0xffeed9, 2.4);
      key.position.set(-1.6, 2.5, 3.0);
      snapScene.add(key);
      const rim = new T.DirectionalLight(0xffe7c2, 1.6);
      rim.position.set(2.4, 1.7, -2.1);
      snapScene.add(rim);
      snapCam = new T.PerspectiveCamera(26, 1, 0.1, 20);
    }
    const o = stuffedToy(dna);
    o.rotation.y = -0.26;
    o.rotation.x = 0.05;
    snapScene.add(o);
    const box = new T.Box3().setFromObject(o);
    const c = box.getCenter(new T.Vector3());
    const sz = box.getSize(new T.Vector3());
    const dist = (Math.max(sz.x, sz.y) * 1.08) / (2 * Math.tan(T.MathUtils.degToRad(13)));
    snapCam.position.set(c.x + dist * 0.14, c.y + dist * 0.15, c.z + dist);
    snapCam.lookAt(c);
    snapRenderer.render(snapScene, snapCam);
    const url = snapRenderer.domElement.toDataURL('image/png');
    snapScene.remove(o);
    return url;
  } catch {
    return './art/0.webp';
  }
}

export function loadUgcList(storage) {
  try {
    const list = JSON.parse((storage ?? globalThis.localStorage)?.getItem(UGC_KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.slice(0, 36).map((item) => ({
      ...sanitizeDNA(item, item.bio || ''),
      id: item.id,
      cacheKey: item.id,
      count: Math.max(0, item.count | 0),
      image: typeof item.image === 'string' && item.image.startsWith('data:image/') ? item.image : './art/0.webp',
    }));
  } catch {
    return [];
  }
}

export function saveUgcList(list, storage) {
  try {
    (storage ?? globalThis.localStorage)?.setItem(UGC_KEY, JSON.stringify(list.slice(0, 36)));
    return true;
  } catch {
    return false;
  }
}
