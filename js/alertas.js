// Alerta con cuenta regresiva sobre toda la pantalla, y avisos cortos.
import { acciones } from './acciones.js';
import { $, htmlADom } from './utiles.js';
import { alertaCuentaHtml, avisoHtml } from './plantilla.js';

const SEGUNDOS = 5;
const activas = new Map(); // elemento de alerta → { guardar, cancelar }

export const hayPendientes = () => activas.size > 0;

const caja = () => $('#alertas');

// Mensaje corto (por ejemplo, un dato que falta). clase: 'fuera' (rojo) o 'casa' (verde)
export function avisar(texto, clase = 'fuera') {
 const a = htmlADom(avisoHtml(texto, clase));
 caja().append(a);
 setTimeout(() => a.remove(), 3500);
}

// {clase: 'casa'|'fuera', titulo, detalle, guardar: fn, alCancelar: fn}
export function cuentaRegresiva({ clase = '', titulo, detalle = '', guardar, alCancelar }) {
 const a = htmlADom(alertaCuentaHtml({ clase, titulo, detalle, segundos: SEGUNDOS }));
 const t = $('.alerta-titulo', a);
 let resto = SEGUNDOS, reloj;

 const cerrar = () => { clearInterval(reloj); activas.delete(a); a.remove(); };
 const accionar = fn => async () => {
  if (!activas.has(a)) return;
  cerrar();
  try { await fn?.(); } catch (e) { avisar(e.message); }
 };

 activas.set(a, { guardar: accionar(guardar), cancelar: accionar(alCancelar) });
 caja().append(a);
 const mostrar = () => { t.textContent = `${titulo} · ${resto} s`; };
 mostrar();
 reloj = setInterval(() => (--resto > 0 ? mostrar() : activas.get(a)?.guardar()), 1000);
}

export function iniciarAlertas() {
 acciones({
  alertaGuardar: b => activas.get(b.closest('.alerta'))?.guardar(),
  alertaCancelar: b => activas.get(b.closest('.alerta'))?.cancelar()
 });
}
