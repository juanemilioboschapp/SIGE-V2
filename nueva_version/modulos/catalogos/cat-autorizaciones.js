let listaAutorizacionesCat = [];

function notificarAutoCierreAut(titulo, icono = 'success', texto = '') {
    Swal.fire({
        icon: icono,
        title: titulo,
        text: texto,
        showConfirmButton: false,
        timer: 1600,
        timerProgressBar: true
    });
}

async function inicializarCatAutorizaciones() {
    document.getElementById('btnGuardarAutorizacionCat')
        .addEventListener('click', guardarNuevaAutorizacionCat);

    await cargarTablaAutorizacionesCat();
}

async function cargarTablaAutorizacionesCat() {
    const tbody = document.getElementById('tbodyCatAutorizaciones');
    try {
        listaAutorizacionesCat = await obtenerTodasAutorizacionesCat();
        if (listaAutorizacionesCat.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">No hay autorizaciones registradas.</td></tr>';
            return;
        }

        tbody.innerHTML = listaAutorizacionesCat.map(a => `
            <tr>
                <td>${a.id_autorizacion}</td>
                <td>${a.nombre_autorizacion}</td>
                <td class="small text-muted">${a.descripcion || '-'}</td>
                <td class="text-center">${a.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>'}</td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-primary py-0 px-1" onclick="editarAutorizacionCat(${a.id_autorizacion})" title="Editar">
                        <i class="bi bi-pencil-fill"></i>
                    </button>
                    <button type="button" class="btn btn-sm ${a.activo ? 'btn-danger' : 'btn-success'} py-0 px-1" onclick="cambiarEstadoAutorizacionCat(${a.id_autorizacion}, ${!a.activo})" title="${a.activo ? 'Inactivar' : 'Activar'}">
                        <i class="bi bi-power"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error(error);
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-3">Error al cargar autorizaciones.</td></tr>';
    }
}

async function guardarNuevaAutorizacionCat() {
    const inpNom = document.getElementById('txtNombreAutorizacionCat');
    const inpDesc = document.getElementById('txtDescAutorizacionCat');

    const nombre = inpNom.value.trim();
    const desc = inpDesc.value.trim();
    if (!nombre) {
        inpNom.focus();
        return notificarAutoCierreAut('Escriba el título de la autorización.', 'warning');
    }

    try {
        await crearAutorizacionCat(nombre, desc);
        inpNom.value = '';
        inpDesc.value = '';
        inpNom.focus();
        await cargarTablaAutorizacionesCat();
        notificarAutoCierreAut('Autorización agregada');
    } catch (error) {
        console.error(error);
        const msg = typeof obtenerMensajeErrorSupabase === 'function'
            ? obtenerMensajeErrorSupabase(error, 'Esta autorización ya existe.')
            : 'Esta autorización ya existe.';
        notificarAutoCierreAut(msg, 'error');
    }
}

async function cambiarEstadoAutorizacionCat(id, activo) {
    try {
        await actualizarAutorizacionCat(id, { activo });
        await cargarTablaAutorizacionesCat();
        notificarAutoCierreAut(activo ? 'Autorización activada' : 'Autorización inactivada', 'info');
    } catch (error) {
        console.error(error);
        notificarAutoCierreAut('Error al cambiar estado.', 'error');
    }
}

async function editarAutorizacionCat(id) {
    const item = listaAutorizacionesCat.find(x => x.id_autorizacion === id);
    if (!item) return;

    const { value: formValues } = await Swal.fire({
        title: 'Editar Autorización',
        html: `
            <input id="swalNomAut" class="form-control mb-2" placeholder="Título" value="${item.nombre_autorizacion}">
            <textarea id="swalDescAut" class="form-control" rows="3" placeholder="Descripción">${item.descripcion || ''}</textarea>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        preConfirm: () => {
            const nom = document.getElementById('swalNomAut').value.trim();
            if (!nom) {
                Swal.showValidationMessage('El título es obligatorio.');
                return false;
            }
            return {
                nombre_autorizacion: nom,
                descripcion: document.getElementById('swalDescAut').value.trim() || null
            };
        }
    });

    if (formValues) {
        try {
            await actualizarAutorizacionCat(id, formValues);
            await cargarTablaAutorizacionesCat();
            notificarAutoCierreAut('Autorización actualizada');
        } catch (error) {
            console.error(error);
            notificarAutoCierreAut('Error al actualizar la autorización.', 'error');
        }
    }
}
