let tutoresAgregadosIns = [];
let catalogoDocumentosIns = [];
let ultimaCedulaVerificada = '';

async function inicializarInscripcion() {
    tutoresAgregadosIns = [];
    document.getElementById('txtFechaInscripcion').value = obtenerFechaHoyDMY();

    aplicarMascaraCedula(document.getElementById('txtCedulaEst'));
    aplicarMascaraCedula(document.getElementById('txtCedulaTutor'));
    aplicarMascaraTelefono(document.getElementById('txtCelularTutor'));
    aplicarMascaraTelefono(document.getElementById('txtTelTrabajoTutor'));

    await Promise.all([
        cargarCatalogosPersonalesIns(),
        cargarCatalogosTutoresIns(),
        cargarCatalogoDocumentosIns(),
        cargarCatalogosSaludIns(),
        cargarCatalogosAcademicosIns(),
        cargarCatalogosRecursosIns(),
        cargarSectoresTutorIns()
    ]);

    configurarEventosInscripcion();
    activarFormatoNombrePropio([
        'txtPrimerNombreEst',
        'txtSegundoNombreEst',
        'txtPrimerApellidoEst',
        'txtSegundoApellidoEst',
        'txtPrimerNombreTutor',
        'txtSegundoNombreTutor',
        'txtPrimerApellidoTutor',
        'txtSegundoApellidoTutor',
        'txtCalleTutor'
    ]);

    [
        'cmbNacionalidadEst',
        'cmbProvinciaNacEst',
        'cmbMunicipioNacEst',
        'cmbOficialiaEst',
        'cmbProvinciaTutor',
        'cmbMunicipioTutor',
        'cmbSectorTutor',
        'cmbSexoEstudiante',
        'cmbSituacionFamiliarEst',
        'cmbParentescoTutor',
        'cmbOcupacionTutor',
        'cmbNivelAcademicoTutor',
        'cmbAnoEscolarIns',
        'cmbModalidadIns',
        'cmbTituloIns',
        'cmbGradoIns',
        'cmbSeccionIns',
        'cmbCondicionAnteriorIns'
    ].forEach(id => hacerSelectBuscable(id));

    hacerSelectBuscableRemoto('cmbCentroProcedenciaEst', buscarCentrosEducativosRapido);

    setTimeout(() => {
        const inpSigerd = document.getElementById('txtCodigoSigerd');
        if (inpSigerd) inpSigerd.focus();
    }, 150);
}


function configurarEventosInscripcion() {
    document.getElementById('btnVerificarSigerd')
        .addEventListener('click', verificarSigerdInscripcion);
    document.getElementById('cmbProvinciaNacEst')
        .addEventListener('change', () => cargarMunicipiosSelect('cmbProvinciaNacEst', 'cmbMunicipioNacEst'));
    document.getElementById('cmbProvinciaTutor')
        .addEventListener('change', () => cargarMunicipiosSelect('cmbProvinciaTutor', 'cmbMunicipioTutor'));
    document.getElementById('btnBuscarTutor')
        .addEventListener('click', buscarTutorExistenteIns);
    document.getElementById('btnAgregarTutorLista')
        .addEventListener('click', agregarTutorAListaIns);
    document.getElementById('cmbModalidadIns')
        .addEventListener('change', cargarTitulosInscripcion);
    document.getElementById('btnGuardarInscripcion')
        .addEventListener('click', guardarInscripcionCompleta);
    document.getElementById('btnLimpiarInscripcion')
        .addEventListener('click', limpiarFormularioInscripcion);
    document.getElementById('txtCodigoSigerd')
        .addEventListener('blur', verificarSigerdAlSalirIns);
    document.getElementById('txtCedulaEst')
        .addEventListener('blur', verificarCedulaEstudianteAlSalirIns);

    document.getElementById('cmbProvinciaTutor')
        .addEventListener('change', async () => {
            await cargarMunicipiosSelect('cmbProvinciaTutor', 'cmbMunicipioTutor');
            await cargarSectoresTutorIns();
        });
    document.getElementById('cmbMunicipioTutor')
        .addEventListener('change', () => cargarSectoresTutorIns());
    
    document.getElementById('btnNuevoSectorTutorIns')
        .addEventListener('click', abrirModalNuevoSectorTutorIns);


    const inpCedTutor = document.getElementById('txtCedulaTutor');
    inpCedTutor.addEventListener('blur', verificarCedulaTutorAlDigitar);
    inpCedTutor.addEventListener('input', () => {
        if (limpiarSoloDigitos(inpCedTutor.value).length === 11) {
            verificarCedulaTutorAlDigitar();
        }
    });

    document.getElementById('txtPasaporteTutor')
        .addEventListener('blur', verificarPasaporteTutorAlDigitar);

    // Foco automático al cambiar a cualquier pestaña (clic directo o botón Siguiente/Anterior)
    const focoPorPestana = {
        'tab-estudiante-btn': 'txtCodigoSigerd',
        'tab-tutores-btn': 'txtCedulaTutor',
        'tab-matricula-btn': 'cmbAnoEscolarIns'
    };

    Object.entries(focoPorPestana).forEach(([idTab, idCampo]) => {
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

    activarMascaraFechaDMY();
    configurarExclusionDocumentoEstudianteIns();
    configurarExclusionDocumentoTutorIns();
}

async function verificarCedulaTutorAlDigitar() {
    const inpCed = document.getElementById('txtCedulaTutor');
    const cedula = limpiarSoloDigitos(inpCed.value);
    if (!cedula || cedula.length !== 11) return;

    // 1. Verificar si ya fue agregado a la lista temporal de esta inscripción
    const yaEnLista = tutoresAgregadosIns.some(t => limpiarSoloDigitos(t.datosTutor.cedula) === cedula);
    if (yaEnLista) {
        mensajeError('Este tutor ya fue agregado a la lista de esta inscripción.');
        inpCed.value = '';
        setTimeout(() => inpCed.focus(), 100);
        return;
    }

    // 2. Consultar en Supabase (primero sin guiones, y si no aparece, con guiones)
    const idActual = document.getElementById('hdnIdTutorEncontrado').value;
    if (!idActual) {
        try {
            const cedulaConGuiones = cedula.replace(/(\d{3})(\d{7})(\d{1})/, '$1-$2-$3');
            let tutor = await buscarTutorPorDocumento(cedula);
            if (!tutor) {
                tutor = await buscarTutorPorDocumento(cedulaConGuiones);
            }

            if (tutor) {
                // Marcamos temporalmente para evitar doble alerta si se dispara blur mientras se decide
                document.getElementById('hdnIdTutorEncontrado').value = tutor.id_tutor;

                const respuesta = await Swal.fire({
                    icon: 'question',
                    title: 'Cédula ya registrada',
                    text: `Esta cédula pertenece a ${tutor.primer_nombre} ${tutor.primer_apellido}. ¿Desea cargar sus datos para vincularlo?`,
                    showCancelButton: true,
                    confirmButtonText: 'Sí, cargar datos',
                    cancelButtonText: 'No, fue un error',
                    allowOutsideClick: false,
                    returnFocus: false
                });

                if (respuesta.isConfirmed) {
                    document.getElementById('txtBuscarDocTutor').value = tutor.cedula;
                    await buscarTutorExistenteIns();
                } else {
                    // Si fue un error de digitación: liberar ID, borrar cédula y devolver el foco
                    document.getElementById('hdnIdTutorEncontrado').value = '';
                    inpCed.value = '';
                    setTimeout(() => inpCed.focus(), 100);
                }
            }
        } catch (error) {
            console.error('Error verificando cédula del tutor:', error);
        }
    }
}

async function verificarPasaporteTutorAlDigitar() {
    const inpPass = document.getElementById('txtPasaporteTutor');
    const pasaporte = inpPass.value.trim().toUpperCase();
    if (!pasaporte) return;

    // Normalizamos a mayúsculas en el campo visualmente
    inpPass.value = pasaporte;

    // 1. Verificar si ya fue agregado a la lista temporal de esta inscripción
    const yaEnLista = tutoresAgregadosIns.some(
        t => (t.datosTutor.pasaporte || '').trim().toUpperCase() === pasaporte
    );
    if (yaEnLista) {
        mensajeError('Este tutor ya fue agregado a la lista de esta inscripción.');
        inpPass.value = '';
        setTimeout(() => inpPass.focus(), 100);
        return;
    }

    // 2. Consultar en Supabase si no hay un tutor ya cargado
    const idActual = document.getElementById('hdnIdTutorEncontrado').value;
    if (!idActual) {
        try {
            const tutor = await buscarTutorPorDocumento(pasaporte);

            if (tutor) {
                // Marcamos el ID temporalmente para evitar doble alerta al perder el foco
                document.getElementById('hdnIdTutorEncontrado').value = tutor.id_tutor;

                const respuesta = await Swal.fire({
                    icon: 'question',
                    title: 'Pasaporte ya registrado',
                    text: `Este pasaporte pertenece a ${tutor.primer_nombre} ${tutor.primer_apellido}. ¿Desea cargar sus datos para vincularlo?`,
                    showCancelButton: true,
                    confirmButtonText: 'Sí, cargar datos',
                    cancelButtonText: 'No, fue un error',
                    allowOutsideClick: false,
                    returnFocus: false
                });

                if (respuesta.isConfirmed) {
                    document.getElementById('txtBuscarDocTutor').value = tutor.pasaporte;
                    await buscarTutorExistenteIns();
                } else {
                    document.getElementById('hdnIdTutorEncontrado').value = '';
                    inpPass.value = '';
                    setTimeout(() => inpPass.focus(), 100);
                }
            }
        } catch (error) {
            console.error('Error verificando pasaporte del tutor:', error);
        }
    }
}

// ---------------------------------------------------------
// CARGA DE COMBOS Y CATÁLOGOS
// ---------------------------------------------------------

async function cargarCatalogosPersonalesIns() {
    const [nacionalidades, provincias, oficialias, situaciones] = await Promise.all([
        obtenerNacionalidades(),
        obtenerProvinciasActivas(),
        obtenerOficialias(),
        obtenerSituacionesFamiliaresActivas()
    ]);

    llenarSelect('cmbNacionalidadEst', nacionalidades, 'id_nacionalidad', 'nacionalidad');
    llenarSelect('cmbProvinciaNacEst', provincias, 'id_provincia', 'provincia');
    llenarSelect('cmbProvinciaTutor', provincias, 'id_provincia', 'provincia');
    llenarSelect('cmbOficialiaEst', oficialias, 'id_oficialia', 'oficialia');
    llenarSelect('cmbSituacionFamiliarEst', situaciones, 'id_situacion_familiar', 'situacion_familiar');
}

async function cargarCatalogosTutoresIns() {
    const [parentescos, ocupaciones, niveles] = await Promise.all([
        obtenerParentescosActivos(),
        obtenerOcupacionesActivas(),
        obtenerNivelesAcademicosActivos()
    ]);

    llenarSelect('cmbParentescoTutor', parentescos, 'id_parentesco', 'parentesco');
    llenarSelect('cmbOcupacionTutor', ocupaciones, 'id_ocupacion', 'ocupacion');
    llenarSelect('cmbNivelAcademicoTutor', niveles, 'id_nivel_academico', 'nivel_academico');
}

async function cargarCatalogoDocumentosIns() {
    catalogoDocumentosIns = await obtenerCatalogoDocumentosActivos();
    const tbody1 = document.getElementById('tbodyDocumentosInsCol1');
    const tbody2 = document.getElementById('tbodyDocumentosInsCol2');
    if (!tbody1 || !tbody2) return;

    tbody1.innerHTML = '';
    tbody2.innerHTML = '';

    const mitad = Math.ceil(catalogoDocumentosIns.length / 2);

    const crearFilaDocHtml = (doc) => `
    <tr>
        <td class="text-center">
            <input type="checkbox" class="form-check-input chk-doc-ins"
                data-id="${doc.id_tipo_documento}"
                data-obligatorio="${doc.obligatorio}"
                data-nombre="${doc.nombre_documento}"
                onchange="if(this.checked) this.closest('tr').querySelector('.chk-doc-pend-ins').checked = false;">
        </td>
        <td class="text-center">
            <input type="checkbox" class="form-check-input border-warning chk-doc-pend-ins"
                data-id="${doc.id_tipo_documento}"
                data-nombre="${doc.nombre_documento}"
                onchange="if(this.checked) this.closest('tr').querySelector('.chk-doc-ins').checked = false;">
        </td>
        <td>${doc.nombre_documento}</td>
        <td>
            ${doc.obligatorio
                ? '<span class="badge bg-danger">Obligatorio</span>'
                : '<span class="badge bg-secondary">Opcional</span>'}
        </td>
        <td>
            <input type="text" class="form-control form-control-sm txt-obs-doc-ins"
                data-id="${doc.id_tipo_documento}" placeholder="Observación opcional...">
        </td>
    </tr>
`;


    catalogoDocumentosIns.slice(0, mitad).forEach(doc => {
        tbody1.innerHTML += crearFilaDocHtml(doc);
    });

    catalogoDocumentosIns.slice(mitad).forEach(doc => {
        tbody2.innerHTML += crearFilaDocHtml(doc);
    });
}


async function cargarCatalogosSaludIns() {
    const [vacunas, enfermedades] = await Promise.all([
        obtenerVacunas(),
        obtenerEnfermedades()
    ]);

    const tbodyVac = document.getElementById('tbodyVacunasInscripcion');
    if (tbodyVac) {
        tbodyVac.innerHTML = vacunas.filter(v => v.activo).map(v => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-vacuna-ins" data-id="${v.id_vacuna}">
                </td>
                <td>${v.vacuna}</td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-vac-ins" data-id="${v.id_vacuna}" placeholder="Observación...">
                </td>
            </tr>
        `).join('');
    }

    const tbodyEnf = document.getElementById('tbodyEnfermedadesInscripcion');
    if (tbodyEnf) {
        tbodyEnf.innerHTML = enfermedades.filter(e => e.activo).map(e => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-enfermedad-ins" data-id="${e.id_enfermedad}">
                </td>
                <td>${e.enfermedad}</td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-enf-ins" data-id="${e.id_enfermedad}" placeholder="Observación...">
                </td>
            </tr>
        `).join('');
    }
}


async function cargarCatalogosAcademicosIns() {
    const [anos, modalidades, grados, secciones, condiciones] = await Promise.all([
        obtenerAnosEscolares(),
        obtenerModalidades(),
        obtenerGrados(),
        obtenerSecciones(),
        obtenerCondicionesAcademicasActivas()
    ]);

    llenarSelect('cmbAnoEscolarIns', anos.filter(a => a.activo), 'id_ano', 'ano_escolar');
    llenarSelect('cmbModalidadIns', modalidades.filter(m => m.activo), 'id_modalidad', 'modalidad');
    llenarSelect('cmbGradoIns', grados.filter(g => g.activo), 'id_grado', 'grado');
    llenarSelect('cmbSeccionIns', secciones.filter(s => s.activo), 'id_seccion', 'seccion');
    llenarSelect('cmbCondicionAnteriorIns', condiciones, 'id_condicion_academica', 'condicion_academica');

}

function llenarSelect(idSelect, lista, campoValor, campoTexto) {
    const cmb = document.getElementById(idSelect);
    if (!cmb) return;
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    (lista || []).forEach(item => {
        cmb.innerHTML += `<option value="${item[campoValor]}">${item[campoTexto]}</option>`;
    });
}

async function cargarMunicipiosSelect(idCmbProvincia, idCmbMunicipio) {
    const idProvincia = document.getElementById(idCmbProvincia).value;
    const cmbMun = document.getElementById(idCmbMunicipio);
    cmbMun.innerHTML = '<option value="">Seleccione...</option>';
    if (!idProvincia) return;

    const municipios = await obtenerMunicipiosPorProvincia(idProvincia);
    llenarSelect(idCmbMunicipio, municipios, 'id_municipio', 'municipio');
}

async function cargarTitulosInscripcion() {
    const idModalidad = document.getElementById('cmbModalidadIns').value;
    const cmbTitulo = document.getElementById('cmbTituloIns');
    cmbTitulo.innerHTML = '<option value="">Seleccione...</option>';
    if (!idModalidad) return;

    const titulos = await obtenerTitulosPorModalidad(idModalidad);
    llenarSelect('cmbTituloIns', titulos, 'id_titulo', 'titulo');
}

// ---------------------------------------------------------
// VALIDACIONES Y GESTIÓN DE TUTORES
// ---------------------------------------------------------

async function verificarSigerdInscripcion() {
    const codigo = document.getElementById('txtCodigoSigerd').value.trim();
    if (!codigo) {
        mensajeError('Ingrese un Código SIGERD para verificar.');
        return;
    }

    try {
        const existente = await existeCodigoSigerd(codigo);
        if (existente) {
            mensajeError(`El Código SIGERD ya pertenece a: ${existente.primer_nombre} ${existente.primer_apellido}. Use el módulo de Reinscripción.`);
        } else {
            Swal.fire('Disponible', 'El Código SIGERD no está registrado. Puede continuar.', 'success');
        }
    } catch (error) {
        console.error(error);
        mensajeError('Error verificando Código SIGERD.');
    }
}

async function buscarTutorExistenteIns() {
    const rawDoc = document.getElementById('txtBuscarDocTutor').value.trim();
    if (!rawDoc) {
        mensajeError('Ingrese la cédula o pasaporte del tutor.');
        return;
    }

    // Limpiar guiones si es búsqueda numérica (cédula) para que coincida en Supabase
    const doc = /^[0-9-]+$/.test(rawDoc) ? limpiarSoloDigitos(rawDoc) : rawDoc;

    try {
        const tutor = await buscarTutorPorDocumento(doc);
        if (!tutor) {
            document.getElementById('hdnIdTutorEncontrado').value = '';
            document.getElementById('lblEstadoTutor').innerHTML =
                '<span class="text-warning fw-semibold">Tutor no encontrado. Complete los datos para registrarlo como nuevo.</span>';
            if (/^\d{11}$/.test(doc)) {
                const inpCed = document.getElementById('txtCedulaTutor');
                inpCed.value = doc;
                inpCed.dispatchEvent(new Event('input'));
            }
            return;
        }

        document.getElementById('hdnIdTutorEncontrado').value = tutor.id_tutor;
        document.getElementById('txtPrimerNombreTutor').value = tutor.primer_nombre || '';
        document.getElementById('txtSegundoNombreTutor').value = tutor.segundo_nombre || '';
        document.getElementById('txtPrimerApellidoTutor').value = tutor.primer_apellido || '';
        document.getElementById('txtSegundoApellidoTutor').value = tutor.segundo_apellido || '';

        // Rellenar y disparar 'input' para aplicar la máscara visualmente
        const inpCed = document.getElementById('txtCedulaTutor');
        inpCed.value = tutor.cedula || '';
        inpCed.dispatchEvent(new Event('input'));

        document.getElementById('txtPasaporteTutor').value = tutor.pasaporte || '';

        const inpCel = document.getElementById('txtCelularTutor');
        inpCel.value = tutor.telefono_celular || '';
        inpCel.dispatchEvent(new Event('input'));

        const inpTelTrab = document.getElementById('txtTelTrabajoTutor');
        inpTelTrab.value = tutor.telefono_trabajo || '';
        inpTelTrab.dispatchEvent(new Event('input'));

        document.getElementById('txtCorreoTutor').value = tutor.correo || '';
        document.getElementById('cmbOcupacionTutor').value = tutor.id_ocupacion || '';
        document.getElementById('cmbNivelAcademicoTutor').value = tutor.id_nivel_academico || '';
        document.getElementById('cmbProvinciaTutor').value = tutor.id_provincia || '';

        if (tutor.id_provincia) {
            await cargarMunicipiosSelect('cmbProvinciaTutor', 'cmbMunicipioTutor');
            document.getElementById('cmbMunicipioTutor').value = tutor.id_municipio || '';
        } else {
            document.getElementById('cmbMunicipioTutor').innerHTML = '<option value="">Seleccione...</option>';
        }

        await cargarSectoresTutorIns(tutor.id_sector || null);
        if (!tutor.id_sector && tutor.barrio) {
            const cmbSec = document.getElementById('cmbSectorTutor');
            const optCoincide = Array.from(cmbSec.options).find(o => o.text.toLowerCase() === tutor.barrio.trim().toLowerCase());
            if (optCoincide) cmbSec.value = optCoincide.value;
        }

        ['cmbOcupacionTutor', 'cmbNivelAcademicoTutor', 'cmbProvinciaTutor', 'cmbMunicipioTutor', 'cmbSectorTutor'].forEach(id => {
            const sel = document.getElementById(id);
            const inp = sel?.parentElement?.querySelector('input[type="text"]');
            if (sel && inp) {
                const opt = sel.options[sel.selectedIndex];
                inp.value = (opt && opt.value) ? opt.text : '';
            }
        });

        document.getElementById('txtCalleTutor').value = tutor.calle || '';
        document.getElementById('txtNoCasaTutor').value = tutor.no_casa || '';

        document.getElementById('lblEstadoTutor').innerHTML =
            `<span class="text-success fw-semibold">Tutor encontrado: ${tutor.primer_nombre} ${tutor.primer_apellido}. Se vinculará a este estudiante.</span>`;
    } catch (error) {
        console.error(error);
        mensajeError('Error buscando tutor.');
    }
}

function agregarTutorAListaIns() {
    const cmbParentesco = document.getElementById('cmbParentescoTutor');
    const idParentesco = cmbParentesco.value;
    const nombreParentesco = cmbParentesco.options[cmbParentesco.selectedIndex]?.text || '';
    const primerNombre = document.getElementById('txtPrimerNombreTutor').value.trim();
    const primerApellido = document.getElementById('txtPrimerApellidoTutor').value.trim();

    const cmbSector = document.getElementById('cmbSectorTutor');
    const idSector = cmbSector?.value || null;
    const nombreSector = (idSector && cmbSector.selectedIndex > 0)
        ? cmbSector.options[cmbSector.selectedIndex].text
        : null;

    // Limpiar guiones y paréntesis para guardar solo dígitos en Supabase
    const cedula = limpiarSoloDigitos(document.getElementById('txtCedulaTutor').value);
    const pasaporte = document.getElementById('txtPasaporteTutor').value.trim().toUpperCase() || null;
    const celular = limpiarSoloDigitos(document.getElementById('txtCelularTutor').value);
    const telTrabajo = limpiarSoloDigitos(document.getElementById('txtTelTrabajoTutor').value);

    if (!idParentesco || !primerNombre || !primerApellido) {
        mensajeError('Debe completar Parentesco, Primer Nombre y Primer Apellido.');
        return;
    }

    if (!cedula && !pasaporte) {
        mensajeError('Debe ingresar al menos la Cédula o el Pasaporte del tutor.');
        return;
    }

    if (cedula && cedula.length !== 11) {
        mensajeError('La cédula del tutor debe contener 11 dígitos.');
        return;
    }

    // Verificar duplicado en la lista actual (por cédula o por pasaporte)
    const duplicadoEnLista = tutoresAgregadosIns.some(t =>
        (cedula && limpiarSoloDigitos(t.datosTutor.cedula) === cedula) ||
        (pasaporte && (t.datosTutor.pasaporte || '').trim().toUpperCase() === pasaporte)
    );

    if (duplicadoEnLista) {
        mensajeError('Ya existe un tutor con este documento en la lista.');
        return;
    }

    const idTutor = document.getElementById('hdnIdTutorEncontrado').value || null;
    const esPrincipal = document.getElementById('chkContactoPrincipal').checked;

    if (esPrincipal) {
        tutoresAgregadosIns.forEach(t => t.es_contacto_principal = false);
    }

    tutoresAgregadosIns.push({
        id_tutor: idTutor ? Number(idTutor) : null,
        id_parentesco: Number(idParentesco),
        nombre_parentesco: nombreParentesco,
        es_contacto_principal: esPrincipal,
        vive_con_estudiante: document.getElementById('chkViveConEstudiante').checked,
        es_tutor_legal: document.getElementById('chkTutorLegal').checked,
        fallecido: document.getElementById('chkTutorFallecido').checked,
        datosTutor: {
            primer_nombre: primerNombre,
            segundo_nombre: document.getElementById('txtSegundoNombreTutor').value.trim() || null,
            primer_apellido: primerApellido,
            segundo_apellido: document.getElementById('txtSegundoApellidoTutor').value.trim() || null,
            cedula: cedula || null,
            pasaporte: pasaporte,
            telefono_celular: celular,
            telefono_trabajo: telTrabajo,
            correo: document.getElementById('txtCorreoTutor').value.trim() || null,
            id_ocupacion: document.getElementById('cmbOcupacionTutor').value || null,
            id_nivel_academico: document.getElementById('cmbNivelAcademicoTutor').value || null,
            id_provincia: document.getElementById('cmbProvinciaTutor').value || null,
            id_municipio: document.getElementById('cmbMunicipioTutor').value || null,
            id_sector: idSector ? Number(idSector) : null,
            barrio: nombreSector,
            calle: document.getElementById('txtCalleTutor').value.trim() || null,
            no_casa: document.getElementById('txtNoCasaTutor').value.trim() || null
        }
    });

    renderizarTablaTutoresIns();
    limpiarCamposTutorIns();
}

function renderizarTablaTutoresIns() {
    const tbody = document.getElementById('tbodyTutoresInscripcion');
    const badge = document.getElementById('badgeConteoTutores');

    if (badge) {
        badge.textContent = tutoresAgregadosIns.length;
        badge.className = tutoresAgregadosIns.length > 0
            ? 'badge bg-primary ms-1'
            : 'badge bg-secondary ms-1';
    }

    if (tutoresAgregadosIns.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted small">No se han agregado tutores aún.</td></tr>';
        return;
    }

    let filasHTML = '';

    tutoresAgregadosIns.forEach(function (item, idx) {
        const d = item.datosTutor;
        const nombreCompleto = [d.primer_nombre, d.segundo_nombre, d.primer_apellido, d.segundo_apellido]
            .filter(Boolean)
            .join(' ');

        const doc = d.cedula
            ? d.cedula.replace(/(\d{3})(\d{7})(\d{1})/, '$1-$2-$3')
            : (d.pasaporte || 'N/A');

        const celFormateado = d.telefono_celular
            ? d.telefono_celular.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3')
            : '';

        let roles = '';
        if (item.es_contacto_principal) {
            roles += '<span class="badge bg-primary me-1">Principal</span>';
        }
        if (item.es_tutor_legal) {
            roles += '<span class="badge bg-info text-dark">Legal</span>';
        }
        if (!roles) {
            roles = '<span class="text-muted small">-</span>';
        }

        filasHTML += '<tr>';
        filasHTML += '<td>' + item.nombre_parentesco + '</td>';
        filasHTML += '<td>' + nombreCompleto + '</td>';
        filasHTML += '<td>' + doc + '</td>';
        filasHTML += '<td>' + celFormateado + '</td>';
        filasHTML += '<td>' + roles + '</td>';
        filasHTML += '<td class="text-center">';
        filasHTML += '<button type="button" class="btn btn-sm btn-danger py-0 px-2" onclick="eliminarTutorListaIns(' + idx + ')">';
        filasHTML += '<i class="bi bi-trash"></i>';
        filasHTML += '</button>';
        filasHTML += '</td>';
        filasHTML += '</tr>';
    });

    tbody.innerHTML = filasHTML;
}

function eliminarTutorListaIns(indice) {
    tutoresAgregadosIns.splice(indice, 1);
    renderizarTablaTutoresIns();
}

function limpiarCamposTutorIns() {
    document.getElementById('hdnIdTutorEncontrado').value = '';
    document.getElementById('txtBuscarDocTutor').value = '';
    
    // Limpiar parentesco (valor y actualización visual)
    const cmbParentesco = document.getElementById('cmbParentescoTutor');
    cmbParentesco.value = '';
    cmbParentesco.selectedIndex = 0;
    cmbParentesco.dispatchEvent(new Event('change'));

    document.getElementById('txtPrimerNombreTutor').value = '';
    document.getElementById('txtSegundoNombreTutor').value = '';
    document.getElementById('txtPrimerApellidoTutor').value = '';
    document.getElementById('txtSegundoApellidoTutor').value = '';
    document.getElementById('txtCedulaTutor').value = '';
    document.getElementById('txtPasaporteTutor').value = '';
    document.getElementById('txtCelularTutor').value = '';
    document.getElementById('txtTelTrabajoTutor').value = '';
    document.getElementById('txtCorreoTutor').value = '';
    document.getElementById('cmbOcupacionTutor').value = '';
    document.getElementById('cmbOcupacionTutor').dispatchEvent(new Event('change'));
    document.getElementById('cmbNivelAcademicoTutor').value = '';
    document.getElementById('cmbProvinciaTutor').value = '';
    document.getElementById('cmbMunicipioTutor').innerHTML = '<option value="">Seleccione...</option>';
    document.getElementById('cmbSectorTutor').value = '';
    document.getElementById('txtCalleTutor').value = '';
    document.getElementById('txtNoCasaTutor').value = '';
    
    // Desmarcar todos los checkboxes del bloque
    document.getElementById('chkContactoPrincipal').checked = false;
    document.getElementById('chkViveConEstudiante').checked = false;
    document.getElementById('chkTutorLegal').checked = false;
    document.getElementById('chkTutorFallecido').checked = false;
    document.getElementById('chkTutorFallecido').dispatchEvent(new Event('change'));

    // Limpiar visualmente los inputs generados por hacerSelectBuscable()
    ['cmbParentescoTutor', 'cmbOcupacionTutor', 'cmbNivelAcademicoTutor', 'cmbProvinciaTutor', 'cmbMunicipioTutor', 'cmbSectorTutor'].forEach(id => {
        const sel = document.getElementById(id);
        const inp = sel?.parentElement?.querySelector('input[type="text"]');
        if (inp) inp.value = '';
    });

    document.getElementById('lblEstadoTutor').textContent = 'Listo para agregar otro tutor si es necesario.';
    
    const inpCed = document.getElementById('txtCedulaTutor');
    const inpPass = document.getElementById('txtPasaporteTutor');
    if (inpCed) inpCed.disabled = false;
    if (inpPass) inpPass.disabled = false;

    setTimeout(() => {
        if (inpCed) inpCed.focus();
    }, 100);
}

// ---------------------------------------------------------
// GUARDAR INSCRIPCIÓN COMPLETA
// ---------------------------------------------------------
async function guardarInscripcionCompleta() {
    
    await ejecutarConBloqueoBoton('btnGuardarInscripcion', async () => {
        try {
            const codigoSigerd = leerValorCampo('txtCodigoSigerd');
            const primerNombre = leerValorCampo('txtPrimerNombreEst');
            const primerApellido = leerValorCampo('txtPrimerApellidoEst');
            const sexo = leerValorCampo('cmbSexoEstudiante');
            const fechaNac = convertirDMYaISO(leerValorCampo('txtFechaNacimientoEst'));
            const idNacionalidad = leerValorCampo('cmbNacionalidadEst');

            const idAno = leerValorCampo('cmbAnoEscolarIns');
            const fechaInsc = convertirDMYaISO(leerValorCampo('txtFechaInscripcion'));
            const idModalidad = leerValorCampo('cmbModalidadIns');
            const idTitulo = leerValorCampo('cmbTituloIns');
            const idGrado = leerValorCampo('cmbGradoIns');
            const idSeccion = leerValorCampo('cmbSeccionIns');
            const idCondicionAnterior = leerValorCampo('cmbCondicionAnteriorIns');

            if (!codigoSigerd || !primerNombre || !primerApellido || !sexo || !idNacionalidad) {
                cambiarPestanaInscripcion('tab-estudiante-btn');
                mensajeError('Complete todos los campos obligatorios (*) de la pestaña Estudiante y Acta.');
                return;
            }

            if (!fechaNac || !fechaInsc) {
                mensajeError('Verifique que las fechas tengan formato válido (dd/mm/yyyy).');
                return;
            }

            if (tutoresAgregadosIns.length === 0) {
                cambiarPestanaInscripcion('tab-tutores-btn');
                mensajeError('Debe agregar al menos un padre o tutor en la pestaña Padres / Tutores.');
                return;
            }

            if (!idAno || !idModalidad || !idTitulo || !idGrado || !idSeccion || !idCondicionAnterior) {
                cambiarPestanaInscripcion('tab-matricula-btn');
                mensajeError('Complete todos los campos obligatorios (*) de la Asignación Académica.');
                return;
            }

            const yaExiste = await existeCodigoSigerd(codigoSigerd);
            if (yaExiste) {
                cambiarPestanaInscripcion('tab-estudiante-btn');
                mensajeError('El Código SIGERD ya está registrado (' + yaExiste.primer_nombre + ' ' + yaExiste.primer_apellido + ').');
                return;
            }

            const documentosSeleccionados = [];
            const checksEntregados = document.querySelectorAll('.chk-doc-ins');

            for (let i = 0; i < checksEntregados.length; i++) {
                const chk = checksEntregados[i];
                const idTipo = Number(chk.dataset.id);
                const obligatorio = chk.dataset.obligatorio === 'true';
                const nombreDoc = chk.dataset.nombre;
                const chkPend = document.querySelector(`.chk-doc-pend-ins[data-id="${idTipo}"]`);
                const esPendiente = chkPend ? chkPend.checked : false;
                const obsInput = document.querySelector(`.txt-obs-doc-ins[data-id="${idTipo}"]`);

                if (chk.checked || esPendiente) {
                    documentosSeleccionados.push({
                        id_tipo_documento: idTipo,
                        pendiente: esPendiente,
                        observacion: obsInput ? obsInput.value.trim() : null
                    });
                } else if (obligatorio) {
                    cambiarPestanaInscripcion('tab-documentos-btn');
                    const confirmar = await Swal.fire({
                        title: 'Documento obligatorio sin marcar',
                        text: `Falta marcar "${nombreDoc}" como Entregó o Pendiente. ¿Desea continuar de todos modos?`,
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonText: 'Sí, continuar',
                        cancelButtonText: 'Revisar'
                    });
                    if (!confirmar.isConfirmed) return;
                }
            }


            const vacunasSeleccionadas = [];
            document.querySelectorAll('.chk-vacuna-ins:checked').forEach(chk => {
                const idVac = Number(chk.dataset.id);
                const obsInput = document.querySelector(`.txt-obs-vac-ins[data-id="${idVac}"]`);
                vacunasSeleccionadas.push({
                    id_vacuna: idVac,
                    observacion: obsInput ? obsInput.value.trim() : null
                });
            });

            const enfermedadesSeleccionadas = [];
            document.querySelectorAll('.chk-enfermedad-ins:checked').forEach(chk => {
                const idEnf = Number(chk.dataset.id);
                const obsInput = document.querySelector(`.txt-obs-enf-ins[data-id="${idEnf}"]`);
                enfermedadesSeleccionadas.push({
                    id_enfermedad: idEnf,
                    observacion: obsInput ? obsInput.value.trim() : null
                });
            });

            const datosEstudiante = {
                codigo_sigerd: codigoSigerd,
                no_expediente: null,
                primer_nombre: primerNombre,
                segundo_nombre: leerValorCampo('txtSegundoNombreEst') || null,
                primer_apellido: primerApellido,
                segundo_apellido: leerValorCampo('txtSegundoApellidoEst') || null,
                sexo: sexo,
                fecha_nacimiento: fechaNac,
                id_nacionalidad: Number(idNacionalidad),
                id_provincia_nacimiento: leerValorCampo('cmbProvinciaNacEst') || null,
                id_municipio_nacimiento: leerValorCampo('cmbMunicipioNacEst') || null,
                id_oficialia: leerValorCampo('cmbOficialiaEst') || null,
                libro: leerValorCampo('txtLibroActa') || null,
                folio: leerValorCampo('txtFolioActa') || null,
                no_acta: leerValorCampo('txtNoActa') || null,
                ano_acta: leerValorCampo('txtAnoActa') || null,
                id_centro_procedencia: document.getElementById('cmbCentroProcedenciaEst').value || null,
                cedula: limpiarSoloDigitos(leerValorCampo('txtCedulaEst')),
                pasaporte: leerValorCampo('txtPasaporteEst') || null,
                id_situacion_familiar: leerValorCampo('cmbSituacionFamiliarEst') || null,
                observacion_familiar: leerValorCampo('txtObservacionFamiliarEst') || null,
                otras_vacunas: leerValorCampo('txtOtrasVacunasIns') || null,
                otras_enfermedades: leerValorCampo('txtOtrasEnfermedadesIns') || null
                
            };

            const datosMatricula = {
                id_ano: Number(idAno),
                fecha_inscripcion: fechaInsc,
                id_modalidad: Number(idModalidad),
                id_titulo: Number(idTitulo),
                id_grado: Number(idGrado),
                id_seccion: Number(idSeccion),
                id_condicion_academica: null,
                id_condicion_academica_anterior: idCondicionAnterior ? Number(idCondicionAnterior) : null
            };

            const dispositivosSeleccionados = [];
            document.querySelectorAll('.chk-disp-ins:checked').forEach(chk => {
            const idDisp = Number(chk.dataset.id);
            const obsInput = document.querySelector(`.txt-obs-disp-ins[data-id="${idDisp}"]`);
                dispositivosSeleccionados.push({
                    id_dispositivo: idDisp,
                    observacion: obsInput ? obsInput.value.trim() : null
                });
            });

            // Guardamos todas las autorizaciones (marcadas como true o false) para dejar constancia expresa
            const autorizacionesSeleccionadas = [];
            document.querySelectorAll('.chk-aut-ins').forEach(chk => {
            const idAut = Number(chk.dataset.id);
            const obsInput = document.querySelector(`.txt-obs-aut-ins[data-id="${idAut}"]`);
                autorizacionesSeleccionadas.push({
                    id_autorizacion: idAut,
                    autorizado: chk.checked,
                    observacion: obsInput ? obsInput.value.trim() : null
                });
            });


            await registrarInscripcionCompletaBD({
                datosEstudiante: datosEstudiante,
                listaTutores: tutoresAgregadosIns,
                documentosSeleccionados: documentosSeleccionados,
                vacunasSeleccionadas: vacunasSeleccionadas,
                enfermedadesSeleccionadas: enfermedadesSeleccionadas,
                datosMatricula: datosMatricula,
                dispositivosSeleccionados,
                autorizacionesSeleccionadas,
            });

            await Swal.fire({
                title: 'Inscripción Exitosa',
                text: 'El estudiante ' + primerNombre + ' ' + primerApellido + ' ha sido inscrito correctamente.',
                icon: 'success',
                showConfirmButton: false,
                timer: 1800,
                timerProgressBar: true
            });

            limpiarFormularioInscripcion();
            } catch (error) {
                console.error(error);
                mensajeError('Error al guardar la inscripción: ' + (error.message || 'Verifique los datos.'));
            }
    }, 'Inscribiendo...');
}

function limpiarFormularioInscripcion() {
    document.querySelectorAll('#contenidoPrincipal input[type="text"], #contenidoPrincipal input[type="email"], #contenidoPrincipal input[type="date"]')
        .forEach(input => {
            input.value = '';
            input.disabled = false;
        });

    document.querySelectorAll('#contenidoPrincipal select')
        .forEach(select => {
            select.disabled = false;
            select.value = '';
            select.dispatchEvent(new Event('change'));
        });

    const cmbCentro = document.getElementById('cmbCentroProcedenciaEst');
    if (cmbCentro) {
        cmbCentro.innerHTML = '<option value="">Seleccione...</option>';
        cmbCentro.value = '';
        cmbCentro.dispatchEvent(new Event('change'));
    }

    document.querySelectorAll('.chk-doc-ins, .chk-doc-pend-ins, .chk-vacuna-ins, .chk-enfermedad-ins, .chk-disp-ins, .chk-aut-ins')
        .forEach(chk => chk.checked = false);

    tutoresAgregadosIns = [];
    renderizarTablaTutoresIns();
    limpiarCamposTutorIns();

    document.getElementById('txtFechaInscripcion').value = obtenerFechaHoyDMY();

    cambiarPestanaInscripcion('tab-estudiante-btn');
    setTimeout(() => {
        const inpSigerd = document.getElementById('txtCodigoSigerd');
        if (inpSigerd) {
            inpSigerd.focus();
            inpSigerd.select();
        }
    }, 250);
}

function cambiarPestanaInscripcion(idBotonTab) {
    const boton = document.getElementById(idBotonTab);
    if (boton) {
        boton.click();
    }
}

function leerValorCampo(id) {
    const el = document.getElementById(id);
    if (!el) {
        console.warn('No se encontró en el HTML el elemento con id:', id);
        return '';
    }
    return el.value.trim();
}

async function verificarSigerdAlSalirIns() {
    const inp = document.getElementById('txtCodigoSigerd');
    const codigo = inp.value.trim();
    if (!codigo) return;

    try {
        const existente = await existeCodigoSigerd(codigo);
        if (existente) {
            const nombreCompleto = [
                existente.primer_nombre,
                existente.segundo_nombre,
                existente.primer_apellido,
                existente.segundo_apellido
            ].filter(Boolean).join(' ');

           await Swal.fire({
                icon: 'warning',
                title: 'Código SIGERD ya registrado',
                text: `Este código pertenece a: ${nombreCompleto}. Utilice el módulo de Reinscripción.`,
                confirmButtonText: 'Entendido',
                allowOutsideClick: false,
                returnFocus: false // Evita que SweetAlert devuelva el foco al campo siguiente
            });

            inp.value = '';
            setTimeout(() => inp.focus(), 100); // Fuerza el regreso al Código SIGERD
        }
    } catch (error) {
        console.error('Error verificando Código SIGERD al salir:', error);
    }
}

async function verificarCedulaEstudianteAlSalirIns() {
    const inpCed = document.getElementById('txtCedulaEst');
    const cedula = limpiarSoloDigitos(inpCed.value);
    if (!cedula || cedula.length !== 11) return;

    try {
        const cedulaConGuiones = cedula.replace(/(\d{3})(\d{7})(\d{1})/, '$1-$2-$3');
        const { data, error } = await supabaseClient
            .from('estudiantes_tabla')
            .select('primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, codigo_sigerd')
            .or(`cedula.eq.${cedula},cedula.eq.${cedulaConGuiones}`)
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        if (data) {
            const nombreCompleto = [
                data.primer_nombre,
                data.segundo_nombre,
                data.primer_apellido,
                data.segundo_apellido
            ].filter(Boolean).join(' ');

            await Swal.fire({
                icon: 'warning',
                title: 'Cédula ya registrada',
                text: `Esta cédula pertenece al estudiante: ${nombreCompleto} (SIGERD: ${data.codigo_sigerd || 'N/A'}).`,
                confirmButtonText: 'Entendido',
                allowOutsideClick: false,
                returnFocus: false
            });

            inpCed.value = '';
            inpCed.dispatchEvent(new Event('input'));
            setTimeout(() => inpCed.focus(), 100);
        }
    } catch (error) {
        console.error('Error verificando cédula del estudiante:', error);
    }
}

function configurarExclusionDocumentoEstudianteIns() {
    const inpCed = document.getElementById('txtCedulaEst');
    const inpPass = document.getElementById('txtPasaporteEst');
    if (!inpCed || !inpPass) return;

    const idsCamposActa = [
        'cmbProvinciaNacEst',
        'cmbMunicipioNacEst',
        'cmbOficialiaEst',
        'txtLibroActa',
        'txtFolioActa',
        'txtNoActa',
        'txtAnoActa'
    ];

    const alternarCampoActa = (id, bloquear) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.disabled = bloquear;

        if (el.tagName === 'SELECT') {
            if (bloquear) {
                el.value = '';
                if (id === 'cmbMunicipioNacEst') {
                    el.innerHTML = '<option value="">Seleccione...</option>';
                }
            }
            const inpVisual = el.parentElement?.querySelector('input[type="text"]');
            if (inpVisual) {
                inpVisual.disabled = bloquear;
                if (bloquear) inpVisual.value = '';
            }
        } else if (bloquear) {
            el.value = '';
        }
    };

    const sincronizarEstado = () => {
        const tieneCedula = Boolean(limpiarSoloDigitos(inpCed.value));
        const tienePasaporte = Boolean(inpPass.value.trim());

        // Si digita cédula, bloquear pasaporte
        inpPass.disabled = tieneCedula;
        if (tieneCedula) inpPass.value = '';

        // Si digita pasaporte, bloquear cédula y todos los campos del acta
        inpCed.disabled = tienePasaporte;
        if (tienePasaporte) inpCed.value = '';

        idsCamposActa.forEach(id => alternarCampoActa(id, tienePasaporte));
    };

    inpCed.addEventListener('input', sincronizarEstado);
    inpPass.addEventListener('input', sincronizarEstado);
}

function configurarExclusionDocumentoTutorIns() {
    const inpCed = document.getElementById('txtCedulaTutor');
    const inpPass = document.getElementById('txtPasaporteTutor');
    if (!inpCed || !inpPass) return;

    const sincronizarEstado = () => {
        const tieneCedula = Boolean(limpiarSoloDigitos(inpCed.value));
        const tienePasaporte = Boolean(inpPass.value.trim());

        inpPass.disabled = tieneCedula;
        if (tieneCedula) inpPass.value = '';

        inpCed.disabled = tienePasaporte;
        if (tienePasaporte) inpCed.value = '';
    };

    inpCed.addEventListener('input', sincronizarEstado);
    inpPass.addEventListener('input', sincronizarEstado);
}

async function cargarCatalogosRecursosIns() {
    const [dispositivos, autorizaciones] = await Promise.all([
        obtenerCatalogoDispositivosActivos(),
        obtenerCatalogoAutorizacionesActivas()
    ]);

    const tbodyDisp = document.getElementById('tbodyDispositivosIns');
    if (tbodyDisp) {
        tbodyDisp.innerHTML = dispositivos.map(d => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-disp-ins" data-id="${d.id_dispositivo}">
                </td>
                <td>${d.nombre_dispositivo}</td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-disp-ins"
                        data-id="${d.id_dispositivo}" placeholder="Opcional...">
                </td>
            </tr>
        `).join('');
    }

    const tbodyAut = document.getElementById('tbodyAutorizacionesIns');
    if (tbodyAut) {
        tbodyAut.innerHTML = autorizaciones.map(a => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-aut-ins" data-id="${a.id_autorizacion}">
                </td>
                <td>
                    <div class="fw-semibold">${a.nombre_autorizacion}</div>
                    ${a.descripcion ? `<div class="text-muted" style="font-size: 0.72rem; line-height: 1.1;">${a.descripcion}</div>` : ''}
                </td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-aut-ins"
                        data-id="${a.id_autorizacion}" placeholder="Opcional...">
                </td>
            </tr>
        `).join('');
    }
}

async function cargarSectoresTutorIns(idSectorSeleccionar = null) {
    const idMunicipio = document.getElementById('cmbMunicipioTutor').value || null;
    const cmbSector = document.getElementById('cmbSectorTutor');
    if (!cmbSector) return;

    const sectores = await obtenerSectoresActivosPorMunicipio(idMunicipio);
    llenarSelect('cmbSectorTutor', sectores, 'id_sector', 'sector');

    if (idSectorSeleccionar) {
        cmbSector.value = String(idSectorSeleccionar);
    }

    const inpVisual = cmbSector.parentElement?.querySelector('input[type="text"]');
    if (inpVisual) {
        const opt = cmbSector.options[cmbSector.selectedIndex];
        inpVisual.value = (opt && opt.value) ? opt.text : '';
    }
}

async function abrirModalNuevoSectorTutorIns() {
    const cmbMun = document.getElementById('cmbMunicipioTutor');
    const idMunicipio = cmbMun?.value || null;
    if (!idMunicipio) {
        return mensajeError('Primero debe seleccionar la Provincia y el Municipio del tutor.');
    }

    const nombreMun = cmbMun.options[cmbMun.selectedIndex]?.text || '';

    const { value: nombreSector } = await Swal.fire({
        title: 'Nuevo Barrio / Sector',
        html: `
            <div class="text-muted small mb-2">Municipio: <strong>${nombreMun}</strong></div>
            <input id="swalNuevoSectorIns" class="form-control" placeholder="Ej. Barrio Nuevo, Villa Progreso, El Canal...">
        `,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        didOpen: () => document.getElementById('swalNuevoSectorIns')?.focus(),
        preConfirm: () => {
            const val = document.getElementById('swalNuevoSectorIns').value.trim();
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
            await cargarSectoresTutorIns(creado.id_sector);
            Swal.fire({ icon: 'success', title: 'Sector agregado', showConfirmButton: false, timer: 1300 });
        } catch (err) {
            console.error(err);
            mensajeError('No se pudo agregar el sector (puede que ya exista en este municipio).');
        }
    }
}
