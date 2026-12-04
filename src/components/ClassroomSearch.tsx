import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Calendar, 
  Clock, 
  Building2, 
  CheckCircle2, 
  XCircle, 
  Users, 
  Filter, 
  ArrowRight,
  Sparkles,
  BookOpen,
  Layers,
  RotateCcw
} from 'lucide-react';
import { 
  DAYS_OF_WEEK, 
  timeToMinutes, 
  formatTime12, 
  generateTimeSlots,
  HALF_HOUR_START_OPTIONS,
  HALF_HOUR_END_OPTIONS,
  sortClassroomsNaturally
} from '../utils/scheduleUtils';
import { ClassroomInfo, OfficialClass, ClassroomReservation, DayOfWeek } from '../types';
import { isClassFromExcludedLab201or202 } from '../App';

interface ClassroomSearchProps {
  classrooms: ClassroomInfo[];
  officialClasses: OfficialClass[];
  reservations: ClassroomReservation[];
  onSelectAndBook: (classroomName: string, day: DayOfWeek, startTime: string, endTime: string) => void;
  onViewSchedule: (classroomName: string) => void;
}

export const ClassroomSearch: React.FC<ClassroomSearchProps> = ({
  classrooms,
  officialClasses,
  reservations,
  onSelectAndBook,
  onViewSchedule,
}) => {
  // Search parameters
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Lunes');
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('10:30');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [hasSearched, setHasSearched] = useState<boolean>(true);

  const timeSlots = useMemo(() => generateTimeSlots(), []);

  const handleStartTimeChange = (newStart: string) => {
    setStartTime(newStart);
    if (timeToMinutes(endTime) <= timeToMinutes(newStart)) {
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
      const pad = (n: number) => n.toString().padStart(2, '0');
      setEndTime(`${pad(nextH)}:${pad(nextM)}`);
    }
  };

  // Compute availability for each classroom
  const searchResults = useMemo(() => {
    if (!hasSearched) return null;

    const startMins = timeToMinutes(startTime);
    const endMins = timeToMinutes(endTime);

    if (endMins <= startMins) {
      return { error: 'La hora de fin debe ser posterior a la hora de inicio.', available: [], occupied: [] };
    }

    const available: { classroom: ClassroomInfo }[] = [];
    const occupied: { 
      classroom: ClassroomInfo; 
      conflictTitle: string; 
      conflictSub: string; 
      conflictTime: string; 
      isReservation: boolean;
    }[] = [];

    // Filter by type and capacity first
    const eligibleClassrooms = classrooms.filter((cls) => {
      if (typeFilter !== 'all' && cls.type !== typeFilter) return false;
      if (minCapacity > 0 && cls.capacity < minCapacity) return false;
      return true;
    });

    eligibleClassrooms.forEach((cls) => {
      // 1. Check official classes in this classroom on selectedDay
      const classConflict = officialClasses.find((c) => {
        if (c.classroom.toLowerCase() !== cls.name.toLowerCase() || c.day !== selectedDay) return false;
        if (isClassFromExcludedLab201or202(c)) return false;
        const cStart = timeToMinutes(c.startTime);
        const cEnd = timeToMinutes(c.endTime);
        return startMins < cEnd && endMins > cStart;
      });

      if (classConflict) {
        occupied.push({
          classroom: cls,
          conflictTitle: classConflict.subject,
          conflictSub: `Docente: ${classConflict.teacher}`,
          conflictTime: `${formatTime12(classConflict.startTime)} a ${formatTime12(classConflict.endTime)}`,
          isReservation: false,
        });
        return;
      }

      // 2. Check independent reservations on selectedDay
      const reservationConflict = reservations.find((r) => {
        if (r.classroom.toLowerCase() !== cls.name.toLowerCase() || r.status === 'Cancelado') return false;
        const resDate = new Date(r.startDateTime);
        const dayNames: DayOfWeek[] = ['Domingo' as any, 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado' as any];
        const resDay = dayNames[resDate.getDay()];
        if (resDay !== selectedDay) return false;

        const resStartMins = resDate.getHours() * 60 + resDate.getMinutes();
        const resEndDate = new Date(r.endDateTime);
        const resEndMins = resEndDate.getHours() * 60 + resEndDate.getMinutes();

        return startMins < resEndMins && endMins > resStartMins;
      });

      if (reservationConflict) {
        occupied.push({
          classroom: cls,
          conflictTitle: reservationConflict.applicant,
          conflictSub: reservationConflict.reason || 'Apartado Especial',
          conflictTime: `${new Date(reservationConflict.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} a ${new Date(reservationConflict.endDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          isReservation: true,
        });
        return;
      }

      // If no conflict, it is available!
      available.push({ classroom: cls });
    });

    return { error: null, available, occupied };
  }, [classrooms, officialClasses, reservations, selectedDay, startTime, endTime, typeFilter, minCapacity, hasSearched]);

  // Función auxiliar para extraer número de edificio y ordenar naturalmente
  const extractBuildingNum = (b: string) => {
    const match = b.match(/\d+/);
    return match ? parseInt(match[0], 10) : 99999;
  };

  // Agrupación de aulas disponibles por edificio con orden natural (111, 112, 113...)
  const availableByBuilding = useMemo(() => {
    if (!searchResults?.available) return [];
    const groups: Record<string, ClassroomInfo[]> = {};
    searchResults.available.forEach(({ classroom }) => {
      const b = classroom.building || 'Otro Edificio';
      if (!groups[b]) groups[b] = [];
      groups[b].push(classroom);
    });

    return Object.keys(groups)
      .sort((a, b) => {
        const numA = extractBuildingNum(a);
        const numB = extractBuildingNum(b);
        if (numA !== numB) return numA - numB;
        return a.localeCompare(b);
      })
      .map((building) => ({
        building,
        classrooms: sortClassroomsNaturally(groups[building]),
      }));
  }, [searchResults]);

  // Agrupación de aulas ocupadas por edificio
  const occupiedByBuilding = useMemo(() => {
    if (!searchResults || searchResults.error || !searchResults.occupied.length) return [];
    type OccupiedItem = {
      classroom: ClassroomInfo;
      conflictTitle: string;
      conflictSub: string;
      conflictTime: string;
      isReservation: boolean;
    };
    const groups: Record<string, OccupiedItem[]> = {};
    searchResults.occupied.forEach((item: OccupiedItem) => {
      const b = item.classroom.building || 'Otro Edificio';
      if (!groups[b]) groups[b] = [];
      groups[b].push(item);
    });

    return Object.keys(groups)
      .sort((a, b) => {
        const numA = extractBuildingNum(a);
        const numB = extractBuildingNum(b);
        if (numA !== numB) return numA - numB;
        return a.localeCompare(b);
      })
      .map((building) => ({
        building,
        items: groups[building].sort((a, b) => {
          const numA = parseInt(a.classroom.code.replace(/\D/g, '') || a.classroom.name.replace(/\D/g, '') || '0', 10);
          const numB = parseInt(b.classroom.code.replace(/\D/g, '') || b.classroom.name.replace(/\D/g, '') || '0', 10);
          if (numA !== 0 && numB !== 0 && numA !== numB) return numA - numB;
          return a.classroom.name.localeCompare(b.classroom.name, undefined, { numeric: true });
        }),
      }));
  }, [searchResults]);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Tarjeta de Búsqueda de Disponibilidad */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden">
        {/* Encabezado Azul */}
        <div className="bg-[#0077c8] text-white px-6 py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/15 rounded-xl border border-white/20">
              <Search className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                Búsqueda de Aulas Disponibles por Día y Horario
              </h2>
              <p className="text-xs text-blue-100 font-normal">
                Consulta de disponibilidad y verificación de espacios por edificio
              </p>
            </div>
          </div>
        </div>

        {/* Formulario de Parámetros de Búsqueda */}
        <div className="p-6 bg-slate-50/50 border-b border-gray-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            {/* Día de la semana */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                Día de la semana
              </label>
              <div className="relative">
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
                  className="w-full h-10 px-3 text-xs font-semibold bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-900 shadow-2xs"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Hora Inicio (En punto o media hora) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                Hora de Inicio
              </label>
              <select
                value={startTime}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-900 shadow-2xs"
              >
                {HALF_HOUR_START_OPTIONS.map((opt) => (
                  <option key={`start-${opt.value}`} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Hora Fin (En punto o media hora) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                Hora de Fin
              </label>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-900 shadow-2xs"
              >
                {HALF_HOUR_END_OPTIONS.filter((opt) => timeToMinutes(opt.value) > timeToMinutes(startTime)).map((opt) => (
                  <option key={`end-${opt.value}`} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tipo de Aula (Filtro) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                Tipo de Aula
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-900 shadow-2xs"
              >
                <option value="all">Todas las categorías (53)</option>
                <option value="Aula Teórica">Aulas Teóricas (44)</option>
                <option value="Laboratorio">Laboratorios (9)</option>
              </select>
            </div>

            {/* Capacidad Mínima */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                Capacidad Mínima
              </label>
              <select
                value={minCapacity}
                onChange={(e) => setMinCapacity(Number(e.target.value))}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-900 shadow-2xs"
              >
                <option value="0">Cualquier capacidad</option>
                <option value="30">Mínimo 30 personas</option>
                <option value="40">Mínimo 40 personas</option>
                <option value="50">Mínimo 50 personas</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mensaje de Error de Validación */}
        {searchResults?.error && (
          <div className="m-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
            {searchResults.error}
          </div>
        )}

        {/* Barra de Resumen de Resultados */}
        {searchResults && !searchResults.error && (
          <div className="px-6 py-4 bg-white border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4 text-xs font-bold">
              <div className="flex items-center space-x-1.5 text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{searchResults.available.length} Aulas Disponibles</span>
              </div>
              <div className="flex items-center space-x-1.5 text-amber-900 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                <XCircle className="w-4 h-4 text-amber-600" />
                <span>{searchResults.occupied.length} Aulas Ocupadas</span>
              </div>
            </div>

            <div className="text-xs text-gray-500 font-medium">
              Horario consultado:{' '}
              <span className="font-bold text-gray-800">
                {selectedDay} de {formatTime12(startTime)} a {formatTime12(endTime)}
              </span>
            </div>
          </div>
        )}

        {/* Sección de Resultados: Aulas Disponibles */}
        {searchResults && !searchResults.error && (
          <div className="p-6 space-y-6">
            {/* 1. DISPONIBLES */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-gray-900">
                  Aulas Disponibles para Préstamo ({searchResults.available.length})
                </h3>
              </div>

              {availableByBuilding.length === 0 ? (
                <div className="p-6 bg-slate-50 rounded-2xl border border-gray-200 text-center text-xs text-gray-500">
                  No hay aulas disponibles que cumplan con los criterios en este horario.
                </div>
              ) : (
                <div className="space-y-5">
                  {availableByBuilding.map(({ building, classrooms: bClassrooms }) => (
                    <div
                      key={`avail-bld-${building}`}
                      className="bg-white border border-gray-200/90 rounded-2xl p-4.5 shadow-2xs space-y-3.5"
                    >
                      {/* Subtítulo por Edificio */}
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                        <div className="flex items-center space-x-2.5">
                          <div className="p-1.5 bg-[#0077c8]/10 text-[#0077c8] rounded-lg">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-black text-gray-900 tracking-tight">
                              {building}
                            </h4>
                            <p className="text-[11px] text-gray-500 font-medium">
                              {bClassrooms.length} {bClassrooms.length === 1 ? 'aula disponible' : 'aulas disponibles'}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          Disponibles
                        </span>
                      </div>

                      {/* Cuadrícula de aulas de este edificio, ordenadas (111, 112, 113...) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {bClassrooms.map((classroom) => (
                          <div
                            key={classroom.id}
                            className="bg-[#f0fdf4] border-2 border-emerald-300 rounded-2xl p-4.5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3.5"
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between">
                                <div>
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                                    Libre en este horario
                                  </span>
                                  <h4 className="text-lg font-black text-emerald-950 mt-1">
                                    {classroom.name}
                                  </h4>
                                </div>
                                <span className="text-xs font-bold text-emerald-900 bg-white/80 px-2.5 py-1 rounded-lg border border-emerald-200">
                                  {classroom.type}
                                </span>
                              </div>

                              <p className="text-xs text-emerald-900 font-medium">
                                {classroom.building}
                              </p>

                              <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-emerald-800">
                                <span className="flex items-center space-x-1 font-semibold">
                                  <Users className="w-3.5 h-3.5" />
                                  <span>{classroom.capacity} pers.</span>
                                </span>
                                {classroom.hasProjector && <span>• Cañón</span>}
                                {classroom.hasAirConditioning && <span>• Clima</span>}
                                {classroom.hasScreens && <span>• Pantallas</span>}
                                {classroom.hasTables && <span>• Mesas</span>}
                                {classroom.hasDeskChairs && <span>• Mesa-bancos</span>}
                                {classroom.hasChairs && <span>• Sillas</span>}
                              </div>
                            </div>

                            <div className="pt-3 border-t border-emerald-200/80 flex items-center justify-between">
                              <button
                                onClick={() => onViewSchedule(classroom.name)}
                                className="text-xs font-bold text-emerald-800 hover:text-emerald-950 hover:underline"
                              >
                                Ver Cuadrícula →
                              </button>

                              <button
                                onClick={() => onSelectAndBook(classroom.name, selectedDay, startTime, endTime)}
                                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center space-x-1.5"
                              >
                                <span>Apartar Aula</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. OCUPADAS */}
            {occupiedByBuilding.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-gray-100">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-gray-700">
                    Aulas Ocupadas en este Horario ({searchResults.occupied.length})
                  </h3>
                </div>

                <div className="space-y-4">
                  {occupiedByBuilding.map(({ building, items }) => (
                    <div
                      key={`occ-bld-${building}`}
                      className="bg-slate-50/70 border border-gray-200 rounded-2xl p-4 space-y-3 shadow-2xs"
                    >
                      {/* Subtítulo por Edificio de Aulas Ocupadas */}
                      <div className="flex items-center justify-between border-b border-gray-200/80 pb-2">
                        <div className="flex items-center space-x-2">
                          <Building2 className="w-4 h-4 text-amber-700" />
                          <h4 className="text-xs sm:text-sm font-bold text-gray-800">
                            {building} ({items.length} {items.length === 1 ? 'aula ocupada' : 'aulas ocupadas'})
                          </h4>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {items.map(({ classroom, conflictTitle, conflictSub, conflictTime }) => (
                          <div
                            key={`occ-${classroom.id}`}
                            className="bg-white border border-gray-200 rounded-xl p-4 shadow-2xs opacity-90 hover:opacity-100 transition-opacity flex flex-col justify-between space-y-3"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <h4 className="text-sm font-bold text-gray-900">{classroom.name}</h4>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                  Ocupada
                                </span>
                              </div>

                              {/* Motivo de ocupación */}
                              <div className="p-2.5 bg-slate-50 border border-gray-200 rounded-xl space-y-1 text-xs">
                                <div className="font-bold text-gray-900 truncate">
                                  {conflictTitle}
                                </div>
                                <div className="text-[11px] text-emerald-900 font-semibold truncate bg-emerald-50/80 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                                  {conflictSub}
                                </div>
                                <div className="text-[10.5px] font-mono font-semibold text-amber-800 block pt-0.5">
                                  Horario: {conflictTime}
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                              <span className="text-[11px] text-gray-400">
                                {classroom.capacity} pers. • {classroom.type}
                              </span>
                              <button
                                onClick={() => onViewSchedule(classroom.name)}
                                className="text-xs font-bold text-[#0077c8] hover:underline"
                              >
                                Consultar otro horario →
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
