let listaUsuariosCache = [];
let modalUsuarioInstancia = null;

async function inicializarUsuarios() {
    const modalEl = document.getElementById('modalUsuario');
    modalUsuarioInstancia = bootstrap.Modal.getOrCreateInstance(modalEl);

    document.getElementById('btnNuevoUsuario').addEventListener('click', abrirModalNuevoUsuario);
    document.getElementById('frmUsuario').addEventListener('submit', guardarUsuarioForm);
    document.getElementById('txtBuscarUsuario').addEventListener('input', filtrarTablaUsuarios);

    await Promise.all([
        cargarTablaUsuarios(),
        cargarSelectRolesUsuario()
    ]);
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
        const rolNombre = u.roles_tabla?.nombre_rol || 'Sin rol';
        const badgeEstado = u.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';

        return `
            <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="fw-semibold">${nombreCompleto}</td>
                <td>${u.email}</td>
                <td>${rolNombre}</td>
                <td class="text-center">${badgeEstado}</td>
                <td class="text-center text-nowrap">
                    <button type="button" class="btn btn-sm btn-outline-primary me-1" onclick="editarUsuario(${u.id_usuario})" title="Editar usuario / clave">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-warning" onclick="solicitarCorreoClave('${u.email}')" title="Enviar enlace de clave por correo">
                        <i class="bi bi-envelope-paper"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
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
    document.getElementById('usrPrimerNombre').value = u.primer_nombre;
    document.getElementById('usrSegundoNombre').value = u.segundo_nombre || '';
    document.getElementById('usrPrimerApellido').value = u.primer_apellido;
    document.getElementById('usrSegundoApellido').value = u.segundo_apellido || '';
    document.getElementById('usrEmail').value = u.email;
    document.getElementById('usrEmail').disabled = true;
    document.getElementById('usrIdRol').value = u.id_rol;
    document.getElementById('usrActivo').checked = u.activo;

    // Al editar, la contraseña es opcional para cambio directo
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

    const datos = {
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
        // Si el administrador escribió una nueva clave, llamar a la Edge Function
        if (password && password.length >= 6) {
            const resClave = await cambiarClaveDirectaAdmin(email, password);
            if (resClave.error) {
                Swal.fire('Aviso', 'Datos actualizados, pero no se pudo cambiar la clave directa (verifica la Edge Function en Supabase).', 'warning');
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
