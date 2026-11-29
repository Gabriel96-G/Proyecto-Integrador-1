// Un solo almacén por proceso. Los módulos comparten estos mismos arreglos.
const nivelesComplejidad = [
  { id: '1', codigo: '1', nombre: 'Básico', descripcion: 'Nivel básico.' },
  { id: '2', codigo: '2', nombre: 'Intermedio', descripcion: 'Nivel intermedio.' },
  { id: '3', codigo: '3', nombre: 'Avanzado', descripcion: 'Nivel avanzado.' },
  { id: '4', codigo: '4', nombre: 'Certificación', descripcion: 'Nivel de certificación.' },
  { id: '5', codigo: '5', nombre: 'Nivel variable', descripcion: 'Nivel definido según el curso.' }
];

module.exports = { estados: [], escuelas: [], nivelesComplejidad, cursos: [] };
