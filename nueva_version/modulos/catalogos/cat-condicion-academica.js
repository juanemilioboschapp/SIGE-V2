window.initCatCondicionAcademica = async function () {
    const form = document.getElementById('formCatCondicion');
    const inputId = document.getElementById('catIdCondicionEdit');
    const inputTxt = document.getElementById('catTxtCondicion');
    const btnGuardar = document.getElementById('btnCatGuardar');
    const btnCancelar = document.getElementById('btnCatCancelar');
    const tbody = document.getElementById('tbodyCatCondicion');

    let listaCondiciones = [];

    async function cargarTabla() {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-2">Cargando...</td></tr>';
        try {
            listaCondiciones = await CondicionFinalService.obtenerTodoCatalogo();
            renderizarTabla();
        } catch (err) {
            console.error(err);
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger py-2">Error al cargar datos</td></tr>';
        }
    }

    function renderizarTabla() {
        if (!listaCondiciones.length) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-2">No hay condiciones registradas.</td></tr>';
            return;
        }
        tbody.innerHTML = listaCondiciones.map(c => `
            <tr class="${!c.activo ? 'table-secondary text-muted' : ''}">
                <td class="text-center">${c.id_condicion_academica}</td>
                <td class="fw-bold">${c.condicion_academica}</td>
                <td class="text-center">
                    <span class="badge ${c.activo ? 'bg-success' : 'bg-secondary'}">
                        ${c.activo ? 'Activo' : 'Inactivo'}
                    </span>
                </td>
                <td class="text-center">
                    <button type="button" class="btn btn-outline-primary btn-sm py-0 px-1" onclick="editarCatCondicion(${c.id_condicion_academica})" title="Editar">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-${c.activo ? 'warning' : 'success'} btn-sm py-0 px-1" 
                            onclick="toggleCatCondicion(${c.id_condicion_academica}, ${!c.activo})" 
                            title="${c.activo ? 'Desactivar' : 'Activar'}">
                        <i class="bi bi-${c.activo ? 'slash-circle' : 'check-circle'}"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    function resetForm() {
        form.reset();
        inputId.value = '';
        btnGuardar.innerHTML = '<i class="bi bi-plus-circle me-1"></i> Guardar';
        btnCancelar.classList.add('d-none');
    }

    inputTxt.addEventListener('blur', () => {
        if (!inputTxt.value.trim()) return;
        inputTxt.value = CondicionFinalService.formatearNombrePropio(inputTxt.value);
    });

    form.onsubmit = async (e) => {
        e.preventDefault();
        inputTxt.value = CondicionFinalService.formatearNombrePropio(inputTxt.value);
        const nombre = inputTxt.value.trim();
        if (!nombre) return;

        btnGuardar.disabled = true;
        try {
            if (inputId.value) {
                await CondicionFinalService.actualizarCondicion(inputId.value, { condicion_academica: nombre });
            } else {
                await CondicionFinalService.crearCondicion(nombre);
            }
            resetForm();
            await cargarTabla();
        } catch (err) {
            alert(err.code === '23505' ? 'Esa condición ya existe.' : 'Error al guardar: ' + err.message);
        } finally {
            btnGuardar.disabled = false;
        }
    };

    btnCancelar.onclick = resetForm;

    window.editarCatCondicion = (id) => {
        const item = listaCondiciones.find(x => x.id_condicion_academica === id);
        if (!item) return;
        inputId.value = item.id_condicion_academica;
        inputTxt.value = item.condicion_academica;
        btnGuardar.innerHTML = '<i class="bi bi-check-lg me-1"></i> Actualizar';
        btnCancelar.classList.remove('d-none');
        inputTxt.focus();
    };

    window.toggleCatCondicion = async (id, nuevoEstado) => {
        try {
            await CondicionFinalService.actualizarCondicion(id, { activo: nuevoEstado });
            await cargarTabla();
        } catch (err) {
            alert('Error al cambiar estado: ' + err.message);
        }
    };

    await cargarTabla();
};
