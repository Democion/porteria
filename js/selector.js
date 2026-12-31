// Desplegable con buscador para listas largas (residentes, personal…). El HTML está en plantilla.js.
// Campo de formulario: { n, t, tipo: 'buscar', p: 'Sin indicar', op: [...] }
// op acepta [valor, texto], y grupos { grupo: 'Residentes', op: [...] }, igual que un select.
import { $, $$, clave, planas, htmlADom } from './utiles.js';
import { selectorPanelHtml, selectorListaHtml } from './plantilla.js';

// Se llama una vez por formulario (formulario.js): crea la ventanita de búsqueda y la comparte entre los campos
export function activarSelectores(d, campos) {
 const defs = Object.fromEntries(campos.filter(c => c.tipo === 'buscar').map(c => [c.n, c]));
 if (!Object.keys(defs).length) return;

 const panel = htmlADom(selectorPanelHtml());
 d.append(panel);
 const lista = $('.selector-lista', panel), buscador = $('.selector-buscar', panel);
 let actual = null; // nombre del campo que se está eligiendo

 const cerrar = () => { panel.hidden = true; actual = null; d.style.minHeight = ''; };

 function abrir(n) {
  const c = defs[n], valor = $(`input[name="${n}"]`, d).value;
  lista.innerHTML = selectorListaHtml(c, valor);
  actual = n;
  $('.selector-titulo', panel).textContent = c.t;
  buscador.value = '';
  d.style.minHeight = 'min(80dvh, 34rem)';
  panel.hidden = false;
  buscador.focus();
 }

 // Todas las palabras escritas deben estar en la opción (sin importar tildes ni mayúsculas): «301 barb»
 function filtrar() {
  const palabras = clave(buscador.value).split(/\s+/).filter(Boolean);
  $$('.selector-opcion', lista).forEach(b => {
   b.hidden = b.classList.contains('selector-vacio') ? palabras.length > 0 : !palabras.every(w => b.dataset.k.includes(w));
  });
  $$('.selector-seccion', lista).forEach(s => { s.hidden = !$$('.selector-opcion', s).some(b => !b.hidden); });
 }

 function elegir(valor) {
  const c = defs[actual], oculto = $(`input[name="${actual}"]`, d);
  oculto.value = valor;
  $(`[data-buscar="${actual}"]`, d).textContent = valor ? planas(c.op).find(([v]) => v === valor)?.[1] : (c.p || 'Elegir');
  oculto.dispatchEvent(new Event('change', { bubbles: true }));
  cerrar();
 }

 d.addEventListener('click', e => {
  const boton = e.target.closest('.selector-boton');
  if (boton) return abrir(boton.dataset.buscar);
  if (e.target.closest('[data-selector-cerrar]')) return cerrar();
  const o = e.target.closest('.selector-opcion');
  if (o) elegir(o.dataset.valor);
 });
 buscador.addEventListener('input', filtrar);
 buscador.addEventListener('keydown', e => { // Enter elige la primera que coincide
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const primera = $$('.selector-opcion', lista).find(b => !b.hidden && !b.classList.contains('selector-vacio'));
  if (primera) elegir(primera.dataset.valor);
 });
 d.addEventListener('cancel', e => { if (!panel.hidden) { e.preventDefault(); cerrar(); } }); // Esc cierra solo la búsqueda
}
