/**
 * @file Definición de tipos e interfaces principales del Sistema de Apartado y Disponibilidad de Aulas.
 * Modela las entidades de clases oficiales, apartados especiales, espacios físicos,
 * franjas horarias y resultados de comparación entre catálogos académicos.
 */

/** Días académicos habilitados en el sistema (Lunes a Sábado). */
export type DayOfWeek = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado';

/** Representa una materia o clase recurrente importada del catálogo oficial institucional. */
export interface OfficialClass {
  id: string;
  classroom: string;
  day: DayOfWeek;
  /** Hora de inicio en formato interno 24h ("07:00"). */
  startTime: string;
  /** Hora de finalización en formato interno 24h ("08:30"). */
  endTime: string;
  subject: string;
  teacher: string;
  /** Código de curso o NRC opcional. */
  nrc?: string;
  /** Programa educativo o carrera asociada. */
  career?: string;
  /** Identificador original proveniente del archivo Excel (ej. "AGO201", "LG0811", "AG-CUM"). */
  rawRoomId?: string;
}

/** Modalidad de programación de un apartado de aula. */
export type ReservationType = 'Por Fecha' | 'Por Rango';

/** Lista predeterminada de técnicos audiovisuales autorizados para registrar apartados. */
export const DEFAULT_TECHNICIANS: string[] = [
  'Aylin Torres',
  'Carmen Zazueta',
  'Carlos Serna',
  'Cristina Piñuelas',
  'Daniela Naranjo',
  'Edna Rodriguez',
  'Stipe Nevescanin'
];

/** Representa un apartado o reserva temporal realizada sobre un aula o laboratorio. */
export interface ClassroomReservation {
  id: string;
  /** Persona, docente o evento solicitante del espacio. */
  applicant: string;
  /** Nombre del aula o laboratorio asignado (ej. "Aula 1215", "CUM", "Laboratorio 600"). */
  classroom: string;
  type: ReservationType;
  /** Fecha y hora de inicio en formato ISO local ("YYYY-MM-DDTHH:mm"). */
  startDateTime: string;
  /** Fecha y hora de término en formato ISO local ("YYYY-MM-DDTHH:mm"). */
  endDateTime: string;
  /** Técnico audiovisual responsable del registro del apartado. */
  technician?: string;
  reason?: string;
  notes?: string;
  status: 'Confirmado' | 'Cancelado';
  createdAt: string;
}

/** Metadatos y equipamiento físico de un aula teórica o laboratorio. */
export interface ClassroomInfo {
  id: string;
  /** Código identificador del espacio (ej. "111", "600", "CUM"). */
  code: string;
  /** Nombre legible mostrado en pantalla (ej. "Aula 111", "Laboratorio 600", "CUM"). */
  name: string;
  /** Edificio al que pertenece (ej. "Edificio 100", "Edificio 1200", "CUM"). */
  building: string;
  capacity: number;
  type: 'Aula Teórica' | 'Laboratorio' | 'Aula Magna' | 'Auditorio';
  hasProjector: boolean;
  hasAirConditioning: boolean;
  hasScreens?: boolean;
  hasTables?: boolean;
  hasDeskChairs?: boolean;
  hasChairs?: boolean;
}

/** Información de auditoría del último catálogo de clases cargado en el sistema. */
export interface CatalogMetadata {
  lastUpdated: string;
  fileName: string;
  totalRecords: number;
  uploadedBy?: string;
}

/** Bloque de 30 minutos utilizado en la cuadrícula semanal de disponibilidad. */
export interface TimeSlot {
  /** Hora de inicio en 24h ("07:00"). */
  time24: string;
  /** Hora de fin en 24h ("07:30"). */
  endTime24: string;
  /** Etiqueta formateada en 12h ("07:00 a. m."). */
  label12: string;
  /** Etiqueta de fin formateada en 12h ("07:30 a. m."). */
  endLabel12: string;
  /** Hora de inicio corta ("7:00"). */
  startDisplay: string;
  /** Hora de fin corta ("7:30"). */
  endDisplay: string;
  startPeriod: string;
  endPeriod: string;
}

/** Registro individual de diferencia (alta o baja) al comparar dos catálogos Excel. */
export interface CatalogDiffItem {
  id: string;
  type: 'baja' | 'alta';
  subject: string;
  teacher: string;
  classroom: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  nrc?: string;
  note?: string;
}

/** Resultado consolidado de comparar el catálogo activo contra uno recién importado. */
export interface CatalogComparisonResult {
  /** Clases dadas de baja (presentes en el catálogo anterior y ausentes en el nuevo). */
  bajas: CatalogDiffItem[];
  /** Clases nuevas programadas (presentes en el nuevo catálogo y ausentes en el anterior). */
  altas: CatalogDiffItem[];
  sinCambiosCount: number;
  oldTotal: number;
  newTotal: number;
}
