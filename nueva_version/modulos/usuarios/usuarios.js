let listaUsuariosCache = [];
let listaPersonalUsuariosCache = [];
let modalUsuarioInstancia = null;

async function inicializarUsuarios() {
    const modalEl = document.getElementById('modalUsuario');
    modalUsuarioInstancia = bootstrap.Modal.getOrCreateInstance(modalEl);

    document.getElementById('btnNuevoUsuario').addEventListener('click', abrirModalNuevoUsuario);
    document.getElementById('frmUsuario').addEventListener('submit', guardarUsuarioForm);
    document.getElementById('txtBuscarUsuario').addEventListener('input', filtrarTablaUsuarios);
    document.getElementById('usrIdPersonal')?.addEventListener('change', autocompletarDatosDesdePersonal);

    await Promise.all([
        cargarTablaUsuarios(),
        cargarSelectRolesUsuario(),
        cargarSelectPersonalUsuario()
    ]);

    if (typeof hacerSelectBuscable === 'function') {
        hacerSelectBuscable('usrIdPersonal');
    }
}

async function cargarSelectPersonalUsuario() {
    listaPersonalUsuariosCache = await obtenerPersonalActivoParaUsuario();
    const cmb = document.getElementById('usrIdPersonal');
    if (!cmb) return;
    cmb.innerHTML = '<option value="">-- Usuario Externo / Sin vincular --</option>';
    listaPersonalUsuariosCache.forEach(p => {
        const nom = `${p.primer_apellido_empleado} ${p.segundo_apellido_empleado || ''}, ${p.primer_nombre_empleado} ${p.segundo_nombre_empleado || ''}`.replace(/\s+/g, ' ').trim();
        cmb.innerHTML += `<option value="${p.id_personal}">${nom}</option>`;
    });
}

function autocompletarDatosDesdePersonal() {
    const idPersonal = Number(document.getElementById('usrIdPersonal').value);
    if (!idPersonal) return;

    const emp = listaPersonalUsuariosCache.find(p => Number(p.id_personal) === idPersonal);
    if (!emp) return;

    document.getElementById('usrPrimerNombre').value = emp.primer_nombre_empleado || '';
    document.getElementById('usrSegundoNombre').value = emp.segundo_nombre_empleado || '';
    document.getElementById('usrPrimerApellido').value = emp.primer_apellido_empleado || '';
    document.getElementById('usrSegundoApellido').value = emp.segundo_apellido_empleado || '';

    const inpEmail = document.getElementById('usrEmail');
    if (!inpEmail.disabled && !inpEmail.value.trim()) {
        inpEmail.value = emp.correo_institucional || emp.correo_personal || '';
    }
}

async function cargarSelectRolesUsuario() {
    const roles = await obtenerRolesActivos();
    const cmb = document.getElementById('usrIdRol');
    cmb.innerHTML = '<option value="">Seleccione rol...</option>';
    roles.forEach(r => {
        cmb.innerHTML += `<option value="${r.id_rol}">${r.nombre_rol}</option>`;
    });
}

async function cargarTablaUsuarios() {
    listaUsuariosCache = await obtenerUsuarios();
    renderizarTablaUsuarios(listaUsuariosCache);
}

function renderizarTablaUsuarios(lista) {
    const tbody = document.getElementById('tbodyUsuarios');
    if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No hay usuarios registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map((u, idx) => {
        const apellidos = [u.primer_apellido, u.segundo_apellido].filter(Boolean).join(' ');
        const nombres = [u.primer_nombre, u.segundo_nombre].filter(Boolean).join(' ');
        const nombreCompleto = `${apellidos}, ${nombres}`;
        const badgeVinc = u.id_personal
            ? ' <span class="badge bg-info text-dark ms-1" title="Vinculado a Personal"><i class="bi bi-person-check"></i> Personal</span>'
            : '';
        const rolNombre = u.roles_tabla?.nombre_rol || 'Sin rol';
        const badgeEstado = u.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';

        return `
            <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="fw-semibold">${nombreCompleto}${badgeVinc}</td>
                <td>${u.email}</td>
                <td>${rolNombre}</td>
                <td class="text-center">${badgeEstado}</td>
                <td class="text-center text-nowrap">
                    <button type="button" class="btn btn-sm btn-outline-primary me-1" onclick="editarUsuario(${u.id_usuario})" title="Editar usuario / clave">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-warning me-1" onclick="solicitarCorreoClave('${u.email}')" title="Enviar enlace de clave por correo">
                        <i class="bi bi-envelope-paper"></i>
                    </button>
                    <button type="button" class="btn btn-sm ${u.activo ? 'btn-success' : 'btn-danger'}" onclick="alternarEstadoUsuario(${u.id_usuario})" title="${u.activo ? 'Usuario Activo (clic para desactivar)' : 'Usuario Inactivo (clic para activar)'}">
                        <i class="bi bi-power"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function alternarEstadoUsuario(idUsuario) {
    const u = listaUsuariosCache.find(item => Number(item.id_usuario) === Number(idUsuario));
    if (!u) return;

    const nuevoEstado = !u.activo;
    const accionTxt = nuevoEstado ? 'activar' : 'desactivar';

    const conf = await Swal.fire({
        title: `¿Desea ${accionTxt} este usuario?`,
        text: `${u.primer_nombre} ${u.primer_apellido} (${u.email})`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: `Sí, ${accionTxt}`,
        cancelButtonText: 'Cancelar'
    });
    if (!conf.isConfirmed) return;

    const { error } = await cambiarEstadoUsuarioSistema(idUsuario, nuevoEstado);
    if (error) {
        Swal.fire('Error', error.message || 'No se pudo cambiar el estado del usuario.', 'error');
        return;
    }

    Swal.fire({
        icon: 'success',
        title: nuevoEstado ? 'Usuario activado' : 'Usuario desactivado',
        showConfirmButton: false,
        timer: 1400
    });
    await cargarTablaUsuarios();
}

function filtrarTablaUsuarios() {
    const filtro = document.getElementById('txtBuscarUsuario').value.toLowerCase().trim();
    const filtrados = listaUsuariosCache.filter(u => {
        const texto = `${u.primer_nombre} ${u.segundo_nombre || ''} ${u.primer_apellido} ${u.segundo_apellido || ''} ${u.email} ${u.roles_tabla?.nombre_rol || ''}`.toLowerCase();
        return texto.includes(filtro);
    });
    renderizarTablaUsuarios(filtrados);
}

function abrirModalNuevoUsuario() {
    document.getElementById('frmUsuario').reset();
    document.getElementById('idUsuario').value = '';
    const cmbPer = document.getElementById('usrIdPersonal');
    if (cmbPer) {
        cmbPer.value = '';
        cmbPer.dispatchEvent(new Event('change'));
    }
    document.getElementById('tituloModalUsuario').textContent = 'Nuevo Usuario';
    document.getElementById('usrEmail').disabled = false;
    document.getElementById('lblPasswordUsuario').textContent = 'Contraseña Inicial * (mín. 6 caracteres)';
    document.getElementById('usrPassword').placeholder = '';
    document.getElementById('usrPassword').required = true;
    document.getElementById('usrActivo').checked = true;
    modalUsuarioInstancia.show();
}

function editarUsuario(idUsuario) {
    const u = listaUsuariosCache.find(item => item.id_usuario === idUsuario);
    if (!u) return;

    document.getElementById('idUsuario').value = u.id_usuario;
    document.getElementById('tituloModalUsuario').textContent = 'Editar Usuario';

    const cmbPer = document.getElementById('usrIdPersonal');
    if (cmbPer) {
        cmbPer.value = u.id_personal || '';
        cmbPer.dispatchEvent(new Event('change'));
    }

    document.getElementById('usrPrimerNombre').value = u.primer_nombre;
    document.getElementById('usrSegundoNombre').value = u.segundo_nombre || '';
    document.getElementById('usrPrimerApellido').value = u.primer_apellido;
    document.getElementById('usrSegundoApellido').value = u.segundo_apellido || '';
    document.getElementById('usrEmail').value = u.email;
    document.getElementById('usrEmail').disabled = true;
    document.getElementById('usrIdRol').value = u.id_rol;
    document.getElementById('usrActivo').checked = u.activo;

    document.getElementById('grupoPasswordUsuario').style.display = 'block';
    document.getElementById('usrPassword').value = '';
    document.getElementById('lblPasswordUsuario').textContent = 'Nueva Contraseña (opcional)';
    document.getElementById('usrPassword').placeholder = 'Dejar vacío para mantener la actual';
    document.getElementById('usrPassword').required = false;

    modalUsuarioInstancia.show();
}

async function guardarUsuarioForm(e) {
    e.preventDefault();

    const idUsuario = document.getElementById('idUsuario').value;
    const email = document.getElementById('usrEmail').value.trim().toLowerCase();
    const password = document.getElementById('usrPassword').value;
    const idPersonalVal = document.getElementById('usrIdPersonal')?.value;

    const datos = {
        id_personal: idPersonalVal ? parseInt(idPersonalVal, 10) : null,
        primer_nombre: document.getElementById('usrPrimerNombre').value.trim(),
        segundo_nombre: document.getElementById('usrSegundoNombre').value.trim() || null,
        primer_apellido: document.getElementById('usrPrimerApellido').value.trim(),
        segundo_apellido: document.getElementById('usrSegundoApellido').value.trim() || null,
        id_rol: parseInt(document.getElementById('usrIdRol').value, 10),
        activo: document.getElementById('usrActivo').checked
    };

    if (idUsuario) {
        const resUpdate = await actualizarUsuarioSistema(idUsuario, datos);
        if (resUpdate.error) {
            Swal.fire('Error', resUpdate.error.message || 'No se pudo actualizar el usuario.', 'error');
            return;
        }
        if (password && password.length >= 6) {
            const resClave = await cambiarClaveDirectaAdmin(email, password);
            if (resClave.error) {
                Swal.fire('Aviso', 'Datos actualizados, pero no se pudo cambiar la clave directa.', 'warning');
                modalUsuarioInstancia.hide();
                await cargarTablaUsuarios();
                return;
            }
        }
    } else {
        datos.email = email;
        const resCrear = await crearUsuarioSistema(datos, password);
        if (resCrear.error) {
            Swal.fire('Error', resCrear.error.message || 'No se pudo crear el usuario.', 'error');
            return;
        }
    }

    modalUsuarioInstancia.hide();
    Swal.fire('Guardado', 'Operación realizada correctamente.', 'success');
    await cargarTablaUsuarios();
}

async function solicitarCorreoClave(email) {
    const conf = await Swal.fire({
        title: '¿Enviar enlace de clave?',
        text: `Se enviará un correo a ${email} para restablecer su contraseña.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, enviar',
        cancelButtonText: 'Cancelar'
    });
    if (!conf.isConfirmed) return;

    const { error } = await enviarCorreoRestablecimientoClave(email);
    if (error) {
        Swal.fire('Error', error.message, 'error');
        return;
    }

    Swal.fire('Enviado', `Se envió el enlace de recuperación a ${email}.`, 'success');
}

window.inicializarUsuarios = inicializarUsuarios;
window.editarUsuario = editarUsuario;
window.solicitarCorreoClave = solicitarCorreoClave;
window.alternarEstadoUsuario = alternarEstadoUsuario;
