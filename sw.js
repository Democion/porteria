importScripts('version.js'); // define self.VERSION_APP
const VERSION = 'porteria-' + self.VERSION_APP;

const ARCHIVOS = [
 './', 'index.html', 'manifest.json',
 'css/boton.css', 'css/estilos.css', 'css/tarjeta.css', 'css/tema.css', 'css/formulario.css', 'css/impresion.css',
 'version.js', 'css/iconos.css', 'fuentes/iconos.woff', 'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/icono-maskable-512.png', 'iconos/icono-apple-180.png',
 'js/lib/dayjs.min.js', 'js/lib/relativeTime.js', 'js/lib/es.js','js/acciones.js',
 'js/app.js','js/alertas.js', 'js/archivos.js','js/datos.js',
 'js/demo.js','js/datos-ejemplo.js', 'js/estado.js','js/eventos.js', 'js/fechas.js', 'js/impresion.js', 'js/items.js', 'js/movimientos.js','js/cabeceras.js',
 'js/navegacion.js', 'js/plantilla.js', 'js/pwa.js', 'js/render.js', 'js/respaldo.js', 'js/tarjetas.js',
 'js/tiempos.js', 'js/utiles.js', 'js/vistas.js', 'js/formulario.js', 'js/busqueda.js','js/reglamentos.js','js/tareas.js','js/editor.js','js/alertaTareas.js','js/selector.js','js/tema.js',
];

// Un archivo que falte no impide la instalación: se guarda cada uno por separado
self.addEventListener('install', e => {
 e.waitUntil(caches.open(VERSION)
  .then(c => Promise.all(ARCHIVOS.map(a => c.add(a).catch(() => {}))))
  .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
 e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
  .then(() => self.clients.claim()));
});

// Primero lo guardado en el teléfono; si no está, internet, y se guarda para la próxima vez
self.addEventListener('fetch', e => {
 if (e.request.method !== 'GET') return;
 e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
  if (res.ok && new URL(e.request.url).origin === location.origin) {
   const copia = res.clone();
   caches.open(VERSION).then(c => c.put(e.request, copia));
  }
  return res;
 })));
});
