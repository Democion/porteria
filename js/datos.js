/* MODELO (todo se guarda en localStorage, una clave por tabla: «porteria:<tabla>»)
 residentes:   {id, edificio, piso, depto, descripcion, hijos, personas:[{id,nombre,eslogan,whatsapp}],
                mascotas:[{especie,nombre}],
                vehiculos:[{id,patente,patenteNota,placa,marca,eslogan,color,estac,estacNota,descripcion,conductores:[personaId]}]}
 personal:     {id, nombre, eslogan, cargo, whatsapp, descripcion}
 tercerizados: {id, tipo:'empresa'|'limpieza'|'empleada'|'independiente', nombre, logo, eslogan, whatsapp,
                descripcion, trabajadores:[{nombre,cedula}], edificio, depto}
 registros:    {id, fecha, categoria:'residentes', resId, personaId, nombre, whatsapp, tipo:'Ingreso'|'Salida',
                modo:'A pie'|'Vehículo', vehiculoId, patente, placa, marca, color, edificio, depto}
 visitas:      {id, categoria:'personal'|'tercerizados', sujetoId, nombre, whatsapp, tipo, edificio, depto,
                trabajadores:[{nombre,cedula}], descripcion, entrada, salida|null}   (salida null = en curso)
 ultimos:      {personas:{id:{tipo,fecha}}, vehiculos:{id:{tipo,fecha}}}   (estado actual; no se borra con los días)
 reglamentos:  {id, titulo, texto, fecha}
 tareas:       {id, titulo, descripcion, fecha, hecha}
*/
import { ahora, haceHoras } from './fechas.js';

// Los registros y las visitas se guardan durante este número de días (hoy y los anteriores)
export const DIAS_REGISTROS = 3;

export const TABLAS_ARCHIVO = ['residentes', 'personal', 'tercerizados', 'reglamentos', 'tareas'];
export const TABLAS_MOVIMIENTO = ['registros', 'visitas', 'eventos', 'ultimos'];

const PREFIJO = 'porteria:';
const vacio = t => t === 'ultimos' ? { personas: {}, vehiculos: {} } : [];

// --- Lectura y escritura ---
export const leerTabla = t => {
 try { return JSON.parse(localStorage.getItem(PREFIJO + t)) ?? vacio(t); }
 catch { return vacio(t); }
};

export const escribirTabla = (t, valor) => {
 try { localStorage.setItem(PREFIJO + t, JSON.stringify(valor)); }
 catch { throw new Error('No hay espacio para guardar en este dispositivo'); }
};

export const nuevoId = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// --- CRUD genérico (tablas de lista) ---
export const todos = t => leerTabla(t);
export const obtener = (t, id) => leerTabla(t).find(x => x.id === id) ?? null;

export const guardar = (t, x) => {
 x.id ??= nuevoId();
 const lista = leerTabla(t);
 const i = lista.findIndex(y => y.id === x.id);
 if (i < 0) lista.push(x); else lista[i] = x;
 escribirTabla(t, lista);
 return x;
};

export const borrar = (t, id) => escribirTabla(t, leerTabla(t).filter(x => x.id !== id));
export const vaciar = t => escribirTabla(t, vacio(t));
export const borrarTodo = () => [...TABLAS_ARCHIVO, ...TABLAS_MOVIMIENTO].forEach(t => localStorage.removeItem(PREFIJO + t));

// --- Meta (preferencias pequeñas) ---
export const leerMeta = (clave, defecto = null) => JSON.parse(localStorage.getItem(PREFIJO + 'meta') ?? '{}')[clave] ?? defecto;
export const guardarMeta = (clave, valor) => {
 const m = JSON.parse(localStorage.getItem(PREFIJO + 'meta') ?? '{}');
 m[clave] = valor;
 localStorage.setItem(PREFIJO + 'meta', JSON.stringify(m));
};

// --- Fábricas de objetos nuevos ---
export const nuevoResidente = (d = {}) => ({ id: nuevoId(), edificio: '', piso: '', depto: '', descripcion: '', hijos: false, personas: [], mascotas: [], vehiculos: [], ...d });

export const nuevaPersona = (d = {}) => ({ id: nuevoId(), nombre: '', apellido: '', eslogan: '', whatsapp: '', ...d });

export const nuevoVehiculo = (d = {}) => ({ id: nuevoId(), patente: '', patenteNota: '', placa: '', marca: '', eslogan: '', color: '', estac: '', estacNota: '', descripcion: '', conductores: [], ...d });

export const nuevoPersonal = (d = {}) => ({ id: nuevoId(), nombre: '', apellido: '', eslogan: '', cargo: '', whatsapp: '', descripcion: '', ...d });

export const nuevoTercerizado = (d = {}) => ({ id: nuevoId(), tipo: 'empresa', nombre: '', logo: '', eslogan: '', whatsapp: '', descripcion: '', trabajadores: [], edificio: '', depto: '', ...d });

export const nuevaVisita = (d = {}) => ({ id: nuevoId(), categoria: 'tercerizados', sujetoId: '', nombre: '', whatsapp: '', tipo: '', edificio: '', depto: '', trabajadores: [], descripcion: '', entrada: ahora(), salida: null, ...d });

// --- Regla de los tres días (progresiva) ---
// Cada registro se conserva 3 días (72 horas) desde su hora. No se borra un día completo de golpe:
// al ingresar un registro nuevo se quitan los que ya pasaron ese límite, que en un día normal es uno por cada nuevo.
// Abrir la app no borra nada. Las visitas en curso (sin salida) nunca se borran.
export const limpiarViejos = () => {
 const limite = haceHoras(DIAS_REGISTROS * 24);
 const regs = leerTabla('registros');
 const vigentes = regs.filter(r => r.fecha >= limite);
 if (vigentes.length !== regs.length) escribirTabla('registros', vigentes);
 const visitas = leerTabla('visitas');
 const activas = visitas.filter(v => !v.salida || v.salida >= limite);
 if (activas.length !== visitas.length) escribirTabla('visitas', activas);
 
  const eventos = leerTabla('eventos');
 const vigentes2 = eventos.filter(e => !e.fin || e.fin >= limite); // un evento abierto no se borra
 if (vigentes2.length !== eventos.length) escribirTabla('eventos', vigentes2);
 
};

// --- Registros de residentes (entrada o salida por persona) ---
export const registrar = r => {
 limpiarViejos();
 const reg = guardar('registros', { fecha: ahora(), ...r });
 const u = leerTabla('ultimos');
 const marca = { tipo: reg.tipo, fecha: reg.fecha };
 u.personas[reg.personaId] = marca;
 if (reg.vehiculoId) u.vehiculos[reg.vehiculoId] = marca;
 escribirTabla('ultimos', u);
 return reg;
};

// 'casa' si el último registro fue un ingreso; sin registro, 'fuera'
export const estado = reg => reg?.tipo === 'Ingreso' ? 'casa' : 'fuera';

// Último movimiento de cada persona y vehículo (no depende de los tres días)
export const mapaUltimos = () => {
 const u = leerTabla('ultimos');
 return { personas: new Map(Object.entries(u.personas)), vehiculos: new Map(Object.entries(u.vehiculos)) };
};

// --- Visitas de tercerizados y turnos del personal ---
export const abrirVisita = d => {
 limpiarViejos();
 return guardar('visitas', nuevaVisita(d));
};

// Salida de toda la visita: los que aún estaban adentro salen a esta misma hora
export const cerrarVisita = id => {
 const v = obtener('visitas', id);
 if (!v || v.salida) return v;
 v.salida = ahora();
 (v.trabajadores || []).forEach(t => { t.salida ||= v.salida; });
 return guardar('visitas', v);
};

// Salida de una sola persona de la visita (posición i); cuando sale la última, la visita se cierra
export const salidaTrabajador = (id, i) => {
 const v = obtener('visitas', id);
 const t = v?.trabajadores?.[i];
 if (!t || t.salida) return v;
 t.salida = ahora();
 if (v.trabajadores.every(x => x.salida)) v.salida = t.salida;
 return guardar('visitas', v);
};

// Cada persona del personal de una empresa necesita un id (los datos anteriores no lo tenían)
export const asegurarIdsPersonal = () => {
 const empresas = leerTabla('tercerizados');
 let cambio = false;
 empresas.forEach(e => (e.trabajadores || []).forEach(t => { if (!t.id) { t.id = nuevoId(); cambio = true; } }));
 if (cambio) escribirTabla('tercerizados', empresas);
};

// --- Configuración fija (mientras no se use config.json) ---
export const COLORES = {
 blanco: '#ffffff', negro: '#000000', gris: '#808080', plata: '#c0c0c0', plateado: '#c0c0c0',
 rojo: '#c62828', azul: '#1e56b8', celeste: '#6ec6ff', verde: '#2e7d32', amarillo: '#fbc02d',
 naranja: '#ef6c00', cafe: '#6d4c41', marron: '#6d4c41', beige: '#d7c4a3', burdeos: '#6d1b2b',
 vino: '#6d1b2b', dorado: '#c9a227', morado: '#6a1b9a', rosado: '#f06292', bordo: '#800000', grafito: '#414141'
};
export const EDIFICIOS = ['Legacy 1', 'Legacy 2'];
export const ESPECIES = ['Perro', 'Gato', 'Ave', 'Conejo', 'Hámster', 'Pez', 'Otro'];

// --- Visitas a un departamento y eventos de residentes (cumpleaños, alquiler de la terraza…) ---
// tipo: 'visita' | 'terraza' | 'evento'. invitados: [{id, nombre, cedula, entrada, salida}]
// Sin «entrada» el invitado está en la lista previa y todavía no llegó.
export const nuevoEvento = (d = {}) => ({
 id: d.id ?? nuevoId(), tipo: d.tipo || 'visita', titulo: d.titulo || '',
 resId: d.resId || '', personaId: d.personaId || '', anfitrion: d.anfitrion || '', whatsapp: d.whatsapp || '',
 edificio: d.edificio || '', depto: d.depto || '', esperados: Math.max(0, +d.esperados || 0), descripcion: d.descripcion || '',
 inicio: d.inicio || ahora(), fin: '',
 invitados: (d.invitados || []).map(i => ({ id: i.id || nuevoId(), nombre: i.nombre || '', cedula: i.cedula || '', entrada: i.entrada || '', salida: '' }))
});

export const abrirEvento = d => {
 limpiarViejos();
 return guardar('eventos', nuevoEvento(d));
};

// Entrada o salida de un invitado (que: 'entrada' | 'salida')
export const marcarInvitado = (eventoId, invitadoId, que) => {
 const e = obtener('eventos', eventoId);
 const i = e?.invitados.find(x => x.id === invitadoId);
 if (!i) return e;
 if (que === 'entrada' && !i.entrada) i.entrada = ahora();
 if (que === 'salida' && i.entrada && !i.salida) i.salida = ahora();
 return guardar('eventos', e);
};

// Invitado que llega sin estar en la lista previa: entra en este momento
export const agregarInvitado = (eventoId, { nombre, cedula = '' }) => {
 const e = obtener('eventos', eventoId);
 if (!e) return null;
 e.invitados.push({ id: nuevoId(), nombre, cedula, entrada: ahora(), salida: '' });
 return guardar('eventos', e);
};

// Cierra el evento: los que seguían adentro salen a esta hora
export const cerrarEvento = id => {
 const e = obtener('eventos', id);
 if (!e || e.fin) return e;
 e.fin = ahora();
 e.invitados.forEach(i => { if (i.entrada && !i.salida) i.salida = e.fin; });
 return guardar('eventos', e);
};


