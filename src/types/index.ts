export type DayOfWeek = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado';

export interface OfficialClass {
  id: string;
  classroom: string;
  day: DayOfWeek;
  startTime: string; // "07:00" in 24h HH:mm
  endTime: string;   // "08:30" in 24h HH:mm
  subject: string;
  teacher: string;
  nrc?: string;      // Class code / NRC
  career?: string;   // Programa académico
  rawRoomId?: string;// ID original en el archivo (ej. AGO201)
}

export type ReservationType = 'Por Fecha' | 'Por Rango';

export const DEFAULT_TECHNICIANS: string[] = [
  'Aylin Torres',
  'Carmen Zazueta',
  'Carlos Serna',
  'Cristina Piñuelas',
  'Daniela Naranjo',
  'Edna Rodriguez',
  'Stipe Nevescanin'
];

export interface ClassroomReservation {
  id: string;
  applicant: string;      // "Apartado para": nombre escrito manualmente
  classroom: string;      // "Aula AG0111"
  type: ReservationType;  // "Por Fecha"
  startDateTime: string;  // "YYYY-MM-DDTHH:mm"
  endDateTime: string;    // "YYYY-MM-DDTHH:mm"
  technician?: string;    // Técnico audiovisual que realizó el apartado
  reason?: string;
  notes?: string;
  status: 'Confirmado' | 'Cancelado';
  createdAt: string;
}

export interface ClassroomInfo {
  id: string;
  code: string;           // "AG0111"
  name: string;           // "Aula AG0111"
  building: string;       // "Edificio AG"
  capacity: number;       // 40
  type: 'Aula Teórica' | 'Laboratorio' | 'Aula Magna' | 'Auditorio';
  hasProjector: boolean;
  hasAirConditioning: boolean;
  hasScreens?: boolean;
  hasTables?: boolean;
  hasDeskChairs?: boolean;
  hasChairs?: boolean;
}

export interface CatalogMetadata {
  lastUpdated: string;
  fileName: string;
  totalRecords: number;
  uploadedBy?: string;
}

export interface TimeSlot {
  time24: string;       // "07:00", "07:30", etc.
  endTime24: string;    // "07:30", "08:00", etc.
  label12: string;      // "07:00 a. m."
  endLabel12: string;   // "07:30 a. m."
  startDisplay: string; // "7:00"
  endDisplay: string;   // "7:30"
  startPeriod: string;  // "am" / "pm"
  endPeriod: string;    // "am" / "pm"
}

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

export interface CatalogComparisonResult {
  bajas: CatalogDiffItem[];      // Clases dadas de baja (estaban en el catálogo viejo y ya no en el nuevo)
  altas: CatalogDiffItem[];      // Clases nuevas programadas (aparecen en el nuevo catálogo y no en el viejo)
  sinCambiosCount: number;
  oldTotal: number;
  newTotal: number;
}
