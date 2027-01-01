// Arranque: une los módulos. Cada módulo es independiente y se comunica por eventos 
import * as D from './datos.js';
import { cargar } from './estado.js';
import { iniciarNavegacion } from './navegacion.js';
import { iniciarTarjetas } from './tarjetas.js';
import { iniciarAlertas } from './alertas.js';
import { iniciarMovimientos } from './movimientos.js';
import { iniciarImpresion } from './impresion.js';
import { iniciarRespaldo } from './respaldo.js';
import { iniciarArchivos } from './archivos.js';
import { iniciarReglamentos } from './reglamentos.js';
import { iniciarRender, pintarTodo } from './render.js';
import { iniciarTiempos } from './tiempos.js';
import { iniciarPwa } from './pwa.js';
import { sembrarSiPrimeraVez, iniciarDemo } from './demo.js'; // temporal
import { iniciarCabeceras } from './cabeceras.js';
import { iniciarTareas } from './tareas.js';
import { iniciarAlertaTareas } from './alertaTareas.js';
import { iniciarTema } from './tema.js';
import { iniciarEventos } from './eventos.js';

sembrarSiPrimeraVez(); // temporal
D.asegurarIdsPersonal();
cargar();
iniciarTema();

const versionApp = document.getElementById('versionApp');
if (versionApp) versionApp.textContent = self.VERSION_APP;

iniciarNavegacion();
iniciarTarjetas();
iniciarAlertas();
iniciarMovimientos();
iniciarEventos();
iniciarImpresion();

iniciarRespaldo();
iniciarArchivos();
iniciarReglamentos();
iniciarTareas();
iniciarAlertaTareas();

iniciarRender();
iniciarTiempos();
iniciarDemo(); // temporal
iniciarPwa();
iniciarCabeceras();
pintarTodo();
