// Vista previa de la hoja de impresión y botón Imprimir.
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { datos } from './estado.js';
import { $, htmlADom } from './utiles.js';
import { avisar } from './alertas.js';
import { hoyTexto, fechaLarga, rangoHoras } from './fechas.js';
import { hojaRegistro, hojaVisita, hojaDia, filaDiaRegistro, filaDiaVisita, filaDiaEvento, filaDiaInvitado, TIPOS_EVENTO, vistaImpresionHtml } from './plantilla.js';

// Tamaño de papel de la hoja: ticket de 80 mm o A4
function formato(f) {
 $('#vistaImpresion').dataset.formato = f;
 let st = $('#paginaImpresion');
 if (!st) {
  st = document.createElement('style');
  st.id = 'paginaImpresion';
  document.head.append(st);
 }
 // En A4 cada hoja lleva abajo «Hoja 1 de 2» (los navegadores que no lo soportan simplemente no lo muestran)
 st.textContent = f === 'ticket' ? '@page{size:80mm auto;margin:4mm}' : '@page{size:A4;margin:15mm 15mm 18mm;@bottom-right{content:"Hoja " counter(page) " de " counter(pages);font:10px sans-serif}}';
}

function abrirVista(hoja) {
 $('#vistaImpresion')?.remove();
 const f = D.leerMeta('formatoHoja', 'ticket');
 document.body.append(htmlADom(vistaImpresionHtml(hoja)));
 $('#formatoHoja').value = f;
 formato(f);
}

function imprimir(b) {
 const { tipo, id } = b.dataset;
 if (tipo === 'evento') return imprimirEvento(datos.eventos.find(x => x.id === id));
 const visita = tipo === 'visita';
 const dato = (visita ? datos.visitas : datos.registros).find(x => x.id === id);
 if (dato) abrirVista(visita ? hojaVisita(dato) : hojaRegistro(dato));
}

// Hoja de una visita o evento: una fila por persona, en el orden en que entraron
function imprimirEvento(e) {
 if (!e) return;
 const filas = e.invitados.map(filaDiaInvitado).sort((a, b) => a.t < b.t ? -1 : 1);
 const entraron = e.invitados.filter(x => x.entrada).length;
 abrirVista(hojaDia({
  titulo: `${TIPOS_EVENTO[e.tipo]?.nombre || 'Evento'}${e.titulo ? ` · ${e.titulo}` : ''}`,
  detalle: `Recibe ${e.anfitrion} · ${e.edificio} · Depto ${e.depto} · ${fechaLarga(e.inicio)}`,
  filas, resumen: `${entraron} ${entraron === 1 ? 'persona ingresó' : 'personas ingresaron'}${e.esperados ? ` de ${e.esperados} esperadas` : ''}`
 }));
}

const CATEGORIAS = { todos: 'Todas las categorías', residentes: 'Residentes', personal: 'Personales', tercerizados: 'Tercerizados', eventos: 'Visitas y eventos' };

// Hoja con todos los movimientos de un día (o de un turno) en el orden en que se registraron
function imprimirDia() {
 const dia = $('#imprimirDia').value || hoyTexto(), cat = $('#imprimirCat').value;
 const desde = $('#imprimirDesde').value || '00:00', hasta = $('#imprimirHasta').value || '00:00';
 const { ini, fin } = rangoHoras(dia, desde, hasta);
 const dentro = t => t >= ini && t < fin;
 const registros = cat === 'todos' || cat === 'residentes' ? datos.registros.filter(r => dentro(r.fecha)) : [];
 const visitas = ['residentes', 'eventos'].includes(cat) ? [] : datos.visitas.filter(v => (cat === 'todos' || v.categoria === cat) && dentro(v.entrada));
 const eventos = cat === 'todos' || cat === 'eventos' ? datos.eventos.filter(e => dentro(e.inicio)) : [];
 const filas = [...registros.map(filaDiaRegistro), ...visitas.map(filaDiaVisita), ...eventos.map(filaDiaEvento)].sort((a, b) => a.t < b.t ? -1 : 1);
 if (!filas.length) return avisar('No hay registros en ese horario');
 const resumen = [
  registros.length && `Entradas ${registros.filter(r => r.tipo === 'Ingreso').length} · Salidas ${registros.filter(r => r.tipo !== 'Ingreso').length}`,
  visitas.length && `Visitas ${visitas.length}`,
  eventos.length && `Visitas y eventos ${eventos.length}`
 ].filter(Boolean).join(' · ');
 const completo = desde === hasta;
 abrirVista(hojaDia({
  titulo: `Registros del ${fechaLarga(dia)}`,
  detalle: `${CATEGORIAS[cat]}${completo ? '' : ` · de ${desde} a ${hasta}${hasta <= desde ? ' (día siguiente)' : ''}`}`,
  filas, resumen: `${filas.length} movimientos · ${resumen}`
 }));
}

export function iniciarImpresion() {
 if ($('#imprimirDia')) $('#imprimirDia').value = hoyTexto();
 acciones({
  imprimir,
  imprimirDia,
  cerrarVista: () => $('#vistaImpresion')?.remove(),
  imprimirVista: () => window.print()
 });
 document.addEventListener('change', e => {
  if (e.target.id !== 'formatoHoja') return;
  formato(e.target.value);
  D.guardarMeta('formatoHoja', e.target.value);
 });
}
