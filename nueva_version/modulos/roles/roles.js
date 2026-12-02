let listaRolesCache = [];
let catalogoPermisosCache = [];
let rolSeleccionadoId = null;

async function inicializarRoles() {
    rolSeleccionadoId = null;
    catalogoPermisosCache = await obtenerPermisosDisponibles();
    await cargarTablaRoles();

    document.getElementById('btnNuevoRol').onclick = () => {
        document.getElementById('tituloModalRol').textContent = 'Nuevo Rol';
        document.getElementById('idRol').value = '';
        document.getElementById('rolNombre').value = '';
        document.getElementById('rolActivo').checked = true;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('modalRol')).show();
    };

    document.getElementById('txtBuscarRol').oninput = (e) => {
        const texto = e.target.value.toLowerCase().trim();
        const filtrados = listaRolesCache.filter(r => r.nombre_rol.toLowerCase().includes(texto));
        renderizarTablaRoles(filtrados);
    };

    document.getElementById('frmRol').onsubmit = async (e) => {
        e.preventDefault();
        const id = document.getElementById('idRol').value;
        const datos = {
            nombre_rol: document.getElementById('rolNombre').value.trim(),
            activo: document.getElementById('rolActivo').checked
        };

        const res = id ? await actualizarRol(id, datos) : await crearRol(datos);
        if (res.error) {
            Swal.fire('Error', res.error.message, 'error');
            return;
        }

        bootstrap.Modal.getInstance(document.getElementById('modalRol')).hide();
        Swal.fire('Guardado', 'Rol guardado correctamente.', 'success');
        await cargarTablaRoles();
    };

    document.getElementById('btnMarcarTodos').onclick = () => {
        document.querySelectorAll('.chk-permiso-rol, .chk-grupo-rol').forEach(c => c.checked = true);
    };

    document.getElementById('btnDesmarcarTodos').onclick = () => {
        document.querySelectorAll('.chk-permiso-rol, .chk-grupo-rol').forEach(c => c.checked = false);
    };

    document.getElementById('btnGuardarPermisos').onclick = async () => {
        if (!rolSeleccionadoId) return;

        const idsActivos = Array.from(document.querySelectorAll('.chk-permiso-rol:checked'))
            .map(c => parseInt(c.value, 10));

        const { error } = await guardarPermisosRol(rolSeleccionadoId, idsActivos, catalogoPermisosCache);
        if (error) {
            Swal.fire('Error', 'No se pudieron guardar los menús del rol.', 'error');
            return;
        }

        Swal.fire('Guardado', 'Los menús del rol se actualizaron correctamente.', 'success');

        // Refrescar permisos en la barra superior
        const sesion = (await supabaseClient.auth.getSession()).data.session;
        if (sesion) await aplicarPermisosMenu(sesion.user.email);

        // Limpiar selección y dejar el panel de menús en blanco
        limpiarPanelPermisosRol();
    };
}

function limpiarPanelPermisosRol() {
    rolSeleccionadoId = null;
    document.getElementById('lblRolSeleccionado').textContent = 'Ninguno';
    document.getElementById('btnMarcarTodos').disabled = true;
    document.getElementById('btnDesmarcarTodos').disabled = true;
    document.getElementById('btnGuardarPermisos').disabled = true;

    document.getElementById('contenedorPermisosRol').innerHTML = `
        <div class="text-center text-muted py-5">
            <i class="bi bi-hand-index-thumb fs-2 d-block mb-2"></i>
            Haz clic en un rol de la tabla (o en el ícono <i class="bi bi-key"></i>) para configurar sus menús activos.
        </div>
    `;

    renderizarTablaRoles(listaRolesCache);
}

async function cargarTablaRoles() {
    listaRolesCache = await obtenerRoles();
    renderizarTablaRoles(listaRolesCache);
}

function renderizarTablaRoles(roles) {
    const tbody = document.getElementById('tbodyRoles');
    tbody.innerHTML = '';

    if (!roles.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">No hay roles registrados.</td></tr>';
        return;
    }

    roles.forEach((rol, idx) => {
        const tr = document.createElement('tr');
        if (rol.id_rol === rolSeleccionadoId) tr.classList.add('table-primary');
        tr.style.cursor = 'pointer';

        tr.innerHTML = `
            <td class="text-center">${idx + 1}</td>
            <td class="fw-semibold">${rol.nombre_rol}</td>
            <td class="text-center">
                ${rol.activo
                    ? '<span class="badge bg-success">Activo</span>'
                    : '<span class="badge bg-danger">Inactivo</span>'}
            </td>
            <td class="text-center text-nowrap">
                <button type="button" class="btn btn-sm btn-outline-primary py-0 px-1 btn-permisos-rol" title="Configurar Menús">
                    <i class="bi bi-key"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1 btn-editar-rol" title="Editar Rol">
                    <i class="bi bi-pencil"></i>
                </button>
            </td>
        `;

        tr.addEventListener('click', (e) => {
            if (e.target.closest('.btn-editar-rol')) return;
            seleccionarRolParaPermisos(rol);
        });

        tr.querySelector('.btn-editar-rol').addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('tituloModalRol').textContent = 'Editar Rol';
            document.getElementById('idRol').value = rol.id_rol;
            document.getElementById('rolNombre').value = rol.nombre_rol;
            document.getElementById('rolActivo').checked = rol.activo;
            bootstrap.Modal.getOrCreateInstance(document.getElementById('modalRol')).show();
        });

        tbody.appendChild(tr);
    });
}

async function seleccionarRolParaPermisos(rol) {
    rolSeleccionadoId = rol.id_rol;
    document.getElementById('lblRolSeleccionado').textContent = rol.nombre_rol;
    document.getElementById('btnMarcarTodos').disabled = false;
    document.getElementById('btnDesmarcarTodos').disabled = false;
    document.getElementById('btnGuardarPermisos').disabled = false;

    renderizarTablaRoles(listaRolesCache);

    const contenedor = document.getElementById('contenedorPermisosRol');
    contenedor.innerHTML = '<div class="text-center text-muted py-4">Cargando menús...</div>';

    const idsPermitidos = await obtenerPermisosPorRol(rol.id_rol);

    const grupos = {};
    document.querySelectorAll('#menuPrincipalNavbar [data-modulo]').forEach(enlace => {
        const modulo = enlace.getAttribute('data-modulo');
        const texto = enlace.textContent.trim();
        const dropdown = enlace.closest('.dropdown');
        const grupo = dropdown
            ? dropdown.querySelector('.dropdown-toggle').textContent.trim()
            : 'Principal';

        const permisoDb = catalogoPermisosCache.find(p => p.modulo === modulo);
        if (!permisoDb) return;

        if (!grupos[grupo]) grupos[grupo] = [];
        grupos[grupo].push({
            id_permiso: permisoDb.id_permiso,
            etiqueta: texto
        });
    });

    const row = document.createElement('div');
    row.className = 'row g-3';

    Object.entries(grupos).forEach(([nombreGrupo, items], idxGrupo) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';

        // Encendido si AL MENOS UNO de los submenús está activo
        const algunoMarcado = items.some(item => idsPermitidos.includes(item.id_permiso));

        const switchesHtml = items.map(item => {
            const checked = idsPermitidos.includes(item.id_permiso) ? 'checked' : '';
            return `
                <div class="form-check form-switch mb-2">
                    <input class="form-check-input chk-permiso-rol" type="checkbox"
                           data-grupo="grupo_${idxGrupo}"
                           value="${item.id_permiso}" id="chkPerm_${item.id_permiso}" ${checked}>
                    <label class="form-check-label small" for="chkPerm_${item.id_permiso}">${item.etiqueta}</label>
                </div>
            `;
        }).join('');

        col.innerHTML = `
            <div class="border rounded p-2 h-100 bg-light tarjeta-grupo-permisos">
                <div class="d-flex justify-content-between align-items-center border-bottom pb-1 mb-2">
                    <span class="fw-bold text-primary small">${nombreGrupo}</span>
                    <div class="form-check form-switch m-0" title="Activar/Desactivar todo ${nombreGrupo}">
                        <input class="form-check-input chk-grupo-rol" type="checkbox"
                               id="chkGrupo_${idxGrupo}" data-grupo="grupo_${idxGrupo}" ${algunoMarcado ? 'checked' : ''}>
                    </div>
                </div>
                ${switchesHtml}
            </div>
        `;
        row.appendChild(col);
    });

    contenedor.innerHTML = '';
    contenedor.appendChild(row);

    // Eventos para activar/desactivar todo un menú completo
    contenedor.querySelectorAll('.chk-grupo-rol').forEach(chkGrupo => {
        chkGrupo.addEventListener('change', function () {
            const grupoId = this.dataset.grupo;
            contenedor.querySelectorAll(`.chk-permiso-rol[data-grupo="${grupoId}"]`).forEach(chkHijo => {
                chkHijo.checked = this.checked;
            });
        });
    });

    // Sincronizar el switch del grupo: permanece encendido mientras haya al menos 1 hijo activo
    contenedor.querySelectorAll('.chk-permiso-rol').forEach(chkHijo => {
        chkHijo.addEventListener('change', function () {
            const grupoId = this.dataset.grupo;
            const hijos = Array.from(contenedor.querySelectorAll(`.chk-permiso-rol[data-grupo="${grupoId}"]`));
            const chkPadre = contenedor.querySelector(`.chk-grupo-rol[data-grupo="${grupoId}"]`);
            if (chkPadre) {
                chkPadre.checked = hijos.some(h => h.checked);
            }
        });
    });
}

