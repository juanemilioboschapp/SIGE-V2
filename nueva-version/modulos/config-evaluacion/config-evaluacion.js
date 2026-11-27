// modulos/config-evaluacion/config-evaluacion.js
let listaCamposPlantillaActual = [];

async function inicializarConfigEvaluacion() {
    try {
        const [filtros, formas] = await Promise.all([
            obtenerFiltrosBaseCalificaciones(),
            obtenerFormasEvaluacionActivas()
        ]);

        llenarComboCfgEval('cmbCtrlAno', filtros.anos, 'id_ano', 'ano_escolar');
        llenarComboCfgEval('cmbCtrlForma', formas, 'id_forma_evaluacion', 'forma_evaluacion');
        llenarComboCfgEval('cmbPlantForma', formas, 'id_forma_evaluacion', 'forma_evaluacion');

        document.getElementById('cmbCtrlAno').addEventListener('change', cargarTablaControlPeriodos);
        document.getElementById('cmbCtrlForma').addEventListener('change', cargarTablaControlPeriodos);
        document.getElementById('cmbPlantForma').addEventListener('change', cargarTablaPlantillasCampos);
        document.getElementById('btnGuardarPlantCampo').addEventListener('click', guardarCampoPlantilla);
    } catch (e) {
        console.error(e);
        mensajeError('Error al inicializar Plantillas y Períodos.');
    }
}

function llenarComboCfgEval(id, lista, campoId, campoTexto) {
    const cmb = document.getElementById(id);
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    lista.forEach(item => {
        cmb.innerHTML += `<option value="${item[campoId]}">${item[campoTexto]}</option>`;
    });
}

async function cargarTablaControlPeriodos() {
    const id_ano = Number(document.getElementById('cmbCtrlAno').value);
    const id_forma_evaluacion = Number(document.getElementById('cmbCtrlForma').value);
    const tbody = document.getElementById('tbodyControlPeriodos');
    tbody.innerHTML = '';
    if (!id_ano || !id_forma_evaluacion) return;

    try {
        const campos = await obtenerPlantillaYControlCalif({ id_ano, id_forma_evaluacion });
        campos.forEach(c => {
            tbody.innerHTML += `
                <tr>
                    <td>${c.orden}</td>
                    <td>${c.grupo || '-'}</td>
                    <td class="fw-bold">${c.codigo_campo}</td>
                    <td>${c.nombre_mostrar}</td>
                    <td class="text-center">
                        <div class="form-check form-switch d-inline-flex align-items-center gap-2">
                            <input class="form-check-input sw-cierre-periodo" type="checkbox" data-campo="${c.id_campo}" ${c.cerrado ? 'checked' : ''}>
                            <span class="badge ${c.cerrado ? 'bg-danger' : 'bg-success'}">${c.cerrado ? 'Cerrado' : 'Abierto'}</span>
                        </div>
                    </td>
                </tr>`;
        });

        tbody.querySelectorAll('.sw-cierre-periodo').forEach(sw => {
            sw.addEventListener('change', async e => {
                const id_campo = Number(e.target.dataset.campo);
                const cerrado = e.target.checked;
                try {
                    await guardarControlPeriodoBD({ id_ano, id_campo, cerrado });
                    mensajeExito(cerrado ? 'Período cerrado correctamente.' : 'Período abierto nuevamente.');
                    await cargarTablaControlPeriodos();
                } catch (err) {
                    console.error(err);
                    mensajeError('Error al cambiar estado del período.');
                }
            });
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar control de períodos.');
    }
}

async function cargarTablaPlantillasCampos() {
    const id_forma = Number(document.getElementById('cmbPlantForma').value);
    const tbody = document.getElementById('tbodyPlantillasCampos');
    tbody.innerHTML = '';
    if (!id_forma) return;

    try {
        listaCamposPlantillaActual = await obtenerCamposPlantillaPorForma(id_forma);
        document.getElementById('txtPlantOrden').value = listaCamposPlantillaActual.length + 1;

        listaCamposPlantillaActual.forEach(c => {
            tbody.innerHTML += `
                <tr>
                    <td>${c.orden}</td>
                    <td class="fw-bold">${c.codigo_campo}</td>
                    <td>${c.nombre_mostrar}</td>
                    <td>${c.grupo || '-'}</td>
                    <td><span class="badge ${c.activo ? 'bg-success' : 'bg-secondary'}">${c.activo ? 'Activo' : 'Inactivo'}</span></td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary btnEditCampo" data-id="${c.id_campo}" title="Editar"><i class="bi bi-pencil-fill"></i></button>
                        <button class="btn btn-sm btn-outline-${c.activo ? 'danger' : 'success'} btnToggleCampo" data-id="${c.id_campo}" data-activo="${c.activo}">
                            <i class="bi bi-${c.activo ? 'x-circle' : 'check-circle'}"></i>
                        </button>
                    </td>
                </tr>`;
        });

        tbody.querySelectorAll('.btnEditCampo').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = listaCamposPlantillaActual.find(x => x.id_campo === Number(btn.dataset.id));
                if (!item) return;
                document.getElementById('txtPlantCodigo').value = item.codigo_campo;
                document.getElementById('txtPlantNombre').value = item.nombre_mostrar;
                document.getElementById('txtPlantGrupo').value = item.grupo || '';
                document.getElementById('txtPlantOrden').value = item.orden;
            });
        });

        tbody.querySelectorAll('.btnToggleCampo').forEach(btn => {
            btn.addEventListener('click', async () => {
                const activo = btn.dataset.activo !== 'true';
                await cambiarEstadoCampoPlantillaBD(Number(btn.dataset.id), activo);
                mensajeExito('Estado actualizado.');
                await cargarTablaPlantillasCampos();
            });
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar campos de plantilla.');
    }
}

async function guardarCampoPlantilla() {
    const id_forma_evaluacion = Number(document.getElementById('cmbPlantForma').value);
    const codigo_campo = document.getElementById('txtPlantCodigo').value.trim().toUpperCase();
    const nombre_mostrar = document.getElementById('txtPlantNombre').value.trim();
    const grupo = document.getElementById('txtPlantGrupo').value.trim().toUpperCase() || null;
    const orden = Number(document.getElementById('txtPlantOrden').value) || 1;

    if (!id_forma_evaluacion || !codigo_campo || !nombre_mostrar) {
        mensajeError('Complete Forma de Evaluación, Código y Nombre.');
        return;
    }

    try {
        await guardarCampoPlantillaBD({ id_forma_evaluacion, codigo_campo, nombre_mostrar, grupo, tipo_campo: 'DIGITABLE', orden, activo: true });
        mensajeExito('Campo guardado en la plantilla.');
        document.getElementById('txtPlantCodigo').value = '';
        document.getElementById('txtPlantNombre').value = '';
        document.getElementById('txtPlantGrupo').value = '';
        await cargarTablaPlantillasCampos();
    } catch (e) {
        console.error(e);
        mensajeError('Error al guardar campo de plantilla.');
    }
}

window.inicializarConfigEvaluacion = inicializarConfigEvaluacion;
