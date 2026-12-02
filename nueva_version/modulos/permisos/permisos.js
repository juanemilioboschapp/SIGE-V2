let listaPermisosGlobal = [];

async function inicializarPermisos() {
    listaPermisosGlobal = await obtenerTodosLosPermisos();
    renderizarTablaPermisos(listaPermisosGlobal);
}

function renderizarTablaPermisos(datos) {
    const tbody = document.getElementById('tbodyPermisos');
    tbody.innerHTML = '';

    datos.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${p.id_permiso}</td>
            <td class="fw-semibold">${p.modulo}</td>
            <td><span class="badge bg-secondary">${p.accion}</span></td>
            <td class="text-center">
                ${p.activo
                    ? '<span class="badge bg-success">Activo</span>'
                    : '<span class="badge bg-danger">Inactivo</span>'}
            </td>
            <td class="text-center">
                <button class="btn btn-sm btn-outline-primary py-0 px-2"
                        onclick="editarPermisoModal(${p.id_permiso}, '${p.modulo}', '${p.accion}', ${p.activo})">
                    <i class="bi bi-pencil"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filtrarTablaPermisos() {
    const texto = document.getElementById('buscarPermisoInput').value.toLowerCase().trim();
    const filtrados = listaPermisosGlobal.filter(p =>
        p.modulo.toLowerCase().includes(texto) ||
        p.accion.toLowerCase().includes(texto)
    );
    renderizarTablaPermisos(filtrados);
}

function abrirModalNuevoPermiso() {
    document.getElementById('modalPermisoTitulo').textContent = 'Nuevo Permiso';
    document.getElementById('permisoId').value = '';
    document.getElementById('permisoModulo').value = '';
    document.getElementById('permisoAccion').value = 'ver';
    document.getElementById('permisoActivo').checked = true;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPermiso')).show();
}

function editarPermisoModal(id, modulo, accion, activo) {
    document.getElementById('modalPermisoTitulo').textContent = 'Editar Permiso';
    document.getElementById('permisoId').value = id;
    document.getElementById('permisoModulo').value = modulo;
    document.getElementById('permisoAccion').value = accion;
    document.getElementById('permisoActivo').checked = activo;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPermiso')).show();
}

async function guardarFormularioPermiso(e) {
    e.preventDefault();
    const id = document.getElementById('permisoId').value;
    const datos = {
        modulo: document.getElementById('permisoModulo').value.trim().toLowerCase(),
        accion: document.getElementById('permisoAccion').value,
        activo: document.getElementById('permisoActivo').checked
    };

    const res = id ? await actualizarPermiso(id, datos) : await crearPermiso(datos);

    if (res.error) {
        Swal.fire('Error', res.error.message, 'error');
        return;
    }

    bootstrap.Modal.getInstance(document.getElementById('modalPermiso')).hide();
    Swal.fire('Guardado', 'Permiso actualizado correctamente.', 'success');
    await inicializarPermisos();
}
