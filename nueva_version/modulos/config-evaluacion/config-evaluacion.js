let listaCamposPlantillaActual = [];
let modalEditarPlantCampoInstancia = null;
let listaFormasEvalCfg = [];
let modalEditarFormaEvalInst = null;

async function refrescarCombosFormasCfgEval() {
    const formas = await obtenerFormasEvaluacionActivas();
    const cmbCtrlForma = document.getElementById('cmbCtrlForma');
    if (cmbCtrlForma) {
        cmbCtrlForma.innerHTML = '<option value="">Seleccione año escolar...</option>';
    }

    llenarComboCfgEval('cmbPlantForma', formas, 'id_forma_evaluacion', 'forma_evaluacion');
    llenarComboCfgEval('editPlantForma', formas, 'id_forma_evaluacion', 'forma_evaluacion');

    const formasMayus = formas.map(f => ({ valor: f.forma_evaluacion.toUpperCase() }));
    llenarComboCfgEval('txtPlantGrupo', formasMayus, 'valor', 'valor');
    llenarComboCfgEval('editPlantGrupo', formasMayus, 'valor', 'valor');
}


async function inicializarConfigEvaluacion() {
    try {
        const modalEl = document.getElementById('modalEditarPlantCampo');
        if (modalEl && window.bootstrap) {
            modalEditarPlantCampoInstancia = bootstrap.Modal.getOrCreateInstance(modalEl);
        }

        const filtros = await obtenerFiltrosBaseCalificaciones();
        llenarComboCfgEval('cmbCtrlAno', filtros.anos, 'id_ano', 'ano_escolar');

        await refrescarCombosFormasCfgEval();
        await cargarTablaFormasEval();

        document.getElementById('cmbCtrlAno')?.addEventListener('change', cargarFormasDelAnoControlPeriodos);
        document.getElementById('cmbCtrlForma')?.addEventListener('change', cargarTablaControlPeriodos);

        document.getElementById('cmbPlantForma')?.addEventListener('change', e => {
            const textoForma = e.target.options[e.target.selectedIndex]?.text.toUpperCase() || '';
            const selGrupo = document.getElementById('txtPlantGrupo');
            if (selGrupo) selGrupo.value = e.target.value ? textoForma : '';
            cargarTablaPlantillasCampos();
        });

        document.getElementById('btnGuardarPlantCampo')?.addEventListener('click', guardarCampoPlantilla);
        document.getElementById('formEditarPlantCampo')?.addEventListener('submit', actualizarCampoPlantillaModal);

        document.getElementById('btnGuardarFormaEval')?.addEventListener('click', async () => {
            const forma_evaluacion = document.getElementById('txtNuevaFormaEval').value.trim().toUpperCase();
            if (!forma_evaluacion) return mensajeError('Ingrese el nombre de la forma de evaluación.');
            const { error } = await supabaseClient.from('formas_evaluacion_tabla').insert([{ forma_evaluacion, activo: true }]);
            if (error) return mensajeError(obtenerMensajeErrorSupabase(error, 'Esta forma de evaluación ya existe.'));
            document.getElementById('txtNuevaFormaEval').value = '';
            mensajeExito('Forma de evaluación agregada.');
            await cargarTablaFormasEval();
            await refrescarCombosFormasCfgEval();
        });

        document.getElementById('formEditarFormaEval')?.addEventListener('submit', async e => {
            e.preventDefault();
            const id = Number(document.getElementById('editFormaEvalId').value);
            const forma_evaluacion = document.getElementById('editFormaEvalNombre').value.trim().toUpperCase();
            const { error } = await supabaseClient.from('formas_evaluacion_tabla').update({ forma_evaluacion }).eq('id_forma_evaluacion', id);
            if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
            modalEditarFormaEvalInst?.hide();
            mensajeExito('Forma de evaluación actualizada.');
            await cargarTablaFormasEval();
            await refrescarCombosFormasCfgEval();
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error al inicializar Plantillas y Períodos.');
    }
}

function llenarComboCfgEval(id, lista, campoId, campoTexto) {
    const cmb = document.getElementById(id);
    if (!cmb) return;
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    lista.forEach(item => {
        cmb.innerHTML += `<option value="${item[campoId]}">${item[campoTexto]}</option>`;
    });
}

async function cargarFormasDelAnoControlPeriodos() {
    const id_ano = Number(document.getElementById('cmbCtrlAno').value);
    const cmbForma = document.getElementById('cmbCtrlForma');
    document.getElementById('tbodyControlPeriodos').innerHTML = '';

    if (!id_ano) {
        cmbForma.innerHTML = '<option value="">Seleccione año escolar...</option>';
        return;
    }

    try {
        const { data, error } = await supabaseClient
            .from('ordenanzas_evaluacion_grado_tabla')
            .select(`
                ordenanzas_tabla!fk_oeg_ordenanza (
                    id_forma_evaluacion,
                    formas_evaluacion_tabla ( id_forma_evaluacion, forma_evaluacion )
                )
            `)
            .match({ id_ano, activo: true });

        if (error) throw error;

        const mapaFormas = new Map();
        (data || []).forEach(row => {
            const f = row.ordenanzas_tabla?.formas_evaluacion_tabla;
            if (f && !mapaFormas.has(f.id_forma_evaluacion)) {
                mapaFormas.set(f.id_forma_evaluacion, f);
            }
        });

        const formasAno = Array.from(mapaFormas.values());
        if (!formasAno.length) {
            cmbForma.innerHTML = '<option value="">Sin ordenanzas asignadas en este año</option>';
            return;
        }

        llenarComboCfgEval('cmbCtrlForma', formasAno, 'id_forma_evaluacion', 'forma_evaluacion');
        if (formasAno.length === 1) {
            cmbForma.value = formasAno.id_forma_evaluacion;
            await cargarTablaControlPeriodos();
        }
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar las formas de evaluación del año escolar.');
    }
}

async function cargarTablaControlPeriodos() {
    const id_ano = Number(document.getElementById('cmbCtrlAno').value);
    const id_forma_evaluacion = Number(document.getElementById('cmbCtrlForma').value);
    const tbody = document.getElementById('tbodyControlPeriodos');
    tbody.innerHTML = '';
    if (!id_ano || !id_forma_evaluacion) return;

    try {
        const todosCampos = await obtenerPlantillaYControlCalif({ id_ano, id_forma_evaluacion });
        const campos = todosCampos.filter(c => (c.tipo_campo || 'DIGITABLE') === 'DIGITABLE');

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
            const esCalc = c.tipo_campo === 'CALCULADO';
            tbody.innerHTML += `
                <tr>
                    <td>${c.orden}</td>
                    <td class="fw-bold">${c.codigo_campo}</td>
                    <td>${c.nombre_mostrar}</td>
                    <td><span class="badge ${esCalc ? 'bg-info text-dark' : 'bg-light text-dark border'}">${c.tipo_campo || 'DIGITABLE'}</span></td>
                    <td>${c.grupo || '-'}</td>
                    <td><span class="badge ${c.activo ? 'bg-success' : 'bg-secondary'}">${c.activo ? 'Activo' : 'Inactivo'}</span></td>
                    <td>
                        <button type="button" class="btn btn-sm btn-outline-primary btnEditCampo" data-id="${c.id_campo}" title="Editar campo">
                            <i class="bi bi-pencil-fill"></i>
                        </button>
                    </td>
                </tr>`;
        });

        tbody.querySelectorAll('.btnEditCampo').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = listaCamposPlantillaActual.find(x => x.id_campo === Number(btn.dataset.id));
                if (!item) return;
                document.getElementById('editPlantIdCampo').value = item.id_campo;
                document.getElementById('editPlantForma').value = item.id_forma_evaluacion;
                document.getElementById('editPlantCodigo').value = item.codigo_campo;
                document.getElementById('editPlantNombre').value = item.nombre_mostrar;
                document.getElementById('editPlantTipo').value = item.tipo_campo || 'DIGITABLE';
                document.getElementById('editPlantGrupo').value = item.grupo || '';
                document.getElementById('editPlantOrden').value = item.orden;
                if (modalEditarPlantCampoInstancia) modalEditarPlantCampoInstancia.show();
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
    const tipo_campo = document.getElementById('txtPlantTipo').value || 'DIGITABLE';
    const grupo = document.getElementById('txtPlantGrupo').value.trim().toUpperCase() || null;
    const orden = Number(document.getElementById('txtPlantOrden').value) || 1;

    if (!id_forma_evaluacion || !codigo_campo || !nombre_mostrar) {
        mensajeError('Complete Forma de Evaluación, Código y Nombre.');
        return;
    }

    try {
        await guardarCampoPlantillaBD({ id_forma_evaluacion, codigo_campo, nombre_mostrar, grupo, tipo_campo, orden, activo: true });
        mensajeExito('Campo guardado en la plantilla.');
        document.getElementById('txtPlantCodigo').value = '';
        document.getElementById('txtPlantNombre').value = '';
        document.getElementById('txtPlantTipo').value = 'DIGITABLE';
        await cargarTablaPlantillasCampos();
    } catch (e) {
        console.error(e);
        mensajeError('Error al guardar campo de plantilla.');
    }
}

async function actualizarCampoPlantillaModal(e) {
    e.preventDefault();
    const id_campo = Number(document.getElementById('editPlantIdCampo').value);
    const id_forma_evaluacion = Number(document.getElementById('editPlantForma').value);
    const codigo_campo = document.getElementById('editPlantCodigo').value.trim().toUpperCase();
    const nombre_mostrar = document.getElementById('editPlantNombre').value.trim();
    const tipo_campo = document.getElementById('editPlantTipo').value || 'DIGITABLE';
    const grupo = document.getElementById('editPlantGrupo').value.trim().toUpperCase() || null;
    const orden = Number(document.getElementById('editPlantOrden').value) || 1;

    if (!id_campo || !id_forma_evaluacion || !codigo_campo || !nombre_mostrar) {
        mensajeError('Complete todos los campos obligatorios.');
        return;
    }

    try {
        const { error } = await supabaseClient
            .from('plantilla_evaluacion_campos_tabla')
            .update({ id_forma_evaluacion, codigo_campo, nombre_mostrar, tipo_campo, grupo, orden })
            .eq('id_campo', id_campo);

        if (error) throw error;

        if (modalEditarPlantCampoInstancia) modalEditarPlantCampoInstancia.hide();
        mensajeExito('Campo de plantilla actualizado correctamente.');
        await cargarTablaPlantillasCampos();
    } catch (err) {
        console.error(err);
        mensajeError(obtenerMensajeErrorSupabase(err, 'Ya existe un campo con ese código en esta forma de evaluación.'));
    }
}


async function cargarTablaFormasEval() {
    const modalEl = document.getElementById('modalEditarFormaEval');
    if (modalEl && window.bootstrap) modalEditarFormaEvalInst = bootstrap.Modal.getOrCreateInstance(modalEl);

    const tbody = document.getElementById('tbodyFormasEval');
    if (!tbody) return;

    const { data, error } = await supabaseClient.from('formas_evaluacion_tabla').select('*').order('id_forma_evaluacion');
    if (error) return mensajeError(obtenerMensajeErrorSupabase(error));

    listaFormasEvalCfg = data || [];
    tbody.innerHTML = listaFormasEvalCfg.map(f => `
        <tr>
            <td>${f.id_forma_evaluacion}</td>
            <td class="fw-bold">${f.forma_evaluacion}</td>
            <td class="text-center"><span class="badge ${f.activo ? 'bg-success' : 'bg-danger'}">${f.activo ? 'Activo' : 'Inactivo'}</span></td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline-primary btnEditForma" data-id="${f.id_forma_evaluacion}" title="Editar"><i class="bi bi-pencil-fill"></i></button>
                <button type="button" class="btn btn-sm btnToggleForma ${f.activo ? 'btn-danger' : 'btn-success'}" data-id="${f.id_forma_evaluacion}" data-activo="${f.activo}" title="Activar/Inactivar"><i class="bi bi-power"></i></button>
            </td>
        </tr>`).join('');

    tbody.querySelectorAll('.btnEditForma').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = listaFormasEvalCfg.find(x => x.id_forma_evaluacion === Number(btn.dataset.id));
            if (!item) return;
            document.getElementById('editFormaEvalId').value = item.id_forma_evaluacion;
            document.getElementById('editFormaEvalNombre').value = item.forma_evaluacion;
            modalEditarFormaEvalInst?.show();
        });
    });

    tbody.querySelectorAll('.btnToggleForma').forEach(btn => {
        btn.addEventListener('click', async () => {
            const nuevoActivo = btn.dataset.activo !== 'true';
            const { error: errUpd } = await supabaseClient.from('formas_evaluacion_tabla').update({ activo: nuevoActivo }).eq('id_forma_evaluacion', Number(btn.dataset.id));
            if (errUpd) return mensajeError(obtenerMensajeErrorSupabase(errUpd));
            mensajeExito('Estado actualizado.');
            await cargarTablaFormasEval();
        });
    });
}


window.inicializarConfigEvaluacion = inicializarConfigEvaluacion;
