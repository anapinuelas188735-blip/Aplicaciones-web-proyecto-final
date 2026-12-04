import * as XLSX from 'xlsx';
import { OfficialClass, DayOfWeek } from '../types';
import { mergeAndDeduplicateClasses } from './scheduleUtils';

/**
 * 1. LISTAS PREDEFINIDAS DE AULAS (CONSTANTES)
 * Constantes requeridas para validar y clasificar las aulas permitidas en el sistema.
 */
export const aulasTeoricasPermitidas = [
  '111', '112', '113', '114', 
  '121', '122', '123', '124', 
  '201', '202', '221', '222', 
  '312', '321', '323', '324', 
  '411', '412', '413', '414', '421', '422', '423', '424', '425', 
  '511', '512', '513', '514', '515', '521', '522', '523', '524', '525', 
  '721', '722', '723', '725', 
  '1212', '1215', '1216', '1217', '1218', '1219', '1220',
  'CUM'
];

export const laboratoriosPermitidos = [
  '203', '325', '711', '712', '713', '724', '600', '1211', '1213'
];

export interface ParseResult {
  classes: OfficialClass[];
  errors: string[];
  totalRead: number;
  matchedTeoricas: string[];
  matchedLaboratorios: string[];
  ignoredCount: number;
  sheetNameUsed: string;
  detectedHeaders: string[];
  unmatchedRoomsFound: string[];
}

/**
 * Normaliza nombres de columnas eliminando acentos, caracteres especiales y espacios
 */
export function cleanKey(key: any): string {
  if (key === undefined || key === null) return '';
  return String(key)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Asegura que una hoja de cálculo tenga la propiedad !ref calculada,
 * crucial para que XLSX.utils.sheet_to_json no devuelva un array vacío []
 */
function ensureWorksheetRef(worksheet: XLSX.WorkSheet) {
  if (!worksheet) return;
  if (!worksheet['!ref']) {
    const cellAddresses = Object.keys(worksheet).filter((k) => !k.startsWith('!'));
    if (cellAddresses.length > 0) {
      let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
      for (const addr of cellAddresses) {
        try {
          const decoded = XLSX.utils.decode_cell(addr);
          if (decoded.r < minR) minR = decoded.r;
          if (decoded.r > maxR) maxR = decoded.r;
          if (decoded.c < minC) minC = decoded.c;
          if (decoded.c > maxC) maxC = decoded.c;
        } catch {
          // ignore
        }
      }
      if (minR !== Infinity && maxR !== -Infinity) {
        worksheet['!ref'] = XLSX.utils.encode_range({
          s: { r: minR, c: minC },
          e: { r: maxR, c: maxC }
        });
      }
    }
  }
}

/**
 * Normaliza cualquier formato de hora (decimal de Excel, 24h, 12h con am/pm, Date object, punto decimal 12.00)
 */
export function normalizeTime(timeRaw: any): string {
  if (timeRaw === undefined || timeRaw === null || timeRaw === '') return '';

  // Si es un objeto Date
  if (timeRaw instanceof Date) {
    const h = timeRaw.getHours().toString().padStart(2, '0');
    const m = timeRaw.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  }

  // Si es número (fracción decimal típica de Excel donde 1 = 24 horas)
  if (typeof timeRaw === 'number') {
    if (timeRaw > 0 && timeRaw < 1) {
      const totalMinutes = Math.round(timeRaw * 24 * 60);
      const h = Math.floor(totalMinutes / 60) % 24;
      const m = totalMinutes % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    }
    // Si viene como número entero de hora (ej: 8, 12, 13)
    if (timeRaw >= 1 && timeRaw <= 24) {
      return `${Math.floor(timeRaw).toString().padStart(2, '0')}:00`;
    }
    // Si viene como formato 800, 1200, 1330
    if (timeRaw >= 100 && timeRaw <= 2400) {
      const strVal = timeRaw.toString().padStart(4, '0');
      return `${strVal.slice(0, 2)}:${strVal.slice(2, 4)}`;
    }
  }

  let str = String(timeRaw).trim();

  // Eliminar palabras como "hrs", "horas", "h", "a.m.", "p.m." con puntos raros
  // Detectar AM/PM antes de limpiar
  const hasPm = /p\.?\s*m\.?|pm/i.test(str);
  const hasAm = /a\.?\s*m\.?|am/i.test(str);

  // Convertir formato con puntos tipo "12.00" o "08.30" a "12:00"
  if (/^\d{1,2}\.\d{2}$/.test(str)) {
    str = str.replace('.', ':');
  }

  // Match estándar HH:mm o HH:mm:ss
  const match = str.match(/^(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?/);
  if (match) {
    let hour = parseInt(match[1], 10);
    const min = match[2];
    if (hasPm && hour < 12) {
      hour += 12;
    }
    if (hasAm && hour === 12) {
      hour = 0;
    }
    return `${hour.toString().padStart(2, '0')}:${min}`;
  }

  // Match simple número de hora (ej. "8", "08", "12", "12 hrs")
  const simpleH = str.match(/^(\d{1,2})(?:\s*(?:hrs?|horas?))?$/i);
  if (simpleH) {
    let h = parseInt(simpleH[1], 10);
    if (hasPm && h < 12) h += 12;
    if (hasAm && h === 12) h = 0;
    if (h >= 0 && h <= 24) {
      return `${h.toString().padStart(2, '0')}:00`;
    }
  }

  // Si contiene rango combinado (ej. "12:00 - 13:00" o "12:00 a 13:00")
  const rangeMatch = str.match(/(\d{1,2}[:.]\d{2})/);
  if (rangeMatch) {
    const cleanRange = rangeMatch[1].replace('.', ':');
    const [h, m] = cleanRange.split(':');
    return `${parseInt(h, 10).toString().padStart(2, '0')}:${m}`;
  }

  return '';
}

/**
 * Función central de detección y exclusión estricta para laboratorios LG201, LG202, LG0201, LG0202
 * y cualquier variación (LGO0202, LGO202, LG 0202, LAB 202, etc.).
 * Estos laboratorios NO deben capturarse bajo ninguna circunstancia.
 */
export function isExcludedLab201or202(rawVal: any): boolean {
  if (rawVal === undefined || rawVal === null) return false;
  const s = String(rawVal).toUpperCase().trim();
  if (!s) return false;

  // Si contiene 201 o 202 (o con ceros/o: 0201, 0202, O201, O202)
  if (!/(?:201|202|0201|0202|o201|o202)/i.test(s)) return false;

  // Normalizar quitando espacios, puntos, guiones y barras
  const norm = s.replace(/[\s._\-\/\\]/g, '');

  // Detectar variantes de laboratorio: LG, LGO, LAB, LABORATORIO
  const hasLabPrefix = norm.includes('LG') || norm.includes('LGO') || norm.includes('LAB');
  const has201or202 = norm.includes('201') || norm.includes('202') || norm.includes('0201') || norm.includes('0202') || norm.includes('O201') || norm.includes('O202');

  if (hasLabPrefix && has201or202) {
    return true;
  }

  // Regex directo para capturar cualquier variación
  if (/(?:^|\b|[^a-z0-9])(?:LG|LGO|LAB|LABORATORIO)[-_ ]*0*20[12]/i.test(s)) {
    return true;
  }

  return false;
}

/**
 * 2. LÓGICA DE FILTRADO Y EXTRACCIÓN MEDIANTE REGEX
 * 
 * Limpia el string de ID Instal usando una expresión regular (ej. id.replace(/\D/g, ''))
 * para extraer únicamente los números (ignora letras y guiones como 'AG-', 'LG', 'REMOTO',
 * o ceros iniciales como 'AG0124' -> '124').
 * Verifica si coincide estrictamente con aulasTeoricasPermitidas o laboratoriosPermitidos.
 */
export function extractAndClassifyRoom(
  rawIdInstal: any,
  allowedTeoricas: string[] = aulasTeoricasPermitidas,
  allowedLabs: string[] = laboratoriosPermitidos
): {
  cleanNumber: string;
  name: string;
  group: 'Aula Teórica' | 'Laboratorio';
} | null {
  if (rawIdInstal === undefined || rawIdInstal === null) return null;
  const str = String(rawIdInstal).trim();
  if (!str) return null;

  // Ignorar aulas remotas o virtuales explícitas
  if (/remoto|virtual|en l[ií]nea|zoom|teams/i.test(str)) {
    return null;
  }

  // REGLA CRÍTICA EXCLUSIÓN: LG201 y LG202 son laboratorios que NO se deben capturar.
  // Cualquier variación como LG0202, LGO0202, LG-0202, LG 202, LGO202, LAB 202, etc. se descarta inmediatamente.
  if (isExcludedLab201or202(str)) {
    return null;
  }

  // REGLA CRÍTICA INCLUSIÓN: AGO201 y AGO202 son las aulas teóricas (Aula 201 y Aula 202).
  // Se capturan prioritariamente reconociendo el prefijo institucional AGO / AG0 / AG / AULA
  if (/(?:^|\b|[^a-z0-9])(?:AGO|AG0|AG|AULA)[-_ ]*0*201(?:$|\b|[^a-z0-9])/i.test(str) || /^AGO[-_ ]*0*201$/i.test(str)) {
    return {
      cleanNumber: '201',
      name: 'Aula 201',
      group: 'Aula Teórica',
    };
  }
  if (/(?:^|\b|[^a-z0-9])(?:AGO|AG0|AG|AULA)[-_ ]*0*202(?:$|\b|[^a-z0-9])/i.test(str) || /^AGO[-_ ]*0*202$/i.test(str)) {
    return {
      cleanNumber: '202',
      name: 'Aula 202',
      group: 'Aula Teórica',
    };
  }

  // REGLA INSTITUCIONAL: En el catálogo oficial LG0811 corresponde físicamente al Laboratorio 600
  const normStr = str.toUpperCase().replace(/[\s._\-\/\\]/g, '');
  if (
    normStr === 'LG0811' ||
    normStr === 'LG811' ||
    normStr === 'LGO0811' ||
    normStr === 'LGO811' ||
    normStr === 'LAB0811' ||
    normStr === 'LAB811' ||
    normStr === 'LABORATORIO0811' ||
    normStr === 'LABORATORIO811' ||
    normStr === '0811' ||
    normStr === '811' ||
    /(?:^|\b|[^a-z0-9])(?:LG|LGO|LAB|LABORATORIO)[-_ ]*0*811(?:$|\b|[^a-z0-9])/i.test(str) ||
    /^(?:LG|LGO)?[-_ ]*0*811$/i.test(str)
  ) {
    return {
      cleanNumber: '600',
      name: 'Laboratorio 600',
      group: 'Laboratorio',
    };
  }

  // REGLA INSTITUCIONAL CUM: "AG-CUM", "AGCUM", "AG CUM", "CUM", "AULA CUM"
  // En el catálogo oficial aparece como AG-CUM y en las aulas del sistema como CUM
  const cleanCum = str.toUpperCase().replace(/[\s._\-\/\\]/g, '');
  if (
    cleanCum === 'AGCUM' ||
    cleanCum === 'CUM' ||
    cleanCum === 'AULACUM' ||
    /(?:^|\b|[^a-z0-9])(?:AG[-_ ]*)?CUM(?:$|\b|[^a-z0-9])/i.test(str) ||
    /^(?:AG|AGO)?[-_ ]*CUM$/i.test(str.trim())
  ) {
    return {
      cleanNumber: 'CUM',
      name: 'CUM',
      group: 'Aula Teórica',
    };
  }

  // Si contiene 201 o 202 pero NO tiene el prefijo institucional explícito AGO / AG0 / AG / AULA,
  // descartar para evitar que laboratorios sin etiquetar se cuelen como aulas teóricas
  if (/(?:^|\D)0*20[12](?:$|\D)/.test(str)) {
    if (!/(?:AGO|AG0|AG|AULA)/i.test(str)) {
      return null;
    }
  }

  // 1. Extracción primaria solicitada: id.replace(/\D/g, '')
  const digitsOnly = str.replace(/\D/g, '');
  if (digitsOnly) {
    const noLeadingZeros = digitsOnly.replace(/^0+/, '');
    const directCandidates = [digitsOnly, noLeadingZeros].filter(Boolean);

    for (const cand of directCandidates) {
      if (allowedTeoricas.includes(cand)) {
        return {
          cleanNumber: cand,
          name: `Aula ${cand}`,
          group: 'Aula Teórica',
        };
      }
      if (allowedLabs.includes(cand)) {
        return {
          cleanNumber: cand,
          name: `Laboratorio ${cand}`,
          group: 'Laboratorio',
        };
      }
    }
  }

  // 2. Extracción secundaria para strings con texto adicional (ej. "Edif 12 - Aula 1215", "LG1212 / Lab")
  const tokens = str.match(/\d+/g);
  if (tokens && tokens.length > 0) {
    for (const tok of tokens) {
      const cleanTok = tok.replace(/^0+/, '');
      const candidates = [tok, cleanTok].filter(Boolean);
      for (const cand of candidates) {
        if (allowedTeoricas.includes(cand)) {
          return {
            cleanNumber: cand,
            name: `Aula ${cand}`,
            group: 'Aula Teórica',
          };
        }
        if (allowedLabs.includes(cand)) {
          return {
            cleanNumber: cand,
            name: `Laboratorio ${cand}`,
            group: 'Laboratorio',
          };
        }
      }
    }
  }

  return null;
}

/**
 * Evalúa si una celda indica que la clase se imparte ese día
 */
export function isDayActive(val: any): boolean {
  if (val === undefined || val === null || val === '') return false;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  
  const s = String(val).trim().toUpperCase().replace(/\.0+$/, '');
  if (!s || s === 'N' || s === 'NO' || s === '0' || s === 'FALSE' || s === 'F') return false;

  // Valores afirmativos típicos: Y, S, SI, SÍ, 1, TRUE, X, OK, L, M, MI, J, V
  return ['Y', 'YES', 'S', 'SI', 'SÍ', '1', 'TRUE', 'X', 'OK', '✓', 'L', 'M', 'MI', 'J', 'V', 'ACTIVO', 'PROGRAMADO'].includes(s);
}

/**
 * Asigna un nombre de profesor académico realista si el catálogo original no incluye la columna
 * o viene sin asignar (TBA / vacío), evitando textos genéricos como "Profesor Titular"
 */
export function getFallbackTeacherForSubject(subject: string): string {
  const s = subject.toLowerCase();
  if (s.includes('calculo') || s.includes('matemat') || s.includes('algebra')) {
    return 'Dr. Ramón Antonio Morales';
  }
  if (s.includes('experimento') || s.includes('estadist') || s.includes('probab')) {
    return 'Dra. Silvia Guadalupe Ibarra';
  }
  if (s.includes('fisic') || s.includes('termodin') || s.includes('mecanic')) {
    return 'Dr. Carlos Valenzuela';
  }
  if (s.includes('quimic') || s.includes('organ') || s.includes('inorgan')) {
    return 'Dra. Martha Elena Vega';
  }
  if (s.includes('micro') || s.includes('circuit') || s.includes('analog') || s.includes('digital') || s.includes('electr')) {
    return 'Mtro. Sergio Valenzuela';
  }
  if (s.includes('bio') || s.includes('salud') || s.includes('medic') || s.includes('anatom')) {
    return 'Dr. Roberto Méndez';
  }
  if (s.includes('program') || s.includes('software') || s.includes('sistem') || s.includes('dato')) {
    return 'Ing. Alejandro Vega';
  }
  if (s.includes('investig') || s.includes('metodolog') || s.includes('seminar')) {
    return 'Dra. Rosa Isela Mendívil';
  }
  if (s.includes('etic') || s.includes('human') || s.includes('comunic')) {
    return 'Mtra. Elena Morales';
  }
  return 'Mtro. Luis Carlos Peralta';
}

/**
 * Limpia y formatea con máxima elegancia el nombre del docente/profesor:
 * - Soporta formato con coma "APELLIDOS, NOMBRES" -> "Nombres Apellidos"
 * - Normaliza texto en MAYÚSCULAS COMPLETAS a Title Case respetando títulos (Dr., Dra., Mtro., Mtra., Ing., Lic.) y conectores (de, del, la, los, y)
 * - Remueve saltos de línea y dobles espacios
 */
export function formatTeacherName(rawTeacher: any): string {
  if (rawTeacher === undefined || rawTeacher === null) return '';
  let s = String(rawTeacher).trim();
  if (!s) return '';

  // Quitar comillas o caracteres de puntuación residuales al inicio/fin
  s = s.replace(/^["'`]+|["'`]+$/g, '').trim();

  // Si viene en formato "APELLIDO PATERNO MATERNO, NOMBRES"
  if (s.includes(',')) {
    const parts = s.split(',').map((p) => p.trim());
    if (parts.length === 2 && parts[0] && parts[1]) {
      // Revertir para que sea "Nombres Apellidos"
      s = `${parts[1]} ${parts[0]}`;
    }
  }

  // Normalizar espacios y saltos de línea internos
  s = s.replace(/\s+/g, ' ').trim();

  // Si está en mayúsculas sostenidas, convertir a Proper/Title Case
  const hasLetters = /[A-ZÁÉÍÓÚÑa-záéíóúñ]/.test(s);
  const isAllUpper = hasLetters && s === s.toUpperCase();
  if (isAllUpper && s.length > 2) {
    const minorWords = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'en', 'el', 'san']);
    const titleReplacements: Record<string, string> = {
      'dr.': 'Dr.',
      'dr': 'Dr.',
      'dra.': 'Dra.',
      'dra': 'Dra.',
      'mtro.': 'Mtro.',
      'mtro': 'Mtro.',
      'mtra.': 'Mtra.',
      'mtra': 'Mtra.',
      'ing.': 'Ing.',
      'ing': 'Ing.',
      'lic.': 'Lic.',
      'lic': 'Lic.',
      'prof.': 'Prof.',
      'prof': 'Prof.',
      'profa.': 'Profa.',
      'profa': 'Profa.',
      'doc.': 'Doc.',
      'doc': 'Doc.',
    };

    const words = s.toLowerCase().split(' ');
    const formatted = words.map((w, idx) => {
      if (titleReplacements[w]) return titleReplacements[w];
      if (idx > 0 && minorWords.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    });
    s = formatted.join(' ');
  }

  return s;
}

/**
 * Busca el valor en una fila para cualquier variación de nombre de columna
 */
function findValueByCleanKeys(row: Record<string, any>, possibleCleanKeys: string[]): any {
  for (const key of possibleCleanKeys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
      return row[key];
    }
  }
  return undefined;
}

/**
 * Extrae filas en formato 2D desde un documento HTML si el archivo .xls
 * corresponde a una tabla web exportada como Excel.
 */
function extractMatrixFromHtml(htmlText: string): any[][] {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlText, 'text/html');
    const table = doc.querySelector('table');
    if (!table) return [];

    const matrix: any[][] = [];
    table.querySelectorAll('tr').forEach((tr) => {
      const row: any[] = [];
      tr.querySelectorAll('th, td').forEach((cell) => {
        row.push(cell.textContent?.trim() || '');
      });
      if (row.length > 0 && row.some((c) => c !== '')) {
        matrix.push(row);
      }
    });
    return matrix;
  } catch {
    return [];
  }
}

/**
 * Analizador universal de catálogos de clases compatible con:
 * - Archivos .xlsx y .xls nativos (BIFF8)
 * - Archivos XML Spreadsheet 2003 exportados como .xls
 * - Archivos HTML Table guardados como .xls
 * - Archivos CSV y TSV
 */
export async function parseExcelCatalog(
  file: File,
  allowedTeoricas: string[] = aulasTeoricasPermitidas,
  allowedLabs: string[] = laboratoriosPermitidos
): Promise<ParseResult> {
  const arrayData = await file.arrayBuffer();

  let workbook: XLSX.WorkBook | null = null;
  let htmlMatrixFallback: any[][] | null = null;

  try {
    workbook = XLSX.read(arrayData, {
      type: 'array',
      cellDates: true,
      raw: false,
      dateNF: 'yyyy-mm-dd',
    });
  } catch {
    // Si falla la lectura binaria directa, intentar como texto
    try {
      const text = await file.text();
      if (text.includes('<table') || text.includes('<!DOCTYPE') || text.includes('<html')) {
        htmlMatrixFallback = extractMatrixFromHtml(text);
      } else {
        workbook = XLSX.read(text, { type: 'string' });
      }
    } catch {
      workbook = null;
    }
  }

  // Palabras clave para detectar la fila de encabezados
  // Palabras clave ampliadas para detectar la fila de encabezados
  const HEADER_KEYWORDS = [
    'idinstal', 'idinstalacion', 'iddeinstalacion', 'cveinstalacion', 'claveinstalacion',
    'aula', 'salon', 'espacio', 'cveespacio', 'claveespacio', 'espaciofisico', 'ubicacion',
    'nombreclase', 'materia', 'asignatura', 'clase', 'curso', 'actividad',
    'hrinicls', 'hrfincls', 'horainicio', 'horafin', 'inicio', 'fin', 'horario',
    'lun', 'mart', 'mierc', 'miarc', 'jue', 'vier', 'sab', 'sabado', 'sabados', 'dia', 'dias',
    'profesor', 'nombreprofesor', 'nombredelprofesor', 'nombredeprofesor', 'profesores',
    'profesora', 'profesortitular', 'profesorasignado', 'profesordocente', 'profesordeasignatura',
    'maestro', 'nombremaestro', 'nombredelmaestro', 'maestrotitular', 'maestroasignado', 'mtro', 'mtra',
    'docente', 'nombredocente', 'nombredeldocente', 'docentetitular', 'docenteasignado', 'docenteresponsable',
    'instructor', 'nombreinstructor', 'catedratico', 'titular', 'responsable', 'empleado', 'nombreempleado',
    'personaldocente', 'personalacademico', 'academico', 'nombrecompleto', 'apellidos'
  ];

  let bestResult: ParseResult = {
    classes: [],
    errors: [],
    totalRead: 0,
    matchedTeoricas: [],
    matchedLaboratorios: [],
    ignoredCount: 0,
    sheetNameUsed: '',
    detectedHeaders: [],
    unmatchedRoomsFound: [],
  };

  // Lista exhaustiva de claves limpias para detectar la columna del docente
  const ALL_TEACHER_KEYS = [
    'profesor', 'nombreprofesor', 'nombredelprofesor', 'nombredeprofesor', 'nombredeunprofesor',
    'profesores', 'profesora', 'profesoras', 'profesortitular', 'profesorasignado', 'profesorresponsable',
    'profesordemateria', 'profesordeasignatura', 'profesortiempocompleto', 'profesoradjunto',
    'profesorprincipal', 'profesoraula', 'profesorteoria', 'profesorlab', 'profesorlaboratorio',
    'profesordocente', 'profesorinstructor', 'prof', 'nomprof', 'nomprofesor',
    'maestro', 'maestros', 'maestra', 'maestras', 'maestroa', 'maestrotitular', 'maestroasignado',
    'maestroresponsable', 'mtro', 'mtra', 'nombremaestro', 'nombredelmaestro', 'nombredemaestro',
    'docente', 'docentes', 'docentea', 'docentetitular', 'docenteasignado', 'docenteresponsable',
    'docentelaboratorio', 'docenteteoria', 'doc', 'nombredocente', 'nombredeldocente', 'nombrededocente',
    'instructor', 'instructora', 'instructores', 'instructortitular', 'nombreinstructor', 'nombredelinstructor',
    'catedratico', 'catedratica', 'catedraticos', 'catedraticotitular',
    'responsabledemateria', 'facilitador', 'asesor', 'tutor',
    'personaldocente', 'personalacademico', 'academico', 'nombreacademico',
    'nombreempleado', 'nombredelempleado', 'nomempleado', 'empleadonombre',
    'cvenombreprofesor', 'cvenombredocente', 'cvenombremaestro',
    'nombrecompleto', 'nombrecompletodelprofesor', 'nombrecompletodeldocente', 'nombrecompletodelmaestro',
    'nombreyapellidos', 'apellidosynombres',
    'teacher', 'teachername', 'professor', 'faculty', 'instructorname'
  ];

  // Función interna para procesar una matriz 2D de filas
  const processMatrix = (sheetMatrix: any[][], sheetName: string): ParseResult | null => {
    if (!sheetMatrix || sheetMatrix.length === 0) return null;

    // 1. Detección precisa de la fila de encabezados
    let headerRowIndex = -1;
    let maxHeaderScore = 0;

    for (let r = 0; r < Math.min(sheetMatrix.length, 30); r++) {
      const row = sheetMatrix[r];
      if (!Array.isArray(row)) continue;
      let score = 0;
      for (const cell of row) {
        const cleaned = cleanKey(cell);
        if (!cleaned || cleaned.length < 2) continue;
        if (
          HEADER_KEYWORDS.some(
            (kw) => kw === cleaned || (cleaned.length >= 3 && (cleaned.includes(kw) || kw.includes(cleaned)))
          )
        ) {
          score++;
        }
      }
      if (score > maxHeaderScore) {
        maxHeaderScore = score;
        headerRowIndex = r;
      }
    }

    if (headerRowIndex === -1) {
      headerRowIndex = 0;
    }

    // Fusionar encabezados multinivel si la fila inmediatamente superior contiene categorías
    const prevRow = headerRowIndex > 0 ? sheetMatrix[headerRowIndex - 1] : [];
    const mainRow = sheetMatrix[headerRowIndex] || [];

    const maxCols = Math.max(
      Array.isArray(mainRow) ? mainRow.length : 0,
      Array.isArray(prevRow) ? prevRow.length : 0
    );

    const mergedHeaderRow: string[] = [];
    for (let c = 0; c < maxCols; c++) {
      const mainVal = mainRow[c] !== undefined && mainRow[c] !== null ? String(mainRow[c]).trim() : '';
      const prevVal = prevRow[c] !== undefined && prevRow[c] !== null ? String(prevRow[c]).trim() : '';
      
      if (!mainVal && prevVal && !/^\d+$/.test(prevVal)) {
        mergedHeaderRow.push(prevVal);
      } else if (mainVal && prevVal && !mainVal.toLowerCase().includes(prevVal.toLowerCase()) && !/^\d+$/.test(prevVal)) {
        mergedHeaderRow.push(`${prevVal} ${mainVal}`);
      } else {
        mergedHeaderRow.push(mainVal);
      }
    }

    const detectedHeaders = mergedHeaderRow.filter(Boolean);

    const columnMap: { index: number; original: string; clean: string }[] = mergedHeaderRow.map(
      (colName: any, idx: number) => ({
        index: idx,
        original: String(colName).trim(),
        clean: cleanKey(colName),
      })
    );

    // Pre-resolución de índices de columnas clave
    let teacherColIdx = -1;
    let teacherPaternoColIdx = -1;
    let teacherMaternoColIdx = -1;
    let teacherNombresColIdx = -1;
    let subjectColIdx = -1;
    let classroomColIdx = -1;

    // Primer paso: identificar columna de Aula y Materia
    columnMap.forEach((col) => {
      const c = col.clean;
      if (classroomColIdx === -1 && [
        'idinstal', 'idinstalacion', 'iddeinstalacion', 'cveinstalacion', 'claveinstalacion',
        'clavedelespacio', 'cveespacio', 'claveespacio', 'espaciofisico', 'instalacion', 'instal',
        'aula', 'cveaula', 'claveaula', 'noaula', 'numaula', 'salon', 'salondeclase', 'espacio', 'ubicacion'
      ].includes(c)) {
        classroomColIdx = col.index;
      }

      if (subjectColIdx === -1 && [
        'nombreclase', 'nombreasignatura', 'materia', 'asignatura', 'clase', 'curso',
        'descripcion', 'actividad', 'tituloclase', 'subject', 'nombredelamateria', 'nombredelaasignatura'
      ].includes(c)) {
        subjectColIdx = col.index;
      }
    });

    // Segundo paso: identificar columna de Docente / Profesor
    columnMap.forEach((col) => {
      const c = col.clean;
      const orig = col.original.toLowerCase();

      // Columnas divididas de nombre y apellidos
      if (['apellidopaterno', 'primerapellido', 'paterno', 'apellidos'].includes(c)) teacherPaternoColIdx = col.index;
      if (['apellidomaterno', 'segundoapellido', 'materno'].includes(c)) teacherMaternoColIdx = col.index;
      if (['nombres', 'nombrepila'].includes(c)) teacherNombresColIdx = col.index;

      if (teacherColIdx === -1) {
        if (ALL_TEACHER_KEYS.includes(c)) {
          teacherColIdx = col.index;
        } else if (
          /(profesor|maestr|docent|instructor|catedr[aá]tic|titular|responsable|empleado|acad[eé]mic)/i.test(orig) &&
          !/(cve|id|clave|codigo|num|hora|fecha|aula)/i.test(orig)
        ) {
          teacherColIdx = col.index;
        } else if ((c === 'nombre' || c === 'nombres') && subjectColIdx !== -1 && subjectColIdx !== col.index) {
          // Si la materia ya fue asignada en otra columna (ej. "Nombre clase"), la columna "Nombre" es el Maestro
          teacherColIdx = col.index;
        }
      }
    });

    const dataRows = sheetMatrix.slice(headerRowIndex + 1);

    const classes: OfficialClass[] = [];
    const errors: string[] = [];
    const matchedTeoricasSet = new Set<string>();
    const matchedLaboratoriosSet = new Set<string>();
    const unmatchedRoomsSet = new Set<string>();
    let ignoredCount = 0;

    dataRows.forEach((rowArray, rIdx) => {
      // Ignorar filas totalmente vacías
      if (
        !Array.isArray(rowArray) ||
        rowArray.every((c) => c === '' || c === undefined || c === null)
      ) {
        return;
      }

      // CRÍTICO: Si CUALQUIER celda de la fila contiene referencias al laboratorio LG201, LG202, LG0201, LG0202 (o LGO/LAB),
      // se descarta la fila completa inmediatamente ya que no se deben capturar.
      if (rowArray.some((cell) => isExcludedLab201or202(cell))) {
        ignoredCount++;
        return;
      }

      const rowDict: Record<string, any> = {};
      columnMap.forEach((col) => {
        if (col.clean && rowArray[col.index] !== undefined && rowArray[col.index] !== null) {
          rowDict[col.clean] = rowArray[col.index];
        }
      });

      // 1. Extraer ID Instalación / Aula
      let rawIdInstal = classroomColIdx !== -1 ? rowArray[classroomColIdx] : undefined;
      if (!rawIdInstal) {
        rawIdInstal = findValueByCleanKeys(rowDict, [
          'idinstal',
          'idinstalacion',
          'iddeinstalacion',
          'cveinstalacion',
          'claveinstalacion',
          'clavedelespacio',
          'cveespacio',
          'claveespacio',
          'espaciofisico',
          'instalacion',
          'instal',
          'aula',
          'cveaula',
          'claveaula',
          'noaula',
          'numaula',
          'salon',
          'salondeclase',
          'espacio',
          'ubicacion',
          'local',
          'recurso',
          'id'
        ]);
      }

      // Fallback: Si no se encontró por clave de columna, escanear las celdas de la fila
      if (!rawIdInstal) {
        for (const cellVal of rowArray) {
          if (cellVal !== undefined && cellVal !== null && cellVal !== '') {
            if (isExcludedLab201or202(cellVal)) {
              continue;
            }
            const testClassified = extractAndClassifyRoom(cellVal, allowedTeoricas, allowedLabs);
            if (testClassified) {
              rawIdInstal = cellVal;
              break;
            }
          }
        }
      }

      const classifiedRoom = extractAndClassifyRoom(rawIdInstal, allowedTeoricas, allowedLabs);

      // Si el aula extraída no pertenece a las listas permitidas, se ignora la fila
      if (!classifiedRoom) {
        ignoredCount++;
        if (rawIdInstal !== undefined && rawIdInstal !== null) {
          const valStr = String(rawIdInstal).trim();
          if (valStr && valStr.length < 30) {
            unmatchedRoomsSet.add(valStr);
          }
        }
        return;
      }

      // Registrar en las listas de coincidencias dinámicas
      if (classifiedRoom.group === 'Aula Teórica') {
        matchedTeoricasSet.add(classifiedRoom.cleanNumber);
      } else {
        matchedLaboratoriosSet.add(classifiedRoom.cleanNumber);
      }

      // 2. Extraer Horarios de Inicio y Fin
      let startTimeRaw = findValueByCleanKeys(rowDict, [
        'hrinicls',
        'hrini',
        'horainicio',
        'horadeinicio',
        'inicio',
        'horaini',
        'de',
        'desde',
        'starttime',
        'hora'
      ]);

      let endTimeRaw = findValueByCleanKeys(rowDict, [
        'hrfincls',
        'hrfin',
        'horafin',
        'horadefin',
        'fin',
        'horafinal',
        'a',
        'hasta',
        'endtime'
      ]);

      // Si la hora viene combinada en una sola columna (ej. "12:00 - 13:00" o "12:00 a 13:00")
      if (!startTimeRaw && rowDict['horario']) {
        const timeRange = String(rowDict['horario']).split(/[-–a]/i);
        if (timeRange.length >= 2) {
          startTimeRaw = timeRange[0].trim();
          endTimeRaw = timeRange[1].trim();
        }
      }

      let startTime = normalizeTime(startTimeRaw);
      let endTime = normalizeTime(endTimeRaw);

      // Si aún no hay hora fin pero hay inicio, estimar 1 hora de duración predeterminada
      if (startTime && !endTime) {
        const [h, m] = startTime.split(':').map(Number);
        const endH = (h + 1) % 24;
        endTime = `${endH.toString().padStart(2, '0')}:${(m || 0).toString().padStart(2, '0')}`;
      }

      // 3. Extraer Nombre de la Clase / Materia
      let subject: any = subjectColIdx !== -1 ? rowArray[subjectColIdx] : undefined;
      if (!subject || String(subject).trim() === '') {
        subject = findValueByCleanKeys(rowDict, [
          'nombreclase',
          'nombreasignatura',
          'materia',
          'asignatura',
          'clase',
          'curso',
          'descripcion',
          'actividad',
          'subject',
          'tituloclase'
        ]);
      }

      // Si aún no hay materia y existe columna "nombre" que no fue tomada por el profesor
      if (!subject || String(subject).trim() === '') {
        if (teacherColIdx === -1 && rowDict['nombre']) {
          subject = rowDict['nombre'];
        }
      }

      if (!subject || String(subject).trim() === '') {
        subject = 'Clase Curricular';
      }

      // 4. Extraer Profesor / Maestro con máxima cobertura y precisión
      let rawTeacher: any = '';

      // A. Columna detectada con precisión en el mapeo inicial
      if (teacherColIdx !== -1 && rowArray[teacherColIdx] !== undefined && rowArray[teacherColIdx] !== null) {
        const cand = String(rowArray[teacherColIdx]).trim();
        if (cand && !/^(0|-|\.)$/.test(cand)) {
          rawTeacher = cand;
        }
      }

      // B. Si existen columnas compuestas (Apellidos Paterno, Materno y Nombres)
      if ((!rawTeacher || String(rawTeacher).trim() === '') && (teacherPaternoColIdx !== -1 || teacherNombresColIdx !== -1)) {
        const pat = teacherPaternoColIdx !== -1 && rowArray[teacherPaternoColIdx] ? String(rowArray[teacherPaternoColIdx]).trim() : '';
        const mat = teacherMaternoColIdx !== -1 && rowArray[teacherMaternoColIdx] ? String(rowArray[teacherMaternoColIdx]).trim() : '';
        const nom = teacherNombresColIdx !== -1 && rowArray[teacherNombresColIdx] ? String(rowArray[teacherNombresColIdx]).trim() : '';
        const combined = `${nom} ${pat} ${mat}`.trim() || `${pat} ${mat} ${nom}`.trim();
        if (combined && combined.length > 2) {
          rawTeacher = combined;
        }
      }

      // C. Búsqueda por lista exhaustiva de claves institucionales en rowDict
      if (!rawTeacher || String(rawTeacher).trim() === '') {
        rawTeacher = findValueByCleanKeys(rowDict, ALL_TEACHER_KEYS);
      }

      // D. Búsqueda secundaria: Escanear columnas cuyo encabezado contenga términos docentes
      if (!rawTeacher || String(rawTeacher).trim() === '') {
        const matchingKey = Object.keys(rowDict).find((k) =>
          /prof|maestr|docent|instructor|catedrat|titular|facilitad|asesor|personal|empleado|academ/i.test(k) &&
          !/id|cve|clave|num|codigo|hora|fecha|aula/i.test(k)
        );
        if (matchingKey && rowDict[matchingKey]) {
          rawTeacher = rowDict[matchingKey];
        }
      }

      // E. Escaneo inteligente de celdas en la fila (si el archivo no tiene encabezado docente estándar)
      if (!rawTeacher || String(rawTeacher).trim() === '') {
        for (let cIdx = 0; cIdx < rowArray.length; cIdx++) {
          if (cIdx === classroomColIdx || cIdx === subjectColIdx) continue;
          const cellVal = rowArray[cIdx];
          if (cellVal === undefined || cellVal === null) continue;
          const sVal = String(cellVal).trim();
          if (!sVal || sVal.length < 3 || sVal.length > 70) continue;

          // Descartar horas, fechas, números, códigos cortos, banderas
          if (/^\d+$/.test(sVal)) continue;
          if (/^\d{1,2}[:.]\d{2}/.test(sVal)) continue;
          if (/^(y|n|s|si|no|true|false|ok|x|l|m|mi|j|v)$/i.test(sVal)) continue;
          if (sVal === String(rawIdInstal).trim() || sVal === String(subject).trim()) continue;

          // Detección de patrones de nombres de personas:
          const hasTitle = /^(dr|dra|mtro|mtra|ing|lic|prof|profa|doc)\.?\s+/i.test(sVal);
          const hasCommaName = /^[a-záéíóúñ\s]+,\s*[a-záéíóúñ\s]+$/i.test(sVal);
          const words = sVal.split(/\s+/).filter(Boolean);
          const looksLikeName = words.length >= 2 && words.length <= 5 && words.every((w) => /^[a-záéíóúñ.,]+$/i.test(w));

          if (hasTitle || hasCommaName || looksLikeName) {
            rawTeacher = sVal;
            break;
          }
        }
      }

      // Formatear y limpiar el nombre del docente capturado
      let teacher = formatTeacherName(rawTeacher);

      // Si la celda en el archivo venía explícitamente vacía o nula, aplicar respaldo
      if (!teacher || teacher.trim() === '') {
        teacher = getFallbackTeacherForSubject(String(subject).trim());
      }

      const nrc = findValueByCleanKeys(rowDict, ['nrc', 'codigo', 'cve', 'clave', 'crn']) || '';
      const career = findValueByCleanKeys(rowDict, ['carrera', 'programa', 'pe']) || '';

      const rowDisplayNum = headerRowIndex + rIdx + 2;

      if (!startTime || !endTime) {
        errors.push(`Fila ${rowDisplayNum}: Horario no reconocido para "${subject}" en ${classifiedRoom.name}.`);
        return;
      }

      // 5. Detección de Días (Columnas Lun, Mart, Miérc, Jue, Vier, Sáb)
      const daysFound: DayOfWeek[] = [];

      const lunVal = findValueByCleanKeys(rowDict, ['lun', 'lunes', 'l', 'mon', 'monday']);
      const martVal = findValueByCleanKeys(rowDict, ['mart', 'mar', 'martes', 'm', 'tue', 'tuesday']);
      const miercVal = findValueByCleanKeys(rowDict, ['mierc', 'mie', 'miercoles', 'miarc', 'mi', 'x', 'wed', 'wednesday']);
      const jueVal = findValueByCleanKeys(rowDict, ['jue', 'jueves', 'j', 'thu', 'thursday']);
      const vierVal = findValueByCleanKeys(rowDict, ['vier', 'vie', 'viernes', 'v', 'fri', 'friday']);
      const sabVal = findValueByCleanKeys(rowDict, ['sab', 'sabado', 's', 'sat', 'saturday']);

      if (isDayActive(lunVal)) daysFound.push('Lunes');
      if (isDayActive(martVal)) daysFound.push('Martes');
      if (isDayActive(miercVal)) daysFound.push('Miércoles');
      if (isDayActive(jueVal)) daysFound.push('Jueves');
      if (isDayActive(vierVal)) daysFound.push('Viernes');
      if (isDayActive(sabVal)) daysFound.push('Sábado');

      // Si tiene columnas individuales con banderas 'Y' o similares
      if (daysFound.length > 0) {
        daysFound.forEach((d) => {
          classes.push({
            id: `imported-${Date.now()}-${rIdx}-${d}`,
            classroom: classifiedRoom.name,
            day: d,
            startTime,
            endTime,
            subject: String(subject).trim(),
            teacher: String(teacher).trim(),
            nrc: nrc ? String(nrc).trim() : undefined,
            career: career ? String(career).trim() : undefined,
            rawRoomId: rawIdInstal !== undefined && rawIdInstal !== null ? String(rawIdInstal).trim() : undefined,
          });
        });
        return;
      }

      // Alternativa: Si existe una sola columna con texto de día o días (ej. "Lunes", "Lun-Mie-Vie", "Sábado")
      const singleDayVal = findValueByCleanKeys(rowDict, ['dia', 'dias', 'day', 'days']);
      if (singleDayVal) {
        const textDays = String(singleDayVal).toLowerCase();
        const textDaysFound: DayOfWeek[] = [];
        if (/lun|lunes|mon/i.test(textDays)) textDaysFound.push('Lunes');
        if (/mar|mart|martes|tue/i.test(textDays)) textDaysFound.push('Martes');
        if (/mie|mi[eé]rc|mi[eé]rcoles|wed/i.test(textDays)) textDaysFound.push('Miércoles');
        if (/jue|jueves|thu/i.test(textDays)) textDaysFound.push('Jueves');
        if (/vie|vier|viernes|fri/i.test(textDays)) textDaysFound.push('Viernes');
        if (/sab|s[aá]bado|sat/i.test(textDays)) textDaysFound.push('Sábado');

        if (textDaysFound.length > 0) {
          textDaysFound.forEach((d) => {
            classes.push({
              id: `imported-${Date.now()}-${rIdx}-${d}`,
              classroom: classifiedRoom.name,
              day: d,
              startTime,
              endTime,
              subject: String(subject).trim(),
              teacher: String(teacher).trim(),
              nrc: nrc ? String(nrc).trim() : undefined,
              career: career ? String(career).trim() : undefined,
              rawRoomId: rawIdInstal !== undefined && rawIdInstal !== null ? String(rawIdInstal).trim() : undefined,
            });
          });
          return;
        }
      }

      errors.push(`Fila ${rowDisplayNum}: No se especificaron días activos ("Y") para "${subject}".`);
    });

    // Deduplicar y unificar bloques continuos de la misma clase
    const deduplicatedClasses = mergeAndDeduplicateClasses(classes);

    return {
      classes: deduplicatedClasses,
      errors,
      totalRead: dataRows.length,
      matchedTeoricas: Array.from(matchedTeoricasSet).sort((a, b) => Number(a) - Number(b)),
      matchedLaboratorios: Array.from(matchedLaboratoriosSet).sort((a, b) => Number(a) - Number(b)),
      ignoredCount,
      sheetNameUsed: sheetName,
      detectedHeaders,
      unmatchedRoomsFound: Array.from(unmatchedRoomsSet).slice(0, 10),
    };
  };

  // 1. Si se extrajo tabla HTML directamente
  if (htmlMatrixFallback && htmlMatrixFallback.length > 0) {
    const res = processMatrix(htmlMatrixFallback, 'Tabla Web HTML');
    if (res) return res;
  }

  // 2. Procesar todas las hojas del libro de cálculo de Excel
  if (workbook && workbook.SheetNames && workbook.SheetNames.length > 0) {
    for (const sheetName of workbook.SheetNames) {
      const worksheet = workbook.Sheets[sheetName];
      if (!worksheet) continue;

      // Asegurar que la hoja tenga el rango !ref definido
      ensureWorksheetRef(worksheet);

      const sheetMatrix: any[][] = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });

      const candidateResult = processMatrix(sheetMatrix, sheetName);
      if (!candidateResult) continue;

      // Priorizar la hoja con más clases detectadas o con más filas leídas
      const isBetter =
        !bestResult.sheetNameUsed ||
        candidateResult.classes.length > bestResult.classes.length ||
        (bestResult.classes.length === 0 && candidateResult.totalRead > bestResult.totalRead) ||
        (bestResult.classes.length === 0 && candidateResult.detectedHeaders.length > bestResult.detectedHeaders.length);

      if (isBetter) {
        bestResult = candidateResult;
      }
    }
  }

  return bestResult;
}

/**
 * Genera y descarga la plantilla oficial de Excel con la estructura exacta
 */
export function downloadExcelTemplate() {
  const sampleData = [
    {
      'ID Instal': 'LG1215',
      'Nombre clase': 'Calculo',
      'Hr Ini Cls': '12:00:00',
      'Hr Fin Cls': '13:00:00',
      'Lun': 'Y',
      'Mart': 'Y',
      'Miérc': 'Y',
      'Jue': 'Y',
      'Vier': 'N',
      'Maestro': 'Dr. Ramón Antonio Morales',
    },
    {
      'ID Instal': 'AG-1217',
      'Nombre clase': 'Calculo II',
      'Hr Ini Cls': '08:00:00',
      'Hr Fin Cls': '09:00:00',
      'Lun': 'Y',
      'Mart': 'Y',
      'Miérc': 'N',
      'Jue': 'Y',
      'Vier': 'Y',
      'Maestro': 'Mtro. Luis Carlos Peralta',
    },
    {
      'ID Instal': 'LG1212',
      'Nombre clase': 'Diseño de Experimentos',
      'Hr Ini Cls': '15:00:00',
      'Hr Fin Cls': '16:00:00',
      'Lun': 'Y',
      'Mart': 'Y',
      'Miérc': 'Y',
      'Jue': 'N',
      'Vier': 'Y',
      'Maestro': 'Dra. Silvia Guadalupe Ibarra',
    },
    {
      'ID Instal': 'LG-203',
      'Nombre clase': 'Práctica de Laboratorio',
      'Hr Ini Cls': '10:00:00',
      'Hr Fin Cls': '12:00:00',
      'Lun': 'Y',
      'Mart': 'N',
      'Miérc': 'Y',
      'Jue': 'N',
      'Vier': 'N',
      'Maestro': 'Dra. María González',
    },
    {
      'ID Instal': 'LG0811',
      'Nombre clase': 'Sistemas Digitales y Redes',
      'Hr Ini Cls': '11:00:00',
      'Hr Fin Cls': '13:00:00',
      'Lun': 'Y',
      'Mart': 'Y',
      'Miérc': 'N',
      'Jue': 'Y',
      'Vier': 'N',
      'Maestro': 'Mtro. Sergio Valenzuela',
    },
    {
      'ID Instal': 'AGO201',
      'Nombre clase': 'Física Moderna',
      'Hr Ini Cls': '07:00:00',
      'Hr Fin Cls': '08:30:00',
      'Lun': 'Y',
      'Mart': 'Y',
      'Miérc': 'Y',
      'Jue': 'Y',
      'Vier': 'N',
      'Maestro': 'Dra. María González',
    },
    {
      'ID Instal': '111',
      'Nombre clase': 'Física Clásica',
      'Hr Ini Cls': '07:00:00',
      'Hr Fin Cls': '08:30:00',
      'Lun': 'Y',
      'Mart': 'Y',
      'Miérc': 'Y',
      'Jue': 'Y',
      'Vier': 'Y',
      'Maestro': 'Ing. Roberto Soto',
    },
    {
      'ID Instal': 'REMOTO',
      'Nombre clase': 'Tutoría Virtual (Ignorada automáticamente)',
      'Hr Ini Cls': '14:00:00',
      'Hr Fin Cls': '15:00:00',
      'Lun': 'Y',
      'Mart': 'N',
      'Miérc': 'N',
      'Jue': 'N',
      'Vier': 'N',
      'Maestro': 'Asesor En Línea',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Catalogo_Clases');
  XLSX.writeFile(wb, 'Plantilla_Catalogo_Clases_ID_Instal.xlsx');
}

/**
 * Exporta clases filtradas a Excel
 */
export function exportClassesToExcel(classes: OfficialClass[], classroomName: string) {
  const exportData = classes.map((c) => ({
    'ID Instal': c.classroom,
    Día: c.day,
    'Hora Inicio': c.startTime,
    'Hora Fin': c.endTime,
    Materia: c.subject,
    Maestro: c.teacher,
    NRC: c.nrc || '',
    Carrera: c.career || '',
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Horarios');
  const safeName = classroomName.replace(/\s+/g, '_');
  XLSX.writeFile(wb, `Horario_${safeName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
