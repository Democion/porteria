// Cabeceras de las secciones: el campo de fecha muestra la fecha de hoy y va de acuerdo con la lista de al lado.
import { $, $$ } from './utiles.js';
import { diaInput, fechaCorta } from './fechas.js';

const DIAS = { hoy: 0, ayer: -1 }; // opciones de la lista que equivalen a un solo día

const par = id => ({ sel: $(`[data-rango="${id}"]`), inp: $(`[data-rango-fecha="${id}"]`) });

// Con la fecha vacía, el texto de ayuda dice «Hoy · 05/12/2026»
function marcar(inp) {
	inp.dataset.texto = `Hoy · ${fechaCorta(diaInput())}`;
	inp.classList.toggle('vacia', !inp.value);
}

function alCambiar(e) {
	const t = e.target;
	if (t.matches('[data-rango]')) { // se eligió en la lista
		const { inp } = par(t.dataset.rango);
		inp.value = t.value in DIAS ? diaInput(DIAS[t.value]) : '';
		marcar(inp);
	} else if (t.matches('[data-rango-fecha]')) { // se eligió una fecha
		const { sel } = par(t.dataset.rangoFecha);
		sel.selectedIndex = t.value ? -1 : 0; // la fecha manda: la lista queda en blanco
		marcar(t);
	}
}

export function iniciarCabeceras() {
	// En captura: así la fecha ya está al día cuando render.js vuelve a dibujar
	document.addEventListener('change', alCambiar, true);
	$$('[data-rango-fecha]').forEach(inp => {
		marcar(inp);
		inp.addEventListener('click', () => { try { inp.showPicker?.(); } catch { /* sin gesto del usuario */ } });
	});
	document.addEventListener('visibilitychange', () => { if (!document.hidden) $$('[data-rango-fecha]').forEach(marcar); });
}

