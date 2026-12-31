// Temas de color: se elige uno en Información → Respaldo y queda guardado en este dispositivo.
// Los colores de cada tema están en css/tema.css; para agregar uno nuevo, también se anota aquí.
import { acciones } from './acciones.js';
import { $, $$ } from './utiles.js';
import { temaMuestrasHtml } from './plantilla.js';

export const TEMAS = [['azul', 'Azul'], ['verde', 'Verde'], ['turquesa', 'Turquesa'], ['vino', 'Vino'], ['morado', 'Morado'], ['grafito', 'Grafito'], ['dracula', 'Drácula']];
const CLAVE = 'porteria:tema';

const leer = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };
const actual = () => TEMAS.some(([n]) => n === leer()) ? leer() : TEMAS[0][0];

function aplicar(nombre) {
 document.documentElement.dataset.tema = nombre;
 // La barra del navegador toma el color de la cabecera
 const cabecera = getComputedStyle(document.documentElement).getPropertyValue('--cabecera').trim();
 if (cabecera) $('meta[name="theme-color"]')?.setAttribute('content', cabecera);
 $$('.tema-muestra').forEach(b => {
  const activo = b.dataset.tema === nombre;
  b.classList.toggle('activo', activo);
  b.setAttribute('aria-pressed', String(activo));
 });
}

export function iniciarTema() {
 const caja = $('#temaMuestras');
 if (caja) caja.innerHTML = temaMuestrasHtml(TEMAS);
 aplicar(actual());
 acciones({
  tema: b => {
   try { localStorage.setItem(CLAVE, b.dataset.tema); } catch { /* sin almacenamiento: queda solo en esta sesión */ }
   aplicar(b.dataset.tema);
  }
 });
}
