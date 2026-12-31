// Formulario en ventana (<dialog>) reutilizable: los campos se describen con datos y el HTML está en plantilla.js.
import { $, $$, htmlADom } from './utiles.js';
import { leerEditor, activarEditores } from './editor.js';
import { activarSelectores } from './selector.js';
import { formularioHtml, filaListaHtml, opcionesFuenteHtml } from './plantilla.js';

// campos: [{n: 'nombre', t: 'Título', p: 'placeholder', tipo: 'text'|'tel'|'textarea'|'chips'|'time'|'date', req: true, norm: fn}] 
// norm(valor) → {ok, valor, error}: valida y normaliza el campo; el error sale en el propio campo
// guardar(datos): recibe los valores ya recortados; si lanza un error, se muestra en el formulario
export function abrirFormulario({ titulo, campos: estructura, valores = {}, guardar }) {
 const campos = estructura.flatMap(c => c.tipo === 'grupo' ? c.campos : [c]); // un grupo {tipo: 'grupo', campos: [...]} solo cambia cómo se ve
 const d = htmlADom(formularioHtml({ titulo, estructura, valores }));
  
 const f = $('form', d);
 
  // Campos condicionales: se muestran (y cuentan para validar) solo si otro campo tiene cierto valor
 const actualizarSi = () => $$('[data-si-campo]', d).forEach(el => {
  const ok = el.dataset.siEs.split(',').includes(String(f.elements[el.dataset.siCampo]?.value));
  el.hidden = !ok;
  $$('input, select, textarea', el).forEach(i => { i.disabled = !ok; });
 });
 
  // Los desplegables con «fuente» (p. ej. conductor) se llenan con las filas de otra lista
 const refrescar = () => $$('select[data-fuente]', d).forEach(sel => {
  const fuente = campos.find(c => c.n === sel.dataset.fuente), actual = sel.value;
  const nombres = li => (fuente.etiqueta || ['nombre']).map(k => $(`[data-sub="${k}"]`, li).value.trim()).filter(Boolean).join(' ') || 'Sin nombre';
  const html = opcionesFuenteHtml(sel.dataset.vacio, [...$$(`[data-lista="${fuente.n}"] li`, d)].map(li => [li.dataset.id, nombres(li)]));
  if (sel.innerHTML === html) return;
  sel.innerHTML = html;
  sel.value = actual;
 });
 d.addEventListener('pointerdown', e => { if (e.target.matches('select[data-fuente]')) refrescar(); });
 d.addEventListener('focusin', e => { if (e.target.matches('select[data-fuente]')) refrescar(); });
 
 f.addEventListener('submit', e => {
  
  e.preventDefault();
  const datos = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]));
  
  for (const c of campos.filter(c => c.tipo === 'switch')) datos[c.n] = f.elements[c.n].checked;
  
  for (const c of campos.filter(c => c.tipo === 'chips')) datos[c.n] = [...$$(`input[name="${c.n}"]:checked`, f)].map(i => c.num ? +i.value : i.value);
  
  for (const c of campos.filter(c => c.tipo === 'editor')) {
   datos[c.n] = leerEditor(f, c.n);
   if (c.req && !datos[c.n]) { const e = $('.formulario-error', d); e.textContent = `Falta: ${c.t}`; e.hidden = false; return; }
  }
  
  for (const c of campos) {
   if (!c.norm) continue;
   const r = c.norm(datos[c.n]);
   f.elements[c.n].setCustomValidity(r.ok ? '' : r.error);
   if (!r.ok) return f.reportValidity();
   datos[c.n] = r.valor;
  }
  
  for (const c of campos.filter(c => c.tipo === 'lista')) {
   const filas = [];
   for (const li of $$(`[data-lista="${c.n}"] .fila-lista`, f)) {
    const fila = Object.fromEntries(c.sub.map(s => [s.n, s.tipo === 'editor' ? leerEditor(li, s.n) : $(`[data-sub="${s.n}"]`, li).value.trim()]));
    if (!Object.values(fila).some(Boolean)) continue;
    const falta = c.sub.find(s => s.req && !fila[s.n]);
    if (falta?.tipo === 'editor') { const e = $('.formulario-error', d); e.textContent = `Falta: ${falta.t}`; e.hidden = false; return; }
    if (falta) { const el = $(`[data-sub="${falta.n}"]`, li); el.setCustomValidity(`Falta: ${falta.t}`); return el.reportValidity(); }
    for (const s of c.sub.filter(s => s.norm)) {
     const el = $(`[data-sub="${s.n}"]`, li), r = s.norm(fila[s.n]);
     el.setCustomValidity(r.ok ? '' : r.error);
     if (!r.ok) return el.reportValidity();
     fila[s.n] = r.valor;
    }
    if (li.dataset.id) fila.id = li.dataset.id;
    filas.push(fila);
   }
   if (filas.length < (c.min || 0)) { const e = $('.formulario-error', d); e.textContent = c.minMsg || `Agrega al menos ${c.min}`; e.hidden = false; return; }
   datos[c.n] = filas;
  }
  
  try { guardar(datos); d.close(); }
  catch (err) { const p = $('.formulario-error', d); p.textContent = err.message; p.hidden = false; }
 });
 
  d.addEventListener('click', e => {
   
   const atajo = e.target.closest('[data-atajo]');
   if (atajo) {
    const vals = atajo.dataset.atajo.split(',');
    $$('input', atajo.closest('[data-chips]')).forEach(i => { i.checked = vals.includes(i.value); });
    return;
   }
   const mas = e.target.closest('[data-agregar]');
   if (mas) {
    const caja = mas.closest('[data-lista]');
    $('ul', caja).insertAdjacentHTML('beforeend', filaListaHtml(campos.find(c => c.n === caja.dataset.lista)));
    refrescar();
    return;
   }
   e.target.closest('[data-quitar]')?.closest('li').remove();
   refrescar();
  });
  
  f.addEventListener('input', e => { e.target.setCustomValidity?.(''); refrescar(); });
  f.addEventListener('change', actualizarSi);
  
  $$('[data-cerrar]', d).forEach(b => b.addEventListener('click', () => d.close()));
  d.addEventListener('click', e => { 
   if (e.target === d) d.close();
  });
  
 d.addEventListener('close', () => d.remove());
 document.body.append(d);
 activarEditores(d);
 activarSelectores(d, campos);
 refrescar();
 actualizarSi();
 d.showModal();
}
