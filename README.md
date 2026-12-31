# Portería — control de ingresos y egresos

Aplicación web para la **portería de un edificio de departamentos**. Se instala como app en el celular o la tablet (PWA), **funciona sin internet** y guarda todo **solo en el dispositivo**, sin servidor ni cuentas.

**▶ Demo en vivo:** https://github.com/Democion/porteria.git

> La demo carga datos de ejemplo **ficticios** en tu propio navegador. Nada se envía a ningún lado.

## Qué hace

- **Buscar** rápido por departamento, nombre, apellido, patente o marca, y registrar entradas y salidas con un toque (con cuenta regresiva de 5 s para cancelar).
- **Registros** en pestañas: residentes, personal, tercerizados y **visitas y eventos** (cumpleaños, alquiler de la terraza, con lista previa de invitados).
- **Archivos** de residentes (con familia, vehículos y mascotas), personal y empresas tercerizadas (con su personal guardado).
- **Información:** reglamentos, tareas con calendario y alertas con sonido, copia de seguridad, impresión de la hoja del día y apariencia (varios temas, incluido uno oscuro para la noche).
- La regla de registros: se conservan 3 días corridos y se borra de a poco, no de golpe.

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

## Actualizar la app instalada

Cada vez que cambies archivos, sube el número de `VERSION` en `sw.js` (por ejemplo, de `porteria-v1` a `porteria-v2`). Así los dispositivos descargan la versión nueva y avisan: «Hay una versión nueva. Recarga la página».

## Privacidad y límites

- Los datos viven en el navegador del dispositivo (`localStorage`). **No se suben a GitHub.** El respaldo `.json` **no está cifrado**: guárdalo solo en lugares de confianza.
- No hay sincronización entre dispositivos: para pasar datos de uno a otro se usa **Respaldo → Descargar / Importar**.
- Las alertas de tareas suenan solo con la app abierta y a la vista.
- La app necesita `https` o `localhost` para poder instalarse.

## Estructura

```
index.html        la app
manifest.json     datos para instalarla
sw.js             funcionamiento sin internet y versión
css/              estilos (tema.css = colores)
js/               código (plantilla.js = HTML)
fuentes/          iconos
iconos/           íconos de la app
```

Hecha con HTML, CSS y JavaScript puros (módulos ES), [Day.js](https://day.js.org) y un subconjunto de [Bootstrap Icons](https://icons.getbootstrap.com).

## Licencia

MIT. Ver `LICENSE` y `LICENCIAS-TERCEROS.md`.
