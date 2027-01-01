# Portería — control de ingresos y egresos

Aplicación web para la **portería de un edificio de departamentos**. Se instala como app en el celular o la tablet (PWA), **funciona sin internet** y guarda todo **solo en el dispositivo**, sin servidor ni cuentas.

**▶ Demo en vivo:** https://TU-USUARIO.github.io/porteria/

> La demo carga datos de ejemplo **ficticios** en tu propio navegador. Nada se envía a ningún lado.

## Qué hace

- **Buscar** rápido por departamento, nombre, apellido, patente o marca, y registrar entradas y salidas con un toque (con cuenta regresiva de 5 s para cancelar).
- **Registros** en pestañas: residentes, personal, tercerizados y **visitas y eventos** (cumpleaños, alquiler de la terraza, con lista previa de invitados).
- **Archivos** de residentes (con familia, vehículos y mascotas), personal y empresas tercerizadas (con su personal guardado).
- **Información:** reglamentos, tareas con calendario y alertas con sonido, copia de seguridad, impresión de la hoja del día y apariencia (varios temas, incluido uno oscuro para la noche).
- La regla de registros: se conservan 3 días corridos y se borra de a poco, no de golpe.

## Probarla

1. Abre la demo en tu celular o tablet.
2. Menú del navegador → **Instalar aplicación** (en Chrome).
3. Se cargan los datos de ejemplo. Para empezar vacío: **Info → Respaldo → Borrar todo**. Para volver al ejemplo: **Cargar ejemplo**.

## Usarla como plantilla

1. Toca **Use this template → Create a new repository**.
2. En tu repositorio: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. En 1 o 2 minutos tendrás tu propia dirección `https://TU-USUARIO.github.io/NOMBRE/`.

## Personalizar

| Qué | Dónde |
|---|---|
| Nombre de los edificios | `EDIFICIOS` en `js/datos.js` |
| Título y textos de la guía | `index.html` |
| Datos de ejemplo | `js/datos-ejemplo.js` |
| Colores, sombras y temas | `css/tema.css` (único archivo de colores) |
| Todo el HTML de las tarjetas y formularios | `js/plantilla.js` |
| Iconos | `css/iconos.css` y `fuentes/iconos.woff` |

Para quitar los datos de ejemplo en tu instalación: borra `js/demo.js` y `js/datos-ejemplo.js`, sus líneas en `js/app.js` y el bloque «Datos de ejemplo» de `index.html`.

## Versiones

La versión se escribe en **un solo lugar**: `version.js` (por ejemplo `1.0.0`). El service worker (`sw.js`) y la pantalla **Info → Respaldo → Acerca de** la leen de ahí.

El formato es **MAYOR.MENOR.PARCHE**:

| Cambia | Cuándo | Ejemplo |
|---|---|---|
| **PARCHE** (el último) | Arreglas un error o un detalle, sin funciones nuevas | `1.0.0` → `1.0.1` |
| **MENOR** (el del medio) | Agregas una función nueva que no rompe lo anterior. El parche vuelve a 0 | `1.0.3` → `1.1.0` |
| **MAYOR** (el primero) | Cambio grande que puede romper lo anterior, por ejemplo un formato de datos distinto. Menor y parche vuelven a 0 | `1.4.2` → `2.0.0` |

Cada número cuenta por separado y puede pasar de 9: `1.12.3` es la versión doce de las funciones, no «1.2.3». Por eso hay versiones como `4.123.0`.

**Cada vez que cambies cualquier archivo**, sube el número en `version.js` y haz commit. Los dispositivos descargan la versión nueva y avisan: «Hay una versión nueva. Recarga la página».

En GitHub, marca cada versión con un **Release**: **Releases → Draft a new release → Choose a tag**, escribe `v1.0.0` y toca **Publish release**. Las novedades de cada versión van en [`CHANGELOG.md`](CHANGELOG.md).

## Privacidad y límites

- Los datos viven en el navegador del dispositivo (`localStorage`). **No se suben a GitHub.** El respaldo `.json` **no está cifrado**: guárdalo solo en lugares de confianza.
- No hay sincronización entre dispositivos: para pasar datos de uno a otro se usa **Respaldo → Descargar / Importar**.
- Las alertas de tareas suenan solo con la app abierta y a la vista.
- La app necesita `https` o `localhost` para poder instalarse.

## Estructura

```
index.html        la app
manifest.json     datos para instalarla
sw.js             funcionamiento sin internet
version.js        número de versión (un solo lugar)
CHANGELOG.md      novedades de cada versión
css/              estilos (tema.css = colores)
js/               código (plantilla.js = HTML)
fuentes/          iconos
iconos/           íconos de la app
```

Hecha con HTML, CSS y JavaScript puros (módulos ES), [Day.js](https://day.js.org) y un subconjunto de [Bootstrap Icons](https://icons.getbootstrap.com).

## Licencia

MIT. Ver `LICENSE` y `LICENCIAS-TERCEROS.md`.

