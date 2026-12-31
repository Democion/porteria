// Instalación como app y actualizaciones (service worker).
import { avisar } from './alertas.js';

export function iniciarPwa() {
 if (!('serviceWorker' in navigator)) return;
 navigator.serviceWorker.register('sw.js').then(reg => {
  reg.addEventListener('updatefound', () => {
   const nuevo = reg.installing;
   nuevo?.addEventListener('statechange', () => {
    if (nuevo.state === 'installed' && navigator.serviceWorker.controller) {
     avisar('Hay una versión nueva. Recarga la página para usarla.', 'casa');
    }
   });
  });
 }).catch(() => {});
}
