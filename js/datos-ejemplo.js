// DATOS DE EJEMPLO: los que se ven en la demostración pública. Todo es ficticio.
// Se cargan solos la primera vez que alguien abre la app (en su propio navegador) y también con «Cargar ejemplo».
// Aquí se editan o se agregan datos; la lógica que los carga está en demo.js.
//
// Cómo agregar:
//  · Residente nuevo  → otro bloque dentro de «residentes».
//  · Persona o vehículo → dentro de «personas» o «vehiculos» del residente.
//    A cada persona se le puede dar una «clave» (la que quieras) para indicar
//    quién conduce un vehículo (conductores: ['clave1']) o para usarla en «registros» y «eventos».
//  · Personal o tercerizado → otro bloque dentro de «personal» o «tercerizados».
//    Tipos de tercerizado: 'empresa', 'limpieza', 'empleada', 'independiente'.
//  · Movimiento en Registros → otro bloque dentro de «registros»:
//    residente = posición del residente en la lista (0 es el primero), persona = su clave,
//    vehiculo = posición del vehículo (solo si salió «Vehículo»), haceHoras = cuántas horas atrás.
//  · Visita de una empresa en curso → «visitasEnCurso» (empresa y residente por posición; personal = posiciones del personal).
//  · Visita o evento de un residente → «eventos» (estado de cada invitado: 'adentro', 'salio' o 'espera').
//  · Tareas semanales (dias: 0 = domingo … 6 = sábado) o de un solo día (una: true).
//    La tarea con «enMinutos» suena como alerta esa cantidad de minutos después de abrir la app por primera vez.

export const EJEMPLO = {
 residentes: [
  {
   edificio: 'Legacy 1', piso: '5', depto: '301', descripcion: 'Departamento de ejemplo.',
   mascotas: [{ especie: 'Perro', nombre: 'Dogo' }, { especie: 'Gato', nombre: 'Ámbar' }],
   personas: [
    { clave: 'carlos', nombre: 'Carlos', apellido: 'Benítez', eslogan: 'Titular del departamento', whatsapp: '+595981000001' },
    { clave: 'marta', nombre: 'Marta', apellido: 'Ozuna', eslogan: 'Esposa', whatsapp: '+595981000002' }
   ],
   vehiculos: [
    { patente: 'AATD244', marca: 'Toyota Auris', color: 'Rojo', eslogan: 'Auto del titular', estac: 'Planta baja · 12', estacNota: 'Cedido por otra persona', conductores: ['carlos'] },
    { patente: 'ABC123', marca: 'Jeep Compass', color: 'Plata', patenteNota: 'En trámite', estac: 'Sub suelo 1 · 8', conductores: ['marta'] }
   ]
  },
  {
   edificio: 'Legacy 2', piso: '8', depto: '502', hijos: true, descripcion: 'Madre con su hijo.',
   personas: [
    { clave: 'lucia', nombre: 'Lucía', apellido: 'Benítez', eslogan: 'Titular', whatsapp: '+595981000003' },
    { clave: 'tomas', nombre: 'Tomás', apellido: 'Benítez', eslogan: 'Hijo', whatsapp: '+595981000004' }
   ],
   vehiculos: [{ patente: 'BLA111', marca: 'Honda Civic', color: 'Blanco', estac: 'Sub suelo 2 · 3', conductores: ['lucia', 'tomas'] }]
  },
  {
   edificio: 'Legacy 1', piso: 'Planta baja', depto: '001', descripcion: 'Departamento en planta baja.',
   personas: [{ clave: 'roberto', nombre: 'Roberto', apellido: 'Giménez', eslogan: 'Titular', whatsapp: '+595981000005' }],
   vehiculos: [{ patente: 'NEG222', marca: 'BMW Serie 3', color: 'Negro', eslogan: 'El negro', estac: 'Planta baja · 1', conductores: ['roberto'] }]
  },
  {
   edificio: 'Legacy 2', piso: '12', depto: '1204', descripcion: 'Familia que usa la terraza para reuniones.',
   mascotas: [{ especie: 'Gato', nombre: 'Luna' }],
   personas: [
    { clave: 'patricia', nombre: 'Patricia', apellido: 'Jiménez', eslogan: 'Titular', whatsapp: '+595981000006' },
    { clave: 'hugo', nombre: 'Hugo', apellido: 'Ríos', eslogan: 'Esposo', whatsapp: '+595981000007' }
   ],
   vehiculos: [
    { patente: 'GRI333', marca: 'Fiat Uno', color: 'Gris', estac: 'Entre piso 1 · 21', conductores: ['patricia'] },
    { patente: 'AZU555', marca: 'Volkswagen Gol', color: 'Azul', estac: 'Entre piso 1 · 22', conductores: ['hugo'] },
    { patente: 'GRA777', marca: 'Kia Rio', color: 'Grafito', eslogan: 'El de los fines de semana', estac: 'Entre piso 2 · 5', conductores: ['hugo', 'patricia'] }
   ]
  },
  {
   edificio: 'Legacy 1', piso: '3', depto: '304', descripcion: 'Sin vehículo.',
   personas: [{ clave: 'elena', nombre: 'Elena', apellido: 'Duarte', eslogan: 'Vive sola', whatsapp: '+595981000008' }]
  },
  {
   edificio: 'Legacy 2', piso: '15', depto: '1502', hijos: true, descripcion: 'Familia con una hija.',
   mascotas: [{ especie: 'Perro', nombre: 'Toby' }],
   personas: [
    { clave: 'javier', nombre: 'Javier', apellido: 'Acosta', eslogan: 'Titular', whatsapp: '+595981000009' },
    { clave: 'sandra', nombre: 'Sandra', apellido: 'Acosta', eslogan: 'Esposa', whatsapp: '+595981000010' },
    { clave: 'valentina', nombre: 'Valentina', apellido: 'Acosta', eslogan: 'Hija', whatsapp: '' }
   ],
   vehiculos: [
    { patente: 'VER888', marca: 'Hyundai Tucson', color: 'Verde', estac: 'Sub suelo 1 · 15', conductores: ['javier', 'sandra'] },
    { patente: 'AMA999', marca: 'Chevrolet Onix', color: 'Amarillo', estac: 'Sub suelo 1 · 16', conductores: ['sandra'] }
   ]
  },
  {
   edificio: 'Legacy 1', piso: '9', depto: '901', descripcion: 'Residente de toda la vida.',
   personas: [{ clave: 'ramon', nombre: 'Ramón', apellido: 'Báez', eslogan: 'Titular', whatsapp: '+595981000011' }],
   vehiculos: [{ patente: 'BEI100', marca: 'Toyota Corolla', color: 'Beige', estac: 'Sub suelo 2 · 9', conductores: ['ramon'] }]
  },
  {
   edificio: 'Legacy 2', piso: 'Planta baja', depto: '002', descripcion: 'Departamento en planta baja.',
   mascotas: [{ especie: 'Ave', nombre: 'Kiwi' }],
   personas: [{ clave: 'gabriela', nombre: 'Gabriela', apellido: 'Servín', eslogan: 'Titular', whatsapp: '+595981000012' }],
   vehiculos: [{ patente: 'CEL404', marca: 'Nissan March', color: 'Celeste', estac: 'Planta baja · 7', conductores: ['gabriela'] }]
  }
 ],

 personal: [
  { nombre: 'Pedro', apellido: 'Gómez', eslogan: 'Turno noche', cargo: 'Portero de Legacy 1 y 2', whatsapp: '+595981222333' },
  { nombre: 'Carmen', apellido: 'Villalba', eslogan: 'Turno día', cargo: 'Portera de Legacy 1 y 2', whatsapp: '+595981222334' },
  { nombre: 'Mario', apellido: 'Sosa', eslogan: 'Mantenimiento', cargo: 'Encargado de mantenimiento', whatsapp: '+595981222335' }
 ],

 tercerizados: [
  { tipo: 'limpieza', nombre: 'Limpiex', eslogan: 'Limpieza profesional', whatsapp: '+595981444555',
    trabajadores: [{ nombre: 'Rosa Acosta', cedula: '3.456.789', whatsapp: '+595981444556' }, { nombre: 'Marcos Ibarra', cedula: '4.567.890', whatsapp: '' }] },
  { tipo: 'empresa', nombre: 'ElectroSur', eslogan: 'Instalaciones eléctricas', whatsapp: '+595981555666',
    trabajadores: [{ nombre: 'Luis Vera', cedula: '5.111.222', whatsapp: '+595981555667' }, { nombre: 'Diego Almada', cedula: '5.333.444', whatsapp: '' }] },
  { tipo: 'empresa', nombre: 'Ascensores del Este', eslogan: 'Mantenimiento de ascensores', whatsapp: '+595981666777',
    trabajadores: [{ nombre: 'Néstor Cabral', cedula: '2.987.654', whatsapp: '+595981666778' }] },
  { tipo: 'empresa', nombre: 'Jardines Verdes', eslogan: 'Jardinería y paisajismo', whatsapp: '+595981888999' },
  { tipo: 'empleada', nombre: 'Ana Duarte', eslogan: 'Empleada doméstica', whatsapp: '+595981777888', edificio: 'Legacy 1', depto: '301',
    trabajadores: [{ nombre: 'Ana Duarte', cedula: '4.123.456', whatsapp: '+595981777888' }] },
  { tipo: 'independiente', nombre: 'Julio Páez', eslogan: 'Plomero', whatsapp: '+595981999000' }
 ],

 registros: [
  { haceHoras: 1, residente: 3, persona: 'patricia', tipo: 'Ingreso', modo: 'Vehículo', vehiculo: 0 },
  { haceHoras: 3, residente: 0, persona: 'marta', tipo: 'Salida', modo: 'Vehículo', vehiculo: 1 },
  { haceHoras: 4, residente: 1, persona: 'tomas', tipo: 'Salida', modo: 'A pie' },
  { haceHoras: 6, residente: 2, persona: 'roberto', tipo: 'Ingreso', modo: 'Vehículo', vehiculo: 0 },
  { haceHoras: 8, residente: 5, persona: 'valentina', tipo: 'Salida', modo: 'A pie' },
  { haceHoras: 10, residente: 5, persona: 'javier', tipo: 'Salida', modo: 'Vehículo', vehiculo: 0 },
  { haceHoras: 12, residente: 4, persona: 'elena', tipo: 'Ingreso', modo: 'A pie' },
  { haceHoras: 20, residente: 6, persona: 'ramon', tipo: 'Salida', modo: 'Vehículo', vehiculo: 0 },
  { haceHoras: 26, residente: 7, persona: 'gabriela', tipo: 'Ingreso', modo: 'Vehículo', vehiculo: 0 },
  { haceHoras: 30, residente: 0, persona: 'carlos', tipo: 'Ingreso', modo: 'Vehículo', vehiculo: 0 }
 ],

 // Una visita de una empresa que está adentro ahora (empresa y residente por posición)
 visitasEnCurso: [
  { empresa: 0, residente: 3, haceHoras: 1.5, personal: [0, 1], descripcion: 'Limpieza de la terraza para el evento de esta noche' }
 ],

 // Visitas a un departamento y eventos de los residentes
 eventos: [
  {
   tipo: 'terraza', titulo: 'Cumpleaños de Sofía', residente: 3, persona: 'patricia', esperados: 25, haceHoras: 2,
   descripcion: 'Terraza de Legacy 2, de 19:00 a 01:00',
   invitados: [
    { nombre: 'Andrea Molina', cedula: '4.001.001', estado: 'adentro' },
    { nombre: 'Bruno Cáceres', cedula: '4.001.002', estado: 'adentro' },
    { nombre: 'Camila Núñez', cedula: '4.001.003', estado: 'adentro' },
    { nombre: 'Daniel Ortiz', cedula: '4.001.004', estado: 'salio' },
    { nombre: 'Estela Peralta', cedula: '4.001.005', estado: 'espera' },
    { nombre: 'Fabián Quiroga', cedula: '4.001.006', estado: 'espera' }
   ]
  },
  {
   tipo: 'visita', residente: 0, persona: 'marta', haceHoras: 0.7,
   invitados: [{ nombre: 'María Paz', cedula: '3.210.987', estado: 'adentro' }]
  }
 ],

 reglamentos: [
  { titulo: 'Horario de mudanzas', peso: 'principal', condiciones: [
    'Las mudanzas se hacen solo de lunes a viernes, de 8:00 a 17:00.',
    'Hay que avisar a la portería con 48 horas de anticipación.',
    'El camión debe usar la entrada de servicio.' ] },
  { titulo: 'Uso de la terraza', peso: 'normal', condiciones: [
    'Se reserva con la administración y se paga por hora.',
    'El portero controla la lista de invitados y las horas de uso.',
    'La música debe terminar a la 01:00.' ] },
  { titulo: 'Visitas y ruidos', peso: 'detalle', condiciones: [
    'Toda visita se anuncia al departamento antes de ingresar.',
    'Después de las 22:00 se pide mantener el silencio en los pasillos.' ] }
 ],

 tareas: [
  { titulo: 'Limpiar la planta baja', icono: 'brush-fill', dias: [1, 3, 5], hora: '07:00', descripcion: 'Hall, escaleras y vereda.' },
  { titulo: 'Regar las plantas', icono: 'droplet-fill', dias: [2, 4, 6], hora: '08:00', descripcion: 'De mañana y de tarde, si no llueve.' },
  { titulo: 'Controlar los generadores', icono: 'lightning-charge-fill', dias: [0, 1, 2, 3, 4, 5, 6], hora: '18:00', descripcion: 'De los dos edificios, sobre todo con mal tiempo.' },
  { titulo: 'Limpiar el lobby', icono: 'brush-fill', dias: [0], hora: '09:00', descripcion: 'Los domingos.' },
  { titulo: 'Controlar que estén todas las llaves', icono: 'key-fill', dias: [0, 1, 2, 3, 4, 5, 6], hora: '05:50', descripcion: 'Antes de entregar el turno.' },
  { titulo: 'Revisar el ascensor de Legacy 2', icono: 'arrow-down-up', una: true, enMinutos: 2, descripcion: 'Tarea de ejemplo: esta alerta aparece sola y suena, para ver cómo funcionan.' }
 ]
};
