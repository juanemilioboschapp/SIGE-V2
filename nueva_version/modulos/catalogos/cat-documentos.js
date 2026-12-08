let listaDocumentosCat = [];

async function inicializarCatDocumentos() {
    document.getElementById('btnGuardarDocumentoCat')
        .addEventListener('click', agregarDocumentoCat);

    document.getElementById('txtNombreDocumentoCat')
        .addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                agregarDocumentoCat();
            }
        });

    document.getElementById('txtBuscarDocumentoCat')
        .addEventListener('input', filtrarTablaDocumentosCat);

    await cargarTablaDocumentosCat();
}

async function cargarTablaDocumentosCat() {
    const tbody = document.getElementById('tbodyCatDocumentos');
    try {
        listaDocumentosCat = await obtenerTodosDocumentosCatalogo();
        renderizarTablaDocumentosCat(listaDocumentosCat);
    } catch (error) {
        console.error('Error cargando catálogo de documentos:', error);
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-3">Error al cargar los documentos.</td></tr>';
    }
}

function renderizarTablaDocumentosCat(lista) {
    const tbody = document.getElementById('tbodyCatDocumentos');

    if (!lista || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No hay documentos registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(doc => `
        <tr class="${doc.activo ? '' : 'table-secondary text-muted'}">
            <td>${doc.id_tipo_documento}</td>
            <td class="fw-medium">${doc.nombre_documento}</td>
            <td class="text-center">
                <div class="form-check form-switch d-inline-block">
                    <input class="form-check-input" type="checkbox"
                        ${doc.obligatorio ? 'checked' : ''}
                        onchange="cambiarEstadoCampoDocCat(${doc.id_tipo_documento}, 'obligatorio', this.checked)">
                </div>
                <span class="badge ${doc.obligatorio ? 'bg-danger' : 'bg-secondary'} ms-1">
                    ${doc.obligatorio ? 'Obligatorio' : 'Opcional'}
                </span>
            </td>
            <td class="text-center">
                <div class="form-check form-switch d-inline-block">
                    <input class="form-check-input" type="checkbox"
                        ${doc.activo ? 'checked' : ''}
                        onchange="cambiarEstadoCampoDocCat(${doc.id_tipo_documento}, 'activo', this.checked)">
                </div>
                <span class="badge ${doc.activo ? 'bg-success' : 'bg-dark'} ms-1">
                    ${doc.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline-primary"
                    onclick="editarNombreDocumentoCat(${doc.id_tipo_documento})">
                    <i class="bi bi-pencil"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function filtrarTablaDocumentosCat() {
    const filtro = document.getElementById('txtBuscarDocumentoCat').value.trim().toLowerCase();
    const filtrados = listaDocumentosCat.filter(d =>
        d.nombre_documento.toLowerCase().includes(filtro)
    );
    renderizarTablaDocumentosCat(filtrados);
}

async function agregarDocumentoCat() {
    const inpNombre = document.getElementById('txtNombreDocumentoCat');
    const chkObligatorio = document.getElementById('chkObligatorioDocumentoCat');
    const nombre = inpNombre.value.trim();

    if (!nombre) {
        mensajeError('Debe escribir el nombre del documento.');
        inpNombre.focus();
        return;
    }

    const duplicado = listaDocumentosCat.some(
        d => d.nombre_documento.toLowerCase() === nombre.toLowerCase()
    );
    if (duplicado) {
        mensajeError('Ya existe un documento con ese nombre en el catálogo.');
        return;
    }

    try {
        await crearDocumentoCatalogo(nombre, chkObligatorio.checked);
        inpNombre.value = '';
        chkObligatorio.checked = false;

        await cargarTablaDocumentosCat();
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Documento agregado correctamente',
            showConfirmButton: false,
            timer: 2000
        });
    } catch (error) {
        console.error(error);
        mensajeError('Error al guardar el documento: ' + (error.message || ''));
    }
}

async function cambiarEstadoCampoDocCat(idTipoDocumento, campo, valor) {
    try {
        await actualizarDocumentoCatalogo(idTipoDocumento, { [campo]: valor });
        await cargarTablaDocumentosCat();
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Catálogo actualizado',
            showConfirmButton: false,
            timer: 1500
        });
    } catch (error) {
        console.error(error);
        mensajeError('No se pudo actualizar el registro.');
        await cargarTablaDocumentosCat();
    }
}

async function editarNombreDocumentoCat(idTipoDocumento) {
    const doc = listaDocumentosCat.find(d => d.id_tipo_documento === idTipoDocumento);
    if (!doc) return;

    const { value: nuevoNombre } = await Swal.fire({
        title: 'Editar Documento',
        input: 'text',
        inputValue: doc.nombre_documento,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        inputValidator: (value) => {
            if (!value || !value.trim()) return 'El nombre del documento no puede estar vacío.';
        }
    });

    if (nuevoNombre && nuevoNombre.trim() !== doc.nombre_documento) {
        await cambiarEstadoCampoDocCat(idTipoDocumento, 'nombre_documento', nuevoNombre.trim());
    }
}