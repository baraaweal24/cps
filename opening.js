const opening = document.getElementById('opening');
const reducedOpeningMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function dismissOpening() {
  if (!opening.isConnected) return;
  opening.remove();
  document.querySelector('.workspace')?.removeAttribute('inert');
  document.querySelector('.custom-builder h1')?.focus({ preventScroll: true });
}
function startOpening() {
  if (!document.documentElement.classList.contains('setup-mode')) {
    opening.remove();
    return;
  }
  document.querySelector('.workspace')?.setAttribute('inert', '');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    opening.classList.add('intro-playing');
    setTimeout(() => {
      opening.classList.add('intro-leaving');
      setTimeout(dismissOpening, reducedOpeningMotion ? 250 : 700);
    }, 3200);
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startOpening, { once: true });
else startOpening();
window.addEventListener('keydown', event => {
  if (!document.documentElement.classList.contains('setup-mode')) return;
  if (event.target.closest?.('input, select, textarea, button')) return;
  if (['Space', 'KeyP', 'KeyR', 'ArrowRight'].includes(event.code)) event.stopImmediatePropagation();
});
let trafficSceneLoading;
function loadTrafficScene() {
  const loadScript = src => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.body.append(script);
  });
  trafficSceneLoading ??= loadScript('vendor/three.bundle.js?v=3')
    .then(() => loadScript('scene3d.js?v=8'))
    .catch(() => { trafficSceneLoading = undefined; });
  return trafficSceneLoading;
}
