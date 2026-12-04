import { DayOfWeek, TimeSlot, OfficialClass, ClassroomReservation, ClassroomInfo } from '../types';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/**
 * Ordena un listado de aulas de forma natural y ascendente por número/código
 * (ejemplo: 111, 112, 113, 114, 201, 202, ... 1801, CUM).
 */
export function sortClassroomsNaturally(list: ClassroomInfo[]): ClassroomInfo[] {
  return [...list].sort((a, b) => {
    const numA = parseInt(a.code.replace(/\D/g, '') || a.name.replace(/\D/g, '') || '0', 10);
    const numB = parseInt(b.code.replace(/\D/g, '') || b.name.replace(/\D/g, '') || '0', 10);

    if (numA !== 0 && numB !== 0 && numA !== numB) {
      return numA - numB;
    }
    if (numA !== 0 && numB === 0) return -1;
    if (numA === 0 && numB !== 0) return 1;

    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });
}

/**
 * Generates 30-minute time slots from 07:00 to 20:00 (8:00 PM)
 * Provides two-column start and end display values (e.g. 7:00 and 7:30)
 */
export function generateTimeSlots(): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const startHour = 7;
  const endHour = 20; // Ampliado hasta las 8:00 PM inclusive

  for (let h = startHour; h <= endHour; h++) {
    for (const m of [0, 30]) {
      // Si llegamos a las 20:00 (8:00 PM) con m > 0, detenemos para no exceder las 8:00 PM
      if (h === endHour && m > 0) break;

      const hourStr = h.toString().padStart(2, '0');
      const minStr = m.toString().padStart(2, '0');
      const time24 = `${hourStr}:${minStr}`;

      // Calcular hora fin (+30 min)
      let nextH = h;
      let nextM = m + 30;
      if (nextM >= 60) {
        nextH += 1;
        nextM -= 60;
      }
      const nextHStr = nextH.toString().padStart(2, '0');
      const nextMStr = nextM.toString().padStart(2, '0');
      const endTime24 = `${nextHStr}:${nextMStr}`;

      const period = h >= 12 ? 'pm' : 'am';
      let h12 = h % 12;
      if (h12 === 0) h12 = 12;
      const label12 = `${h12.toString().padStart(2, '0')}:${minStr} ${h >= 12 ? 'p. m.' : 'a. m.'}`;
      const startDisplay = `${h12}:${minStr}`;

      const endPeriod = nextH >= 12 ? 'pm' : 'am';
      let endH12 = nextH % 12;
      if (endH12 === 0) endH12 = 12;
      const endLabel12 = `${endH12.toString().padStart(2, '0')}:${nextMStr} ${nextH >= 12 ? 'p. m.' : 'a. m.'}`;
      const endDisplay = `${endH12}:${nextMStr}`;

      slots.push({
        time24,
        endTime24,
        label12,
        endLabel12,
        startDisplay,
        endDisplay,
        startPeriod: period,
        endPeriod,
      });
    }
  }
  return slots;
}

/**
 * Opciones de horarios en punto (:00) y medias horas (:30) desde las 07:00 hasta las 20:00 (8:00 p. m.)
 */
export interface HalfHourOption {
  value: string; // "07:00", "07:30", etc.
  label: string; // "07:00 a. m.", "07:30 a. m.", etc.
  display: string; // "7:00", "7:30"
  period: 'am' | 'pm';
}

export function generateHalfHourOptions(startHour = 7, endHour = 20): HalfHourOption[] {
  const options: HalfHourOption[] = [];
  for (let h = startHour; h <= endHour; h++) {
    for (const m of [0, 30]) {
      if (h === endHour && m > 0) break; // Hasta las 20:00 inclusive
      const hStr = h.toString().padStart(2, '0');
      const mStr = m.toString().padStart(2, '0');
      const value = `${hStr}:${mStr}`;
      const period: 'am' | 'pm' = h >= 12 ? 'pm' : 'am';
      let h12 = h % 12;
      if (h12 === 0) h12 = 12;
      const label = `${h12.toString().padStart(2, '0')}:${mStr} ${h >= 12 ? 'p. m.' : 'a. m.'}`;
      const display = `${h12}:${mStr}`;
      options.push({ value, label, display, period });
    }
  }
  return options;
}

export const HALF_HOUR_START_OPTIONS = generateHalfHourOptions(7, 19); // 07:00 a 19:30
export const HALF_HOUR_END_OPTIONS = generateHalfHourOptions(7, 20).filter((opt) => opt.value !== '07:00'); // 07:30 a 20:00

/**
 * Ajusta cualquier hora a la hora en punto (:00) o media hora (:30) más cercana
 */
export function snapToHalfHour(timeStr: string): string {
  if (!timeStr) return '07:00';
  const parts = timeStr.split(':');
  let h = parseInt(parts[0], 10) || 7;
  let m = parseInt(parts[1], 10) || 0;
  if (m < 15) {
    m = 0;
  } else if (m < 45) {
    m = 30;
  } else {
    h = Math.min(h + 1, 20);
    m = 0;
  }
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Ajusta una cadena de fecha-hora (YYYY-MM-DDTHH:mm) para que la hora sea en punto o media hora
 */
export function snapDateTimeToHalfHour(dateTimeStr: string): string {
  if (!dateTimeStr) return '';
  const [datePart, timePart] = dateTimeStr.split('T');
  if (!datePart) return dateTimeStr;
  const snappedTime = snapToHalfHour(timePart || '10:00');
  return `${datePart}T${snappedTime}`;
}

/**
 * Converts HH:mm (24h) to total minutes from midnight
 */
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Checks if a time slot (e.g. 07:00 to 07:30) falls within a class schedule [classStart, classEnd)
 */
export function isSlotOccupiedByClass(
  slotTime24: string,
  classItem: OfficialClass
): boolean {
  const slotMinutes = timeToMinutes(slotTime24);
  const classStart = timeToMinutes(classItem.startTime);
  const classEnd = timeToMinutes(classItem.endTime);

  // Slot covers [slotMinutes, slotMinutes + 30)
  return slotMinutes >= classStart && slotMinutes < classEnd;
}

/**
 * Maps Javascript Date getDay() (0: Sunday, 1: Monday, ... 5: Friday, 6: Saturday) to DayOfWeek
 */
export function getDayOfWeekFromDate(date: Date): DayOfWeek | null {
  const dayIndex = date.getDay();
  switch (dayIndex) {
    case 1:
      return 'Lunes';
    case 2:
      return 'Martes';
    case 3:
      return 'Miércoles';
    case 4:
      return 'Jueves';
    case 5:
      return 'Viernes';
    case 6:
      return 'Sábado';
    default:
      return null;
  }
}

/**
 * Format Date object to YYYY-MM-DDTHH:mm for datetime-local input
 */
export function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}

/**
 * Formats a 24-hour time string "14:30" to "02:30 p. m."
 */
export function formatTime12(time24: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = mStr || '00';
  const period = h >= 12 ? 'p. m.' : 'a. m.';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${h12.toString().padStart(2, '0')}:${m} ${period}`;
}

/**
 * Checks if an independent reservation occupies a given slot on a specific date
 */
export function isSlotOccupiedByReservation(
  slotTime24: string,
  dateStr: string, // "YYYY-MM-DD"
  reservation: ClassroomReservation
): boolean {
  if (reservation.status === 'Cancelado') return false;

  const resStart = new Date(reservation.startDateTime);
  const resEnd = new Date(reservation.endDateTime);

  const [y, m, d] = dateStr.split('-').map(Number);
  const [slotH, slotM] = slotTime24.split(':').map(Number);

  const slotStart = new Date(y, m - 1, d, slotH, slotM);
  const slotEnd = new Date(y, m - 1, d, slotH, slotM + 30);

  return slotStart < resEnd && slotEnd > resStart;
}

/**
 * Unifica y deduplica clases oficiales:
 * 1. Elimina duplicados exactos (mismo aula, día, inicio, fin, materia y docente).
 * 2. Fusiona sesiones consecutivas o superpuestas de la misma materia y docente en la misma aula y día
 *    (ej. un bloque de 15:00-17:00 y otro de 17:00-19:00 de "Practica Clinica I" se unifican en un solo bloque 15:00-19:00).
 * 3. Combina NRCs y programas académicos cuando una misma clase atiende a múltiples grupos/carreras.
 */
export function mergeAndDeduplicateClasses(rawClasses: OfficialClass[]): OfficialClass[] {
  if (!rawClasses || rawClasses.length === 0) return [];

  // Agrupar por aula y día
  const groups = new Map<string, OfficialClass[]>();

  rawClasses.forEach((cls) => {
    const key = `${cls.classroom.trim().toLowerCase()}|||${cls.day}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(cls);
  });

  const result: OfficialClass[] = [];

  groups.forEach((classList) => {
    // Normalizar y ordenar por hora de inicio ascendente, y luego por hora de fin descendente
    const sorted = [...classList].sort((a, b) => {
      const startDiff = timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      if (startDiff !== 0) return startDiff;
      return timeToMinutes(b.endTime) - timeToMinutes(a.endTime);
    });

    const mergedForRoomDay: OfficialClass[] = [];

    sorted.forEach((curr) => {
      const currSubj = curr.subject.trim().toLowerCase();
      const currTeach = curr.teacher.trim().toLowerCase();
      const currStart = timeToMinutes(curr.startTime);
      const currEnd = timeToMinutes(curr.endTime);

      if (currStart >= currEnd) return; // Registro inválido

      // Buscar si se puede fusionar con alguna clase ya existente en mergedForRoomDay
      const existingMatchIndex = mergedForRoomDay.findIndex((prev) => {
        const prevSubj = prev.subject.trim().toLowerCase();
        const prevTeach = prev.teacher.trim().toLowerCase();
        
        // Mismo tema y docente (o uno incluye al otro si difieren solo en mayúsculas/espacios)
        const isSameSubject = prevSubj === currSubj;
        const isSameTeacher = 
          prevTeach === currTeach || 
          !prevTeach || 
          !currTeach || 
          prevTeach.includes(currTeach) || 
          currTeach.includes(prevTeach);

        if (!isSameSubject || !isSameTeacher) return false;

        const prevStart = timeToMinutes(prev.startTime);
        const prevEnd = timeToMinutes(prev.endTime);

        // Se pueden fusionar si:
        // a) Son idénticas en horario
        // b) Se superponen (currStart <= prevEnd && currEnd >= prevStart)
        // c) Son contiguas / consecutivas (currStart === prevEnd o prevStart === currEnd)
        return currStart <= prevEnd && currEnd >= prevStart;
      });

      if (existingMatchIndex !== -1) {
        // Fusionar con la clase existente ampliando su horario
        const existing = mergedForRoomDay[existingMatchIndex];
        const existingStart = timeToMinutes(existing.startTime);
        const existingEnd = timeToMinutes(existing.endTime);

        const newStartMin = Math.min(existingStart, currStart);
        const newEndMin = Math.max(existingEnd, currEnd);

        const newStartH = Math.floor(newStartMin / 60).toString().padStart(2, '0');
        const newStartM = (newStartMin % 60).toString().padStart(2, '0');
        const newEndH = Math.floor(newEndMin / 60).toString().padStart(2, '0');
        const newEndM = (newEndMin % 60).toString().padStart(2, '0');

        // Combinar NRCs si son distintos
        const nrcs = new Set<string>();
        if (existing.nrc) {
          existing.nrc.split(/[,/]/).forEach((n) => n.trim() && nrcs.add(n.trim()));
        }
        if (curr.nrc) {
          curr.nrc.split(/[,/]/).forEach((n) => n.trim() && nrcs.add(n.trim()));
        }

        // Combinar Carreras si son distintas
        const careers = new Set<string>();
        if (existing.career) {
          existing.career.split(/[,/]/).forEach((c) => c.trim() && careers.add(c.trim()));
        }
        if (curr.career) {
          curr.career.split(/[,/]/).forEach((c) => c.trim() && careers.add(c.trim()));
        }

        mergedForRoomDay[existingMatchIndex] = {
          ...existing,
          startTime: `${newStartH}:${newStartM}`,
          endTime: `${newEndH}:${newEndM}`,
          teacher: existing.teacher || curr.teacher,
          nrc: nrcs.size > 0 ? Array.from(nrcs).join(' / ') : undefined,
          career: careers.size > 0 ? Array.from(careers).join(' / ') : undefined,
          rawRoomId: existing.rawRoomId || curr.rawRoomId,
        };
      } else {
        mergedForRoomDay.push({ ...curr });
      }
    });

    result.push(...mergedForRoomDay);
  });

  return result;
}

