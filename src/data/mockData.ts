import { ClassroomInfo, OfficialClass, ClassroomReservation, CatalogMetadata } from '../types';

const TEORICAS_CODES = [
  '111', '112', '113', '114', 
  '121', '122', '123', '124', 
  '201', '202', 
  '312', '321', '323', '324', 
  '411', '412', '413', '414', '421', '422', '423', '424', '425', 
  '511', '512', '513', '514', '515', '521', '522', '523', '524', '525', 
  '721', '722', '723', '725', 
  '1212', '1215', '1216', '1217', '1218', '1219', '1220'
];

const LABS_CODES = [
  '203', '325', '711', '712', '713', '724', '600', '1211', '1213'
];

function getBuilding(code: string): string {
  if (code.startsWith('12')) return 'Edificio 1200';
  if (code.startsWith('7')) return 'Edificio 700';
  if (code.startsWith('6')) return 'Edificio 600';
  if (code.startsWith('5')) return 'Edificio 500';
  if (code.startsWith('4')) return 'Edificio 400';
  if (code.startsWith('3')) return 'Edificio 300';
  if (code.startsWith('2')) return 'Edificio 200';
  return 'Edificio 100';
}

function getCapacity(code: string, isLab: boolean): number {
  if (isLab) return 30;
  if (code.startsWith('12')) return 45;
  if (code.startsWith('5') || code.startsWith('4')) return 40;
  return 35;
}

export const INITIAL_CLASSROOMS: ClassroomInfo[] = [
  // 44 Aulas Teóricas
  ...TEORICAS_CODES.map((code) => ({
    id: `teorica-${code}`,
    code,
    name: `Aula ${code}`,
    building: getBuilding(code),
    capacity: getCapacity(code, false),
    type: 'Aula Teórica' as const,
    hasProjector: true,
    hasAirConditioning: true,
    hasScreens: false,
    hasTables: false,
    hasDeskChairs: true,
    hasChairs: false,
  })),

  // 9 Laboratorios
  ...LABS_CODES.map((code) => ({
    id: `lab-${code}`,
    code,
    name: `Laboratorio ${code}`,
    building: getBuilding(code),
    capacity: getCapacity(code, true),
    type: 'Laboratorio' as const,
    hasProjector: true,
    hasAirConditioning: true,
    hasScreens: false,
    hasTables: true,
    hasDeskChairs: false,
    hasChairs: true,
  })),

  // Aula CUM (en catálogo AG-CUM y en aulas CUM)
  {
    id: 'teorica-cum',
    code: 'CUM',
    name: 'CUM',
    building: 'CUM',
    capacity: 50,
    type: 'Aula Teórica' as const,
    hasProjector: true,
    hasAirConditioning: true,
    hasScreens: true,
    hasTables: true,
    hasDeskChairs: false,
    hasChairs: true,
  },
];

/**
 * Estructura exacta en JSON enviada para el catálogo de clases oficial:
 */
export const RAW_EXCEL_SAMPLE_JSON = [
  {
    "ID Instal": "LG1215",
    "Nombre clase": "Calculo",
    "Hr Ini Cls": "12:00:00",
    "Hr Fin Cls": "13:00:00",
    "Lun": "Y",
    "Mart": "Y",
    "Miérc": "Y",
    "Jue": "Y",
    "Vier": "N"
  },
  {
    "ID Instal": "AG-1217",
    "Nombre clase": "Calculo II",
    "Hr Ini Cls": "08:00:00",
    "Hr Fin Cls": "09:00:00",
    "Lun": "Y",
    "Mart": "Y",
    "Miérc": "N",
    "Jue": "Y",
    "Vier": "Y"
  },
  {
    "ID Instal": "LG1212",
    "Nombre clase": "Diseño de Experimentos",
    "Hr Ini Cls": "15:00:00",
    "Hr Fin Cls": "16:00:00",
    "Lun": "Y",
    "Mart": "Y",
    "Miérc": "Y",
    "Jue": "N",
    "Vier": "Y"
  }
];

// Conversión dinámica del JSON usando la expresión regular id.replace(/\D/g, '')
function parseSampleJsonToClasses(): OfficialClass[] {
  const result: OfficialClass[] = [];
  const dayKeys: { key: keyof typeof RAW_EXCEL_SAMPLE_JSON[0]; day: 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' }[] = [
    { key: 'Lun', day: 'Lunes' },
    { key: 'Mart', day: 'Martes' },
    { key: 'Miérc', day: 'Miércoles' },
    { key: 'Jue', day: 'Jueves' },
    { key: 'Vier', day: 'Viernes' },
  ];

  const teacherMapByClassroom: Record<string, string> = {
    '1215': 'Dr. Ramón Antonio Morales',
    '1217': 'Mtro. Luis Carlos Peralta',
    '1212': 'Dra. Silvia Guadalupe Ibarra',
  };

  RAW_EXCEL_SAMPLE_JSON.forEach((item, index) => {
    // Limpieza de ID Instal usando Regex para extraer únicamente los números
    const cleanNumber = item['ID Instal'].replace(/\D/g, '');
    const classroomName = `Aula ${cleanNumber}`;
    const startTime = item['Hr Ini Cls'].slice(0, 5); // "12:00"
    const endTime = item['Hr Fin Cls'].slice(0, 5);   // "13:00"
    const subject = item['Nombre clase'];
    const teacher = teacherMapByClassroom[cleanNumber] || 'Dr. Ramón Antonio Morales';

    dayKeys.forEach(({ key, day }) => {
      if (item[key] === 'Y') {
        result.push({
          id: `sample-${index}-${day}`,
          classroom: classroomName,
          day,
          startTime,
          endTime,
          subject,
          teacher,
          nrc: `NRC-${cleanNumber}`,
          career: 'Ingeniería / Ciencias',
        });
      }
    });
  });

  return result;
}

export const INITIAL_OFFICIAL_CLASSES: OfficialClass[] = [
  // Clases generadas estrictamente desde el JSON provisto por el usuario
  ...parseSampleJsonToClasses(),

  // Aula 111 (Demostración complementaria)
  {
    id: 'cls-1',
    classroom: 'Aula 111',
    day: 'Lunes',
    startTime: '07:00',
    endTime: '08:30',
    subject: 'Anatomia y Fisiologia',
    teacher: 'Dr. Carlos Valenzuela',
    nrc: 'MED-101',
    career: 'Medicina General',
  },
  {
    id: 'cls-2',
    classroom: 'Aula 111',
    day: 'Miércoles',
    startTime: '07:00',
    endTime: '08:30',
    subject: 'Anatomia y Fisiologia',
    teacher: 'Dr. Carlos Valenzuela',
    nrc: 'MED-101',
    career: 'Medicina General',
  },
  {
    id: 'cls-3',
    classroom: 'Aula 111',
    day: 'Viernes',
    startTime: '07:00',
    endTime: '08:30',
    subject: 'Anatomia y Fisiologia',
    teacher: 'Dr. Carlos Valenzuela',
    nrc: 'MED-101',
    career: 'Medicina General',
  },
  {
    id: 'cls-4',
    classroom: 'Aula 111',
    day: 'Lunes',
    startTime: '09:00',
    endTime: '11:00',
    subject: 'Bioquímica Médica',
    teacher: 'Dra. Laura Montes',
    nrc: 'MED-205',
    career: 'Medicina General',
  },
  {
    id: 'cls-5',
    classroom: 'Aula 111',
    day: 'Miércoles',
    startTime: '09:00',
    endTime: '11:00',
    subject: 'Bioquímica Médica',
    teacher: 'Dra. Laura Montes',
    nrc: 'MED-205',
    career: 'Medicina General',
  },
  {
    id: 'cls-6',
    classroom: 'Aula 111',
    day: 'Martes',
    startTime: '07:00',
    endTime: '09:00',
    subject: 'Microbiología General',
    teacher: 'Mtro. Fernando Soto',
    nrc: 'QFB-104',
    career: 'Químico Farmacobiólogo',
  },
  {
    id: 'cls-7',
    classroom: 'Aula 111',
    day: 'Jueves',
    startTime: '07:00',
    endTime: '09:00',
    subject: 'Microbiología General',
    teacher: 'Mtro. Fernando Soto',
    nrc: 'QFB-104',
    career: 'Químico Farmacobiólogo',
  },
  {
    id: 'cls-8',
    classroom: 'Aula 111',
    day: 'Lunes',
    startTime: '11:30',
    endTime: '13:00',
    subject: 'Histología Humana',
    teacher: 'Dr. Roberto Méndez',
    nrc: 'MED-310',
    career: 'Medicina General',
  },
  {
    id: 'cls-9',
    classroom: 'Aula 111',
    day: 'Miércoles',
    startTime: '11:30',
    endTime: '13:00',
    subject: 'Histología Humana',
    teacher: 'Dr. Roberto Méndez',
    nrc: 'MED-310',
    career: 'Medicina General',
  },
  {
    id: 'cls-10',
    classroom: 'Aula 111',
    day: 'Martes',
    startTime: '11:00',
    endTime: '13:00',
    subject: 'Farmacología Básica',
    teacher: 'Dra. Patricia Garza',
    nrc: 'MED-412',
    career: 'Medicina General',
  },
  {
    id: 'cls-11',
    classroom: 'Aula 111',
    day: 'Jueves',
    startTime: '11:00',
    endTime: '13:00',
    subject: 'Farmacología Básica',
    teacher: 'Dra. Patricia Garza',
    nrc: 'MED-412',
    career: 'Medicina General',
  },
  {
    id: 'cls-12',
    classroom: 'Aula 111',
    day: 'Lunes',
    startTime: '14:00',
    endTime: '16:00',
    subject: 'Inmunología Clínica',
    teacher: 'Dra. Sofía Navarro',
    nrc: 'MED-501',
    career: 'Medicina General',
  },
  {
    id: 'cls-13',
    classroom: 'Aula 111',
    day: 'Miércoles',
    startTime: '14:00',
    endTime: '16:00',
    subject: 'Inmunología Clínica',
    teacher: 'Dra. Sofía Navarro',
    nrc: 'MED-501',
    career: 'Medicina General',
  },
  {
    id: 'cls-14',
    classroom: 'Aula 111',
    day: 'Martes',
    startTime: '16:00',
    endTime: '18:00',
    subject: 'Patología Estructural',
    teacher: 'Dr. Emilio Ramos',
    nrc: 'MED-602',
    career: 'Medicina General',
  },
  {
    id: 'cls-15',
    classroom: 'Aula 111',
    day: 'Jueves',
    startTime: '16:00',
    endTime: '18:00',
    subject: 'Patología Estructural',
    teacher: 'Dr. Emilio Ramos',
    nrc: 'MED-602',
    career: 'Medicina General',
  },
  {
    id: 'cls-16',
    classroom: 'Aula 111',
    day: 'Viernes',
    startTime: '10:00',
    endTime: '12:00',
    subject: 'Ética y Bioética Médica',
    teacher: 'Mtra. Elena Morales',
    nrc: 'MED-108',
    career: 'Medicina General',
  },

  // Aula 112
  {
    id: 'cls-20',
    classroom: 'Aula 112',
    day: 'Lunes',
    startTime: '08:00',
    endTime: '10:00',
    subject: 'Cálculo Diferencial',
    teacher: 'Ing. Alejandro Vega',
    nrc: 'ING-101',
    career: 'Ingeniería Biomédica',
  },
  {
    id: 'cls-21',
    classroom: 'Aula 112',
    day: 'Miércoles',
    startTime: '08:00',
    endTime: '10:00',
    subject: 'Cálculo Diferencial',
    teacher: 'Ing. Alejandro Vega',
    nrc: 'ING-101',
    career: 'Ingeniería Biomédica',
  },
  {
    id: 'cls-22',
    classroom: 'Aula 112',
    day: 'Martes',
    startTime: '10:00',
    endTime: '12:00',
    subject: 'Física Biomédica',
    teacher: 'Dr. Héctor Sandoval',
    nrc: 'ING-203',
    career: 'Ingeniería Biomédica',
  },
  {
    id: 'cls-23',
    classroom: 'Aula 112',
    day: 'Jueves',
    startTime: '10:00',
    endTime: '12:00',
    subject: 'Física Biomédica',
    teacher: 'Dr. Héctor Sandoval',
    nrc: 'ING-203',
    career: 'Ingeniería Biomédica',
  },

  // Aula 121
  {
    id: 'cls-30',
    classroom: 'Aula 121',
    day: 'Lunes',
    startTime: '07:00',
    endTime: '09:00',
    subject: 'Álgebra Lineal',
    teacher: 'Dra. Carmen Beltrán',
    nrc: 'MAT-102',
    career: 'Tronco Común',
  },
  {
    id: 'cls-31',
    classroom: 'Aula 121',
    day: 'Miércoles',
    startTime: '07:00',
    endTime: '09:00',
    subject: 'Álgebra Lineal',
    teacher: 'Dra. Carmen Beltrán',
    nrc: 'MAT-102',
    career: 'Tronco Común',
  },

  // Aula 221
  {
    id: 'cls-40',
    classroom: 'Aula 221',
    day: 'Martes',
    startTime: '09:00',
    endTime: '11:00',
    subject: 'Química Orgánica',
    teacher: 'Dr. Guillermo Osuna',
    nrc: 'QUI-201',
    career: 'Químico Farmacobiólogo',
  },
  {
    id: 'cls-41',
    classroom: 'Aula 221',
    day: 'Jueves',
    startTime: '09:00',
    endTime: '11:00',
    subject: 'Química Orgánica',
    teacher: 'Dr. Guillermo Osuna',
    nrc: 'QUI-201',
    career: 'Químico Farmacobiólogo',
  },

  // Aula 312
  {
    id: 'cls-50',
    classroom: 'Aula 312',
    day: 'Lunes',
    startTime: '10:00',
    endTime: '12:00',
    subject: 'Estadística y Probabilidad',
    teacher: 'Mtro. Javier Campas',
    nrc: 'EST-105',
    career: 'Ciencias de la Salud',
  },

  // Aula 411
  {
    id: 'cls-60',
    classroom: 'Aula 411',
    day: 'Viernes',
    startTime: '08:00',
    endTime: '10:00',
    subject: 'Metodología de la Investigación',
    teacher: 'Dra. Rosa Isela Mendívil',
    nrc: 'INV-301',
    career: 'Medicina General',
  },

  // Aula 511
  {
    id: 'cls-70',
    classroom: 'Aula 511',
    day: 'Martes',
    startTime: '13:00',
    endTime: '15:00',
    subject: 'Salud Pública y Epidemiología',
    teacher: 'Dr. Martín Pacheco',
    nrc: 'SP-402',
    career: 'Medicina General',
  },

  // Aula 721
  {
    id: 'cls-80',
    classroom: 'Aula 721',
    day: 'Miércoles',
    startTime: '11:00',
    endTime: '13:00',
    subject: 'Bioética en la Investigación',
    teacher: 'Dra. Claudia Almada',
    nrc: 'BIO-202',
    career: 'Posgrados',
  },

  // Aula 1212
  {
    id: 'cls-90',
    classroom: 'Aula 1212',
    day: 'Jueves',
    startTime: '08:00',
    endTime: '10:00',
    subject: 'Fisiopatología Humana',
    teacher: 'Dr. Salvador Fierro',
    nrc: 'FIS-305',
    career: 'Medicina General',
  },

  // Laboratorio 203
  {
    id: 'cls-100',
    classroom: 'Laboratorio 203',
    day: 'Lunes',
    startTime: '08:00',
    endTime: '11:00',
    subject: 'Práctica de Bioquímica',
    teacher: 'Dra. Laura Montes',
    nrc: 'LAB-203A',
    career: 'Medicina General',
  },
  {
    id: 'cls-101',
    classroom: 'Laboratorio 203',
    day: 'Miércoles',
    startTime: '08:00',
    endTime: '11:00',
    subject: 'Práctica de Bioquímica',
    teacher: 'Dra. Laura Montes',
    nrc: 'LAB-203B',
    career: 'Medicina General',
  },

  // Laboratorio 325
  {
    id: 'cls-110',
    classroom: 'Laboratorio 325',
    day: 'Martes',
    startTime: '09:00',
    endTime: '12:00',
    subject: 'Práctica de Microbiología',
    teacher: 'Mtro. Fernando Soto',
    nrc: 'LAB-325A',
    career: 'QFB',
  },

  // Laboratorio 711
  {
    id: 'cls-120',
    classroom: 'Laboratorio 711',
    day: 'Jueves',
    startTime: '10:00',
    endTime: '13:00',
    subject: 'Laboratorio de Histopatología',
    teacher: 'Dr. Roberto Méndez',
    nrc: 'LAB-711A',
    career: 'Medicina General',
  },

  // Laboratorio 1211
  {
    id: 'cls-130',
    classroom: 'Laboratorio 1211',
    day: 'Viernes',
    startTime: '07:00',
    endTime: '10:00',
    subject: 'Simulación Médica y Urgencias',
    teacher: 'Dr. Carlos Valenzuela',
    nrc: 'LAB-1211',
    career: 'Medicina General',
  },
];

export const INITIAL_RESERVATIONS: ClassroomReservation[] = [
  {
    id: 'res-101',
    applicant: 'Coordinación Académica - Examen Extraordinario',
    classroom: 'Aula 111',
    type: 'Por Fecha',
    startDateTime: '2026-10-30T16:30',
    endDateTime: '2026-10-30T18:00',
    technician: 'Carlos Serna',
    reason: 'Aplicación de examen extraordinario departamental',
    notes: 'Requiere proyector y clima encendido',
    status: 'Confirmado',
    createdAt: '2026-10-25T10:15:00',
  },
  {
    id: 'res-102',
    applicant: 'Sociedad de Alumnos de Medicina',
    classroom: 'Aula 111',
    type: 'Por Fecha',
    startDateTime: '2026-11-06T12:30',
    endDateTime: '2026-11-06T14:30',
    technician: 'Aylin Torres',
    reason: 'Taller de Primeros Auxilios y RCP',
    notes: 'Materiales especiales de simulación',
    status: 'Confirmado',
    createdAt: '2026-10-26T14:20:00',
  },
  {
    id: 'res-103',
    applicant: 'Docente de Farmacología',
    classroom: 'Laboratorio 203',
    type: 'Por Fecha',
    startDateTime: '2026-11-03T11:00',
    endDateTime: '2026-11-03T13:00',
    technician: 'Cristina Piñuelas',
    reason: 'Práctica extraordinaria de laboratorio',
    status: 'Confirmado',
    createdAt: '2026-10-26T15:00:00',
  },
];

export const INITIAL_METADATA: CatalogMetadata = {
  lastUpdated: '2026-10-27T08:30:00',
  fileName: 'Catalogo_Clases_Oficial_ITSON.xlsx',
  totalRecords: 26,
  uploadedBy: 'Jefatura de Registro y Control Escolar',
};
