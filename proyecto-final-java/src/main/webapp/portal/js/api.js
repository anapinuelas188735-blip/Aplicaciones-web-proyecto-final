/**
 * Cliente HTTP moderno desacoplado usando fetch + async/await + try/catch y JWT.
 */

const API_BASE = '../api';
const TOKEN_STORAGE_KEY = 'aulas_jwt_token';

export const getStoredToken = () => window.localStorage.getItem(TOKEN_STORAGE_KEY);

export const saveToken = (token) => window.localStorage.setItem(TOKEN_STORAGE_KEY, token);

export const clearToken = () => window.localStorage.removeItem(TOKEN_STORAGE_KEY);

async function requestJson(path, options = {}) {
    const token = getStoredToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || `Error HTTP ${response.status}`);
    }
    return data;
}

export const loginJwt = async (username, password) => {
    const data = await requestJson('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
    });
    if (data.token) saveToken(data.token);
    return data;
};

export const fetchEdificios = async () => requestJson('/edificios');

export const fetchAulas = async ({ edificioId = '', tipo = '', capacidadMin = '', q = '' } = {}) => {
    const params = new URLSearchParams();
    if (edificioId) params.set('edificioId', edificioId);
    if (tipo) params.set('tipo', tipo);
    if (capacidadMin) params.set('capacidadMin', capacidadMin);
    if (q) params.set('q', q);
    const qs = params.toString();
    return requestJson(`/aulas${qs ? `?${qs}` : ''}`);
};

export const fetchHorarioAula = async (aulaId) => requestJson(`/horarios?aulaId=${encodeURIComponent(aulaId)}`);

export const fetchApartados = async () => requestJson('/apartados');

export const createApartado = async (payload) =>
    requestJson('/apartados', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const deleteApartado = async (id) =>
    requestJson(`/apartados/${encodeURIComponent(id)}`, {
        method: 'DELETE',
    });
