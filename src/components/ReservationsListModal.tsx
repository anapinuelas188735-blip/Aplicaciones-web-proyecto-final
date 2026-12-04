import React, { useState } from 'react';
import { 
  BookmarkCheck, 
  Trash2, 
  X, 
  Calendar, 
  Clock, 
  Building2, 
  User, 
  PlusCircle,
  Search
} from 'lucide-react';
import { ClassroomReservation } from '../types';

interface ReservationsListModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservations: ClassroomReservation[];
  onDeleteReservation: (id: string) => void;
  onNewReservation: () => void;
}

export const ReservationsListModal: React.FC<ReservationsListModalProps> = ({
  isOpen,
  onClose,
  reservations,
  onDeleteReservation,
  onNewReservation,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filtered = reservations
    .filter(
      (r) =>
        r.applicant.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.classroom.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.technician && r.technician.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.reason && r.reason.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#1e3a8a] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-700 rounded-lg">
              <BookmarkCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Apartados de Aulas Registrados</h3>
              <p className="text-xs text-blue-200">
                Programación independiente del catálogo oficial de clases
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-blue-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por solicitante, aula o motivo..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            onClick={() => {
              onClose();
              onNewReservation();
            }}
            className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 shadow-xs"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Nuevo Apartado</span>
          </button>
        </div>

        {/* List */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-gray-500 space-y-2">
              <Calendar className="w-10 h-10 mx-auto text-gray-300" />
              <p className="font-medium text-sm">No hay apartados registrados con ese criterio.</p>
              <p className="text-xs text-gray-400">
                Los apartados que realices aparecerán listados aquí y bloquearán la disponibilidad del aula.
              </p>
            </div>
          ) : (
            filtered.map((res) => {
              const start = new Date(res.startDateTime);
              const end = new Date(res.endDateTime);

              return (
                <div
                  key={res.id}
                  className="p-4 rounded-xl border border-gray-200 hover:border-blue-300 bg-white shadow-2xs hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-gray-900">{res.classroom}</span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        👤 Técnico: {res.technician || 'Audiovisual'}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 text-emerald-800">
                        {res.status}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-blue-900 flex items-center space-x-1.5">
                      <User className="w-3.5 h-3.5 text-blue-600" />
                      <span>Apartado para: <strong>{res.applicant}</strong></span>
                    </div>

                    {res.reason && (
                      <p className="text-xs text-gray-600">{res.reason}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500 pt-0.5">
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span>
                          {start.toLocaleDateString('es-MX', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span>
                          {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                          {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center sm:self-center">
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar el apartado de "${res.applicant}" en ${res.classroom}?`)) {
                          onDeleteReservation(res.id);
                        }
                      }}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar apartado y liberar horario"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <span>Total: {filtered.length} apartados registrados</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg font-semibold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
