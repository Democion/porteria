// Orden y filtros de las listas de Archivos (los selects «Ver lista por:»).
import { clave } from './utiles.js';

const num = s => parseInt(String(s ?? '').replace(/\D/g, ''), 10) || 0;
const nombreDe = it => it.x.nombre || '';
// Se asume «Nombre Apellido…»: el apellido es la segunda palabra
const apellidoDe = it => it.x.apellido || (p => p.length > 1 ? p[1] : p[0] || '')(nombreDe(it).trim().split(/\s+/));
const letra = s => (clave(s).charAt(0) || '#').toUpperCase();
const porTexto = f => (a, b) => clave(f(a)).localeCompare(clave(f(b)), 'es');
const esPersona = it => it.tipo === 'persona';
const esVehiculo = it => it.tipo === 'vehiculo';

const porDepto = (a, b) =>
 clave(a.r.edificio).localeCompare(clave(b.r.edificio)) ||
 num(a.r.depto) - num(b.r.depto) ||
 (esPersona(a) ? 0 : 1) - (esPersona(b) ? 0 : 1);

const abc = (f) => ({ orden: porTexto(f), grupo: it => letra(f(it)) });
const cargoCon = palabra => ({ filtro: it => clave(it.x.cargo).includes(palabra), orden: porTexto(nombreDe) });
const tipoDe = (...tipos) => ({ filtro: it => tipos.includes(it.x.tipo), orden: porTexto(nombreDe) });

// Cada pestaña de Archivos: valor del select → cómo filtrar, ordenar y agrupar

const tit = `<h3 class="titulo">titulo</h3>`;

const VISTAS = {
 archivoResidentes: {
  '': { orden: porDepto },
  abcNombre: { filtro: esPersona, ...abc(nombreDe) },
  abcApellido: { filtro: esPersona, ...abc(apellidoDe) },
  numeroPiso: { orden: (a, b) => num(a.r.piso) - num(b.r.piso) || porDepto(a, b), grupo: it => it.r.piso ? `${it.r.edificio} → ${it.r.piso}` : 'Sin piso' },
  numeroDepartamento: { orden: porDepto, grupo: it => `${it.r.edificio} → Departamento ${it.r.depto}` },
  abcMarca: { filtro: esVehiculo, ...abc(it => it.x.marca) }
 },
 archivoPersonales: {
  '': { orden: porTexto(nombreDe) },
  abcNombre: abc(nombreDe),
  abcApellido: abc(apellidoDe),
  antiguedad: {},
  portero: cargoCon('portero'),
  limpieza: cargoCon('limpieza'),
  mantenimiento: cargoCon('mantenimiento'),
  agente: cargoCon('agente')
 },
 archivoTercerizados: {
  '': { orden: porTexto(nombreDe) },
  abcNombre: abc(nombreDe),
  abcApellido: abc(apellidoDe),
  particular: tipoDe('independiente'),
  empleada: tipoDe('empleada'),
  empresa: tipoDe('empresa', 'limpieza')
 }
};

// Devuelve [{it, grupo}]; grupo es el título de la sección (letra, piso…) o null
export const aplicarVista = (pestana, items, valor = '', edificios = []) => {
 const v = VISTAS[pestana]?.[valor] ?? VISTAS[pestana]?.[''] ?? {};
 let lista = items;
 if (edificios.length) lista = lista.filter(it => it.cat !== 'residentes' || edificios.includes(it.r.edificio));
 if (v.filtro) lista = lista.filter(v.filtro);
 if (v.orden) lista = [...lista].sort(v.orden);
 return lista.map(it => ({ it, grupo: v.grupo ? v.grupo(it) : null }));
};
