// Mantiene al día «Salió hace…» y los cronómetros sin volver a dibujar las tarjetas.
import { hace, horas } from './fechas.js';
import { $$ } from './utiles.js';

export function iniciarTiempos() {
 const refrescar = () => {
  $$('[data-fecha]').forEach(el => { el.textContent = `${el.dataset.pre} ${hace(el.dataset.fecha)}`; });
  $$('[data-desde]').forEach(el => { el.textContent = horas(el.dataset.desde); });
 };
 setInterval(refrescar, 15000);
 document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescar(); });
}
