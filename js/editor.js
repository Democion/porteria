// Editor de texto enriquecido: un solo módulo para todos los formularios y tarjetas.
// Guarda HTML limpio (solo etiquetas permitidas). Para mostrarlo en una tarjeta: contenido(texto) (utiles.js).
// El HTML del editor (barra, campo, menús) está en plantilla.js.
import * as D from './datos.js';
import { $, $$, clave, limpiar } from './utiles.js';
import { notaHtml, menuReglamentosHtml, TABLA_EDITOR, CELDA_VACIA } from './plantilla.js';

const estaVacio = html => {
 const d = document.createElement('div');
 d.innerHTML = html;
 return !d.textContent.trim() && !d.querySelector('table, a');
};

export const leerEditor = (raiz, n) => {
 const html = limpiar($(`[data-editor="${n}"] .editor-area`, raiz).innerHTML).replace(/(<p><br><\/p>)+$/, '');
 return estaVacio(html) ? '' : html;
};

// --- Selección y herramientas ---
const rangos = new WeakMap(); // editor → última selección (para el enlace)

const dentro = ed => { const s = getSelection(); return s.rangeCount > 0 && ed.contains(s.anchorNode); };

function enfocar(ed) {
 if (dentro(ed)) return;
 ed.focus();
 if (dentro(ed)) return;
 const r = document.createRange();
 r.selectNodeContents(ed);
 r.collapse(false);
 getSelection().removeAllRanges();
 getSelection().addRange(r);
}

const ancestro = (ed, css) => {
 const n = getSelection().anchorNode, el = n?.nodeType === 1 ? n : n?.parentElement;
 const a = el?.closest(css);
 return a && ed.contains(a) ? a : null;
};

function cursorAlFinal(el) {
 const r = document.createRange();
 r.selectNodeContents(el);
 if (el.childNodes.length === 1 && el.firstChild.nodeName === 'BR') r.collapse(true); else r.collapse(false);
 getSelection().removeAllRanges();
 getSelection().addRange(r);
}

function ponerCursor(el) {
 const r = document.createRange();
 r.selectNodeContents(el);
 getSelection().removeAllRanges();
 getSelection().addRange(r);
}

const marcarVacio = ed => ed.classList.toggle('vacio', estaVacio(ed.innerHTML));
const marcarVacios = raiz => $$('.editor-area', raiz).forEach(marcarVacio);

function menu(ed, html) {
 const m = $('.editor-menu', ed.closest('.editor'));
 m.hidden = !html;
 m.innerHTML = html || '';
}

const aviso = (ed, texto) => { menu(ed, notaHtml(texto)); setTimeout(() => menu(ed, ''), 2500); };

// Listas hechas con el DOM (execCommand las deja mal anidadas): tipo '1' = números, 'a' = letras, 'ul' = viñetas
function lista(ed, tipo) {
 const crear = () => {
  const l = document.createElement(tipo === 'ul' ? 'ul' : 'ol');
  if (tipo === 'a') l.setAttribute('type', 'a');
  return l;
 };
 const li = ancestro(ed, 'li');
 if (li) {
  const l = li.parentElement;
  const igual = tipo === 'ul' ? l.tagName === 'UL' : l.tagName === 'OL' && (l.getAttribute('type') || '1') === tipo;
  if (!igual) { const n = crear(); n.append(...l.childNodes); l.replaceWith(n); return cursorAlFinal(li); } // cambia el tipo de lista
  const parrafos = [...l.children].map(i => { const p = document.createElement('p'); p.innerHTML = i.innerHTML || '<br>'; return p; });
  const pos = [...l.children].indexOf(li);
  l.replaceWith(...parrafos); // vuelve a párrafos
  return cursorAlFinal(parrafos[pos]);
 }
 const r = getSelection().getRangeAt(0);
 const bloques = [...ed.children].filter(n => n.tagName === 'P' && r.intersectsNode(n));
 if (!bloques.length) return aviso(ed, 'Pon el cursor en un párrafo');
 const l = crear();
 bloques[0].before(l);
 for (const b of bloques) {
  const item = document.createElement('li');
  item.innerHTML = b.innerHTML;
  l.append(item);
  b.remove();
 }
 cursorAlFinal(l.lastElementChild);
}

const HERR = {
 negrita: () => document.execCommand('bold'),
 cursiva: () => document.execCommand('italic'),
 vinetas: ed => lista(ed, 'ul'),
 num: ed => lista(ed, '1'),
 letras: ed => lista(ed, 'a'),
 tabla: ed => {
  let bloque = getSelection().anchorNode;
  while (bloque && bloque.parentNode !== ed) bloque = bloque.parentNode;
  const tabla = document.createElement('table');
  tabla.innerHTML = TABLA_EDITOR;
  const resto = document.createElement('p');
  resto.innerHTML = '<br>';
  if (!bloque) ed.append(tabla, resto);
  else if (bloque.tagName === 'P' && !bloque.textContent.trim()) bloque.replaceWith(tabla, resto); // párrafo vacío: se reemplaza
  else bloque.after(tabla, resto);
  ponerCursor(tabla.querySelector('th'));
 },
 fila: ed => {
  const tr = ancestro(ed, 'tr');
  if (!tr) return aviso(ed, 'Pon el cursor dentro de una tabla');
  const nueva = document.createElement('tr');
  nueva.innerHTML = CELDA_VACIA.repeat(tr.cells.length);
  if (tr.parentElement.tagName === 'THEAD') (tr.closest('table').tBodies[0] ?? tr.parentElement).prepend(nueva);
  else tr.after(nueva);
 },
 col: ed => {
  const celda = ancestro(ed, 'td, th');
  if (!celda) return aviso(ed, 'Pon el cursor dentro de una tabla');
  const i = celda.cellIndex;
  for (const fila of celda.closest('table').rows) {
   const encabezado = fila.parentElement.tagName === 'THEAD';
   const nueva = document.createElement(encabezado ? 'th' : 'td');
   nueva.innerHTML = encabezado ? 'Columna' : '<br>';
   fila.cells[i] ? fila.cells[i].after(nueva) : fila.append(nueva);
  }
 },
 quitarTabla: ed => (ancestro(ed, 'table') ?? { remove: () => aviso(ed, 'Pon el cursor dentro de una tabla') }).remove(),
 reglamento: ed => {
  const s = getSelection();
  if (s.rangeCount) rangos.set(ed, s.getRangeAt(0).cloneRange());
  menu(ed, menuReglamentosHtml(D.todos('reglamentos')));
 }
};

function insertarEnlace(ed, id) {
 const r = D.obtener('reglamentos', id);
 if (!r) return menu(ed, '');
 ed.focus();
 const guardado = rangos.get(ed);
 if (guardado) { getSelection().removeAllRanges(); getSelection().addRange(guardado); }
 const rango = getSelection().getRangeAt(0);
 const elegido = rango.toString().trim();
 const a = document.createElement('a');
 a.setAttribute('data-accion', 'verReglamento');
 a.setAttribute('data-id', id);
 a.className = 'enlace-reglamento';
 a.textContent = elegido || r.titulo;
 const espacio = document.createTextNode('\u00A0');
 rango.deleteContents();
 rango.insertNode(espacio);
 rango.insertNode(a);
 rango.setStartAfter(espacio);
 rango.collapse(true);
 getSelection().removeAllRanges();
 getSelection().addRange(rango);
 menu(ed, '');
}

// Se llama una vez por formulario (formulario.js); los eventos se delegan en la ventana
export function activarEditores(raiz) {
 
 try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* sin soporte */ }
  marcarVacios(raiz);
 new MutationObserver(() => marcarVacios(raiz)).observe(raiz, { childList: true, subtree: true }); // filas nuevas

 // Los botones no le quitan el foco ni la selección al texto
 raiz.addEventListener('pointerdown', e => { if (e.target.closest('.editor-barra, .editor-menu') && !e.target.matches('input')) e.preventDefault(); });

 raiz.addEventListener('click', e => {
  const herr = e.target.closest('[data-herr]');
  const regl = e.target.closest('[data-regl]');
  const ed = (herr || regl)?.closest('.editor')?.querySelector('.editor-area');
  if (!ed) return;
  if (regl) return insertarEnlace(ed, regl.dataset.regl);
  menu(ed, '');
  enfocar(ed);
  HERR[herr.dataset.herr]?.(ed);
  marcarVacio(ed);
 });

 raiz.addEventListener('input', e => {
  if (e.target.matches('.editor-area')) marcarVacio(e.target);
  if (e.target.matches('.editor-buscar')) { // filtra la lista de reglamentos
   const palabras = clave(e.target.value).split(/\s+/).filter(Boolean);
   $$('.editor-opcion', e.target.closest('.editor-menu')).forEach(b => { b.hidden = !palabras.every(w => b.dataset.k.includes(w)); });
  }
 });
 
 raiz.addEventListener('keydown', e => { // Enter en la búsqueda no guarda el formulario: elige el primero que coincide
  if (e.key !== 'Enter' || !e.target.matches('.editor-buscar')) return;
  e.preventDefault();
  $$('.editor-opcion', e.target.closest('.editor-menu')).find(b => !b.hidden)?.click();
 });

 // Al pegar: solo entra lo permitido (se pierden colores, fuentes, etc.)
 raiz.addEventListener('paste', e => {
  if (!e.target.closest('.editor-area')) return;
  e.preventDefault();
  const html = e.clipboardData.getData('text/html');
  if (html) document.execCommand('insertHTML', false, limpiar(html));
  else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
 });
}
