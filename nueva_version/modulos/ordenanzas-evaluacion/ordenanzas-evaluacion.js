// modulos/ordenanzas-evaluacion/ordenanzas-evaluacion.js
let listaAnosOeg = [];
let listaOrdEvalOeg = [];

async function inicializarOrdenanzasEvaluacion() {
    try {
        const [filtros, ordCurriculares, ordEvaluacion] = await Promise.all([
            obtenerFiltrosBaseCalificaciones(),
            obtenerOrdenanzasPorTipo('CURRICULAR'),
            obtenerOrdenanzasPorTipo('EVALU')
        ]);

        listaAnosOeg = filtros.anos;
        listaOrdEvalOeg = ordEvaluacion;

        llenarComboOeg('cmbOegAno', filtros.anos, 'id_ano', 'ano_escolar');
        llenarComboOeg('cmbOegModalidad', filtros.modalidades, 'id_modalidad', 'modalidad');
        llenarComboOeg('cmbOegTitulo', filtros.titulos, 'id_titulo', t => t.titulo || t.nombre || '');
        llenarComboOeg('cmbOegGrado', filtros.grados, 'id_grado', 'grado');
        llenarComboOeg('cmbOegOrdCurricular', ordCurriculares, 'id_ordenanza', 'ordenanza');
        llenarComboOeg('cmbOegOrdenanza', ordEvaluacion, 'id_ordenanza', o => `${o.ordenanza} (${o.formas_evaluacion_tabla?.forma_evaluacion || ''})`);

        document.getElementById('cmbOegAno').addEventListener('change', () => {
            sugerirMinimoAprobatorioOeg();
            cargarTablaOeg();
        });
        document.getElementById('cmbOegOrdenanza').addEventListener('change', sugerirMinimoAprobatorioOeg);
        document.getElementById('btnGuardarOeg').addEventListener('click', guardarAsignacionOeg);
        document.getElementById('btnCopiarAnoAnteriorOeg').addEventListener('click', copiarConfigAnoAnteriorOeg);

        await cargarTablaOeg();
    } catch (e) {
        console.error(e);
        mensajeError('Error al inicializar Ordenanzas por Año Escolar.');
    }
}

function sugerirMinimoAprobatorioOeg() {
    const cmbAno = document.getElementById('cmbOegAno');
    const txtAno = cmbAno.options[cmbAno.selectedIndex]?.text || '';
    const idOrd = Number(document.getElementById('cmbOegOrdenanza').value);
    const inpMin = document.getElementById('txtOegMinimo');
    if (!inpMin) return;

    // Caso transitorio MINERD: Año escolar 2016-2017 con mínimo aprobatorio de 65
    if (txtAno.includes('2016-2017')) {
        inpMin.value = 65;
        return;
    }

    const ord = listaOrdEvalOeg.find(o => Number(o.id_ordenanza) === idOrd);
    inpMin.value = ord?.minimo_aprobatorio ?? 70;
}

function llenarComboOeg(id, lista, campoId, campoTexto) {
    const cmb = document.getElementById(id);
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    lista.forEach(item => {
        const txt = typeof campoTexto === 'function' ? campoTexto(item) : item[campoTexto];
        cmb.innerHTML += `<option value="${item[campoId]}">${txt}</option>`;
    });
}

async function cargarTablaOeg() {
    try {
        const idAno = Number(document.getElementById('cmbOegAno').value) || null;
        const lista = await obtenerAsignacionesOrdenanzaEval(idAno);
        const tbody = document.getElementById('tbodyOeg');
        tbody.innerHTML = '';

        lista.forEach(row => {
            const titulo = row.titulo_tabla?.titulo || row.titulo_tabla?.nombre || '';
            const ordEval = row.ord_eval || {};
            const ordCurr = row.ord_curr || {};
            const minimoMostrar = row.minimo_aprobatorio ?? ordEval.minimo_aprobatorio ?? '-';

            tbody.innerHTML += `
                <tr>
                    <td>${row.ano_escolar_tabla?.ano_escolar || ''}</td>
                    <td>${row.modalidades_tabla?.modalidad || ''}</td>
                    <td>${titulo}</td>
                    <td>${row.grados_tabla?.grado || ''}</td>
                    <td>${ordCurr.ordenanza || '-'}</td>
                    <td class="fw-bold">${ordEval.ordenanza || ''}</td>
                    <td>${ordEval.formas_evaluacion_tabla?.forma_evaluacion || ''}</td>
                    <td class="text-center fw-bold">${minimoMostrar}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-danger btnEliminarOeg" data-id="${row.id_asignacion_ordenanza}" title="Eliminar">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </td>
                </tr>`;
        });

        tbody.querySelectorAll('.btnEliminarOeg').forEach(btn => {
            btn.addEventListener('click', () => eliminarAsignacionOeg(Number(btn.dataset.id)));
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar asignaciones.');
    }
}

async function guardarAsignacionOeg() {
    const minimoVal = Number(document.getElementById('txtOegMinimo').value);
    const datos = {
        id_ano: Number(document.getElementById('cmbOegAno').value) || null,
        id_modalidad: Number(document.getElementById('cmbOegModalidad').value) || null,
        id_titulo: Number(document.getElementById('cmbOegTitulo').value) || null,
        id_grado: Number(document.getElementById('cmbOegGrado').value) || null,
        id_ordenanza_curricular: Number(document.getElementById('cmbOegOrdCurricular').value) || null,
        id_ordenanza: Number(document.getElementById('cmbOegOrdenanza').value) || null,
        minimo_aprobatorio: minimoVal || 70,
        activo: true
    };

    if (!datos.id_ano || !datos.id_modalidad || !datos.id_titulo || !datos.id_grado || !datos.id_ordenanza_curricular || !datos.id_ordenanza) {
        mensajeError('Debe completar todos los campos (incluyendo ambas ordenanzas).');
        return;
    }

    if (minimoVal < 1 || minimoVal > 100) {
        mensajeError('El mínimo aprobatorio debe estar entre 1 y 100.');
        return;
    }

    try {
        await guardarAsignacionOrdenanzaEvalBD(datos);
        mensajeExito('Configuración guardada correctamente.');
        await cargarTablaOeg();
    } catch (e) {
        console.error(e);
        mensajeError(e.message || 'Error al guardar la asignación.');
    }
}

async function copiarConfigAnoAnteriorOeg() {
    const idAnoDestino = Number(document.getElementById('cmbOegAno').value);
    if (!idAnoDestino) {
        mensajeError('Seleccione primero el Año Escolar destino arriba.');
        return;
    }
    const idxActual = listaAnosOeg.findIndex(a => Number(a.id_ano) === idAnoDestino);
    const anoAnterior = idxActual >= 0 ? listaAnosOeg[idxActual + 1] : null;
    if (!anoAnterior) {
        mensajeError('No se encontró un año escolar anterior para copiar.');
        return;
    }
    try {
        const prev = await obtenerAsignacionesOrdenanzaEval(anoAnterior.id_ano);
        if (!prev.length) {
            mensajeError(`El año ${anoAnterior.ano_escolar} no tiene configuraciones.`);
            return;
        }
        const registros = prev.map(p => ({
            id_ano: idAnoDestino,
            id_modalidad: p.id_modalidad,
            id_titulo: p.id_titulo,
            id_grado: p.id_grado,
            id_ordenanza_curricular: p.id_ordenanza_curricular,
            id_ordenanza: p.id_ordenanza,
            minimo_aprobatorio: p.minimo_aprobatorio ?? 70,
            activo: true
        }));
        const { error } = await supabaseClient.from('ordenanzas_evaluacion_grado_tabla').upsert(registros, 
        { onConflict: 'id_ano,id_modalidad,id_titulo,id_grado,id_ordenanza,id_ordenanza_curricular' });

        if (error) throw error;
        mensajeExito(`Configuración copiada desde ${anoAnterior.ano_escolar}.`);
        await cargarTablaOeg();
    } catch (e) {
        console.error(e);
        mensajeError('Error al copiar configuración del año anterior.');
    }
}

async function eliminarAsignacionOeg(id) {
    try {
        await eliminarAsignacionOrdenanzaEvalBD(id);
        mensajeExito('Asignación eliminada.');
        await cargarTablaOeg();
    } catch (e) {
        console.error(e);
        mensajeError('Error al eliminar la asignación.');
    }
}

window.inicializarOrdenanzasEvaluacion = inicializarOrdenanzasEvaluacion;
