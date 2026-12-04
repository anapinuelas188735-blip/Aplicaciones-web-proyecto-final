import React, { useState } from 'react';
import { Building2, Lock, User, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (userRole: 'TecnicoAudiovisual') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  // Usuario ya predeterminado tal como solicitó el usuario
  const [username, setUsername] = useState('TecnicoAudiovisual');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    setTimeout(() => {
      // Validación estricta solicitada:
      // Usuario: TecnicoAudiovisual, Contraseña: Ravlab2026
      if (username.trim() === 'TecnicoAudiovisual' && password === 'Ravlab2026') {
        setIsLoading(false);
        onLoginSuccess('TecnicoAudiovisual');
      } else {
        setIsLoading(false);
        if (username.trim() !== 'TecnicoAudiovisual') {
          setError('El nombre de usuario es incorrecto.');
        } else {
          setError('Contraseña incorrecta. Por favor verifique sus credenciales.');
        }
      }
    }, 300);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a192f] via-[#003e6b] to-[#0077c8] flex items-center justify-center p-4 sm:p-6 font-sans antialiased relative overflow-hidden">
      {/* Elementos visuales de fondo */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Cabecera institucional */}
        <div className="bg-[#0077c8] px-7 py-8 text-white text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
          
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/15 border border-white/25 shadow-inner mb-3">
            <Building2 className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Gestión de Aulas
          </h1>
          <p className="text-xs text-blue-100 font-medium mt-1">
            Préstamo y Disponibilidad Horaria • Portal de Acceso
          </p>

          <div className="mt-3 inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-semibold text-blue-50">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            <span>Sistema Institucional ITSON</span>
          </div>
        </div>

        {/* Formulario */}
        <div className="p-7 sm:p-8 space-y-5">
          <div className="text-center space-y-1">
            <h2 className="text-lg font-bold text-gray-900">
              Iniciar Sesión
            </h2>
            <p className="text-xs text-gray-500">
              Ingresa tus credenciales para acceder al sistema
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Campo Usuario (predeterminado) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 text-sm bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] transition-all font-medium text-gray-900"
                  placeholder="Usuario asignado"
                />
              </div>
            </div>

            {/* Campo Contraseña */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0077c8] focus:border-[#0077c8] transition-all font-medium text-gray-900"
                  placeholder="Ingresa tu contraseña"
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

            {/* Botón de envío */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-[#0077c8] hover:bg-[#005a96] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading ? (
                <span>Verificando acceso...</span>
              ) : (
                <>
                  <span>Ingresar al Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Información rápida de perfil */}
          <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
            <span className="flex items-center space-x-1.5 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Rol asignado: Técnico Audiovisual</span>
            </span>
            <span className="font-mono text-gray-400">v2.6.4</span>
          </div>
        </div>
      </div>
    </div>
  );
};
