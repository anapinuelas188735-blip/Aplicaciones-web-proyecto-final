import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Eye, 
  EyeOff, 
  X, 
  Sliders, 
  FileSpreadsheet, 
  LogOut, 
  AlertCircle, 
  CheckCircle2, 
  KeyRound,
  Users,
  UserPlus,
  Trash2,
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  onUnlockAdmin: () => void;
  onLockAdmin: () => void;
  onOpenClassroomManager: () => void;
  onOpenExcelModal: () => void;
  classroomsCount: number;
  officialClassesCount: number;
  technicians: string[];
  onAddTechnician: (name: string) => void;
  onDeleteTechnician: (name: string) => void;
  onResetTechnicians: () => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  onUnlockAdmin,
  onLockAdmin,
  onOpenClassroomManager,
  onOpenExcelModal,
  classroomsCount,
  officialClassesCount,
  technicians,
  onAddTechnician,
  onDeleteTechnician,
  onResetTechnicians,
}) => {
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pestañas dentro del panel de administrador: 'tools' | 'technicians'
  const [activeAdminTab, setActiveAdminTab] = useState<'tools' | 'technicians'>('tools');

  // Estado para dar de alta nuevo técnico
  const [newTechnicianName, setNewTechnicianName] = useState('');
  const [techError, setTechError] = useState<string | null>(null);
  const [techSuccess, setTechSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleVerifyPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Contraseña requerida exactamente por el usuario: "Otorrinolaringologo2026"
    if (adminPassword === 'Otorrinolaringologo2026') {
      onUnlockAdmin();
      setAdminPassword('');
      setError(null);
    } else {
      setError('Clave de administrador incorrecta. Verifique la contraseña e intente nuevamente.');
    }
  };

  const handleCreateTechnician = (e: React.FormEvent) => {
    e.preventDefault();
    setTechError(null);
    setTechSuccess(null);

    const trimmed = newTechnicianName.trim();
    if (!trimmed) {
      setTechError('Escribe el nombre del técnico audiovisual.');
      return;
    }

    if (technicians.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTechError(`El técnico "${trimmed}" ya se encuentra registrado en el sistema.`);
      return;
    }

    onAddTechnician(trimmed);
    setTechSuccess(`Técnico "${trimmed}" dado de alta exitosamente.`);
    setNewTechnicianName('');
  };

  const handleDeleteTech = (name: string) => {
    if (technicians.length <= 1) {
      alert('Debe permanecer al menos un técnico registrado en el sistema.');
      return;
    }

    if (confirm(`¿Dar de baja al técnico "${name}"? Ya no aparecerá en el formulario de apartados.`)) {
      onDeleteTechnician(name);
      setTechSuccess(`Técnico "${name}" dado de baja correctamente.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-gray-100 overflow-hidden relative">
        {/* Cabecera del Modal */}
        <div className="bg-gradient-to-r from-gray-900 via-slate-800 to-gray-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isAdmin ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-gray-300">
                  {isAdmin ? 'Modo Activo' : 'Acceso Restringido'}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-white">
                {isAdmin ? 'Panel de Control de Administrador' : 'Autenticación de Administrador'}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido según si está autenticado como administrador o no */}
        <div className="p-6">
          {!isAdmin ? (
            /* Vista de formulario para desbloquear admin */
            <div className="space-y-5">
              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start space-x-3">
                <KeyRound className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold block">Seguridad del Sistema</span>
                  <p className="text-amber-800/90 leading-relaxed">
                    La <strong>gestión de aulas</strong>, la <strong>carga de catálogos Excel</strong> y el <strong>alta/baja de técnicos audiovisuales</strong> están reservadas únicamente para administradores autorizados. Ingrese la clave de acceso.
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerifyPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700">
                    Clave de Acceso Administrador
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-gray-900 focus:border-gray-900 transition-all text-gray-900 font-mono"
                      placeholder="Ingrese contraseña de admin..."
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold shadow-md transition-all flex items-center space-x-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Desbloquear Administración</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Vista del panel exclusivo para administrador */
            <div className="space-y-5">
              {/* Pestañas de Navegación del Panel de Administrador */}
              <div className="flex items-center space-x-2 p-1 bg-gray-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('tools')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                    activeAdminTab === 'tools'
                      ? 'bg-white text-gray-900 shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-blue-600" />
                  <span>Aulas y Catálogos Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('technicians')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                    activeAdminTab === 'technicians'
                      ? 'bg-white text-gray-900 shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Técnicos Audiovisuales ({technicians.length})</span>
                </button>
              </div>

              {/* Pestaña 1: Aulas y Catálogos Excel */}
              {activeAdminTab === 'tools' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start space-x-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-extrabold text-xs text-emerald-900">Módulo de Infraestructura y Datos</span>
                      <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                        Acceso exclusivo a la base de datos de aulas y al procesador de clases por Excel:
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {/* 1. Gestión de Aulas y Laboratorios */}
                    <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Sliders className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="text-sm font-extrabold text-gray-900">
                              Gestión de Aulas y Labs
                            </h4>
                            <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                              {classroomsCount} espacios
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Añadir nuevas aulas o laboratorios, editar nombres, códigos y eliminar espacios.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onClose();
                          onOpenClassroomManager();
                        }}
                        className="px-4 py-2 bg-[#0077c8] hover:bg-[#005a96] text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 text-center"
                      >
                        Abrir Gestor →
                      </button>
                    </div>

                    {/* 2. Carga de Nuevo Catálogo Excel */}
                    <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="text-sm font-extrabold text-gray-900">
                              Cargar Nuevo Catálogo Excel
                            </h4>
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                              {officialClassesCount} clases
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Importar y procesar archivo Excel con el rol de clases oficial por aula y horario.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onClose();
                          onOpenExcelModal();
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 text-center"
                      >
                        Cargar Excel →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Pestaña 2: Gestión de Técnicos Audiovisuales (Alta y Baja) */}
              {activeAdminTab === 'technicians' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  {/* Feedback alerts */}
                  {techError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{techError}</span>
                    </div>
                  )}

                  {techSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{techSuccess}</span>
                    </div>
                  )}

                  {/* Formulario de Alta de Técnico */}
                  <form onSubmit={handleCreateTechnician} className="p-3.5 rounded-2xl bg-slate-50 border border-gray-200 space-y-2.5">
                    <div className="flex items-center space-x-2 text-xs font-bold text-gray-800">
                      <UserPlus className="w-4 h-4 text-[#0077c8]" />
                      <span>Alta de Nuevo Técnico Audiovisual</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newTechnicianName}
                        onChange={(e) => setNewTechnicianName(e.target.value)}
                        placeholder="Nombre completo del técnico..."
                        className="flex-1 h-9 px-3 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] text-gray-900 font-medium"
                      />
                      <button
                        type="submit"
                        className="h-9 px-3.5 bg-[#0077c8] hover:bg-[#005a96] text-white text-xs font-bold rounded-xl shadow-2xs transition-colors shrink-0 flex items-center space-x-1"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Dar de Alta</span>
                      </button>
                    </div>
                  </form>

                  {/* Lista de Técnicos Existentes con botón de Baja */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-gray-700 px-1">
                      <span>Técnicos Registrados ({technicians.length})</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('¿Restablecer la lista de técnicos al catálogo original de 7 técnicos de ITSON?')) {
                            onResetTechnicians();
                            setTechSuccess('Lista de técnicos restablecida al catálogo original.');
                          }
                        }}
                        className="text-[11px] text-[#0077c8] hover:underline flex items-center space-x-1 font-semibold"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restablecer iniciales</span>
                      </button>
                    </div>

                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {technicians.map((tech) => (
                        <div
                          key={tech}
                          className="px-3 py-2 bg-white rounded-xl border border-gray-200 hover:border-gray-300 flex items-center justify-between text-xs transition-colors shadow-2xs"
                        >
                          <div className="flex items-center space-x-2.5">
                            <div className="w-7 h-7 rounded-full bg-blue-100 text-[#0077c8] flex items-center justify-center font-bold text-[11px]">
                              {tech.charAt(0)}
                            </div>
                            <div>
                              <span className="font-bold text-gray-900">{tech}</span>
                              <span className="text-[10px] text-gray-400 block">Audiovisual ITSON</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteTech(tech)}
                            title={`Dar de baja a ${tech}`}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Botón para bloquear/cerrar modo admin */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    onLockAdmin();
                    onClose();
                  }}
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Salir del Modo Administrador</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                >
                  Cerrar Panel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
