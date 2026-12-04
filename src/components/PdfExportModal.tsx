import React, { useState, useMemo } from 'react';
import { 
  FileDown, 
  Building2, 
  X, 
  CheckCircle2, 
  Calendar, 
  Loader2, 
  Layers, 
  AlertCircle,
  FileText,
  Clock
} from 'lucide-react';
import { ClassroomInfo, OfficialClass, ClassroomReservation } from '../types';
import { exportClassroomsToPdf } from '../utils/pdfExport';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  classrooms: ClassroomInfo[];
  officialClasses: OfficialClass[];
  reservations: ClassroomReservation[];
  catalogFileName?: string;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  onClose,
  classrooms,
  officialClasses,
  reservations,
  catalogFileName = 'Catálogo Oficial de Clases',
}) => {
  // Lista única de edificios derivada de las aulas registradas
  const buildings = useMemo(() => {
    const set = new Set<string>();
    classrooms.forEach((c) => {
      if (c.building) set.add(c.building.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [classrooms]);

  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [includeSaturday, setIncludeSaturday] = useState<boolean>(true);
  const [includeReservations, setIncludeReservations] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Estadísticas del edificio seleccionado
  const buildingStats = useMemo(() => {
    const filteredClassrooms = classrooms.filter((cls) => {
      if (selectedBuilding === 'all') return true;
      return cls.building.toLowerCase() === selectedBuilding.toLowerCase();
    });

    const roomNames = new Set(filteredClassrooms.map((c) => c.name.toLowerCase()));

    const countClasses = officialClasses.filter((cls) =>
      roomNames.has(cls.classroom.toLowerCase())
    ).length;

    const countReservations = reservations.filter(
      (r) => roomNames.has(r.classroom.toLowerCase()) && r.status !== 'Cancelado'
    ).length;

    return {
      roomsCount: filteredClassrooms.length,
      classesCount: countClasses,
      reservationsCount: countReservations,
    };
  }, [classrooms, officialClasses, reservations, selectedBuilding]);

  if (!isOpen) return null;

  const handleExport = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGenerating(true);

    try {
      await exportClassroomsToPdf({
        building: selectedBuilding,
        classrooms,
        officialClasses,
        reservations,
        includeSaturday,
        includeReservations,
        catalogFileName,
      });

      const buildingLabel = selectedBuilding === 'all' ? 'todos los edificios' : selectedBuilding;
      setSuccessMessage(`¡PDF generado exitosamente para ${buildingLabel}! La descarga ha comenzado.`);
      setTimeout(() => {
        setSuccessMessage(null);
      }, 4000);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Ocurrió un error al generar el archivo PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="bg-[#0077c8] text-white px-6 py-4 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/15 rounded-xl border border-white/20">
              <FileDown className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg sm:text-xl">Exportar Horarios en PDF por Edificio</h3>
              <p className="text-xs text-blue-100">
                Genera un documento PDF institucional con los horarios de todas las aulas seleccionadas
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

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-gray-700 flex-1">
          {/* Mensajes de Estado */}
          {successMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl flex items-center space-x-2 animate-in slide-in-from-top-1">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="font-bold text-xs">{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-900 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <span className="font-semibold text-xs">{errorMessage}</span>
            </div>
          )}

          {/* Selector de Edificio */}
          <div className="space-y-2">
            <label className="block font-extrabold text-gray-900 uppercase tracking-wide text-xs">
              1. Selecciona el Edificio o Área <span className="text-red-500">*</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {/* Opción Todos */}
              <button
                type="button"
                onClick={() => setSelectedBuilding('all')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedBuilding === 'all'
                    ? 'bg-blue-50 border-[#0077c8] ring-2 ring-[#0077c8]/30 shadow-xs'
                    : 'bg-slate-50 border-gray-200 hover:bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-gray-900 text-xs">Todos los Edificios</span>
                  {selectedBuilding === 'all' && (
                    <span className="w-2 h-2 rounded-full bg-[#0077c8]"></span>
                  )}
                </div>
                <span className="text-[11px] text-gray-500 mt-1">
                  {classrooms.length} aulas totales
                </span>
              </button>

              {/* Botones de cada edificio (incluyendo CUM) */}
              {buildings.map((b) => {
                const countRooms = classrooms.filter((c) => c.building.toLowerCase() === b.toLowerCase()).length;
                const isSelected = selectedBuilding.toLowerCase() === b.toLowerCase();

                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setSelectedBuilding(b)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-blue-50 border-[#0077c8] ring-2 ring-[#0077c8]/30 shadow-xs'
                        : 'bg-white border-gray-200 hover:bg-slate-50 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-gray-900 text-xs">{b}</span>
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-[#0077c8]"></span>
                      )}
                    </div>
                    <span className="text-[11px] text-gray-500 mt-1">
                      {countRooms} {countRooms === 1 ? 'aula' : 'aulas'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resumen del Contenido a Exportar */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <span className="block font-bold text-gray-700 uppercase tracking-wider text-[10px]">
              Resumen del Documento PDF
            </span>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 bg-white rounded-lg border border-gray-200">
                <span className="block text-[10px] text-gray-500 font-bold uppercase">Aulas a Imprimir</span>
                <span className="text-base font-black text-gray-900">{buildingStats.roomsCount} espacios</span>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-gray-200">
                <span className="block text-[10px] text-emerald-700 font-bold uppercase">Clases Oficiales</span>
                <span className="text-base font-black text-emerald-900">{buildingStats.classesCount} clases</span>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-gray-200">
                <span className="block text-[10px] text-blue-700 font-bold uppercase">Páginas Estimadas</span>
                <span className="text-base font-black text-blue-900">{buildingStats.roomsCount} págs.</span>
              </div>
            </div>
            <p className="text-[11px] text-gray-500 pt-1 leading-relaxed">
              * Cada aula ocupará una página completa horizontal independiente, con encabezado institucional ITSON, características físicas (proyector, clima, pantallas, mesas, sillas) y cuadrícula semanal detallada.
            </p>
          </div>

          {/* Opciones de Configuración */}
          <div className="space-y-3 pt-1 border-t border-gray-100">
            <label className="block font-extrabold text-gray-900 uppercase tracking-wide text-xs">
              2. Parámetros de la Cuadrícula
            </label>

            <div className="space-y-2.5">
              {/* Checkbox Sábado */}
              <label className="flex items-start space-x-3 p-3 rounded-xl border border-gray-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSaturday}
                  onChange={(e) => setIncludeSaturday(e.target.checked)}
                  className="w-4 h-4 text-[#0077c8] rounded focus:ring-[#0077c8] border-gray-300 mt-0.5"
                />
                <div>
                  <span className="font-bold text-gray-900 text-xs block">
                    Incluir columna del día Sábado
                  </span>
                  <span className="text-[11px] text-gray-500 block">
                    Muestra los 6 días de la semana (Lunes a Sábado) con todas las clases programadas en fines de semana.
                  </span>
                </div>
              </label>

              {/* Checkbox Apartados Temporales */}
              <label className="flex items-start space-x-3 p-3 rounded-xl border border-gray-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeReservations}
                  onChange={(e) => setIncludeReservations(e.target.checked)}
                  className="w-4 h-4 text-[#0077c8] rounded focus:ring-[#0077c8] border-gray-300 mt-0.5"
                />
                <div>
                  <span className="font-bold text-gray-900 text-xs block">
                    Incluir apartados y reservas vigentes
                  </span>
                  <span className="text-[11px] text-gray-500 block">
                    Resalta en color ámbar los préstamos temporales confirmados por técnicos audiovisuales.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isGenerating}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition-colors shadow-2xs"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={isGenerating || buildingStats.roomsCount === 0}
            className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center space-x-2 shadow-xs ${
              isGenerating || buildingStats.roomsCount === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-[#0077c8] hover:bg-[#005a96] text-white cursor-pointer active:scale-95'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Generando Documento PDF...</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                <span>
                  Descargar PDF de Horarios ({selectedBuilding === 'all' ? 'Todos' : selectedBuilding})
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
