import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Download, 
  Calendar, 
  Search, 
  Filter, 
  Info, 
  Bookmark, 
  ChevronLeft, 
  ChevronRight,
  Clock,
  User,
  BookOpen,
  Sliders,
  FileDown
} from 'lucide-react';
import { 
  OfficialClass, 
  ClassroomReservation, 
  ClassroomInfo, 
  DayOfWeek, 
  TimeSlot 
} from '../types';
import { 
  generateTimeSlots, 
  DAYS_OF_WEEK, 
  isSlotOccupiedByClass,
  isSlotOccupiedByReservation,
  formatTime12,
  mergeAndDeduplicateClasses,
  sortClassroomsNaturally
} from '../utils/scheduleUtils';
import { exportClassesToExcel } from '../utils/excelParser';
import { isClassFromExcludedLab201or202 } from '../App';

interface AvailabilityGridProps {
  classroomName: string;
  classrooms: ClassroomInfo[];
  onSelectClassroom: (name: string) => void;
  officialClasses: OfficialClass[];
  reservations: ClassroomReservation[];
  onBookSlot?: (day: DayOfWeek, time24: string) => void;
  onOpenClassroomManager?: () => void;
  onOpenPdfExport?: () => void;
}

export const AvailabilityGrid: React.FC<AvailabilityGridProps> = ({
  classroomName,
  classrooms,
  onSelectClassroom,
  officialClasses,
  reservations,
  onBookSlot,
  onOpenClassroomManager,
  onOpenPdfExport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState<string>('all');
  const [showReservationsOnGrid, setShowReservationsOnGrid] = useState(true);
  const [selectedCellInfo, setSelectedCellInfo] = useState<{
    type: 'class' | 'reservation';
    data: any;
    day: DayOfWeek;
    slot: string;
  } | null>(null);

  const timeSlots: TimeSlot[] = useMemo(() => generateTimeSlots(), []);

  // Filter and deduplicate classes belonging only to this classroom, strictly omitting any LG0202/LG202
  const currentClassroomClasses = useMemo(() => {
    const raw = officialClasses.filter((c) => {
      if (c.classroom.toLowerCase() !== classroomName.toLowerCase()) return false;
      if (isClassFromExcludedLab201or202(c)) return false;
      return true;
    });
    return mergeAndDeduplicateClasses(raw);
  }, [officialClasses, classroomName]);

  // Apartados del aula ordenados por fecha del más actual/reciente primero
  const sortedClassroomReservations = useMemo(() => {
    return reservations
      .filter((res) => res.classroom.toLowerCase() === classroomName.toLowerCase() && res.status !== 'Cancelado')
      .sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());
  }, [reservations, classroomName]);

  // Current classroom info metadata
  const currentClassroomData = useMemo(() => {
    return classrooms.find((c) => c.name.toLowerCase() === classroomName.toLowerCase());
  }, [classrooms, classroomName]);

  // Profesores y materias asignadas a esta aula
  const professorsRoster = useMemo(() => {
    const map = new Map<string, {
      teacher: string;
      subject: string;
      nrc?: string;
      career?: string;
      days: DayOfWeek[];
      timeRanges: string[];
      slotsCount: number;
    }>();

    currentClassroomClasses.forEach((cls) => {
      const key = `${cls.teacher}-${cls.subject}`;
      if (!map.has(key)) {
        map.set(key, {
          teacher: cls.teacher,
          subject: cls.subject,
          nrc: cls.nrc,
          career: cls.career,
          days: [cls.day],
          timeRanges: [`${formatTime12(cls.startTime)} - ${formatTime12(cls.endTime)}`],
          slotsCount: 1,
        });
      } else {
        const item = map.get(key)!;
        if (!item.days.includes(cls.day)) item.days.push(cls.day);
        const range = `${formatTime12(cls.startTime)} - ${formatTime12(cls.endTime)}`;
        if (!item.timeRanges.includes(range)) item.timeRanges.push(range);
        item.slotsCount += 1;
      }
    });

    return Array.from(map.values()).sort((a, b) => a.teacher.localeCompare(b.teacher));
  }, [currentClassroomClasses]);

  // Export current schedule
  const handleExport = () => {
    exportClassesToExcel(currentClassroomClasses, classroomName);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4">
      {/* Encabezado Superior del Aula y Controles */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Aula Title and Badge */}
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-[#1e3a8a] text-white flex items-center justify-center shadow-sm">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {currentClassroomData?.type === 'Laboratorio' ? 'Horario de Laboratorio' : 'Horario de Aula'}
                </span>
                <span className="text-xs text-gray-500">
                  {currentClassroomData?.building || 'Campus Universitario'}
                </span>
                {classroomName.toLowerCase().includes('600') && (
                  <span className="text-[11px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-md">
                    Catálogo Excel: LG0811
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-black text-[#0f2744] tracking-tight">
                {classroomName}
              </h2>
            </div>
          </div>

          {/* Quick Classroom Switcher & Filter Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Classroom Selector */}
            <div className="flex items-center space-x-2">
              <label className="text-xs font-semibold text-gray-600">Cambiar Aula:</label>
              <select
                value={classroomName}
                onChange={(e) => onSelectClassroom(e.target.value)}
                className="h-9 px-3 text-xs font-medium border border-gray-300 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-600 text-gray-800"
              >
                <optgroup label={`Aulas Teóricas (${classrooms.filter((cls) => cls.type === 'Aula Teórica').length})`}>
                  {sortClassroomsNaturally(classrooms.filter((cls) => cls.type === 'Aula Teórica'))
                    .map((cls) => (
                      <option key={cls.id} value={cls.name}>
                        {cls.name} — {cls.building}
                      </option>
                    ))}
                </optgroup>
                <optgroup label={`Laboratorios (${classrooms.filter((cls) => cls.type === 'Laboratorio').length})`}>
                  {sortClassroomsNaturally(classrooms.filter((cls) => cls.type === 'Laboratorio'))
                    .map((cls) => (
                      <option key={cls.id} value={cls.name}>
                        {cls.name} — {cls.building}
                      </option>
                    ))}
                </optgroup>
              </select>

              {onOpenClassroomManager && (
                <button
                  type="button"
                  onClick={onOpenClassroomManager}
                  title="Gestionar catálogo de aulas y laboratorios (Añadir, editar, eliminar)"
                  className="h-9 px-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition-colors flex items-center space-x-1"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Gestionar Aulas</span>
                </button>
              )}
            </div>

            {/* Quick search input */}
            {/* Quick search input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar materia o maestro..."
                className="h-9 pl-8 pr-3 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 w-44 sm:w-56"
              />
            </div>

            {/* Teacher Quick Filter Selector */}
            {professorsRoster.length > 0 && (
              <div className="flex items-center space-x-1.5">
                <select
                  value={selectedTeacherFilter}
                  onChange={(e) => setSelectedTeacherFilter(e.target.value)}
                  className="h-9 px-2.5 text-xs font-semibold border border-emerald-300 rounded-lg bg-emerald-50/70 focus:bg-white focus:ring-2 focus:ring-emerald-600 text-emerald-950"
                  title="Resaltar horario de un profesor específico"
                >
                  <option value="all">Todos los Profesores ({professorsRoster.length})</option>
                  {professorsRoster.map((item, idx) => (
                    <option key={idx} value={item.teacher}>
                      {item.teacher} ({item.subject})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Toggle independent reservations view */}
            <label className="inline-flex items-center space-x-1.5 text-xs text-gray-700 cursor-pointer bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg select-none hover:bg-gray-100">
              <input
                type="checkbox"
                checked={showReservationsOnGrid}
                onChange={(e) => setShowReservationsOnGrid(e.target.checked)}
                className="w-3.5 h-3.5 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
              />
              <span>Mostrar Apartados</span>
            </label>

            {/* Export to Excel */}
            <button
              onClick={handleExport}
              title="Descargar este horario en Excel"
              className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Exportar Excel</span>
            </button>

            {/* Export to PDF by Building */}
            {onOpenPdfExport && (
              <button
                onClick={onOpenPdfExport}
                title="Descargar horarios en PDF por edificio"
                className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-bold text-white bg-[#0077c8] hover:bg-[#005a96] rounded-lg shadow-sm transition-colors"
              >
                <FileDown className="w-3.5 h-3.5 text-white" />
                <span>Exportar PDF por Edificio</span>
              </button>
            )}
          </div>
        </div>

        {/* Legend / Guía de Estados */}
        {/* Legend / Guía de Estados */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between text-xs text-gray-600 gap-2">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <span className="w-4 h-4 rounded bg-[#dcfce7] border border-emerald-400 inline-block shadow-xs"></span>
              <span className="font-semibold text-gray-800">Ocupado (Clase Oficial)</span>
              <span className="text-gray-500 hidden sm:inline">- Materia con Profesor bajo la clase</span>
            </div>

            {showReservationsOnGrid && (
              <div className="flex items-center space-x-2">
                <span className="w-4 h-4 rounded bg-[#fef3c7] border border-amber-400 inline-block shadow-xs"></span>
                <span className="font-semibold text-gray-800">Ocupado (Apartado Especial)</span>
              </div>
            )}

            <div className="flex items-center space-x-2">
              <span className="w-4 h-4 rounded bg-[#e0f2fe] border border-sky-300 inline-block shadow-xs"></span>
              <span className="font-semibold text-gray-800">Disponible (Libre)</span>
              <span className="text-gray-500 hidden sm:inline">- Aula libre para apartado</span>
            </div>
          </div>

          <div className="text-[11px] text-gray-500 italic">
            * Horario ampliado hasta las 8:00 p. m. con bloques unificados por clase y docente bajo la materia.
          </div>
        </div>
      </div>

      {/* Tabla de Calendario Semanal (Lunes a Viernes) */}
      {/* Tabla de Calendario Semanal (Lunes a Viernes con bloques unificados) */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto max-h-[750px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            {/* Header Sticky */}
            <thead className="sticky top-0 z-20 bg-[#1e3a8a] text-white shadow-sm">
              {/* Row 1: Super-encabezado Horario y los 5 Días de la semana */}
              <tr>
                <th
                  colSpan={2}
                  className="w-36 px-2 py-2.5 text-center text-xs font-bold tracking-wider uppercase border-r border-b border-blue-900 bg-[#0f2744] text-blue-100"
                >
                  <div className="flex items-center justify-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-blue-300" />
                    <span>Horario</span>
                  </div>
                </th>
                {DAYS_OF_WEEK.map((day) => (
                  <th
                    key={day}
                    rowSpan={2}
                    className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider border-r border-b border-blue-900 last:border-r-0 bg-[#1e3a8a] text-white align-middle min-w-[155px]"
                  >
                    {day}
                  </th>
                ))}
              </tr>

              {/* Row 2: Dos columnas de Horario (Inicio y Fin ej. 7:00 - 7:30) */}
              <tr className="bg-[#0f2744] text-blue-200 text-[11px]">
                <th className="px-2 py-1.5 text-center font-semibold border-r border-b border-blue-900/70 w-18 text-blue-200">
                  Inicio
                </th>
                <th className="px-2 py-1.5 text-center font-semibold border-r border-b border-blue-900 w-18 text-blue-200">
                  Fin
                </th>
              </tr>
            </thead>

            {/* Table Body: Intervalos de 30 minutos ampliados hasta las 8:00 p. m. */}
            <tbody className="divide-y divide-gray-200 text-xs">
              {timeSlots.map((slot, slotIdx) => {
                const isEven = slotIdx % 2 === 0;

                return (
                  <tr
                    key={slot.time24}
                    className={`hover:bg-blue-50/20 transition-colors ${
                      isEven ? 'bg-white' : 'bg-slate-50/40'
                    }`}
                  >
                    {/* Columna Horario 1: Inicio (ej. 7:00) */}
                    <td className="px-2.5 py-2 whitespace-nowrap text-center font-bold text-gray-800 bg-gray-50/90 border-r border-b border-gray-200 text-xs w-18">
                      <div className="flex items-center justify-center space-x-0.5">
                        <span>{slot.startDisplay}</span>
                        <span className="text-[10px] text-gray-400 font-normal uppercase">{slot.startPeriod}</span>
                      </div>
                    </td>

                    {/* Columna Horario 2: Fin (ej. 7:30) */}
                    <td className="px-2.5 py-2 whitespace-nowrap text-center font-bold text-gray-700 bg-gray-50/90 border-r border-b border-gray-300 text-xs w-18">
                      <div className="flex items-center justify-center space-x-0.5">
                        <span>{slot.endDisplay}</span>
                        <span className="text-[10px] text-gray-400 font-normal uppercase">{slot.endPeriod}</span>
                      </div>
                    </td>

                    {/* Columnas para cada Día (Bloques unificados con maestro solo bajo la clase) */}
                    {DAYS_OF_WEEK.map((day) => {
                      // Verificar si hay clase oficial en este slot
                      const officialMatch = currentClassroomClasses.find((cls) => {
                        if (cls.day !== day) return false;
                        return isSlotOccupiedByClass(slot.time24, cls);
                      });

                      // Verificar si hay apartado especial en este slot (ordenado del más actual por fecha)
                      const reservationMatch = showReservationsOnGrid
                        ? sortedClassroomReservations.find((res) => {
                            const resDate = new Date(res.startDateTime);
                            const dayNames: DayOfWeek[] = [
                              'Domingo' as any,
                              'Lunes',
                              'Martes',
                              'Miércoles',
                              'Jueves',
                              'Viernes',
                              'Sábado' as any,
                            ];
                            const resDay = dayNames[resDate.getDay()];
                            if (resDay !== day) return false;

                            const dateStr = res.startDateTime.slice(0, 10);
                            return isSlotOccupiedByReservation(slot.time24, dateStr, res);
                          })
                        : null;

                      // 1. Render OCUPADO: Clase Oficial (Bloque Unificado con rowSpan)
                      if (officialMatch) {
                        const isClassStart =
                          slotIdx === 0 ||
                          !isSlotOccupiedByClass(timeSlots[slotIdx - 1].time24, officialMatch);

                        if (!isClassStart) {
                          return null; // Omitir: cubierto por el rowSpan del slot inicial
                        }

                        let classSpan = 1;
                        while (
                          slotIdx + classSpan < timeSlots.length &&
                          isSlotOccupiedByClass(timeSlots[slotIdx + classSpan].time24, officialMatch)
                        ) {
                          classSpan++;
                        }

                        const isTeacherSelected =
                          selectedTeacherFilter !== 'all' &&
                          officialMatch.teacher === selectedTeacherFilter;
                        const matchesSearch =
                          isTeacherSelected ||
                          (searchTerm.trim() !== '' &&
                            (officialMatch.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              officialMatch.teacher.toLowerCase().includes(searchTerm.toLowerCase())));

                        return (
                          <td
                            key={`${day}-${slot.time24}`}
                            rowSpan={classSpan}
                            onClick={() =>
                              setSelectedCellInfo({
                                type: 'class',
                                data: officialMatch,
                                day,
                                slot: `${formatTime12(officialMatch.startTime)} - ${formatTime12(officialMatch.endTime)}`,
                              })
                            }
                            title={`Clase: ${officialMatch.subject}\nProfesor: ${officialMatch.teacher}\nHorario: ${formatTime12(officialMatch.startTime)} - ${formatTime12(officialMatch.endTime)}`}
                            className={`px-3 py-2 align-top border-r border-b border-emerald-300/80 cursor-pointer select-none transition-all ${
                              matchesSearch
                                ? 'bg-emerald-300 text-emerald-950 font-bold ring-2 ring-emerald-500 z-10'
                                : 'bg-[#dcfce7] text-emerald-950 hover:bg-emerald-200'
                            }`}
                          >
                            <div className="flex flex-col justify-start h-full min-h-[44px]">
                              {/* Nombre de la clase */}
                              <div className="font-extrabold text-xs sm:text-[13px] text-emerald-950 leading-tight">
                                {officialMatch.subject}
                              </div>
                              {/* El maestro sale solamente bajo la clase */}
                              <div className="text-[11px] font-semibold text-emerald-900 mt-1 leading-snug">
                                {officialMatch.teacher}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                <span className="text-[10px] font-mono bg-white/75 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 shadow-2xs">
                                  {formatTime12(officialMatch.startTime)} - {formatTime12(officialMatch.endTime)}
                                </span>
                                {officialMatch.nrc && (
                                  <span className="text-[10px] font-mono bg-emerald-200/60 text-emerald-900 px-1.5 py-0.5 rounded">
                                    NRC: {officialMatch.nrc}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                        );
                      }

                      // 2. Render OCUPADO: Apartado Especial (Bloque Unificado con rowSpan)
                      if (reservationMatch) {
                        const dateStr = reservationMatch.startDateTime.slice(0, 10);
                        const isResStart =
                          slotIdx === 0 ||
                          !isSlotOccupiedByReservation(timeSlots[slotIdx - 1].time24, dateStr, reservationMatch);

                        if (!isResStart) {
                          return null; // Omitir: cubierto por el rowSpan del slot inicial
                        }

                        let resSpan = 1;
                        while (
                          slotIdx + resSpan < timeSlots.length &&
                          isSlotOccupiedByReservation(timeSlots[slotIdx + resSpan].time24, dateStr, reservationMatch)
                        ) {
                          resSpan++;
                        }

                        return (
                          <td
                            key={`${day}-${slot.time24}`}
                            rowSpan={resSpan}
                            onClick={() =>
                              setSelectedCellInfo({
                                type: 'reservation',
                                data: reservationMatch,
                                day,
                                slot: `${new Date(reservationMatch.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(reservationMatch.endDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                              })
                            }
                            title={`Apartado: ${reservationMatch.applicant}\nMotivo: ${reservationMatch.reason || 'Sin motivo'}`}
                            className="px-3 py-2 align-top border-r border-b border-amber-300 bg-[#fef3c7] text-amber-950 cursor-pointer hover:bg-amber-200 transition-colors select-none"
                          >
                            <div className="flex flex-col justify-start h-full min-h-[40px]">
                              <div className="font-bold text-xs sm:text-[13px] text-amber-950 leading-tight flex items-center space-x-1">
                                <Bookmark className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                <span className="truncate">{reservationMatch.applicant}</span>
                              </div>
                              <div className="text-[11px] font-medium text-amber-900 mt-0.5 truncate">
                                {reservationMatch.reason || 'Apartado Especial'}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                <span className="text-[10px] font-bold bg-amber-200/90 text-amber-950 px-1.5 py-0.5 rounded border border-amber-300">
                                  📅 {new Date(reservationMatch.startDateTime).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                                </span>
                                {reservationMatch.technician && (
                                  <span className="text-[10px] text-amber-800 font-medium">
                                    • {reservationMatch.technician}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                        );
                      }

                      // 3. Render DISPONIBLE: "Libre"
                      return (
                        <td
                          key={`${day}-${slot.time24}`}
                          onClick={() => onBookSlot && onBookSlot(day, slot.time24)}
                          title={`Aula Libre en ${day} de ${slot.startDisplay} a ${slot.endDisplay}. Clic para apartar.`}
                          className="px-2 py-2 text-center align-middle border-r border-b border-sky-100 last:border-r-0 bg-[#e0f2fe] hover:bg-sky-200/80 cursor-pointer transition-colors group select-none"
                        >
                          <span className="font-semibold text-xs text-sky-800 tracking-wide group-hover:scale-105 inline-block transition-transform">
                            Libre
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apartados Realizados en el Aula (ordenados del más actual por fecha) */}
      {showReservationsOnGrid && sortedClassroomReservations.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-amber-200 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-amber-100 pb-2">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg">
                <Bookmark className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                  Apartados en {classroomName} ({sortedClassroomReservations.length})
                </h3>
                <p className="text-[11px] text-gray-500">
                  Ordenados por fecha del más actual al más antiguo
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {sortedClassroomReservations.map((res) => {
              const start = new Date(res.startDateTime);
              const end = new Date(res.endDateTime);
              return (
                <div
                  key={res.id}
                  onClick={() =>
                    setSelectedCellInfo({
                      type: 'reservation',
                      data: res,
                      day: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][start.getDay()] as DayOfWeek,
                      slot: `${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                    })
                  }
                  className="p-3 rounded-lg bg-[#fef3c7]/60 border border-amber-300 hover:bg-[#fef3c7] cursor-pointer transition-colors flex flex-col justify-between space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold bg-amber-200 text-amber-950 px-2 py-0.5 rounded border border-amber-300">
                      📅 {start.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="text-[10.5px] font-semibold text-amber-900">
                      {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-amber-950 truncate">
                    {res.applicant}
                  </div>
                  <div className="text-[11px] text-amber-900 truncate">
                    {res.reason || 'Apartado Especial'} {res.technician ? `• ${res.technician}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detalle Modal de la celda al hacer clic */}
      {selectedCellInfo && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                {selectedCellInfo.type === 'class' ? (
                  <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
                    <BookOpen className="w-5 h-5" />
                  </div>
                ) : (
                  <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg">
                    <Bookmark className="w-5 h-5" />
                  </div>
                )}
                <h3 className="font-bold text-gray-900 text-base">
                  {selectedCellInfo.type === 'class'
                    ? 'Detalle de Clase Oficial'
                    : 'Detalle de Apartado de Aula'}
                </h3>
              </div>
              <button
                onClick={() => setSelectedCellInfo(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {selectedCellInfo.type === 'class' ? (
              <div className="space-y-2.5 text-xs text-gray-700">
                <div>
                  <span className="text-gray-500 block">Materia:</span>
                  <span className="font-bold text-sm text-gray-900">
                    {selectedCellInfo.data.subject}
                  </span>
                </div>
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
                      Profesor / Docente Titular
                    </span>
                    <span className="font-bold text-sm text-emerald-950">
                      {selectedCellInfo.data.teacher}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-gray-500 block">Horario Oficial:</span>
                    <span className="font-medium">
                      {formatTime12(selectedCellInfo.data.startTime)} -{' '}
                      {formatTime12(selectedCellInfo.data.endTime)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Día:</span>
                    <span className="font-medium">{selectedCellInfo.day}</span>
                  </div>
                </div>
                {selectedCellInfo.data.nrc && (
                  <div>
                    <span className="text-gray-500 block">Código / NRC:</span>
                    <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">
                      {selectedCellInfo.data.nrc}
                    </span>
                  </div>
                )}
                {selectedCellInfo.data.career && (
                  <div>
                    <span className="text-gray-500 block">Programa Académico:</span>
                    <span className="font-medium">{selectedCellInfo.data.career}</span>
                  </div>
                )}
                <div className="mt-2 p-2 bg-emerald-50 rounded border border-emerald-200 text-emerald-900 text-[11px]">
                  ✓ Catálogo oficial cargado desde archivo institucional Excel.
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-gray-700">
                <div>
                  <span className="text-gray-500 block">Apartado Para:</span>
                  <span className="font-bold text-sm text-gray-900">
                    {selectedCellInfo.data.applicant}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Motivo:</span>
                  <span className="font-medium text-gray-800">
                    {selectedCellInfo.data.reason || 'Sin motivo registrado'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-gray-500 block">Fecha y Hora:</span>
                    <span className="font-medium">
                      {new Date(selectedCellInfo.data.startDateTime).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Técnico que apartó:</span>
                    <span className="font-medium text-indigo-700">
                      {selectedCellInfo.data.technician || 'Técnico Audiovisual'}
                    </span>
                  </div>
                </div>
                <div className="mt-2 p-2 bg-amber-50 rounded border border-amber-200 text-amber-900 text-[11px]">
                  📌 Programación independiente del catálogo oficial de clases.
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedCellInfo(null)}
                className="px-4 py-1.5 bg-gray-800 text-white text-xs font-semibold rounded-lg hover:bg-gray-700"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
