// Tareas: calendario, panel del día y formulario.
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { abrirFormulario } from './formulario.js';
import { ahora, hora, hoyTexto, mesDe, nombreMes, casillasMes, diaSemana, sumarDias, fechaLarga } from './fechas.js';
import { $, emitir, alEmitir, nombreCompleto } from './utiles.js';
import { contadorNuevoHtml, diaCasillaHtml, tareaItemHtml, calendarioHtml } from './plantilla.js';
import { navegarYEsperar } from './navegacion.js';

const SEMANA = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']];
const ICONOS = [['bookmark-check-fill', 'Tarea'], ['brush-fill', 'Limpieza'], ['droplet-fill', 'Regar'], ['key-fill', 'Llaves'], ['lightning-charge-fill', 'Generadores'], ['arrow-down-up', 'Ascensores'], ['sun-fill', 'Terraza'], ['bell-fill', 'Aviso']];

const MOVIL = matchMedia('(max-width: 599px) and (orientation: portrait)'); // celular vertical
let mes = mesDe(hoyTexto()); // primer día del mes que se está viendo
let sel = hoyTexto();        // día elegido
let abierto = false;         // celular vertical: false = solo la semana, true = mes completo

const soloSemana = () => MOVIL.matches && !abierto;

// Tareas de un día: las de esa fecha y las semanales que caen en ese día de la semana
export const delDia = (todas, f) => todas
 .filter(t => t.tipo === 'semanal' ? (t.dias || []).includes(diaSemana(f)) : t.fecha === f)
 .sort((a, b) => (a.hora || '') < (b.hora || '') ? -1 : 1);
 
 // Guarda una tarea (hechas y pospuestas por fecha) y borra lo que tenga más de 60 días
function guardarTarea(t) {
 const limite = sumarDias(hoyTexto(), -60);
 for (const m of [t.hechas, t.pospuestas]) for (const k of Object.keys(m)) if (k < limite) delete m[k];
 D.guardar('tareas', t);
 emitir('datos');
}

export function marcarHecha(id, f, hecha) {
 const t = D.obtener('tareas', id);
 if (!t) return;
 t.hechas = { ...t.hechas };
 t.pospuestas = { ...t.pospuestas };
 if (hecha) t.hechas[f] = ahora(); else delete t.hechas[f];
 delete t.pospuestas[f];
 guardarTarea(t);
}

export function posponer(id, f, minutos) {
 const t = D.obtener('tareas', id);
 if (!t) return;
 t.hechas = { ...t.hechas };
 t.pospuestas = { ...t.pospuestas, [f]: new Date(Date.now() + minutos * 60000).toISOString() };
 guardarTarea(t);
}

// Quién deja la nota y para quién es. Se guarda así: 'r:idResidente:idPersona', 'p:idPersonal' o 'turno'
// (las notas guardadas con el formato anterior se siguen entendiendo)
function partes(v, rol) {
 if (!v || v === 'turno') return { t: v || '' };
 let [t, a, b] = v.split(':');
 if (t !== 'r' && t !== 'p') { if (rol === 'de') { b = a; a = t; t = 'r'; } else { a = t; t = 'p'; } }
 return { t, a, b };
}
const valorNuevo = (v, rol) => { const { t, a, b } = partes(v, rol); return t === 'r' ? `r:${a}:${b}` : t === 'p' ? `p:${a}` : t; };

function quien(v, rol) {
 const { t, a, b } = partes(v, rol);
 if (t === 'turno') return 'el siguiente turno';
 if (t === 'r') { const r = D.obtener('residentes', a), p = r?.personas?.find(x => x.id === b); return p ? `${p.nombre} de ${r.depto}` : ''; }
 if (t === 'p') return D.obtener('personal', a)?.nombre || '';
 return '';
}

// «de Bárbara de 301 para Narciso»
export function relacion(t) {
 const de = quien(t.de, 'de'), para = quien(t.para, 'para');
 return [de && `de ${de}`, para && `para ${para}`].filter(Boolean).join(' ');
}

// Cada pieza del HTML se arma en plantilla.js; aquí solo se calculan los datos
const casillaDia = (c, todas) => diaCasillaHtml({ c, hoy: hoyTexto(), sel, iconos: delDia(todas, c.fecha).map(t => t.icono) });

const itemTarea = t => {
 const hecha = !!t.hechas?.[sel];
 return tareaItemHtml({
  t, hecha, esHoy: sel === hoyTexto(), nota: relacion(t),
  repite: t.tipo === 'semanal' ? 'Cada ' + SEMANA.filter(([v]) => (t.dias || []).includes(v)).map(s => s[1]).join(', ') : 'Una vez',
  horaHecha: hecha ? hora(t.hechas[sel]) : ''
 });
};

// Contador y botón «Nueva» van en la cabecera (.head) de Información, solo con esta pestaña activa
function pintarCabecera() {
 const der = $('#info .head .derecha');
 if (!der) return;
 if (!$('#tareas').classList.contains('activo')) {
  if (der.dataset.de === 'tareas') { der.innerHTML = ''; delete der.dataset.de; }
  return;
 }
 const n = D.todos('tareas').length;
 der.dataset.de = 'tareas';
 der.innerHTML = contadorNuevoHtml({ n, uno: 'tarea', varios: 'tareas', accion: 'tareaNueva', texto: 'Nueva' });
}

function pintar() {
 if (soloSemana()) mes = mesDe(sel); // la semana que se ve es la del día elegido
 const todas = D.todos('tareas'), delSel = delDia(todas, sel);
 const celdas = casillasMes(mes);
 const semanas = Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
 const activa = Math.max(0, semanas.findIndex(s => s.some(c => c.fecha === sel)));
 
 $('#tareas').innerHTML = calendarioHtml({
  solo: soloSemana(), mesTxt: nombreMes(mes),
  anterior: soloSemana() ? 'Semana anterior' : 'Mes anterior', siguiente: soloSemana() ? 'Semana siguiente' : 'Mes siguiente',
  diasSemana: SEMANA.map(s => s[1]), semanas: semanas.map(s => s.map(c => casillaDia(c, todas))), activa,
  movil: MOVIL.matches, abierto, fechaTxt: fechaLarga(sel), items: delSel.map(itemTarea)
 });
 pintarCabecera();
}

// Los campos se arman al abrir el formulario: las personas siempre están al día.
// {tipo: 'grupo'} junta campos en una fila (grupo-boton grupo-boton-horizontal)
function camposTarea() {
 const residentes = D.todos('residentes')
  .flatMap(r => (r.personas || []).map(p => ({ r, p })))
  .sort((a, b) => `${a.r.edificio} ${a.r.depto}`.localeCompare(`${b.r.edificio} ${b.r.depto}`, 'es', { numeric: true }))
  .map(({ r, p }) => [`r:${r.id}:${p.id}`, `${r.edificio ? r.edificio + ' · ' : ''}${r.depto} · ${nombreCompleto(p)}`]);
 const personal = D.todos('personal').map(p => [`p:${p.id}`, nombreCompleto(p)]);
 const gente = [...(residentes.length ? [{ grupo: 'Residentes', op: residentes }] : []), ...(personal.length ? [{ grupo: 'Personal', op: personal }] : [])];
 const persona = (n, t, extra = []) => ({ n, t, tipo: 'buscar', p: 'Sin indicar', op: [...extra, ...gente] });
 return [
  { n: 'titulo', t: 'Tarea', p: 'Ej.: Limpiar planta baja', req: true },
  ...(gente.length ? [{ tipo: 'grupo', campos: [persona('de', 'Nota de'), persona('para', 'Nota para', [['turno', 'El siguiente turno']])] }] : []),
  { tipo: 'grupo', campos: [
   { n: 'icono', t: 'Icono', tipo: 'select', op: ICONOS },
   { n: 'tipo', t: 'Cuándo', tipo: 'select', op: [['una', 'Un día'], ['semanal', 'Cada semana']] }
  ] },
  { tipo: 'grupo', campos: [
   { n: 'fecha', t: 'Fecha', tipo: 'date', req: true, si: { campo: 'tipo', es: 'una' } },
   { n: 'hora', t: 'Hora', tipo: 'time' }
  ] },
  { n: 'dias', t: 'Días de la semana', tipo: 'chips', num: true, op: SEMANA,
    atajos: [['Lun · Mié · Vie', [1, 3, 5]], ['Mar · Jue · Sáb', [2, 4, 6]], ['Domingo', [0]], ['Todos', [0, 1, 2, 3, 4, 5, 6]]],
    si: { campo: 'tipo', es: 'semanal' } },
  { n: 'descripcion', t: 'Detalle', p: 'Qué hay que revisar o hacer', tipo: 'editor' }
 ];
}

const form = x => abrirFormulario({
 titulo: x ? 'Editar tarea' : 'Nueva tarea',
 campos: camposTarea(),
 valores: { icono: 'bookmark-check-fill', tipo: 'una', fecha: sel, hora: '06:00', ...x, de: valorNuevo(x?.de, 'de'), para: valorNuevo(x?.para, 'para') },
 guardar: d => {
  if (d.tipo === 'semanal' && !d.dias.length) throw new Error('Elige al menos un día de la semana');
  const t = { ...(x ?? {}), titulo: d.titulo, icono: d.icono, tipo: d.tipo, hora: d.hora, descripcion: d.descripcion, hechas: x?.hechas ?? {} };
    if (d.de) t.de = d.de; else delete t.de;
  if (d.para) t.para = d.para; else delete t.para;
  if (d.tipo === 'una') { t.fecha = d.fecha; delete t.dias; sel = d.fecha; mes = mesDe(sel); }
  else { t.dias = d.dias; delete t.fecha; }
  D.guardar('tareas', t);
  emitir('datos');
 }
});

// Desde la alerta: abre Información → Tareas en el día de hoy y hace destellar la tarjeta de esa tarea
export function verTarea(id) {
 sel = hoyTexto();
 mes = mesDe(sel);
 pintar();
 $('#botoneraInfo [data-accion="tareas"]')?.click();
 navegarYEsperar('info').then(() => { // se espera a llegar: otro desplazamiento a mitad de camino lo interrumpe y rebota
  const li = document.getElementById(`tarea-${id}`);
  if (!li) return;
  li.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  li.classList.add('resaltado');
  li.addEventListener('animationend', () => li.classList.remove('resaltado'), { once: true });
 });
}

export function iniciarTareas() {
 pintar();
 document.addEventListener('datos', pintar);
 alEmitir('tab', pintarCabecera);
 MOVIL.addEventListener('change', pintar); // al girar el celular
 document.addEventListener('visibilitychange', () => { if (!document.hidden) pintar(); }); // por si cambió el día
 acciones({
  tareaMes: b => {
   const paso = +b.dataset.paso;
   if (soloSemana()) { sel = sumarDias(sel, paso * 7); mes = mesDe(sel); } // solo semana: salta de semana en semana
   else mes = mesDe(mes, paso);
   pintar();
  },
  tareaHoy: () => { mes = mesDe(hoyTexto()); sel = hoyTexto(); pintar(); },
  tareaToggle: () => { abierto = !abierto; pintar(); },
  tareaDia: b => { sel = b.dataset.dia; mes = mesDe(sel); pintar(); },
  tareaNueva: () => form(),
  tareaAlternar: b => marcarHecha(b.dataset.id, sel, !D.obtener('tareas', b.dataset.id)?.hechas?.[sel]),
  tareaEditar: b => form(D.obtener('tareas', b.dataset.id)),
  tareaEliminar: b => {
   if (!confirm('¿Eliminar esta tarea? Si se repite cada semana, se borra de todos los días.')) return;
   D.borrar('tareas', b.dataset.id);
   emitir('datos');
  }
 });
}
