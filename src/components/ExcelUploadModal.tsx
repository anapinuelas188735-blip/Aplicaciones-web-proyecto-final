import React, { useState, useRef, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  AlertCircle, 
  AlertTriangle,
  CheckCircle2, 
  X, 
  Info,
  FileText,
  TrendingDown,
  TrendingUp,
  MinusCircle,
  PlusCircle,
  Search,
  Filter,
  User,
  Building2,
  Clock,
  Layers,
  ArrowRightLeft
} from 'lucide-react';
import { OfficialClass, CatalogMetadata, ClassroomInfo, CatalogDiffItem } from '../types';
import { 
  parseExcelCatalog, 
  downloadExcelTemplate 
} from '../utils/excelParser';
import { aulasTeoricasPermitidas, laboratoriosPermitidos } from './ReservationForm';
import { compareCatalogClasses } from '../utils/catalogDiff';

interface ExcelUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMetadata: CatalogMetadata;
  currentClassesCount: number;
  currentClasses: OfficialClass[];
  classrooms?: ClassroomInfo[];
  onUpdateClasses: (newClasses: OfficialClass[], metadata: CatalogMetadata) => void;
  onResetToDemo?: () => void;
}

export const ExcelUploadModal: React.FC<ExcelUploadModalProps> = ({
  isOpen,
  onClose,
  currentMetadata,
  currentClassesCount,
  currentClasses,
  classrooms,
  onUpdateClasses,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewClasses, setPreviewClasses] = useState<OfficialClass[] | null>(null);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [parseStats, setParseStats] = useState<{
    matchedTeoricas: string[];
    matchedLaboratorios: string[];
    ignoredCount: number;
    totalRead: number;
    sheetNameUsed?: string;
    detectedHeaders?: string[];
  } | null>(null);

  // Tabs y Filtros para la Comparativa
  const [viewTab, setViewTab] = useState<'comparison' | 'full'>('comparison');
  const [diffFilter, setDiffFilter] = useState<'all' | 'bajas' | 'altas'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState('all');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cálculo automático de la comparativa entre el catálogo viejo y el catálogo nuevo
  const comparison = useMemo(() => {
    if (!previewClasses || previewClasses.length === 0) return null;
    return compareCatalogClasses(currentClasses, previewClasses);
  }, [currentClasses, previewClasses]);

  // Lista de aulas presentes en la comparativa para el selector de filtro
  const roomsInDiff = useMemo(() => {
    if (!comparison) return [];
    const set = new Set<string>();
    comparison.bajas.forEach((b) => set.add(b.classroom));
    comparison.altas.forEach((a) => set.add(a.classroom));
    return Array.from(set).sort();
  }, [comparison]);

  // Items filtrados para la tabla de comparativa
  const filteredDiffItems = useMemo(() => {
    if (!comparison) return [];
    let items: CatalogDiffItem[] = [];
    if (diffFilter === 'all') {
      items = [...comparison.bajas, ...comparison.altas];
    } else if (diffFilter === 'bajas') {
      items = comparison.bajas;
    } else if (diffFilter === 'altas') {
      items = comparison.altas;
    }

    return items.filter((item) => {
      if (roomFilter !== 'all' && item.classroom.toLowerCase() !== roomFilter.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchSub = item.subject.toLowerCase().includes(q);
        const matchTea = item.teacher.toLowerCase().includes(q);
        const matchRoom = item.classroom.toLowerCase().includes(q);
        const matchDay = item.day.toLowerCase().includes(q);
        return matchSub || matchTea || matchRoom || matchDay;
      }
      return true;
    });
  }, [comparison, diffFilter, searchQuery, roomFilter]);

  if (!isOpen) return null;

  const handleFileProcess = async (file: File) => {
    if (!file) return;
    setLoading(true);
    setParseErrors([]);
    setUploadSuccess(false);
    setFileName(file.name);
    setParseStats(null);
    setViewTab('comparison');
    setDiffFilter('all');
    setSearchQuery('');
    setRoomFilter('all');

    const allowedTeoricas = classrooms
      ? classrooms.filter((c) => c.type === 'Aula Teórica').map((c) => c.code)
      : aulasTeoricasPermitidas;
    const allowedLabs = classrooms
      ? classrooms.filter((c) => c.type === 'Laboratorio').map((c) => c.code)
      : laboratoriosPermitidos;

    try {
      const result = await parseExcelCatalog(file, allowedTeoricas, allowedLabs);
      setPreviewClasses(result.classes);
      setParseErrors(result.errors);
      setParseStats({
        matchedTeoricas: result.matchedTeoricas,
        matchedLaboratorios: result.matchedLaboratorios,
        ignoredCount: result.ignoredCount,
        totalRead: result.totalRead,
        sheetNameUsed: result.sheetNameUsed,
        detectedHeaders: result.detectedHeaders,
      });

      if (result.classes.length === 0) {
        const errorList: string[] = [];
        errorList.push(`El archivo "${file.name}" fue leído (${result.totalRead} filas analizadas en hoja "${result.sheetNameUsed || 'Principal'}").`);
        
        if (result.unmatchedRoomsFound && result.unmatchedRoomsFound.length > 0) {
          errorList.push(
            `Aulas encontradas en el archivo pero no permitidas: ${result.unmatchedRoomsFound.slice(0, 5).join(', ')}. Verifica que correspondan a las aulas permitidas.`
          );
        } else if (result.detectedHeaders.length === 0) {
          errorList.push(
            'No se detectó una fila de encabezados válida. Asegúrate de incluir encabezados como "ID Instal", "Nombre clase", "Hr Ini Cls", "Hr Fin Cls", "Lun", "Mart", etc.'
          );
        } else {
          errorList.push(
            `Encabezados encontrados: [${result.detectedHeaders.slice(0, 8).join(', ')}]. No se encontraron filas con aulas coincidentes con el catálogo oficial.`
          );
        }
        setParseErrors(errorList);
      }
    } catch (err: any) {
      setParseErrors([`Error al procesar el archivo Excel: ${err?.message || 'Formato no soportado'}`]);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleApplyUpdate = () => {
    if (!previewClasses || previewClasses.length === 0) return;

    const newMetadata: CatalogMetadata = {
      lastUpdated: new Date().toISOString(),
      fileName: fileName || 'Catalogo_Clases_Actualizado.xlsx',
      totalRecords: previewClasses.length,
      uploadedBy: 'Administración de Aulas',
    };

    onUpdateClasses(previewClasses, newMetadata);
    setUploadSuccess(true);
    setTimeout(() => {
      onClose();
      setPreviewClasses(null);
      setUploadSuccess(false);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[94vh] flex flex-col shadow-2xl overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="bg-[#0077c8] text-white px-6 py-4 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/15 rounded-xl border border-white/20">
              <FileSpreadsheet className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-lg sm:text-xl">Actualizar Catálogo Oficial de Clases</h3>
                <span className="text-xs bg-white/20 text-white font-bold px-2 py-0.5 rounded-full">
                  Comparador Activo
                </span>
              </div>
              <p className="text-xs text-blue-100">
                Sube el nuevo archivo Excel para comparar automáticamente qué clases se dieron de baja y qué clases nuevas se programaron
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
          {/* Metadata Card: Catálogo Viejo / Activo */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                Catálogo Anterior / Activo en el Sistema
              </span>
              <p className="font-bold text-gray-900 text-sm">{currentMetadata.fileName}</p>
              <p className="text-[11px] text-gray-500">
                Última actualización: {new Date(currentMetadata.lastUpdated).toLocaleString()} • <strong className="text-gray-700">{currentClassesCount} clases registradas</strong>
              </p>
            </div>
          </div>

          {/* Dropzone para subir archivo */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-blue-600 bg-blue-50/80 shadow-md scale-[0.99]'
                : 'border-gray-300 hover:border-[#0077c8] bg-slate-50/60 hover:bg-white'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInputChange}
              accept=".xlsx, .xls, .csv"
              className="hidden"
            />
            <div className="flex flex-col items-center space-y-2">
              <div className="p-3 bg-emerald-100 text-emerald-800 rounded-full">
                <Upload className="w-6 h-6" />
              </div>
              <p className="font-bold text-gray-900 text-sm">
                Arrastra tu nuevo archivo Excel aquí o haz clic para seleccionarlo
              </p>
              <p className="text-[11px] text-gray-500 max-w-md">
                Soporta formatos <span className="font-mono font-bold text-gray-700">.xlsx, .xls, .csv</span>. El sistema detectará automáticamente las clases vigentes y las comparará de inmediato contra el catálogo activo.
              </p>
            </div>
          </div>

          {/* Botón de plantilla */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-slate-100">
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 font-medium">Plantilla oficial:</span>
              <button
                type="button"
                onClick={downloadExcelTemplate}
                className="inline-flex items-center space-x-1 text-xs text-[#0077c8] hover:text-[#005a96] font-bold underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Formato (.xlsx)</span>
              </button>
            </div>
          </div>

          {/* Errores en procesamiento si los hay */}
          {(!previewClasses || previewClasses.length === 0) && parseErrors.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-1.5">
              <div className="flex items-center space-x-2 text-red-800 font-bold text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>Observaciones al procesar el archivo:</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-red-700 space-y-1">
                {parseErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* ======================================================== */}
          {/* SECCIÓN DE COMPARATIVA: SE MUESTRA AL SUBIR EL NUEVO ARCHIVO */}
          {/* ======================================================== */}
          {previewClasses && previewClasses.length > 0 && comparison && (
            <div className="space-y-4 pt-1 animate-in fade-in duration-200">
              {/* Tarjeta de Resumen de Comparativa (KPIs de Bajas y Altas) */}
              <div className="bg-slate-50 border-2 border-blue-200 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="p-1.5 bg-blue-600 text-white rounded-lg">
                        <ArrowRightLeft className="w-4 h-4" />
                      </span>
                      <h4 className="font-extrabold text-gray-900 text-base">
                        Comparativa de Catálogos al Subir Nuevo Archivo
                      </h4>
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Archivo: <strong className="text-gray-900">{fileName}</strong> ({previewClasses.length} clases totales leídas) vs Catálogo Anterior ({currentClasses.length} clases)
                    </p>
                  </div>

                  {/* Selector de Pestañas: Comparativa vs Catálogo Completo */}
                  <div className="inline-flex rounded-xl bg-white border border-gray-200 p-1 shadow-2xs self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setViewTab('comparison')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                        viewTab === 'comparison'
                          ? 'bg-[#0077c8] text-white shadow-2xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Comparativa ({comparison.bajas.length + comparison.altas.length} cambios)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewTab('full')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                        viewTab === 'full'
                          ? 'bg-slate-800 text-white shadow-2xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ver Todo el Archivo ({previewClasses.length})</span>
                    </button>
                  </div>
                </div>

                {/* Métricas destacadas: BAJAS, ALTAS y SIN CAMBIOS */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Bajas */}
                  <div 
                    onClick={() => {
                      setViewTab('comparison');
                      setDiffFilter('bajas');
                    }}
                    className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                      diffFilter === 'bajas' && viewTab === 'comparison'
                        ? 'bg-red-50 border-red-500 shadow-sm'
                        : 'bg-white border-red-200 hover:border-red-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 rounded-lg bg-red-100 text-red-700">
                          <TrendingDown className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-red-900 text-xs">Clases Dadas de Baja</span>
                      </div>
                      <span className="text-base font-black text-red-700 px-2.5 py-0.5 rounded-full bg-red-100 border border-red-200">
                        {comparison.bajas.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-red-800 mt-2 leading-relaxed">
                      Estaban en el catálogo viejo y <strong>ya no aparecen en el nuevo catálogo</strong>.
                    </p>
                  </div>

                  {/* Altas */}
                  <div 
                    onClick={() => {
                      setViewTab('comparison');
                      setDiffFilter('altas');
                    }}
                    className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                      diffFilter === 'altas' && viewTab === 'comparison'
                        ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                        : 'bg-white border-emerald-200 hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-emerald-950 text-xs">Clases Nuevas Programadas</span>
                      </div>
                      <span className="text-base font-black text-emerald-800 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300">
                        {comparison.altas.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-900 mt-2 leading-relaxed">
                      Aparecen en el nuevo catálogo y <strong>no aparecían en el catálogo viejo</strong>.
                    </p>
                  </div>

                  {/* Sin Cambios */}
                  <div className="p-3.5 rounded-xl border border-gray-200 bg-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-gray-800 text-xs">Clases Sin Cambios</span>
                      </div>
                      <span className="text-base font-black text-gray-700 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200">
                        {comparison.sinCambiosCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 mt-2 leading-relaxed">
                      Materias, docentes, aulas y horarios que <strong>se mantienen idénticos</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* VISTA 1: TABLA DE COMPARATIVA CON FILTROS */}
              {viewTab === 'comparison' && (
                <div className="space-y-3">
                  {/* Barra de Filtros de la Comparativa */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Botones de Filtro por Tipo */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDiffFilter('all')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          diffFilter === 'all'
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        Todos los cambios ({comparison.bajas.length + comparison.altas.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiffFilter('bajas')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                          diffFilter === 'bajas'
                            ? 'bg-red-600 text-white shadow-2xs'
                            : 'bg-white text-red-700 border border-red-200 hover:bg-red-50'
                        }`}
                      >
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>Solo Bajas ({comparison.bajas.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiffFilter('altas')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                          diffFilter === 'altas'
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
                        }`}
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Solo Nuevas ({comparison.altas.length})</span>
                      </button>
                    </div>

                    {/* Buscador y Filtro por Aula */}
                    <div className="flex items-center space-x-2">
                      <div className="relative flex-1 sm:w-56">
                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Buscar clase, maestro o aula..."
                          className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0077c8]"
                        />
                      </div>

                      {roomsInDiff.length > 0 && (
                        <select
                          value={roomFilter}
                          onChange={(e) => setRoomFilter(e.target.value)}
                          className="h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-lg text-gray-700 font-medium"
                        >
                          <option value="all">Todas las aulas ({roomsInDiff.length})</option>
                          {roomsInDiff.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Tabla Principal de Clases Dadas de Baja y Nuevas Programadas */}
                  {filteredDiffItems.length === 0 ? (
                    <div className="p-8 bg-slate-50 border-2 border-dashed border-gray-200 rounded-2xl text-center space-y-2">
                      <div className="w-10 h-10 bg-blue-100 text-[#0077c8] rounded-xl mx-auto flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <p className="font-bold text-gray-800 text-sm">
                        {comparison.bajas.length === 0 && comparison.altas.length === 0
                          ? 'No se detectaron variaciones entre los catálogos. Las clases son idénticas.'
                          : 'No se encontraron clases con el filtro de búsqueda seleccionado.'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {comparison.bajas.length === 0 && comparison.altas.length === 0
                          ? 'Todas las clases del archivo coinciden exactamente con las vigentes en el sistema.'
                          : 'Intenta restablecer los términos de búsqueda o cambiar el tipo de filtro.'}
                      </p>
                    </div>
                  ) : (
                    <div className="border border-gray-200 rounded-xl overflow-hidden shadow-2xs">
                      <div className="max-h-72 overflow-y-auto">
                        <table className="w-full text-[11px] text-left border-collapse">
                          <thead className="bg-[#0f2744] text-white sticky top-0 z-10">
                            <tr>
                              <th className="px-3 py-2 font-bold w-28 uppercase text-[10px] tracking-wider">
                                Movimiento
                              </th>
                              <th className="px-3 py-2 font-bold uppercase text-[10px] tracking-wider">
                                Nombre de la Clase
                              </th>
                              <th className="px-3 py-2 font-bold uppercase text-[10px] tracking-wider">
                                Maestro / Docente
                              </th>
                              <th className="px-3 py-2 font-bold uppercase text-[10px] tracking-wider w-32">
                                Aula
                              </th>
                              <th className="px-3 py-2 font-bold uppercase text-[10px] tracking-wider w-40">
                                Día y Horario
                              </th>
                              <th className="px-3 py-2 font-bold uppercase text-[10px] tracking-wider">
                                Detalle / Variación
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {filteredDiffItems.map((item) => {
                              const isBaja = item.type === 'baja';
                              return (
                                <tr
                                  key={item.id}
                                  className={`transition-colors ${
                                    isBaja
                                      ? 'bg-red-50/50 hover:bg-red-50'
                                      : 'bg-emerald-50/50 hover:bg-emerald-50'
                                  }`}
                                >
                                  {/* Movimiento / Estado */}
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    {isBaja ? (
                                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-300">
                                        <TrendingDown className="w-3 h-3 text-red-600" />
                                        <span>Baja</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                        <TrendingUp className="w-3 h-3 text-emerald-600" />
                                        <span>Nueva</span>
                                      </span>
                                    )}
                                  </td>

                                  {/* Nombre de la Clase */}
                                  <td className="px-3 py-2.5">
                                    <div className="font-extrabold text-gray-900 text-xs">
                                      {item.subject}
                                    </div>
                                    {item.nrc && (
                                      <span className="text-[10px] font-mono text-gray-500 font-semibold">
                                        {item.nrc}
                                      </span>
                                    )}
                                  </td>

                                  {/* Nombre del Maestro */}
                                  <td className="px-3 py-2.5 font-semibold text-gray-800">
                                    <div className="flex items-center space-x-1.5">
                                      <User className="w-3 h-3 text-gray-400 shrink-0" />
                                      <span>{item.teacher}</span>
                                    </div>
                                  </td>

                                  {/* Aula */}
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg text-xs font-black ${
                                        isBaja
                                          ? 'bg-red-100 text-red-900 border border-red-200'
                                          : 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                                      }`}
                                    >
                                      <Building2 className="w-3 h-3 text-gray-500" />
                                      <span>{item.classroom}</span>
                                    </span>
                                  </td>

                                  {/* Día y Horario */}
                                  <td className="px-3 py-2.5 whitespace-nowrap text-gray-700 font-medium">
                                    <div className="flex items-center space-x-1">
                                      <Clock className="w-3 h-3 text-gray-400" />
                                      <span className="font-bold text-gray-900">{item.day}</span>
                                      <span className="text-gray-500">
                                        {item.startTime} - {item.endTime}
                                      </span>
                                    </div>
                                  </td>

                                  {/* Detalle */}
                                  <td className="px-3 py-2.5 text-[11px]">
                                    <span
                                      className={`${
                                        isBaja ? 'text-red-700 font-medium' : 'text-emerald-800 font-medium'
                                      }`}
                                    >
                                      {item.note || (isBaja ? 'Clase dada de baja' : 'Clase nueva')}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VISTA 2: TODAS LAS FILAS LEÍDAS DEL ARCHIVO */}
              {viewTab === 'full' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Todas las clases extraídas del archivo Excel ({previewClasses.length} filas):</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-xl">
                    <table className="w-full text-[11px] divide-y divide-gray-200 text-left">
                      <thead className="bg-gray-100 text-gray-600 sticky top-0">
                        <tr>
                          <th className="px-3 py-1.5 font-bold">Espacio</th>
                          <th className="px-3 py-1.5 font-bold">Día</th>
                          <th className="px-3 py-1.5 font-bold">Horario</th>
                          <th className="px-3 py-1.5 font-bold">Materia</th>
                          <th className="px-3 py-1.5 font-bold">Maestro</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {previewClasses.map((c, i) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="px-3 py-1 font-bold text-gray-900">
                              <span className="inline-block px-1.5 py-0.5 text-[10px] bg-slate-100 rounded text-slate-800 font-mono">
                                {c.classroom}
                              </span>
                            </td>
                            <td className="px-3 py-1 font-medium">{c.day}</td>
                            <td className="px-3 py-1 font-mono text-gray-600">
                              {c.startTime} - {c.endTime}
                            </td>
                            <td className="px-3 py-1 font-semibold text-gray-900">{c.subject}</td>
                            <td className="px-3 py-1 text-gray-700">{c.teacher}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {uploadSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 flex items-center space-x-2 animate-in zoom-in-95">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="font-bold text-xs">
                ¡Catálogo oficial actualizado exitosamente! Los horarios y cuadrículas se han sincronizado con las bajas y nuevas clases.
              </span>
            </div>
          )}
        </div>

        {/* Footer con Acciones */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition-colors shadow-2xs"
          >
            Cerrar
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleApplyUpdate}
              disabled={!previewClasses || previewClasses.length === 0 || loading}
              className={`px-5 py-2 text-xs font-bold rounded-xl transition-all flex items-center space-x-2 shadow-xs ${
                previewClasses && previewClasses.length > 0 && !loading
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-95'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {comparison
                  ? `Aplicar Catálogo Nuevo (${previewClasses?.length || 0} clases • ${comparison.altas.length} nuevas, ${comparison.bajas.length} bajas)`
                  : `Aplicar y Actualizar Horarios (${previewClasses?.length || 0})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
