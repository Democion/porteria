// Visitas a un departamento y eventos de residentes (cumpleaños, alquiler de la terraza…).
// Una sola tarjeta por visita o evento, con todas las personas dentro. El HTML está en plantilla.js.
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { datos } from './estado.js';
import { abrirFormulario } from './formulario.js';
import { cuentaRegresiva, avisar } from './alertas.js';
import { ahora } from './fechas.js';
import { $, $$, emitir, clave, nombreCompleto } from './utiles.js';
import { TIPOS_EVENTO } from './plantilla.js';

// Los residentes se arman al abrir el formulario: así siempre están al día
function camposEvento() {
 const residentes = D.todos('residentes')
  .flatMap(r => (r.personas || []).map(p => ({ r, p })))
  .sort((a, b) => `${a.r.edificio} ${a.r.depto}`.localeCompare(`${b.r.edificio} ${b.r.depto}`, 'es', { numeric: true }))
  .map(({ r, p }) => [`${r.id}:${p.id}`, `${r.edificio ? r.edificio + ' · ' : ''}${r.depto} · ${nombreCompleto(p)}`]);
 const evento = { si: { campo: 'tipo', es: 'terraza,evento' } };
 return [
  { n: 'tipo', t: 'Qué se registra', tipo: 'select', op: Object.entries(TIPOS_EVENTO).map(([v, t]) => [v, t.nombre === 'Visita' ? 'Visita a un departamento' : t.nombre === 'Terraza' ? 'Alquiler de la terraza' : 'Otro evento']) },
  { n: 'anfitrion', t: 'Residente que recibe', tipo: 'buscar', p: 'Elegir residente', op: residentes },
  { n: 'titulo', t: 'Motivo o nombre del evento', p: 'Ej.: Cumpleaños de Sofía', ...evento },
  { n: 'esperados', t: 'Invitados esperados', tipo: 'number', p: 'Ej.: 30', ...evento },
  { n: 'invitados', t: 'Personas que llegan (en eventos: lista previa, opcional)', tipo: 'lista', ids: true, agregar: 'Agregar persona',
    sub: [{ n: 'nombre', t: 'Nombre', p: 'Nombre y apellido', req: true }, { n: 'cedula', t: 'C.I.', p: 'Cédula', im: 'numeric' }] },
  { n: 'descripcion', t: 'Detalles', tipo: 'textarea', p: 'Ej.: Terraza de Legacy 2, de 20:00 a 02:00' }
 ];
}

const formEvento = () => abrirFormulario({
 titulo: 'Nueva visita o evento',
 campos: camposEvento(),
 valores: { tipo: 'visita' },
 guardar: d => {
  const [resId, personaId] = String(d.anfitrion || '').split(':');
  const r = D.obtener('residentes', resId);
  const p = r?.personas?.find(x => x.id === personaId);
  if (!r || !p) throw new Error('Elige el residente que recibe');
  const gente = (d.invitados || []).filter(i => i.nombre?.trim());
  if (d.tipo === 'visita' && !gente.length) throw new Error('Agrega al menos una persona que llega');
  const llegada = ahora();
  D.abrirEvento({
   tipo: d.tipo, titulo: (d.titulo || '').trim(), resId: r.id, personaId: p.id, anfitrion: nombreCompleto(p), whatsapp: p.whatsapp || '',
   edificio: r.edificio, depto: r.depto, esperados: d.esperados, descripcion: (d.descripcion || '').trim(),
   // en una visita llegan ahora; en un evento la lista previa espera a que el portero marque cada entrada
   invitados: gente.map(i => ({ ...i, nombre: i.nombre.trim(), entrada: d.tipo === 'visita' ? llegada : '' }))
  });
  emitir('movimiento');
 }
});

const buscar = b => datos.eventos.find(e => e.id === b.dataset.evento);
const donde = e => `${TIPOS_EVENTO[e.tipo]?.nombre || 'Evento'}${e.titulo ? ' · ' + e.titulo : ''} · ${e.edificio} · Depto ${e.depto}`;

// Entrada o salida de un invitado, con la cuenta regresiva de 5 segundos como en el resto de la app
function movimiento(b, que) {
 const e = buscar(b);
 const i = e?.invitados.find(x => x.id === b.dataset.inv);
 if (!i) return;
 b.disabled = true;
 cuentaRegresiva({
  clase: que === 'entrada' ? 'casa' : 'fuera',
  titulo: `${que === 'entrada' ? 'Entrada' : 'Salida'} de ${i.nombre}`,
  detalle: donde(e),
  guardar: () => { D.marcarInvitado(e.id, i.id, que); emitir('movimiento'); },
  alCancelar: () => { b.disabled = false; }
 });
}

export function iniciarEventos() {
 acciones({
  eventoNuevo: formEvento,
  invitadoEntrada: b => movimiento(b, 'entrada'),
  invitadoSalida: b => movimiento(b, 'salida'),
  invitadoAgregar(b) {
   const e = buscar(b);
   const caja = b.closest('.invitado-nuevo');
   const nombre = $('[data-campo="inv-nombre"]', caja).value.trim();
   const cedula = $('[data-campo="inv-cedula"]', caja).value.trim();
   if (!e) return;
   if (!nombre) return avisar('Falta el nombre de la persona');
   b.disabled = true;
   cuentaRegresiva({
    clase: 'casa',
    titulo: `Entrada de ${nombre}`,
    detalle: donde(e),
    guardar: () => { D.agregarInvitado(e.id, { nombre, cedula }); emitir('movimiento'); },
    alCancelar: () => { b.disabled = false; }
   });
  },
  eventoCerrar(b) {
   const e = buscar(b);
   if (!e) return;
   const adentro = e.invitados.filter(i => i.entrada && !i.salida).length;
   b.disabled = true;
   cuentaRegresiva({
    clase: 'fuera',
    titulo: `${TIPOS_EVENTO[e.tipo]?.cierra || 'Cerrar'}`,
    detalle: `${donde(e)}${adentro ? ` · ${adentro} siguen adentro y salen ahora` : ''}`,
    guardar: () => { D.cerrarEvento(e.id); emitir('movimiento'); },
    alCancelar: () => { b.disabled = false; }
   });
  }
 });

 // Buscar entre los invitados de una tarjeta (útil en eventos grandes)
 document.addEventListener('input', ev => {
  const campo = ev.target.closest?.('[data-filtro-invitados]');
  if (!campo) return;
  const q = clave(campo.value);
  $$('.invitados li', campo.closest('.ficha-evento')).forEach(li => { li.hidden = !!q && !li.dataset.k.includes(q); });
 });
}
