import React from 'react';
import { Shield } from 'lucide-react';

interface CamouflagedAdminButtonProps {
  onClick: () => void;
  isAdmin: boolean;
}

export const CamouflagedAdminButton: React.FC<CamouflagedAdminButtonProps> = ({
  onClick,
  isAdmin,
}) => {
  return (
    <button
      onClick={onClick}
      type="button"
      title={isAdmin ? "Panel de Administrador (Activo)" : "Información del sistema v2.6.4"}
      aria-label="Panel del Sistema"
      className={`fixed bottom-2.5 right-2.5 z-40 transition-all duration-300 rounded-lg px-2 py-1 text-[10.5px] font-mono select-none flex items-center space-x-1.5 backdrop-blur-xs ${
        isAdmin
          ? 'bg-emerald-900/90 hover:bg-emerald-950 text-emerald-200 border border-emerald-500/40 shadow-sm opacity-90 hover:opacity-100 cursor-pointer'
          : 'bg-gray-200/40 hover:bg-white text-gray-400 hover:text-gray-700 border border-transparent hover:border-gray-300 opacity-35 hover:opacity-100 cursor-pointer shadow-none hover:shadow-xs'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isAdmin ? 'bg-emerald-400 animate-pulse' : 'bg-gray-400'}`} />
      <span>{isAdmin ? 'ADMIN • v2.6' : 'v2.6.4'}</span>
      {isAdmin && <Shield className="w-3 h-3 text-emerald-300" />}
    </button>
  );
};
