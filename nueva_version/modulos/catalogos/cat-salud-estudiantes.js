let vacunasOriginales = [];
let enfermedadesOriginales = [];
let tipoSaludActual = 'vacuna'; // 'vacuna' | 'enfermedad'
let idSaludEditando = null;
let guardandoSalud = false;

async function inicializarCatSaludEstudiantes() {
    await cargarListaVacunas();
    await cargarListaEnfermedades();

    document.getElementById('txtBuscarVacuna')?.addEventListener('input', () => renderizarTablaVacunas());
    document.getElementById('txtBuscarEnfermedad')?.addEventListener('input', () => renderizarTablaEnfermedades());

    document.getElementById('btnNuevaVacuna')?.addEventListener('click', () => abrirModalSalud('vacuna', null));
    document.getElementById('btnNuevaEnfermedad')?.addEventListener('click', () => abrirModalSalud('enfermedad', null));
    document.getElementById('btnGuardarSalud')?.addEventListener('click', guardarRegistroSalud);
}

async function cargarListaVacunas() {
    vacunasOriginales = await obtenerVacunas();
    renderizarTablaVacunas();
}

function renderizarTablaVacunas() {
    const filtro = (document.getElementById('txtBuscarVacuna')?.value || '').toLowerCase().trim();
    const tbody = document.getElementById('tbodyVacunas');
    if (!tbody) return;

    const filtradas = vacunasOriginales.filter(v => v.vacuna.toLowerCase().includes(filtro));
    tbody.innerHTML = filtradas.map(v => `
        <tr>
            <td>${v.vacuna}</td>
            <td>${v.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>'}</td>
            <td class="text-center">
                <button class="btn btn-sm btn-outline-primary py-0 px-1" onclick="abrirModalSalud('vacuna', ${v.id_vacuna})" title="Editar">
                    <i class="bi bi-pencil-fill"></i>
                </button>
                <button class="btn btn-sm ${v.activo ? 'btn-danger' : 'btn-success'} py-0 px-1" onclick="alternarEstadoSalud('vacuna', ${v.id_vacuna}, ${!v.activo})" title="${v.activo ? 'Inactivar' : 'Activar'}">
                    <i class="bi bi-power"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function cargarListaEnfermedades() {
    enfermedadesOriginales = await obtenerEnfermedades();
    renderizarTablaEnfermedades();
}

function renderizarTablaEnfermedades() {
    const filtro = (document.getElementById('txtBuscarEnfermedad')?.value || '').toLowerCase().trim();
    const tbody = document.getElementById('tbodyEnfermedades');
    if (!tbody) return;

    const filtradas = enfermedadesOriginales.filter(e => e.enfermedad.toLowerCase().includes(filtro));
    tbody.innerHTML = filtradas.map(e => `
        <tr>
            <td>${e.enfermedad}</td>
            <td>${e.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>'}</td>
            <td class="text-center">
                <button class="btn btn-sm btn-outline-primary py-0 px-1" onclick="abrirModalSalud('enfermedad', ${e.id_enfermedad})" title="Editar">
                    <i class="bi bi-pencil-fill"></i>
                </button>
                <button class="btn btn-sm ${e.activo ? 'btn-danger' : 'btn-success'} py-0 px-1" onclick="alternarEstadoSalud('enfermedad', ${e.id_enfermedad}, ${!e.activo})" title="${e.activo ? 'Inactivar' : 'Activar'}">
                    <i class="bi bi-power"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function abrirModalSalud(tipo, id) {
    tipoSaludActual = tipo;
    idSaludEditando = id;

    const titulo = document.getElementById('tituloModalSalud');
    const label = document.getElementById('lblNombreSalud');
    const input = document.getElementById('txtNombreSalud');

    if (tipo === 'vacuna') {
        const reg = vacunasOriginales.find(v => v.id_vacuna === id);
        titulo.textContent = reg ? 'Editar Vacuna' : 'Nueva Vacuna';
        label.textContent = 'Nombre de la Vacuna';
        input.placeholder = 'Ej. BCG, Polio, Triple Viral...';
        input.value = reg ? reg.vacuna : '';
    } else {
        const reg = enfermedadesOriginales.find(e => e.id_enfermedad === id);
        titulo.textContent = reg ? 'Editar Enfermedad / Condición' : 'Nueva Enfermedad / Condición';
        label.textContent = 'Nombre de la Enfermedad o Condición';
        input.placeholder = 'Ej. Asma, Diabetes, Alergia...';
        input.value = reg ? reg.enfermedad : '';
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalSaludCatalogo')).show();
}

async function guardarRegistroSalud() {
    if (guardandoSalud) return;
    const nombre = document.getElementById('txtNombreSalud').value.trim();

    if (!nombre) {
        Swal.fire('Campo requerido', 'Debe escribir el nombre antes de guardar.', 'warning');
        return;
    }

    guardandoSalud = true;
    try {
        if (tipoSaludActual === 'vacuna') {
            if (await existeVacuna(nombre, idSaludEditando)) {
                Swal.fire('Duplicado', 'Ya existe una vacuna con ese nombre.', 'warning');
                return;
            }
            idSaludEditando ? await actualizarVacuna(idSaludEditando, nombre) : await guardarVacuna(nombre);
            await cargarListaVacunas();
        } else {
            if (await existeEnfermedad(nombre, idSaludEditando)) {
                Swal.fire('Duplicado', 'Ya existe una enfermedad con ese nombre.', 'warning');
                return;
            }
            idSaludEditando ? await actualizarEnfermedad(idSaludEditando, nombre) : await guardarEnfermedad(nombre);
            await cargarListaEnfermedades();
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById('modalSaludCatalogo')).hide();
        Swal.fire({ icon: 'success', title: 'Guardado correctamente', timer: 1200, showConfirmButton: false });
    } catch (err) {
        console.error(err);
        Swal.fire('Error', 'No se pudo guardar el registro.', 'error');
    } finally {
        guardandoSalud = false;
    }
}

async function alternarEstadoSalud(tipo, id, nuevoEstado) {
    try {
        if (tipo === 'vacuna') {
            await cambiarEstadoVacuna(id, nuevoEstado);
            await cargarListaVacunas();
        } else {
            await cambiarEstadoEnfermedad(id, nuevoEstado);
            await cargarListaEnfermedades();
        }
    } catch (err) {
        console.error(err);
        Swal.fire('Error', 'No se pudo cambiar el estado.', 'error');
    }
}
