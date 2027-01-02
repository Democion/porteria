// Reglamentos y condiciones: tarjetas con alta, edición y baja.
// Modelo: {id, titulo, condiciones: [texto], fecha}
import * as D from './datos.js';
import { acciones } from './acciones.js';
import { abrirFormulario } from './formulario.js';
import { ahora } from './fechas.js';
import { $, $$, emitir, alEmitir } from './utiles.js';
import { navegarYEsperar } from './navegacion.js';
import { avisar } from './alertas.js';
import { reglamentosHtml, contadorNuevoHtml } from './plantilla.js';

const CAMPOS = [
 { n: 'titulo', t: 'Título', p: 'Ej.: El portero', req: true },
 { n: 'peso', t: 'Importancia', tipo: 'select', op: [['principal', 'Principal (siempre primero)'], ['normal', 'Normal'], ['detalle', 'Detalle (al final)']] },
 { n: 'condiciones', t: 'Condiciones', tipo: 'lista', agregar: 'Agregar condición', min: 1, minMsg: 'Agrega al menos una condición', sub: [
  { n: 'texto', t: 'Condición', p: 'Escribe la condición', tipo: 'editor', req: true }
 ] }
];

const form = x => abrirFormulario({
 titulo: x ? 'Editar reglamento' : 'Nuevo reglamento',
 campos: CAMPOS,
 valores: {peso: 'normal', ...x, condiciones: (x?.condiciones?.length ? x.condiciones : ['']).map(texto => ({ texto })) },
 guardar: datos => {
  D.guardar('reglamentos', { ...(x ?? {}), titulo: datos.titulo, peso: datos.peso, condiciones: datos.condiciones.map(c => c.texto), fecha: ahora() });
  emitir('datos');
 }
});

// Primero los principales, luego los normales y al final los detalles; dentro de cada grupo, por orden de creación
const PESOS = { principal: 0, normal: 1, detalle: 2 };
const ordenados = () => [...D.todos('reglamentos')].sort((a, b) => (PESOS[a.peso] ?? 1) - (PESOS[b.peso] ?? 1));

// Contador y botón «Nuevo» van en la cabecera (.head) de Información, solo con esta pestaña activa
function pintarCabecera() {
 const der = $('#info .head .derecha');
 if (!der) return;
 if (!$('#reglamentos').classList.contains('activo')) {
  if (der.dataset.de === 'reglamentos') { der.innerHTML = ''; delete der.dataset.de; }
  return;
 }
 const n = D.todos('reglamentos').length;
 der.dataset.de = 'reglamentos';
 der.innerHTML = contadorNuevoHtml({ n, uno: 'reglamento', varios: 'reglamentos', accion: 'reglamentoNuevo', texto: 'Nuevo' });
};

function pintar() {
 const lista = ordenados();
 $('#reglamentos').innerHTML = reglamentosHtml(lista);
 pintarCabecera();
};

// Una sola vez: pasa a los datos el reglamento que estaba escrito a mano en index.html
function migrarEstatico() {
 if (D.leerMeta('reglamentosMigrados') || D.todos('reglamentos').length) return;
 $$('#reglamentos .tarjeta-info').forEach(t => {
  const condiciones = $$('li', t).map(li => li.textContent.trim()).filter(Boolean);
  if (condiciones.length) D.guardar('reglamentos', { titulo: $('strong', t)?.textContent.trim() || 'Reglamento', condiciones, fecha: ahora() });
 });
 D.guardarMeta('reglamentosMigrados', true);
}

export function iniciarReglamentos() {
 migrarEstatico();
 pintar();
 alEmitir('datos', pintar);
 alEmitir('tab', pintarCabecera);
 acciones({
  reglamentoNuevo: () => form(),
    verReglamento: b => {
   if (b.closest('[contenteditable]')) return; // dentro del editor solo se edita
   document.querySelector('#botoneraInfo [data-accion="reglamentos"]').click();
   navegarYEsperar('info').then(() => { // se espera a llegar antes de desplazar dentro de la sección
    const t = document.getElementById(`reglamento-${b.dataset.id}`);
    if (!t) return avisar('Ese reglamento ya no existe');
    t.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    t.classList.add('resaltado');
    t.addEventListener('animationend', () => t.classList.remove('resaltado'), { once: true }); // quita el resalte al terminar el destello
   });
  },
  reglamentoEditar: b => form(D.obtener('reglamentos', b.dataset.id)),
  reglamentoEliminar: b => {
   if (!confirm('¿Eliminar este reglamento? No se podrá deshacer.')) return;
   D.borrar('reglamentos', b.dataset.id);
   emitir('datos');
  }
 });
}
