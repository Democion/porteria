// Lógica de la búsqueda (aquí se modifica y se agrega lo que haga falta).
import { $, clave, patenteLimpia, nombreCompleto} from './utiles.js';
import { estado } from './datos.js';

export const LIMITE = 12; // tarjetas máximas por búsqueda

// Apellido de una persona; si el dato viejo solo tiene «nombre» completo, usa lo que sigue a la primera palabra
const apellidoDe = x => clave(x?.apellido || String(x?.nombre ?? '').trim().split(/\s+/).slice(1).join(' '));

// Textos en los que se puede buscar de cada tarjeta
const camposDe = ({ tipo, x, r }) => {
 if (tipo === 'vehiculo') {
  return {
   depto: r.depto, edificio: r.edificio, nombre: '', apellido: '',
   patente: patenteLimpia(x.patente),
   marca: clave(`${x.marca} ${x.color}`),
   todos: clave([x.patente, x.marca, x.color, x.eslogan, x.estac, r.depto, r.edificio].join(' '))
  };
 }
 if (tipo === 'persona') {
  return {
   depto: r.depto, edificio: r.edificio, patente: '', marca: '',
   nombre: clave(nombreCompleto(x)), apellido: apellidoDe(x),
   todos: clave([nombreCompleto(x), x.eslogan, r.depto, r.edificio, `${r.edificio} ${r.depto}`].join(' '))
  };
 }
 if (tipo === 'personal') {
  return { depto: '', edificio: '', patente: '', marca: '', nombre: clave(nombreCompleto(x)), apellido: apellidoDe(x), todos: clave([nombreCompleto(x), x.cargo, x.eslogan].join(' ')) };
 }
 const gente = (x.trabajadores || []).map(t => `${t.nombre} ${t.cedula}`).join(' ');
 return {
  depto: x.depto || '', edificio: x.edificio || '', patente: '', marca: '',
  nombre: clave(`${x.nombre} ${gente}`),
  apellido: clave((x.trabajadores || []).map(apellidoDe).join('')),
  todos: clave([x.nombre, x.eslogan, x.tipo, gente].join(' '))
 };
};

const coincide = (it, campo, q) => {
 const c = camposDe(it);
 switch (campo) {
  case 'departamento': return it.cat === 'residentes' && clave(`${c.edificio} ${c.depto}`).includes(q);
  case 'nombre': return !!c.nombre && c.nombre.includes(q);
  case 'apellido': return !!c.apellido && c.apellido.includes(q);
  case 'patente': return !!c.patente && c.patente.includes(patenteLimpia(q));
  case 'marca': return !!c.marca && c.marca.includes(q);
  default: return c.todos.includes(q);
 }
};

// Filtros del select de la derecha
const FILTROS = {
 normal: () => true,
 solitario: it => it.cat === 'residentes' && (it.r.personas || []).length === 1,
 niños: it => it.cat === 'residentes' && !!it.r.hijos,
 mascota: it => it.cat === 'residentes' && !!it.r.mascotas?.length,
 vehiculo: it => it.cat === 'residentes' && !!it.r.vehiculos?.length,
 sinVehiculo: it => it.cat === 'residentes' && !it.r.vehiculos?.length,
 fuera: (it, ultimos) => it.tipo === 'persona' && estado(ultimos?.personas.get(it.x.id)) === 'fuera'
};

// Sin texto y sin filtro no se busca nada (se muestra la guía)
export const buscar = (items, { campo = 'todos', texto = '', filtro = 'normal' } = {}, ultimos = null) => {
 const q = clave(texto);
 if (!q && filtro === 'normal') return { items: [], total: 0, activa: false };
 const pasa = FILTROS[filtro] ?? FILTROS.normal;
 const hallados = items.filter(it => pasa(it, ultimos) && (!q || coincide(it, campo, q)));
 return { items: hallados.slice(0, LIMITE), total: hallados.length, activa: true };
};

// Lee los tres controles de la barra inferior de Buscar
export const leerControles = () => ({
 campo: $('#buscarCampo')?.value ?? 'todos',
 texto: $('#buscar')?.value ?? '',
 filtro: $('#buscarFiltro')?.value ?? 'normal'
});
