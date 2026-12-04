import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { ReservationForm } from './components/ReservationForm';
import { AvailabilityGrid } from './components/AvailabilityGrid';
import { ClassroomSearch } from './components/ClassroomSearch';
import { HomeOverview } from './components/HomeOverview';
import { ExcelUploadModal } from './components/ExcelUploadModal';
import { ReservationsListModal } from './components/ReservationsListModal';
import { ClassroomManagerModal } from './components/ClassroomManagerModal';
import { PdfExportModal } from './components/PdfExportModal';
import { LoginScreen } from './components/LoginScreen';
import { CamouflagedAdminButton } from './components/CamouflagedAdminButton';
import { AdminAccessModal } from './components/AdminAccessModal';
import { 
  INITIAL_CLASSROOMS, 
  INITIAL_OFFICIAL_CLASSES, 
  INITIAL_RESERVATIONS, 
  INITIAL_METADATA 
} from './data/mockData';
import { 
  ClassroomInfo, 
  OfficialClass, 
  ClassroomReservation, 
  CatalogMetadata, 
  DayOfWeek,
  DEFAULT_TECHNICIANS
} from './types';
import { toDatetimeLocalValue, mergeAndDeduplicateClasses, sortClassroomsNaturally } from './utils/scheduleUtils';
import { isExcludedLab201or202 } from './utils/excelParser';

/**
 * Validador estricto para asegurar que ninguna clase perteneciente a los laboratorios
 * LG201, LG202, LG0201, LG0202 (o variantes LGO/LAB) sea asignada o visualizada en Aula 201 o Aula 202.
 */
export function isClassFromExcludedLab201or202(c: OfficialClass): boolean {
  // 1. Si el registro guardó el ID original del aula y coincide con los laboratorios excluidos
  if (c.rawRoomId && isExcludedLab201or202(c.rawRoomId)) {
    return true;
  }

  // 2. Si la clase está catalogada como Aula 201 o Aula 202
  const clsLower = (c.classroom || '').toLowerCase().trim();
  if (clsLower === 'aula 201' || clsLower === 'aula 202' || clsLower === '201' || clsLower === '202') {
    // Si tiene rawRoomId y NO es explícitamente AGO / AG0 / AG / AULA, es del laboratorio LG y debe ser purgada
    if (c.rawRoomId && !/(?:AGO|AG0|AG|AULA)[-_ ]*0*20[12]/i.test(c.rawRoomId)) {
      return true;
    }
    // Si no tiene rawRoomId pero proviene de importaciones de archivo Excel en el laboratorio
    if (!c.rawRoomId && c.id && c.id.startsWith('imported-')) {
      return true;
    }
  }

  return false;
}

/**
 * Remapea automáticamente cualquier registro institucional cuyo origen sea LG0811
 * (o códigos variantes de 811) para que pertenezca al Laboratorio 600.
 */
export function remapOfficialClasses(classes: OfficialClass[]): OfficialClass[] {
  return classes.map((c) => {
    const rawMatch = c.rawRoomId && /(?:LG|LGO|LAB)?[-_ ]*0*811/i.test(c.rawRoomId);
    const nameMatch = c.classroom && /(?:aula|laboratorio)?[-_ ]*0*811/i.test(c.classroom);
    if (rawMatch || nameMatch) {
      return {
        ...c,
        classroom: 'Laboratorio 600',
      };
    }
    const isCum = (c.rawRoomId && /(?:AG[-_ ]*)?CUM/i.test(c.rawRoomId)) || (c.classroom && /^(?:Aula\s+)?CUM$/i.test(c.classroom.trim()));
    if (isCum) {
      return {
        ...c,
        classroom: 'CUM',
      };
    }
    return c;
  });
}

export default function App() {
  // Técnicos Audiovisuales registrados (con persistencia en localStorage)
  const [technicians, setTechnicians] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('audiovisual_technicians_v1');
      if (saved) return JSON.parse(saved);
      return DEFAULT_TECHNICIANS;
    } catch {
      return DEFAULT_TECHNICIANS;
    }
  });

  // Estado de autenticación general (Usuario: TecnicoAudiovisual, Contraseña: Ravlab2026)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('app_auth_session') === 'true';
    } catch {
      return false;
    }
  });

  // Estado de modo administrador (Clave: Otorrinolaringologo2026)
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('app_admin_session') === 'true';
    } catch {
      return false;
    }
  });

  // Modal de Administrador (para introducir clave o gestionar accesos exclusivos)
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Navigation view: 'home' | 'reservation' | 'schedule' | 'search'
  const [currentView, setCurrentView] = useState<'home' | 'reservation' | 'schedule' | 'search'>('home');

  // Currently selected classroom (Default: Aula 1215 from sample JSON)
  const [selectedClassroom, setSelectedClassroom] = useState<string>('Aula 1215');

  // Prefilled dates when booking from search or grid
  const [prefilledStart, setPrefilledStart] = useState<string | undefined>(undefined);
  const [prefilledEnd, setPrefilledEnd] = useState<string | undefined>(undefined);

  // Classrooms (persisted in localStorage with default fallback)
  const [classrooms, setClassrooms] = useState<ClassroomInfo[]>(() => {
    try {
      const saved = localStorage.getItem('classrooms_list_v2');
      if (saved) {
        const parsed: ClassroomInfo[] = JSON.parse(saved);
        if (!parsed.some(c => c.name.toLowerCase() === 'cum' || c.code.toLowerCase() === 'cum')) {
          const cumCls = INITIAL_CLASSROOMS.find(c => c.code === 'CUM');
          if (cumCls) parsed.push(cumCls);
        }
        return sortClassroomsNaturally(parsed);
      }
      return sortClassroomsNaturally(INITIAL_CLASSROOMS);
    } catch {
      return sortClassroomsNaturally(INITIAL_CLASSROOMS);
    }
  });

  // Official Classes from Excel Catalog (persisted in localStorage with strict LG0202 exclusion and LG0811 -> Lab 600 mapping)
  const [officialClasses, setOfficialClasses] = useState<OfficialClass[]>(() => {
    try {
      const saved = 
        localStorage.getItem('official_classes_catalog_v6') ||
        localStorage.getItem('official_classes_catalog_v5') ||
        localStorage.getItem('official_classes_catalog_v4') ||
        localStorage.getItem('official_classes_catalog_v3');
      if (saved) {
        const parsed: OfficialClass[] = JSON.parse(saved);
        const remapped = remapOfficialClasses(parsed);
        const filtered = remapped.filter((c) => !isClassFromExcludedLab201or202(c));
        const deduplicated = mergeAndDeduplicateClasses(filtered);
        try {
          localStorage.setItem('official_classes_catalog_v6', JSON.stringify(deduplicated));
          localStorage.removeItem('official_classes_catalog_v5');
          localStorage.removeItem('official_classes_catalog_v4');
          localStorage.removeItem('official_classes_catalog_v3');
        } catch {
          // ignore
        }
        return deduplicated;
      }
      return INITIAL_OFFICIAL_CLASSES;
    } catch {
      return INITIAL_OFFICIAL_CLASSES;
    }
  });

  // Independent Reservations (persisted in localStorage, sorted by date descending)
  const [reservations, setReservations] = useState<ClassroomReservation[]>(() => {
    try {
      const saved = localStorage.getItem('classroom_reservations_data');
      if (saved) {
        const parsed: ClassroomReservation[] = JSON.parse(saved);
        return [...parsed].sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());
      }
      return [...INITIAL_RESERVATIONS].sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());
    } catch {
      return [...INITIAL_RESERVATIONS].sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());
    }
  });

  // Catalog Metadata
  const [catalogMetadata, setCatalogMetadata] = useState<CatalogMetadata>(() => {
    try {
      const saved = localStorage.getItem('catalog_metadata_info');
      return saved ? JSON.parse(saved) : INITIAL_METADATA;
    } catch {
      return INITIAL_METADATA;
    }
  });

  // Modals state
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isReservationsModalOpen, setIsReservationsModalOpen] = useState(false);
  const [isClassroomManagerOpen, setIsClassroomManagerOpen] = useState(false);
  const [isPdfExportModalOpen, setIsPdfExportModalOpen] = useState(false);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('classrooms_list_v2', JSON.stringify(classrooms));
    } catch (e) {
      console.error('Error saving classrooms list:', e);
    }
  }, [classrooms]);

  useEffect(() => {
    try {
      localStorage.setItem('official_classes_catalog_v6', JSON.stringify(officialClasses));
      localStorage.removeItem('official_classes_catalog_v5');
    } catch (e) {
      console.error('Error saving official classes:', e);
    }
  }, [officialClasses]);

  useEffect(() => {
    try {
      localStorage.setItem('classroom_reservations_data', JSON.stringify(reservations));
    } catch (e) {
      console.error('Error saving reservations:', e);
    }
  }, [reservations]);

  useEffect(() => {
    try {
      localStorage.setItem('catalog_metadata_info', JSON.stringify(catalogMetadata));
    } catch (e) {
      console.error('Error saving metadata:', e);
    }
  }, [catalogMetadata]);

  useEffect(() => {
    try {
      localStorage.setItem('audiovisual_technicians_v1', JSON.stringify(technicians));
    } catch (e) {
      console.error('Error saving technicians:', e);
    }
  }, [technicians]);

  // Handlers para Alta y Baja de Técnicos Audiovisuales
  const handleAddTechnician = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (technicians.some((t) => t.toLowerCase() === trimmed.toLowerCase())) return;
    setTechnicians((prev) => [...prev, trimmed]);
  };

  const handleDeleteTechnician = (name: string) => {
    setTechnicians((prev) => prev.filter((t) => t !== name));
  };

  const handleResetTechnicians = () => {
    setTechnicians(DEFAULT_TECHNICIANS);
    localStorage.removeItem('audiovisual_technicians_v1');
  };

  // Handler: Add new classroom or laboratory (organized in natural order 111, 112, 113, 114...)
  const handleAddClassroom = (newCls: ClassroomInfo) => {
    setClassrooms((prev) => sortClassroomsNaturally([...prev, newCls]));
  };

  // Handler: Edit existing classroom or laboratory
  const handleEditClassroom = (updatedCls: ClassroomInfo, oldName?: string) => {
    setClassrooms((prev) =>
      sortClassroomsNaturally(prev.map((cls) => (cls.id === updatedCls.id ? updatedCls : cls)))
    );

    // If the classroom name changed, update all official classes and reservations referencing the old name
    if (oldName && oldName.toLowerCase() !== updatedCls.name.toLowerCase()) {
      setOfficialClasses((prev) =>
        prev.map((c) =>
          c.classroom.toLowerCase() === oldName.toLowerCase()
            ? { ...c, classroom: updatedCls.name }
            : c
        )
      );

      setReservations((prev) =>
        prev.map((r) =>
          r.classroom.toLowerCase() === oldName.toLowerCase()
            ? { ...r, classroom: updatedCls.name }
            : r
        )
      );

      if (selectedClassroom.toLowerCase() === oldName.toLowerCase()) {
        setSelectedClassroom(updatedCls.name);
      }
    }
  };

  // Handler: Delete classroom or laboratory
  const handleDeleteClassroom = (classroomId: string) => {
    const toDelete = classrooms.find((c) => c.id === classroomId);
    const remaining = classrooms.filter((c) => c.id !== classroomId);
    setClassrooms(remaining);

    if (toDelete && selectedClassroom.toLowerCase() === toDelete.name.toLowerCase()) {
      if (remaining.length > 0) {
        setSelectedClassroom(remaining[0].name);
      }
    }
  };

  // Handler: Reset classrooms to default list
  const handleResetClassrooms = () => {
    setClassrooms(sortClassroomsNaturally(INITIAL_CLASSROOMS));
    localStorage.removeItem('classrooms_list_v2');
  };

  // Handler: Add new independent reservation (ordered by date descending)
  const handleAddReservation = (newRes: ClassroomReservation) => {
    setReservations((prev) => {
      const updated = [newRes, ...prev];
      return updated.sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());
    });
  };

  // Handler: Delete / Cancel reservation
  const handleDeleteReservation = (id: string) => {
    setReservations((prev) => prev.filter((r) => r.id !== id));
  };

  // Handler: Update official classes catalogue from uploaded Excel
  const handleUpdateClassesFromExcel = (
    newClasses: OfficialClass[],
    newMeta: CatalogMetadata
  ) => {
    // Guardar catálogo anterior antes de reemplazarlo para comparativas
    try {
      localStorage.setItem('previous_official_classes_catalog', JSON.stringify(officialClasses));
    } catch {
      // ignore
    }
    const remapped = remapOfficialClasses(newClasses);
    const filtered = remapped.filter((c) => !isClassFromExcludedLab201or202(c));
    const sanitized = mergeAndDeduplicateClasses(filtered);
    setOfficialClasses(sanitized);
    setCatalogMetadata(newMeta);
  };

  // Handler: Reset to default demo data
  const handleResetToDemo = () => {
    setOfficialClasses(INITIAL_OFFICIAL_CLASSES);
    setCatalogMetadata(INITIAL_METADATA);
    localStorage.removeItem('official_classes_catalog_v6');
    localStorage.removeItem('official_classes_catalog_v5');
    localStorage.removeItem('official_classes_catalog_v4');
    localStorage.removeItem('official_classes_catalog_v3');
    localStorage.removeItem('official_classes_catalog');
    localStorage.removeItem('catalog_metadata_info');
  };

  // Helper: Calculate next calendar date for a given day of week
  const getNextDateForDay = (day: DayOfWeek, time24: string): string => {
    const dayMap: Record<DayOfWeek, number> = {
      Lunes: 1,
      Martes: 2,
      Miércoles: 3,
      Jueves: 4,
      Viernes: 5,
      Sábado: 6,
    };
    const targetDay = dayMap[day];
    const now = new Date();
    const currentDay = now.getDay();
    let diff = targetDay - currentDay;
    if (diff <= 0) diff += 7;

    const targetDate = new Date();
    targetDate.setDate(now.getDate() + diff);

    const [h, m] = time24.split(':').map(Number);
    targetDate.setHours(h || 9, m || 0, 0, 0);

    return toDatetimeLocalValue(targetDate);
  };

  // Handler: Select available classroom from Search and navigate to Reservation
  const handleSelectAndBookFromSearch = (
    classroomName: string,
    day: DayOfWeek,
    startTime: string,
    endTime: string
  ) => {
    setSelectedClassroom(classroomName);
    const startStr = getNextDateForDay(day, startTime);
    const endStr = getNextDateForDay(day, endTime);
    setPrefilledStart(startStr);
    setPrefilledEnd(endStr);
    setCurrentView('reservation');
  };

  // Handler: Click-to-book slot from availability grid
  const handleBookSlotFromGrid = (day: DayOfWeek, time24: string) => {
    const startStr = getNextDateForDay(day, time24);
    // 1 hour slot default
    const [h, m] = time24.split(':').map(Number);
    const endH = (h + 1).toString().padStart(2, '0');
    const endM = (m || 0).toString().padStart(2, '0');
    const endStr = getNextDateForDay(day, `${endH}:${endM}`);

    setPrefilledStart(startStr);
    setPrefilledEnd(endStr);
    setCurrentView('reservation');
  };

  // Handler: Login exitoso
  const handleLoginSuccess = (role: 'TecnicoAudiovisual') => {
    setIsAuthenticated(true);
    try {
      sessionStorage.setItem('app_auth_session', 'true');
    } catch (e) {
      console.error(e);
    }
  };

  // Handler: Cerrar sesión
  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsAdmin(false);
    setIsAdminModalOpen(false);
    try {
      sessionStorage.removeItem('app_auth_session');
      sessionStorage.removeItem('app_admin_session');
    } catch (e) {
      console.error(e);
    }
  };

  // Handler: Desbloquear Administrador con clave Otorrinolaringologo2026
  const handleUnlockAdmin = () => {
    setIsAdmin(true);
    try {
      sessionStorage.setItem('app_admin_session', 'true');
    } catch (e) {
      console.error(e);
    }
  };

  // Handler: Salir de Modo Administrador
  const handleLockAdmin = () => {
    setIsAdmin(false);
    try {
      sessionStorage.removeItem('app_admin_session');
    } catch (e) {
      console.error(e);
    }
  };

  // 1. Si no está autenticado, la primera ventana es el Login obligatorio
  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#f3f6fa] flex flex-col font-sans text-gray-900 antialiased selection:bg-[#0077c8] selection:text-white">
      {/* 1. Barra de Navegación (Navbar) */}
      <Navbar
        currentView={currentView}
        onNavigate={(view) => setCurrentView(view)}
        onOpenExcelModal={() => setIsExcelModalOpen(true)}
        onOpenReservationsModal={() => setIsReservationsModalOpen(true)}
        onOpenClassroomManager={() => setIsClassroomManagerOpen(true)}
        onOpenPdfExport={() => setIsPdfExportModalOpen(true)}
        catalogMetadata={catalogMetadata}
        reservationsCount={reservations.length}
        isAdmin={isAdmin}
        onLogout={handleLogout}
        userRole="TecnicoAudiovisual"
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
      />

      {/* Contenedor Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {/* Vista Inicio: Catálogo de aulas y accesos */}
        {currentView === 'home' && (
          <HomeOverview
            classrooms={classrooms}
            selectedClassroom={selectedClassroom}
            onSelectClassroom={(name) => setSelectedClassroom(name)}
            onNavigate={(view) => setCurrentView(view)}
            onOpenExcelModal={() => setIsExcelModalOpen(true)}
            onOpenReservationsModal={() => setIsReservationsModalOpen(true)}
            onOpenClassroomManager={() => setIsClassroomManagerOpen(true)}
            onOpenPdfExport={() => setIsPdfExportModalOpen(true)}
            catalogMetadata={catalogMetadata}
            officialClassesCount={officialClasses.length}
            reservationsCount={reservations.length}
            isAdmin={isAdmin}
          />
        )}

        {/* Vista: Búsqueda de Aulas Disponibles por Día y Horario */}
        {currentView === 'search' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentView('home')}
                className="text-xs font-bold text-[#0077c8] hover:text-[#005a96] flex items-center space-x-1"
              >
                <span>← Volver al Inicio</span>
              </button>
              <div className="flex items-center space-x-2">
                {isAdmin && (
                  <button
                    onClick={() => setIsClassroomManagerOpen(true)}
                    className="text-xs font-bold text-gray-700 bg-white border border-gray-300 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-gray-50"
                  >
                    ⚙️ Gestionar Aulas
                  </button>
                )}
                <button
                  onClick={() => setCurrentView('reservation')}
                  className="text-xs font-bold text-[#0077c8] bg-white border border-blue-200 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-blue-50"
                >
                  Ir al Formulario de Apartado →
                </button>
              </div>
            </div>

            <ClassroomSearch
              classrooms={classrooms}
              officialClasses={officialClasses}
              reservations={reservations}
              onSelectAndBook={handleSelectAndBookFromSearch}
              onViewSchedule={(classroomName) => {
                setSelectedClassroom(classroomName);
                setCurrentView('schedule');
              }}
            />
          </div>
        )}

        {/* 2. Pantalla de Formulario (Reserva de aulas) */}
        {currentView === 'reservation' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentView('home')}
                className="text-xs font-bold text-[#0077c8] hover:text-[#005a96] flex items-center space-x-1"
              >
                <span>← Volver al Inicio</span>
              </button>
              <div className="flex items-center space-x-2">
                {isAdmin && (
                  <button
                    onClick={() => setIsClassroomManagerOpen(true)}
                    className="text-xs font-bold text-gray-700 bg-white border border-gray-300 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-gray-50"
                  >
                    ⚙️ Gestionar Aulas
                  </button>
                )}
                <button
                  onClick={() => setCurrentView('search')}
                  className="text-xs font-bold text-[#0077c8] bg-white border border-blue-200 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-blue-50"
                >
                  🔍 Buscar Aulas Libres
                </button>
                <button
                  onClick={() => setCurrentView('schedule')}
                  className="text-xs font-bold text-[#0077c8] bg-white border border-blue-200 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-blue-50"
                >
                  Ver Cuadrícula de {selectedClassroom} →
                </button>
              </div>
            </div>

            <ReservationForm
              classrooms={classrooms}
              selectedClassroom={selectedClassroom}
              onSelectClassroom={(name) => setSelectedClassroom(name)}
              officialClasses={officialClasses}
              reservations={reservations}
              onAddReservation={handleAddReservation}
              onViewSchedule={(name) => {
                setSelectedClassroom(name);
                setCurrentView('schedule');
              }}
              onCancel={() => setCurrentView('home')}
              initialStartDateTime={prefilledStart}
              initialEndDateTime={prefilledEnd}
              onSearchOtherRooms={() => setCurrentView('search')}
              technicians={technicians}
            />
          </div>
        )}

        {/* 3. Pantalla de Disponibilidad (Cuadrícula de Horarios) */}
        {currentView === 'schedule' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentView('home')}
                className="text-xs font-bold text-[#0077c8] hover:text-[#005a96] flex items-center space-x-1"
              >
                <span>← Volver al Inicio</span>
              </button>
              <div className="flex items-center space-x-2">
                {isAdmin && (
                  <button
                    onClick={() => setIsClassroomManagerOpen(true)}
                    className="text-xs font-bold text-gray-700 bg-white border border-gray-300 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-gray-50"
                  >
                    ⚙️ Gestionar Aulas
                  </button>
                )}
                <button
                  onClick={() => setCurrentView('search')}
                  className="text-xs font-bold text-[#0077c8] bg-white border border-blue-200 px-3.5 py-1.5 rounded-xl shadow-2xs hover:bg-blue-50"
                >
                  🔍 Buscar Disponibilidad
                </button>
                <button
                  onClick={() => setCurrentView('reservation')}
                  className="text-xs font-bold text-white bg-[#0077c8] hover:bg-[#005a96] px-4 py-2 rounded-xl shadow-xs transition-colors"
                >
                  + Apartar {selectedClassroom}
                </button>
              </div>
            </div>

            <AvailabilityGrid
              classroomName={selectedClassroom}
              classrooms={classrooms}
              onSelectClassroom={(name) => setSelectedClassroom(name)}
              officialClasses={officialClasses}
              reservations={reservations}
              onBookSlot={handleBookSlotFromGrid}
              onOpenClassroomManager={isAdmin ? () => setIsClassroomManagerOpen(true) : undefined}
              onOpenPdfExport={() => setIsPdfExportModalOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 mt-12 text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-gray-800">
              Sistema de Apartado y Disponibilidad de Aulas
            </span>
            <span>•</span>
            <span>Gestión Académica</span>
          </div>
          <div className="flex items-center space-x-4 text-gray-500">
            <span>Catálogo: {catalogMetadata.fileName}</span>
            {isAdmin ? (
              <>
                <span>•</span>
                <button
                  onClick={() => setIsClassroomManagerOpen(true)}
                  className="text-[#0077c8] hover:underline font-bold"
                >
                  Gestionar Aulas ({classrooms.length})
                </button>
                <span>•</span>
                <button
                  onClick={() => setIsExcelModalOpen(true)}
                  className="text-[#0077c8] hover:underline font-bold"
                >
                  Actualizar Excel
                </button>
              </>
            ) : (
              <span>• Sesión: Técnico Audiovisual</span>
            )}
          </div>
        </div>
      </footer>

      {/* Botón camuflajeado de Administrador en la esquina inferior derecha */}
      <CamouflagedAdminButton
        onClick={() => setIsAdminModalOpen(true)}
        isAdmin={isAdmin}
      />

      {/* Modal de Acceso y Control de Administrador (clave: Otorrinolaringologo2026) */}
      <AdminAccessModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        isAdmin={isAdmin}
        onUnlockAdmin={handleUnlockAdmin}
        onLockAdmin={handleLockAdmin}
        onOpenClassroomManager={() => setIsClassroomManagerOpen(true)}
        onOpenExcelModal={() => setIsExcelModalOpen(true)}
        classroomsCount={classrooms.length}
        officialClassesCount={officialClasses.length}
        technicians={technicians}
        onAddTechnician={handleAddTechnician}
        onDeleteTechnician={handleDeleteTechnician}
        onResetTechnicians={handleResetTechnicians}
      />

      {/* Modal para actualizar catálogo Excel de clases con comparativa en tiempo real */}
      <ExcelUploadModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        currentMetadata={catalogMetadata}
        currentClassesCount={officialClasses.length}
        currentClasses={officialClasses}
        classrooms={classrooms}
        onUpdateClasses={handleUpdateClassesFromExcel}
        onResetToDemo={handleResetToDemo}
      />

      {/* Modal para ver lista de reservas independientes */}
      <ReservationsListModal
        isOpen={isReservationsModalOpen}
        onClose={() => setIsReservationsModalOpen(false)}
        reservations={reservations}
        onDeleteReservation={handleDeleteReservation}
        onNewReservation={() => setCurrentView('reservation')}
      />

      {/* Modal para gestionar aulas y laboratorios (añadir, editar, eliminar) */}
      <ClassroomManagerModal
        isOpen={isClassroomManagerOpen}
        onClose={() => setIsClassroomManagerOpen(false)}
        classrooms={classrooms}
        officialClasses={officialClasses}
        reservations={reservations}
        onAddClassroom={handleAddClassroom}
        onEditClassroom={handleEditClassroom}
        onDeleteClassroom={handleDeleteClassroom}
        onResetToDefaults={handleResetClassrooms}
        onSelectAndNavigateToSchedule={(name) => {
          setSelectedClassroom(name);
          setCurrentView('schedule');
        }}
      />

      {/* Modal para exportación en PDF de horarios por edificio */}
      <PdfExportModal
        isOpen={isPdfExportModalOpen}
        onClose={() => setIsPdfExportModalOpen(false)}
        classrooms={classrooms}
        officialClasses={officialClasses}
        reservations={reservations}
        catalogFileName={catalogMetadata.fileName}
      />
    </div>
  );
}
