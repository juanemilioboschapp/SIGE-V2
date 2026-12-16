let listaInscritosModIns = [];
let anosModIns = [];
let condicionesModIns = [];

async function inicializarModificarInscripcion() {
    listaInscritosModIns = [];
    configurarEventosModIns();

    try {
        await cargarCatalogosModIns();
        if (document.getElementById('cmbFiltroAnoModIns').value) {
            await cargarListaInscritosModIns();
        }
    } catch (error) {
        console.error('Error inicializando Modificar Inscripción:', error);
        mensajeError('Error cargando los catálogos iniciales.');
    }
}

function configurarEventosModIns() {
    document.getElementById('btnFiltrarModIns')
        .addEventListener('click', cargarListaInscritosModIns);

    document.getElementById('txtBuscarTablaModIns')
        .addEventListener('input', filtrarTablaEnVivoModIns);

    document.getElementById('editModalidadModIns')
        .addEventListener('change', cargarTitulosModalEditModIns);

    document.getElementById('btnGuardarCambioInscripcion')
        .addEventListener('click', guardarCambioInscripcion);
}

async function cargarCatalogosModIns() {
    const [anos, grados, secciones, modalidades, condiciones] = await Promise.all([
        obtenerAnosEscolares(),
        obtenerGrados(),
        obtenerSecciones(),
        obtenerModalidades(),
        obtenerCondicionesAcademicasActivas()
    ]);

    anosModIns = anos || [];
    condicionesModIns = condiciones || [];
    const anosActivos = anosModIns.filter(function (a) { return a.activo; });
    const gradosActivos = (grados || []).filter(function (g) { return g.activo; });
    const seccionesActivas = (secciones || []).filter(function (s) { return s.activo; });
    const modalidadesActivas = (modalidades || []).filter(function (m) { return m.activo; });

    llenarSelectModIns('cmbFiltroAnoModIns', anosActivos, 'id_ano', 'ano_escolar', false);
    llenarSelectModIns('cmbFiltroGradoModIns', gradosActivos, 'id_grado', 'grado', true, 'Todos');
    llenarSelectModIns('cmbFiltroSeccionModIns', seccionesActivas, 'id_seccion', 'seccion', true, 'Todas');

    llenarSelectModIns('editGradoModIns', gradosActivos, 'id_grado', 'grado', true, 'Seleccione...');
    llenarSelectModIns('editSeccionModIns', seccionesActivas, 'id_seccion', 'seccion', true, 'Seleccione...');
    llenarSelectModIns('editModalidadModIns', modalidadesActivas, 'id_modalidad', 'modalidad', true, 'Seleccione...');
    llenarSelectModIns('editCondicionAnteriorModIns', condicionesModIns, 'id_condicion_academica', 'condicion_academica', true, 'Seleccione...');
}

function llenarSelectModIns(idSelect, lista, campoVal, campoTxt, incluirVacio, textoVacio) {
    const cmb = document.getElementById(idSelect);
    if (!cmb) return;
    cmb.innerHTML = incluirVacio ? '<option value="">' + (textoVacio || 'Seleccione...') + '</option>' : '';
    (lista || []).forEach(function (item) {
        cmb.innerHTML += '<option value="' + item[campoVal] + '">' + item[campoTxt] + '</option>';
    });
}

async function cargarListaInscritosModIns() {
    const idAno = document.getElementById('cmbFiltroAnoModIns').value;
    if (!idAno) {
        mensajeError('Seleccione un Año Escolar.');
        return;
    }

    try {
        listaInscritosModIns = await obtenerInscritosPorFiltros({
            idAno: Number(idAno),
            idGrado: document.getElementById('cmbFiltroGradoModIns').value || null,
            idSeccion: document.getElementById('cmbFiltroSeccionModIns').value || null
        });

        document.getElementById('txtBuscarTablaModIns').value = '';
        renderizarTablaModIns(listaInscritosModIns);
    } catch (error) {
        console.error(error);
        mensajeError('Error cargando la lista de estudiantes inscritos.');
    }
}

function filtrarTablaEnVivoModIns() {
    const termino = document.getElementById('txtBuscarTablaModIns').value.trim().toLowerCase();
    if (!termino) {
        renderizarTablaModIns(listaInscritosModIns);
        return;
    }

    const filtrados = listaInscritosModIns.filter(function (ins) {
        const est = ins.estudiantes_tabla || {};
        const nombre = [est.primer_nombre, est.segundo_nombre, est.primer_apellido, est.segundo_apellido]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        const sigerd = (est.codigo_sigerd || '').toLowerCase();
        return nombre.includes(termino) || sigerd.includes(termino);
    });

    renderizarTablaModIns(filtrados);
}

function renderizarTablaModIns(lista) {
    const tbody = document.getElementById('tbodyModificarInscripcion');
    if (!lista || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No se encontraron inscripciones con los criterios seleccionados.</td></tr>';
        return;
    }

    let html = '';
    lista.forEach(function (ins) {
        const est = ins.estudiantes_tabla || {};
        const nombre = [est.primer_nombre, est.segundo_nombre, est.primer_apellido, est.segundo_apellido].filter(Boolean).join(' ');
        const grado = ins.grados_tabla ? ins.grados_tabla.grado : '';
        const seccion = ins.secciones_tabla ? ins.secciones_tabla.seccion : '';
        const modalidad = ins.modalidades_tabla ? ins.modalidades_tabla.modalidad : '';
        const titulo = ins.titulo_tabla ? ins.titulo_tabla.titulo : '';

        html += '<tr>';
        html += '<td>' + (est.codigo_sigerd || '') + '</td>';
        html += '<td>' + nombre + '</td>';
        html += '<td>' + grado + '</td>';
        html += '<td>' + seccion + '</td>';
        html += '<td>' + modalidad + '</td>';
        html += '<td>' + titulo + '</td>';        
        html += '<td class="text-center">';
        html += '<button type="button" class="btn btn-sm btn-outline-info me-1" title="Ver detalle" onclick="abrirModalVerInscripcion(' + ins.id_inscripcion + ')"><i class="bi bi-eye-fill"></i></button>';
        html += '<button type="button" class="btn btn-sm btn-outline-primary btn-editar" data-id="' + ins.id_inscripcion + '" title="Editar asignación" onclick="abrirModalEditarInscripcion(' + ins.id_inscripcion + ')"><i class="bi bi-pencil-fill"></i></button>';
        html += '</td>';
        html += '</td>';
        html += '</tr>';
    });

    tbody.innerHTML = html;
}

function abrirModalVerInscripcion(idInscripcion) {
    const ins = listaInscritosModIns.find(function (item) { return item.id_inscripcion === idInscripcion; });
    if (!ins) return;

    const est = ins.estudiantes_tabla || {};
    const anoObj = anosModIns.find(function (a) { return String(a.id_ano) === String(ins.id_ano); });
    const condAntObj = condicionesModIns.find(function (c) {
        return String(c.id_condicion_academica) === String(ins.id_condicion_academica_anterior);
        });
    const elVerCondAnt = document.getElementById('verCondicionAnteriorModIns');
        if (elVerCondAnt) {
            elVerCondAnt.value = condAntObj ? condAntObj.condicion_academica : 'No registrada (Reinscripción / N/A)';
        }

    document.getElementById('verSigerdModIns').value = est.codigo_sigerd || '';
    document.getElementById('verNombreModIns').value = [est.primer_nombre, est.segundo_nombre, est.primer_apellido, est.segundo_apellido].filter(Boolean).join(' ');
    document.getElementById('verAnoModIns').value = anoObj ? anoObj.ano_escolar : '';
    document.getElementById('verCondicionModIns').value = ins.condicion_academica_tabla ? ins.condicion_academica_tabla.condicion_academica : 'En curso / Pendiente';
    document.getElementById('verGradoModIns').value = ins.grados_tabla ? ins.grados_tabla.grado : '';
    document.getElementById('verSeccionModIns').value = ins.secciones_tabla ? ins.secciones_tabla.seccion : '';
    document.getElementById('verModalidadModIns').value = ins.modalidades_tabla ? ins.modalidades_tabla.modalidad : '';
    document.getElementById('verTituloModIns').value = ins.titulo_tabla ? ins.titulo_tabla.titulo : '';

    new bootstrap.Modal(document.getElementById('modalVerInscripcion')).show();
}

async function cargarTitulosModalEditModIns() {
    const idModalidad = document.getElementById('editModalidadModIns').value;
    const cmbTitulo = document.getElementById('editTituloModIns');
    cmbTitulo.innerHTML = '<option value="">Seleccione...</option>';
    if (!idModalidad) return;

    const titulos = await obtenerTitulosPorModalidad(idModalidad);
    llenarSelectModIns('editTituloModIns', titulos, 'id_titulo', 'titulo', true, 'Seleccione...');
}

async function abrirModalEditarInscripcion(idInscripcion) {
    const ins = listaInscritosModIns.find(function (item) {
        return Number(item.id_inscripcion) === Number(idInscripcion);
    });
    if (!ins) return;

    await cargarCatalogosModIns();

    const est = ins.estudiantes_tabla || {};
    const anoObj = anosModIns.find(function (a) { return String(a.id_ano) === String(ins.id_ano); });

    document.getElementById('hdnIdInscripcionEdit').value = ins.id_inscripcion;
    document.getElementById('editSigerdModIns').value = est.codigo_sigerd || '';
    document.getElementById('editNombreModIns').value = [est.primer_nombre, est.segundo_nombre, est.primer_apellido, est.segundo_apellido].filter(Boolean).join(' ');
    document.getElementById('editAnoModIns').value = anoObj ? anoObj.ano_escolar : '';

    document.getElementById('editGradoModIns').value = ins.id_grado || '';
    document.getElementById('editSeccionModIns').value = ins.id_seccion || '';
    document.getElementById('editModalidadModIns').value = ins.id_modalidad || '';

    await cargarTitulosModalEditModIns();
    document.getElementById('editTituloModIns').value = ins.id_titulo || '';
    document.getElementById('editCondicionAnteriorModIns').value = ins.id_condicion_academica_anterior || '';

    new bootstrap.Modal(document.getElementById('modalEditarInscripcion')).show();
}


async function guardarCambioInscripcion() {
    try {
        const idInscripcion = document.getElementById('hdnIdInscripcionEdit').value;
        const idGrado = document.getElementById('editGradoModIns').value;
        const idSeccion = document.getElementById('editSeccionModIns').value;
        const idModalidad = document.getElementById('editModalidadModIns').value;
        const idTitulo = document.getElementById('editTituloModIns').value;
        const idCondicionAnterior = document.getElementById('editCondicionAnteriorModIns').value;

        if (!idInscripcion || !idGrado || !idSeccion || !idModalidad || !idTitulo) {
            mensajeError('Complete todos los campos obligatorios (*).');
            return;
        }

        const { error } = await supabaseClient
            .from('estudiantes_inscritos_tabla')
            .update({
                id_grado: Number(idGrado),
                id_seccion: Number(idSeccion),
                id_modalidad: Number(idModalidad),
                id_titulo: Number(idTitulo),
                id_condicion_academica_anterior: idCondicionAnterior ? Number(idCondicionAnterior) : null
            })
            .eq('id_inscripcion', Number(idInscripcion));


        if (error) throw error;

        const modalEl = document.getElementById('modalEditarInscripcion');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();

        mensajeExito('La asignación académica del estudiante ha sido modificada.');
        await cargarListaInscritosModIns();

    } catch (error) {
        console.error(error);
        mensajeError('Error al guardar los cambios: ' + (error.message || ''));
    }
}
