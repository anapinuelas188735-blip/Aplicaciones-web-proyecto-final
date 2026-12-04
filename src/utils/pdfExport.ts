import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ClassroomInfo, OfficialClass, ClassroomReservation, DayOfWeek, TimeSlot } from '../types';
import { generateTimeSlots, DAYS_OF_WEEK, timeToMinutes, isSlotOccupiedByClass, sortClassroomsNaturally } from './scheduleUtils';

export interface PdfExportOptions {
  building: string; // "Edificio 100", "Edificio 1200", "CUM", o "all"
  classrooms: ClassroomInfo[];
  officialClasses: OfficialClass[];
  reservations?: ClassroomReservation[];
  includeSaturday?: boolean;
  includeReservations?: boolean;
  catalogFileName?: string;
}

/**
 * Genera y descarga un archivo PDF institucional con los horarios de todas las aulas
 * del edificio seleccionado (o todos los edificios), con soporte para Sábado.
 */
export async function exportClassroomsToPdf({
  building,
  classrooms,
  officialClasses,
  reservations = [],
  includeSaturday = true,
  includeReservations = false,
  catalogFileName = 'Catálogo Oficial de Clases',
}: PdfExportOptions): Promise<void> {
  // 1. Filtrar aulas del edificio
  const filteredClassrooms = classrooms.filter((cls) => {
    if (building === 'all') return true;
    return cls.building.toLowerCase() === building.toLowerCase();
  });

  if (filteredClassrooms.length === 0) {
    throw new Error(`No se encontraron aulas registradas para el edificio seleccionado ("${building}").`);
  }

  // Ordenar aulas en orden natural (111, 112, 113...)
  const selectedClassrooms = sortClassroomsNaturally(filteredClassrooms);

  // 2. Inicializar documento en orientación Horizontal (Landscape) para cuadrículas completas
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'letter', // 279.4 x 215.9 mm
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const days: DayOfWeek[] = includeSaturday
    ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
    : ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

  const timeSlots = generateTimeSlots();

  const buildingTitle = building === 'all' ? 'Todos los Edificios' : building;
  const generationDate = new Date().toLocaleDateString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Iterar por cada aula del edificio
  for (let idx = 0; idx < selectedClassrooms.length; idx++) {
    const classroom = selectedClassrooms[idx];

    // En páginas posteriores a la primera, añadir nueva página
    if (idx > 0) {
      doc.addPage();
    }

    // --- ENCABEZADO INSTITUCIONAL DE LA PÁGINA ---
    // Barra superior institucional azul ITSON
    doc.setFillColor(0, 119, 200); // #0077c8
    doc.rect(0, 0, pageWidth, 22, 'F');

    // Título Principal
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('INSTITUTO TECNOLÓGICO DE SONORA', 14, 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`SISTEMA DE GESTIÓN Y DISPONIBILIDAD DE AULAS • HORARIO OFICIAL - ${buildingTitle.toUpperCase()}`, 14, 17);

    // Fecha en la esquina superior derecha
    doc.setFontSize(8);
    doc.text(generationDate, pageWidth - 14, 10, { align: 'right' });
    doc.text(`Catálogo: ${catalogFileName}`, pageWidth - 14, 17, { align: 'right' });

    // --- TARJETA DE METADATOS DEL AULA ---
    const cardY = 26;
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.roundedRect(14, cardY, pageWidth - 28, 16, 2, 2, 'FD');

    // Nombre del aula destacado
    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(classroom.name, 18, cardY + 7);

    // Badge de tipo y edificio
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 119, 200);
    doc.text(`${classroom.building} • ${classroom.type}`, 18, cardY + 12);

    // Equipamiento y características a la derecha
    const equipList: string[] = [];
    if (classroom.hasProjector) equipList.push('Proyector');
    if (classroom.hasAirConditioning) equipList.push('Clima');
    if (classroom.hasScreens) equipList.push('Pantallas');
    if (classroom.hasTables) equipList.push('Mesas');
    if (classroom.hasDeskChairs) equipList.push('Mesa-bancos');
    if (classroom.hasChairs) equipList.push('Sillas');

    const equipStr = equipList.length > 0 ? equipList.join(' • ') : 'Básico';

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(`Capacidad: ${classroom.capacity} alumnos`, pageWidth - 20, cardY + 7, { align: 'right' });
    doc.text(`Equipamiento: ${equipStr}`, pageWidth - 20, cardY + 12, { align: 'right' });

    // --- CLASES OFICIALES DEL AULA ---
    const roomClasses = officialClasses.filter(
      (c) => c.classroom.toLowerCase() === classroom.name.toLowerCase()
    );

    const roomReservations = includeReservations
      ? reservations.filter(
          (r) => r.classroom.toLowerCase() === classroom.name.toLowerCase() && r.status !== 'Cancelado'
        )
      : [];

    // --- CONSTRUCCIÓN DE LA TABLA SEMANAL ---
    // Encabezados de columnas
    const tableHeaders = ['Horario', ...days];

    // Filas: para cada bloque de tiempo de 30 minutos
    const tableBody: any[][] = [];

    timeSlots.forEach((slot) => {
      const timeLabel = `${slot.startDisplay} - ${slot.endDisplay}\n${slot.startPeriod.toUpperCase()}`;
      const row: any[] = [timeLabel];

      days.forEach((day) => {
        // Buscar si hay clase oficial programada
        const classInSlot = roomClasses.find((cls) => cls.day === day && isSlotOccupiedByClass(slot.time24, cls));

        if (classInSlot) {
          const teacherShort = classInSlot.teacher.length > 26 ? `${classInSlot.teacher.slice(0, 24)}...` : classInSlot.teacher;
          const subjectShort = classInSlot.subject.length > 30 ? `${classInSlot.subject.slice(0, 28)}...` : classInSlot.subject;
          row.push({
            content: `${subjectShort}\n${teacherShort}`,
            styles: {
              fillColor: [230, 244, 234], // emerald-50
              textColor: [13, 101, 45],   // emerald-900
              fontStyle: 'bold',
            },
          });
          return;
        }

        // Buscar si hay apartado temporal
        if (includeReservations) {
          // Si el día coincide (aproximación por día de semana del apartado)
          const resInSlot = roomReservations.find((r) => {
            const rStart = new Date(r.startDateTime);
            const rDays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            const rDay = rDays[rStart.getDay()];
            if (rDay !== day) return false;
            const rStartMins = rStart.getHours() * 60 + rStart.getMinutes();
            const rEnd = new Date(r.endDateTime);
            const rEndMins = rEnd.getHours() * 60 + rEnd.getMinutes();
            const slotMins = timeToMinutes(slot.time24);
            return slotMins >= rStartMins && slotMins < rEndMins;
          });

          if (resInSlot) {
            row.push({
              content: `[Apartado]\n${resInSlot.applicant}`,
              styles: {
                fillColor: [254, 243, 199], // amber-100
                textColor: [146, 64, 14],   // amber-800
                fontStyle: 'bold',
              },
            });
            return;
          }
        }

        // Si está libre
        row.push({
          content: 'Libre',
          styles: {
            fillColor: [255, 255, 255],
            textColor: [148, 163, 184], // slate-400
            fontStyle: 'normal',
          },
        });
      });

      tableBody.push(row);
    });

    // Ancho de columnas calculado
    const timeColWidth = 24;
    const dayColWidth = (pageWidth - 28 - timeColWidth) / days.length;

    const columnStyles: Record<number, any> = {
      0: { cellWidth: timeColWidth, halign: 'center', valign: 'middle', fontStyle: 'bold' },
    };
    days.forEach((_, dIdx) => {
      columnStyles[dIdx + 1] = { cellWidth: dayColWidth, halign: 'center', valign: 'middle' };
    });

    // Renderizado con autoTable
    autoTable(doc, {
      startY: cardY + 19,
      head: [tableHeaders],
      body: tableBody,
      margin: { left: 14, right: 14, bottom: 12 },
      tableWidth: pageWidth - 28,
      theme: 'grid',
      styles: {
        fontSize: 6.5,
        cellPadding: 1,
        overflow: 'linebreak',
        lineColor: [203, 213, 225], // slate-300
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [30, 58, 138], // blue-900
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle',
      },
      didDrawPage: (data) => {
        // Pie de página institucional en cada hoja
        const pageNum = doc.getNumberOfPages();
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184); // slate-400
        doc.text(
          `Página ${pageNum} • ${classroom.name} (${classroom.building}) • Horario con día Sábado incluido • Instituto Tecnológico de Sonora`,
          14,
          pageHeight - 5
        );
        doc.text(
          `Documento Oficial de Distribución de Horarios`,
          pageWidth - 14,
          pageHeight - 5,
          { align: 'right' }
        );
      },
    });
  }

  // Descarga directa del archivo PDF
  const safeBuildingName = buildingTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Horarios_${safeBuildingName}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
