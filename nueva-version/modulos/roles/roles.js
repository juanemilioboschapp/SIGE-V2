let listaRolesCache = [];
let modalRolInstancia = null;

async function inicializarRoles() {
    const modalEl = document.getElementById('modalRol');
    modalRolInstancia = bootstrap.Modal.getOrCreateInstance(modalEl);

    document.getElementById('btnNuevoRol').addEventListener('click', abrirModalNuevoRol);
    document.getElementById('frmRol').addEventListener('submit', guardarRolForm);
    document.getElementById('txtBuscarRol').addEventListener('input', filtrarTablaRoles);

    await cargarTablaRoles();
}

async function cargarTablaRoles() {
    listaRolesCache = await obtenerRoles();
    renderizarTablaRoles(listaRolesCache);
}

function renderizarTablaRoles(lista) {
    const tbody = document.getElementById('tbodyRoles');
    if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">No hay roles registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map((r, idx) => {
        const badgeEstado = r.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';

        return `
            <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="fw-semibold">${r.nombre_rol}</td>
                <td class="text-center">${badgeEstado}</td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="editarRol(${r.id_rol})" title="Editar rol">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filtrarTablaRoles() {
    const filtro = document.getElementById('txtBuscarRol').value.toLowerCase().trim();
    const filtrados = listaRolesCache.filter(r =>
        r.nombre_rol.toLowerCase().includes(filtro)
    );
    renderizarTablaRoles(filtrados);
}

function abrirModalNuevoRol() {
    document.getElementById('frmRol').reset();
    document.getElementById('idRol').value = '';
    document.getElementById('tituloModalRol').textContent = 'Nuevo Rol';
    document.getElementById('rolActivo').checked = true;
    modalRolInstancia.show();
}

function editarRol(idRol) {
    const r = listaRolesCache.find(item => item.id_rol === idRol);
    if (!r) return;

    document.getElementById('idRol').value = r.id_rol;
    document.getElementById('tituloModalRol').textContent = 'Editar Rol';
    document.getElementById('rolNombre').value = r.nombre_rol;
    document.getElementById('rolActivo').checked = r.activo;
    modalRolInstancia.show();
}

async function guardarRolForm(e) {
    e.preventDefault();

    const idRol = document.getElementById('idRol').value;
    const datos = {
        nombre_rol: document.getElementById('rolNombre').value.trim(),
        activo: document.getElementById('rolActivo').checked
    };

    const resultado = idRol
        ? await actualizarRol(idRol, datos)
        : await crearRol(datos);

    if (resultado.error) {
        const mensaje = resultado.error.code === '23505'
            ? 'Ya existe un rol con ese nombre.'
            : (resultado.error.message || 'No se pudo guardar el rol.');
        Swal.fire('Error', mensaje, 'error');
        return;
    }

    modalRolInstancia.hide();
    Swal.fire('Guardado', 'Rol guardado correctamente.', 'success');
    await cargarTablaRoles();
}

window.inicializarRoles = inicializarRoles;
window.editarRol = editarRol;
