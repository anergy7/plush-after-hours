// Optional, cookieless analytics. Off unless arcade-config.json contains an "analytics" block, e.g.
//   {"analytics":{"provider":"plausible","domain":"claw.example.com"}}
//   {"analytics":{"provider":"umami","host":"https://cloud.umami.is","website":"<website-id>"}}
//   {"analytics":{"provider":"endpoint","url":"https://example.com/collect"}}
//   {"analytics":{"provider":"cloudflare","token":"<beacon-token>"}}   (page views only)
// Events never include personal data: only event name, language, machine/plush ids and outcome flags.

let cfg = null;
const queue = [];

export function initAnalytics(raw) {
  if (!raw || typeof raw !== 'object' || cfg) return;
  const provider = String(raw.provider || '');
  if (!['plausible', 'umami', 'endpoint', 'cloudflare'].includes(provider)) return;
  cfg = { ...raw, provider };
  if (provider === 'cloudflare' && raw.token) {
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.dataset.cfBeacon = JSON.stringify({ token: String(raw.token) });
    document.head.append(s);
  }
  while (queue.length) send(...queue.shift());
}

function clean(props) {
  const out = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (['string', 'number', 'boolean'].includes(typeof v)) out[k] = typeof v === 'string' ? v.slice(0, 64) : v;
  }
  return out;
}

function post(url, body) {
  const json = JSON.stringify(body);
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([json], { type: 'application/json' }))) return;
  } catch {}
  fetch(url, { method: 'POST', body: json, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
}

function send(name, props) {
  const url = location.origin + location.pathname;
  if (cfg.provider === 'plausible' && cfg.domain) {
    post((cfg.host || 'https://plausible.io') + '/api/event', { name, url, domain: cfg.domain, props });
  } else if (cfg.provider === 'umami' && cfg.host && cfg.website) {
    post(cfg.host.replace(/\/$/, '') + '/api/send', {
      type: 'event',
      payload: { website: cfg.website, hostname: location.hostname, url: location.pathname, language: navigator.language, name, data: props },
    });
  } else if (cfg.provider === 'endpoint' && cfg.url) {
    post(cfg.url, { name, props, url, t: Date.now() });
  }
}

export function track(name, props = {}) {
  const p = clean(props);
  if (!cfg) {
    if (queue.length < 40) queue.push([name, p]);
    return;
  }
  if (cfg.provider === 'cloudflare') return;
  send(name, p);
}
