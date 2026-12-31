// Entradas y salidas: residentes, visitas de tercerizados y turnos del personal.
// Todas pasan por la alerta de cuenta regresiva de 5 s.
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { datos } from './estado.js';
import { cuentaRegresiva, avisar, hayPendientes } from './alertas.js';
import { filaTrabajador } from './plantilla.js';
import { horas } from './fechas.js';
import {$, $$, emitir, alEmitir, nombreCompleto, normalizarWhatsapp} from './utiles.js';

// Se vuelve a dibujar una sola vez, cuando termina la última alerta pendiente
const cambio = () => { if (!hayPendientes()) emitir('movimiento'); };

// ---------- Residentes ----------
function datosRegistro(b) {
 const { mov, modo, res, persona, veh } = b.dataset;
 const unidad = datos.unidades.get(res);
 const p = unidad?.personas.find(x => x.id === persona);
 if (!p) return null;
 const v = unidad.vehiculos.find(x => x.id === veh);
 return {
  categoria: 'residentes', resId: unidad.id, personaId: p.id, nombre: nombreCompleto(p), whatsapp: p.whatsapp,
  tipo: mov, modo, vehiculoId: v?.id || null, patente: v?.patente || '', placa: v?.placa || '',
  marca: v?.marca || '', color: v?.color || '', edificio: unidad.edificio, depto: unidad.depto
 };
}

function movimiento(b) {
 const reg = datosRegistro(b);
 if (!reg) return;
 b.disabled = true;
 const ing = reg.tipo === 'Ingreso';
 cuentaRegresiva({
  clase: ing ? 'casa' : 'fuera',
  titulo: ing ? 'Entrada' : 'Salida',
  detalle: [reg.nombre, reg.patente, reg.depto && `${reg.edificio} · Depto ${reg.depto}`].filter(Boolean).join(' · '),
  guardar: () => { D.registrar(reg); cambio(); },
  alCancelar: () => { b.disabled = false; }
 });
}

// ---------- Borradores de las fichas de tercerizados ----------
const borradores = new Map(); // id de la empresa → lo escrito en su ficha
const idDeForm = f => $('[data-accion="visitaEntrada"]', f).dataset.id;

function leerForm(f) {
 const campo = n => $(`[data-campo="${n}"]`, f);
 return {
  edificio: campo('edificio').value,
  depto: campo('depto').value.trim(),
  descripcion: campo('descripcion').value.trim(),
  seleccionados: $$('[data-campo="trabajador-sel"]:checked', f).map(i => i.value), // personal ya guardado en la empresa
  nuevos: $$('li.trabajador', f).map(li => ({                                    // personas que se agregan ahora
   nombre: $('[data-campo="trabajador-nombre"]', li).value.trim(),
   cedula: $('[data-campo="trabajador-cedula"]', li).value.trim(),
   whatsapp: $('[data-campo="trabajador-whatsapp"]', li).value.trim()
  }))
 };
}

const guardarBorrador = f => borradores.set(idDeForm(f), leerForm(f));

function restaurarBorradores(raiz) {
 $$('.ficha-form', raiz).forEach(f => {
  const b = borradores.get(idDeForm(f));
  if (!b) return;
  const campo = n => $(`[data-campo="${n}"]`, f);
  if (!campo('depto').disabled) {
   campo('edificio').value = b.edificio;
   campo('depto').value = b.depto;
  }
  campo('descripcion').value = b.descripcion;
  $$('[data-campo="trabajador-sel"]', f).forEach(i => { i.checked = b.seleccionados.includes(i.value); });
  $('ul.trabajadores', f).innerHTML = b.nuevos.map(t => filaTrabajador(t)).join('');
 });
}

// ---------- Visitas de tercerizados ----------
function visitaEntrada(b) {
 const x = datos.tercerizados.find(t => t.id === b.dataset.id);
 if (!x) return;
 const d = leerForm(b.closest('.ficha-form'));
 if (!d.depto) return avisar(x.tipo === 'independiente' ? 'Falta el departamento que lo llamó' : 'Falta el departamento de destino');

 // Personal ya guardado en la empresa + personas nuevas (una persona que ya existe por cédula no se repite)
 const guardados = x.trabajadores || [];
 const elegidos = guardados.filter(t => d.seleccionados.includes(t.id));
 const nuevos = [];
 for (const t of d.nuevos.filter(t => t.nombre)) {
  const wa = normalizarWhatsapp(t.whatsapp);
  if (!wa.ok) return avisar(`${t.nombre}: ${wa.error}`);
  const igual = [...guardados, ...nuevos].find(g => t.cedula && g.cedula === t.cedula);
  if (igual) { if (!elegidos.includes(igual) && guardados.includes(igual)) elegidos.push(igual); continue; }
  nuevos.push({ id: D.nuevoId(), nombre: t.nombre, cedula: t.cedula, whatsapp: wa.valor });
 }
 const personas = [...elegidos, ...nuevos];
 if (!personas.length) return avisar('Marca o agrega al menos una persona que ingresa');

 b.disabled = true;
 cuentaRegresiva({
  clase: 'casa',
  titulo: `Entrada de ${x.nombre}`,
  detalle: `${d.edificio} · Depto ${d.depto} · ${personas.length} ${personas.length === 1 ? 'persona' : 'personas'}`,
  guardar: () => {
   if (nuevos.length) D.guardar('tercerizados', { ...x, trabajadores: [...guardados, ...nuevos] }); // quedan guardadas en su empresa
   D.abrirVisita({ categoria: 'tercerizados', sujetoId: x.id, nombre: x.nombre, whatsapp: x.whatsapp, tipo: x.tipo, edificio: d.edificio, depto: d.depto, trabajadores: personas.map(t => ({ ...t })), descripcion: d.descripcion });
   borradores.delete(x.id);
   cambio();
  },
  alCancelar: () => { b.disabled = false; }
 });
}

// ---------- Turnos del personal ----------
function turnoEntrada(b) {
 const p = datos.personal.find(x => x.id === b.dataset.id);
 if (!p) return;
 b.disabled = true;
 cuentaRegresiva({
  clase: 'casa',
  titulo: `Ingreso de ${nombreCompleto(p)}`,
  detalle: p.cargo || 'Personal',
  guardar: () => {
   D.abrirVisita({ categoria: 'personal', sujetoId: p.id, nombre: nombreCompleto(p), whatsapp: p.whatsapp, tipo: 'personal' });
   cambio();
  },
  alCancelar: () => { b.disabled = false; }
 });
}

// Salida de una sola persona de una visita con varias
function trabajadorSalida(b) {
 const v = datos.visitas.find(x => x.id === b.dataset.visita);
 const i = +b.dataset.idx;
 const t = v?.trabajadores?.[i];
 if (!t || t.salida) return;
 b.disabled = true;
 cuentaRegresiva({
  clase: 'fuera',
  titulo: `Salida de ${t.nombre}`,
  detalle: `${v.nombre} · ${v.edificio} · Depto ${v.depto}`,
  guardar: () => { D.salidaTrabajador(v.id, i); cambio(); },
  alCancelar: () => { b.disabled = false; }
 });
}

// Salida de una visita o de un turno
function visitaSalida(b) {
 const v = datos.visitas.find(x => x.id === b.dataset.visita);
 if (!v || v.salida) return;
 b.disabled = true;
 const turno = v.categoria === 'personal';
 cuentaRegresiva({
  clase: 'fuera',
  titulo: `Salida de ${v.nombre}`,
  detalle: `${horas(v.entrada)} horas ${turno ? 'de turno' : 'trabajado'}${v.depto ? ` · ${v.edificio} · Depto ${v.depto}` : ''}`,
  guardar: () => { D.cerrarVisita(v.id); cambio(); },
  alCancelar: () => { b.disabled = false; }
 });
}

export function iniciarMovimientos() {
 acciones({
  movimiento,
  visitaEntrada,
  visitaSalida,
  trabajadorSalida,
  turnoEntrada,
  visitaNueva(b) {
   $('.ficha-form', b.closest('.tarjeta')).hidden = false;
   b.remove();
  },
  trabajadorMas(b) {
   const f = b.closest('.ficha-form');
   $('ul.trabajadores', f).insertAdjacentHTML('beforeend', filaTrabajador());
   guardarBorrador(f);
  },
  trabajadorMenos(b) {
   const f = b.closest('.ficha-form');
   const fila = b.closest('li');
   if (fila.parentElement.children.length > 1 || $('.personal-guardado', f)) fila.remove(); // con personal guardado se puede quitar la última fila
   else $$('input', fila).forEach(i => { i.value = ''; });
   guardarBorrador(f);
  }
 });
 document.addEventListener('input', e => {
  const f = e.target.closest('.ficha-form');
  if (f) guardarBorrador(f);
 });
 alEmitir('pintado', restaurarBorradores);
}
