// Acciones de las tarjetas de Archivos: eliminar (editar y nuevo llegan con el formulario).
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { avisar } from './alertas.js';
import {emitir, normalizarWhatsapp, normalizarPatente, clave} from './utiles.js';
import { abrirFormulario } from './formulario.js';

function eliminar(b) {
 const { cat, res, persona, veh } = b.dataset;
 if (!confirm('¿Eliminar esta tarjeta? No se podra deshacer.')) return;
 if (cat === 'residentes') {
  const r = D.obtener('residentes', res);
  if (!r) return;
  if (veh) {
   r.vehiculos = r.vehiculos.filter(v => v.id !== veh);
  } else if (persona) {
   r.personas = r.personas.filter(p => p.id !== persona);
   r.vehiculos.forEach(v => { v.conductores = (v.conductores || []).filter(id => id !== persona); });
  }
  if (!r.personas.length && !r.vehiculos.length) D.borrar('residentes', r.id);
  else D.guardar('residentes', r);
 } else {
  D.borrar(cat, persona);
 }
 emitir('datos');
}

const CAMPOS_PERSONAL = [
 { n: 'nombre', t: 'Nombre', p: 'Ej.: María', req: true, mitad: true },
 { n: 'apellido', t: 'Apellido', p: 'Ej.: González', mitad: true },
 { n: 'cargo', t: 'Cargo', p: 'Ej.: Limpieza, mantenimiento, seguridad' },
 { n: 'whatsapp', t: 'WhatsApp', p: 'Ej.: 0981 123 456', tipo: 'tel', norm: normalizarWhatsapp },
 { n: 'entrada', t: 'Entrada al turno', tipo: 'time', mitad: true },
 { n: 'salida', t: 'Salida del turno', tipo: 'time', mitad: true },
 { n: 'eslogan', t: 'Eslogan', p: 'Ej.: Turno mañana' },
 { n: 'descripcion', t: 'Descripción (al dorso)', p: 'Cualquier detalle relacionado para apuntar...', tipo: 'editor' }
];

const formPersonal = x => abrirFormulario({
 titulo: x ? 'Editar personal' : 'Nuevo personal',
 campos: CAMPOS_PERSONAL,
 valores: x ?? {},
 guardar: datos => { D.guardar('personal', { ...(x ?? D.nuevoPersonal()), ...datos }); emitir('datos'); }
});

const CAMPOS_TERC = [
 { n: 'tipo', t: 'Tipo', tipo: 'select', req: true, op: [['empresa', 'Empresa'], ['limpieza', 'Limpieza'], ['empleada', 'Empleada'], ['independiente', 'Independiente']] },
 { n: 'nombre', t: 'Nombre o empresa', p: 'Ej.: Limpiex, o nombre de la persona', req: true },
 { n: 'eslogan', t: 'Eslogan', p: 'Ej.: Limpieza profesional' },
 { n: 'whatsapp', t: 'WhatsApp', p: 'Ej.: 0981 123 456', tipo: 'tel', norm: normalizarWhatsapp },
 { n: 'edificio', t: 'Edificio', tipo: 'select', p: 'Sin edificio', op: D.EDIFICIOS },
 { n: 'depto', t: 'Departamento', p: 'Ej.: 704' },
 { n: 'trabajadores', t: 'Personal habitual', tipo: 'lista', ids: true, agregar: 'Agregar persona', sub: [{ n: 'nombre', t: 'Nombre', p: 'Nombre y apellido', req: true }, { n: 'cedula', t: 'C.I.', p: 'Cédula', im: 'numeric' }, { n: 'whatsapp', t: 'WhatsApp', p: 'WhatsApp', tipo: 'tel', ancho: true, norm: normalizarWhatsapp }] },
 { n: 'descripcion', t: 'Descripción (al dorso)', p: 'Servicios, horarios, observaciones', tipo: 'editor' }
];

const formTercerizado = x => abrirFormulario({
 titulo: x ? 'Editar tercerizado' : 'Nuevo tercerizado',
 campos: CAMPOS_TERC,
 valores: x ?? {},
 guardar: datos => { D.guardar('tercerizados', { ...(x ?? D.nuevoTercerizado()), ...datos }); emitir('datos'); }
});

const COLORES = ['Blanco', 'Negro', 'Gris', 'Plata', 'Rojo', 'Azul', 'Celeste', 'Verde', 'Amarillo', 'Naranja', 'Café', 'Beige', 'Burdeos', 'Dorado', 'Morado', 'Rosado', 'Grafito'];

const CAMPOS_RES = [
 { n: 'edificio', t: 'Edificio', tipo: 'select', p: 'Elegir edificio', req: true, op: D.EDIFICIOS, mitad: true },
 { n: 'piso', t: 'Piso', p: 'Ej.: 5', mitad: true },
 { n: 'depto', t: 'Departamento', p: 'Ej.: 301', req: true, mitad: true },
 { n: 'hijos', t: 'Hay niños en el departamento', tipo: 'switch' },
  { n: 'personas', t: 'Personas (la primera es la titular)', tipo: 'lista', ids: true, etiqueta: ['nombre', 'apellido'], agregar: 'Agregar persona', min: 1, minMsg: 'Agrega al menos una persona', sub: [
  { n: 'nombre', t: 'Nombre', p: 'Nombre', req: true },
  { n: 'apellido', t: 'Apellido', p: 'Apellido' },
  { n: 'whatsapp', t: 'WhatsApp', p: 'WhatsApp', tipo: 'tel', ancho: true, norm: normalizarWhatsapp },
  { n: 'eslogan', t: 'Rol', p: 'Ej.: Titular, hijo…', ancho: true }
 ]},
 { n: 'vehiculos', t: 'Vehículos', tipo: 'lista', ids: true, agregar: 'Agregar vehículo', sub: [
  { n: 'patente', t: 'Patente', p: 'Patente', req: true, norm: normalizarPatente },
  { n: 'marca', t: 'Marca y modelo', p: 'Marca y modelo', req: true },
  { n: 'color', t: 'Color', p: 'Elegir', tipo: 'select', op: COLORES },
  { n: 'placa', t: 'Placa', p: 'Automática', tipo: 'select', op: [['nacional', 'Nacional'], ['mercosur', 'Mercosur']] },
  { n: 'conductor', t: 'Conductor', p: 'La titular', tipo: 'select', fuente: 'personas', ancho: true },
  { n: 'estac', t: 'Estacionamiento', p: 'Ej.: Planta baja · 12', ancho: true },
  { n: 'eslogan', t: 'Detalle', p: 'Ej.: Auto del titular', ancho: true }
 ] },
 { n: 'mascotas', t: 'Mascotas', tipo: 'lista', agregar: 'Agregar mascota', sub: [
  { n: 'especie', t: 'Especie', p: 'Especie', tipo: 'select', op: D.ESPECIES, req: true },
  { n: 'nombre', t: 'Nombre', p: 'Nombre' }
 ] },
 { n: 'descripcion', t: 'Descripción (al dorso)', p: 'Observaciones del departamento', tipo: 'editor' }
];

// Un solo formulario para todo el departamento: sus datos, personas, vehículos y mascotas.
// Personas y vehículos conservan su id para no perder los registros ni los conductores.
const formResidente = x => abrirFormulario({
 titulo: x ? `Editar departamento ${x.depto}` : 'Nuevo residente',
 campos: CAMPOS_RES,
 valores: x ? { ...x, vehiculos: (x.vehiculos || []).map(v => ({ ...v, conductor: v.conductores?.[0] || '' })) } : {},
 guardar: datos => {
  const r = x ?? D.nuevoResidente();
  const repetido = D.todos('residentes').some(o => o.id !== r.id && o.edificio === datos.edificio && clave(o.depto) === clave(datos.depto));
  if (repetido) throw new Error('Ese departamento ya existe. Edítalo desde cualquiera de sus tarjetas.');

  const otras = D.todos('residentes').filter(o => o.id !== r.id).flatMap(o => (o.vehiculos || []).map(v => v.patente));
  const nuevas = datos.vehiculos.map(v => v.patente);
  const dup = nuevas.find((p, i) => nuevas.indexOf(p) !== i || otras.includes(p));
  if (dup) throw new Error(`La patente ${dup} ya está registrada.`);

  const personas = datos.personas.map(f => ({ ...(r.personas?.find(p => p.id === f.id) ?? D.nuevaPersona()), ...f }));
  const ids = personas.map(p => p.id);
  const vehiculos = datos.vehiculos.map(({ conductor, ...f }) => {
   const prev = r.vehiculos?.find(v => v.id === f.id);
   const todos = [conductor, ...(prev?.conductores || [])].filter((id, i, a) => id && ids.includes(id) && a.indexOf(id) === i);
   return { ...(prev ?? D.nuevoVehiculo()), ...f, conductores: todos.length ? todos : [ids[0]] };
  });
  D.guardar('residentes', { ...r, ...datos, personas, vehiculos });
  emitir('datos');
 }
});

function editar(b) {
 const { cat, persona, res } = b.dataset;
 if (cat === 'personal') return formPersonal(D.obtener('personal', persona));
 if (cat === 'tercerizados') return formTercerizado(D.obtener('tercerizados', persona));
 formResidente(D.obtener('residentes', res));
};

export function iniciarArchivos() {
 acciones({
  eliminar,
  editar,
  nuevoPersonal: () => formPersonal(),
  nuevoResidente: () => formResidente(),
  nuevoTercerizado: () => formTercerizado()
 });
}
