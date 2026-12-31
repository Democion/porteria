// Convierte los datos en «items»: una tarjeta cada uno (persona, vehículo, personal o tercerizado).
// La búsqueda y las vistas de Archivos trabajan con esta lista.

export const construirItems = datos => {
 const lista = [];
 for (const r of datos.residentes) {
  for (const p of r.personas || []) lista.push({ tipo: 'persona', cat: 'residentes', x: p, r });
  for (const v of r.vehiculos || []) lista.push({ tipo: 'vehiculo', cat: 'residentes', x: v, r });
 }
 for (const x of datos.personal) lista.push({ tipo: 'personal', cat: 'personal', x });
 for (const x of datos.tercerizados) lista.push({ tipo: 'tercerizado', cat: 'tercerizados', x });
 return lista;
};
