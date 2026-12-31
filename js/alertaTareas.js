// Alerta fija de tareas: aparece bajo la cabecera al llegar la hora de una tarea de hoy
// y sigue ahí hasta marcarla como realizada o posponerla.
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { ahora, hora, hoyTexto } from './fechas.js';
import { $, alEmitir } from './utiles.js';
import { alertaTareaHtml, tonosHtml } from './plantilla.js';
import { delDia, marcarHecha, posponer, relacion, verTarea } from './tareas.js';

const MINUTOS = [[15, '15 min'], [30, '30 min'], [60, '1 hora']];
const REPETIR_MS = 30 * 1000; // mientras la alerta siga visible en la cabecera, vuelve a sonar cada 30 segundos
const CLAVE_SONIDO = 'porteria:sonidoAlertas';
const CLAVE_TONO = 'porteria:tonoAlertas';

// Tonos a elegir. notas: [frecuencia en Hz, segundo en que empieza, cuánto dura]. Para otro tono, agrega una fila.
export const TONOS = [
 { id: 'campana', nombre: 'Campana', onda: 'sine', vol: 0.35, notas: [[988, 0, 0.22], [988, 0.28, 0.22], [1319, 0.56, 0.25]] },
 { id: 'digital', nombre: 'Digital', onda: 'square', vol: 0.12, notas: [[880, 0, 0.12], [880, 0.2, 0.12], [880, 0.4, 0.12], [1175, 0.6, 0.2]] },
 { id: 'alarma', nombre: 'Alarma', onda: 'triangle', vol: 0.3, notas: [[660, 0, 0.2], [880, 0.25, 0.2], [660, 0.5, 0.2], [880, 0.75, 0.2], [660, 1, 0.2], [880, 1.25, 0.25]] }
];
let tono = TONOS.find(t => t.id === localStorage.getItem(CLAVE_TONO)) || TONOS[0];
let sonido = localStorage.getItem(CLAVE_SONIDO) !== 'no'; // se puede silenciar con el botón de la alerta
let audio = null; // el navegador solo permite sonido después de tocar la pantalla una vez
let idAvisada = null; // tarea que ya sonó
let ultimoAviso = 0;
let debeSonar = false; // quiso sonar antes de que el navegador permitiera el audio
let menu = false;  // menú de «Posponer» abierto
let ultima = null; // lo que se está mostrando, para no repintar sin necesidad

// Sonido y vibración. No usa archivos: el tono se genera en el momento
const desbloquear = () => {
 audio ??= new (window.AudioContext || window.webkitAudioContext)();
 return Promise.resolve(audio.resume?.()).then(() => {
  if (debeSonar && audio.state === 'running') { debeSonar = false; sonar(); } // sonaba una alerta y el audio aún estaba bloqueado
 });
};

// prueba: al elegir un tono suena aunque las alertas estén silenciadas
function sonar(prueba = false) {
 if (!sonido && !prueba) return;
 if (!prueba) navigator.vibrate?.([250, 120, 250, 120, 400]); // en iPhone el navegador no permite vibrar
 if (!audio || audio.state !== 'running') { if (!prueba) debeSonar = true; return; }
 const t0 = audio.currentTime;
 tono.notas.forEach(([frecuencia, desde, dura]) => {
  const o = audio.createOscillator(), g = audio.createGain(), inicio = t0 + desde;
  o.type = tono.onda;
  o.frequency.value = frecuencia;
  g.gain.setValueAtTime(0.0001, inicio);
  g.gain.exponentialRampToValueAtTime(tono.vol, inicio + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
  o.connect(g).connect(audio.destination);
  o.start(inicio);
  o.stop(inicio + dura + 0.03);
 });
}

// Hay una alerta pendiente y visible en la cabecera
const hayAlerta = () => !$('#alertaTarea').hidden;

// Cada segundo revisa si toca repetir el sonido (solo con la app a la vista)
function repetir() {
 if (!hayAlerta() || document.hidden || Date.now() - ultimoAviso < REPETIR_MS) return;
 ultimoAviso = Date.now();
 sonar();
}

const marcarTonos = () => document.querySelectorAll('#alertaTonos [data-tono]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tono === tono.id)));

// Tareas de hoy cuya hora ya llegó, sin realizar y sin posponer
function pendientes() {
 const f = hoyTexto(), ya = Date.now(), hm = hora(ahora());
 return delDia(D.todos('tareas'), f).filter(t =>
  !t.hechas?.[f] && (t.hora || '00:00') <= hm && !(t.pospuestas?.[f] && new Date(t.pospuestas[f]) > ya));
}

function pintar() {
 const caja = $('#alertaTarea');
 const lista = pendientes(), t = lista[0];
  if (t && t.id !== idAvisada) { idAvisada = t.id; ultimoAviso = Date.now(); sonar(); } // al aparecer una alerta nueva
 if (!t) idAvisada = null;
 const clave = t ? `${t.id}|${relacion(t)}|${t.titulo}|${lista.length}|${menu}|${sonido}` : '';
 if (clave === ultima) return;
 ultima = clave;
 if (!t) { menu = false; caja.hidden = true; caja.innerHTML = ''; return; }
 caja.hidden = false;
 caja.classList.toggle('larga', (relacion(t) + t.titulo).length > 26); //texto largo: ocupa toda la fila y los botones bajan
 caja.innerHTML = alertaTareaHtml({ t, nota: relacion(t), mas: lista.length - 1, sonido, menu, minutos: MINUTOS });
}

// La altura de la alerta se le suma al espacio de arriba de las secciones
const ajustarAlto = () => {
 const caja = $('#alertaTarea');
 document.documentElement.style.setProperty('--alerta-tarea', caja.hidden ? '0px' : `${caja.offsetHeight}px`);
};

export function iniciarAlertaTareas() {
 new ResizeObserver(ajustarAlto).observe($('#alertaTarea'));
 pintar();

 const caja = $('#alertaTonos');
 if (caja) caja.innerHTML = tonosHtml(TONOS, tono.id);
 document.addEventListener('pointerdown', desbloquear, { once: true });
 document.addEventListener('keydown', desbloquear, { once: true });
 alEmitir('datos', pintar);
 setInterval(pintar, 15000);
 setInterval(repetir, 1000);
 // Al volver a abrir la app o encender la pantalla, si hay una alerta pendiente vuelve a sonar
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  pintar();
  if (hayAlerta()) { ultimoAviso = Date.now(); sonar(); }
 });
 acciones({
  alertaTono: b => {
   tono = TONOS.find(t => t.id === b.dataset.tono) || tono;
   localStorage.setItem(CLAVE_TONO, tono.id);
   marcarTonos();
   desbloquear().then(() => sonar(true));
  },
  alertaSonido: () => { sonido = !sonido; localStorage.setItem(CLAVE_SONIDO, sonido ? 'si' : 'no'); if (sonido) sonar(); pintar(); },
  alertaTareaVer: b => verTarea(b.dataset.id),
  alertaTareaHecha: b => { menu = false; marcarHecha(b.dataset.id, hoyTexto(), true); },
  alertaTareaPosponer: () => { menu = !menu; ultima = null; pintar(); },
  alertaTareaMinutos: b => { menu = false; posponer(b.dataset.id, hoyTexto(), +b.dataset.min); }
 });
}
