'use strict';

// ── SISTEMA DE AUTENTICACIÓN Y ROLES ──
const USUARIOS = {
    'Admin':    { password: 'admin',    rol: 'Admin',   rolLabel: 'Administrador', inicial: 'A' },
    'Gestor1':  { password: 'gestor1',  rol: 'Gestor',  rolLabel: 'Gestor',        inicial: 'G' },
    'Lector1':  { password: 'lector1',  rol: 'Lector',  rolLabel: 'Lector',        inicial: 'L' }
};

let sesionActual = null; // { usuario, rol, rolLabel, inicial }

// Registro de acciones (Admin)
let registroAcciones = [];

function intentarLogin() {
    const usuario  = document.getElementById('login-usuario').value.trim();
    const password = document.getElementById('login-password').value;
    const errEl    = document.getElementById('login-error');

    const datos = USUARIOS[usuario];
    if (datos && datos.password === password) {
        errEl.classList.remove('show');
        sesionActual = { usuario, ...datos };
        document.getElementById('login-screen').classList.remove('show');
        aplicarRolUI();
        inicializarFiltroFecha();
        actualizarTodoElSistema();
        inicializarOrdenamiento();
    } else {
        errEl.classList.add('show');
    }
}

// Permitir Enter en el login
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('login-password').addEventListener('keydown', e => {
        if (e.key === 'Enter') intentarLogin();
    });
    document.getElementById('login-usuario').addEventListener('keydown', e => {
        if (e.key === 'Enter') intentarLogin();
    });
});

function aplicarRolUI() {
    if (!sesionActual) return;
    // Sidebar footer
    document.getElementById('sidebar-avatar').textContent = sesionActual.inicial;
    document.getElementById('sidebar-nombre').textContent = sesionActual.usuario;
    document.getElementById('sidebar-rol').textContent    = sesionActual.rolLabel;

    // Pestaña Admin solo para Admin
    const btnAdmin = document.getElementById('menu-btn-admin');
    if (sesionActual.rol === 'Admin') {
        btnAdmin.style.display = '';
    } else {
        btnAdmin.style.display = 'none';
    }

    // Ir a inicio
    cambiarSeccion('sec-inicio', document.getElementById('menu-btn-inicio'));
}

function abrirModalPerfil() {
    if (!sesionActual) return;
    document.getElementById('mperfil-avatar').textContent  = sesionActual.inicial;
    document.getElementById('mperfil-nombre').textContent  = sesionActual.usuario;
    document.getElementById('mperfil-rol').textContent     = sesionActual.rolLabel;
    document.getElementById('mperfil-usuario').textContent = sesionActual.usuario;
    document.getElementById('mperfil-password').textContent = sesionActual.password;
    document.getElementById('modal-perfil').classList.add('show');
}

function cerrarModalPerfil() {
    document.getElementById('modal-perfil').classList.remove('show');
}

function cerrarSesion() {
    cerrarModalPerfil();
    sesionActual = null;
    // Limpiar campos login
    document.getElementById('login-usuario').value  = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').classList.remove('show');
    document.getElementById('login-screen').classList.add('show');
}

// Cuota amortización francesa: C = P·(r·(1+r)^n) / ((1+r)^n − 1)
// Tasa mensual: r = 24% anual / 12 = 2% = 0.02
function calcularCuota(P, n) {
    const r = 0.02;
    return Math.round(P * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) * 100) / 100;
}

// ── BASE DE DATOS DE SOLICITUDES ──
let bd_admin = [
    { id: '#001', dni: '1111', nombre: 'Juan García López',   importe: 8000,  plazo: 18, cuota: calcularCuota(8000,  18), estado: 'approved', fecha: '14 mar 2026' },
    { id: '#002', dni: '2222', nombre: 'María Martínez Ruiz', importe: 5000,  plazo: 12, cuota: calcularCuota(5000,  12), estado: 'approved', fecha: '01 jun 2026' },
    { id: '#003', dni: '3333', nombre: 'Pedro Castillo Mora', importe: 3000,  plazo:  6, cuota: calcularCuota(3000,   6), estado: 'pending',  fecha: '03 jun 2026' },
    { id: '#004', dni: '4444', nombre: 'Carlos Sosa Torres',  importe: 4500,  plazo: 12, cuota: calcularCuota(4500,  12), estado: 'approved', fecha: '05 jun 2026' },
    { id: '#005', dni: '5555', nombre: 'Ana Benítez Castro',  importe: 6000,  plazo:  9, cuota: calcularCuota(6000,   9), estado: 'rejected', fecha: '07 jun 2026' },
    { id: '#006', dni: '6666', nombre: 'Luisa Ortega Ortiz',  importe: 3500,  plazo:  6, cuota: calcularCuota(3500,   6), estado: 'pending',  fecha: '09 jun 2026' },
    { id: '#007', dni: '1111', nombre: 'Juan García López',   importe: 2000,  plazo:  3, cuota: calcularCuota(2000,   3), estado: 'approved', fecha: '11 jun 2026' },
    { id: '#008', dni: '7777', nombre: 'Roberto Gómez Paz',   importe: 7500,  plazo: 18, cuota: calcularCuota(7500,  18), estado: 'rejected', fecha: '13 jun 2026' },
    { id: '#009', dni: '8888', nombre: 'Elena Ríos Méndez',   importe: 9000,  plazo: 24, cuota: calcularCuota(9000,  24), estado: 'approved', fecha: '15 jun 2026' },
    { id: '#010', dni: '9999', nombre: 'Miguel Díaz Ramos',   importe: 4000,  plazo: 12, cuota: calcularCuota(4000,  12), estado: 'pending',  fecha: '18 jun 2026' }
];


const TASA_ANUAL = 0.24;

function calcularTotalDevolver(importe, plazo) {
    return calcularCuota(importe, plazo) * plazo;
}

function calcularFechaFinal(fechaTexto, plazoMeses) {
    const meses = { ene:0, feb:1, mar:2, abr:3, may:4, jun:5, jul:6, ago:7, sep:8, oct:9, nov:10, dic:11 };
    const mesesTexto = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const p = fechaTexto.split(' ');
    const fecha = new Date(parseInt(p[2]), meses[p[1].toLowerCase()] ?? 0, parseInt(p[0]));
    fecha.setMonth(fecha.getMonth() + plazoMeses);
    return `${fecha.getDate()} ${mesesTexto[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

// ── BASE DE DATOS DE CORREOS ──
let bd_correos = [
    { mail: 'demo@ejemplo.com', asunto: '¿Cómo solicito?', mensaje: 'Lorem......' },
    { mail: 'correo@ejemplo.com', asunto: '¡No me deja acceder!', mensaje: 'Lorem......' },
    { mail: 'mail@ejemplo.com', asunto: 'Reclamación', mensaje: 'Lorem......' }
];

// Estado de ordenamiento por tabla
const sortState = {
    solicitudes: { col: null, dir: 'asc' },
    docentes:    { col: null, dir: 'asc' }
};

// Cupos dinámicos por DNI para evitar saturación al 100%
function getCupo(dni) {
    const totalSolicitado = bd_admin
        .filter(s => s.dni === dni)
        .reduce((acc, s) => acc + s.importe, 0);

    return Math.max(Math.ceil(totalSolicitado * 1.35), 5000);
}

// Inicialización al cargar: solo prepara el login
document.addEventListener('DOMContentLoaded', () => {
    // La inicialización del sistema ocurre tras el login
});

// ── FILTRO MES / AÑO ──
function inicializarFiltroFecha() {
    const ahora = new Date();
    const mesActual  = ahora.getMonth();
    const anioActual = ahora.getFullYear();

    // Poblar selector de años con rango dinámico basado en bd_admin
    const anios = [...new Set(bd_admin.map(s => {
        const p = s.fecha.split(' ');
        return parseInt(p[2]);
    }))].sort((a, b) => a - b);

    // Asegurar que el año actual aparezca aunque no haya datos
    if (!anios.includes(anioActual)) anios.push(anioActual);
    anios.sort((a, b) => a - b);

    const selectAnio = document.getElementById('filtro-anio');
    selectAnio.innerHTML = '<option value="">Todos</option>';
    anios.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        selectAnio.appendChild(opt);
    });

    // Establecer mes y año actual como valores por defecto
    document.getElementById('filtro-mes').value  = String(mesActual);
    document.getElementById('filtro-anio').value = String(anioActual);

    actualizarBadgeFiltro();
}

function getFiltroFecha() {
    const mesVal  = document.getElementById('filtro-mes')?.value;
    const anioVal = document.getElementById('filtro-anio')?.value;
    return {
        mes:  mesVal  !== '' ? parseInt(mesVal)  : null,
        anio: anioVal !== '' ? parseInt(anioVal) : null
    };
}

function resetearFiltroFecha() {
    document.getElementById('filtro-mes').value  = '';
    document.getElementById('filtro-anio').value = '';
    actualizarBadgeFiltro();
    renderizarSeccionSolicitudes();
}

function actualizarBadgeFiltro() {
    const { mes, anio } = getFiltroFecha();
    const badge = document.getElementById('filtro-fecha-badge');
    if (!badge) return;
    const nombresMes = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    if (mes === null && anio === null) {
        badge.textContent = '';
        badge.style.display = 'none';
    } else {
        const partes = [];
        if (mes !== null)  partes.push(nombresMes[mes]);
        if (anio !== null) partes.push(anio);
        badge.textContent = partes.join(' ');
        badge.style.display = 'inline-flex';
    }
}

// Registra los listeners de click en encabezados ordenables
function inicializarOrdenamiento() {
    document.querySelectorAll('.admin-table th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const tabla = th.dataset.table;
            const col   = th.dataset.col;
            const estado = sortState[tabla];

            if (estado.col === col) {
                estado.dir = estado.dir === 'asc' ? 'desc' : 'asc';
            } else {
                estado.col = col;
                estado.dir = 'asc';
            }

            document.querySelectorAll(`.admin-table th.sortable[data-table="${tabla}"]`).forEach(h => {
                h.classList.remove('asc', 'desc');
            });
            th.classList.add(estado.dir);

            if (tabla === 'solicitudes') renderizarSeccionSolicitudes();
            if (tabla === 'docentes')    renderizarSeccionDocentes();
        });
    });
}

// Ordena un array según la columna y dirección indicadas
function ordenarDatos(datos, col, dir) {
    if (!col) return datos;
    return [...datos].sort((a, b) => {
        let va = a[col];
        let vb = b[col];

        if (col === 'cupo') {
            va = getCupo(a.dni);
            vb = getCupo(b.dni);
        }

        if (col === 'fecha') {
            const meses = { ene:0, feb:1, mar:2, abr:3, may:4, jun:5, jul:6, ago:7, sep:8, oct:9, nov:10, dic:11 };
            const parseF = str => {
                const p = str.split(' ');
                return new Date(parseInt(p[2]), meses[p[1].toLowerCase()] ?? 0, parseInt(p[0]));
            };
            va = parseF(va);
            vb = parseF(vb);
        }

        if (typeof va === 'number' && typeof vb === 'number') {
            return dir === 'asc' ? va - vb : vb - va;
        }
        const sa = String(va).toLowerCase();
        const sb = String(vb).toLowerCase();
        if (sa < sb) return dir === 'asc' ? -1 : 1;
        if (sa > sb) return dir === 'asc' ?  1 : -1;
        return 0;
    });
}

// FUNCIÓN MATRIZ: Sincroniza todas las tablas y secciones
function actualizarTodoElSistema() {
    actualizarMetricasGlobales();
    renderizarInicioRecientes();
    renderizarSeccionSolicitudes();
    renderizarSeccionDocentes();
    renderizarScoringPendientes();
    renderizarFichaResumen();
    renderizarAtencionPendientes();
}

// Enrutador de pestañas de navegación lateral
function cambiarSeccion(idSeccion, elementoBoton) {
    document.querySelectorAll('.admin-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(btn => btn.classList.remove('active'));
    document.getElementById(idSeccion).classList.add('active');
    elementoBoton.classList.add('active');
}

// Formateador de moneda
function formatMoneda(valor) {
    return 'L ' + valor.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 1. MÉTRICAS GLOBALES
function actualizarMetricasGlobales() {
    const ahora = new Date();
    const mesActual = ahora.getMonth();
    const anioActual = ahora.getFullYear();

    const meses = { ene:0, feb:1, mar:2, abr:3, may:4, jun:5, jul:6, ago:7, sep:8, oct:9, nov:10, dic:11 };
    const parseFecha = str => {
        const p = str.split(' ');
        return new Date(parseInt(p[2]), meses[p[1].toLowerCase()] ?? 0, parseInt(p[0]));
    };

    // Total solicitado del mes: solo solicitudes aprobadas del mes en curso
    const totalSolicitadoMes = bd_admin
        .filter(s => {
            const f = parseFecha(s.fecha);
            return s.estado === 'approved' && f.getMonth() === mesActual && f.getFullYear() === anioActual;
        })
        .reduce((acc, s) => acc + s.importe, 0);

    // Total a recibir este mes: cuotas de todos los creditos aprobados (no solo del mes)
    const totalRecibirMes = bd_admin
        .filter(s => {
            const f = parseFecha(s.fecha);
            return s.estado === 'approved' && f.getMonth() === mesActual && f.getFullYear() === anioActual;
        })
        .reduce((acc, s) => acc + s.cuota, 0);

    document.getElementById('kpi-totales').textContent    = bd_admin.length;
    document.getElementById('kpi-aprobadas').textContent  = formatMoneda(totalSolicitadoMes);
    document.getElementById('kpi-pendientes').textContent = formatMoneda(Math.round(totalRecibirMes * 100) / 100);
}

// Botones de acción o badge de estado
function obtenerCeldaAccionesOEstado(solicitud) {
    if (solicitud.estado === 'pending') {
        return `<button class="btn-action-review" onclick="abrirModalRevision('${solicitud.id}')">Revisar</button>`;
    }
    const label = solicitud.estado === 'approved' ? 'Aprobado' : 'Rechazado';
    return `<span class="status-badge ${solicitud.estado}">${label}</span>`;
}

// 2. INICIO: Últimas 5 solicitudes
function renderizarInicioRecientes() {
    const tbody = document.getElementById('tabla-recientes-body');
    tbody.innerHTML = '';
    bd_admin.slice(-5).reverse().forEach(s => {
        const tr = document.createElement('tr');
        const fechaFinal = calcularFechaFinal(s.fecha, s.plazo);
        const totalDevolver = calcularTotalDevolver(s.importe, s.plazo);
        const linea = generarLineaDeduccion(s);
        tr.innerHTML = `
            <td>${s.nombre}</td>
            <td>${s.fecha} / ${fechaFinal}</td>
            <td><strong>${formatMoneda(s.importe)}</strong></td>
            <td><strong>${formatMoneda(totalDevolver)}</strong></td>
            <td>${s.plazo} m / ${formatMoneda(s.cuota)}</td>
            <td>${obtenerCeldaAccionesOEstado(s)}</td>
        `;
        tbody.appendChild(tr);
        const trLinea = document.createElement('tr');
        trLinea.className = 'fila-deduccion';
        trLinea.innerHTML = `
            <td colspan="6" class="celda-deduccion">
                <span class="deduccion-label">Línea de deducción:</span>
                <code class="deduccion-codigo">${linea}</code>
            </td>
        `;
        tbody.appendChild(trLinea);
    });
}

// 3. SOLICITUDES: Listado completo con ordenamiento y filtro fecha
function renderizarSeccionSolicitudes() {
    actualizarBadgeFiltro();
    const tbody = document.getElementById('tabla-solicitudes-body');
    tbody.innerHTML = '';
    const { col, dir } = sortState.solicitudes;
    const termino = (document.getElementById('buscador-solicitudes')?.value || '').toLowerCase().trim();
    let datos = col ? ordenarDatos(bd_admin, col, dir) : bd_admin.slice().reverse();

    // Filtro por mes y año
    const { mes, anio } = getFiltroFecha();
    const mesesMap = { ene:0,feb:1,mar:2,abr:3,may:4,jun:5,jul:6,ago:7,sep:8,oct:9,nov:10,dic:11 };
    if (mes !== null || anio !== null) {
        datos = datos.filter(s => {
            const p = s.fecha.split(' ');
            const fMes  = mesesMap[p[1].toLowerCase()] ?? -1;
            const fAnio = parseInt(p[2]);
            const coincideMes  = mes  === null || fMes  === mes;
            const coincideAnio = anio === null || fAnio === anio;
            return coincideMes && coincideAnio;
        });
    }

    if (termino) datos = datos.filter(s => {
        const linea = generarLineaDeduccion(s);
        return s.id.toLowerCase().includes(termino) || s.nombre.toLowerCase().includes(termino) || linea.toLowerCase().includes(termino);
    });
    if (datos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--text-muted); padding: 2rem;">No hay solicitudes para el período seleccionado.</td></tr>`;
        return;
    }

    datos.forEach(s => {
        const label = s.estado === 'approved' ? 'Aprobado' : (s.estado === 'pending' ? 'Pendiente' : 'Rechazado');
        const tr = document.createElement('tr');
        const fechaFinal = calcularFechaFinal(s.fecha, s.plazo);
        const totalDevolver = calcularTotalDevolver(s.importe, s.plazo);

        const linea = generarLineaDeduccion(s);
        tr.innerHTML = `
            <td>${s.nombre}</td>
            <td>${s.fecha} / ${fechaFinal}</td>
            <td><strong>${formatMoneda(s.importe)}</strong></td>
            <td><strong>${formatMoneda(totalDevolver)}</strong></td>
            <td>${s.plazo} m / ${formatMoneda(s.cuota)}</td>
            <td>${obtenerCeldaAccionesOEstado(s)}</td>
        `;
        tbody.appendChild(tr);
        const trLinea = document.createElement('tr');
        trLinea.className = 'fila-deduccion';
        trLinea.innerHTML = `
            <td colspan="6" class="celda-deduccion">
                <span class="deduccion-label">Línea de deducción:</span>
                <code class="deduccion-codigo">${linea}</code>
            </td>
        `;
        tbody.appendChild(trLinea);
    });
}

// 4. DOCENTES: Base de clientes con ordenamiento
function renderizarSeccionDocentes() {
    const tbody = document.getElementById('tabla-docentes-body');
    tbody.innerHTML = '';

    let docentesUnicos = [];
    const dnisVistos = new Set();
    bd_admin.forEach(s => {
        if (!dnisVistos.has(s.dni)) {
            dnisVistos.add(s.dni);
            docentesUnicos.push({ dni: s.dni, nombre: s.nombre });
        }
    });

    const { col, dir } = sortState.docentes;
    if (col) docentesUnicos = ordenarDatos(docentesUnicos, col, dir);

    const termino = (document.getElementById('buscador-docentes')?.value || '').toLowerCase().trim();
    if (termino) docentesUnicos = docentesUnicos.filter(d => d.dni.toLowerCase().includes(termino) || d.nombre.toLowerCase().includes(termino));

    docentesUnicos.forEach(d => {
        const limite = getCupo(d.dni);
        const totalPrestado = bd_admin
            .filter(s => s.dni === d.dni && s.estado === 'approved')
            .reduce((acc, s) => acc + s.importe, 0);
        const porcentaje = Math.min(Math.round((totalPrestado / limite) * 100), 100);

        let barColor;
        if (porcentaje < 50)       barColor = '#10B459';
        else if (porcentaje < 80)  barColor = '#F59E0B';
        else                        barColor = '#EF4444';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${d.dni}</code></td>
            <td>${d.nombre}</td>
            <td><strong>${formatMoneda(limite)}</strong></td>
            <td>
                <div class="cupo-bar-wrapper">
                    <div class="cupo-bar-track">
                        <div class="cupo-bar-fill" style="width:${porcentaje}%; background-color:${barColor};"></div>
                    </div>
                    <span class="cupo-bar-label" style="color:${barColor};">${porcentaje}%</span>
                </div>
            </td>
            <td><span class="fake-link" onclick="abrirModalDocumentos()">Ver Documentos (6)</span></td>
            <td><span class="fake-link" onclick="abrirModalHistorial('${d.dni}')">Ver historial completo →</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// 5. SCORING: Cola de pendientes
function renderizarScoringPendientes() {
    const tbody = document.getElementById('tabla-scoring-pendientes-body');
    tbody.innerHTML = '';
    const termino = (document.getElementById('buscador-revision')?.value || '').toLowerCase().trim();
    let pendientes = bd_admin.filter(s => s.estado === 'pending');
    if (termino) pendientes = pendientes.filter(s => s.nombre.toLowerCase().includes(termino));
    if (pendientes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color: var(--text-muted); padding: 1.5rem;">No hay solicitudes pendientes en el motor analítico de scoring.</td></tr>`;
        return;
    }
    pendientes.forEach(s => {
        const linea = generarLineaDeduccion(s);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${s.nombre}</td>
            <td><strong>${formatMoneda(s.importe)}</strong></td>
            <td>${s.plazo} meses · Cuota mensual de ${formatMoneda(s.cuota)}</td>
            <td>
                <button class="btn-action-review" onclick="abrirModalRevision('${s.id}')">Revisar</button>
            </td>
        `;
        tbody.appendChild(tr);
        const trLinea = document.createElement('tr');
        trLinea.className = 'fila-deduccion';
        trLinea.innerHTML = `
            <td colspan="4" class="celda-deduccion">
                <span class="deduccion-label">Línea de deducción:</span>
                <code class="deduccion-codigo">${linea}</code>
            </td>
        `;
        tbody.appendChild(trLinea);
    });
}

// 6. FICHA MENSUAL: Tabla resumen
function generarLineaDeduccion(s) {
    // Formato: AAAAMM (6) + DNI/13 dígitos (13) + Código (6) + Monto en centavos/18 dígitos (18) = 43 chars
    const ahora = new Date();
    const anio  = String(ahora.getFullYear());
    const mes   = String(ahora.getMonth() + 1).padStart(2, '0');
    const periodo = anio + mes; // 6 chars

    const dni13 = String(s.dni).padStart(13, '0'); // 13 chars

    const codigo = '001800'; // 6 chars — código de deducción estándar

    const montoCentavos = Math.round(s.cuota * 100);
    const monto18 = String(montoCentavos).padStart(18, '0'); // 18 chars

    return periodo + dni13 + codigo + monto18; // 43 chars
}

function renderizarFichaResumen() {
    const tbody = document.getElementById('tabla-ficha-resumen-body');
    tbody.innerHTML = '';
    const termino = (document.getElementById('buscador-ficha')?.value || '').toLowerCase().trim();
    let datos = bd_admin;
    if (termino) {
        datos = datos.filter(s => {
            const linea = generarLineaDeduccion(s);
            return s.nombre.toLowerCase().includes(termino) || linea.toLowerCase().includes(termino);
        });
    }
    datos.forEach(s => {
        const label = s.estado === 'approved' ? 'Aprobado' : (s.estado === 'pending' ? 'Pendiente' : 'Rechazado');
        const linea = generarLineaDeduccion(s);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${s.nombre}</td>
            <td>${formatMoneda(s.importe)}</td>
            <td><strong>${formatMoneda(s.cuota)} / mes</strong></td>
            <td><span class="status-badge ${s.estado}">${label}</span></td>
        `;
        tbody.appendChild(tr);

        // Fila secundaria: línea de archivo plano de deducciones
        const trLinea = document.createElement('tr');
        trLinea.className = 'fila-deduccion';
        trLinea.innerHTML = `
            <td colspan="4" class="celda-deduccion">
                <span class="deduccion-label">Línea de deducción:</span>
                <code class="deduccion-codigo">${linea}</code>
            </td>
        `;
        tbody.appendChild(trLinea);
    });
}

// 7. ATENCIÓN AL CLIENTE: Cola de pendientes
function renderizarAtencionPendientes() {
    const tbody = document.getElementById('tabla-atencion-pendientes-body');
    tbody.innerHTML = '';
    const pendientes = bd_correos;
    if (pendientes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color: var(--text-muted); padding: 1.5rem;">No hay solicitudes pendientes en el motor analítico de atencion.</td></tr>`;
        return;
    }
    pendientes.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${s.mail}</code></td>
            <td>${s.asunto}</td>
            <td><strong>${s.mensaje}</strong></td>
        `;
        tbody.appendChild(tr);
    });
}

// CAMBIO DE ESTADO Y REFRESCO GLOBAL
function procesarCambioEstado(idSolicitud, nuevoEstado) {
    const solicitud = bd_admin.find(s => s.id === idSolicitud);
    if (solicitud) {
        solicitud.estado = nuevoEstado;
        actualizarTodoElSistema();
    }
}


function abrirModalDocumentos() {
    const documentos = [
        { nombre: "Fotocopia del DNI.", tipo: "PDF/Imagen" },
        { nombre: "Fotocopia del RTN (Registro Tributario Nacional).", tipo: "PDF/Imagen" },
        { nombre: "Fotocopia de un recibo de servicio público vigente.", tipo: "PDF/Imagen" },
        { nombre: "Fotocopia de la libreta bancaria (nombre de la institución y número de cuenta).", tipo: "PDF/Imagen" },
        { nombre: "Voucher de pago del último mes.", tipo: "PDF/Imagen" },
        { nombre: "Carné de afiliado a AMAJUPENH (original y fotocopia legible), si procede.", tipo: "PDF/Imagen" }
    ];

    const lista = document.getElementById('lista-documentos-modal');
    lista.innerHTML = documentos.map(doc => `
        <div class="documento-item">
            <div class="documento-nombre">${doc.nombre}</div>
            <div class="documento-tipo">${doc.tipo}</div>
        </div>
    `).join('');

    document.getElementById('modal-documentos').classList.add('show');
}

function cerrarModalDocumentos() {
    document.getElementById('modal-documentos').classList.remove('show');
}


function abrirModalHistorial(dni) {
    const historiales = {
        "1111": [
            { fecha: "12 feb 2026", importe: "L 4,500.00", plazo: "12 meses", estado: "Aprobado" },
            { fecha: "08 nov 2025", importe: "L 2,000.00", plazo: "6 meses", estado: "Aprobado" },
            { fecha: "21 ago 2025", importe: "L 3,500.00", plazo: "9 meses", estado: "Rechazado" }
        ],
        "2222": [
            { fecha: "18 ene 2026", importe: "L 5,000.00", plazo: "12 meses", estado: "Aprobado" },
            { fecha: "10 oct 2025", importe: "L 2,800.00", plazo: "6 meses", estado: "Rechazado" }
        ],
        "3333": [
            { fecha: "03 dic 2025", importe: "L 3,000.00", plazo: "6 meses", estado: "Aprobado" },
            { fecha: "14 jul 2025", importe: "L 1,500.00", plazo: "3 meses", estado: "Aprobado" }
        ]
    };

    const historial = historiales[dni] || [
        { fecha: "15 feb 2026", importe: "L 2,500.00", plazo: "6 meses", estado: "Aprobado" },
        { fecha: "11 sep 2025", importe: "L 1,800.00", plazo: "3 meses", estado: "Rechazado" }
    ];

    const lista = document.getElementById('lista-historial-modal');
    lista.innerHTML = historial.map(item => `
        <div class="documento-item">
            <div class="documento-nombre"><strong>${item.fecha}</strong></div>
            <div class="documento-tipo">Importe: ${item.importe} · Plazo: ${item.plazo} · Estado: ${item.estado}</div>
        </div>
    `).join('');

    document.getElementById('modal-historial').classList.add('show');
}

function cerrarModalHistorial() {
    document.getElementById('modal-historial').classList.remove('show');
}

// MODAL DE REVISIÓN
function abrirModalRevision(idSolicitud) {
    const s = bd_admin.find(x => x.id === idSolicitud);
    if (!s) return;

    document.getElementById('revision-id').textContent      = generarLineaDeduccion(s);
    document.getElementById('revision-nombre').textContent  = s.nombre;
    document.getElementById('revision-correo').textContent  = 'demo@ejemplo.com';
    document.getElementById('revision-importe').textContent = formatMoneda(s.importe);
    document.getElementById('revision-plazo').textContent   = s.plazo + ' meses · Cuota de ' + formatMoneda(s.cuota) + '/mes';
    document.getElementById('revision-total').textContent = formatMoneda(calcularTotalDevolver(s.importe, s.plazo));
    document.getElementById('revision-causa').textContent   =
        'Lorem ipsum';

    document.getElementById('modal-revision').dataset.idActivo = idSolicitud;

    // Control de permisos: Lector no puede aprobar/rechazar
    const esLector = sesionActual && sesionActual.rol === 'Lector';
    const btnAprobar  = document.getElementById('btn-rev-aprobar');
    const btnRechazar = document.getElementById('btn-rev-rechazar');
    if (esLector) {
        btnAprobar.classList.add('disabled');
        btnRechazar.classList.add('disabled');
        btnAprobar.title  = 'No tienes permisos para aprobar solicitudes';
        btnRechazar.title = 'No tienes permisos para rechazar solicitudes';
    } else {
        btnAprobar.classList.remove('disabled');
        btnRechazar.classList.remove('disabled');
        btnAprobar.title  = '';
        btnRechazar.title = '';
    }

    document.getElementById('modal-revision').classList.add('show');
}

function cerrarModalRevision() {
    document.getElementById('modal-revision').classList.remove('show');
}

function accionDesdeRevision(nuevoEstado) {
    const id = document.getElementById('modal-revision').dataset.idActivo;
    if (!id) return;

    // Guardar en registro de acciones
    const solicitud = bd_admin.find(s => s.id === id);
    if (solicitud) {
        const ahora = new Date();
        const hora  = ahora.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        const fecha = ahora.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
        registroAcciones.unshift({
            usuario:  sesionActual ? sesionActual.usuario : 'Desconocido',
            accion:   nuevoEstado === 'approved' ? 'aprobó' : 'rechazó',
            estado:   nuevoEstado,
            idSol:    generarLineaDeduccion(solicitud),
            nombre:   solicitud.nombre,
            importe:  solicitud.importe,
            timestamp: `${fecha} a las ${hora}`
        });
    }

    cerrarModalRevision();
    procesarCambioEstado(id, nuevoEstado);
    renderizarAdmin();
}

function renderizarAdmin() {
    const container = document.getElementById('log-acciones-container');
    if (!container) return;
    if (registroAcciones.length === 0) {
        container.innerHTML = '<div class="log-empty">No hay acciones registradas todavía.</div>';
        return;
    }
    container.innerHTML = registroAcciones.map(entry => `
        <div class="log-entry">
            <div class="log-dot ${entry.estado}"></div>
            <div class="log-meta">
                <div class="log-accion">
                    <span class="log-usuario">${entry.usuario}</span>
                    ${entry.accion} la solicitud de ${entry.nombre} por <strong>${formatMoneda(entry.importe)}</strong>
                    <div style="font-size:0.78em; color: var(--text-muted); margin-top:2px; font-family: monospace; word-break: break-all;">Línea de deducción: ${entry.idSol}</div>
                </div>
                <div class="log-tiempo">${entry.timestamp}</div>
            </div>
            <span class="status-badge ${entry.estado}">${entry.estado === 'approved' ? 'Aprobado' : 'Rechazado'}</span>
        </div>
    `).join('');
}
