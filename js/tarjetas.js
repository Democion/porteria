// Interacción de las tarjetas: girar, volver al tocar fuera y lista plegable de personas.
import { acciones } from './acciones.js';
import { $$, htmlADom, alEmitir, debounce } from './utiles.js';
import { toggleListaHtml } from './plantilla.js';

// Altura de la lista: cerrada = solo la primera persona; abierta = automática (se adapta si cambia el ancho)
function ajustarAltura(ul, abierta, animar = false) {
 const primero = ul.firstElementChild;
 if (!primero?.offsetHeight) return; // pestaña oculta: se recalcula al mostrarla
 const cerrada = primero.offsetHeight + parseFloat(getComputedStyle(primero).marginBottom);
 if (!animar) {
  ul.style.height = abierta ? 'auto' : cerrada + 'px';
  return;
 }
 ul.style.height = ul.offsetHeight + 'px'; // fija la altura actual para poder animar
 void ul.offsetHeight;
 ul.style.height = (abierta ? ul.scrollHeight : cerrada) + 'px';
 if (abierta) {
  ul.addEventListener('transitionend', () => {
   if (ul.classList.contains('abierta')) ul.style.height = 'auto';
  }, { once: true });
 }
}

function actualizarLista(ul, animar = false) {
 const extra = ul.querySelectorAll(':scope > li').length - 1;
 let btn = ul.nextElementSibling?.classList.contains('lista-toggle') ? ul.nextElementSibling : null;

 if (extra < 1) {
  btn?.remove();
  ul.classList.remove('abierta');
  ul.style.height = '';
  return;
 }

 if (!btn) {
  btn = htmlADom(toggleListaHtml());
  btn.addEventListener('click', () => {
   ul.classList.toggle('abierta');
   actualizarLista(ul, true);
  });
  ul.after(btn);
 }

 const abierta = ul.classList.contains('abierta');
 btn.textContent = abierta ? 'Ocultar' : extra === 1 ? 'Ver una persona más' : `Ver ${extra} personas más`;
 btn.classList.toggle('bi-chevron-up', abierta);
 btn.classList.toggle('bi-chevron-down', !abierta);
 btn.setAttribute('aria-expanded', abierta);
 ajustarAltura(ul, abierta, animar);
}

export const ajustarListas = raiz => $$('ul.lista-plegable', raiz).forEach(ul => actualizarLista(ul));

export function iniciarTarjetas() {
 acciones({
  tarjetaGiro: b => b.closest('.tarjeta').classList.add('giro'),
  tarjetaVolver: b => b.closest('.tarjeta').classList.remove('giro')
 });
 // Tocar fuera de una tarjeta girada la devuelve a su lugar
 document.addEventListener('pointerdown', e => {
  $$('.tarjeta.giro').forEach(t => { if (!t.contains(e.target)) t.classList.remove('giro'); });
 });
 alEmitir('tab', tab => ajustarListas(tab));
 // Al girar el teléfono o cambiar el tamaño de la ventana, las listas se miden de nuevo
 const remedir = debounce(() => ajustarListas(document), 150);
 addEventListener('resize', remedir);
 addEventListener('orientationchange', remedir);
}
