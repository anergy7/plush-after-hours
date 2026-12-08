// Configurable arcade operator parameters & AI workshop API settings.
// In production, operators can either deploy `arcade-config.json` alongside `index.html`
// or tune live on this device via `/admin.html` (stored in localStorage).

const ADMIN_KEY = 'plush-after-hours:admin:v1';

export const PRESETS = {
  arcade: {
    clawPower: 0.72,      // Base solenoid grip power (0.40 - 1.30). Lower = harder to hold heavy plushies.
    sweetSpot: 0.84,      // Aim alignment radius multiplier (0.50 - 1.30).
    carryShake: 0.30,     // Probability factor of slipping during gantry carry bump on non-perfect grips (0 - 0.80).
    tapJitter: 0.065,     // Parallax offset (meters) when tapping a plush, encouraging D-pad fine-tuning (0 - 0.16).
    rarityWeight: 0.10,   // Extra slip/weight difficulty per rarity tier (0 - 0.25).
    pityCycle: 6,         // Consecutive misses before triggering 1 full-voltage strong claw (0 = off, max 25).
    luckStep: 0.042,      // Grip bonus per consecutive miss shown on the luck meter (0 - 0.10).
    shinyRate: 0.07,      // Shiny plush spawn probability (0 - 0.35).
    initialCoins: 20,
    dailyGiftBase: 5,
    refillCoins: 10,
  },
  casual: {
    clawPower: 0.94,
    sweetSpot: 1.0,
    carryShake: 0.12,
    tapJitter: 0.03,
    rarityWeight: 0.07,
    pityCycle: 4,
    luckStep: 0.055,
    shinyRate: 0.10,
    initialCoins: 25,
    dailyGiftBase: 6,
    refillCoins: 12,
  },
  hardcore: {
    clawPower: 0.56,
    sweetSpot: 0.72,
    carryShake: 0.46,
    tapJitter: 0.095,
    rarityWeight: 0.14,
    pityCycle: 10,
    luckStep: 0.025,
    shinyRate: 0.05,
    initialCoins: 15,
    dailyGiftBase: 5,
    refillCoins: 8,
  },
};

export const DEFAULT_CONFIG = {
  ...PRESETS.arcade,
  ugcEndpoint: '',        // Optional OpenAI-compatible /v1/chat/completions proxy or endpoint
  ugcModel: 'gpt-4o-mini',
  ugcApiKey: '',          // Optional local testing key (production should use a keyless backend proxy)
};

// Fixed tournament physics for shared ?challenge=1 friend links so boards stay deterministic.
export const TOURNAMENT_CONFIG = {
  clawPower: 1.0,
  sweetSpot: 1.0,
  carryShake: 0,
  tapJitter: 0,
  rarityWeight: 0.075,
  pityCycle: 0,
  luckStep: 0,
  shinyRate: 0,
};

const clampNum = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

export function sanitizeConfig(raw = {}) {
  const d = DEFAULT_CONFIG;
  return {
    clawPower: clampNum(raw.clawPower, 0.4, 1.3, d.clawPower),
    sweetSpot: clampNum(raw.sweetSpot, 0.5, 1.3, d.sweetSpot),
    carryShake: clampNum(raw.carryShake, 0, 0.8, d.carryShake),
    tapJitter: clampNum(raw.tapJitter, 0, 0.16, d.tapJitter),
    rarityWeight: clampNum(raw.rarityWeight, 0, 0.25, d.rarityWeight),
    pityCycle: Math.round(clampNum(raw.pityCycle, 0, 25, d.pityCycle)),
    luckStep: clampNum(raw.luckStep, 0, 0.1, d.luckStep),
    shinyRate: clampNum(raw.shinyRate, 0, 0.35, d.shinyRate),
    initialCoins: Math.round(clampNum(raw.initialCoins, 1, 999, d.initialCoins)),
    dailyGiftBase: Math.round(clampNum(raw.dailyGiftBase, 1, 100, d.dailyGiftBase)),
    refillCoins: Math.round(clampNum(raw.refillCoins, 1, 100, d.refillCoins)),
    ugcEndpoint: typeof raw.ugcEndpoint === 'string' ? raw.ugcEndpoint.trim().slice(0, 300) : '',
    ugcModel: typeof raw.ugcModel === 'string' && raw.ugcModel.trim() ? raw.ugcModel.trim().slice(0, 80) : d.ugcModel,
    ugcApiKey: typeof raw.ugcApiKey === 'string' ? raw.ugcApiKey.trim().slice(0, 300) : '',
  };
}

export function loadConfig(storage) {
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage)?.getItem(ADMIN_KEY) ?? 'null');
    return raw && typeof raw === 'object' ? sanitizeConfig(raw) : { ...DEFAULT_CONFIG };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(cfg, storage) {
  const clean = sanitizeConfig(cfg);
  try {
    (storage ?? globalThis.localStorage)?.setItem(ADMIN_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return clean;
  }
}

export function resetConfig(storage) {
  try {
    (storage ?? globalThis.localStorage)?.removeItem(ADMIN_KEY);
  } catch {}
  return { ...DEFAULT_CONFIG };
}

// Estimate average catch rate across typical player aim scatter + pity cycle for the admin dashboard.
export function estimateCatchRate(cfg) {
  const c = sanitizeConfig(cfg);
  // Base single-claw probability for a casual tap-and-drop vs careful D-pad aim
  const aimFactor = Math.max(0.08, Math.min(0.95, (c.clawPower - 0.36) * 0.92 * c.sweetSpot - c.tapJitter * 1.4 - c.rarityWeight * 0.8));
  const holdAfterCarry = aimFactor * (1 - c.carryShake * 0.62);
  const singleCasual = Math.max(0.04, Math.min(0.92, holdAfterCarry));
  const singlePrecise = Math.max(0.08, Math.min(0.96, Math.min(0.95, (c.clawPower - 0.28) * 1.04 * c.sweetSpot) * (1 - c.carryShake * 0.35)));
  // Blend with luck & pity floor
  let blended = singleCasual * 0.65 + singlePrecise * 0.35 + c.luckStep * 1.35;
  if (c.pityCycle > 0) {
    const floor = 1 / c.pityCycle;
    blended = Math.max(floor, 1 - Math.pow(1 - blended, 1.08));
  }
  const overall = Math.max(0.05, Math.min(0.95, blended));
  return {
    casualPct: Math.round(singleCasual * 100),
    precisePct: Math.round(singlePrecise * 100),
    overallPct: Math.round(overall * 100),
    avgClaws: +(1 / overall).toFixed(1),
  };
}
