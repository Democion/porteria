// Carga los datos de ejemplo (datos-ejemplo.js) en el navegador de quien abre la app, una sola vez.
// Para quitarlo en tu propia instalación, borra este archivo y datos-ejemplo.js, sus dos líneas en app.js
// y el bloque «Datos de ejemplo» de index.html (pestaña Respaldo).
import * as D from './datos.js';
import { EJEMPLO } from './datos-ejemplo.js';
import { acciones } from './acciones.js';
import { avisar } from './alertas.js';
import { haceHoras } from './fechas.js';
import { emitir } from './utiles.js';

function sembrar() {
 const personas = {};   // clave → persona creada
 const residentes = []; // en el mismo orden que EJEMPLO.residentes
 const empresas = [];   // en el mismo orden que EJEMPLO.tercerizados

 (EJEMPLO.residentes || []).forEach(({ personas: ps = [], vehiculos: vs = [], ...datos }) => {
  const gente = ps.map(({ clave, ...p }) => {
   const persona = D.nuevaPersona(p);
   if (clave) personas[clave] = persona;
   return persona;
  });
  const autos = vs.map(v => D.nuevoVehiculo({ ...v, conductores: (v.conductores || []).map(c => personas[c]?.id).filter(Boolean) }));
  const residente = D.nuevoResidente({ ...datos, personas: gente, vehiculos: autos });
  D.guardar('residentes', residente);
  residentes.push(residente);
 });

 (EJEMPLO.personal || []).forEach(p => D.guardar('personal', D.nuevoPersonal(p)));
 (EJEMPLO.tercerizados || []).forEach(t => {
  const empresa = D.nuevoTercerizado({ ...t, trabajadores: (t.trabajadores || []).map(w => ({ id: D.nuevoId(), ...w })) });
  D.guardar('tercerizados', empresa);
  empresas.push(empresa);
 });

 (EJEMPLO.registros || []).forEach(g => {
  const residente = residentes[g.residente], persona = personas[g.persona];
  if (!residente || !persona) return;
  const auto = g.modo === 'Vehículo' ? residente.vehiculos[g.vehiculo] : null;
  D.registrar({
   fecha: haceHoras(g.haceHoras || 0), categoria: 'residentes', resId: residente.id,
   personaId: persona.id, nombre: persona.nombre, whatsapp: persona.whatsapp, tipo: g.tipo, modo: g.modo,
   ...(auto ? { vehiculoId: auto.id, patente: auto.patente, marca: auto.marca, color: auto.color } : {}),
   edificio: residente.edificio, depto: residente.depto
  });
 });

 (EJEMPLO.visitasEnCurso || []).forEach(g => {
  const empresa = empresas[g.empresa], residente = residentes[g.residente];
  if (!empresa || !residente) return;
  D.guardar('visitas', D.nuevaVisita({
   categoria: 'tercerizados', sujetoId: empresa.id, nombre: empresa.nombre, whatsapp: empresa.whatsapp, tipo: empresa.tipo,
   edificio: residente.edificio, depto: residente.depto, descripcion: g.descripcion || '',
   trabajadores: (g.personal || []).map(i => empresa.trabajadores[i]).filter(Boolean).map(t => ({ ...t })),
   entrada: haceHoras(g.haceHoras || 0)
  }));
 });

 (EJEMPLO.eventos || []).forEach(g => {
  const residente = residentes[g.residente], persona = personas[g.persona];
  if (!residente || !persona) return;
  const evento = D.abrirEvento({
   tipo: g.tipo, titulo: g.titulo || '', resId: residente.id, personaId: persona.id, anfitrion: `${persona.nombre} ${persona.apellido}`.trim(),
   whatsapp: persona.whatsapp, edificio: residente.edificio, depto: residente.depto, esperados: g.esperados || 0,
   descripcion: g.descripcion || '', inicio: haceHoras(g.haceHoras || 0),
   invitados: (g.invitados || []).map((i, k) => ({ nombre: i.nombre, cedula: i.cedula, entrada: i.estado === 'espera' ? '' : haceHoras(Math.max(0.1, (g.haceHoras || 0) - 0.1 - k * 0.1)) }))
  });
  (g.invitados || []).forEach((i, k) => { if (i.estado === 'salio') evento.invitados[k].salida = haceHoras(0.2); });
  D.guardar('eventos', evento);
 });

 (EJEMPLO.reglamentos || []).forEach(r => D.guardar('reglamentos', { titulo: r.titulo, peso: r.peso || 'normal', condiciones: r.condiciones, fecha: haceHoras(0) }));

 (EJEMPLO.tareas || []).forEach(({ una, enMinutos, ...t }) => {
  const tarea = { ...t, tipo: una ? 'una' : 'semanal', hechas: {} };
  if (una) {
   // la tarea «de una sola vez» queda lista para sonar unos minutos después de abrir la app
   const cuando = dayjs().add(enMinutos ?? 5, 'minute');
   tarea.fecha = cuando.format('YYYY-MM-DD');
   tarea.hora = cuando.format('HH:mm');
  }
  D.guardar('tareas', tarea);
 });
}

// La primera vez que se abre la app carga el ejemplo (una sola vez)
export function sembrarSiPrimeraVez() {
 if (D.leerMeta('inicializado')) return;
 sembrar();
 D.guardarMeta('inicializado', true);
}

export function iniciarDemo() {
 acciones({
  demoCargar() {
   if (['residentes', 'personal', 'tercerizados'].some(t => D.todos(t).length)) return avisar('Ya hay datos. Borra todo primero');
   sembrar();
   emitir('datos');
   avisar('Datos de ejemplo cargados', 'casa');
  },
  demoBorrar() {
   if (!confirm('Se borrarán TODOS los datos de este dispositivo. ¿Continuar?')) return;
   D.borrarTodo();
   D.guardarMeta('inicializado', true);
   emitir('datos');
   avisar('Todos los datos fueron borrados', 'casa');
  }
 });
}
