import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Calendar, 
  Clock, 
  FileSpreadsheet, 
  PlusCircle, 
  ArrowRight, 
  Users, 
  Layers, 
  BookmarkCheck,
  ShieldCheck,
  Search,
  Filter,
  FlaskConical,
  Sliders,
  FileDown
} from 'lucide-react';
import { ClassroomInfo, CatalogMetadata } from '../types';
import { sortClassroomsNaturally } from '../utils/scheduleUtils';

interface HomeOverviewProps {
  classrooms: ClassroomInfo[];
  selectedClassroom: string;
  onSelectClassroom: (name: string) => void;
  onNavigate: (view: 'home' | 'reservation' | 'schedule' | 'search') => void;
  onOpenExcelModal: () => void;
  onOpenReservationsModal: () => void;
  onOpenClassroomManager: () => void;
  onOpenPdfExport?: () => void;
  catalogMetadata: CatalogMetadata;
  officialClassesCount: number;
  reservationsCount: number;
  isAdmin?: boolean;
}

export const HomeOverview: React.FC<HomeOverviewProps> = ({
  classrooms,
  selectedClassroom,
  onSelectClassroom,
  onNavigate,
  onOpenExcelModal,
  onOpenReservationsModal,
  onOpenClassroomManager,
  onOpenPdfExport,
  catalogMetadata,
  officialClassesCount,
  reservationsCount,
  isAdmin = false,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'Aula Teórica' | 'Laboratorio'>('all');
  const [filterBuilding, setFilterBuilding] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const teoricasCount = useMemo(() => classrooms.filter(c => c.type === 'Aula Teórica').length, [classrooms]);
  const labsCount = useMemo(() => classrooms.filter(c => c.type === 'Laboratorio').length, [classrooms]);

  const extractBuildingNum = (b: string) => {
    const match = b.match(/\d+/);
    return match ? parseInt(match[0], 10) : 99999;
  };

  const buildings = useMemo(() => {
    const list = Array.from(new Set(classrooms.map(c => c.building)));
    return list.sort((a, b) => {
      const numA = extractBuildingNum(a);
      const numB = extractBuildingNum(b);
      if (numA !== numB) return numA - numB;
      return a.localeCompare(b);
    });
  }, [classrooms]);

  const filteredClassrooms = useMemo(() => {
    const filtered = classrooms.filter(c => {
      if (filterType !== 'all' && c.type !== filterType) return false;
      if (filterBuilding !== 'all' && c.building !== filterBuilding) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.building.toLowerCase().includes(q);
      }
      return true;
    });
    return sortClassroomsNaturally(filtered);
  }, [classrooms, filterType, filterBuilding, searchQuery]);

  const classroomsByBuilding = useMemo(() => {
    const groups: Record<string, ClassroomInfo[]> = {};
    filteredClassrooms.forEach((cls) => {
      const b = cls.building || 'Otro Edificio';
      if (!groups[b]) groups[b] = [];
      groups[b].push(cls);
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
        items: sortClassroomsNaturally(groups[building]),
      }));
  }, [filteredClassrooms]);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Banner de Bienvenida con colores y tipografía del sistema */}
      <div className="rounded-2xl bg-gradient-to-r from-[#004e82] via-[#0077c8] to-[#0091ea] text-white p-7 sm:p-9 shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            Gestión de Aulas Teóricas y Laboratorios
          </h1>

          <p className="text-xs sm:text-sm text-blue-50/95 leading-relaxed">
            Consulte la disponibilidad horaria de las <strong>{teoricasCount} aulas teóricas</strong> y <strong>{labsCount} laboratorios</strong> en intervalos de 30 minutos (07:00 a. m. a 07:00 p. m.), gestione apartados y actualice el rol de clases mediante Excel.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('search')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white text-[#005a96] hover:bg-blue-50 font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-95"
            >
              <Search className="w-4 h-4 text-[#0077c8]" />
              <span>Buscar Aulas Disponibles</span>
            </button>

            <button
              onClick={() => onNavigate('reservation')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-blue-700/70 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all"
            >
              <PlusCircle className="w-4 h-4 text-white" />
              <span>Apartar un Aula</span>
            </button>

            <button
              onClick={() => onNavigate('schedule')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#004e82]/80 hover:bg-[#004e82] text-white border border-white/25 font-semibold text-xs sm:text-sm shadow-xs transition-all"
            >
              <Calendar className="w-4 h-4 text-blue-200" />
              <span>Ver Horarios de Aulas</span>
            </button>

            {onOpenPdfExport && (
              <button
                onClick={onOpenPdfExport}
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all border border-amber-400/40"
              >
                <FileDown className="w-4 h-4 text-amber-200" />
                <span>Exportar PDF por Edificio</span>
              </button>
            )}

            {isAdmin && (
              <>
                <button
                  onClick={onOpenClassroomManager}
                  className="inline-flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all border border-blue-400/40"
                >
                  <Sliders className="w-4 h-4 text-blue-200" />
                  <span>Gestionar Aulas y Labs</span>
                </button>

                <button
                  onClick={onOpenExcelModal}
                  className="inline-flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                  <span>Catálogo Excel</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tarjetas Informativas / Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-blue-50 rounded-xl text-[#0077c8]">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Aulas Teóricas</span>
              <p className="text-2xl font-black text-gray-900">{teoricasCount}</p>
              {isAdmin ? (
                <button
                  onClick={onOpenClassroomManager}
                  className="text-[11px] text-[#0077c8] font-bold hover:underline"
                >
                  Administrar →
                </button>
              ) : (
                <span className="text-[11px] text-gray-400 font-medium">Oficiales ITSON</span>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-purple-50 rounded-xl text-purple-600">
              <FlaskConical className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Laboratorios</span>
              <p className="text-2xl font-black text-gray-900">{labsCount}</p>
              {isAdmin ? (
                <button
                  onClick={onOpenClassroomManager}
                  className="text-[11px] text-purple-700 font-bold hover:underline"
                >
                  Administrar →
                </button>
              ) : (
                <span className="text-[11px] text-gray-400 font-medium">Especializados</span>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center space-x-4">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
            <BookmarkCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Apartados Activos</span>
            <p className="text-2xl font-black text-gray-900">{reservationsCount}</p>
            <button
              onClick={onOpenReservationsModal}
              className="text-[11px] text-[#0077c8] font-bold hover:underline"
            >
              Ver reservas registradas →
            </button>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Clases Oficiales</span>
            <p className="text-2xl font-black text-gray-900">{officialClassesCount}</p>
            <span className="text-[11px] text-emerald-700 font-semibold">Cargadas vía Excel</span>
          </div>
        </div>
      </div>

      {/* Catálogo Oficial de Aulas y Laboratorios con Filtros */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0077c8] bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                53 Espacios Oficiales
              </span>
              <span className="text-xs text-gray-400">44 Teóricas • 9 Laboratorios</span>
            </div>
            <h2 className="text-lg font-bold text-gray-900 mt-1">
              Catálogo de Aulas y Laboratorios Existentes
            </h2>
          </div>

          {/* Quick Search */}
          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por código: 111, 203..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8]"
            />
          </div>
        </div>

        {/* Filter Tabs & Building selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-100">
          <div className="flex items-center space-x-1.5 p-1 bg-gray-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterType === 'all'
                  ? 'bg-white text-gray-900 shadow-2xs font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Todos ({classrooms.length})
            </button>
            <button
              onClick={() => setFilterType('Aula Teórica')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterType === 'Aula Teórica'
                  ? 'bg-white text-[#0077c8] shadow-2xs font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Aulas Teóricas ({teoricasCount})
            </button>
            <button
              onClick={() => setFilterType('Laboratorio')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterType === 'Laboratorio'
                  ? 'bg-white text-purple-700 shadow-2xs font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Laboratorios ({labsCount})
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500 font-medium">Filtrar por edificio:</span>
            <select
              value={filterBuilding}
              onChange={(e) => setFilterBuilding(e.target.value)}
              className="h-8 px-2.5 text-xs font-medium bg-white border border-gray-300 rounded-lg text-gray-800"
            >
              <option value="all">Todos los edificios</option>
              {buildings.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Grid of Classrooms grouped by Building */}
        <div className="space-y-6 pt-2">
          {classroomsByBuilding.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500 bg-slate-50 rounded-xl border border-gray-200">
              No se encontraron aulas o laboratorios con los filtros seleccionados.
            </div>
          ) : (
            classroomsByBuilding.map(({ building, items }) => (
              <div key={`home-bld-${building}`} className="space-y-3">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-[#0077c8]" />
                    <h3 className="text-sm font-black text-gray-900 tracking-tight">
                      {building}
                    </h3>
                    <span className="text-[11px] font-semibold text-gray-500">
                      ({items.length} {items.length === 1 ? 'espacio' : 'espacios'})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {items.map((cls) => {
                    const isSelected = cls.name === selectedClassroom;
                    const isLab = cls.type === 'Laboratorio';

                    return (
                      <div
                        key={cls.id}
                        className={`rounded-xl border p-3 transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#0077c8] ring-2 ring-[#0077c8]/20 bg-blue-50/50'
                            : isLab
                            ? 'border-purple-200 bg-purple-50/20 hover:border-purple-300'
                            : 'border-gray-200 bg-slate-50/50 hover:border-blue-300 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className={`text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                              isLab ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {isLab ? 'Lab' : 'Teórica'}
                            </span>
                            <span className="text-[10px] text-gray-500 font-mono">
                              {cls.capacity}p
                            </span>
                          </div>

                          <h3 className="text-sm font-extrabold text-gray-900">
                            {cls.name}
                          </h3>

                          <p className="text-[10px] text-gray-500 truncate">
                            {cls.building}
                          </p>
                        </div>

                        <div className="pt-2 mt-2 border-t border-gray-200/70 flex items-center justify-between">
                          <button
                            onClick={() => {
                              onSelectClassroom(cls.name);
                              onNavigate('schedule');
                            }}
                            className="text-[10.5px] font-bold text-[#0077c8] hover:underline"
                          >
                            Horario
                          </button>

                          <button
                            onClick={() => {
                              onSelectClassroom(cls.name);
                              onNavigate('reservation');
                            }}
                            className="px-2 py-0.5 bg-[#0077c8] hover:bg-[#005a96] text-white text-[10px] font-bold rounded shadow-2xs"
                          >
                            Apartar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
