import React, { useState, useRef, useEffect } from 'react';
import { 
  Building2, 
  ChevronDown, 
  Calendar, 
  PlusCircle, 
  FileSpreadsheet, 
  BookmarkCheck, 
  Menu, 
  X,
  Search,
  Sliders,
  LogOut,
  User,
  ShieldCheck,
  FileDown
} from 'lucide-react';
import { CatalogMetadata } from '../types';

interface NavbarProps {
  currentView: 'home' | 'reservation' | 'schedule' | 'search';
  onNavigate: (view: 'home' | 'reservation' | 'schedule' | 'search') => void;
  onOpenExcelModal: () => void;
  onOpenReservationsModal: () => void;
  onOpenClassroomManager: () => void;
  onOpenPdfExport?: () => void;
  catalogMetadata: CatalogMetadata;
  reservationsCount: number;
  isAdmin?: boolean;
  onLogout?: () => void;
  userRole?: string;
  onOpenAdminModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenExcelModal,
  onOpenReservationsModal,
  onOpenClassroomManager,
  onOpenPdfExport,
  catalogMetadata,
  reservationsCount,
  isAdmin = false,
  onLogout,
  userRole = 'TecnicoAudiovisual',
  onOpenAdminModal,
}) => {
  const [apartadoOpen, setApartadoOpen] = useState(false);
  const [horariosOpen, setHorariosOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const apartadoRef = useRef<HTMLDivElement>(null);
  const horariosRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (apartadoRef.current && !apartadoRef.current.contains(event.target as Node)) {
        setApartadoOpen(false);
      }
      if (horariosRef.current && !horariosRef.current.contains(event.target as Node)) {
        setHorariosOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="bg-[#0077c8] text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand / Logo con tipografía limpia del sistema */}
          <div 
            className="flex items-center space-x-3 cursor-pointer select-none" 
            onClick={() => onNavigate('home')}
          >
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shadow-inner">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight block leading-tight text-white">
                Gestión de Aulas
              </span>
              <span className="text-[11px] text-blue-100 block font-normal tracking-wide">
                Préstamo y Disponibilidad Horaria
              </span>
            </div>
          </div>

          {/* Menú Principal */}
          <nav className="hidden md:flex items-center space-x-1.5">
            {/* Opción 1: Inicio */}
            <button
              onClick={() => {
                onNavigate('home');
                setApartadoOpen(false);
                setHorariosOpen(false);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                currentView === 'home'
                  ? 'bg-[#005a96] text-white shadow-xs'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              Inicio
            </button>

            {/* Opción 2: Apartado de aulas (con icono de desplegable) */}
            <div className="relative" ref={apartadoRef}>
              <button
                type="button"
                onClick={() => {
                  setApartadoOpen(!apartadoOpen);
                  setHorariosOpen(false);
                }}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  currentView === 'reservation' || apartadoOpen
                    ? 'bg-[#005a96] text-white shadow-xs'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
                aria-expanded={apartadoOpen}
              >
                <span>Apartado de aulas</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${apartadoOpen ? 'rotate-180' : ''}`} />
              </button>

              {apartadoOpen && (
                <div className="absolute left-0 mt-2 w-64 rounded-xl shadow-xl bg-white text-gray-800 ring-1 ring-black/10 py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-3.5 py-1.5 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Gestión de Préstamos
                  </div>
                  <button
                    onClick={() => {
                      onNavigate('reservation');
                      setApartadoOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center space-x-2.5 text-gray-700 hover:text-[#0077c8] transition-colors"
                  >
                    <PlusCircle className="w-4 h-4 text-[#0077c8]" />
                    <div>
                      <span className="font-bold block text-sm">Nueva Reserva de Aula</span>
                      <span className="text-[11px] text-gray-500">Formulario oficial de apartado</span>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('search');
                      setApartadoOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center space-x-2.5 text-gray-700 hover:text-[#0077c8] transition-colors"
                  >
                    <Search className="w-4 h-4 text-[#0077c8]" />
                    <div>
                      <span className="font-bold block text-sm">Buscar Aulas Disponibles</span>
                      <span className="text-[11px] text-gray-500">Filtrar por día y horario</span>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onOpenReservationsModal();
                      setApartadoOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center justify-between text-gray-700 hover:text-[#0077c8] transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <BookmarkCheck className="w-4 h-4 text-emerald-600" />
                      <div>
                        <span className="font-bold block text-sm">Apartados Registrados</span>
                        <span className="text-[11px] text-gray-500">Historial de reservas</span>
                      </div>
                    </div>
                    {reservationsCount > 0 && (
                      <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800">
                        {reservationsCount}
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Opción 3: Horarios de aulas (con icono de desplegable) */}
            <div className="relative" ref={horariosRef}>
              <button
                type="button"
                onClick={() => {
                  setHorariosOpen(!horariosOpen);
                  setApartadoOpen(false);
                }}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  currentView === 'schedule' || horariosOpen
                    ? 'bg-[#005a96] text-white shadow-xs'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
                aria-expanded={horariosOpen}
              >
                <span>Horarios de aulas</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${horariosOpen ? 'rotate-180' : ''}`} />
              </button>

              {horariosOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-xl shadow-xl bg-white text-gray-800 ring-1 ring-black/10 py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-3.5 py-1.5 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Disponibilidad Semanal
                  </div>
                  <button
                    onClick={() => {
                      onNavigate('schedule');
                      setHorariosOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center space-x-2.5 text-gray-700 hover:text-[#0077c8] transition-colors"
                  >
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    <div>
                      <span className="font-bold block text-sm">Cuadrícula Semanal</span>
                      <span className="text-[11px] text-gray-500">Lunes a Viernes (07:00 am - 07:00 pm)</span>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('search');
                      setHorariosOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center space-x-2.5 text-gray-700 hover:text-[#0077c8] transition-colors"
                  >
                    <Search className="w-4 h-4 text-[#0077c8]" />
                    <div>
                      <span className="font-bold block text-sm">Buscar Aulas Disponibles</span>
                      <span className="text-[11px] text-gray-500">Por día y horario específico</span>
                    </div>
                  </button>

                  {/* Exportar PDF por Edificio */}
                  {onOpenPdfExport && (
                    <button
                      onClick={() => {
                        onOpenPdfExport();
                        setHorariosOpen(false);
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center space-x-2.5 text-gray-700 hover:text-[#0077c8] transition-colors border-t border-gray-100"
                    >
                      <FileDown className="w-4 h-4 text-[#0077c8]" />
                      <div>
                        <span className="font-bold block text-sm">Exportar PDF por Edificio</span>
                        <span className="text-[11px] text-gray-500">Horarios oficiales de aulas (Lunes a Sábado)</span>
                      </div>
                    </button>
                  )}
                  {/* Opciones exclusivas de Administrador */}
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => {
                          onOpenClassroomManager();
                          setHorariosOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs hover:bg-blue-50 flex items-center space-x-2.5 text-gray-700 hover:text-[#0077c8] transition-colors border-t border-gray-100"
                      >
                        <Sliders className="w-4 h-4 text-blue-600" />
                        <div>
                          <span className="font-bold block text-sm">Gestionar Aulas y Labs (Admin)</span>
                          <span className="text-[11px] text-gray-500">Añadir, editar o eliminar aulas</span>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          onOpenExcelModal();
                          setHorariosOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 flex items-center space-x-2.5 text-gray-700 hover:text-emerald-900 transition-colors border-t border-gray-100"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="font-bold block text-sm">Actualizar Catálogo Excel (Admin)</span>
                          <span className="text-[11px] text-gray-500">Subir nuevo archivo de clases</span>
                        </div>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </nav>

          {/* Botones directos de acción y Perfil de Usuario */}
          <div className="hidden lg:flex items-center space-x-2.5">
            <button
              onClick={() => onNavigate('search')}
              title="Buscar aulas disponibles por día y horario"
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                currentView === 'search'
                  ? 'bg-white text-[#0077c8] font-bold shadow-xs'
                  : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Buscar Aulas</span>
            </button>

            {/* Acceso rápido a herramientas de Administrador solo si está autenticado como tal */}
            {isAdmin && (
              <>
                <button
                  onClick={onOpenClassroomManager}
                  title="Panel de Administrador: Gestionar aulas y laboratorios"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700/80 hover:bg-emerald-700 text-white border border-emerald-400/30 transition-all shadow-xs"
                >
                  <Sliders className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Gestionar Aulas</span>
                </button>
                <button
                  onClick={onOpenExcelModal}
                  title="Panel de Administrador: Cargar nuevo catálogo oficial de clases"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700/80 hover:bg-emerald-700 text-white border border-emerald-400/30 transition-all shadow-xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Catálogo Excel</span>
                </button>
              </>
            )}

            {/* Divisor */}
            <div className="h-6 w-px bg-white/20 mx-1" />

            {/* Badge de Usuario Activo */}
            <div className="flex items-center space-x-2 pl-1">
              <div className={`flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                isAdmin 
                  ? 'bg-emerald-950/40 border-emerald-400/40 text-emerald-100' 
                  : 'bg-white/10 border-white/15 text-white'
              }`}>
                {isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <User className="w-3.5 h-3.5 text-blue-200" />
                )}
                <div className="leading-tight text-left">
                  <span className="block font-bold text-[11px] truncate max-w-[130px]">
                    {isAdmin ? 'Administrador' : 'Técnico Audiovisual'}
                  </span>
                </div>
              </div>

              {/* Botón Cerrar Sesión */}
              {onLogout && (
                <button
                  onClick={onLogout}
                  title="Cerrar sesión actual"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/80 text-white hover:text-white border border-white/15 hover:border-red-400 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Menú móvil */}
          <div className="flex md:hidden items-center space-x-2">
            {onLogout && (
              <button
                onClick={onLogout}
                title="Cerrar sesión"
                className="p-1.5 rounded-lg bg-white/10 text-white"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-white hover:bg-white/10"
              aria-label="Menú principal"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil desplegable */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#005a96] border-t border-white/10 px-4 pt-3 pb-4 space-y-1.5 text-xs font-medium">
          <div className="px-3 py-2 rounded-lg bg-white/10 text-white flex items-center justify-between mb-2">
            <span className="font-bold">
              {isAdmin ? '🛡️ Administrador' : '👤 Técnico Audiovisual'}
            </span>
            <span className="text-[10px] text-blue-200">Sesión activa</span>
          </div>

          <button
            onClick={() => {
              onNavigate('home');
              setMobileMenuOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg ${
              currentView === 'home' ? 'bg-[#00406c] text-white font-bold' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Inicio
          </button>
          <button
            onClick={() => {
              onNavigate('reservation');
              setMobileMenuOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg ${
              currentView === 'reservation' ? 'bg-[#00406c] text-white font-bold' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Apartado de aulas
          </button>
          <button
            onClick={() => {
              onNavigate('schedule');
              setMobileMenuOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg ${
              currentView === 'schedule' ? 'bg-[#00406c] text-white font-bold' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Horarios de aulas
          </button>
          <button
            onClick={() => {
              onNavigate('search');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-lg text-blue-100 hover:bg-white/10 flex items-center space-x-2"
          >
            <Search className="w-4 h-4 text-blue-200" />
            <span>Buscar Aulas Disponibles</span>
          </button>

          {onOpenPdfExport && (
            <button
              onClick={() => {
                onOpenPdfExport();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded-lg text-blue-100 hover:bg-white/10 flex items-center space-x-2"
            >
              <FileDown className="w-4 h-4 text-blue-200" />
              <span>Exportar PDF por Edificio</span>
            </button>
          )}

          {/* Opciones móviles exclusivas de admin */}
          {isAdmin && (
            <>
              <button
                onClick={() => {
                  onOpenClassroomManager();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-emerald-200 hover:bg-white/10 flex items-center space-x-2"
              >
                <Sliders className="w-4 h-4 text-emerald-300" />
                <span>Gestionar Aulas y Labs (Admin)</span>
              </button>
              <button
                onClick={() => {
                  onOpenExcelModal();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-emerald-200 hover:bg-white/10 flex items-center space-x-2"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                <span>Actualizar Catálogo Excel (Admin)</span>
              </button>
            </>
          )}

          {onLogout && (
            <div className="pt-2 border-t border-white/10">
              <button
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center space-x-2 text-red-200 hover:text-white px-3 py-2 w-full text-left"
              >
                <LogOut className="w-4 h-4 text-red-300" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
