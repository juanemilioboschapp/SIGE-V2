let resultadosBusquedaReins = [];
let tutoresFichaReins = [];
let catalogoDocumentosReins = [];
let catalogoVacunasReins = [];
let catalogoEnfermedadesReins = [];


async function inicializarReinscripcion() {
    resultadosBusquedaReins = [];
    tutoresFichaReins = [];

    if (typeof obtenerFechaHoyDMY === 'function') {
        document.getElementById('txtFechaReinscripcion').value = obtenerFechaHoyDMY();
    }

        // Cédulas (Estudiante y Tutor)
    aplicarMascaraCedula(document.getElementById('txtCedulaEstReins'));
    aplicarMascaraCedula(document.getElementById('txtCedulaTutorReins'));

    // Teléfonos y Celulares del Tutor
    aplicarMascaraTelefono(document.getElementById('txtCelularTutorReins'));
    aplicarMascaraTelefono(document.getElementById('txtTelTrabajoTutorReins'));

    configurarEventosReinscripcion();

      activarFormatoNombrePropio([
        'txtPrimerNombreEstReins',
        'txtSegundoNombreEstReins',
        'txtPrimerApellidoEstReins',
        'txtSegundoApellidoEstReins',
        'txtPrimerNombreTutorReins',
        'txtSegundoNombreTutorReins',
        'txtPrimerApellidoTutorReins',
        'txtSegundoApellidoTutorReins',
        'txtCalleTutorReins'
    ]);

    try {
        await Promise.all([
            cargarCatalogosPersonalesReins(),
            cargarCatalogosTutoresReins(),
            cargarCatalogoDocumentosReins(),
            cargarCatalogosSaludReins(),
            cargarCatalogosAcademicosReins(),
            cargarCatalogosRecursosReins()
        ]);

        [
            'cmbNacionalidadEstReins',
            'cmbProvinciaNacEstReins',
            'cmbMunicipioNacEstReins',
            'cmbOficialiaEstReins',
            'cmbSituacionFamiliarEstReins',
            'cmbParentescoTutorReins',
            'cmbOcupacionTutorReins',
            'cmbNivelAcademicoTutorReins',
            'cmbProvinciaTutorReins',
            'cmbMunicipioTutorReins',
            'cmbAnoEscolarReins',
            'cmbGradoReins',
            'cmbSeccionReins',
            'cmbModalidadReins',
            'cmbSectorTutorReins',
            'cmbTituloReins'
        ].forEach(function (id) { hacerSelectBuscable(id); });

    } catch (error) {
        console.error('Error cargando catálogos de reinscripción:', error);
        mensajeError('Error cargando los catálogos desde la base de datos.');
    }

     // Posicionar el cursor automáticamente en el cuadro de búsqueda al entrar al módulo
    setTimeout(() => {
        const inpBuscar = document.getElementById('txtBuscarEstudianteReins');
        if (inpBuscar) inpBuscar.focus();
    }, 150);
}

function cambiarPestanaReinscripcion(idBotonTab) {
    const boton = document.getElementById(idBotonTab);
    if (boton) {
        boton.click();
    }
}

function configurarEventosReinscripcion() {
    if (typeof activarMascaraFechaDMY === 'function') {
        activarMascaraFechaDMY('.fecha-dmy');
    }

    document.getElementById('btnBuscarEstudianteReins')
        .addEventListener('click', buscarEstudiantesReinscripcion);

    document.getElementById('txtBuscarEstudianteReins')
        .addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                buscarEstudiantesReinscripcion();
            }
        });

    document.getElementById('cmbProvinciaNacEstReins')
        .addEventListener('change', function () {
            cargarMunicipiosReins('cmbProvinciaNacEstReins', 'cmbMunicipioNacEstReins');
        });

    document.getElementById('cmbProvinciaTutorReins')
        .addEventListener('change', async function () {
            await cargarMunicipiosReins('cmbProvinciaTutorReins', 'cmbMunicipioTutorReins');
            await cargarSectoresTutorReins();
        });

    document.getElementById('cmbMunicipioTutorReins')
        .addEventListener('change', function () {
            cargarSectoresTutorReins();
        });

    document.getElementById('btnNuevoSectorTutorReins')
        .addEventListener('click', abrirModalNuevoSectorTutorReins);

    document.getElementById('btnBuscarTutorReins')
        .addEventListener('click', buscarTutorExistenteReins);

    document.getElementById('btnAgregarTutorListaReins')
        .addEventListener('click', guardarTutorEnFichaReins);

    document.getElementById('cmbModalidadReins')
        .addEventListener('change', cargarTitulosReinscripcion);

    document.getElementById('btnGuardarReinscripcion')
        .addEventListener('click', guardarReinscripcionCompleta);

    document.getElementById('btnLimpiarReinscripcion')
        .addEventListener('click', limpiarReinscripcion);

    document.getElementById('cmbAnoEscolarReins')
        .addEventListener('change', verificarInscripcionDuplicadaAnoReins);


    // Foco automático al cambiar de pestaña en Reinscripción
    const focoPorPestanaReins = {
        'tab-est-reins-btn': 'txtCodigoSigerdReins',
        'tab-tut-reins-btn': 'txtBuscarDocTutorReins',
        'tab-mat-reins-btn': 'cmbAnoEscolarReins'
    };

    Object.entries(focoPorPestanaReins).forEach(([idTab, idCampo]) => {
        const btnTab = document.getElementById(idTab);
        if (btnTab) {
            btnTab.addEventListener('shown.bs.tab', () => {
                const el = document.getElementById(idCampo);
                if (!el) return;
                const target = (el.tagName === 'SELECT')
                    ? (el.parentElement?.querySelector('input[type="text"]') || el)
                    : el;
                if (!target.disabled) target.focus();
            });
        }
    });
}

async function cargarCatalogosPersonalesReins() {
    const [nacionalidades, provincias, oficialias, situaciones] = await Promise.all([
        obtenerNacionalidades(),
        obtenerProvinciasActivas(),
        obtenerOficialias(),
        obtenerSituacionesFamiliaresActivas()
    ]);

    llenarSelectReins('cmbNacionalidadEstReins', nacionalidades, 'id_nacionalidad', 'nacionalidad');
    llenarSelectReins('cmbProvinciaNacEstReins', provincias, 'id_provincia', 'provincia');
    llenarSelectReins('cmbProvinciaTutorReins', provincias, 'id_provincia', 'provincia');
    llenarSelectReins('cmbOficialiaEstReins', oficialias, 'id_oficialia', 'oficialia');
    llenarSelectReins('cmbSituacionFamiliarEstReins', situaciones, 'id_situacion_familiar', 'situacion_familiar');
}

async function cargarCatalogosTutoresReins() {
    const [parentescos, ocupaciones, niveles] = await Promise.all([
        obtenerParentescosActivos(),
        obtenerOcupacionesActivas(),
        obtenerNivelesAcademicosActivos()
    ]);

    llenarSelectReins('cmbParentescoTutorReins', parentescos, 'id_parentesco', 'parentesco');
    llenarSelectReins('cmbOcupacionTutorReins', ocupaciones, 'id_ocupacion', 'ocupacion');
    llenarSelectReins('cmbNivelAcademicoTutorReins', niveles, 'id_nivel_academico', 'nivel_academico');
}

async function cargarCatalogoDocumentosReins() {
    catalogoDocumentosReins = await obtenerCatalogoDocumentosActivos();
    const tbody1 = document.getElementById('tbodyDocumentosReinsCol1');
    const tbody2 = document.getElementById('tbodyDocumentosReinsCol2');
    if (!tbody1 || !tbody2) return;

    tbody1.innerHTML = '';
    tbody2.innerHTML = '';

    const lista = catalogoDocumentosReins || [];
    const mitad = Math.ceil(lista.length / 2);

    const crearFilaDocHtml = function (doc) {
        const badgeReq = doc.obligatorio
            ? '<span class="badge bg-danger">Obligatorio</span>'
            : '<span class="badge bg-secondary">Opcional</span>';

        return '<tr>' +
            '<td class="text-center">' +
                '<input type="checkbox" class="form-check-input chk-doc-reins"' +
                    ' data-id="' + doc.id_tipo_documento + '"' +
                    ' data-obligatorio="' + doc.obligatorio + '"' +
                    ' data-nombre="' + doc.nombre_documento + '"' +
                    ' onchange="if(this.checked) this.closest(\'tr\').querySelector(\'.chk-doc-pend-reins\').checked = false;">' +
            '</td>' +
            '<td class="text-center">' +
                '<input type="checkbox" class="form-check-input border-warning chk-doc-pend-reins"' +
                    ' data-id="' + doc.id_tipo_documento + '"' +
                    ' data-nombre="' + doc.nombre_documento + '"' +
                    ' onchange="if(this.checked) this.closest(\'tr\').querySelector(\'.chk-doc-reins\').checked = false;">' +
            '</td>' +
            '<td>' + doc.nombre_documento + '</td>' +
            '<td>' + badgeReq + '</td>' +
            '<td>' +
                '<input type="text" class="form-control form-control-sm txt-obs-doc-reins"' +
                    ' data-id="' + doc.id_tipo_documento + '" placeholder="Observación opcional...">' +
            '</td>' +
        '</tr>';
    };

    lista.slice(0, mitad).forEach(function (doc) {
        tbody1.innerHTML += crearFilaDocHtml(doc);
    });

    lista.slice(mitad).forEach(function (doc) {
        tbody2.innerHTML += crearFilaDocHtml(doc);
    });
}

function marcarDocumentosEnFichaReins(docsDepositados) {
    document.querySelectorAll('.chk-doc-reins, .chk-doc-pend-reins').forEach(function (chk) { chk.checked = false; });
    document.querySelectorAll('.txt-obs-doc-reins').forEach(function (txt) { txt.value = ''; });

    (docsDepositados || []).forEach(function (doc) {
        const chkEnt = document.querySelector('.chk-doc-reins[data-id="' + doc.id_tipo_documento + '"]');
        const chkPend = document.querySelector('.chk-doc-pend-reins[data-id="' + doc.id_tipo_documento + '"]');
        const txt = document.querySelector('.txt-obs-doc-reins[data-id="' + doc.id_tipo_documento + '"]');

        if (doc.pendiente) {
            if (chkPend) chkPend.checked = true;
        } else {
            if (chkEnt) chkEnt.checked = true;
        }
        if (txt) txt.value = doc.observacion || '';
    });
}

async function cargarCatalogosSaludReins() {
    const [vacunas, enfermedades] = await Promise.all([
        obtenerVacunas(),
        obtenerEnfermedades()
    ]);
    catalogoVacunasReins = (vacunas || []).filter(v => v.activo);
    catalogoEnfermedadesReins = (enfermedades || []).filter(e => e.activo);
}

function renderizarTablasSaludReins(vacunasEst, enfermedadesEst) {
    const tbodyVac = document.getElementById('tbodyVacunasReins');
    if (tbodyVac) {
        tbodyVac.innerHTML = catalogoVacunasReins.map(vac => {
            const previa = (vacunasEst || []).find(v => String(v.id_vacuna) === String(vac.id_vacuna));
            return `<tr data-id-vac="${vac.id_vacuna}">
                <td class="text-center"><input type="checkbox" class="form-check-input chk-vac-reins" ${previa ? 'checked' : ''}></td>
                <td>${vac.vacuna}</td>
                <td><input type="text" class="form-control form-control-sm txt-obs-vac-reins" value="${previa?.observacion || ''}"></td>
            </tr>`;
        }).join('');
    }

    const tbodyEnf = document.getElementById('tbodyEnfermedadesReins');
    if (tbodyEnf) {
        tbodyEnf.innerHTML = catalogoEnfermedadesReins.map(enf => {
            const previa = (enfermedadesEst || []).find(e => String(e.id_enfermedad) === String(enf.id_enfermedad));
            return `<tr data-id-enf="${enf.id_enfermedad}">
                <td class="text-center"><input type="checkbox" class="form-check-input chk-enf-reins" ${previa ? 'checked' : ''}></td>
                <td>${enf.enfermedad}</td>
                <td><input type="text" class="form-control form-control-sm txt-obs-enf-reins" value="${previa?.observacion || ''}"></td>
            </tr>`;
        }).join('');
    }
}

async function cargarCatalogosAcademicosReins() {
    const [anos, modalidades, grados, secciones] = await Promise.all([
        obtenerAnosEscolares(),
        obtenerModalidades(),
        obtenerGrados(),
        obtenerSecciones()
    ]);

    llenarSelectReins('cmbAnoEscolarReins', anos.filter(function (a) { return a.activo; }), 'id_ano', 'ano_escolar');
    llenarSelectReins('cmbModalidadReins', modalidades.filter(function (m) { return m.activo; }), 'id_modalidad', 'modalidad');
    llenarSelectReins('cmbGradoReins', grados.filter(function (g) { return g.activo; }), 'id_grado', 'grado');
    llenarSelectReins('cmbSeccionReins', secciones.filter(function (s) { return s.activo; }), 'id_seccion', 'seccion');
}

function llenarSelectReins(idSelect, lista, campoValor, campoTexto) {
    const cmb = document.getElementById(idSelect);
    if (!cmb) return;
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    (lista || []).forEach(function (item) {
        cmb.innerHTML += '<option value="' + item[campoValor] + '">' + item[campoTexto] + '</option>';
    });
}

async function cargarMunicipiosReins(idCmbProvincia, idCmbMunicipio) {
    const idProvincia = document.getElementById(idCmbProvincia).value;
    const cmbMun = document.getElementById(idCmbMunicipio);
    cmbMun.innerHTML = '<option value="">Seleccione...</option>';
    if (!idProvincia) return;

    const municipios = await obtenerMunicipiosPorProvincia(idProvincia);
    llenarSelectReins(idCmbMunicipio, municipios, 'id_municipio', 'municipio');
}

async function cargarTitulosReinscripcion() {
    const idModalidad = document.getElementById('cmbModalidadReins').value;
    const cmbTitulo = document.getElementById('cmbTituloReins');
    cmbTitulo.innerHTML = '<option value="">Seleccione...</option>';
    if (!idModalidad) return;

    const titulos = await obtenerTitulosPorModalidad(idModalidad);
    llenarSelectReins('cmbTituloReins', titulos, 'id_titulo', 'titulo');
}

async function buscarEstudiantesReinscripcion() {
    const termino = document.getElementById('txtBuscarEstudianteReins').value.trim();
    if (!termino) {
        mensajeError('Escriba un nombre, apellido o Código SIGERD para buscar.');
        return;
    }

    try {
        resultadosBusquedaReins = await buscarEstudiantePorCriterio(termino);
        const tbody = document.getElementById('tbodyResultadosReins');
        const contenedor = document.getElementById('contenedorResultadosReins');

        document.getElementById('contenedorFichaReins').classList.add('d-none');
        contenedor.classList.remove('d-none');

        if (!resultadosBusquedaReins || resultadosBusquedaReins.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No se encontraron estudiantes con ese criterio.</td></tr>';
            return;
        }

        let html = '';
        resultadosBusquedaReins.forEach(function (est, idx) {
            const nombreCompleto = [est.primer_nombre, est.segundo_nombre, est.primer_apellido, est.segundo_apellido]
                .filter(Boolean)
                .join(' ');
            const fechaNac = typeof convertirISOaDMY === 'function'
                ? convertirISOaDMY(est.fecha_nacimiento)
                : (est.fecha_nacimiento || '');

            html += '<tr>';
            html += '<td>' + est.codigo_sigerd + '</td>';
            html += '<td>' + nombreCompleto + '</td>';
            html += '<td>' + (est.sexo || '') + '</td>';
            html += '<td>' + fechaNac + '</td>';
            html += '<td class="text-center">';
            html += '<button type="button" class="btn btn-sm btn-primary py-0 px-2" onclick="seleccionarEstudianteReins(' + idx + ')">Seleccionar</button>';
            html += '</td>';
            html += '</tr>';
        });

        tbody.innerHTML = html;
    } catch (error) {
        console.error(error);
        mensajeError('Error buscando estudiantes.');
    }
}

async function seleccionarEstudianteReins(indice) {
    const estResumen = resultadosBusquedaReins[indice];
    if (!estResumen) return;

    try {
        const ficha = await obtenerFichaCompletaEstudianteReins(estResumen.id_estudiante);
        const est = ficha.estudiante;

        document.getElementById('hdnIdEstudianteReins').value = est.id_estudiante;
        document.getElementById('txtCodigoSigerdReins').value = est.codigo_sigerd || '';
        document.getElementById('cmbSexoEstReins').value = est.sexo || '';
        document.getElementById('txtFechaNacEstReins').value = convertirISOaDMY(est.fecha_nacimiento);
        document.getElementById('cmbNacionalidadEstReins').value = est.id_nacionalidad || '';
        document.getElementById('txtPrimerNombreEstReins').value = est.primer_nombre || '';
        document.getElementById('txtSegundoNombreEstReins').value = est.segundo_nombre || '';
        document.getElementById('txtPrimerApellidoEstReins').value = est.primer_apellido || '';
        document.getElementById('txtSegundoApellidoEstReins').value = est.segundo_apellido || '';

        const inpCedEst = document.getElementById('txtCedulaEstReins');
        inpCedEst.value = est.cedula || '';
        inpCedEst.dispatchEvent(new Event('input'));

        document.getElementById('txtPasaporteEstReins').value = est.pasaporte || '';
        document.getElementById('cmbProvinciaNacEstReins').value = est.id_provincia_nacimiento || '';

        if (est.id_provincia_nacimiento) {
            await cargarMunicipiosReins('cmbProvinciaNacEstReins', 'cmbMunicipioNacEstReins');
            document.getElementById('cmbMunicipioNacEstReins').value = est.id_municipio_nacimiento || '';
        } else {
            document.getElementById('cmbMunicipioNacEstReins').innerHTML = '<option value="">Seleccione...</option>';
        }

        document.getElementById('cmbOficialiaEstReins').value = est.id_oficialia || '';
        document.getElementById('txtLibroActaReins').value = est.libro || '';
        document.getElementById('txtFolioActaReins').value = est.folio || '';
        document.getElementById('txtNoActaReins').value = est.no_acta || '';
        document.getElementById('txtAnoActaReins').value = est.ano_acta || '';
        document.getElementById('cmbSituacionFamiliarEstReins').value = est.id_situacion_familiar || '';
        document.getElementById('txtObservacionFamiliarEstReins').value = est.observacion_familiar || '';

        renderizarHistorialReins(ficha.historial);
        cargarTutoresEnFichaReins(ficha.tutores);
        marcarDocumentosEnFichaReins(ficha.documentos);

        document.getElementById('txtOtrasVacunasReins').value = est.otras_vacunas || '';
        document.getElementById('txtOtrasEnfermedadesReins').value = est.otras_enfermedades || '';
        renderizarTablasSaludReins(ficha.vacunas, ficha.enfermedades);

        // Cargar y marcar Dispositivos Electrónicos y Autorizaciones del estudiante
        const recursosEst = await obtenerDispositivosYAutorizacionesEstudiante(est.id_estudiante);
        document.querySelectorAll('.chk-disp-reins').forEach(chk => {
            const idDisp = Number(chk.dataset.id);
            const reg = recursosEst.dispositivos.find(d => Number(d.id_dispositivo) === idDisp);
            chk.checked = !!reg;
            const obs = document.querySelector(`.txt-obs-disp-reins[data-id="${idDisp}"]`);
            if (obs) obs.value = reg?.observacion || '';
        });

        document.querySelectorAll('.chk-aut-reins').forEach(chk => {
            const idAut = Number(chk.dataset.id);
            const reg = recursosEst.autorizaciones.find(a => Number(a.id_autorizacion) === idAut);
            chk.checked = !!(reg && reg.autorizado);
            const obs = document.querySelector(`.txt-obs-aut-reins[data-id="${idAut}"]`);
            if (obs) obs.value = reg?.observacion || '';
        });


        document.getElementById('cmbAnoEscolarReins').value = '';
        document.getElementById('cmbGradoReins').value = '';
        document.getElementById('cmbSeccionReins').value = '';
        document.getElementById('cmbModalidadReins').value = '';
        document.getElementById('cmbTituloReins').innerHTML = '<option value="">Seleccione...</option>';
        document.getElementById('txtFechaReinscripcion').value = obtenerFechaHoyDMY();

        sincronizarCombosBuscablesReins([
            'cmbNacionalidadEstReins',
            'cmbProvinciaNacEstReins',
            'cmbMunicipioNacEstReins',
            'cmbOficialiaEstReins',
            'cmbSituacionFamiliarEstReins',
            'cmbModalidadReins',
            'cmbTituloReins'
        ]);

        document.getElementById('contenedorResultadosReins').classList.add('d-none');
        document.getElementById('contenedorFichaReins').classList.remove('d-none');
        cambiarPestanaReinscripcion('tab-est-reins-btn');
    } catch (error) {
        console.error(error);
        mensajeError('Error cargando la ficha completa del estudiante.');
    }
}

function renderizarHistorialReins(historial) {
    const tbody = document.getElementById('tbodyHistorialInscripcionesReins');
    if (!historial || historial.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted small">Sin inscripciones previas registradas.</td></tr>';
        return;
    }

    let html = '';
    historial.forEach(function (item) {
        const ano = item.ano_escolar_tabla ? item.ano_escolar_tabla.ano_escolar : '';
        const grado = item.grados_tabla ? item.grados_tabla.grado : '';
        const seccion = item.secciones_tabla ? item.secciones_tabla.seccion : '';
        const modalidad = item.modalidades_tabla ? item.modalidades_tabla.modalidad : '';
        const titulo = item.titulo_tabla ? item.titulo_tabla.titulo : '';
        const cond = item.condicion_academica_tabla
            ? '<span class="badge bg-info text-dark">' + item.condicion_academica_tabla.condicion_academica + '</span>'
            : '<span class="badge bg-warning text-dark">En curso / Pendiente</span>';

        html += '<tr><td>' + ano + '</td><td>' + grado + '</td><td>' + seccion + '</td><td>' + modalidad + '</td><td>' + titulo + '</td><td>' + cond + '</td></tr>';
    });
    tbody.innerHTML = html;
}

function cargarTutoresEnFichaReins(relaciones) {
    tutoresFichaReins = (relaciones || []).map(function (rel) {
        const t = rel.tutores_tabla || {};
        return {
            id_estudiante_tutor: rel.id_estudiante_tutor,
            id_tutor: t.id_tutor,
            id_parentesco: rel.id_parentesco,
            nombre_parentesco: rel.parentesco_tabla ? rel.parentesco_tabla.parentesco : '',
            es_contacto_principal: !!rel.es_contacto_principal,
            vive_con_estudiante: !!rel.vive_con_estudiante,
            es_tutor_legal: !!rel.es_tutor_legal,
            fallecido: !!rel.fallecido,
            datosTutor: {
                primer_nombre: t.primer_nombre || '',
                segundo_nombre: t.segundo_nombre || null,
                primer_apellido: t.primer_apellido || '',
                segundo_apellido: t.segundo_apellido || null,
                cedula: t.cedula || null,
                pasaporte: t.pasaporte || null,
                telefono_celular: t.telefono_celular || '',
                telefono_trabajo: t.telefono_trabajo || null,
                correo: t.correo || null,
                id_ocupacion: t.id_ocupacion || null,
                id_nivel_academico: t.id_nivel_academico || null,
                id_provincia: t.id_provincia || null,
                id_municipio: t.id_municipio || null,
                barrio: t.barrio || null,
                calle: t.calle || null,
                no_casa: t.no_casa || null
            }
        };
    });
    renderizarTablaTutoresReins();
}

function renderizarTablaTutoresReins() {
    const tbody = document.getElementById('tbodyTutoresReins');
    const badge = document.getElementById('badgeTutoresReins');
    if (badge) {
        badge.textContent = tutoresFichaReins.length;
        badge.className = tutoresFichaReins.length > 0 ? 'badge bg-success ms-1' : 'badge bg-secondary ms-1';
    }

    if (tutoresFichaReins.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted small">Sin tutores registrados.</td></tr>';
        return;
    }

    let html = '';
    tutoresFichaReins.forEach(function (item, idx) {
        const d = item.datosTutor;
        const nombre = [d.primer_nombre, d.segundo_nombre, d.primer_apellido, d.segundo_apellido].filter(Boolean).join(' ');
        const doc = d.cedula
            ? d.cedula.replace(/(\d{3})(\d{7})(\d{1})/, '$1-$2-$3')
            : (d.pasaporte || 'N/A');
        const celFormateado = d.telefono_celular
            ? d.telefono_celular.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3')
            : '';
        const roles = (item.es_contacto_principal ? '<span class="badge bg-primary me-1">Principal</span>' : '') +
                      (item.es_tutor_legal ? '<span class="badge bg-info text-dark">Legal</span>' : '');

        html += '<tr><td>' + item.nombre_parentesco + '</td><td>' + nombre + '</td><td>' + doc + '</td><td>' + celFormateado + '</td><td>' + (roles || '-') + '</td>';
        html += '<td class="text-center"><button type="button" class="btn btn-sm btn-warning py-0 px-1 me-1" onclick="editarTutorReins(' + idx + ')"><i class="bi bi-pencil"></i></button>';
        html += '<button type="button" class="btn btn-sm btn-danger py-0 px-1" onclick="eliminarTutorReins(' + idx + ')"><i class="bi bi-trash"></i></button></td></tr>';
    });
    tbody.innerHTML = html;
}

async function editarTutorReins(indice) {
    const item = tutoresFichaReins[indice];
    if (!item) return;

    const d = item.datosTutor;
    document.getElementById('hdnIndiceTutorEditandoReins').value = indice;
    document.getElementById('hdnIdTutorEditandoReins').value = item.id_tutor || '';
    document.getElementById('hdnIdEstTutorEditandoReins').value = item.id_estudiante_tutor || '';
    document.getElementById('cmbParentescoTutorReins').value = item.id_parentesco || '';
    document.getElementById('txtPrimerNombreTutorReins').value = d.primer_nombre || '';
    document.getElementById('txtSegundoNombreTutorReins').value = d.segundo_nombre || '';
    document.getElementById('txtPrimerApellidoTutorReins').value = d.primer_apellido || '';
    document.getElementById('txtSegundoApellidoTutorReins').value = d.segundo_apellido || '';
    
    const inpCedTut = document.getElementById('txtCedulaTutorReins');
    inpCedTut.value = d.cedula || '';
    inpCedTut.dispatchEvent(new Event('input'));

    document.getElementById('txtPasaporteTutorReins').value = d.pasaporte || '';
    
    const inpCelTut = document.getElementById('txtCelularTutorReins');
    inpCelTut.value = d.telefono_celular || '';
    inpCelTut.dispatchEvent(new Event('input'));

    const inpTelTrabTut = document.getElementById('txtTelTrabajoTutorReins');
    inpTelTrabTut.value = d.telefono_trabajo || '';
    inpTelTrabTut.dispatchEvent(new Event('input'));

    document.getElementById('txtCorreoTutorReins').value = d.correo || '';
    document.getElementById('cmbOcupacionTutorReins').value = d.id_ocupacion || '';
    document.getElementById('cmbNivelAcademicoTutorReins').value = d.id_nivel_academico || '';
    document.getElementById('cmbProvinciaTutorReins').value = d.id_provincia || '';

    if (d.id_provincia) {
        await cargarMunicipiosReins('cmbProvinciaTutorReins', 'cmbMunicipioTutorReins');
        document.getElementById('cmbMunicipioTutorReins').value = d.id_municipio || '';
    } else {
        document.getElementById('cmbMunicipioTutorReins').innerHTML = '<option value="">Seleccione...</option>';
    }

    await cargarSectoresTutorReins(d.id_sector || null);
    if (!d.id_sector && d.barrio) {
        const cmbSec = document.getElementById('cmbSectorTutorReins');
        const optCoincide = Array.from(cmbSec.options).find(o => o.text.toLowerCase() === d.barrio.trim().toLowerCase());
        if (optCoincide) cmbSec.value = optCoincide.value;
    }

    document.getElementById('txtCalleTutorReins').value = d.calle || '';
    document.getElementById('txtNoCasaTutorReins').value = d.no_casa || '';

    sincronizarCombosBuscablesReins([
        'cmbParentescoTutorReins',
        'cmbOcupacionTutorReins',
        'cmbNivelAcademicoTutorReins',
        'cmbProvinciaTutorReins',
        'cmbMunicipioTutorReins',
        'cmbSectorTutorReins'
    ]);

    document.getElementById('chkContactoPrincipalReins').checked = !!item.es_contacto_principal;
    document.getElementById('chkViveConEstudianteReins').checked = !!item.vive_con_estudiante;
    document.getElementById('chkTutorLegalReins').checked = !!item.es_tutor_legal;
    document.getElementById('chkTutorFallecidoReins').checked = !!item.fallecido;

    document.getElementById('lblEstadoTutorReins').innerHTML =
        '<span class="text-primary fw-semibold">Editando datos de ' + d.primer_nombre + '. Pulse "Guardar en Ficha" para aplicar.</span>';
}

function eliminarTutorReins(indice) {
    tutoresFichaReins.splice(indice, 1);
    renderizarTablaTutoresReins();
}

async function buscarTutorExistenteReins() {
    const rawDoc = document.getElementById('txtBuscarDocTutorReins').value.trim();
    if (!rawDoc) {
        mensajeError('Ingrese la cédula o pasaporte del tutor.');
        return;
    }

    const doc = /^[0-9-]+$/.test(rawDoc) ? limpiarSoloDigitos(rawDoc) : rawDoc;

    try {
        const tutor = await buscarTutorPorDocumento(doc);
        if (!tutor) {
            document.getElementById('hdnIdTutorEditandoReins').value = '';
            document.getElementById('lblEstadoTutorReins').innerHTML =
                '<span class="text-warning fw-semibold">Tutor no encontrado. Complete los campos para registrarlo.</span>';
            if (/^\d{11}$/.test(doc)) {
                const inpCed = document.getElementById('txtCedulaTutorReins');
                inpCed.value = doc;
                inpCed.dispatchEvent(new Event('input'));
            }
            return;
        }

        document.getElementById('hdnIndiceTutorEditandoReins').value = '-1';
        document.getElementById('hdnIdTutorEditandoReins').value = tutor.id_tutor;
        document.getElementById('hdnIdEstTutorEditandoReins').value = '';
        document.getElementById('txtPrimerNombreTutorReins').value = tutor.primer_nombre || '';
        document.getElementById('txtSegundoNombreTutorReins').value = tutor.segundo_nombre || '';
        document.getElementById('txtPrimerApellidoTutorReins').value = tutor.primer_apellido || '';
        document.getElementById('txtSegundoApellidoTutorReins').value = tutor.segundo_apellido || '';

        const inpCedTut = document.getElementById('txtCedulaTutorReins');
        inpCedTut.value = tutor.cedula || '';
        inpCedTut.dispatchEvent(new Event('input'));

        document.getElementById('txtPasaporteTutorReins').value = tutor.pasaporte || '';

        const inpCelTut = document.getElementById('txtCelularTutorReins');
        inpCelTut.value = tutor.telefono_celular || '';
        inpCelTut.dispatchEvent(new Event('input'));

        const inpTelTrabTut = document.getElementById('txtTelTrabajoTutorReins');
        inpTelTrabTut.value = tutor.telefono_trabajo || '';
        inpTelTrabTut.dispatchEvent(new Event('input'));

        document.getElementById('txtCorreoTutorReins').value = tutor.correo || '';
        document.getElementById('cmbOcupacionTutorReins').value = tutor.id_ocupacion || '';
        document.getElementById('cmbNivelAcademicoTutorReins').value = tutor.id_nivel_academico || '';
        document.getElementById('cmbProvinciaTutorReins').value = tutor.id_provincia || '';

        if (tutor.id_provincia) {
            await cargarMunicipiosReins('cmbProvinciaTutorReins', 'cmbMunicipioTutorReins');
            document.getElementById('cmbMunicipioTutorReins').value = tutor.id_municipio || '';
        } else {
            document.getElementById('cmbMunicipioTutorReins').innerHTML = '<option value="">Seleccione...</option>';
        }

        await cargarSectoresTutorReins(tutor.id_sector || null);
        if (!tutor.id_sector && tutor.barrio) {
            const cmbSec = document.getElementById('cmbSectorTutorReins');
            const optCoincide = Array.from(cmbSec.options).find(o => o.text.toLowerCase() === tutor.barrio.trim().toLowerCase());
            if (optCoincide) cmbSec.value = optCoincide.value;
        }

        sincronizarCombosBuscablesReins([
            'cmbOcupacionTutorReins',
            'cmbNivelAcademicoTutorReins',
            'cmbProvinciaTutorReins',
            'cmbMunicipioTutorReins',
            'cmbSectorTutorReins'
        ]);

        document.getElementById('txtCalleTutorReins').value = tutor.calle || '';
        document.getElementById('txtNoCasaTutorReins').value = tutor.no_casa || '';
        document.getElementById('lblEstadoTutorReins').innerHTML =
            '<span class="text-success fw-semibold">Tutor encontrado: ' + tutor.primer_nombre + ' ' + tutor.primer_apellido + '.</span>';
    } catch (error) {
        console.error(error);
        mensajeError('Error buscando tutor.');
    }
}

function guardarTutorEnFichaReins() {
    const cmbPar = document.getElementById('cmbParentescoTutorReins');
    const idParentesco = cmbPar.value;
    const nombreParentesco = cmbPar.options[cmbPar.selectedIndex] ? cmbPar.options[cmbPar.selectedIndex].text : '';
    const primerNombre = document.getElementById('txtPrimerNombreTutorReins').value.trim();
    const primerApellido = document.getElementById('txtPrimerApellidoTutorReins').value.trim();
    const cedulaLimpia = limpiarSoloDigitos(document.getElementById('txtCedulaTutorReins').value);
    const celularLimpio = limpiarSoloDigitos(document.getElementById('txtCelularTutorReins').value);
    const telTrabajoLimpio = limpiarSoloDigitos(document.getElementById('txtTelTrabajoTutorReins').value);

    const cmbSector = document.getElementById('cmbSectorTutorReins');
    const idSector = cmbSector?.value || null;
    const nombreSector = (idSector && cmbSector.selectedIndex > 0)
        ? cmbSector.options[cmbSector.selectedIndex].text
        : null;

    if (!idParentesco || !primerNombre || !primerApellido || !celularLimpio) {
        mensajeError('Complete Parentesco, Primer Nombre, Primer Apellido y Teléfono Celular del tutor.');
        return;
    }

    if (cedulaLimpia && cedulaLimpia.length !== 11) {
        mensajeError('Si ingresa cédula del tutor, debe contener 11 dígitos.');
        return;
    }

    const indice = Number(document.getElementById('hdnIndiceTutorEditandoReins').value);
    const idTutor = document.getElementById('hdnIdTutorEditandoReins').value || null;
    const idEstTutor = document.getElementById('hdnIdEstTutorEditandoReins').value || null;
    const esPrincipal = document.getElementById('chkContactoPrincipalReins').checked;

    if (esPrincipal) {
        tutoresFichaReins.forEach(function (t) { t.es_contacto_principal = false; });
    }

    const registroTutor = {
        id_estudiante_tutor: idEstTutor ? Number(idEstTutor) : null,
        id_tutor: idTutor ? Number(idTutor) : null,
        id_parentesco: Number(idParentesco),
        nombre_parentesco: nombreParentesco,
        es_contacto_principal: esPrincipal,
        vive_con_estudiante: document.getElementById('chkViveConEstudianteReins').checked,
        es_tutor_legal: document.getElementById('chkTutorLegalReins').checked,
        fallecido: document.getElementById('chkTutorFallecidoReins').checked,
        datosTutor: {
            primer_nombre: primerNombre,
            segundo_nombre: document.getElementById('txtSegundoNombreTutorReins').value.trim() || null,
            primer_apellido: primerApellido,
            segundo_apellido: document.getElementById('txtSegundoApellidoTutorReins').value.trim() || null,
            cedula: cedulaLimpia,
            pasaporte: document.getElementById('txtPasaporteTutorReins').value.trim() || null,
            telefono_celular: celularLimpio,
            telefono_trabajo: telTrabajoLimpio,
            correo: document.getElementById('txtCorreoTutorReins').value.trim() || null,
            id_ocupacion: document.getElementById('cmbOcupacionTutorReins').value || null,
            id_nivel_academico: document.getElementById('cmbNivelAcademicoTutorReins').value || null,
            id_provincia: document.getElementById('cmbProvinciaTutorReins').value || null,
            id_municipio: document.getElementById('cmbMunicipioTutorReins').value || null,
            id_sector: idSector ? Number(idSector) : null,
            barrio: nombreSector,
            calle: document.getElementById('txtCalleTutorReins').value.trim() || null,
            no_casa: document.getElementById('txtNoCasaTutorReins').value.trim() || null
        }
    };

    if (indice >= 0) {
        tutoresFichaReins[indice] = registroTutor;
    } else {
        tutoresFichaReins.push(registroTutor);
    }

    renderizarTablaTutoresReins();
    limpiarCamposTutorReins();
}

function limpiarCamposTutorReins() {
    document.getElementById('hdnIndiceTutorEditandoReins').value = '-1';
    document.getElementById('hdnIdTutorEditandoReins').value = '';
    document.getElementById('hdnIdEstTutorEditandoReins').value = '';
    document.getElementById('txtBuscarDocTutorReins').value = '';
    document.getElementById('cmbParentescoTutorReins').value = '';
    document.getElementById('txtPrimerNombreTutorReins').value = '';
    document.getElementById('txtSegundoNombreTutorReins').value = '';
    document.getElementById('txtPrimerApellidoTutorReins').value = '';
    document.getElementById('txtSegundoApellidoTutorReins').value = '';
    document.getElementById('txtCedulaTutorReins').value = '';
    document.getElementById('txtPasaporteTutorReins').value = '';
    document.getElementById('txtCelularTutorReins').value = '';
    document.getElementById('txtTelTrabajoTutorReins').value = '';
    document.getElementById('txtCorreoTutorReins').value = '';
    document.getElementById('cmbOcupacionTutorReins').value = '';
    document.getElementById('cmbNivelAcademicoTutorReins').value = '';
    document.getElementById('cmbProvinciaTutorReins').value = '';
    document.getElementById('cmbMunicipioTutorReins').innerHTML = '<option value="">Seleccione...</option>';
    document.getElementById('cmbSectorTutorReins').innerHTML = '<option value="">Seleccione...</option>';
    document.getElementById('cmbSectorTutorReins').value = '';
    document.getElementById('txtCalleTutorReins').value = '';
    document.getElementById('txtNoCasaTutorReins').value = '';
    document.getElementById('chkContactoPrincipalReins').checked = false;
    document.getElementById('chkViveConEstudianteReins').checked = false;
    document.getElementById('chkTutorLegalReins').checked = false;
    document.getElementById('chkTutorFallecidoReins').checked = false;
    document.getElementById('lblEstadoTutorReins').textContent = 'Puede editar un tutor de la lista inferior o agregar uno nuevo.';

    sincronizarCombosBuscablesReins([
        'cmbParentescoTutorReins',
        'cmbOcupacionTutorReins',
        'cmbNivelAcademicoTutorReins',
        'cmbProvinciaTutorReins',
        'cmbMunicipioTutorReins',
        'cmbSectorTutorReins'
    ]);
}

async function guardarReinscripcionCompleta() {
    
    await ejecutarConBloqueoBoton('btnGuardarReinscripcion', async () => {
        try {
            const idEstudiante = document.getElementById('hdnIdEstudianteReins').value;
            if (!idEstudiante) {
                mensajeError('Debe buscar y seleccionar un estudiante primero.');
                return;
            }

            const codigoSigerd = document.getElementById('txtCodigoSigerdReins').value.trim();
            const primerNombre = document.getElementById('txtPrimerNombreEstReins').value.trim();
            const primerApellido = document.getElementById('txtPrimerApellidoEstReins').value.trim();
            const sexo = document.getElementById('cmbSexoEstReins').value;
            const fechaNac = convertirDMYaISO(document.getElementById('txtFechaNacEstReins').value);
            const idNacionalidad = document.getElementById('cmbNacionalidadEstReins').value;

            const idAno = document.getElementById('cmbAnoEscolarReins').value;
            const fechaInsc = convertirDMYaISO(document.getElementById('txtFechaReinscripcion').value);
            const idGrado = document.getElementById('cmbGradoReins').value;
            const idSeccion = document.getElementById('cmbSeccionReins').value;
            const idModalidad = document.getElementById('cmbModalidadReins').value;
            const idTitulo = document.getElementById('cmbTituloReins').value;

            const vacunasSeleccionadas = [];
            document.querySelectorAll('#tbodyVacunasReins tr[data-id-vac]').forEach(function (tr) {
                if (tr.querySelector('.chk-vac-reins').checked) {
                    vacunasSeleccionadas.push({
                        id_vacuna: Number(tr.dataset.idVac),
                        observacion: tr.querySelector('.txt-obs-vac-reins').value.trim() || null
                    });
                }
            });

            const enfermedadesSeleccionadas = [];
            document.querySelectorAll('#tbodyEnfermedadesReins tr[data-id-enf]').forEach(function (tr) {
                if (tr.querySelector('.chk-enf-reins').checked) {
                    enfermedadesSeleccionadas.push({
                        id_enfermedad: Number(tr.dataset.idEnf),
                        observacion: tr.querySelector('.txt-obs-enf-reins').value.trim() || null
                    });
                }
            });


            if (!codigoSigerd || !primerNombre || !primerApellido || !sexo || !idNacionalidad) {
                cambiarPestanaReinscripcion('tab-est-reins-btn');
                mensajeError('Complete los campos obligatorios (*) de la pestaña Estudiante.');
                return;
            }

            if (!fechaNac || !fechaInsc) {
                mensajeError('Verifique que las fechas tengan formato válido (dd/mm/yyyy).');
                return;
            }

            if (tutoresFichaReins.length === 0) {
                cambiarPestanaReinscripcion('tab-tut-reins-btn');
                mensajeError('El estudiante debe tener al menos un padre o tutor registrado.');
                return;
            }

            if (!idAno || !idGrado || !idSeccion || !idModalidad || !idTitulo) {
                cambiarPestanaReinscripcion('tab-mat-reins-btn');
                mensajeError('Complete todos los campos obligatorios (*) de la Nueva Asignación Académica.');
                return;
            }

            const documentosSeleccionados = [];
            document.querySelectorAll('.chk-doc-reins').forEach(function (chk) {
                const idTipo = Number(chk.dataset.id);
                const chkPend = document.querySelector('.chk-doc-pend-reins[data-id="' + idTipo + '"]');
                const esPendiente = chkPend ? chkPend.checked : false;

                if (chk.checked || esPendiente) {
                    const obs = document.querySelector('.txt-obs-doc-reins[data-id="' + idTipo + '"]');
                    documentosSeleccionados.push({
                        id_tipo_documento: idTipo,
                        pendiente: esPendiente,
                        observacion: obs ? obs.value.trim() : null
                    });
                }
            });


            const datosEstudiante = {
                codigo_sigerd: codigoSigerd,
                primer_nombre: primerNombre,
                segundo_nombre: document.getElementById('txtSegundoNombreEstReins').value.trim() || null,
                primer_apellido: primerApellido,
                segundo_apellido: document.getElementById('txtSegundoApellidoEstReins').value.trim() || null,
                sexo: sexo,
                fecha_nacimiento: fechaNac,
                id_nacionalidad: Number(idNacionalidad),
                id_provincia_nacimiento: document.getElementById('cmbProvinciaNacEstReins').value || null,
                id_municipio_nacimiento: document.getElementById('cmbMunicipioNacEstReins').value || null,
                id_oficialia: document.getElementById('cmbOficialiaEstReins').value || null,
                libro: document.getElementById('txtLibroActaReins').value.trim() || null,
                folio: document.getElementById('txtFolioActaReins').value.trim() || null,
                no_acta: document.getElementById('txtNoActaReins').value.trim() || null,
                ano_acta: document.getElementById('txtAnoActaReins').value.trim() || null,
                cedula: limpiarSoloDigitos(document.getElementById('txtCedulaEstReins').value),
                pasaporte: document.getElementById('txtPasaporteEstReins').value.trim() || null,
                id_situacion_familiar: document.getElementById('cmbSituacionFamiliarEstReins').value || null,
                observacion_familiar: document.getElementById('txtObservacionFamiliarEstReins').value.trim() || null,
                otras_vacunas: document.getElementById('txtOtrasVacunasReins').value.trim() || null,
                otras_enfermedades: document.getElementById('txtOtrasEnfermedadesReins').value.trim() || null

            };

            const datosMatricula = {
                id_ano: Number(idAno),
                fecha_inscripcion: fechaInsc,
                id_grado: Number(idGrado),
                id_seccion: Number(idSeccion),
                id_modalidad: Number(idModalidad),
                id_titulo: Number(idTitulo)
            };

            await procesarReinscripcionCompletaBD({
                idEstudiante: Number(idEstudiante),
                datosEstudiante: datosEstudiante,
                listaTutores: tutoresFichaReins,
                documentosSeleccionados: documentosSeleccionados,
                vacunasSeleccionadas: vacunasSeleccionadas,
                enfermedadesSeleccionadas: enfermedadesSeleccionadas,
                datosMatricula: datosMatricula
            });

            const dispositivosSeleccionados = [];
            document.querySelectorAll('.chk-disp-reins:checked').forEach(chk => {
                const idDisp = Number(chk.dataset.id);
                const obs = document.querySelector(`.txt-obs-disp-reins[data-id="${idDisp}"]`);
                dispositivosSeleccionados.push({
                    id_dispositivo: idDisp,
                    observacion: obs ? obs.value.trim() : null
                });
            });

            const autorizacionesSeleccionadas = [];
            document.querySelectorAll('.chk-aut-reins').forEach(chk => {
                const idAut = Number(chk.dataset.id);
                const obs = document.querySelector(`.txt-obs-aut-reins[data-id="${idAut}"]`);
                autorizacionesSeleccionadas.push({
                    id_autorizacion: idAut,
                    autorizado: chk.checked,
                    observacion: obs ? obs.value.trim() : null
                });
            });

            await guardarDispositivosYAutorizacionesEstudianteBD(
                Number(idEstudiante),
                dispositivosSeleccionados,
                autorizacionesSeleccionadas
            );

            await Swal.fire({
                title: 'Reinscripción Exitosa',
                text: 'Datos actualizados y nueva inscripción registrada para ' + primerNombre + ' ' + primerApellido + '.',
                icon: 'success',
                showConfirmButton: false,
                timer: 1800,
                timerProgressBar: true
            });

            limpiarReinscripcion();
        } catch (error) {
            console.error(error);
            mensajeError(error.message || 'Error al procesar la reinscripción.');
        }

    }, 'Reinscribiendo...');
}

function limpiarReinscripcion() {
    document.getElementById('txtBuscarEstudianteReins').value = '';
    document.getElementById('hdnIdEstudianteReins').value = '';
    document.getElementById('contenedorResultadosReins').classList.add('d-none');
    document.getElementById('contenedorFichaReins').classList.add('d-none');

    // Limpiar checkboxes y observaciones de documentos, dispositivos y autorizaciones
    document.querySelectorAll('.chk-doc-reins, .chk-doc-pend-reins, .chk-disp-reins, .chk-aut-reins')
        .forEach(function (chk) { chk.checked = false; });
    document.querySelectorAll('.txt-obs-doc-reins, .txt-obs-disp-reins, .txt-obs-aut-reins')
        .forEach(function (inp) { inp.value = ''; });

    ['txtCedulaEstReins', 'txtPasaporteEstReins', 'txtCedulaTutorReins', 'txtPasaporteTutorReins'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.disabled = false;
    });

    tutoresFichaReins = [];
    limpiarCamposTutorReins();

    setTimeout(function () {
        const inpBuscar = document.getElementById('txtBuscarEstudianteReins');
        if (inpBuscar) inpBuscar.focus();
    }, 250);
}


function sincronizarCombosBuscablesReins(listaIds) {
    (listaIds || []).forEach(function (id) {
        const sel = document.getElementById(id);
        const inp = sel?.parentElement?.querySelector('input[type="text"]');
        if (sel && inp) {
            const opt = sel.options[sel.selectedIndex];
            inp.value = (opt && opt.value) ? opt.text : '';
        }
    });
}

async function cargarCatalogosRecursosReins() {
    const [dispositivos, autorizaciones] = await Promise.all([
        obtenerCatalogoDispositivosActivos(),
        obtenerCatalogoAutorizacionesActivas()
    ]);

    const tbodyDisp = document.getElementById('tbodyDispositivosReins');
    if (tbodyDisp) {
        tbodyDisp.innerHTML = dispositivos.map(d => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-disp-reins" data-id="${d.id_dispositivo}">
                </td>
                <td>${d.nombre_dispositivo}</td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-disp-reins"
                        data-id="${d.id_dispositivo}" placeholder="Opcional...">
                </td>
            </tr>
        `).join('');
    }

    const tbodyAut = document.getElementById('tbodyAutorizacionesReins');
    if (tbodyAut) {
        tbodyAut.innerHTML = autorizaciones.map(a => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-aut-reins" data-id="${a.id_autorizacion}">
                </td>
                <td>
                    <div class="fw-semibold">${a.nombre_autorizacion}</div>
                    ${a.descripcion ? `<div class="text-muted" style="font-size: 0.72rem; line-height: 1.1;">${a.descripcion}</div>` : ''}
                </td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-aut-reins"
                        data-id="${a.id_autorizacion}" placeholder="Opcional...">
                </td>
            </tr>
        `).join('');
    }
}

async function verificarInscripcionDuplicadaAnoReins() {
    const idEstudiante = Number(document.getElementById('hdnIdEstudianteReins').value);
    const cmbAno = document.getElementById('cmbAnoEscolarReins');
    const idAno = Number(cmbAno.value);
    if (!idEstudiante || !idAno) return;

    try {
        const { data: existente, error } = await supabaseClient
            .from('estudiantes_inscritos_tabla')
            .select('id_inscripcion, grados_tabla(grado), titulo_tabla(titulo), secciones_tabla(seccion)')
            .eq('id_estudiante', idEstudiante)
            .eq('id_ano', idAno)
            .eq('activo', true)
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        if (existente) {
            const grado = existente.grados_tabla?.grado || '';
            const seccion = existente.secciones_tabla?.seccion || '';
            const titulo = existente.titulo_tabla?.titulo || '';
            const detalleCurso = [grado, seccion, titulo].filter(Boolean).join(' ');

            await Swal.fire({
                icon: 'warning',
                title: 'Estudiante ya inscrito en este año',
                text: `Inscrito en: ${detalleCurso}.`,
                confirmButtonText: 'Entendido',
                returnFocus: false
            });

            cmbAno.value = '';
            const inpVisual = cmbAno.parentElement?.querySelector('input[type="text"]');
            if (inpVisual) {
                inpVisual.value = '';
                setTimeout(() => inpVisual.focus(), 100);
            }
        }
    } catch (err) {
        console.error('Error verificando inscripción duplicada:', err);
    }
}

async function cargarSectoresTutorReins(idSectorSeleccionar = null) {
    const idMunicipio = document.getElementById('cmbMunicipioTutorReins').value || null;
    const cmbSector = document.getElementById('cmbSectorTutorReins');
    if (!cmbSector) return;

    const sectores = await obtenerSectoresActivosPorMunicipio(idMunicipio);
    cmbSector.innerHTML = '<option value="">Seleccione...</option>';
    (sectores || []).forEach(s => {
        cmbSector.innerHTML += `<option value="${s.id_sector}">${s.sector}</option>`;
    });

    if (idSectorSeleccionar) {
        cmbSector.value = String(idSectorSeleccionar);
    }

    const inpVisual = cmbSector.parentElement?.querySelector('input[type="text"]');
    if (inpVisual) {
        const opt = cmbSector.options[cmbSector.selectedIndex];
        inpVisual.value = (opt && opt.value) ? opt.text : '';
    }
}

async function abrirModalNuevoSectorTutorReins() {
    const cmbMun = document.getElementById('cmbMunicipioTutorReins');
    const idMunicipio = cmbMun?.value || null;
    if (!idMunicipio) {
        return mensajeError('Primero debe seleccionar la Provincia y el Municipio del tutor.');
    }

    const nombreMun = cmbMun.options[cmbMun.selectedIndex]?.text || '';

    const { value: nombreSector } = await Swal.fire({
        title: 'Nuevo Barrio / Sector',
        html: `
            <div class="text-muted small mb-2">Municipio: <strong>${nombreMun}</strong></div>
            <input id="swalNuevoSectorReins" class="form-control" placeholder="Ej. Barrio Nuevo, Villa Progreso, El Canal...">
        `,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        didOpen: () => document.getElementById('swalNuevoSectorReins')?.focus(),
        preConfirm: () => {
            const val = document.getElementById('swalNuevoSectorReins').value.trim();
            if (!val) {
                Swal.showValidationMessage('Escriba el nombre del barrio o sector.');
                return false;
            }
            return val;
        }
    });

    if (nombreSector) {
        try {
            const creado = await crearSectorRapidoBD(idMunicipio, nombreSector);
            await cargarSectoresTutorReins(creado.id_sector);
            Swal.fire({ icon: 'success', title: 'Sector agregado', showConfirmButton: false, timer: 1300 });
        } catch (err) {
            console.error(err);
            mensajeError('No se pudo agregar el sector (puede que ya exista en este municipio).');
        }
    }
}

