import { OfficialClass, CatalogDiffItem, CatalogComparisonResult } from '../types';

/**
 * Genera una huella única para identificar con exactitud un bloque de clase programado.
 */
function makeClassFingerprint(c: OfficialClass): string {
  const normSubject = (c.subject || '').trim().toLowerCase();
  const normTeacher = (c.teacher || '').trim().toLowerCase();
  const normRoom = (c.classroom || '').trim().toLowerCase();
  const normDay = (c.day || '').trim();
  const normStart = (c.startTime || '').trim().slice(0, 5);
  const normEnd = (c.endTime || '').trim().slice(0, 5);
  return `${normSubject}|${normTeacher}|${normRoom}|${normDay}|${normStart}|${normEnd}`;
}

/**
 * Huella de horario y docente (sin considerar aula) para detectar reubicaciones entre espacios.
 */
function makeScheduleFingerprint(c: OfficialClass): string {
  const normSubject = (c.subject || '').trim().toLowerCase();
  const normTeacher = (c.teacher || '').trim().toLowerCase();
  const normDay = (c.day || '').trim();
  const normStart = (c.startTime || '').trim().slice(0, 5);
  const normEnd = (c.endTime || '').trim().slice(0, 5);
  return `${normSubject}|${normTeacher}|${normDay}|${normStart}|${normEnd}`;
}

/**
 * Compara dos catálogos de clases oficiales:
 * - oldClasses: Catálogo viejo (activo actualmente en el sistema)
 * - newClasses: Catálogo nuevo (recién subido desde el archivo Excel)
 *
 * Retorna las clases dadas de baja (que estaban en el viejo y ya no están en el nuevo)
 * y las clases nuevas programadas (que aparecen en el nuevo y no estaban en el viejo),
 * con nombre de clase, maestro y aula.
 */
export function compareCatalogClasses(
  oldClasses: OfficialClass[],
  newClasses: OfficialClass[]
): CatalogComparisonResult {
  const newExactMap = new Map<string, OfficialClass>();
  const newScheduleMap = new Map<string, OfficialClass>();

  newClasses.forEach((cls) => {
    newExactMap.set(makeClassFingerprint(cls), cls);
    newScheduleMap.set(makeScheduleFingerprint(cls), cls);
  });

  const oldExactMap = new Map<string, OfficialClass>();
  const oldScheduleMap = new Map<string, OfficialClass>();

  oldClasses.forEach((cls) => {
    oldExactMap.set(makeClassFingerprint(cls), cls);
    oldScheduleMap.set(makeScheduleFingerprint(cls), cls);
  });

  const bajas: CatalogDiffItem[] = [];
  const altas: CatalogDiffItem[] = [];
  let sinCambiosCount = 0;

  // 1. Detectar Bajas: clases que estaban en el catálogo viejo y NO están en el nuevo
  oldClasses.forEach((oldCls) => {
    const fp = makeClassFingerprint(oldCls);
    if (newExactMap.has(fp)) {
      sinCambiosCount++;
      return;
    }

    // Verificar si se reubicó de aula en el mismo horario
    const schedFp = makeScheduleFingerprint(oldCls);
    const relocated = newScheduleMap.get(schedFp);

    let note = 'Clase cancelada o retirada del catálogo';
    if (relocated && relocated.classroom.toLowerCase() !== oldCls.classroom.toLowerCase()) {
      note = `Reubicada a ${relocated.classroom}`;
    }

    bajas.push({
      id: `baja-${oldCls.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: 'baja',
      subject: oldCls.subject,
      teacher: oldCls.teacher,
      classroom: oldCls.classroom,
      day: oldCls.day,
      startTime: oldCls.startTime,
      endTime: oldCls.endTime,
      nrc: oldCls.nrc,
      note,
    });
  });

  // 2. Detectar Altas: clases que aparecen en el catálogo nuevo y NO estaban en el viejo
  newClasses.forEach((newCls) => {
    const fp = makeClassFingerprint(newCls);
    if (oldExactMap.has(fp)) {
      return; // Ya fue contabilizada en sinCambiosCount
    }

    // Verificar si provino de una reubicación de aula
    const schedFp = makeScheduleFingerprint(newCls);
    const oldRelocated = oldScheduleMap.get(schedFp);

    let note = 'Nueva clase programada en este catálogo';
    if (oldRelocated && oldRelocated.classroom.toLowerCase() !== newCls.classroom.toLowerCase()) {
      note = `Reubicada desde ${oldRelocated.classroom}`;
    }

    altas.push({
      id: `alta-${newCls.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: 'alta',
      subject: newCls.subject,
      teacher: newCls.teacher,
      classroom: newCls.classroom,
      day: newCls.day,
      startTime: newCls.startTime,
      endTime: newCls.endTime,
      nrc: newCls.nrc,
      note,
    });
  });

  // Ordenar por aula y día/hora para una lectura rápida y estructurada
  const dayOrder: Record<string, number> = {
    Lunes: 1,
    Martes: 2,
    Miércoles: 3,
    Jueves: 4,
    Viernes: 5,
    Sábado: 6,
  };

  const sortItems = (a: CatalogDiffItem, b: CatalogDiffItem) => {
    if (a.classroom !== b.classroom) return a.classroom.localeCompare(b.classroom);
    const dayDiff = (dayOrder[a.day] || 0) - (dayOrder[b.day] || 0);
    if (dayDiff !== 0) return dayDiff;
    return a.startTime.localeCompare(b.startTime);
  };

  bajas.sort(sortItems);
  altas.sort(sortItems);

  return {
    bajas,
    altas,
    sinCambiosCount,
    oldTotal: oldClasses.length,
    newTotal: newClasses.length,
  };
}
