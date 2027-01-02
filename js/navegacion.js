// Navegación entre secciones (deslizar), botón activo del header y pestañas.
import { acciones } from './acciones.js';
import { $, $$, emitir } from './utiles.js';

const GRUPOS_TAB = ['tab-registro', 'tab-archivo', 'tab-info'];

export const navegar = id => $(`#${id}`, $('main'))?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });

// Va a una sección y avisa cuando ya llegó y se quedó quieta. El desplazamiento suave tarda: si se hace otro
// desplazamiento antes de que termine, lo interrumpe y el imán (scroll-snap) puede devolver a la sección anterior.
export function navegarYEsperar(id) {
 navegar(id);
 const main = $('main'), pagina = $(`#${id}`, main);
 return new Promise(resolver => {
  const inicio = performance.now();
  let ultimo = -1, quieto = 0;
  const revisar = () => {
   const llego = !pagina || Math.abs(pagina.getBoundingClientRect().left - main.getBoundingClientRect().left) < 2;
   quieto = main.scrollLeft === ultimo ? quieto + 1 : 0; // cuadros seguidos sin moverse
   ultimo = main.scrollLeft;
   if ((llego && quieto >= 3) || performance.now() - inicio > 2500) return resolver();
   requestAnimationFrame(revisar);
  };
  requestAnimationFrame(revisar);
 });
}

function marcarActivo(id) {
 $$('.boton', $('#navegacion')).forEach(b => {
  const es = b.dataset.accion === id;
  b.classList.toggle('activo', es);
  b.disabled = es;
 });
}

// El botón de la botonera y la pestaña comparten nombre: data-accion = id de la pestaña
function paginarTab(btn) {
 const tab = document.getElementById(btn.dataset.accion);
 if (!tab) return;
 const grupo = GRUPOS_TAB.find(c => tab.classList.contains(c));
 $$('.' + grupo).forEach(t => t.classList.remove('activo'));
 $$('.boton', btn.closest('[id^="botonera"]')).forEach(b => b.disabled = false);
 btn.disabled = true;
 tab.classList.add('activo');
 emitir('tab', tab);
}

export function iniciarNavegacion() {
 const irA = id => () => navegar(id);
 acciones({
  busqueda() { navegar('busqueda'); setTimeout(() => $('#buscar')?.focus(), 700); },
  registro: irA('registro'),
  archivo: irA('archivo'),
  info: irA('info'),
  registroResidentes: paginarTab,
  registroPersonales: paginarTab,
  registroTercerizados: paginarTab,
  registroVisitas: paginarTab,
  archivoResidentes: paginarTab,
  archivoPersonales: paginarTab,
  archivoTercerizados: paginarTab,
  tareas: paginarTab,
  reglamentos: paginarTab,
  respaldo: paginarTab
 });
 const observador = new IntersectionObserver(entradas => {
  entradas.forEach(e => { if (e.isIntersecting) marcarActivo(e.target.id); });
 }, { root: $('main'), threshold: 0.6 });
 $$('.pagina').forEach(s => observador.observe(s));
}
