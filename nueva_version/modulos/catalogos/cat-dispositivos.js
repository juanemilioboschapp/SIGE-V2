let listaDispositivosCat = [];

function notificarAutoCierreDisp(titulo, icono = 'success', texto = '') {
    Swal.fire({
        icon: icono,
        title: titulo,
        text: texto,
        showConfirmButton: false,
        timer: 1600,
        timerProgressBar: true
    });
}


async function inicializarCatDispositivos() {
    document.getElementById('btnGuardarDispositivoCat')
        .addEventListener('click', guardarNuevoDispositivoCat);

    document.getElementById('txtNombreDispositivoCat')
        .addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                guardarNuevoDispositivoCat();
            }
        });

    await cargarTablaDispositivosCat();
}

async function cargarTablaDispositivosCat() {
    const tbody = document.getElementById('tbodyCatDispositivos');
    try {
        listaDispositivosCat = await obtenerTodosDispositivosCat();
        if (listaDispositivosCat.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">No hay dispositivos registrados.</td></tr>';
            return;
        }

        tbody.innerHTML = listaDispositivosCat.map(d => `
            <tr>
                <td>${d.id_dispositivo}</td>
                <td>${d.nombre_dispositivo}</td>
                <td class="text-center">${d.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>'}</td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-primary py-0 px-1" onclick="editarDispositivoCat(${d.id_dispositivo})" title="Editar">
                        <i class="bi bi-pencil-fill"></i>
                    </button>
                    <button type="button" class="btn btn-sm ${d.activo ? 'btn-danger' : 'btn-success'} py-0 px-1" onclick="cambiarEstadoDispositivoCat(${d.id_dispositivo}, ${!d.activo})" title="${d.activo ? 'Inactivar' : 'Activar'}">
                        <i class="bi bi-power"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error(error);
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger py-3">Error al cargar dispositivos.</td></tr>';
    }
}

async function guardarNuevoDispositivoCat() {
    const inp = document.getElementById('txtNombreDispositivoCat');
    const nombre = inp.value.trim();
    if (!nombre) {
        inp.focus();
        return notificarAutoCierreDisp('Escriba el nombre del dispositivo.', 'warning');
    }

    try {
        await crearDispositivoCat(nombre);
        inp.value = '';
        inp.focus();
        await cargarTablaDispositivosCat();
        notificarAutoCierreDisp('Dispositivo agregado');
    } catch (error) {
        console.error(error);
        const msg = typeof obtenerMensajeErrorSupabase === 'function'
            ? obtenerMensajeErrorSupabase(error, 'Este dispositivo ya existe.')
            : 'Este dispositivo ya existe.';
        notificarAutoCierreDisp(msg, 'error');
    }
}

async function cambiarEstadoDispositivoCat(id, activo) {
    try {
        await actualizarDispositivoCat(id, { activo });
        await cargarTablaDispositivosCat();
        notificarAutoCierreDisp(activo ? 'Dispositivo activado' : 'Dispositivo inactivado', 'info');
    } catch (error) {
        console.error(error);
        notificarAutoCierreDisp('Error al cambiar estado.', 'error');
    }
}

async function editarDispositivoCat(id) {
    const item = listaDispositivosCat.find(x => x.id_dispositivo === id);
    if (!item) return;

    const { value: nuevoNombre } = await Swal.fire({
        title: 'Editar Dispositivo',
        input: 'text',
        inputValue: item.nombre_dispositivo,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        inputValidator: v => (!v || !v.trim()) ? 'El nombre no puede estar vacío.' : null
    });

    if (nuevoNombre && nuevoNombre.trim() !== item.nombre_dispositivo) {
        try {
            await actualizarDispositivoCat(id, { nombre_dispositivo: nuevoNombre.trim() });
            await cargarTablaDispositivosCat();
            notificarAutoCierreDisp('Nombre actualizado');
        } catch (error) {
            console.error(error);
            notificarAutoCierreDisp('Error al actualizar el nombre.', 'error');
        }
    }
}

