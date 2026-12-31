// Dibuja las secciones (Buscar, Registros y Archivos) con los datos y los controles de cada una.
import { datos, contexto, cargar } from './estado.js';
import { construirItems } from './items.js';
import { buscar, leerControles } from './busqueda.js';
import { aplicarVista } from './vistas.js';
import { ajustarListas } from './tarjetas.js';
import { acciones } from './acciones.js';
import { rango, rangoDia } from './fechas.js';
import { tarjetaItem, tarjetaRegistro, tarjetaVisita, tarjetaEvento, separadorHtml, vacioHtml, notaHtml, masHtml } from './plantilla.js';
import { $, $$, emitir, alEmitir, debounce } from './utiles.js';

const TABS_ARCHIVO = { archivoResidentes: 'residentes', archivoPersonales: 'personal', archivoTercerizados: 'tercerizados' };
const TABS_REGISTRO = { registroResidentes: 'residentes', registroPersonales: 'personal', registroTercerizados: 'tercerizados' };
const POR_PAGINA = 60;      // tarjetas por pestaña de Archivos
const MAX_REGISTROS = 200;  // tarjetas por pestaña de Registros
const mostrados = new Map(); // pestaña de Archivos → cuántas tarjetas se muestran

const lista = id => $(`[data-lista="${id}"]`);

// ---------- Buscar ----------
export function pintarBusqueda() {
 const cont = $('#resultados');
 const guia = $('#busqueda .guia');
 const { items, total, activa } = buscar(construirItems(datos), leerControles(), datos.ultimos);
 const k = contexto();
 cont.innerHTML = items.length
  ? items.map(it => tarjetaItem(it, k)).join('') + (total > items.length ? notaHtml(`Mostrando ${items.length} de ${total}. Escribe más para acotar.`) : '')
  : activa ? vacioHtml('Sin resultados') : '';
 if (guia) guia.style.display = activa ? 'none' : '';
 ajustarListas(cont);
 emitir('pintado', cont);
}

// ---------- Archivos ----------
export function pintarArchivo(solo) {
 const k = contexto();
 const items = construirItems(datos);
 const edificios = $$('[data-edificio]:checked').map(c => c.dataset.edificio);
 for (const [id, cat] of Object.entries(TABS_ARCHIVO)) {
  if (solo && solo !== id) continue;
  const orden = $(`[data-orden="${id}"]`)?.value ?? '';
  const filas = aplicarVista(id, items.filter(it => it.cat === cat), orden, cat === 'residentes' ? edificios : []);
  const limite = mostrados.get(id) ?? POR_PAGINA;
  let ultimo = null;
  const html = filas.slice(0, limite).map(({ it, grupo }) => {
   const sep = grupo !== null && grupo !== ultimo ? separadorHtml(grupo) : '';
   ultimo = grupo;
   return sep + tarjetaItem(it, k, { archivo: true });
  }).join('');
  lista(id).innerHTML = filas.length
   ? html + (filas.length > limite ? masHtml(id, filas.length - limite) : '')
   : vacioHtml('Todavía no hay datos aquí');
  ajustarListas(lista(id));
 }
}

// ---------- Registros ----------
const rangoElegido = id => {
 const dia = $(`[data-rango-fecha="${id}"]`)?.value;
 if (dia) return rangoDia(dia);
 return rango($(`[data-rango="${id}"]`)?.value ?? '');
};

export function pintarRegistro() {
 const k = contexto();
 for (const [id, cat] of Object.entries(TABS_REGISTRO)) {
  const residentes = cat === 'residentes';
  const fuente = residentes ? datos.registros : datos.visitas.filter(v => v.categoria === cat);
  const [desde, hasta] = rangoElegido(id);
  const campo = residentes ? 'fecha' : 'entrada';
  const filas = fuente.filter(x => (!desde || x[campo] >= desde) && (!hasta || x[campo] <= hasta)).slice(0, MAX_REGISTROS);
  lista(id).innerHTML = filas.length
   ? filas.map(x => residentes ? tarjetaRegistro(x, k) : tarjetaVisita(x, k)).join('')
   : vacioHtml('Sin registros');
 }
 // Visitas y eventos de residentes
 const [desde, hasta] = rangoElegido('registroVisitas');
 const eventos = datos.eventos.filter(e => (!desde || e.inicio >= desde) && (!hasta || e.inicio <= hasta)).slice(0, MAX_REGISTROS);
 const caja = lista('registroVisitas');
 if (caja) caja.innerHTML = eventos.length ? eventos.map(e => tarjetaEvento(e, k)).join('') : vacioHtml('Sin visitas ni eventos');
}

export function pintarTodo() {
 pintarBusqueda();
 pintarArchivo();
 pintarRegistro();
}

export function iniciarRender() {
 // Buscar: al escribir y al cambiar los selects
 document.addEventListener('input', debounce(e => { if (e.target.id === 'buscar') pintarBusqueda(); }, 150));
 document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'buscarCampo') {
   $('#buscar').placeholder = `Buscar ${t.selectedOptions[0].textContent.toLowerCase()}...`;
   pintarBusqueda();
  } else if (t.id === 'buscarFiltro') pintarBusqueda();
  else if (t.matches('[data-orden]')) { mostrados.delete(t.dataset.orden); pintarArchivo(t.dataset.orden); }
  else if (t.matches('[data-edificio]')) { mostrados.clear(); pintarArchivo(); }
  else if (t.matches('[data-rango], [data-rango-fecha]')) pintarRegistro();
 });
 acciones({
  verMas(b) {
   const id = b.dataset.lista;
   mostrados.set(id, (mostrados.get(id) ?? POR_PAGINA) + POR_PAGINA);
   pintarArchivo(id);
  }
 });
 // Otros módulos avisan qué cambió; aquí se recarga y se dibuja
 alEmitir('movimiento', () => { cargar(); pintarBusqueda(); pintarRegistro(); });
 alEmitir('datos', () => { cargar(); pintarTodo(); });
}
