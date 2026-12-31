import {estado, EDIFICIOS, nuevoId} from './datos.js';
import {esc, soloNum, clave, iniciales, patenteVisible, nombreCompleto, normalizarWhatsapp, contenido, planas} from './utiles.js';
import {hace, hora, horas, cuando, fechaLarga} from './fechas.js';

/* ctx (lo arma estado.js): { ultimos: {personas: Map, vehiculos: Map}, enCurso: Map,
   unidades: Map, colores: {rojo: '#c62828', ...} } */
const ctxBase = c => ({ ultimos: null, enCurso: null, unidades: null, colores: {}, ...c });

const ETIQUETA = { residentes: 'Residente', personal: 'Personal', tercerizados: 'Tercerizado' };
const TIPOS_TERC = {
 empresa: ['Empresa', 'bi-building'],
 limpieza: ['Limpieza', 'bi-brush'],
 empleada: ['Empleada', 'bi-house-door'],
 independiente: ['Independiente', 'bi-tools']
};

const tipoPlaca = p => /^[A-Z]{4}\d{3}$/.test(p) ? 'mercosur' : 'nacional';

// ===================== Piezas pequeñas =====================
export const patente = (p, tipo) => (tipo || tipoPlaca(p)) === 'mercosur'
 ? `<div class="patente mercosur"><span class="pais">Paraguay <span class="bandera"></span></span><span class="numero">${esc(patenteVisible(p))}</span></div>`
 : `<div class="patente nacional"><span class="pais"><span class="bandera"></span> Paraguay</span><span class="numero">${esc(patenteVisible(p))}</span></div>`;

const waNum = tel => soloNum(normalizarWhatsapp(tel).valor);
const wa = (tel, txt = 'WhatsApp', clase = 'boton-wa') => waNum(tel) ?
 `<a href="https://wa.me/${waNum(tel)}" target="_blank" rel="noopener" class="boton boton-mediano ${clase} bi-whatsapp bi-mr5">${txt}</a>` : '';
const telefono = tel => waNum(tel) ? `<div class="grupo-boton grupo-boton-horizontal">${wa(tel)}</div>` : '';

// Fila = [título, valor ya escapado, clase del th, nota]. Sin valor la fila no se dibuja; sin filas, tampoco la tabla
const tabla = filas => {
 const f = filas.filter(r => r[1]);
 return f.length ? `<table class="tabla-info"><tbody>${f.map(([t, v, cls = '', nota = '']) => nota
  ? `<tr><th class="${cls}"><strong>${esc(t)}</strong><span>${esc(nota)}</span></th><td>${v}</td></tr>`
  : `<tr><th${cls ? ` class="${cls}"` : ''}>${esc(t)}</th><td>${v}</td></tr>`).join('')}</tbody></table>` : '';
};

const mascotas = r => (r.mascotas || []).map(m => esc(m.especie) + (m.nombre ? ': ' + esc(m.nombre) : '')).join('<br>');

// «5» → «5 piso»; «0», «PB» o «Planta baja» → «Planta baja»; cualquier otro texto se muestra tal como se escribió
const pisoTexto = piso => {
 const t = String(piso ?? '').trim();
 if (/^(0|pb|p\.?\s?b\.?|planta\s*baja)$/i.test(t)) return 'Planta baja';
 return /^\d+$/.test(t) ? `${t} piso` : t;
};

// ¿La persona es hijo o hija? (se lee en su rol)
const esHijo = p => /\bhij[oa]s?\b/i.test(p?.eslogan || '');

// persona: si es hijo o hija, no tiene sentido decir que el departamento «tiene hijos»
const tablaUnidad = (r, persona) => r ? tabla([
 r.piso ? [r.edificio, esc(pisoTexto(r.piso))] : ['Edificio', esc(r.edificio)],
 ['Departamento', esc(r.depto), 'bi-key bi-mr5'],
 ['Hijos', r.hijos && !esHijo(persona) ? 'SÍ' : ''],
 ['Mascota', mascotas(r)]
]) : '';

const tablaVehiculo = v => tabla([
 ['Marca y modelo', esc(v.marca), 'bi-car-front bi-mr5'],
 //['Patente', esc(v.patente), 'patente', v.patenteNota],
 ['Patente', esc(patenteVisible(v.patente)), 'patente', v.patenteNota],
 ['Color', esc(v.color)],
 ['Estacionamiento', esc(v.estac), 'estacionamiento', v.estacNota]
]);

// Fondo con el color del vehículo y texto blanco o negro según contraste
// Texto oscuro o claro según el contraste real con el color del vehículo.
// velo: cuánto blanco se le suma; el frente de la tarjeta tiene un degradado blanco encima y el reverso no.
const luz = c => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const tintaSobre = (hex, velo = 0) => {
 const n = parseInt(hex.slice(1), 16);
 const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(c => c + (255 - c) * velo);
 const L = 0.2126 * luz(r) + 0.7152 * luz(g) + 0.0722 * luz(b);
 return 1.05 / (L + 0.05) > (L + 0.05) / 0.0556 ? 'var(--tinta-clara)' : 'var(--tinta-oscura)';
};

const estiloVehiculo = (v, ctx) => {
 const hex = ctx.colores[clave(v.color)];
 return /^#[0-9a-f]{6}$/i.test(hex || '') ? `--c-fondo:${hex};--c-tinta:${tintaSobre(hex)};--c-tinta-frente:${tintaSobre(hex, 0.45)};--c-borde:var(--borde-vehiculo)` : '';
};

// En casa / Salió hace… (tiempos.js lo mantiene al día con [data-fecha])
const tiempo = reg => reg?.tipo === 'Ingreso'
 ? `<strong class="tiempo bi-house bi-mr5">En casa</strong>`
 : reg
  ? `<time class="tiempo bi-clock-history bi-mr5" datetime="${esc(reg.fecha)}" data-fecha="${esc(reg.fecha)}" data-pre="Salió">${esc(hace(reg.fecha))}</time>`
  : `<strong class="tiempo bi-dash-circle bi-mr5">Sin registros</strong>`;

const botonMov = (tipo, p, o) => {
 const ing = tipo === 'Ingreso';
 const ico = o.veh ? 'bi-car-front-fill' : ing ? 'bi-box-arrow-in-right' : 'bi-box-arrow-right';
 return `<button type="button" class="boton boton-mediano ${ing ? 'boton-verde' : 'boton-rojo'} ${ico} bi-mr5" data-accion="movimiento" data-mov="${tipo}" data-modo="${o.veh ? 'Vehículo' : 'A pie'}" data-res="${esc(o.res?.id || '')}" data-persona="${esc(p.id)}" data-veh="${esc(o.veh?.id || '')}">${ing ? 'Entrada' : 'Salida'}</button>`;
};

// Una persona de la lista. o: {res, veh, ctx, eslogan, archivo}
const liPersona = (p, o) => {
 const nombre = `<strong class="nombre bi-person-fill bi-mr5">${esc(nombreCompleto(p) || 'Sin nombre')}</strong>`;
 const eslogan = o.eslogan ? `<strong class="eslogan">${esc(o.eslogan)}</strong>` : '';
 if (o.archivo) return `<li><div class="grupo-nombre"><div class="nombre-flex">${nombre}</div>${eslogan}</div>${telefono(p.whatsapp)}</li>`;
 const reg = o.ctx.ultimos?.personas.get(p.id);
 return `<li class="${estado(reg)}"><div class="grupo-nombre"><div class="nombre-flex">${nombre}${tiempo(reg)}</div>${eslogan}</div>
  <div class="grupo-boton grupo-boton-horizontal">${botonMov('Salida', p, o)}${botonMov('Ingreso', p, o)}${wa(p.whatsapp)}</div></li>`;
};

// Personas del departamento: primero las que conducen el vehículo (la primera es la titular)
const ordenar = (v, r) => {
 const ps = r.personas || [], ids = v.conductores || [];
 return [...ids.map(id => ps.find(p => p.id === id)).filter(Boolean), ...ps.filter(p => !ids.includes(p.id))];
};

// ===================== Carcasa con frente y dorso =====================
const carcasa = (clase, frente, atras, extra = '', estilo = '') => `<article class="tarjeta ${clase}"${estilo ? ` style="${estilo}"` : ''}><div class="tarjeta-caja">
 <div class="tarjeta-cuerpo">${frente}
  <div class="grupo-boton grupo-boton-horizontal"><button type="button" class="boton boton-chico boton-blanco boton-info bi-info-lg bi-mr5" data-accion="tarjetaGiro">Más info</button></div>
 </div>
 <div class="tarjeta-trasera"><div class="tarjeta-cuerpo">${atras}</div>
  <div class="grupo-boton grupo-boton-horizontal"><button type="button" class="boton boton-mediano boton-blanco boton-altGiro bi-chevron-left bi-mr5" data-accion="tarjetaVolver">Atrás</button>${extra}</div>
 </div></div></article>`;

const dorso = (titulo, sub, desc) => `<h3 class="nombre">${esc(titulo)}</h3>${sub ? `<strong class="eslogan">${esc(sub)}</strong>` : ''}
 <div class="texto texto-rico">${desc ? contenido(desc) : 'Sin descripción.'}</div>`;

// Editar y eliminar: solo en Archivos
const botonesArchivo = ids => `<button type="button" class="boton boton-mediano boton-azul bi-pencil bi-mr5" data-accion="editar" ${ids}>Editar</button>
 <button type="button" class="boton boton-mediano boton-rojo bi-clipboard-x bi-mr5" data-accion="eliminar" ${ids}>Eliminar</button>`;
const idsDe = (cat, r, p, v) => `data-cat="${cat}" data-res="${esc(r?.id || '')}" data-persona="${esc(p?.id || '')}" data-veh="${esc(v?.id || '')}"`;

// ===================== Tarjetas de residentes =====================
// Vehículo: fondo del color del vehículo, una patente, personas del departamento (la primera es la titular)
export const tarjetaVehiculo = (v, r, c = {}, o = {}) => {
 const ctx = ctxBase(c);
 const personas = ordenar(v, r);
 const lista = personas.map(p => liPersona(p, { res: r, veh: v, ctx, archivo: o.archivo, eslogan: p.eslogan })).join('');
 const frente = `${o.archivo ? '<span class="etiqueta bi-car-front bi-mr5">Vehículo</span>' : ''}
  <div class="tarjeta-titular">${patente(v.patente, v.placa)}<div class="grupo-nombre"><strong class="nombre">${esc(v.marca)}</strong>${v.eslogan ? `<strong class="eslogan">${esc(v.eslogan)}</strong>` : ''}</div></div>
  <ul class="lista lista-familia lista-plegable">${lista}</ul>${tablaUnidad(r)}${tablaVehiculo(v)}`;
 const atras = dorso(`${v.marca} · ${v.patente}`, nombreCompleto(personas[0]), v.descripcion || r.descripcion);
 return carcasa(`${o.archivo ? 'tarjeta-archivo' : 'tarjeta-resultado'} tarjeta-vehiculo tarjeta-residente`, frente, atras,
  o.archivo ? botonesArchivo(idsDe('residentes', r, null, v)) : '', estiloVehiculo(v, ctx));
};

// Persona residente: una tarjeta única por persona
export const tarjetaPersona = (p, r, c = {}, o = {}) => {
 const ctx = ctxBase(c);
 const li = liPersona(p, { res: r, veh: null, ctx, archivo: o.archivo, eslogan: p.eslogan });
 const frente = `${o.archivo ? '<span class="etiqueta bi-person bi-mr5">Residente</span>' : ''}
  <ul class="lista lista-familia lista-plegable">${li}</ul>${tablaUnidad(r, p)}`;
 return carcasa(`${o.archivo ? 'tarjeta-archivo' : 'tarjeta-resultado'} tarjeta-persona tarjeta-residente`, frente,
  dorso(nombreCompleto(p), p.eslogan, r.descripcion), o.archivo ? botonesArchivo(idsDe('residentes', r, p, null)) : '');
};

// ===================== Personal (credencial con turno) =====================
export const tarjetaPersonal = (x, c = {}, o = {}) => {
 const ctx = ctxBase(c);
 const clase = `${o.archivo ? 'tarjeta-archivo' : 'tarjeta-resultado'} tarjeta-personal`;
 const etiqueta = '<span class="etiqueta bi-person-badge bi-mr5">Personal</span>';
 const cabeza = `<div class="ficha-cabeza"><div class="logo-empresa">${esc(iniciales(nombreCompleto(x)))}</div>
  <div class="grupo-nombre"><strong class="nombre">${esc(nombreCompleto(x))}</strong>${x.cargo ? `<strong class="eslogan">${esc(x.cargo)}</strong>` : ''}</div></div>`;
 const atras = dorso(nombreCompleto(x), x.cargo, x.descripcion);

 if (o.archivo) {
  return carcasa(clase, `${etiqueta}${cabeza}${telefono(x.whatsapp)}${tabla([['Cargo', esc(x.cargo)], ['Horario', x.entrada && x.salida ? `${esc(x.entrada)} – ${esc(x.salida)}` : '']]) }`, atras, botonesArchivo(idsDe('personal', null, x, null)));
 }
 const turnos = ctx.enCurso?.get(x.id) || [];
 const curso = turnos.map(v => `<div class="ficha-bloque curso">
  <strong class="bi-clock-history bi-mr5">En turno <time data-desde="${esc(v.entrada)}">${esc(horas(v.entrada))}</time> h</strong>
  <span class="texto">Ingresó ${esc(hora(v.entrada))}</span>
  <button type="button" class="boton boton-mediano boton-rojo bi-box-arrow-right bi-mr5" data-accion="visitaSalida" data-visita="${esc(v.id)}">Registrar salida</button></div>`).join('');
 const entrada = turnos.length ? '' : `<button type="button" class="boton boton-mediano boton-verde bi-box-arrow-in-right bi-mr5" data-accion="turnoEntrada" data-id="${esc(x.id)}">Registrar ingreso</button>`;
 return carcasa(clase, `${etiqueta}${cabeza}${telefono(x.whatsapp)}${curso}${entrada}`, atras);
};

// ===================== Tercerizados: ficha de trabajo (Buscar) y ficha fija (Archivos) =====================
const etiquetaTerc = x => {
 const [t, ico] = TIPOS_TERC[x.tipo] || TIPOS_TERC.empresa;
 return `<span class="etiqueta ${ico} bi-mr5">${t}</span>`;
};

const cabezaTerc = x => `<div class="ficha-cabeza"><div class="logo-empresa">${x.logo ? `<img src="${esc(x.logo)}" alt="">` : esc(iniciales(x.nombre))}</div>
 <div class="grupo-nombre"><strong class="nombre">${esc(x.nombre)}</strong>${x.eslogan ? `<strong class="eslogan">${esc(x.eslogan)}</strong>` : ''}</div></div>`;

// Fila de una persona nueva que ingresa (movimientos.js la usa para «Agregar persona»); se guarda en su empresa
export const filaTrabajador = (t = {}) => `<li class="trabajador">
 <input class="campo" data-campo="trabajador-nombre" placeholder="Nombre y apellido" autocomplete="off" value="${esc(t.nombre)}">
 <input class="campo" data-campo="trabajador-cedula" placeholder="Cédula" inputmode="numeric" autocomplete="off" value="${esc(t.cedula)}">
 <input class="campo" data-campo="trabajador-whatsapp" placeholder="WhatsApp" type="tel" inputmode="tel" autocomplete="off" value="${esc(t.whatsapp)}">
 <button type="button" class="boton boton-chico boton-rojo bi-x-lg" data-accion="trabajadorMenos" aria-label="Quitar"></button></li>`;

// Persona ya guardada en la empresa: se marca quién ingresa, sin volver a escribir sus datos
const personalGuardado = (t, marcado) => `<li class="trabajador-fijo"><label class="personal-opcion"><input type="checkbox" data-campo="trabajador-sel" value="${esc(t.id)}"${marcado ? ' checked' : ''}>
 <span class="nombre">${esc(t.nombre)}</span>${t.cedula ? `<span class="CI"><span>C.I.</span> ${esc(t.cedula)}</span>` : ''}</label>${wa(t.whatsapp, '', 'boton-borde-wa')}</li>`;

// Visitas en curso de esta empresa, con su cronómetro. Si ingresaron varios, cada uno puede salir por separado
const enCurso = (x, ctx) => (ctx.enCurso?.get(x.id) || []).map(v => {
 const varios = (v.trabajadores || []).length > 1;
 const gente = (v.trabajadores || []).map((t, i) => `<li><span class="nombre bi-person-fill bi-mr5">${esc(t.nombre)}</span>
  ${t.salida ? `<span class="texto">salió ${esc(hora(t.salida))}</span>` : varios ? `<button type="button" class="boton boton-chico boton-rojo bi-box-arrow-right bi-mr5" data-accion="trabajadorSalida" data-visita="${esc(v.id)}" data-idx="${i}">Salida</button>` : ''}</li>`).join('');
 return `<div class="ficha-bloque curso">
 <strong class="bi-clock-history bi-mr5">Trabajando <time data-desde="${esc(v.entrada)}">${esc(horas(v.entrada))}</time> h</strong>
 <span class="texto">${esc([v.edificio, v.depto && `Depto ${v.depto}`].filter(Boolean).join(' · '))} · Entró ${esc(hora(v.entrada))}</span>
 ${gente ? `<ul class="lista-plana personal-curso">${gente}</ul>` : ''}
 <button type="button" class="boton boton-mediano boton-rojo bi-box-arrow-right bi-mr5" data-accion="visitaSalida" data-visita="${esc(v.id)}">${varios ? 'Salida de todos' : 'Registrar salida'}</button></div>`;
}).join('');

// Ficha en blanco para rellenar y registrar la entrada
const formVisita = (x, oculto) => {
 const fijo = x.tipo === 'empleada';
 const guardados = x.trabajadores || [];
 const solos = x.tipo === 'empleada' || x.tipo === 'independiente'; // la empresa es una sola persona: ya viene marcada
 const filas = guardados.length || fijo ? [] : [{ nombre: x.tipo === 'independiente' ? x.nombre : '' }];
 return `<div class="ficha-form ficha-bloque"${oculto ? ' hidden' : ''}>
  <strong>${x.tipo === 'independiente' ? 'Llamado por' : 'Destino'}</strong>
  <div class="grupo-boton grupo-boton-horizontal">
   <select class="campo" data-campo="edificio"${fijo ? ' disabled' : ''}>${EDIFICIOS.map(e => `<option${e === x.edificio ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select>
   <input class="campo" data-campo="depto" placeholder="Depto." inputmode="numeric" autocomplete="off" value="${esc(x.depto)}"${fijo ? ' disabled' : ''}>
  </div>
  <strong>Personal que ingresa</strong>
  ${guardados.length ? `<ul class="personal-guardado">${guardados.map(t => personalGuardado(t, solos)).join('')}</ul>` : ''}
  <ul class="trabajadores">${filas.map(t => filaTrabajador(t)).join('')}</ul>
  ${fijo ? '' : `<button type="button" class="boton boton-chico boton-blanco bi-plus-lg bi-mr5" data-accion="trabajadorMas">${guardados.length ? 'Agregar persona nueva' : 'Agregar persona'}</button>`}
  <strong>Detalles</strong>
  <textarea class="campo" data-campo="descripcion" rows="2" placeholder="Descripción del trabajo"></textarea>
  <button type="button" class="boton boton-mediano boton-verde bi-box-arrow-in-right bi-mr5" data-accion="visitaEntrada" data-id="${esc(x.id)}">Registrar entrada</button>
 </div>`;
};

export const tarjetaTercerizado = (x, c = {}, o = {}) => {
 const ctx = ctxBase(c);
 const clase = `${o.archivo ? 'tarjeta-archivo' : 'tarjeta-resultado'} tarjeta-tercerizado tercerizado-${x.tipo}`;
 const atras = dorso(x.nombre, x.eslogan, x.descripcion);

 if (o.archivo) {
  const hab = (x.trabajadores || []).map(t => esc(t.nombre) + (t.cedula ? ' · ' + esc(t.cedula) : '')).join('<br>');
  const frente = `${etiquetaTerc(x)}${cabezaTerc(x)}${telefono(x.whatsapp)}${tabla([
   ['Edificio', esc(x.edificio)],
   ['Departamento', esc(x.depto), 'bi-key bi-mr5'],
   [x.tipo === 'empresa' ? 'Personal' : 'Personal habitual', hab]
  ])}`;
  return carcasa(clase, frente, atras, botonesArchivo(idsDe('tercerizados', null, x, null)));
 }

 const curso = enCurso(x, ctx);
 const nueva = curso ? '<button type="button" class="boton boton-chico boton-blanco bi-plus-lg bi-mr5" data-accion="visitaNueva">Nueva visita</button>' : '';
 return carcasa(clase, `${etiquetaTerc(x)}${cabezaTerc(x)}${telefono(x.whatsapp)}${curso}${nueva}${formVisita(x, !!curso)}`, atras);
};

// Una tarjeta según el tipo de item (búsqueda y Archivos)
export const tarjetaItem = (it, c = {}, o = {}) =>
 it.tipo === 'persona' ? tarjetaPersona(it.x, it.r, c, o)
 : it.tipo === 'vehiculo' ? tarjetaVehiculo(it.x, it.r, c, o)
 : it.tipo === 'personal' ? tarjetaPersonal(it.x, c, o)
 : tarjetaTercerizado(it.x, c, o);

// ===================== Registros (casi opacos) =====================
const historial = (iso, pre) => `<div class="historial"><span class="tiempo">
 <time class="tiempo-hora bi-clock bi-mr5" datetime="${esc(iso)}">${esc(hora(iso))}</time> —
 <time class="tiempo-hace" datetime="${esc(iso)}" data-fecha="${esc(iso)}" data-pre="${esc(pre)}">${esc(pre)} ${esc(hace(iso))}</time></span>
 <time class="fecha bi-calendar-date bi-mr5" datetime="${esc(iso)}">Registrado: ${esc(fechaLarga(iso))}</time></div>`;

const botonImprimir = (tipo, id) => `<button type="button" class="boton boton-mediano boton-blanco bi-printer bi-mr5" data-accion="imprimir" data-tipo="${tipo}" data-id="${esc(id)}">Imprimir</button>`;

// Registro de un residente (entrada o salida, a pie o con vehículo)
export const tarjetaRegistro = (r, c = {}) => {
 const ctx = ctxBase(c);
 const u = ctx.unidades?.get(r.resId) ?? null;
 const p = u?.personas.find(x => x.id === r.personaId) ?? { nombre: r.nombre, whatsapp: r.whatsapp };
 const v = u?.vehiculos.find(x => x.id === r.vehiculoId) ?? (r.patente ? { patente: r.patente, placa: r.placa, marca: r.marca, color: r.color } : null);
 const ing = r.tipo === 'Ingreso';
 const titular = v ? `<div class="tarjeta-titular">${patente(v.patente, v.placa)}<div class="grupo-nombre"><strong class="nombre">${esc(v.marca)}</strong>${v.eslogan ? `<strong class="eslogan">${esc(v.eslogan)}</strong>` : ''}</div></div>` : '';
 const persona = `<ul class="lista grupo-familia"><li><div class="grupo-nombre"><div class="nombre-flex">
  <strong class="nombre bi-person-fill bi-mr5">${esc(nombreCompleto(p))}</strong>${p.eslogan ? `<strong class="eslogan">${esc(p.eslogan)}</strong>` : ''}</div>
  ${wa(p.whatsapp, 'WhatsApp', 'boton-borde-wa')}</div></li></ul>`;
 const frente = `${historial(r.fecha, ing ? 'Entró' : 'Salió')}
  <strong class="eslogan">${ing ? 'Entrada' : 'Salida'} · ${esc(r.modo)}</strong>${titular}${persona}
  ${u ? tablaUnidad(u, p) : tabla([['Edificio', esc(r.edificio)], ['Departamento', esc(r.depto), 'bi-key bi-mr5']])}`;
 const atras = `<h3 class="nombre">Fecha y hora</h3><p class="texto">${esc(cuando(r.fecha))}</p>`;
 return carcasa(`tarjeta-registro tarjeta-residente ${ing ? 'casa' : 'fuera'}`, frente, atras, botonImprimir('registro', r.id));
};

// Registro de una visita de tercerizados o de un turno del personal
export const tarjetaVisita = (v, c = {}) => {
 const personal = v.categoria === 'personal';
 const curso = !v.salida;
 const tipoTxt = personal ? 'Personal' : (TIPOS_TERC[v.tipo] || TIPOS_TERC.empresa)[0];
 const duracion = curso
  ? `<strong class="duracion bi-clock-history bi-mr5">${personal ? 'En turno' : 'Trabajando'} <time data-desde="${esc(v.entrada)}">${esc(horas(v.entrada))}</time> Hs</strong>`
  : `<strong class="duracion bi-clock-history bi-mr5">Salió ${esc(hora(v.salida))} · ${esc(horas(v.entrada, v.salida))} horas trabajado</strong>`;
 const n = (v.trabajadores || []).length;
 const gente = n ? `<div class="ficha-lista"><strong>${n === 1 ? 'Un personal' : `${n} personales`}:</strong>
  <ul class="lista-plana">${v.trabajadores.map(t => `<li><strong class="nombre bi-person-fill bi-mr5">${esc(t.nombre)}</strong>${t.cedula ? `<strong class="CI"><span>C.I.</span> ${esc(t.cedula)}</strong>` : ''}${t.salida && t.salida !== v.salida ? `<span class="texto">salió ${esc(hora(t.salida))}</span>` : ''}${wa(t.whatsapp, '', 'boton-borde-wa')}</li>`).join('')}</ul></div>` : '';
 const frente = `${historial(v.entrada, 'Entró')}
  <div class="grupo-nombre"><div class="nombre-flex"><strong class="nombre bi-person-fill bi-mr5">${esc(v.nombre)}</strong><strong class="eslogan">${esc(tipoTxt)}</strong></div>
  ${wa(v.whatsapp, 'WhatsApp', 'boton-borde-wa')}</div>
  ${duracion}
  ${personal ? '' : tabla([['Edificio', esc(v.edificio)], ['Departamento', esc(v.depto), 'bi-key bi-mr5']])}
  ${gente}${v.descripcion ? `<p class="texto">${esc(v.descripcion)}</p>` : ''}`;
 const atras = `<h3 class="nombre">Entrada</h3><p class="texto">${esc(cuando(v.entrada))}</p>
  ${v.salida ? `<h3 class="nombre">Salida</h3><p class="texto">${esc(cuando(v.salida))}</p>` : '<p class="texto">Todavía en curso.</p>'}`;
 return carcasa(`tarjeta-registro ${personal ? 'tarjeta-personal' : 'tarjeta-tercerizado'} ${curso ? 'entrante' : 'saliente'}`, frente, atras, botonImprimir('visita', v.id));
};

// ===================== Visitas y eventos =====================
export const TIPOS_EVENTO = {
 visita: { nombre: 'Visita', icono: 'bi-people', cierra: 'Cerrar visita' },
 terraza: { nombre: 'Terraza', icono: 'bi-sun-fill', cierra: 'Cerrar evento' },
 evento: { nombre: 'Evento', icono: 'bi-calendar-date', cierra: 'Cerrar evento' }
};

// Estado de cada invitado: 0 adentro, 1 por llegar, 2 ya salió
const estadoInvitado = i => i.salida ? 2 : i.entrada ? 0 : 1;

const filaInvitado = (e, i) => {
 const est = estadoInvitado(i);
 const cuando_ = est === 2 ? `${hora(i.entrada)} → ${hora(i.salida)}` : est === 0 ? `entró ${hora(i.entrada)}` : e.fin ? 'sin registro' : 'por llegar';
 const boton = e.fin ? '' : est === 1
  ? `<button type="button" class="boton boton-chico boton-verde bi-box-arrow-in-right bi-mr5" data-accion="invitadoEntrada" data-evento="${esc(e.id)}" data-inv="${esc(i.id)}">Entrada</button>`
  : est === 0 ? `<button type="button" class="boton boton-chico boton-rojo bi-box-arrow-right bi-mr5" data-accion="invitadoSalida" data-evento="${esc(e.id)}" data-inv="${esc(i.id)}">Salida</button>` : '';
 return `<li class="${['dentro', 'espera', 'salio'][est]}" data-k="${esc(clave(`${i.nombre} ${i.cedula}`))}"><span class="nombre bi-person-fill bi-mr5">${esc(i.nombre)}</span>${i.cedula ? `<span class="CI"><span>C.I.</span> ${esc(i.cedula)}</span>` : ''}<span class="texto">${esc(cuando_)}</span>${boton}</li>`;
};

// Una visita o un evento: una sola tarjeta con todas sus personas (entrada y salida de cada una)
export const tarjetaEvento = (e, c = {}) => {
 const tipo = TIPOS_EVENTO[e.tipo] || TIPOS_EVENTO.evento;
 const cerrado = !!e.fin;
 const inv = e.invitados || [];
 const adentro = inv.filter(i => i.entrada && !i.salida).length;
 const ingresaron = inv.filter(i => i.entrada).length;
 const lista = [...inv].sort((a, b) => estadoInvitado(a) - estadoInvitado(b));
 const contador = `${e.esperados ? `Ingresaron ${ingresaron} de ${e.esperados}` : `Ingresaron ${ingresaron}`}${cerrado ? '' : ` · Adentro ${adentro}`}`;
 const duracion = cerrado
  ? `<strong class="duracion bi-clock-history bi-mr5">Terminó ${esc(hora(e.fin))} Hs — hace ${esc(horas(e.inicio, e.fin))} Hs</strong>`
  : `<strong class="duracion bi-clock-history bi-mr5">En curso <time data-desde="${esc(e.inicio)}">${esc(horas(e.inicio))}</time> h</strong>`;
 const frente = `<span class="etiqueta ${tipo.icono} bi-mr5">${esc(tipo.nombre)}</span>
  ${historial(e.inicio, '')}
  <div class="grupo-nombre"><div class="nombre-flex"><strong class="nombre ${tipo.icono} bi-mr5">${esc(e.titulo || tipo.nombre)}</strong><strong class="eslogan">Recibe ${esc(e.anfitrion)}</strong></div>
  ${wa(e.whatsapp, 'WhatsApp', 'boton-borde-wa')}</div>
  ${duracion}
  ${tabla([['Edificio', esc(e.edificio)], ['Departamento', esc(e.depto), 'bi-key bi-mr5']])}
  <div class="ficha-bloque ficha-evento"><strong>${esc(contador)}</strong>
   ${inv.length > 6 ? '<input type="search" class="invitado-buscar" data-filtro-invitados placeholder="Buscar invitado…" autocomplete="off" aria-label="Buscar invitado">' : ''}
   ${lista.length ? `<ul class="invitados">${lista.map(i => filaInvitado(e, i)).join('')}</ul>` : '<p class="texto">Todavía no hay personas anotadas.</p>'}
   ${cerrado ? '' : `<div class="invitado-nuevo">
    <input class="campo" data-campo="inv-nombre" placeholder="Nombre y apellido" autocomplete="off">
    <input class="campo" data-campo="inv-cedula" placeholder="Cédula" inputmode="numeric" autocomplete="off">
    <button type="button" class="boton boton-chico boton-verde bi-plus-lg bi-mr5" data-accion="invitadoAgregar" data-evento="${esc(e.id)}">Registrar entrada</button></div>
   <button type="button" class="boton boton-mediano boton-rojo bi-box-arrow-right bi-mr5" data-accion="eventoCerrar" data-evento="${esc(e.id)}">${esc(tipo.cierra)}</button>`}
  </div>`;
 const atras = `<h3 class="nombre">${esc(e.titulo || tipo.nombre)}</h3><strong class="eslogan">${esc(tipo.nombre)} · recibe ${esc(e.anfitrion)}</strong>
  <p class="texto">Inicio: ${esc(cuando(e.inicio))}</p>
  <p class="texto">${cerrado ? `Fin: ${esc(cuando(e.fin))}` : 'Todavía en curso.'}</p>
  ${e.descripcion ? `<p class="texto">${esc(e.descripcion)}</p>` : ''}`;
 return carcasa(`tarjeta-registro tarjeta-evento ${cerrado ? 'saliente' : 'entrante'}`, frente, atras, botonImprimir('evento', e.id));
};

// Hoja del día: un movimiento por evento y, al imprimir un evento, uno por invitado
export const filaDiaEvento = e => {
 const tipo = TIPOS_EVENTO[e.tipo] || TIPOS_EVENTO.evento;
 const inv = e.invitados || [];
 return {
  t: e.inicio,
  hora: `${hora(e.inicio)} → ${e.fin ? hora(e.fin) : 'en curso'}`,
  mov: tipo.nombre,
  quien: e.titulo ? `${e.titulo} · ${e.anfitrion}` : e.anfitrion,
  lugar: [e.edificio, e.depto && `Depto ${e.depto}`].filter(Boolean).join(' · '),
  detalle: e.tipo === 'visita' ? inv.map(i => i.nombre).join(', ') : `${inv.filter(i => i.entrada).length}${e.esperados ? ` de ${e.esperados}` : ''} invitados`
 };
};

export const filaDiaInvitado = i => ({
 t: i.entrada || i.salida || '',
 hora: i.entrada ? `${hora(i.entrada)} → ${i.salida ? hora(i.salida) : 'adentro'}` : 'no llegó',
 mov: 'Invitado',
 quien: i.nombre,
 lugar: i.cedula ? `C.I. ${i.cedula}` : '',
 detalle: ''
});


// ===================== Hojas de impresión =====================
// La hoja es independiente de la tarjeta: aquí se elige qué se imprime (sin valor, la línea no sale)
const TITULO_IMPRESION = 'Portería de Legacy';

const CAMPOS_REGISTRO = [
 ['Fecha y hora', r => cuando(r.fecha)],
 ['Movimiento', r => `${r.tipo === 'Ingreso' ? 'Entrada' : 'Salida'} · ${r.modo}`],
 ['Persona', r => r.nombre],
 ['Categoría', r => ETIQUETA[r.categoria]],
 ['Edificio', r => r.edificio],
 ['Departamento', r => r.depto],
 ['Patente', r => r.patente],
 ['Vehículo', r => [r.marca, r.color].filter(Boolean).join(' · ')]
];

const CAMPOS_VISITA = [
 ['Nombre', v => v.nombre],
 ['Tipo', v => v.categoria === 'personal' ? 'Personal' : (TIPOS_TERC[v.tipo]?.[0] ?? '')],
 ['Entrada', v => cuando(v.entrada)],
 ['Salida', v => v.salida ? cuando(v.salida) : 'En curso'],
 ['Tiempo', v => `${horas(v.entrada, v.salida)} horas`],
 ['Edificio', v => v.edificio],
 ['Departamento', v => v.depto],
 ['Personal', v => (v.trabajadores || []).map(t => t.cedula ? `${t.nombre} (C.I. ${t.cedula})` : t.nombre).join(', ')],
 ['Detalles', v => v.descripcion]
];

const hojaBase = (campos, d) => {
 const filas = campos.map(([t, f]) => [t, f(d)]).filter(([, x]) => x);
 return `<div class="hoja"><h2>${esc(TITULO_IMPRESION)}</h2>
  <dl class="hoja-datos">${filas.map(([t, x]) => `<dt>${esc(t)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>
  <p class="hoja-pie">Impreso ${esc(cuando(new Date().toISOString()))}</p></div>`;
};

// Hoja del día: una fila por movimiento, en el orden en que se registró, sin bordes (como la tarjeta).
// Cada fila: {hora, mov, quien, lugar, detalle}. Para cambiar lo que sale, se edita aquí.
export const filaDiaRegistro = r => ({
 t: r.fecha, hora: hora(r.fecha),
 mov: `${r.tipo === 'Ingreso' ? 'Entrada' : 'Salida'} · ${r.modo}`,
 quien: r.nombre,
 lugar: [r.edificio, r.depto && `Departamento ${r.depto}`].filter(Boolean).join(' · '),
 detalle: [r.patente && patenteVisible(r.patente), r.marca, r.color].filter(Boolean).join(' · ')
});

export const filaDiaVisita = v => ({
 t: v.entrada,
 hora: `${hora(v.entrada)} → ${v.salida ? hora(v.salida) : 'en curso'}`,
 mov: v.categoria === 'personal' ? 'Personal' : (TIPOS_TERC[v.tipo] || TIPOS_TERC.empresa)[0],
 quien: v.nombre,
 lugar: [v.edificio, v.depto && `Departamento ${v.depto}`].filter(Boolean).join(' · '),
 detalle: [(v.trabajadores || []).map(t => t.nombre).filter(Boolean).join(', '), v.descripcion].filter(Boolean).join(' · ')
});

export const hojaDia = ({ titulo, detalle, filas, resumen }) => `<div class="hoja hoja-dia"><h2>${esc(TITULO_IMPRESION)}</h2>
 <p class="hoja-subtitulo"><strong>${esc(titulo)}</strong><br>${esc(detalle)}<br><small>Impreso ${esc(cuando(new Date().toISOString()))}</small></p>
 <table class="hoja-tabla">
  <thead><tr><th>Hora</th><th>Movimiento</th><th>Persona</th><th>Lugar</th><th>Detalle</th></tr></thead>
  <tbody>${filas.map(f => `<tr><td class="h-hora">${esc(f.hora)}</td><td class="h-mov">${esc(f.mov)}</td><td class="h-quien">${esc(f.quien)}</td><td class="h-lugar">${esc(f.lugar)}</td><td class="h-detalle">${esc(f.detalle)}</td></tr>`).join('')}</tbody>
 </table>
 <p class="hoja-resumen">${esc(resumen)}</p></div>`;
 
export const hojaRegistro = r => hojaBase(CAMPOS_REGISTRO, r);
export const hojaVisita = v => hojaBase(CAMPOS_VISITA, v);

// Vista previa: la misma hoja que se imprime
export const vistaImpresionHtml = hoja => `<div id="vistaImpresion"><div class="vista-barra grupo-boton grupo-boton-horizontal">
 <button type="button" class="boton boton-mediano boton-blanco bi-x-lg bi-mr5" data-accion="cerrarVista">Cerrar</button>
 <select class="boton boton-mediano boton-blanco" id="formatoHoja"><option value="ticket">Ticket 80 mm</option><option value="a4">Hoja A4</option></select>
 <button type="button" class="boton boton-mediano boton-verde bi-printer bi-mr5" data-accion="imprimirVista">Imprimir</button>
</div>${hoja}</div>`;

// ===================== Alertas y avisos =====================
export const alertaCuentaHtml = ({ clase = '', titulo, detalle = '', segundos }) => `<div class="alerta ${esc(clase)}" role="alert">
 <strong class="alerta-titulo">${esc(titulo)}</strong>
 <span class="alerta-detalle">${esc(detalle)}</span>
 <div class="alerta-barra"><i style="animation-duration:${Number(segundos)}s"></i></div>
 <div class="grupo-boton grupo-boton-horizontal">
  <button type="button" class="boton boton-mediano boton-rojo bi-x-lg bi-mr5" data-accion="alertaCancelar">Cancelar</button>
  <button type="button" class="boton boton-mediano boton-verde bi-check-lg bi-mr5" data-accion="alertaGuardar">Guardar ya</button>
 </div></div>`;

export const avisoHtml = (texto, clase = 'fuera') => `<div class="alerta ${esc(clase)}" role="alert"><strong class="alerta-titulo">${esc(texto)}</strong></div>`;

// ===================== Listas =====================
export const toggleListaHtml = () => '<button type="button" class="boton boton-chico boton-borde-blanco lista-toggle bi-mr5"></button>';
export const separadorHtml = texto => `<h3 class="titulo separador">${esc(texto)}</h3>`;
export const vacioHtml = texto => `<p class="vacio">${esc(texto)}</p>`;
export const notaHtml = texto => `<p class="nota">${esc(texto)}</p>`;
export const masHtml = (lista, restantes) => `<button type="button" class="boton boton-mediano boton-blanco bi-chevron-down bi-mr5" data-accion="verMas" data-lista="${esc(lista)}">Mostrar más (${restantes})</button>`;


// ===================== Editor de texto =====================
// Barra de herramientas. Para agregar una herramienta: una entrada aquí y su función en HERR (editor.js)
export const BARRA_EDITOR = [
 [{ h: 'negrita', i: 'bi-type-bold', t: 'Negrita' }, { h: 'cursiva', i: 'bi-type-italic', t: 'Cursiva' }],
 [{ h: 'num', i: 'bi-list-ol', t: 'Lista 1. 2. 3.' }, { h: 'letras', x: 'a.', t: 'Lista a. b. c.' }, { h: 'vinetas', i: 'bi-list-ul', t: 'Viñetas' }],
 [{ h: 'tabla', i: 'bi-table', t: 'Insertar tabla' }, { h: 'fila', x: '+ Fila', t: 'Agregar fila' }, { h: 'col', x: '+ Col', t: 'Agregar columna' }, { h: 'quitarTabla', i: 'bi-trash', t: 'Quitar tabla' }],
 [{ h: 'reglamento', i: 'bi-link-45deg', x: 'Reglamento', t: 'Enlace a un reglamento' }]
];

const editorBoton = b => `<button type="button" class="editor-boton${b.i ? ' ' + b.i : ''}${b.i && b.x ? ' bi-mr5' : ''}" data-herr="${b.h}" title="${b.t}" aria-label="${b.t}">${b.x || ''}</button>`;

// El texto siempre vive dentro de un párrafo
const editorInicial = v => {
 const h = contenido(v) || '<br>';
 return /^<(p|ol|ul|table)\b/.test(h) ? h : `<p>${h}</p>`;
};

// Campo para formulario.js: { n, t, p, tipo: 'editor', req }
export const editorHtml = (c, v = '') => `<div class="campo editor" data-editor="${c.n}">
 <span>${esc(c.t)}${c.req ? ' *' : ''}</span>
 <div class="editor-barra" role="toolbar">${BARRA_EDITOR.map(g => `<div class="editor-grupo">${g.map(editorBoton).join('')}</div>`).join('')}</div>
 <div class="editor-menu" hidden></div>
 <div class="editor-area texto-rico" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="${esc(c.p || '')}">${editorInicial(v)}</div>
</div>`;

export const TABLA_EDITOR = '<thead><tr><th>Columna 1</th><th>Columna 2</th></tr></thead><tbody><tr><td><br></td><td><br></td></tr></tbody>';
export const CELDA_VACIA = '<td><br></td>';

export const menuReglamentosHtml = lista => lista.length
 ? `<p class="editor-menu-titulo">Enlazar con el reglamento:</p><input type="search" class="boton boton-chico boton-blanco editor-buscar" placeholder="Buscar reglamento…" autocomplete="off">${lista.map(r => `<button type="button" class="editor-opcion" data-regl="${esc(r.id)}" data-k="${esc(clave(r.titulo))}">${esc(r.titulo)}</button>`).join('')}`
 : notaHtml('Todavía no hay reglamentos.');


// ===================== Formularios (ventana <dialog>) =====================
// Lista de filas que se agregan y se quitan. c.sub: [{n, t, p, im, req}]
const subCampoHtml = (s, v) => {
 const val = v[s.n] ?? '', cls = 'boton boton-mediano boton-blanco';
 if (s.tipo === 'editor') return `<div class="fila-ancho">${editorHtml(s, val)}</div>`;
 let control;
 if (s.tipo === 'textarea') control = `<textarea class="${cls}" data-sub="${s.n}" placeholder="${esc(s.p)}" rows="3">${esc(val)}</textarea>`;
 else if (s.tipo !== 'select') control = `<input class="${cls}" data-sub="${s.n}" placeholder="${esc(s.p)}" type="${s.tipo || 'text'}" inputmode="${s.im || 'text'}" value="${esc(val)}" autocomplete="off">`;
 else {
  const ops = [...(s.op || [])];
  if (val && !ops.some(o => [].concat(o)[0] === val)) ops.push(val);
  control = `<select class="${cls}" data-sub="${s.n}"${s.fuente ? ` data-fuente="${s.fuente}" data-vacio="${esc(s.p)}"` : ''}>${s.p ? `<option value="">${esc(s.p)}</option>` : ''}${ops.map(o => { const [ov, ot = ov] = [].concat(o); return `<option value="${esc(ov)}"${ov === val ? ' selected' : ''}>${esc(ot)}</option>`; }).join('')}</select>`;
 }
 return `<label${s.ancho ? ' class="fila-ancho"' : ''}><span>${esc(s.t)}</span>${control}</label>`;
};

export const filaListaHtml = (c, v = {}) => {
 const id = v.id || (c.ids ? nuevoId() : '');
 return `<li class="fila-lista"${id ? ` data-id="${esc(id)}"` : ''}><div class="fila-campos">${c.sub.map(s => subCampoHtml(s, v)).join('')}</div><button type="button" class="boton boton-mediano boton-rojo bi-x-lg" data-quitar aria-label="Quitar"></button></li>`;
};

const listaCampoHtml = (c, v) => `<fieldset class="campo" data-lista="${c.n}"><legend>${esc(c.t)}</legend>
 <ul class="lista-campo">${(v || []).map(x => filaListaHtml(c, x)).join('')}</ul>
 <button type="button" class="boton boton-chico boton-blanco bi-plus-lg bi-mr5" data-agregar>${esc(c.agregar || 'Agregar')}</button></fieldset>`;

// c.si: {campo, es} muestra el campo solo si ese otro campo vale «es» (varios valores separados por coma)
const siAttr = c => c.si ? ` data-si-campo="${c.si.campo}" data-si-es="${esc(c.si.es)}"` : '';

// Casillas en forma de botones (días de la semana, personal…). c.op: [valor, texto]; c.atajos: [[texto, [valores]]]
const chipsHtml = (c, v) => `<fieldset class="campo" data-chips="${c.n}"${siAttr(c)}><legend>${esc(c.t)}</legend>
 ${c.atajos ? `<div class="chips-atajos">${c.atajos.map(([t, vals]) => `<button type="button" class="boton boton-chico boton-blanco" data-atajo="${vals.join(',')}">${esc(t)}</button>`).join('')}</div>` : ''}
 <div class="chips">${c.op.map(o => { const [val, txt = val] = [].concat(o); return `<label class="chip"><input type="checkbox" name="${c.n}" value="${esc(val)}"${(v || []).map(String).includes(String(val)) ? ' checked' : ''}><span>${esc(txt)}</span></label>`; }).join('') || '<span class="nota">No hay opciones todavía</span>'}</div></fieldset>`;

// Opciones de un desplegable: [valor, texto] o un grupo { grupo: 'Residentes', op: [...] }
const opcionesHtml = (op, v) => op.map(o => {
 if (o?.grupo) return `<optgroup label="${esc(o.grupo)}">${opcionesHtml(o.op, v)}</optgroup>`;
 const [val, txt = val] = [].concat(o);
 return `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(txt)}</option>`;
}).join('');

// Opciones de un desplegable que se llena con las filas de otra lista: filas = [[id, texto]]
export const opcionesFuenteHtml = (vacio, filas) => `<option value="">${esc(vacio)}</option>` + filas.map(([id, texto]) => `<option value="${esc(id)}">${esc(texto)}</option>`).join('');

// Desplegable con buscador: el botón muestra la opción elegida y el valor va en un campo oculto
const selectorCampoHtml = (c, v = '') => {
 const actual = planas(c.op).find(([val]) => val === v);
 return `<label class="campo"><span>${esc(c.t)}</span>
  <input type="hidden" name="${c.n}" value="${esc(actual ? v : '')}">
  <button type="button" class="boton boton-mediano boton-blanco selector-boton" data-buscar="${c.n}">${esc(actual ? actual[1] : c.p || 'Elegir')}</button></label>`;
};

export const selectorPanelHtml = () => `<div class="selector-panel" hidden><div class="selector-cabeza"><strong class="selector-titulo"></strong><button type="button" class="formulario-x bi-x-lg" data-selector-cerrar aria-label="Cerrar"></button></div>
 <input type="search" class="boton boton-mediano boton-blanco selector-buscar" placeholder="Buscar…" autocomplete="off" enterkeyhint="done">
 <div class="selector-lista"></div></div>`;

// Lista de opciones del buscador (c.op igual que un select, con grupos)
export const selectorListaHtml = (c, valor) => {
 const opcion = ([val, txt]) => `<button type="button" class="selector-opcion${val === valor ? ' activa' : ''}" data-valor="${esc(val)}" data-k="${esc(clave(txt))}">${esc(txt)}</button>`;
 const seccion = (titulo, ops) => `<div class="selector-seccion">${titulo ? `<p class="selector-grupo">${esc(titulo)}</p>` : ''}${ops.map(opcion).join('')}</div>`;
 const sueltas = c.op.filter(o => !o?.grupo).map(o => [].concat(o));
 return `<button type="button" class="selector-opcion selector-vacio${valor ? '' : ' activa'}" data-valor="">${esc(c.p || 'Sin elegir')}</button>`
  + (sueltas.length ? seccion('', sueltas) : '')
  + c.op.filter(o => o?.grupo).map(g => seccion(g.grupo, planas(g.op))).join('');
};

const campoHtml = (c, v = '') => {
 const { n, t, p = '', tipo = 'text', req, op = [] } = c;
 if (tipo === 'lista') return listaCampoHtml(c, v);
 if (tipo === 'chips') return chipsHtml(c, v);
 if (tipo === 'editor') return editorHtml(c, v);
 if (tipo === 'buscar') return selectorCampoHtml(c, v);
 if (tipo === 'switch') return `<label class="campo interruptor"${siAttr(c)}><input type="checkbox" name="${n}"${v ? ' checked' : ''}><span class="interruptor-pista"></span><span>${esc(t)}</span></label>`;
 const r = req ? ' required' : '';
 const cls = 'class="boton boton-mediano boton-blanco"';
 const control = tipo === 'textarea' ?
  `<textarea ${cls} name="${n}" placeholder="${esc(p)}" rows="3"${r}>${esc(v)}</textarea>` :
  tipo === 'select' ?
  `<select ${cls} name="${n}"${r}>${p ? `<option value="">${esc(p)}</option>` : ''}${opcionesHtml(op, v)}</select>` :
  `<input ${cls} name="${n}" placeholder="${esc(p)}" type="${tipo}" value="${esc(v)}"${r} autocomplete="off">`;
 return `<label class="campo${c.mitad ? ' campo-mitad' : ''}"${siAttr(c)}><span>${esc(t)}${req ? ' *' : ''}</span>${control}</label>`;
};

// La ventana completa. estructura: campos (un {tipo: 'grupo', campos} solo cambia cómo se ven)
export const formularioHtml = ({ titulo, estructura, valores = {} }) => `<dialog class="formulario"><form>
 <header class="formulario-cabeza"><h2>${esc(titulo)}</h2><button type="button" class="formulario-x bi-x-lg" data-cerrar aria-label="Cerrar"></button></header>
 ${estructura.map(c => c.tipo === 'grupo' ? `<div class="campo-grupo grupo-boton grupo-boton-horizontal">${c.campos.map(x => campoHtml(x, valores[x.n])).join('')}</div>` : campoHtml(c, valores[c.n])).join('')}
 <p class="formulario-error" hidden></p>
 <div class="grupo-boton grupo-boton-horizontal">
  <button type="submit" class="boton boton-mediano boton-verde">Guardar</button>
  <button type="button" class="boton boton-mediano boton-blanco" data-cerrar>Cancelar</button>
 </div></form></dialog>`;


// ===================== Información: contador, reglamentos y tareas =====================
// Contador y botón «Nuevo» de la cabecera (.head) de Información
export const contadorNuevoHtml = ({ n, uno, varios, accion, texto }) => `<h3 class="titulo">${n} ${n === 1 ? uno : varios}</h3>
 <button type="button" class="boton boton-chico boton-blanco bi-plus bi-mr5" data-accion="${accion}">${esc(texto)}</button>`;

// Editar y eliminar de las tarjetas de Información; extra: botones que van antes
const accionesInfoHtml = (editar, eliminar, id, extra = '') => `<div class="info-acciones">${extra}
  <button type="button" class="boton boton-chico boton-blanco bi-pencil" data-accion="${editar}" data-id="${esc(id)}" aria-label="Editar"></button>
  <button type="button" class="boton boton-chico boton-blanco bi-clipboard-x" data-accion="${eliminar}" data-id="${esc(id)}" aria-label="Eliminar"></button>
 </div>`;

const reglamentoHtml = (r, i) => `<article class="tarjeta tarjeta-info muro-${i % 6}" id="reglamento-${esc(r.id)}"><div class="tarjeta-cuerpo">
 <div class="info-cabeza">
  <strong>${r.peso === 'principal' ? '<i class="bi-pin-angle-fill marca-principal" aria-label="Principal"></i>' : ''}${esc(r.titulo)}</strong>
  ${accionesInfoHtml('reglamentoEditar', 'reglamentoEliminar', r.id)}
 </div>
 <ol class="lista">${(r.condiciones || []).map(c => `<li><div class="texto-rico">${contenido(c)}</div></li>`).join('')}</ol>
</div></article>`;

export const reglamentosHtml = lista => lista.length
 ? `<div class="tarjetas">${lista.map(reglamentoHtml).join('')}</div>`
 : notaHtml('Todavía no hay reglamentos. Toca «Nuevo» para agregar el primero.');

const iconoTareaHtml = icono => `<i class="bi-${esc(icono || 'bookmark-check-fill')}"></i>`;

// Hasta 3 iconos en la casilla; si hay más, 2 iconos y «+N»
const iconosDiaHtml = iconos => iconos.length <= 3
 ? iconos.map(iconoTareaHtml).join('')
 : iconos.slice(0, 2).map(iconoTareaHtml).join('') + `<b>+${iconos.length - 2}</b>`;

// Un día del calendario. c: {fecha, dia, delMes}; iconos: los de las tareas de ese día
export const diaCasillaHtml = ({ c, hoy, sel, iconos }) => `<button type="button" class="dia${c.delMes ? '' : ' dia-fuera'}${c.fecha === hoy ? ' dia-hoy' : ''}${c.fecha === sel ? ' dia-sel' : ''}" data-accion="tareaDia" data-dia="${c.fecha}"><span>${c.dia}</span><span class="dia-iconos">${iconosDiaHtml(iconos)}</span></button>`;

// Una tarea en el panel del día. nota: «de … para …»; repite: «Cada Lun, Mié» o «Una vez»
export const tareaItemHtml = ({ t, hecha, esHoy, nota, repite, horaHecha }) => `<li class="tarea-item${hecha ? ' tarea-hecha' : ''}" id="tarea-${esc(t.id)}">${iconoTareaHtml(t.icono)}
 <div class="tarea-texto"><strong>${esc(t.titulo)}</strong>
 ${nota ? `<small class="tarea-de bi-chat-left-text bi-mr5">Nota ${esc(nota)}</small>` : ''}
  <small>${t.hora ? esc(t.hora) + ' · ' : ''}${esc(repite)}${hecha ? ` · Realizada ${esc(horaHecha)}` : ''}</small>
  ${t.descripcion ? `<div class="texto-rico">${contenido(t.descripcion)}</div>` : ''}</div>
 ${accionesInfoHtml('tareaEditar', 'tareaEliminar', t.id, esHoy ? `<button type="button" class="boton boton-chico boton-blanco bi-${hecha ? 'arrow-counterclockwise' : 'check2-circle'}" data-accion="tareaAlternar" data-id="${esc(t.id)}" aria-label="${hecha ? 'Desmarcar' : 'Marcar como realizada'}"></button>` : '')}
 </li>`;

// Calendario (izquierda) y tareas del día (derecha). semanas e items llegan ya dibujados
export const calendarioHtml = ({ solo, mesTxt, anterior, siguiente, diasSemana, semanas, activa, movil, abierto, fechaTxt, items }) => `<div class="calendario${solo ? ' solo-semana' : ''}">
  <div class="calendario-mes">
   <button type="button" class="boton boton-chico boton-blanco bi-chevron-left" data-accion="tareaMes" data-paso="-1" aria-label="${esc(anterior)}"></button>
   <strong>${esc(mesTxt)}</strong>
   <button type="button" class="boton boton-chico boton-blanco bi-chevron-right" data-accion="tareaMes" data-paso="1" aria-label="${esc(siguiente)}"></button>
  </div>
  <div class="calendario-semana">${diasSemana.map(s => `<span>${esc(s)}</span>`).join('')}</div>
  <div class="calendario-dias">${semanas.map((s, i) => `<div class="semana${i === activa ? ' semana-activa' : ''}">${s.join('')}</div>`).join('')}</div>
  <div class="calendario-pie">
   <button type="button" class="boton boton-chico boton-blanco" data-accion="tareaHoy">Hoy</button>
   ${movil ? `<button type="button" class="boton boton-chico boton-blanco bi-chevron-${abierto ? 'up' : 'down'} bi-mr5" data-accion="tareaToggle">${abierto ? 'Ver semana' : 'Ver mes'}</button>` : ''}
  </div>
 </div>
 <div class="tareas-dia">
  <div class="tareas-dia-cabeza"><strong>${esc(fechaTxt)}</strong></div>
  ${items.length ? `<ul class="lista-tareas">${items.join('')}</ul>` : '<p class="nota">No hay tareas para este día.</p>'}
 </div>`;

// Alerta fija bajo la cabecera. nota: «de … para …»; mas: cuántas tareas más esperan; minutos: [[15, '15 min'], …]
export const alertaTareaHtml = ({ t, nota, mas, sonido, menu, minutos }) => `<i class="bi-bell-fill alerta-tarea-icono"></i>
  <div class="alerta-tarea-texto" data-accion="alertaTareaVer" data-id="${esc(t.id)}" role="button" tabindex="0" title="Ver la tarea">
  <strong>${nota ? `<span class="alerta-de">Nota ${esc(nota)}:</span> ` : ''}${esc(t.titulo)}</strong>
  <small>${t.hora ? esc(t.hora) : ''}${mas > 0 ? ` · +${mas} más` : ''}</small></div>
  <div class="alerta-tarea-botones">
  <button type="button" class="boton boton-chico boton-blanco bi-volume-${sonido ? 'up' : 'mute'}-fill" data-accion="alertaSonido" aria-label="${sonido ? 'Silenciar alertas' : 'Activar sonido de alertas'}"></button>
   <button type="button" class="boton boton-chico boton-verde boton-hecha bi-check-lg bi-mr5" data-accion="alertaTareaHecha" data-id="${esc(t.id)}">Alerta de tarea realizada</button>
   <button type="button" class="boton boton-chico boton-azul bi-clock bi-mr5" data-accion="alertaTareaPosponer">Posponer:</button>
  </div>
  ${menu ? `<div class="alerta-tarea-menu">${minutos.map(([m, txt]) => `<button type="button" class="boton boton-chico boton-azul" data-accion="alertaTareaMinutos" data-id="${esc(t.id)}" data-min="${m}">${esc(txt)}</button>`).join('')}</div>` : ''}`;


// ===================== Apariencia (temas de color) =====================
// temas: [[nombre, texto]]. Los colores de cada muestra salen de --tema-NOMBRE-… en tema.css
export const temaMuestrasHtml = temas => temas.map(([n, txt]) => `<button type="button" class="boton boton-blanco tema-muestra" data-accion="tema" data-tema="${esc(n)}" aria-pressed="false"><span class="tema-bola" style="--m-cabecera:var(--tema-${esc(n)}-cabecera);--m-fondo:var(--tema-${esc(n)}-fondo)"></span><span>${esc(txt)}</span></button>`).join('');

// ===================== Sonido de las alertas =====================
export const tonosHtml = (tonos, actual) => tonos.map(t => `<button type="button" class="boton boton-mediano boton-blanco tono-boton bi-bell-fill bi-mr5" data-accion="alertaTono" data-tono="${esc(t.id)}" aria-pressed="${t.id === actual}">${esc(t.nombre)}</button>`).join('');
