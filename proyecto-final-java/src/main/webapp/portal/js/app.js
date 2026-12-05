import {
    loginJwt,
    fetchEdificios,
    fetchAulas,
    fetchHorarioAula,
    fetchApartados,
    createApartado,
    deleteApartado,
    getStoredToken,
    clearToken,
} from './api.js';

/**
 * Aplicacion principal del portal publico en JavaScript moderno puro.
 * Demuestra: let/const, funciones flecha, clases, desestructuracion,
 * manipulacion directa del DOM, manejo del objeto event y objetos del BOM
 * (window, location, navigator, screen y window.localStorage).
 */
class PortalAulasApp {
    constructor() {
        this.diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        this.franjas = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '16:00', '18:00'];
        this.aulas = [];
    }

    init() {
        this.mostrarInfoBom();
        this.actualizarBadgeJwt();
        this.registrarEventos();
        this.cargarDatosIniciales();
    }

    /** Uso explicito de objetos del BOM: window, location, navigator y screen */
    mostrarInfoBom() {
        const bomEl = document.getElementById('bom-info');
        const { hostname, pathname } = window.location;
        const { width, height } = window.screen;
        const { language } = window.navigator;
        bomEl.textContent = `Host: ${hostname || 'localhost'} (${pathname}) • Pantalla: ${width}x${height}px • Idioma: ${language}`;
    }

    actualizarBadgeJwt() {
        const badge = document.getElementById('jwt-badge');
        const tieneToken = Boolean(getStoredToken());
        badge.textContent = tieneToken ? 'Token JWT Activo' : 'Sin token JWT';
        badge.className = `badge ${tieneToken ? 'badge-ok' : 'badge-warn'}`;
    }

    mostrarFeedback(containerId, mensaje, esError = false) {
        const container = document.getElementById(containerId);
        while (container.firstChild) {
            container.removeChild(container.firstChild);
        }
        const div = document.createElement('div');
        div.className = `alert ${esError ? 'alert-error' : 'alert-success'}`;
        div.textContent = mensaje;
        container.appendChild(div);
    }

    registrarEventos() {
        document.getElementById('jwt-login-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            const username = document.getElementById('jwt-user').value.trim();
            const password = document.getElementById('jwt-pass').value;
            try {
                const { nombreCompleto, rol } = await loginJwt(username, password);
                this.actualizarBadgeJwt();
                this.mostrarFeedback('jwt-feedback', `Sesión JWT iniciada como ${nombreCompleto} (${rol}).`);
                await this.cargarApartados();
            } catch (err) {
                this.mostrarFeedback('jwt-feedback', err.message, true);
            }
        });

        document.getElementById('btn-logout-jwt').addEventListener('click', () => {
            clearToken();
            this.actualizarBadgeJwt();
            this.mostrarFeedback('jwt-feedback', 'Token JWT eliminado de localStorage.');
            const listEl = document.getElementById('apartados-list');
            while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
        });

        document.getElementById('search-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            await this.buscarAulas();
        });

        document.getElementById('schedule-aula-select').addEventListener('change', async (event) => {
            const aulaId = event.target.value;
            if (aulaId) await this.cargarHorario(aulaId);
        });

        document.getElementById('reservation-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            await this.enviarApartado(event);
        });

        document.getElementById('btn-refresh-apartados').addEventListener('click', async () => {
            await this.cargarApartados();
        });
    }

    async cargarDatosIniciales() {
        try {
            const edificios = await fetchEdificios();
            const selEdificio = document.getElementById('filter-edificio');
            edificios.forEach(({ id, nombre }) => {
                const opt = document.createElement('option');
                opt.value = id;
                opt.textContent = nombre;
                selEdificio.appendChild(opt);
            });

            await this.buscarAulas();

            if (getStoredToken()) {
                await this.cargarApartados();
            }
        } catch (err) {
            this.mostrarFeedback('jwt-feedback', `No se pudo conectar con la API REST: ${err.message}`, true);
        }
    }

    async buscarAulas() {
        const loadingEl = document.getElementById('loading-aulas');
        loadingEl.hidden = false;

        try {
            const filters = {
                edificioId: document.getElementById('filter-edificio').value,
                tipo: document.getElementById('filter-tipo').value,
                capacidadMin: document.getElementById('filter-capacidad').value,
                q: document.getElementById('filter-texto').value,
            };

            this.aulas = await fetchAulas(filters);
            this.renderAulasPorEdificio(this.aulas);
            this.poblarSelectoresAula(this.aulas);

            if (this.aulas.length > 0) {
                await this.cargarHorario(this.aulas[0].id);
            }
        } catch (err) {
            this.mostrarFeedback('reservation-feedback', `Error al consultar aulas: ${err.message}`, true);
        } finally {
            loadingEl.hidden = true;
        }
    }

    renderAulasPorEdificio(aulas) {
        const container = document.getElementById('aulas-por-edificio');
        while (container.firstChild) container.removeChild(container.firstChild);

        if (aulas.length === 0) {
            const p = document.createElement('p');
            p.textContent = 'No se encontraron aulas con los filtros seleccionados.';
            container.appendChild(p);
            return;
        }

        const agrupadas = aulas.reduce((acc, aula) => {
            const key = aula.edificioNombre || 'Otro';
            if (!acc[key]) acc[key] = [];
            acc[key].push(aula);
            return acc;
        }, {});

        Object.entries(agrupadas).forEach(([edificio, items]) => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'building-group';

            const title = document.createElement('h3');
            title.className = 'building-subtitle';
            title.textContent = `${edificio} (${items.length})`;
            groupDiv.appendChild(title);

            const grid = document.createElement('div');
            grid.className = 'grid-aulas';

            items.forEach(({ id, nombre, tipo, capacidad, tieneCanon, tieneClima, tienePantallas }) => {
                const card = document.createElement('article');
                const h4 = document.createElement('h4');
                h4.textContent = nombre;

                const meta = document.createElement('p');
                meta.className = 'muted-text';
                meta.textContent = `${tipo} • ${capacidad} personas`;

                const equip = document.createElement('p');
                equip.className = 'muted-text';
                const specs = [];
                if (tieneCanon) specs.push('Cañón');
                if (tieneClima) specs.push('Clima');
                if (tienePantallas) specs.push('Pantallas');
                equip.textContent = specs.join(' • ') || 'Equipamiento básico';

                const btnVer = document.createElement('button');
                btnVer.type = 'button';
                btnVer.className = 'btn-secondary';
                btnVer.textContent = 'Ver Horario';
                btnVer.addEventListener('click', () => {
                    document.getElementById('schedule-aula-select').value = String(id);
                    this.cargarHorario(id);
                });

                card.appendChild(h4);
                card.appendChild(meta);
                card.appendChild(equip);
                card.appendChild(btnVer);
                grid.appendChild(card);
            });

            groupDiv.appendChild(grid);
            container.appendChild(groupDiv);
        });
    }

    poblarSelectoresAula(aulas) {
        const selects = [
            document.getElementById('schedule-aula-select'),
            document.getElementById('res-aula'),
        ];
        selects.forEach((sel) => {
            const prev = sel.value;
            while (sel.firstChild) sel.removeChild(sel.firstChild);
            aulas.forEach(({ id, nombre, edificioNombre }) => {
                const opt = document.createElement('option');
                opt.value = String(id);
                opt.textContent = `${nombre} — ${edificioNombre}`;
                sel.appendChild(opt);
            });
            if (prev) sel.value = prev;
        });
    }

    async cargarHorario(aulaId) {
        const tbody = document.getElementById('tbody-horario');
        while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

        try {
            const { clasesOficiales = [], apartados = [] } = await fetchHorarioAula(aulaId);

            this.franjas.forEach((hora) => {
                const tr = document.createElement('tr');
                const tdHora = document.createElement('td');
                tdHora.textContent = this.formato12h(hora);
                tr.appendChild(tdHora);

                this.diasSemana.forEach((dia) => {
                    const td = document.createElement('td');
                    const clase = clasesOficiales.find(
                        (c) => c.diaSemana === dia && hora >= c.horaInicio && hora < c.horaFin
                    );

                    if (clase) {
                        td.className = 'cell-class';
                        td.textContent = `${clase.materia} (${clase.docente})`;
                    } else {
                        const apartado = apartados.find((ap) => {
                            const d = new Date(`${ap.fecha}T12:00:00`).getDay();
                            const mapDias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
                            return mapDias[d] === dia && hora >= ap.horaInicio && hora < ap.horaFin && ap.estado === 'Confirmado';
                        });

                        if (apartado) {
                            td.className = 'cell-res';
                            td.textContent = `${apartado.solicitante} (${apartado.fecha})`;
                        } else {
                            td.textContent = 'Libre';
                        }
                    }
                    tr.appendChild(td);
                });

                tbody.appendChild(tr);
            });
        } catch (err) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 7;
            td.textContent = `Error al cargar horario: ${err.message}`;
            tr.appendChild(td);
            tbody.appendChild(tr);
        }
    }

    async enviarApartado(event) {
        const form = event.target;
        const tipoChecked = form.querySelector('input[name="tipoEvento"]:checked');
        const archivoInput = document.getElementById('res-archivo');

        const payload = {
            aulaId: Number(document.getElementById('res-aula').value),
            solicitante: document.getElementById('res-solicitante').value.trim(),
            correoSolicitante: document.getElementById('res-correo').value.trim(),
            fecha: document.getElementById('res-fecha').value,
            horaInicio: document.getElementById('res-inicio').value,
            horaFin: document.getElementById('res-fin').value,
            tipoEvento: tipoChecked ? tipoChecked.value : 'Clase Extra',
            requiereSoporteAv: document.getElementById('res-soporte').checked,
            motivo: document.getElementById('res-motivo').value.trim(),
            archivoAdjunto: archivoInput.files[0] ? archivoInput.files[0].name : null,
        };

        try {
            const creado = await createApartado(payload);
            this.mostrarFeedback('reservation-feedback', `Apartado #${creado.id} registrado correctamente para ${creado.fecha}.`);
            form.reset();
            await this.cargarApartados();
            await this.cargarHorario(payload.aulaId);
        } catch (err) {
            this.mostrarFeedback('reservation-feedback', err.message, true);
        }
    }

    async cargarApartados() {
        const container = document.getElementById('apartados-list');
        while (container.firstChild) container.removeChild(container.firstChild);

        try {
            const apartados = await fetchApartados();
            if (apartados.length === 0) {
                const p = document.createElement('p');
                p.textContent = 'No hay apartados registrados.';
                container.appendChild(p);
                return;
            }

            apartados.forEach(({ id, aulaNombre, fecha, horaInicio, horaFin, solicitante, motivo, estado }) => {
                const card = document.createElement('article');
                card.className = 'stat-card';

                const h3 = document.createElement('h3');
                h3.textContent = `${aulaNombre} — ${fecha}`;

                const pInfo = document.createElement('p');
                pInfo.className = 'muted-text';
                pInfo.textContent = `${this.formato12h(horaInicio)} a ${this.formato12h(horaFin)} • ${solicitante}`;

                const pMotivo = document.createElement('p');
                pMotivo.textContent = `${motivo} (${estado})`;

                const btnDel = document.createElement('button');
                btnDel.type = 'button';
                btnDel.className = 'btn-danger';
                btnDel.textContent = 'Cancelar Apartado';
                btnDel.addEventListener('click', async () => {
                    try {
                        await deleteApartado(id);
                        card.remove();
                    } catch (err) {
                        this.mostrarFeedback('reservation-feedback', err.message, true);
                    }
                });

                card.appendChild(h3);
                card.appendChild(pInfo);
                card.appendChild(pMotivo);
                card.appendChild(btnDel);
                container.appendChild(card);
            });
        } catch (err) {
            const p = document.createElement('p');
            p.className = 'muted-text';
            p.textContent = `Inicia sesión JWT arriba para consultar o gestionar apartados (${err.message}).`;
            container.appendChild(p);
        }
    }

    formato12h(time24) {
        const [hStr, mStr] = time24.split(':');
        const h = Number(hStr);
        const period = h >= 12 ? 'p. m.' : 'a. m.';
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return `${h12}:${mStr} ${period}`;
    }
}

const app = new PortalAulasApp();
document.addEventListener('DOMContentLoaded', () => app.init());
