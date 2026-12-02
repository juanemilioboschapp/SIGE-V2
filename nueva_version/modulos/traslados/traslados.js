let listaCondicionesTraslado = [];
let inscritosTrasladoActual = [];

function formatearCedulaVisual(ced) {
    const num = String(ced || '').replace(/\D/g, '');
    return num.length === 11 ? `${num.slice(0, 3)}-${num.slice(3, 10)}-${num.slice(10)}` : (ced || 'S/C');
}

async function inicializarTraslados() {
    try {
        const [filtros, condiciones] = await Promise.all([
            obtenerFiltrosBaseCalificaciones(),
            obtenerCondicionesAcademicasTraslado()
        ]);
        listaCondicionesTraslado = condiciones;

        llenarComboTras('cmbTrasAno', filtros.anos, 'id_ano', 'ano_escolar');
        llenarComboTras('cmbTrasSeccion', filtros.secciones, 'id_seccion', 'seccion');

        document.getElementById('cmbTrasAno').addEventListener('change', cargarOfertasTraslado);
        document.getElementById('cmbTrasOferta').addEventListener('change', cargarTablaTraslados);
        document.getElementById('cmbTrasSeccion').addEventListener('change', cargarTablaTraslados);
        document.getElementById('chkTrasVerInactivos').addEventListener('change', cargarTablaTraslados);
        document.getElementById('txtTrasBuscar').addEventListener('input', renderizarFilasTraslados);
    } catch (e) {
        console.error(e);
        mensajeError('Error al inicializar módulo de traslados.');
    }
}

function llenarComboTras(id, lista, campoId, campoTexto) {
    const cmb = document.getElementById(id);
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    lista.forEach(item => {
        cmb.innerHTML += `<option value="${item[campoId]}">${item[campoTexto]}</option>`;
    });
}

async function cargarOfertasTraslado() {
    const idAno = Number(document.getElementById('cmbTrasAno').value);
    const cmb = document.getElementById('cmbTrasOferta');
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    document.getElementById('tbodyTraslados').innerHTML = '';
    if (!idAno) return;

    try {
        const ofertas = await obtenerOfertasConfiguradasPorAno(idAno);
        ofertas.forEach(o => {
            const g = o.grados_tabla?.grado || '';
            const m = o.modalidades_tabla?.modalidad || '';
            const t = o.titulo_tabla?.titulo || o.titulo_tabla?.nombre || '';
            cmb.innerHTML += `<option value="${o.id_grado}|${o.id_modalidad}|${o.id_titulo}">${g} - ${m} - ${t}</option>`;
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar ofertas del año.');
    }
}

async function cargarTablaTraslados() {
    const id_ano = Number(document.getElementById('cmbTrasAno').value);
    const oferta = document.getElementById('cmbTrasOferta').value;
    const id_seccion = Number(document.getElementById('cmbTrasSeccion').value);
    const incluir_inactivos = document.getElementById('chkTrasVerInactivos').checked;
    const tbody = document.getElementById('tbodyTraslados');
    tbody.innerHTML = '';

    if (!id_ano || !oferta || !id_seccion) return;
    const [id_grado, id_modalidad, id_titulo] = oferta.split('|').map(Number);

    try {
        inscritosTrasladoActual = await obtenerInscritosTraslados({
            id_ano, id_grado, id_modalidad, id_titulo, id_seccion, incluir_inactivos
        });
        renderizarFilasTraslados();
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar listado de estudiantes.');
    }
}

function obtenerClaseYEstiloFilaTraslado(activo, condTxt) {
    if (!activo) return { clase: 'table-secondary text-muted', estilo: '' };
    const txt = (condTxt || '').toUpperCase();
    if (txt.includes('TRANSFER') || txt.includes('TRASLAD')) {
        return { clase: 'fila-traslado', estilo: 'background-color: #ffe5d0; --bs-table-bg: #ffe5d0; --bs-table-hover-bg: #ffd8b8;' };
    }
    if (txt.includes('ABANDON') || txt.includes('RETIR')) {
        return { clase: 'fila-abandono', estilo: 'background-color: #f8d7da; --bs-table-bg: #f8d7da; --bs-table-hover-bg: #f1c2c7;' };
    }
    return { clase: '', estilo: '' };
}

function renderizarFilasTraslados() {
    const tbody = document.getElementById('tbodyTraslados');
    const filtro = document.getElementById('txtTrasBuscar').value.toLowerCase().trim();
    tbody.innerHTML = '';

    inscritosTrasladoActual.forEach((item, idx) => {
        const est = item.estudiantes_tabla || {};
        const nombre = `${est.primer_apellido || ''} ${est.segundo_apellido || ''} ${est.primer_nombre || ''} ${est.segundo_nombre || ''}`.replace(/\s+/g, ' ').trim();
        const codSigerd = String(est.codigo_sigerd || '');
        if (filtro && !nombre.toLowerCase().includes(filtro) && !codSigerd.toLowerCase().includes(filtro)) return;

        const condTxt = item.condicion_academica_tabla?.condicion_academica || '';
        const { clase, estilo } = obtenerClaseYEstiloFilaTraslado(item.activo, condTxt);

        const optsCond = ['<option value="">Sin asignar</option>', ...listaCondicionesTraslado.map(c =>
            `<option value="${c.id_condicion_academica}" ${c.id_condicion_academica === item.id_condicion_academica ? 'selected' : ''}>${c.condicion_academica}</option>`
        )].join('');

        tbody.innerHTML += `
            <tr data-idx="${idx}" class="${clase}" style="${estilo}">
                <td>${item.numero_orden || idx + 1}</td>
                <td>${codSigerd || 'S/C'}</td>
                <td class="text-start text-nowrap">${nombre}</td>
                <td><select class="form-select form-select-sm sel-cond" onchange="actualizarColorFilaTraslado(this)">${optsCond}</select></td>
                <td><input type="date" class="form-control form-control-sm inp-fecha" value="${item.fecha_novedad || ''}"></td>
                <td><input type="text" class="form-control form-control-sm inp-motivo" placeholder="Ej. Traslado a Politécnico..." value="${item.motivo || ''}"></td>
                <td><input type="checkbox" class="form-check-input chk-activo" onchange="actualizarColorFilaTraslado(this)" ${item.activo ? 'checked' : ''}></td>
                <td><button type="button" class="btn btn-sm btn-primary py-0 px-2 btn-guardar-nov" onclick="guardarFilaTraslado(this, ${item.id_inscripcion})">Guardar</button></td>
            </tr>`;
    });
}

function actualizarColorFilaTraslado(el) {
    const tr = el.closest('tr');
    const activo = tr.querySelector('.chk-activo').checked;
    const sel = tr.querySelector('.sel-cond');
    const condTxt = sel.options[sel.selectedIndex]?.text || '';
    const { clase, estilo } = obtenerClaseYEstiloFilaTraslado(activo, condTxt);

    tr.className = clase;
    tr.setAttribute('style', estilo);
}


async function guardarFilaTraslado(btn, idInscripcion) {
    const tr = btn.closest('tr');
    const activo = tr.querySelector('.chk-activo').checked;
    const id_condicion_academica = Number(tr.querySelector('.sel-cond').value) || null;
    const fecha_novedad = tr.querySelector('.inp-fecha').value || null;
    const motivo = tr.querySelector('.inp-motivo').value.trim() || null;

    if (!activo && !fecha_novedad) {
        return mensajeAdvertencia('Debe indicar la fecha en que se desactiva el estudiante.');
    }

    try {
        btn.disabled = true;
        await actualizarNovedadInscripcion(idInscripcion, { activo, id_condicion_academica, fecha_novedad, motivo });
        mensajeExito('Novedad guardada correctamente.');
        await cargarTablaTraslados();
    } catch (e) {
        console.error(e);
        mensajeError(e.message || 'Error al guardar la novedad.');
    } finally {
        btn.disabled = false;
    }
}

window.inicializarTraslados = inicializarTraslados;
window.guardarFilaTraslado = guardarFilaTraslado;
