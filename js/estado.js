// Datos cargados en memoria que usan todas las secciones.
import * as D from './datos.js';

export const CATS = ['residentes', 'personal', 'tercerizados'];

export const datos = {
 residentes: [], personal: [], tercerizados: [],
 registros: [], visitas: [], eventos: [],
 enCurso: new Map(),   // id de empresa o de personal → visitas sin salida
 unidades: new Map(),  // id de residente → residente
 ultimos: null         // {personas: Map, vehiculos: Map}
};

export function cargar() {
 for (const c of CATS) datos[c] = D.todos(c);
 datos.registros = D.todos('registros').sort((a, b) => a.fecha < b.fecha ? 1 : -1);
 datos.visitas = D.todos('visitas').sort((a, b) => a.entrada < b.entrada ? 1 : -1);
 datos.eventos = D.todos('eventos').sort((a, b) => a.inicio < b.inicio ? 1 : -1);
 datos.enCurso = new Map();
 for (const v of datos.visitas) {
  if (!v.salida) datos.enCurso.set(v.sujetoId, [...(datos.enCurso.get(v.sujetoId) || []), v]);
 }
 datos.unidades = new Map(datos.residentes.map(r => [r.id, r]));
 datos.ultimos = D.mapaUltimos();
}

// Lo que necesita plantilla.js para dibujar las tarjetas
export const contexto = () => ({
 ultimos: datos.ultimos, enCurso: datos.enCurso, unidades: datos.unidades, colores: D.COLORES
});
