// Funciones reutilizables. Aquí no hay HTML: solo utilidades pequeñas que usan los demás módulos.

// --- Texto ---
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const soloNum = s => String(s ?? '').replace(/\D/g, '');

// Minúsculas y sin tildes, para comparar y ordenar
export const clave = s => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ABC-123 → ABC123
export const patenteLimpia = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ABCD123 → ABCD  123 (solo para mostrar; la búsqueda sigue usando patenteLimpia)
export const patenteVisible = s => {
 const p = patenteLimpia(s);
 return /^[A-Z]+\d+$/.test(p) ? p.replace(/^([A-Z]+)(\d+)$/, '$1\u00A0$2') : String(s ?? '');
};

// WhatsApp a formato internacional (lo que pide wa.me). País por defecto: Paraguay.
// 0981 123 456 · 981123456 · 595981123456 · +595 981 123 456 → +595981123456
export const PAIS = '595';
export const normalizarWhatsapp = s => {
 const t = String(s ?? '').trim();
 if (!t) return { ok: true, valor: '' };
 const n = soloNum(t);
 let v;
 if (t.startsWith('+') || t.startsWith('00')) v = n.replace(/^00/, '');
 else if (/^0?9\d{8}$/.test(n)) v = PAIS + n.replace(/^0/, '');
 else if (n.startsWith(PAIS)) v = n;
 else return { ok: false, error: 'Número no reconocido. Ej.: 0981 123 456, o con código de país: +54 9 11 1234 5678' };
 if (v.startsWith(PAIS)) {
  v = v.replace(/^5950/, PAIS);
  if (!/^5959\d{8}$/.test(v)) return { ok: false, error: 'Un celular de Paraguay lleva 9 dígitos tras el 595. Ej.: 0981 123 456' };
 } else if (!/^[1-9]\d{7,14}$/.test(v)) return { ok: false, error: 'Número inválido: revisa los dígitos y el código de país' };
 return { ok: true, valor: '+' + v };
};

// Patente: solo letras y números en mayúscula, con al menos una letra y un número
export const normalizarPatente = s => {
 const p = patenteLimpia(s);
 return /^[A-Z0-9]{5,8}$/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) ?
  { ok: true, valor: p } :
  { ok: false, error: 'Patente no válida. Ej.: AATD244 o ABC123' };
};

// Nombre y apellido juntos
export const nombreCompleto = x => [x?.nombre, x?.apellido].filter(Boolean).join(' ');

export const iniciales = n => String(n ?? '').trim().split(/\s+/).slice(0, 2).map(s => s[0] ?? '').join('').toUpperCase();

// --- DOM ---
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Convierte el HTML de plantilla.js en un elemento
export const htmlADom = html => {
 const t = document.createElement('template');
 t.innerHTML = html.trim();
 return t.content.firstElementChild;
};

// --- Eventos entre módulos (así ningún módulo necesita conocer a los otros) ---
export const emitir = (nombre, detalle) => document.dispatchEvent(new CustomEvent(nombre, { detail: detalle }));
export const alEmitir = (nombre, fn) => document.addEventListener(nombre, e => fn(e.detail));

export const debounce = (fn, ms = 150) => {
 let t;
 return (...a) => {
  clearTimeout(t);
  t = setTimeout(() => fn(...a), ms);
 };
};

// --- Archivos ---
export const descargar = (nombre, contenido, tipo = 'application/json') => {
 const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
 const a = document.createElement('a');
 a.href = url;
 a.download = nombre;
 document.body.append(a);
 a.click();
 a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// --- Texto enriquecido (editor.js lo escribe, las tarjetas lo muestran): solo se conserva lo permitido ---
const PERMITIDAS = new Set(['P', 'BR', 'STRONG', 'EM', 'OL', 'UL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'A']);
const RENOMBRAR = { B: 'STRONG', I: 'EM', DIV: 'P', H1: 'P', H2: 'P', H3: 'P', H4: 'P', H5: 'P', H6: 'P' };
const DESCARTAR = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE']);

function limpiarNodo(origen, destino) {
 for (const n of [...origen.childNodes]) {
  if (n.nodeType === 3) { destino.append(document.createTextNode(n.textContent)); continue; }
  if (n.nodeType !== 1 || DESCARTAR.has(n.tagName)) continue;
  const tag = RENOMBRAR[n.tagName] || n.tagName;
  if (!PERMITIDAS.has(tag)) { limpiarNodo(n, destino); continue; } // se quita la etiqueta, queda el texto
  const el = document.createElement(tag.toLowerCase());
  if (tag === 'OL' && n.getAttribute('type') === 'a') el.setAttribute('type', 'a');
  if (tag === 'A') {
   const id = n.getAttribute('data-id') || '';
   if (n.getAttribute('data-accion') !== 'verReglamento' || !/^[\w-]{1,64}$/.test(id)) { limpiarNodo(n, destino); continue; }
   el.setAttribute('data-accion', 'verReglamento');
   el.setAttribute('data-id', id);
   el.className = 'enlace-reglamento';
  }
  limpiarNodo(n, el);
  destino.append(el);
 }
}

export function limpiar(html) {
 const origen = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
 const destino = document.createElement('div');
 limpiarNodo(origen, destino);
 return destino.innerHTML;
}

const sinEtiquetas = s => !/<\/?[a-z][\s\S]*>/i.test(s);

// Para mostrar en tarjetas: acepta texto simple (datos antiguos) o el HTML del editor
export function contenido(s) {
 s = String(s ?? '');
 if (!s.trim()) return '';
 return sinEtiquetas(s) ? esc(s).replace(/\n/g, '<br>') : limpiar(s);
}

// Opciones de un select con grupos → [[valor, texto], ...]
export const planas = op => op.flatMap(o => o?.grupo ? planas(o.op) : [[].concat(o)]);
