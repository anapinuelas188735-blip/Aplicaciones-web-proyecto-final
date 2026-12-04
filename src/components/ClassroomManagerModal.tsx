import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Users, 
  Monitor, 
  Wind, 
  Calendar,
  Sparkles,
  Layers,
  FlaskConical,
  BookOpen,
  Tv,
  Table,
  Armchair
} from 'lucide-react';
import { ClassroomInfo, OfficialClass, ClassroomReservation } from '../types';
import { sortClassroomsNaturally } from '../utils/scheduleUtils';

interface ClassroomManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  classrooms: ClassroomInfo[];
  officialClasses: OfficialClass[];
  reservations: ClassroomReservation[];
  onAddClassroom: (newClassroom: ClassroomInfo) => void;
  onEditClassroom: (updatedClassroom: ClassroomInfo, oldName?: string) => void;
  onDeleteClassroom: (classroomId: string) => void;
  onResetToDefaults?: () => void;
  onSelectAndNavigateToSchedule: (classroomName: string) => void;
}

export const ClassroomManagerModal: React.FC<ClassroomManagerModalProps> = ({
  isOpen,
  onClose,
  classrooms,
  officialClasses,
  reservations,
  onAddClassroom,
  onEditClassroom,
  onDeleteClassroom,
  onSelectAndNavigateToSchedule,
}) => {
  // Tabs & filters
  const [activeTab, setActiveTab] = useState<'all' | 'Aula Teórica' | 'Laboratorio'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form modal state (for Add or Edit)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingClassroom, setEditingClassroom] = useState<ClassroomInfo | null>(null);

  // Form fields
  const [type, setType] = useState<'Aula Teórica' | 'Laboratorio'>('Aula Teórica');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [building, setBuilding] = useState('Edificio 100');
  const [customBuilding, setCustomBuilding] = useState('');
  const [capacity, setCapacity] = useState<number>(35);
  const [hasProjector, setHasProjector] = useState(true);
  const [hasAirConditioning, setHasAirConditioning] = useState(true);
  const [hasScreens, setHasScreens] = useState(false);
  const [hasTables, setHasTables] = useState(false);
  const [hasDeskChairs, setHasDeskChairs] = useState(true);
  const [hasChairs, setHasChairs] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deletingClassroom, setDeletingClassroom] = useState<ClassroomInfo | null>(null);

  // Success toast / feedback
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  // Predefined building options
  const BUILDING_OPTIONS = [
    'Edificio 100',
    'Edificio 200',
    'Edificio 300',
    'Edificio 400',
    'Edificio 500',
    'Edificio 600',
    'Edificio 700',
    'Edificio 1200',
    'CUM',
    'Otro (Personalizado)',
  ];

  // Helper to suggest building based on numeric code
  const suggestBuildingForCode = (codeStr: string): string => {
    if (codeStr.toUpperCase().includes('CUM')) return 'CUM';
    const clean = codeStr.replace(/\D/g, '');
    if (clean.startsWith('12')) return 'Edificio 1200';
    if (clean.startsWith('7')) return 'Edificio 700';
    if (clean.startsWith('6')) return 'Edificio 600';
    if (clean.startsWith('5')) return 'Edificio 500';
    if (clean.startsWith('4')) return 'Edificio 400';
    if (clean.startsWith('3')) return 'Edificio 300';
    if (clean.startsWith('2')) return 'Edificio 200';
    if (clean.startsWith('1')) return 'Edificio 100';
    return 'Edificio 100';
  };

  // Open Create Form
  const handleOpenCreate = () => {
    setType('Aula Teórica');
    setCode('');
    setName('');
    setBuilding('Edificio 100');
    setCustomBuilding('');
    setCapacity(40);
    setHasProjector(true);
    setHasAirConditioning(true);
    setHasScreens(false);
    setHasTables(false);
    setHasDeskChairs(true);
    setHasChairs(false);
    setFormError(null);
    setEditingClassroom(null);
    setFormMode('create');
  };

  // Open Edit Form
  const handleOpenEdit = (cls: ClassroomInfo) => {
    setEditingClassroom(cls);
    setType(cls.type === 'Laboratorio' ? 'Laboratorio' : 'Aula Teórica');
    setCode(cls.code);
    setName(cls.name);
    if (BUILDING_OPTIONS.includes(cls.building)) {
      setBuilding(cls.building);
      setCustomBuilding('');
    } else {
      setBuilding('Otro (Personalizado)');
      setCustomBuilding(cls.building);
    }
    setCapacity(cls.capacity);
    setHasProjector(cls.hasProjector);
    setHasAirConditioning(cls.hasAirConditioning);
    setHasScreens(cls.hasScreens ?? false);
    setHasTables(cls.hasTables ?? false);
    setHasDeskChairs(cls.hasDeskChairs ?? false);
    setHasChairs(cls.hasChairs ?? false);
    setFormError(null);
    setFormMode('edit');
  };

  // Handle Code change to auto-suggest name & building
  const handleCodeChange = (val: string) => {
    setCode(val);
    setFormError(null);
    const clean = val.trim();
    if (clean) {
      const prefix = type === 'Laboratorio' ? 'Laboratorio' : 'Aula';
      setName(`${prefix} ${clean}`);
      const suggested = suggestBuildingForCode(clean);
      if (building !== 'Otro (Personalizado)') {
        setBuilding(suggested);
      }
    }
  };

  // Handle Type change
  const handleTypeChange = (newType: 'Aula Teórica' | 'Laboratorio') => {
    setType(newType);
    const clean = code.trim();
    if (clean) {
      setName(`${newType === 'Laboratorio' ? 'Laboratorio' : 'Aula'} ${clean}`);
    }
    if (newType === 'Laboratorio' && capacity === 40) {
      setCapacity(30);
    } else if (newType === 'Aula Teórica' && capacity === 30) {
      setCapacity(40);
    }
  };

  // Save Add/Edit
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanCode = code.trim().replace(/^0+/, '');
    if (!cleanCode) {
      setFormError('Por favor ingresa un número o código para el aula/laboratorio.');
      return;
    }

    const finalBuilding = building === 'Otro (Personalizado)' ? (customBuilding.trim() || 'Campus Universitario') : building;
    const finalName = name.trim() || (type === 'Laboratorio' ? `Laboratorio ${cleanCode}` : `Aula ${cleanCode}`);

    // Check duplicate code or name (ignoring self in edit mode)
    const duplicate = classrooms.find(
      (c) =>
        (c.code.toLowerCase() === cleanCode.toLowerCase() || c.name.toLowerCase() === finalName.toLowerCase()) &&
        (!editingClassroom || c.id !== editingClassroom.id)
    );

    if (duplicate) {
      setFormError(`Ya existe un espacio con ese código o nombre ("${duplicate.name}"). Elige otro identificador.`);
      return;
    }

    if (formMode === 'create') {
      const newClassroom: ClassroomInfo = {
        id: `${type === 'Laboratorio' ? 'lab' : 'teorica'}-${cleanCode}-${Date.now()}`,
        code: cleanCode,
        name: finalName,
        building: finalBuilding,
        capacity: Number(capacity) || 35,
        type,
        hasProjector,
        hasAirConditioning,
        hasScreens,
        hasTables,
        hasDeskChairs,
        hasChairs,
      };

      onAddClassroom(newClassroom);
      showToast(`¡${finalName} se ha añadido exitosamente!`);
      setFormMode(null);
    } else if (formMode === 'edit' && editingClassroom) {
      const oldName = editingClassroom.name;
      const updatedClassroom: ClassroomInfo = {
        ...editingClassroom,
        code: cleanCode,
        name: finalName,
        building: finalBuilding,
        capacity: Number(capacity) || 35,
        type,
        hasProjector,
        hasAirConditioning,
        hasScreens,
        hasTables,
        hasDeskChairs,
        hasChairs,
      };

      onEditClassroom(updatedClassroom, oldName);
      showToast(`¡${finalName} se ha actualizado correctamente!`);
      setFormMode(null);
    }
  };

  // Confirm delete
  const handleConfirmDelete = () => {
    if (!deletingClassroom) return;
    const deletedName = deletingClassroom.name;
    onDeleteClassroom(deletingClassroom.id);
    showToast(`"${deletedName}" ha sido eliminado del catálogo.`);
    setDeletingClassroom(null);
  };

  // Filtered and naturally sorted list (111, 112, 113, 114...)
  const filteredClassrooms = useMemo(() => {
    const filtered = classrooms.filter((cls) => {
      if (activeTab !== 'all' && cls.type !== activeTab) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        return (
          cls.name.toLowerCase().includes(q) ||
          cls.code.toLowerCase().includes(q) ||
          cls.building.toLowerCase().includes(q) ||
          (cls.code === '600' && (q.includes('811') || q.includes('lg0811') || q.includes('lg811')))
        );
      }
      return true;
    });
    return sortClassroomsNaturally(filtered);
  }, [classrooms, activeTab, searchQuery]);

  // Counts
  const teoricasCount = useMemo(() => classrooms.filter((c) => c.type === 'Aula Teórica').length, [classrooms]);
  const labsCount = useMemo(() => classrooms.filter((c) => c.type === 'Laboratorio').length, [classrooms]);

  // Helper to count classes and reservations in a classroom
  const getUsageStats = (roomName: string) => {
    const classCount = officialClasses.filter((c) => c.classroom.toLowerCase() === roomName.toLowerCase()).length;
    const resCount = reservations.filter(
      (r) => r.classroom.toLowerCase() === roomName.toLowerCase() && r.status !== 'Cancelado'
    ).length;
    return { classCount, resCount };
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-gray-200">
        {/* Encabezado Superior */}
        <div className="bg-[#0077c8] text-white px-6 py-4 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/15 rounded-xl border border-white/20">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-lg sm:text-xl">Gestión de Aulas y Laboratorios</h3>
                <span className="text-xs bg-white/20 text-white font-bold px-2 py-0.5 rounded-full">
                  {classrooms.length} espacios
                </span>
              </div>
              <p className="text-xs text-blue-100">
                Añade nuevas aulas, edita capacidad y equipamiento, o elimina espacios según las necesidades
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast Notificación */}
        {successToast && (
          <div className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 flex items-center justify-between animate-in slide-in-from-top-1">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>{successToast}</span>
            </div>
            <button onClick={() => setSuccessToast(null)} className="text-emerald-200 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* Barra de Controles y Filtros */}
        <div className="p-4 sm:px-6 bg-slate-50 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          {/* Pestañas de Tipo */}
          <div className="inline-flex rounded-xl bg-white border border-gray-200 p-1 shadow-2xs">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'all'
                  ? 'bg-[#0077c8] text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Todos ({classrooms.length})
            </button>
            <button
              onClick={() => setActiveTab('Aula Teórica')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'Aula Teórica'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Aulas Teóricas ({teoricasCount})</span>
            </button>
            <button
              onClick={() => setActiveTab('Laboratorio')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'Laboratorio'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Laboratorios ({labsCount})</span>
            </button>
          </div>

          {/* Buscador y Botón Añadir */}
          <div className="flex items-center space-x-2.5">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por aula o edificio..."
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Añadir Aula / Lab</span>
            </button>
          </div>
        </div>

        {/* Contenido / Listado de Aulas */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {filteredClassrooms.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 border-2 border-dashed border-gray-200 rounded-2xl space-y-3">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl mx-auto flex items-center justify-center">
                <Search className="w-6 h-6" />
              </div>
              <p className="font-bold text-gray-800 text-sm">No se encontraron aulas con ese criterio</p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Prueba buscando otro número o haz clic en &quot;Añadir Aula / Lab&quot; para registrar un nuevo espacio.
              </p>
              <button
                onClick={handleOpenCreate}
                className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-emerald-700"
              >
                + Añadir Nuevo Espacio
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredClassrooms.map((cls) => {
                const isLab = cls.type === 'Laboratorio';
                const { classCount, resCount } = getUsageStats(cls.name);

                return (
                  <div
                    key={cls.id}
                    className="bg-white border border-gray-200 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3 hover:border-blue-300 group"
                  >
                    {/* Top Row: Type badge + Action icons */}
                    <div>
                      <div className="flex items-start justify-between">
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            isLab
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {cls.type}
                        </span>

                        <div className="flex items-center space-x-1">
                          <button
                            onClick={() => handleOpenEdit(cls)}
                            title="Editar características de esta aula"
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingClassroom(cls)}
                            title="Eliminar este espacio"
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Name & Building */}
                      <div className="flex items-center space-x-2 mt-1.5">
                        <h4 className="text-base font-black text-gray-900 tracking-tight group-hover:text-[#0077c8] transition-colors">
                          {cls.name}
                        </h4>
                        {cls.code === '600' && (
                          <span className="text-[10px] font-mono font-bold bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded border border-purple-200">
                            Catálogo: LG0811
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 font-medium">{cls.building}</p>

                      {/* Specs */}
                      <div className="pt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-600">
                        <span className="inline-flex items-center space-x-1 bg-slate-100 px-2 py-0.5 rounded-md font-medium text-slate-700">
                          <Users className="w-3 h-3 text-gray-500" />
                          <span>{cls.capacity} pers.</span>
                        </span>
                        {cls.hasProjector && (
                          <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            <Monitor className="w-3 h-3 text-emerald-600" />
                            <span>Proyector</span>
                          </span>
                        )}
                        {cls.hasAirConditioning && (
                          <span className="inline-flex items-center space-x-1 bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            <Wind className="w-3 h-3 text-sky-600" />
                            <span>Clima</span>
                          </span>
                        )}
                        {cls.hasScreens && (
                          <span className="inline-flex items-center space-x-1 bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            <Tv className="w-3 h-3 text-indigo-600" />
                            <span>Pantallas</span>
                          </span>
                        )}
                        {cls.hasTables && (
                          <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            <Table className="w-3 h-3 text-amber-600" />
                            <span>Mesas</span>
                          </span>
                        )}
                        {cls.hasDeskChairs && (
                          <span className="inline-flex items-center space-x-1 bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            <Armchair className="w-3 h-3 text-teal-600" />
                            <span>Mesa-bancos</span>
                          </span>
                        )}
                        {cls.hasChairs && (
                          <span className="inline-flex items-center space-x-1 bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            <Armchair className="w-3 h-3 text-purple-600" />
                            <span>Sillas</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Footer: Usage indicator & Go to Schedule */}
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                      <div className="text-[10px] text-gray-500 font-medium space-x-1.5">
                        <span className="text-emerald-700 font-bold">{classCount} clases</span>
                        <span>•</span>
                        <span className="text-amber-700 font-bold">{resCount} apartados</span>
                      </div>

                      <button
                        onClick={() => {
                          onSelectAndNavigateToSchedule(cls.name);
                          onClose();
                        }}
                        className="text-xs font-bold text-[#0077c8] hover:text-[#005a96] hover:underline flex items-center space-x-1"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>Ver Horario</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pie de modal */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-800 hover:bg-gray-900 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* Modal Secundario: Formulario Añadir / Editar Aula */}
      {formMode && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-60 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-200">
            <div className="bg-[#1e3a8a] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-emerald-600 rounded-lg">
                  {formMode === 'create' ? <Plus className="w-4 h-4 text-white" /> : <Pencil className="w-4 h-4 text-white" />}
                </div>
                <h4 className="font-bold text-sm">
                  {formMode === 'create' ? 'Añadir Nueva Aula o Laboratorio' : `Editar ${editingClassroom?.name}`}
                </h4>
              </div>
              <button
                onClick={() => setFormMode(null)}
                className="text-blue-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-5 space-y-4 text-xs text-gray-700">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Tipo de Espacio */}
              <div className="space-y-1.5">
                <label className="block font-bold text-gray-700 uppercase tracking-wide text-[10px]">
                  Tipo de Espacio <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTypeChange('Aula Teórica')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                      type === 'Aula Teórica'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Aula Teórica</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTypeChange('Laboratorio')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                      type === 'Laboratorio'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                        : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Laboratorio</span>
                  </button>
                </div>
              </div>

              {/* Código y Nombre */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-gray-700 uppercase tracking-wide text-[10px]">
                    Número / Código <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => handleCodeChange(e.target.value)}
                    placeholder="ej. 125, 204..."
                    className="w-full h-9 px-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-600 font-mono font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-gray-700 uppercase tracking-wide text-[10px]">
                    Nombre Visible <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ej. Aula 125..."
                    className="w-full h-9 px-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-600 font-semibold text-gray-900"
                  />
                </div>
              </div>

              {/* Edificio */}
              <div className="space-y-1">
                <label className="block font-bold text-gray-700 uppercase tracking-wide text-[10px]">
                  Edificio / Ubicación <span className="text-red-500">*</span>
                </label>
                <select
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-600 font-medium text-gray-900"
                >
                  {BUILDING_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                {building === 'Otro (Personalizado)' && (
                  <input
                    type="text"
                    required
                    value={customBuilding}
                    onChange={(e) => setCustomBuilding(e.target.value)}
                    placeholder="Escribe el nombre del edificio..."
                    className="w-full mt-2 h-9 px-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-600"
                  />
                )}
              </div>

              {/* Capacidad */}
              <div className="space-y-1">
                <label className="block font-bold text-gray-700 uppercase tracking-wide text-[10px]">
                  Capacidad de Alumnos
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="5"
                    max="150"
                    value={capacity}
                    onChange={(e) => setCapacity(parseInt(e.target.value, 10) || 0)}
                    className="w-24 h-9 px-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-600 font-bold"
                  />
                  <span className="text-gray-500 text-xs">estudiantes sentados</span>
                </div>
              </div>

              {/* Equipamiento disponible */}
              <div className="pt-2 border-t border-gray-100 space-y-2">
                <span className="block font-bold text-gray-700 uppercase tracking-wide text-[10px]">
                  Equipamiento y Características
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center space-x-2 p-2 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-white transition-colors">
                    <input
                      type="checkbox"
                      checked={hasProjector}
                      onChange={(e) => setHasProjector(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                    />
                    <span className="font-semibold text-gray-800 text-[11px] flex items-center space-x-1.5">
                      <Monitor className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Proyector / Cañón</span>
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 p-2 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-white transition-colors">
                    <input
                      type="checkbox"
                      checked={hasAirConditioning}
                      onChange={(e) => setHasAirConditioning(e.target.checked)}
                      className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 border-gray-300"
                    />
                    <span className="font-semibold text-gray-800 text-[11px] flex items-center space-x-1.5">
                      <Wind className="w-3.5 h-3.5 text-sky-600" />
                      <span>Clima / Aire Acond.</span>
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 p-2 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-white transition-colors">
                    <input
                      type="checkbox"
                      checked={hasScreens}
                      onChange={(e) => setHasScreens(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
                    />
                    <span className="font-semibold text-gray-800 text-[11px] flex items-center space-x-1.5">
                      <Tv className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Pantallas</span>
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 p-2 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-white transition-colors">
                    <input
                      type="checkbox"
                      checked={hasTables}
                      onChange={(e) => setHasTables(e.target.checked)}
                      className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                    />
                    <span className="font-semibold text-gray-800 text-[11px] flex items-center space-x-1.5">
                      <Table className="w-3.5 h-3.5 text-amber-600" />
                      <span>Mesas</span>
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 p-2 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-white transition-colors">
                    <input
                      type="checkbox"
                      checked={hasDeskChairs}
                      onChange={(e) => setHasDeskChairs(e.target.checked)}
                      className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500 border-gray-300"
                    />
                    <span className="font-semibold text-gray-800 text-[11px] flex items-center space-x-1.5">
                      <Armchair className="w-3.5 h-3.5 text-teal-600" />
                      <span>Mesa-bancos</span>
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 p-2 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-white transition-colors">
                    <input
                      type="checkbox"
                      checked={hasChairs}
                      onChange={(e) => setHasChairs(e.target.checked)}
                      className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500 border-gray-300"
                    />
                    <span className="font-semibold text-gray-800 text-[11px] flex items-center space-x-1.5">
                      <Armchair className="w-3.5 h-3.5 text-purple-600" />
                      <span>Sillas</span>
                    </span>
                  </label>
                </div>
              </div>

              {/* Acciones del formulario */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setFormMode(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
                >
                  {formMode === 'create' ? 'Guardar Aula' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmación de Eliminación */}
      {deletingClassroom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-60 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-red-200 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-red-100 text-red-600 rounded-xl shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 text-sm">¿Eliminar {deletingClassroom.name}?</h4>
                <p className="text-[11px] text-gray-500">{deletingClassroom.building}</p>
              </div>
            </div>

            <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-800 space-y-1">
              <p className="font-bold">Esta acción removerá el espacio del sistema:</p>
              {(() => {
                const { classCount, resCount } = getUsageStats(deletingClassroom.name);
                return (
                  <p className="text-[11px]">
                    Actualmente cuenta con <strong>{classCount} clases oficiales</strong> y{' '}
                    <strong>{resCount} apartados</strong> registrados en este espacio.
                  </p>
                );
              })()}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingClassroom(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                Sí, Eliminar Aula
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
