// Resolution-proportional UI scaling. The interface is designed against a
// 1920×1080 baseline; the body is scaled by min(w/1920, h/1080) so every menu
// keeps the exact same proportions on 720p, 1440p, 4K and ultrawide.
//
// Scaling is done with transform: scale() + compensated body size rather than
// CSS zoom — transform coordinate semantics are identical in every Chromium/
// CEF version (zoom's treatment of fixed-position elements is not), so
// portal-positioned UI like dropdown menus lands exactly where measured.
// The factor is mirrored into --ui-scale so CSS can compensate viewport units
// (which resolve pre-transform) and JS can convert visual → layout pixels.
const BASE_W = 1920;
const BASE_H = 1080;

export function getUiScale() {
  const v = parseFloat(document.documentElement.style.getPropertyValue('--ui-scale'));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

export function initUiScale() {
  const apply = () => {
    const scale = Math.max(0.5, Math.min(window.innerWidth / BASE_W, window.innerHeight / BASE_H));
    document.documentElement.style.setProperty('--ui-scale', String(scale));
    const b = document.body.style;
    b.transformOrigin = '0 0';
    b.transform = `scale(${scale})`;
    b.width = `${100 / scale}%`;
    b.height = `${100 / scale}%`;
  };
  apply();
  window.addEventListener('resize', apply);
}
