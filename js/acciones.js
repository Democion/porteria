// Cada módulo registra aquí las acciones de sus botones [data-accion="nombre"].
// Un solo oyente de clics las despacha, así los módulos no dependen unos de otros.

const mapa = new Map();

export const acciones = obj => Object.entries(obj).forEach(([nombre, fn]) => mapa.set(nombre, fn));

document.addEventListener('click', e => {
 const el = e.target.closest('[data-accion]');
 if (el && !el.disabled) mapa.get(el.dataset.accion)?.(el, e);
});
