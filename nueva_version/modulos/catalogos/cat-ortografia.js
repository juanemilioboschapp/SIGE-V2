let listaOrtografiaCat = [];

async function inicializarCatOrtografia() {
    document.getElementById('btnGuardarOrtografiaCat')
        .addEventListener('click', agregarPalabraOrtografiaCat);

    document.getElementById('txtPalabraCorrectaCat')
        .addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                agregarPalabraOrtografiaCat();
            }
        });

    document.getElementById('txtBuscarOrtografiaCat')
        .addEventListener('input', filtrarTablaOrtografiaCat);

    await cargarTablaOrtografiaCat();
}

async function cargarTablaOrtografiaCat() {
    const tbody = document.getElementById('tbodyCatOrtografia');
    try {
        listaOrtografiaCat = await obtenerTodasReglasOrtografia();
        document.getElementById('lblTotalOrtografia').textContent = listaOrtografiaCat.length;
        renderizarTablaOrtografiaCat(listaOrtografiaCat);
    } catch (error) {
        console.error(error);
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger py-3">Error al cargar el diccionario.</td></tr>';
    }
}

function renderizarTablaOrtografiaCat(lista) {
    const tbody = document.getElementById('tbodyCatOrtografia');

    if (!lista || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">No hay reglas registradas.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(item => `
        <tr class="${item.activo ? '' : 'table-secondary text-muted'}">
            <td><code>${item.palabra_incorrecta}</code></td>
            <td class="fw-semibold text-primary">${item.palabra_correcta}</td>
            <td class="text-center">
                <div class="form-check form-switch d-inline-block">
                    <input class="form-check-input" type="checkbox"
                        ${item.activo ? 'checked' : ''}
                        onchange="cambiarEstadoOrtografiaCat(${item.id_ortografia}, this.checked)">
                </div>
                <span class="badge ${item.activo ? 'bg-success' : 'bg-dark'} ms-1">
                    ${item.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline-primary me-1"
                    onclick="editarPalabraOrtografiaCat(${item.id_ortografia})">
                    <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger"
                    onclick="borrarPalabraOrtografiaCat(${item.id_ortografia})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function filtrarTablaOrtografiaCat() {
    const q = normalizarParaBusqueda(document.getElementById('txtBuscarOrtografiaCat').value);
    const filtrados = listaOrtografiaCat.filter(item =>
        normalizarParaBusqueda(item.palabra_incorrecta).includes(q) ||
        normalizarParaBusqueda(item.palabra_correcta).includes(q)
    );
    renderizarTablaOrtografiaCat(filtrados);
}

async function agregarPalabraOrtografiaCat() {
    const inpInc = document.getElementById('txtPalabraIncorrectaCat');
    const inpCor = document.getElementById('txtPalabraCorrectaCat');

    const incorrecta = inpInc.value.trim().toLowerCase();
    const correcta = inpCor.value.trim();

    if (!incorrecta || !correcta) {
        mensajeError('Debe completar ambos campos.');
        return;
    }

    if (incorrecta.includes(' ')) {
        mensajeError('Ingrese una sola palabra por regla (ej. "bolivar" -> "Bolívar").');
        inpInc.focus();
        return;
    }

    try {
        await crearReglaOrtografia(incorrecta, correcta);
        inpInc.value = '';
        inpCor.value = '';
        inpInc.focus();

        await cargarTablaOrtografiaCat();
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Palabra agregada al corrector', showConfirmButton: false, timer: 1800 });
    } catch (error) {
        console.error(error);
        mensajeError(obtenerMensajeErrorSupabase(error, 'Esa palabra ya está registrada en el corrector.'));
    }
}

async function cambiarEstadoOrtografiaCat(idOrtografia, activo) {
    try {
        await actualizarReglaOrtografia(idOrtografia, { activo });
        await cargarTablaOrtografiaCat();
    } catch (error) {
        console.error(error);
        mensajeError('Error al cambiar el estado.');
    }
}

async function editarPalabraOrtografiaCat(idOrtografia) {
    const item = listaOrtografiaCat.find(x => x.id_ortografia === idOrtografia);
    if (!item) return;

    const { value: nuevaCorrecta } = await Swal.fire({
        title: `Corregir "${item.palabra_incorrecta}" a:`,
        input: 'text',
        inputValue: item.palabra_correcta,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        inputValidator: (v) => (!v || !v.trim()) ? 'Debe escribir la palabra correcta.' : null
    });

    if (nuevaCorrecta && nuevaCorrecta.trim() !== item.palabra_correcta) {
        await actualizarReglaOrtografia(idOrtografia, { palabra_correcta: nuevaCorrecta.trim() });
        await cargarTablaOrtografiaCat();
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Regla actualizada', showConfirmButton: false, timer: 1500 });
    }
}

async function borrarPalabraOrtografiaCat(idOrtografia) {
    const ok = await confirmarAccion('Eliminar regla', '¿Seguro que desea eliminar esta palabra del corrector?');
    if (!ok) return;

    await eliminarReglaOrtografia(idOrtografia);
    await cargarTablaOrtografiaCat();
}