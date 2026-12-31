// Respaldo: descargar o compartir un archivo con los datos y cargarlo en otro dispositivo.
// El archivo es un .json (texto plano, NO cifrado): envíalo solo a dispositivos de confianza.
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { avisar } from './alertas.js';
import { ahora, sello } from './fechas.js';
import { $, descargar, emitir } from './utiles.js';

const incluirRegistros = () => !!$('#respaldoRegistros')?.checked;

// Siempre lleva los Archivos; los registros de los últimos días son opcionales
export function exportar(conRegistros = false) {
 const tablas = {};
 for (const t of [...D.TABLAS_ARCHIVO, ...(conRegistros ? D.TABLAS_MOVIMIENTO : [])]) tablas[t] = D.leerTabla(t);
 return { app: 'porteria', version: 1, fecha: ahora(), tablas };
}

// Reemplaza las tablas que trae el archivo; devuelve cuántas cargó
export function importar(obj) {
 if (obj?.app !== 'porteria' || typeof obj.tablas !== 'object') throw new Error('Este archivo no es un respaldo de Portería');
 const permitidas = [...D.TABLAS_ARCHIVO, ...D.TABLAS_MOVIMIENTO];
 const nombres = Object.keys(obj.tablas).filter(t => permitidas.includes(t));
 nombres.forEach(t => D.escribirTabla(t, obj.tablas[t]));
 return nombres.length;
}

const nombreArchivo = () => `porteria-respaldo-${sello()}.json`;
const texto = () => JSON.stringify(exportar(incluirRegistros()));

async function compartir() {
 const archivo = new File([texto()], nombreArchivo(), { type: 'application/json' });
 if (navigator.canShare?.({ files: [archivo] })) {
  try {
   await navigator.share({ files: [archivo], title: 'Respaldo de Portería' });
   return;
  } catch (e) {
   if (e.name === 'AbortError') return;
  }
 }
 descargar(nombreArchivo(), texto());
 avisar('Este dispositivo no puede compartir: se descargó el archivo', 'casa');
}

async function leerArchivo(input) {
 const archivo = input.files[0];
 input.value = '';
 if (!archivo) return;
 try {
  const obj = JSON.parse(await archivo.text());
  if (!confirm('Se reemplazarán los datos de este dispositivo por los del respaldo. ¿Continuar?')) return;
  const n = importar(obj);
  emitir('datos');
  avisar(`Respaldo cargado (${n} tablas)`, 'casa');
 } catch (e) {
  avisar(e instanceof SyntaxError ? 'El archivo está dañado' : e.message);
 }
}

export function iniciarRespaldo() {
 acciones({
  respaldoDescargar() { descargar(nombreArchivo(), texto()); },
  respaldoCompartir: compartir,
  respaldoImportar() { $('#respaldoArchivo').click(); }
 });
 document.addEventListener('change', e => { if (e.target.id === 'respaldoArchivo') leerArchivo(e.target); });
}
