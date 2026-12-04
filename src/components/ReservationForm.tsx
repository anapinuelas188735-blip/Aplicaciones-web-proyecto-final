import React, { useState, useEffect, useMemo } from 'react';
import { 
  Check, 
  Search, 
  ArrowLeft, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Building,
  UserCheck,
  X
} from 'lucide-react';
import { 
  ClassroomInfo, 
  OfficialClass, 
  ClassroomReservation, 
  DayOfWeek
} from '../types';
import { 
  toDatetimeLocalValue, 
  getDayOfWeekFromDate, 
  timeToMinutes, 
  formatTime12,
  HALF_HOUR_START_OPTIONS,
  HALF_HOUR_END_OPTIONS,
  snapToHalfHour,
  snapDateTimeToHalfHour
} from '../utils/scheduleUtils';

// 1. Listas Predefinidas de Aulas (Constantes requeridas)
export const aulasTeoricasPermitidas = [
  '111', '112', '113', '114', '121', '122', '123', '124', '221', '222', 
  '312', '321', '323', '324', '411', '412', '413', '414', '421', '422', 
  '423', '424', '425', '511', '512', '513', '514', '515', '521', '522', 
  '523', '524', '525', '721', '722', '723', '725', '1212', '1215', '1216', 
  '1217', '1218', '1219', '1220'
];

export const laboratoriosPermitidos = [
  '203', '325', '711', '712', '713', '724', '600', '1211', '1213'
];

/**
 * Explicación de la extracción mediante Regex:
 * 1. val.replace(/\D/g, ''): Elimina cualquier carácter que no sea un dígito (letras, guiones, espacios)
 *    de cadenas como 'ID Instal' (ejemplo: 'LG1215' -> '1215', 'AG-1217' -> '1217', 'LG1212' -> '1212').
 * 2. .replace(/^0+/, ''): Remueve ceros iniciales si existieran en códigos escolares ('0124' -> '124').
 * 3. Se cruza el número limpio con aulasTeoricasPermitidas y laboratoriosPermitidos.
 */
function extractCleanRoomNumber(val: string): string | null {
  if (!val || /remoto|virtual/i.test(val)) return null;
  if (/CUM/i.test(val)) return 'CUM';
  const digitsOnly = val.replace(/\D/g, '');
  if (!digitsOnly) return null;
  const noLeadingZero = digitsOnly.replace(/^0+/, '');

  if (aulasTeoricasPermitidas.includes(digitsOnly) || laboratoriosPermitidos.includes(digitsOnly)) {
    return digitsOnly;
  }
  if (aulasTeoricasPermitidas.includes(noLeadingZero) || laboratoriosPermitidos.includes(noLeadingZero)) {
    return noLeadingZero;
  }
  return null;
}

interface ReservationFormProps {
  classrooms: ClassroomInfo[];
  selectedClassroom: string;
  onSelectClassroom: (classroomName: string) => void;
  officialClasses: OfficialClass[];
  reservations: ClassroomReservation[];
  onAddReservation: (newReservation: ClassroomReservation) => void;
  onViewSchedule: (classroomName: string) => void;
  onCancel?: () => void;
  initialStartDateTime?: string;
  initialEndDateTime?: string;
  onSearchOtherRooms?: () => void;
  technicians?: string[];
}

export const ReservationForm: React.FC<ReservationFormProps> = ({
  classrooms,
  selectedClassroom,
  onSelectClassroom,
  officialClasses,
  reservations,
  onAddReservation,
  onViewSchedule,
  onCancel,
  initialStartDateTime,
  initialEndDateTime,
  onSearchOtherRooms,
  technicians = [],
}) => {
  // Helper para fecha por defecto (hoy, o lunes si es fin de semana)
  const getInitialDate = () => {
    const d = new Date();
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    if (d.getDay() === 6) d.setDate(d.getDate() + 2);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const [applicant, setApplicant] = useState('');
  const [selectedTechnician, setSelectedTechnician] = useState(technicians[0] || '');
  const [reservationDate, setReservationDate] = useState(() => {
    if (initialStartDateTime) {
      return initialStartDateTime.slice(0, 10);
    }
    return getInitialDate();
  });
  const [startTimeOnly, setStartTimeOnly] = useState(() => {
    if (initialStartDateTime) {
      return snapToHalfHour(initialStartDateTime.slice(11, 16));
    }
    return '10:00';
  });
  const [endTimeOnly, setEndTimeOnly] = useState(() => {
    if (initialEndDateTime) {
      return snapToHalfHour(initialEndDateTime.slice(11, 16));
    }
    return '11:30';
  });
  const [reason, setReason] = useState('');
  const [showOnlyExcelRooms, setShowOnlyExcelRooms] = useState<boolean>(true);

  // Sincronizar fecha y horas si cambian desde la cuadrícula o búsqueda
  useEffect(() => {
    if (initialStartDateTime) {
      const snapped = snapDateTimeToHalfHour(initialStartDateTime);
      const [d, t] = snapped.split('T');
      if (d) setReservationDate(d);
      if (t) setStartTimeOnly(t);
    }
  }, [initialStartDateTime]);

  useEffect(() => {
    if (initialEndDateTime) {
      const snapped = snapDateTimeToHalfHour(initialEndDateTime);
      const [, t] = snapped.split('T');
      if (t) setEndTimeOnly(t);
    }
  }, [initialEndDateTime]);

  const startDateTime = `${reservationDate}T${startTimeOnly}`;
  const endDateTime = `${reservationDate}T${endTimeOnly}`;

  // Sync selected technician if technicians list changes and none selected
  useEffect(() => {
    if (!selectedTechnician && technicians.length > 0) {
      setSelectedTechnician(technicians[0]);
    }
  }, [technicians, selectedTechnician]);

  const sortCodesNaturally = (codes: string[]) =>
    [...codes].sort((a, b) => {
      const nA = parseInt(a.replace(/\D/g, '') || '0', 10);
      const nB = parseInt(b.replace(/\D/g, '') || '0', 10);
      if (nA !== 0 && nB !== 0 && nA !== nB) return nA - nB;
      if (nA !== 0 && nB === 0) return -1;
      if (nA === 0 && nB !== 0) return 1;
      return a.localeCompare(b, undefined, { numeric: true });
    });

  // Lista activa de aulas permitidas basada en las aulas registradas
  const allowedTeoricasCodes = useMemo(() => {
    const list = classrooms.filter((c) => c.type === 'Aula Teórica').map((c) => c.code);
    return sortCodesNaturally(list.length > 0 ? list : aulasTeoricasPermitidas);
  }, [classrooms]);

  const allowedLabsCodes = useMemo(() => {
    const list = classrooms.filter((c) => c.type === 'Laboratorio').map((c) => c.code);
    return sortCodesNaturally(list.length > 0 ? list : laboratoriosPermitidos);
  }, [classrooms]);

  // Grupo 1: Aulas Teóricas del Excel que cruzaron con aulasTeoricasPermitidas
  const teoricasDinamicasExcel = useMemo(() => {
    const codes = new Set<string>();
    officialClasses.forEach((cls) => {
      const clean = extractCleanRoomNumber(cls.classroom);
      if (clean && allowedTeoricasCodes.includes(clean)) {
        codes.add(clean);
      }
    });
    return sortCodesNaturally(Array.from(codes));
  }, [officialClasses, allowedTeoricasCodes]);

  // Grupo 2: Laboratorios del Excel que cruzaron con laboratoriosPermitidos
  const laboratoriosDinamicosExcel = useMemo(() => {
    const codes = new Set<string>();
    officialClasses.forEach((cls) => {
      const clean = extractCleanRoomNumber(cls.classroom);
      if (clean && allowedLabsCodes.includes(clean)) {
        codes.add(clean);
      }
    });
    return sortCodesNaturally(Array.from(codes));
  }, [officialClasses, allowedLabsCodes]);

  // Si showOnlyExcelRooms está activo y hay clases en el Excel, se usan las dinámicas; de lo contrario, la lista permitida completa
  const listaTeoricasMostrar = (showOnlyExcelRooms && teoricasDinamicasExcel.length > 0)
    ? teoricasDinamicasExcel
    : allowedTeoricasCodes;

  const listaLaboratoriosMostrar = (showOnlyExcelRooms && laboratoriosDinamicosExcel.length > 0)
    ? laboratoriosDinamicosExcel
    : allowedLabsCodes;

  // Availability check result state
  const [searchResult, setSearchResult] = useState<{
    checked: boolean;
    available: boolean;
    conflictReason?: string;
    conflictingItem?: {
      title: string;
      sub: string;
      time: string;
      isClass: boolean;
    };
  } | null>(null);

  const [savedSuccessMessage, setSavedSuccessMessage] = useState<string | null>(null);

  const handleSearchAvailability = () => {
    setSavedSuccessMessage(null);
    if (!startDateTime || !endDateTime) {
      alert('Por favor selecciona la fecha y hora de inicio y fin.');
      return;
    }

    const start = new Date(startDateTime);
    const end = new Date(endDateTime);

    if (end <= start) {
      setSearchResult({
        checked: true,
        available: false,
        conflictReason: 'La fecha y hora de fin debe ser posterior a la fecha y hora de inicio.',
      });
      return;
    }

    // Determine Day of Week for official recurring class schedule check
    const dayOfWeek = getDayOfWeekFromDate(start);

    // Format start and end time in 24h
    const pad = (n: number) => n.toString().padStart(2, '0');
    const startHStr = `${pad(start.getHours())}:${pad(start.getMinutes())}`;
    const endHStr = `${pad(end.getHours())}:${pad(end.getMinutes())}`;
    const startMins = timeToMinutes(startHStr);
    const endMins = timeToMinutes(endHStr);

    // 1. Check conflicts with Official Classes in this classroom
    if (dayOfWeek) {
      const classConflict = officialClasses.find((cls) => {
        if (cls.classroom !== selectedClassroom || cls.day !== dayOfWeek) return false;
        const clsStartMins = timeToMinutes(cls.startTime);
        const clsEndMins = timeToMinutes(cls.endTime);

        // Check time interval overlap
        return startMins < clsEndMins && endMins > clsStartMins;
      });

      if (classConflict) {
        setSearchResult({
          checked: true,
          available: false,
          conflictReason: `Conflicto con Clase Oficial del Catálogo: "${classConflict.subject}"`,
          conflictingItem: {
            title: classConflict.subject,
            sub: `Profesor: ${classConflict.teacher} | Aula: ${classConflict.classroom}`,
            time: `${dayOfWeek} de ${formatTime12(classConflict.startTime)} a ${formatTime12(classConflict.endTime)}`,
            isClass: true,
          },
        });
        return;
      }
    }

    // 2. Check conflicts with other active Reservations in this classroom
    const reservationConflict = reservations.find((res) => {
      if (res.classroom !== selectedClassroom || res.status === 'Cancelado') return false;
      const resStart = new Date(res.startDateTime);
      const resEnd = new Date(res.endDateTime);

      return start < resEnd && end > resStart;
    });

    if (reservationConflict) {
      setSearchResult({
        checked: true,
        available: false,
        conflictReason: `Conflicto con un Apartado Existente: "${reservationConflict.applicant}"`,
        conflictingItem: {
          title: reservationConflict.applicant,
          sub: reservationConflict.reason || 'Apartado de Aula Registrado',
          time: `${new Date(reservationConflict.startDateTime).toLocaleDateString()} (${new Date(reservationConflict.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(reservationConflict.endDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
          isClass: false,
        },
      });
      return;
    }

    // Available!
    setSearchResult({
      checked: true,
      available: true,
    });
  };

  const handleConfirmReservation = () => {
    const finalApplicant = applicant.trim();
    if (!finalApplicant) {
      alert('Por favor escribe el nombre para "Apartado para".');
      return;
    }
    if (!selectedTechnician) {
      alert('Por favor selecciona el técnico audiovisual que realizó el apartado.');
      return;
    }

    const newRes: ClassroomReservation = {
      id: `res-${Date.now()}`,
      applicant: finalApplicant,
      classroom: selectedClassroom,
      type: 'Por Fecha',
      startDateTime,
      endDateTime,
      technician: selectedTechnician,
      reason: reason || 'Apartado de aula para actividad académica',
      status: 'Confirmado',
      createdAt: new Date().toISOString(),
    };

    onAddReservation(newRes);
    setSavedSuccessMessage(`¡Apartado confirmado exitosamente para ${selectedClassroom}!`);
    setSearchResult(null);
  };

  const handleReset = () => {
    setSearchResult(null);
    setSavedSuccessMessage(null);
    setApplicant('');
    setReason('');
    setReservationDate(getInitialDate());
    setStartTimeOnly('10:00');
    setEndTimeOnly('11:30');
    if (onCancel) onCancel();
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Contenedor principal estilo tarjeta */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Encabezado azul oscuro: "Apartado de aulas" */}
        <div className="bg-[#0f2744] text-white px-6 py-4.5 flex items-center justify-between border-b border-blue-950">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-800/60 rounded-lg border border-blue-400/20">
              <Building className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">Apartado de aulas</h2>
              <p className="text-xs text-blue-200/90 font-normal">
                Verifique disponibilidad en tiempo real e ingrese los datos de reserva institucional
              </p>
            </div>
          </div>
          <button
            onClick={() => onViewSchedule(selectedClassroom)}
            className="text-xs bg-blue-800/80 hover:bg-blue-700 text-blue-100 hover:text-white px-3 py-1.5 rounded-md border border-blue-400/30 flex items-center space-x-1.5 transition-colors"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Ver Cuadrícula Semanal</span>
          </button>
        </div>

        {/* Cuerpo del Formulario */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* Mensaje de éxito al guardar */}
          {savedSuccessMessage && (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-semibold text-sm">{savedSuccessMessage}</p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    El apartado ha quedado registrado de manera independiente del catálogo oficial de clases.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSavedSuccessMessage(null)}
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Sección 1: "Datos Generales" */}
          <div className="space-y-4">
            <div className="border-b border-gray-200 pb-2">
              <h3 className="text-base font-semibold text-gray-900 uppercase tracking-wide text-xs">
                Datos Generales
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* "Apartado para" - Ahora escrito manualmente */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Apartado para <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={applicant}
                  onChange={(e) => setApplicant(e.target.value)}
                  placeholder="Escriba el nombre del solicitante, docente o evento..."
                  className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] transition-colors text-gray-800 font-medium placeholder:font-normal placeholder:text-gray-400"
                />
                <p className="text-[11px] text-gray-500">
                  Escriba directamente el nombre de quien solicita o a nombre de quién se aparta el espacio.
                </p>
              </div>

              {/* "Aula del apartado" con los 2 Grupos solicitados */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-gray-700">
                    Aula del apartado <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowOnlyExcelRooms(!showOnlyExcelRooms)}
                    className="text-[11px] font-semibold text-[#0077c8] hover:underline"
                  >
                    {showOnlyExcelRooms && teoricasDinamicasExcel.length > 0
                      ? 'Ver todas las permitidas (53)'
                      : 'Ver solo cruzadas en Excel'}
                  </button>
                </div>
                <select
                  value={selectedClassroom}
                  onChange={(e) => {
                    onSelectClassroom(e.target.value);
                    setSearchResult(null);
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] transition-colors text-gray-800 font-medium"
                >
                  {/* Grupo 1: Aulas Teóricas */}
                  <optgroup label={`Grupo 1: Aulas Teóricas (${listaTeoricasMostrar.length} aulas)`}>
                    {listaTeoricasMostrar.map((code) => {
                      const roomVal = code.toUpperCase() === 'CUM' ? 'CUM' : `Aula ${code}`;
                      return (
                        <option key={`teorica-${code}`} value={roomVal}>
                          {roomVal}
                        </option>
                      );
                    })}
                  </optgroup>

                  {/* Grupo 2: Laboratorios */}
                  <optgroup label={`Grupo 2: Laboratorios (${listaLaboratoriosMostrar.length} laboratorios)`}>
                    {listaLaboratoriosMostrar.map((code) => (
                      <option key={`lab-${code}`} value={`Laboratorio ${code}`}>
                        Laboratorio {code}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <p className="text-[11px] text-gray-500 flex items-center justify-between">
                  <span>
                    {showOnlyExcelRooms && teoricasDinamicasExcel.length > 0
                      ? `Llenado dinámico desde Excel (${teoricasDinamicasExcel.length} teóricas, ${laboratoriosDinamicosExcel.length} labs)`
                      : `Catálogo completo permitido (${aulasTeoricasPermitidas.length} teóricas, ${laboratoriosPermitidos.length} labs)`}
                  </span>
                </p>
              </div>

              {/* "Técnico Audiovisual que realizó el apartado" */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Técnico que realizó el apartado <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedTechnician}
                  onChange={(e) => setSelectedTechnician(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] transition-colors text-gray-800 font-medium"
                  required
                >
                  <option value="" disabled>Seleccione un técnico audiovisual...</option>
                  {technicians.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500">
                  Técnico audiovisual en turno responsable de la gestión de este apartado.
                </p>
              </div>

              {/* Motivo opcional */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Motivo / Descripción del Préstamo (Opcional)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ej. Examen parcial extraordinario, proyección de documental..."
                  className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-gray-800"
                />
                <p className="text-[11px] text-gray-500">
                  Breve descripción de la actividad o requerimientos especiales.
                </p>
              </div>
            </div>
          </div>

          {/* Sección 2: "Fechas y Horarios" */}
          <div className="space-y-4 pt-2">
            <div className="border-b border-gray-200 pb-2">
              <h3 className="text-base font-semibold text-gray-900 uppercase tracking-wide text-xs">
                Fechas y Horarios del Apartado
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Fecha del apartado */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Fecha del apartado <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={reservationDate}
                    onChange={(e) => {
                      setReservationDate(e.target.value);
                      setSearchResult(null);
                    }}
                    className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-800 font-medium"
                  />
                </div>
                <p className="text-[11px] text-gray-500">
                  Día exacto en que se apartará el espacio.
                </p>
              </div>

              {/* Hora de inicio (En punto o media hora) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Hora de inicio <span className="text-red-500">*</span>
                </label>
                <select
                  value={startTimeOnly}
                  onChange={(e) => {
                    const newStart = e.target.value;
                    setStartTimeOnly(newStart);
                    if (timeToMinutes(endTimeOnly) <= timeToMinutes(newStart)) {
                      const [h, m] = newStart.split(':').map(Number);
                      let nextH = h;
                      let nextM = m + 30;
                      if (nextM >= 60) {
                        nextH += 1;
                        nextM = 0;
                      }
                      if (nextH > 20) {
                        nextH = 20;
                        nextM = 0;
                      }
                      setEndTimeOnly(`${nextH.toString().padStart(2, '0')}:${nextM.toString().padStart(2, '0')}`);
                    }
                    setSearchResult(null);
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-800 font-medium"
                >
                  {HALF_HOUR_START_OPTIONS.map((opt) => (
                    <option key={`start-${opt.value}`} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500">
                  Selecciona la hora de inicio del apartado.
                </p>
              </div>

              {/* Hora de fin (En punto o media hora) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Hora de fin <span className="text-red-500">*</span>
                </label>
                <select
                  value={endTimeOnly}
                  onChange={(e) => {
                    setEndTimeOnly(e.target.value);
                    setSearchResult(null);
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-800 font-medium"
                >
                  {HALF_HOUR_END_OPTIONS.filter((opt) => timeToMinutes(opt.value) > timeToMinutes(startTimeOnly)).map((opt) => (
                    <option key={`end-${opt.value}`} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500">
                  Hasta las 08:00 p. m.
                </p>
              </div>
            </div>

            {/* Botones de Acción: "<- Cancelar" a la izquierda y "Q Buscar disponibilidad" a la derecha */}
            <div className="pt-4 flex items-center justify-between border-t border-gray-100 mt-4">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors border border-gray-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>

              <button
                type="button"
                onClick={handleSearchAvailability}
                className="inline-flex items-center space-x-2 px-5 py-2.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-lg shadow-sm hover:shadow transition-all active:scale-[0.98]"
              >
                <Search className="w-4 h-4" />
                <span>Buscar disponibilidad</span>
              </button>
            </div>
          </div>

          {/* Resultado de la búsqueda de disponibilidad */}
          {searchResult && (
            <div className="mt-6 pt-2 animate-in fade-in duration-200">
              {searchResult.available ? (
                /* Estado DISPONIBLE */
                <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800 mt-0.5">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-900">
                          ¡Aula Disponible para el Horario Solicitado!
                        </h4>
                        <p className="text-xs text-emerald-800 mt-1">
                          El <strong>{selectedClassroom}</strong> se encuentra completamente libre en el intervalo seleccionado.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-emerald-900">
                          <span className="px-2.5 py-1 bg-white/80 rounded border border-emerald-200 font-medium">
                            Inicio: {new Date(startDateTime).toLocaleString()}
                          </span>
                          <span className="px-2.5 py-1 bg-white/80 rounded border border-emerald-200 font-medium">
                            Fin: {new Date(endDateTime).toLocaleString()}
                          </span>
                          <span className="px-2.5 py-1 bg-white/80 rounded border border-emerald-200 font-medium">
                            Técnico: {selectedTechnician || 'Técnico Audiovisual'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmReservation}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow transition-colors flex items-center space-x-1.5 shrink-0"
                    >
                      <Check className="w-4 h-4" />
                      <span>Confirmar Apartado</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Estado CONFLICTO / OCUPADO */
                <div className="rounded-xl border border-red-300 bg-red-50/80 p-5 shadow-sm">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 rounded-lg bg-red-100 text-red-700 mt-0.5">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-red-900">
                        Aula No Disponible en este Horario
                      </h4>
                      <p className="text-xs text-red-800 mt-1">
                        {searchResult.conflictReason || 'Se ha detectado un choque con las clases o apartados existentes.'}
                      </p>

                      {searchResult.conflictingItem && (
                        <div className="mt-3 p-3 bg-white/90 rounded-lg border border-red-200 text-xs space-y-1">
                          <p className="font-semibold text-gray-900">
                            {searchResult.conflictingItem.title}
                          </p>
                          <p className="text-gray-600">
                            {searchResult.conflictingItem.sub}
                          </p>
                          <p className="text-red-700 font-medium">
                            Horario registrado: {searchResult.conflictingItem.time}
                          </p>
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {onSearchOtherRooms && (
                          <button
                            type="button"
                            onClick={onSearchOtherRooms}
                            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-[#0077c8] hover:bg-[#005a96] text-white text-xs font-bold rounded-lg shadow-2xs transition-colors"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>Buscar qué aulas están libres en este horario</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewSchedule(selectedClassroom)}
                          className="text-xs text-blue-900 font-semibold underline hover:text-blue-700"
                        >
                          Consultar cuadrícula semanal de {selectedClassroom}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
