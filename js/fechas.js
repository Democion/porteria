// Todas las fechas de la app pasan por aquí, con Day.js.
// Day.js se carga como script normal (js/lib/dayjs.min.js, relativeTime.js y es.js) antes de los módulos.

const dayjs = window.dayjs;
if (!dayjs) throw new Error('Falta Day.js: carga js/lib/dayjs.min.js antes de app.js');
if (window.dayjs_plugin_relativeTime) dayjs.extend(window.dayjs_plugin_relativeTime);
dayjs.locale('es');

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// --- Instantes (se guardan como texto ISO) ---
export const ahora = () => dayjs().toISOString();

// --- Para mostrar ---
export const hace = iso => dayjs(iso).fromNow();                       // hace 3 horas
export const hora = iso => dayjs(iso).format('HH:mm');                 // 15:56
export const cuando = iso => cap(dayjs(iso).format('dddd D [de] MMMM [de] YYYY, HH:mm'));
export const fechaLarga = iso => cap(dayjs(iso).format('dddd D, MMMM - YYYY'));
export const sello = () => dayjs().format('YYYY-MM-DD_HHmm');          // para nombres de archivo

// Duración entre dos instantes como H:MM (sin «hasta» usa el momento actual)
export const horas = (desde, hasta) => {
 const m = Math.max(0, dayjs(hasta ?? undefined).diff(dayjs(desde), 'minute'));
 return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

// --- Límites de tiempo ---
// Inicio (00:00) de hoy más «desplazamiento» días
export const inicioDia = (desplazamiento = 0) => dayjs().startOf('day').add(desplazamiento, 'day').toISOString();

// [desde, hasta] ISO de un día AAAA-MM-DD (el del input de fecha)
export const rangoDia = texto => {
 const d = dayjs(texto);
 return d.isValid() ? [d.startOf('day').toISOString(), d.endOf('day').toISOString()] : [null, null];
};

// [desde, hasta] ISO de los rangos del select: hoy, ayer, semanaAhora, semanaPasada, mes
export const rango = nombre => {
 const n = dayjs();
 switch (nombre) {
  case 'hoy': return [n.startOf('day').toISOString(), n.endOf('day').toISOString()];
  case 'ayer': { const a = n.subtract(1, 'day'); return [a.startOf('day').toISOString(), a.endOf('day').toISOString()]; }
  case 'semanaAhora': return [n.startOf('week').toISOString(), n.endOf('week').toISOString()];
  case 'semanaPasada': { const s = n.subtract(1, 'week'); return [s.startOf('week').toISOString(), s.endOf('week').toISOString()]; }
  case 'mes': return [n.startOf('month').toISOString(), n.endOf('month').toISOString()];
  default: return [null, null];
 }
};

// --- Campo de fecha de las cabeceras ---
export const diaInput = (desplazamiento = 0) => dayjs().add(desplazamiento, 'day').format('YYYY-MM-DD');
export const fechaCorta = texto => dayjs(texto).format('DD/MM/YYYY');

// --- Calendario de tareas ---
export const hoyTexto = () => dayjs().format('YYYY-MM-DD');
export const mesDe = (texto, desplazamiento = 0) => dayjs(texto).startOf('month').add(desplazamiento, 'month').format('YYYY-MM-DD');
export const nombreMes = texto => cap(dayjs(texto).format('MMMM [de] YYYY'));

// Casillas del mes en semanas completas, de lunes a domingo
export const casillasMes = texto => {
 const ini = dayjs(texto).startOf('month');
 const desde = ini.startOf('week');
 const total = Math.ceil((ini.diff(desde, 'day') + ini.daysInMonth()) / 7) * 7;
 return Array.from({ length: total }, (_, i) => {
  const d = desde.add(i, 'day');
  return { fecha: d.format('YYYY-MM-DD'), dia: d.date(), delMes: d.month() === ini.month() };
 });
};

export const diaSemana = texto => dayjs(texto).day(); // 0 = domingo
export const sumarDias = (texto, n) => dayjs(texto).add(n, 'day').format('YYYY-MM-DD');

// Rango de un día entre dos horas «HH:mm». Si «hasta» no es posterior a «desde», termina al día siguiente (turno de noche)
export const rangoHoras = (dia, desde = '00:00', hasta = '00:00') => {
 const a = dayjs(`${dia}T${desde}`);
 let b = dayjs(`${dia}T${hasta}`);
 if (!b.isAfter(a)) b = b.add(1, 'day');
 return { ini: a.toISOString(), fin: b.toISOString() };
};

// Momento (ISO) de hace tantas horas
export const haceHoras = horas => dayjs().subtract(horas, 'hour').toISOString();
