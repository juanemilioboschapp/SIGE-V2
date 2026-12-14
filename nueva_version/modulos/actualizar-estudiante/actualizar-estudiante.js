let resultadosBusquedaAct = [];
let tutoresFichaAct = [];
let catalogoDocumentosAct = [];
let catalogoVacunasAct = [];
let catalogoEnfermedadesAct = []

async function inicializarActualizarEstudiante() {
    resultadosBusquedaAct = [];
    tutoresFichaAct = [];

    // Cédulas (Estudiante y Tutor)
    aplicarMascaraCedula(document.getElementById('txtCedulaEstAct'));
    aplicarMascaraCedula(document.getElementById('txtCedulaTutorAct'));

    // Teléfonos y Celulares del Tutor
    aplicarMascaraTelefono(document.getElementById('txtCelularTutorAct'));
    aplicarMascaraTelefono(document.getElementById('txtTelTrabajoTutorAct'));

    configurarEventosActEst();

    activarFormatoNombrePropio([
        'txtPrimerNombreEstAct',
        'txtSegundoNombreEstAct',
        'txtPrimerApellidoEstAct',
        'txtSegundoApellidoEstAct',
        'txtPrimerNombreTutorAct',
        'txtSegundoNombreTutorAct',
        'txtPrimerApellidoTutorAct',
        'txtSegundoApellidoTutorAct',
        'txtCalleTutorAct'
    ]);

    try {
        await Promise.all([
            cargarCatalogosPersonalesAct(),
            cargarCatalogosTutoresAct(),
            cargarCatalogoDocumentosAct(),
            cargarCatalogosSaludAct(),
            cargarCatalogosRecursosAct()
        ]);

        [
            'cmbNacionalidadEstAct',
            'cmbProvinciaNacEstAct',
            'cmbMunicipioNacEstAct',
            'cmbOficialiaEstAct',
            'cmbSituacionFamiliarEstAct',
            'cmbParentescoTutorAct',
            'cmbOcupacionTutorAct',
            'cmbNivelAcademicoTutorAct',
            'cmbProvinciaTutorAct',
            'cmbMunicipioTutorAct',
            'cmbSectorTutorAct'
        ].forEach(id => hacerSelectBuscable(id));

        hacerSelectBuscableRemoto('cmbCentroProcedenciaEstAct', buscarCentrosEducativosRapido);

    } catch (error) {
        console.error('Error cargando catálogos:', error);
        if (typeof mensajeError === 'function') mensajeError('Error cargando los catálogos.');
    }

    // Posicionar el cursor automáticamente en el cuadro de búsqueda al entrar al módulo
    setTimeout(() => {
        const inpBuscar = document.getElementById('txtBuscarEstudianteAct');
        if (inpBuscar) inpBuscar.focus();
    }, 150);
}

function cambiarPestanaActEst(idBotonTab) {
    const boton = document.getElementById(idBotonTab);
    if (boton) boton.click();
}

function configurarEventosActEst() {
    if (typeof activarMascaraFechaDMY === 'function') {
        activarMascaraFechaDMY('.fecha-dmy');
    }

    document.getElementById('btnBuscarEstudianteAct')?.addEventListener('click', buscarEstudiantesAct);
    document.getElementById('txtBuscarEstudianteAct')?.addEventListener('keypress', e => {
        if (e.key === 'Enter') { e.preventDefault(); buscarEstudiantesAct(); }
    });

    document.getElementById('cmbProvinciaNacEstAct')?.addEventListener('change', () => {
        cargarMunicipiosAct('cmbProvinciaNacEstAct', 'cmbMunicipioNacEstAct');
    });

    document.getElementById('cmbProvinciaTutorAct')?.addEventListener('change', async () => {
        await cargarMunicipiosAct('cmbProvinciaTutorAct', 'cmbMunicipioTutorAct');
        await cargarSectoresTutorAct();
    });

    document.getElementById('cmbMunicipioTutorAct')?.addEventListener('change', () => {
        cargarSectoresTutorAct();
    });

    document.getElementById('btnNuevoSectorTutorAct')?.addEventListener('click', abrirModalNuevoSectorTutorAct);

    document.getElementById('btnBuscarTutorAct')?.addEventListener('click', buscarTutorExistenteAct);
    document.getElementById('btnNuevoTutorFormAct')?.addEventListener('click', limpiarFormularioTutorAct);
    document.getElementById('btnAgregarTutorListaAct')?.addEventListener('click', guardarTutorEnFichaAct);
    document.getElementById('btnGuardarActEstudiante')?.addEventListener('click', guardarCambiosFichaAct);
    document.getElementById('btnLimpiarActEst')?.addEventListener('click', limpiarModuloActEst);

    const btnCancelar = document.getElementById('btnCancelarFichaAct');
    if (btnCancelar) {
        btnCancelar.addEventListener('click', resetearPantallaActualizarEstudiante);
    }

    // Foco automático al cambiar de pestaña en Actualizar Estudiante
    const focoPorPestanaAct = {
        'tab-est-act-btn': 'txtCodigoSigerdAct',
        'tab-tut-act-btn': 'txtCedulaTutorAct'
    };

    Object.entries(focoPorPestanaAct).forEach(([idTab, idCampo]) => {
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

function llenarSelectAct(idSelect, datos, valKey, txtKey) {
    const sel = document.getElementById(idSelect);
    if (!sel) return;
    sel.innerHTML = '<option value="">Seleccione...</option>';
    (datos || []).forEach(item => {
        const opt = document.createElement('option');
        opt.value = item[valKey];
        opt.textContent = item[txtKey];
        sel.appendChild(opt);
    });
}

async function cargarCatalogosPersonalesAct() {
    const [nacionalidades, provincias, oficialias, situaciones] = await Promise.all([
        obtenerNacionalidades(),
        obtenerProvinciasActivas(),
        obtenerOficialias(),
        obtenerSituacionesFamiliaresActivas()
    ]);

    llenarSelectAct('cmbNacionalidadEstAct', nacionalidades, 'id_nacionalidad', 'nacionalidad');
    llenarSelectAct('cmbProvinciaNacEstAct', provincias, 'id_provincia', 'provincia');
    llenarSelectAct('cmbProvinciaTutorAct', provincias, 'id_provincia', 'provincia');
    llenarSelectAct('cmbOficialiaEstAct', oficialias, 'id_oficialia', 'oficialia');
    llenarSelectAct('cmbSituacionFamiliarEstAct', situaciones, 'id_situacion_familiar', 'situacion_familiar');
}

async function cargarCatalogosTutoresAct() {
    const [parentescos, ocupaciones, niveles] = await Promise.all([
        obtenerParentescosActivos(),
        obtenerOcupacionesActivas(),
        obtenerNivelesAcademicosActivos()
    ]);

    llenarSelectAct('cmbParentescoTutorAct', parentescos, 'id_parentesco', 'parentesco');
    llenarSelectAct('cmbOcupacionTutorAct', ocupaciones, 'id_ocupacion', 'ocupacion');
    llenarSelectAct('cmbNivelAcademicoTutorAct', niveles, 'id_nivel_academico', 'nivel_academico');
}

async function cargarCatalogoDocumentosAct() {
    const { data, error } = await supabaseClient
        .from('catalogo_documentos_tabla')
        .select('*')
        .eq('activo', true)
        .order('id_tipo_documento');
    if (error) throw error;
    catalogoDocumentosAct = data || [];
}

async function cargarCatalogosSaludAct() {
    const [vacunas, enfermedades] = await Promise.all([
        obtenerVacunas(),
        obtenerEnfermedades()
    ]);
    catalogoVacunasAct = (vacunas || []).filter(v => v.activo);
    catalogoEnfermedadesAct = (enfermedades || []).filter(e => e.activo);
}

async function cargarMunicipiosAct(idProv, idMun, valorSeleccionar = '') {
    const prov = document.getElementById(idProv).value;
    const selMun = document.getElementById(idMun);
    selMun.innerHTML = '<option value="">Seleccione...</option>';
    if (!prov) return;

    const { data } = await supabaseClient
        .from('municipios_tabla')
        .select('id_municipio, municipio')
        .eq('id_provincia', prov)
        .eq('activo', true)
        .order('municipio');

    llenarSelectAct(idMun, data, 'id_municipio', 'municipio');
    if (valorSeleccionar) selMun.value = valorSeleccionar;
}

async function buscarEstudiantesAct() {
    const inpBuscar = document.getElementById('txtBuscarEstudianteAct');
    const termino = inpBuscar.value.trim();
    if (termino.length < 2) {
        return Swal.fire('Atención', 'Escriba al menos 2 caracteres para buscar.', 'warning');
    }

    resultadosBusquedaAct = await buscarEstudiantesGeneralAct(termino);
    inpBuscar.value = ''; // Limpia el cuadro de búsqueda tras realizar la consulta

    const cont = document.getElementById('contenedorResultadosAct');
    const tbody = document.getElementById('tbodyResultadosAct');
    cont.classList.remove('d-none');

    if (resultadosBusquedaAct.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No se encontraron estudiantes.</td></tr>';
        return;
    }

    tbody.innerHTML = resultadosBusquedaAct.map(est => {
        const nom = `${est.primer_nombre} ${est.segundo_nombre || ''} ${est.primer_apellido} ${est.segundo_apellido || ''}`.replace(/\s+/g, ' ').trim();
        const badge = est.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>';
        const cedFormateada = est.cedula ? formatearCedulaVisual(est.cedula) : '-';
        return `<tr>
            <td>${est.codigo_sigerd}</td>
            <td>${est.no_expediente || '-'}</td>
            <td>${nom}</td>
            <td>${cedFormateada}</td>
            <td class="text-center">${badge}</td>
            <td class="text-center">
                <button type="button" class="btn btn-primary btn-sm py-0 px-2" onclick="seleccionarEstudianteAct(${est.id_estudiante})">
                    Seleccionar
                </button>
            </td>
        </tr>`;
    }).join('');
}

async function seleccionarEstudianteAct(idEstudiante) {
    try {
        const ficha = await obtenerFichaCompletaEstudianteAct(idEstudiante);
        const e = ficha.estudiante;

        document.getElementById('contenedorBusquedaAct')?.classList.add('d-none');
        document.getElementById('contenedorResultadosAct').classList.add('d-none');
        document.getElementById('contenedorFichaAct').classList.remove('d-none');

        document.getElementById('hdnIdEstudianteAct').value = e.id_estudiante;
        document.getElementById('txtCodigoSigerdAct').value = e.codigo_sigerd || '';
        document.getElementById('txtNoExpedienteAct').value = e.no_expediente || '';
        document.getElementById('cmbSexoEstAct').value = e.sexo || '';
        document.getElementById('txtFechaNacEstAct').value = e.fecha_nacimiento ? e.fecha_nacimiento.split('-').reverse().join('/') : '';
        document.getElementById('cmbNacionalidadEstAct').value = e.id_nacionalidad || '';
        document.getElementById('txtPrimerNombreEstAct').value = e.primer_nombre || '';
        document.getElementById('txtSegundoNombreEstAct').value = e.segundo_nombre || '';
        document.getElementById('txtPrimerApellidoEstAct').value = e.primer_apellido || '';
        document.getElementById('txtSegundoApellidoEstAct').value = e.segundo_apellido || '';
        
        const inpCedEst = document.getElementById('txtCedulaEstAct');
        inpCedEst.value = e.cedula || '';
        inpCedEst.dispatchEvent(new Event('input'));


        document.getElementById('txtPasaporteEstAct').value = e.pasaporte || '';

        document.getElementById('cmbProvinciaNacEstAct').value = e.id_provincia_nacimiento || '';
        if (e.id_provincia_nacimiento) {
            await cargarMunicipiosAct('cmbProvinciaNacEstAct', 'cmbMunicipioNacEstAct', e.id_municipio_nacimiento);
        } else {
        document.getElementById('cmbMunicipioNacEstAct').innerHTML = '<option value="">Seleccione...</option>';
        }

        document.getElementById('cmbOficialiaEstAct').value = e.id_oficialia || '';

        // Sincronizar los textos visibles de los combos con buscador
        [
            'cmbNacionalidadEstAct',
            'cmbProvinciaNacEstAct',
            'cmbMunicipioNacEstAct',
            'cmbOficialiaEstAct',
            'cmbSituacionFamiliarEstAct'
        ].forEach(id => actualizarTextoSelectBuscable(id));

        document.getElementById('txtLibroActaAct').value = e.libro || '';
        document.getElementById('txtFolioActaAct').value = e.folio || '';
        document.getElementById('txtNoActaAct').value = e.no_acta || '';
        document.getElementById('txtAnoActaAct').value = e.ano_acta || '';
        document.getElementById('cmbSituacionFamiliarEstAct').value = e.id_situacion_familiar || '';
        document.getElementById('txtObservacionFamiliarEstAct').value = e.observacion_familiar || '';
        document.getElementById('txtOtrasVacunasAct').value = e.otras_vacunas || '';
        document.getElementById('txtOtrasEnfermedadesAct').value = e.otras_enfermedades || '';
        document.getElementById('chkEstudianteActivoAct').checked = !!e.activo;

        const cmbCentroAct = document.getElementById('cmbCentroProcedenciaEstAct');
        if (cmbCentroAct) {
                if (e.id_centro_procedencia) {
                const centro = await obtenerCentroEducativoPorId(e.id_centro_procedencia);
                if (centro) {
                    const nomDistrito = centro.distritos_educativos_tabla?.nombre_distrito || '';
                    const etiqueta = nomDistrito
                        ? `${centro.codigo_sigerd} - ${centro.nombre} - ${nomDistrito}`
                        : `${centro.codigo_sigerd} - ${centro.nombre}`;

                    cmbCentroAct.innerHTML = `<option value="${centro.id_centro}" selected>${etiqueta}</option>`;
                    cmbCentroAct.value = centro.id_centro;
                }

            }
             else {
                cmbCentroAct.innerHTML = '<option value="">Seleccione...</option>';
                cmbCentroAct.value = '';
            }
            cmbCentroAct.dispatchEvent(new Event('change'));
        }

        // Limpiar formulario de tutor antes de cargar los del estudiante actual
        limpiarFormularioTutorAct();

        // Cargar tutores en memoria
        tutoresFichaAct = (ficha.tutores || []).map(rel => ({
            id_estudiante_tutor: rel.id_estudiante_tutor,
            id_tutor: rel.id_tutor,
            id_parentesco: rel.id_parentesco,
            parentescoTexto: rel.parentesco_tabla?.parentesco || '',
            es_contacto_principal: !!rel.es_contacto_principal,
            vive_con_estudiante: !!rel.vive_con_estudiante,
            es_tutor_legal: !!rel.es_tutor_legal,
            fallecido: !!rel.fallecido,
            datosTutor: { ...rel.tutores_tabla }
        }));
        renderizarTablaTutoresAct();

        // Renderizar documentos y salud
        await renderizarTablaDocumentosAct(ficha.documentos || []);
        renderizarTablasSaludAct(ficha.vacunas || [], ficha.enfermedades || []);

        // Cargar y marcar Dispositivos Electrónicos y Autorizaciones
        const recursosEst = await obtenerDispositivosYAutorizacionesEstudiante(e.id_estudiante);
        document.querySelectorAll('.chk-disp-act').forEach(chk => {
            const idDisp = Number(chk.dataset.id);
            const reg = recursosEst.dispositivos.find(d => Number(d.id_dispositivo) === idDisp);
            chk.checked = !!reg;
            const obs = document.querySelector(`.txt-obs-disp-act[data-id="${idDisp}"]`);
            if (obs) obs.value = reg?.observacion || '';
        });

        document.querySelectorAll('.chk-aut-act').forEach(chk => {
            const idAut = Number(chk.dataset.id);
            const reg = recursosEst.autorizaciones.find(a => Number(a.id_autorizacion) === idAut);
            chk.checked = !!(reg && reg.autorizado);
            const obs = document.querySelector(`.txt-obs-aut-act[data-id="${idAut}"]`);
            if (obs) obs.value = reg?.observacion || '';
        });


        cambiarPestanaActEst('tab-est-act-btn');
    } catch (err) {
        console.error(err);
        Swal.fire('Error', 'No se pudo cargar la ficha del estudiante.', 'error');
    }
}

function renderizarTablaTutoresAct() {
    const tbody = document.getElementById('tbodyTutoresAct');
    document.getElementById('badgeTutoresAct').textContent = tutoresFichaAct.length;

    if (tutoresFichaAct.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay padres o tutores vinculados.</td></tr>';
        return;
    }

    tbody.innerHTML = tutoresFichaAct.map((t, idx) => {
        const d = t.datosTutor;
        const nom = `${d.primer_nombre} ${d.segundo_nombre || ''} ${d.primer_apellido} ${d.segundo_apellido || ''}`.replace(/\s+/g, ' ').trim();
        const doc = d.cedula ? formatearCedulaVisual(d.cedula) : (d.pasaporte || '-');
        const cel = d.telefono_celular ? formatearTelefonoVisual(d.telefono_celular) : '-';
        const roles = [
            t.es_contacto_principal ? 'Principal' : '',
            t.es_tutor_legal ? 'Legal' : '',
            t.vive_con_estudiante ? 'Vive c/est.' : ''
        ].filter(Boolean).join(', ') || 'Secundario';

        return `<tr>
            <td>${t.parentescoTexto}</td>
            <td>${nom}</td>
            <td>${doc}</td>
            <td>${cel}</td>
            <td><small>${roles}</small></td>
            <td class="text-center">
                <button type="button" class="btn btn-warning btn-sm py-0 px-1" onclick="editarTutorListaAct(${idx})" title="Editar / Cambiar">
                    <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-danger btn-sm py-0 px-1" onclick="quitarTutorListaAct(${idx})" title="Quitar de ficha">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>`;
    }).join('');
}

async function buscarTutorExistenteAct() {
    const rawQ = document.getElementById('txtBuscarTutorAct').value.trim();
    if (rawQ.length < 2) return Swal.fire('Atención', 'Escriba cédula, pasaporte o nombre del tutor.', 'warning');

    // Si buscan por cédula con guiones, limpiarlos antes de consultar en Supabase
    const q = /^[0-9-]+$/.test(rawQ) ? limpiarSoloDigitos(rawQ) : rawQ;

    const lista = await buscarTutoresExistentesAct(q);
    const cont = document.getElementById('contenedorResultadosTutorAct');
    const tbody = document.getElementById('tbodyResultadosTutorAct');
    cont.classList.remove('d-none');

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No se encontró ningún tutor registrado. Puede crearlo abajo.</td></tr>';
        return;
    }

    window._cacheTutoresBusquedaAct = lista;
    tbody.innerHTML = lista.map((t, i) => {
        const nom = `${t.primer_nombre} ${t.segundo_nombre || ''} ${t.primer_apellido} ${t.segundo_apellido || ''}`.replace(/\s+/g, ' ').trim();
        const doc = t.cedula ? formatearCedulaVisual(t.cedula) : (t.pasaporte || '-');
        const cel = t.telefono_celular ? formatearTelefonoVisual(t.telefono_celular) : '-';
        return `<tr>
            <td>${nom}</td>
            <td>${doc}</td>
            <td>${cel}</td>
            <td class="text-center">
                <button type="button" class="btn btn-success btn-sm py-0 px-2" onclick="cargarTutorEncontradoAct(${i})">Usar</button>
            </td>
        </tr>`;
    }).join('');
}

async function cargarTutorEncontradoAct(idx) {
    const t = window._cacheTutoresBusquedaAct[idx];
    document.getElementById('contenedorResultadosTutorAct').classList.add('d-none');
    document.getElementById('hdnIdTutorEditandoAct').value = t.id_tutor;
    await llenarCamposFormularioTutorAct(t);
    Swal.fire('Tutor cargado', 'Seleccione el parentesco y presione "Aplicar a Ficha".', 'info');
}

function quitarTutorListaAct(idx) {
    tutoresFichaAct.splice(idx, 1);
    renderizarTablaTutoresAct();
}

function sincronizarCombosBuscablesTutorAct() {
    [
        'cmbParentescoTutorAct',
        'cmbOcupacionTutorAct',
        'cmbNivelAcademicoTutorAct',
        'cmbProvinciaTutorAct',
        'cmbMunicipioTutorAct',
        'cmbSectorTutorAct'
    ].forEach(id => actualizarTextoSelectBuscable(id));
}

async function llenarCamposFormularioTutorAct(d) {
    document.getElementById('txtPrimerNombreTutorAct').value = d.primer_nombre || '';
    document.getElementById('txtSegundoNombreTutorAct').value = d.segundo_nombre || '';
    document.getElementById('txtPrimerApellidoTutorAct').value = d.primer_apellido || '';
    document.getElementById('txtSegundoApellidoTutorAct').value = d.segundo_apellido || '';

    const inpCed = document.getElementById('txtCedulaTutorAct');
    inpCed.value = d.cedula || '';
    inpCed.dispatchEvent(new Event('input'));

    document.getElementById('txtPasaporteTutorAct').value = d.pasaporte || '';

    const inpCel = document.getElementById('txtCelularTutorAct');
    inpCel.value = d.telefono_celular || '';
    inpCel.dispatchEvent(new Event('input'));

    const inpTelTrab = document.getElementById('txtTelTrabajoTutorAct');
    inpTelTrab.value = d.telefono_trabajo || '';
    inpTelTrab.dispatchEvent(new Event('input'));

    document.getElementById('txtCorreoTutorAct').value = d.correo || '';
    document.getElementById('cmbOcupacionTutorAct').value = d.id_ocupacion || '';
    document.getElementById('cmbNivelAcademicoTutorAct').value = d.id_nivel_academico || '';
    document.getElementById('cmbProvinciaTutorAct').value = d.id_provincia || '';

    if (d.id_provincia) {
        await cargarMunicipiosAct('cmbProvinciaTutorAct', 'cmbMunicipioTutorAct', d.id_municipio);
    } else {
        document.getElementById('cmbMunicipioTutorAct').innerHTML = '<option value="">Seleccione...</option>';
    }

    await cargarSectoresTutorAct(d.id_sector || null);

    // Respaldo si el tutor tiene texto en 'barrio' pero no tiene 'id_sector' o no coincidió
    const cmbSec = document.getElementById('cmbSectorTutorAct');
    if (cmbSec && !cmbSec.value && d.barrio) {
        const textoBarrio = d.barrio.trim().toLowerCase();
        const optCoincide = Array.from(cmbSec.options).find(o => o.text.trim().toLowerCase() === textoBarrio);
        if (optCoincide) {
            cmbSec.value = optCoincide.value;
        } else {
            const optTemp = document.createElement('option');
            optTemp.value = '';
            optTemp.textContent = d.barrio.trim();
            optTemp.selected = true;
            cmbSec.appendChild(optTemp);
        }
    }

    document.getElementById('txtCalleTutorAct').value = d.calle || '';
    document.getElementById('txtNoCasaTutorAct').value = d.no_casa || '';

    sincronizarCombosBuscablesTutorAct();
}

async function editarTutorListaAct(idx) {
    const item = tutoresFichaAct[idx];
    document.getElementById('hdnIndiceTutorEditandoAct').value = idx;
    document.getElementById('hdnIdTutorEditandoAct').value = item.id_tutor || '';
    document.getElementById('hdnIdEstTutorEditandoAct').value = item.id_estudiante_tutor || '';

    await llenarCamposFormularioTutorAct(item.datosTutor);

    document.getElementById('cmbParentescoTutorAct').value = item.id_parentesco || '';
    document.getElementById('chkContactoPrincipalAct').checked = item.es_contacto_principal;
    document.getElementById('chkViveConEstudianteAct').checked = item.vive_con_estudiante;
    document.getElementById('chkTutorLegalAct').checked = item.es_tutor_legal;
    document.getElementById('chkTutorFallecidoAct').checked = item.fallecido;

    sincronizarCombosBuscablesTutorAct();
}

function limpiarFormularioTutorAct() {
    document.getElementById('hdnIndiceTutorEditandoAct').value = '-1';
    document.getElementById('hdnIdTutorEditandoAct').value = '';
    document.getElementById('hdnIdEstTutorEditandoAct').value = '';

    ['cmbParentescoTutorAct', 'txtPrimerNombreTutorAct', 'txtSegundoNombreTutorAct', 'txtPrimerApellidoTutorAct',
     'txtSegundoApellidoTutorAct', 'txtCedulaTutorAct', 'txtPasaporteTutorAct', 'txtCelularTutorAct',
     'txtTelTrabajoTutorAct', 'txtCorreoTutorAct', 'cmbOcupacionTutorAct', 'cmbNivelAcademicoTutorAct',
     'cmbProvinciaTutorAct', 'cmbMunicipioTutorAct', 'cmbSectorTutorAct', 'txtCalleTutorAct', 'txtNoCasaTutorAct'
    ].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });

    const cmbMun = document.getElementById('cmbMunicipioTutorAct');
    if (cmbMun) cmbMun.innerHTML = '<option value="">Seleccione...</option>';

    const cmbSec = document.getElementById('cmbSectorTutorAct');
    if (cmbSec) cmbSec.innerHTML = '<option value="">Seleccione...</option>';

    ['chkContactoPrincipalAct', 'chkViveConEstudianteAct', 'chkTutorLegalAct', 'chkTutorFallecidoAct']
        .forEach(id => {
            const chk = document.getElementById(id);
            if (chk) chk.checked = false;
        });

    sincronizarCombosBuscablesTutorAct();
}

function guardarTutorEnFichaAct() {
    const selPar = document.getElementById('cmbParentescoTutorAct');
    const pNom = document.getElementById('txtPrimerNombreTutorAct').value.trim();
    const pApe = document.getElementById('txtPrimerApellidoTutorAct').value.trim();
    const cedLimpia = limpiarSoloDigitos(document.getElementById('txtCedulaTutorAct').value);
    const celLimpio = limpiarSoloDigitos(document.getElementById('txtCelularTutorAct').value) || null;
    const telTrabLimpio = limpiarSoloDigitos(document.getElementById('txtTelTrabajoTutorAct').value) || null;

    const cmbSector = document.getElementById('cmbSectorTutorAct');
    const idSector = cmbSector?.value || null;
    const nombreSector = (cmbSector && cmbSector.selectedIndex > 0)
    ? cmbSector.options[cmbSector.selectedIndex].text
    : null;

    if (!selPar.value || !pNom || !pApe) {
        return Swal.fire('Atención', 'Complete Parentesco, Primer Nombre y Primer Apellido.', 'warning');
    }

    if (cedLimpia && cedLimpia.length !== 11) {
        return Swal.fire('Atención', 'Si ingresa cédula del tutor, debe contener 11 dígitos.', 'warning');
    }

    const registro = {
        id_estudiante_tutor: document.getElementById('hdnIdEstTutorEditandoAct').value || null,
        id_tutor: document.getElementById('hdnIdTutorEditandoAct').value || null,
        id_parentesco: selPar.value,
        parentescoTexto: selPar.options[selPar.selectedIndex]?.text || '',
        es_contacto_principal: document.getElementById('chkContactoPrincipalAct').checked,
        vive_con_estudiante: document.getElementById('chkViveConEstudianteAct').checked,
        es_tutor_legal: document.getElementById('chkTutorLegalAct').checked,
        fallecido: document.getElementById('chkTutorFallecidoAct').checked,
        datosTutor: {
            primer_nombre: pNom,
            segundo_nombre: document.getElementById('txtSegundoNombreTutorAct').value.trim() || null,
            primer_apellido: pApe,
            segundo_apellido: document.getElementById('txtSegundoApellidoTutorAct').value.trim() || null,
            cedula: cedLimpia || null,
            pasaporte: document.getElementById('txtPasaporteTutorAct').value.trim() || null,
            telefono_celular: celLimpio,
            telefono_trabajo: telTrabLimpio,
            correo: document.getElementById('txtCorreoTutorAct').value.trim() || null,
            id_ocupacion: document.getElementById('cmbOcupacionTutorAct').value || null,
            id_nivel_academico: document.getElementById('cmbNivelAcademicoTutorAct').value || null,
            id_provincia: document.getElementById('cmbProvinciaTutorAct').value || null,
            id_municipio: document.getElementById('cmbMunicipioTutorAct').value || null,
            id_sector: idSector ? Number(idSector) : null,
            barrio: nombreSector,
            calle: document.getElementById('txtCalleTutorAct').value.trim() || null,
            no_casa: document.getElementById('txtNoCasaTutorAct').value.trim() || null
        }
    };

    const idx = parseInt(document.getElementById('hdnIndiceTutorEditandoAct').value, 10);
    if (idx >= 0) tutoresFichaAct[idx] = registro;
    else tutoresFichaAct.push(registro);

    limpiarFormularioTutorAct();
    renderizarTablaTutoresAct();
}

function renderizarTablaDocumentosAct(docsDepositados) {
    const col1 = document.getElementById('tbodyDocumentosActCol1');
    const col2 = document.getElementById('tbodyDocumentosActCol2');
    if (!col1 || !col2) return;

    const mitad = Math.ceil(catalogoDocumentosAct.length / 2);
    const crearFilas = (lista) => lista.map(doc => {
        const previo = docsDepositados.find(d => String(d.id_tipo_documento) === String(doc.id_tipo_documento));
        const estaEntregado = previo && !previo.pendiente;
        const estaPendiente = previo && !!previo.pendiente;

        return `<tr data-id-doc="${doc.id_tipo_documento}">
            <td class="text-center">
                <input type="checkbox" class="form-check-input chk-doc-act" ${estaEntregado ? 'checked' : ''}
                    onchange="if(this.checked) this.closest('tr').querySelector('.chk-doc-pend-act').checked = false;">
            </td>
            <td class="text-center">
                <input type="checkbox" class="form-check-input border-warning chk-doc-pend-act" ${estaPendiente ? 'checked' : ''}
                    onchange="if(this.checked) this.closest('tr').querySelector('.chk-doc-act').checked = false;">
            </td>
            <td class="small">${doc.nombre_documento}</td>
            <td><span class="badge ${doc.obligatorio ? 'bg-danger' : 'bg-secondary'}">${doc.obligatorio ? 'Obligatorio' : 'Opcional'}</span></td>
            <td><input type="text" class="form-control form-control-sm txt-obs-doc-act" value="${previo?.observacion || ''}"></td>
        </tr>`;
    }).join('');

    col1.innerHTML = crearFilas(catalogoDocumentosAct.slice(0, mitad));
    col2.innerHTML = crearFilas(catalogoDocumentosAct.slice(mitad));
}

function renderizarTablasSaludAct(vacunasEst, enfermedadesEst) {
    const tbodyVac = document.getElementById('tbodyVacunasAct');
    if (tbodyVac) {
        tbodyVac.innerHTML = catalogoVacunasAct.map(vac => {
            const previa = vacunasEst.find(v => String(v.id_vacuna) === String(vac.id_vacuna));
            return `<tr data-id-vac="${vac.id_vacuna}">
                <td class="text-center"><input type="checkbox" class="form-check-input chk-vac-act" ${previa ? 'checked' : ''}></td>
                <td>${vac.vacuna}</td>
                <td><input type="text" class="form-control form-control-sm txt-obs-vac-act" value="${previa?.observacion || ''}"></td>
            </tr>`;
        }).join('');
    }

    const tbodyEnf = document.getElementById('tbodyEnfermedadesAct');
    if (tbodyEnf) {
        tbodyEnf.innerHTML = catalogoEnfermedadesAct.map(enf => {
            const previa = enfermedadesEst.find(e => String(e.id_enfermedad) === String(enf.id_enfermedad));
            return `<tr data-id-enf="${enf.id_enfermedad}">
                <td class="text-center"><input type="checkbox" class="form-check-input chk-enf-act" ${previa ? 'checked' : ''}></td>
                <td>${enf.enfermedad}</td>
                <td><input type="text" class="form-control form-control-sm txt-obs-enf-act" value="${previa?.observacion || ''}"></td>
            </tr>`;
        }).join('');
    }
}

async function guardarCambiosFichaAct() {

    await ejecutarConBloqueoBoton('btnGuardarCambiosFichaActTop', async () => {
        const idEstudiante = document.getElementById('hdnIdEstudianteAct').value;
        if (!idEstudiante) return;

        const fechaRaw = document.getElementById('txtFechaNacEstAct').value.trim();
        const fechaISO = fechaRaw.includes('/') ? fechaRaw.split('/').reverse().join('-') : fechaRaw;

        const datosEstudiante = {
            codigo_sigerd: document.getElementById('txtCodigoSigerdAct').value.trim(),
            no_expediente: document.getElementById('txtNoExpedienteAct').value.trim() || null,
            sexo: document.getElementById('cmbSexoEstAct').value,
            fecha_nacimiento: fechaISO,
            id_nacionalidad: document.getElementById('cmbNacionalidadEstAct').value,
            primer_nombre: document.getElementById('txtPrimerNombreEstAct').value.trim(),
            segundo_nombre: document.getElementById('txtSegundoNombreEstAct').value.trim() || null,
            primer_apellido: document.getElementById('txtPrimerApellidoEstAct').value.trim(),
            segundo_apellido: document.getElementById('txtSegundoApellidoEstAct').value.trim() || null,
            cedula: limpiarSoloDigitos(document.getElementById('txtCedulaEstAct').value),
            pasaporte: document.getElementById('txtPasaporteEstAct').value.trim() || null,
            id_provincia_nacimiento: document.getElementById('cmbProvinciaNacEstAct').value || null,
            id_municipio_nacimiento: document.getElementById('cmbMunicipioNacEstAct').value || null,
            id_oficialia: document.getElementById('cmbOficialiaEstAct').value || null,
            libro: document.getElementById('txtLibroActaAct').value.trim() || null,
            folio: document.getElementById('txtFolioActaAct').value.trim() || null,
            no_acta: document.getElementById('txtNoActaAct').value.trim() || null,
            ano_acta: document.getElementById('txtAnoActaAct').value.trim() || null,
            id_situacion_familiar: document.getElementById('cmbSituacionFamiliarEstAct').value || null,
            observacion_familiar: document.getElementById('txtObservacionFamiliarEstAct').value.trim() || null,
            id_centro_procedencia: document.getElementById('cmbCentroProcedenciaEstAct').value || null,
            otras_vacunas: document.getElementById('txtOtrasVacunasAct').value.trim() || null,
            otras_enfermedades: document.getElementById('txtOtrasEnfermedadesAct').value.trim() || null,

            activo: document.getElementById('chkEstudianteActivoAct').checked
        };

        const documentosSeleccionados = [];
        document.querySelectorAll('#pane-doc-act tr[data-id-doc]').forEach(tr => {
            const chkEnt = tr.querySelector('.chk-doc-act');
            const chkPend = tr.querySelector('.chk-doc-pend-act');
            const esEntregado = chkEnt ? chkEnt.checked : false;
            const esPendiente = chkPend ? chkPend.checked : false;

            if (esEntregado || esPendiente) {
                documentosSeleccionados.push({
                    id_tipo_documento: tr.dataset.idDoc,
                    pendiente: esPendiente,
                    observacion: tr.querySelector('.txt-obs-doc-act').value.trim() || null
                });
            }
        });

            const vacunasSeleccionadas = [];
        document.querySelectorAll('#tbodyVacunasAct tr[data-id-vac]').forEach(tr => {
            if (tr.querySelector('.chk-vac-act').checked) {
                vacunasSeleccionadas.push({
                    id_vacuna: Number(tr.dataset.idVac),
                    observacion: tr.querySelector('.txt-obs-vac-act').value.trim() || null
                });
            }
        });

        const enfermedadesSeleccionadas = [];
        document.querySelectorAll('#tbodyEnfermedadesAct tr[data-id-enf]').forEach(tr => {
            if (tr.querySelector('.chk-enf-act').checked) {
                enfermedadesSeleccionadas.push({
                    id_enfermedad: Number(tr.dataset.idEnf),
                    observacion: tr.querySelector('.txt-obs-enf-act').value.trim() || null
                });
            }
        });


            try {
            await guardarActualizacionEstudianteBD({
                idEstudiante,
                datosEstudiante,
                listaTutores: tutoresFichaAct,
                documentosSeleccionados,
                vacunasSeleccionadas,
                enfermedadesSeleccionadas
            });

            const dispositivosSeleccionados = [];
            document.querySelectorAll('.chk-disp-act:checked').forEach(chk => {
                const idDisp = Number(chk.dataset.id);
                const obs = document.querySelector(`.txt-obs-disp-act[data-id="${idDisp}"]`);
                dispositivosSeleccionados.push({
                    id_dispositivo: idDisp,
                    observacion: obs ? obs.value.trim() : null
                });
            });

            const autorizacionesSeleccionadas = [];
            document.querySelectorAll('.chk-aut-act').forEach(chk => {
                const idAut = Number(chk.dataset.id);
                const obs = document.querySelector(`.txt-obs-aut-act[data-id="${idAut}"]`);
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


            await Swal.fire('Actualizado', 'La ficha del estudiante, tutores, documentos y salud se actualizaron correctamente.', 'success');
            resetearPantallaActualizarEstudiante();
        } catch (err) {
            console.error(err);
            Swal.fire('Error', err.message || 'Error al guardar los cambios.', 'error');
        }
    }, 'Actualizando...');
}

function limpiarModuloActEst() {
    document.getElementById('txtBuscarEstudianteAct').value = '';
    document.getElementById('contenedorResultadosAct').classList.add('d-none');
    document.getElementById('contenedorFichaAct').classList.add('d-none');
    tutoresFichaAct = [];
    limpiarFormularioTutorAct();
}

function resetearPantallaActualizarEstudiante() {
    
     // 1. Limpiar variables en memoria y formulario de tutor
    resultadosBusquedaAct = [];
    tutoresFichaAct = [];
    document.getElementById('hdnIdEstudianteAct').value = '';
    limpiarFormularioTutorAct();

    const inpBuscarTutor = document.getElementById('txtBuscarTutorAct');
    if (inpBuscarTutor) inpBuscarTutor.value = '';
    document.getElementById('contenedorResultadosTutorAct')?.classList.add('d-none');
    document.getElementById('tbodyResultadosTutorAct').innerHTML = '';

    // 2. Limpiar documentos, dispositivos, autorizaciones y centro de procedencia
    document.querySelectorAll('.chk-doc-act, .chk-doc-pend-act, .chk-disp-act, .chk-aut-act')
        .forEach(chk => chk.checked = false);
    document.querySelectorAll('.txt-obs-doc-act, .txt-obs-disp-act, .txt-obs-aut-act')
        .forEach(inp => inp.value = '');

    ['txtCedulaEstAct', 'txtPasaporteEstAct', 'txtCedulaTutorAct', 'txtPasaporteTutorAct'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = false;
    });

    const cmbCentroAct = document.getElementById('cmbCentroProcedenciaEstAct');
    if (cmbCentroAct) {
        cmbCentroAct.innerHTML = '<option value="">Seleccione...</option>';
        cmbCentroAct.value = '';
        cmbCentroAct.dispatchEvent(new Event('change'));
    }

    // 3. Ocultar ficha y tabla de resultados, y mostrar barra de búsqueda
    document.getElementById('contenedorFichaAct').classList.add('d-none');
    document.getElementById('contenedorResultadosAct').classList.add('d-none');
    document.getElementById('contenedorBusquedaAct')?.classList.remove('d-none');
    document.getElementById('tbodyResultadosAct').innerHTML = '';


    // 4. Dejar seleccionada la primera pestaña para la próxima consulta
    cambiarPestanaActEst('tab-est-act-btn');

    // 5. Limpiar cuadro de búsqueda y devolverle el foco
    const inpBuscar = document.getElementById('txtBuscarEstudianteAct');
    if (inpBuscar) {
        inpBuscar.value = '';
        setTimeout(() => inpBuscar.focus(), 250);
    }
}

async function cargarCatalogosRecursosAct() {
    const [dispositivos, autorizaciones] = await Promise.all([
        obtenerCatalogoDispositivosActivos(),
        obtenerCatalogoAutorizacionesActivas()
    ]);

    const tbodyDisp = document.getElementById('tbodyDispositivosAct');
    if (tbodyDisp) {
        tbodyDisp.innerHTML = dispositivos.map(d => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-disp-act" data-id="${d.id_dispositivo}">
                </td>
                <td>${d.nombre_dispositivo}</td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-disp-act"
                        data-id="${d.id_dispositivo}" placeholder="Opcional...">
                </td>
            </tr>
        `).join('');
    }

    const tbodyAut = document.getElementById('tbodyAutorizacionesAct');
    if (tbodyAut) {
        tbodyAut.innerHTML = autorizaciones.map(a => `
            <tr>
                <td class="text-center">
                    <input type="checkbox" class="form-check-input chk-aut-act" data-id="${a.id_autorizacion}">
                </td>
                <td>
                    <div class="fw-semibold">${a.nombre_autorizacion}</div>
                    ${a.descripcion ? `<div class="text-muted" style="font-size: 0.72rem; line-height: 1.1;">${a.descripcion}</div>` : ''}
                </td>
                <td>
                    <input type="text" class="form-control form-control-sm txt-obs-aut-act"
                        data-id="${a.id_autorizacion}" placeholder="Opcional...">
                </td>
            </tr>
        `).join('');
    }
}

async function cargarSectoresTutorAct(idSectorSeleccionar = null) {
    const idMunicipio = document.getElementById('cmbMunicipioTutorAct')?.value || null;
    const cmbSector = document.getElementById('cmbSectorTutorAct');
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

async function abrirModalNuevoSectorTutorAct() {
    const cmbMun = document.getElementById('cmbMunicipioTutorAct');
    const idMunicipio = cmbMun?.value || null;
    if (!idMunicipio) {
        return mensajeError('Primero debe seleccionar la Provincia y el Municipio del tutor.');
    }

    const nombreMun = cmbMun.options[cmbMun.selectedIndex]?.text || '';

    const { value: nombreSector } = await Swal.fire({
        title: 'Nuevo Barrio / Sector',
        html: `
            <div class="text-muted small mb-2">Municipio: <strong>${nombreMun}</strong></div>
            <input id="swalNuevoSectorAct" class="form-control" placeholder="Ej. Barrio Nuevo, Villa Progreso, El Canal...">
        `,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        didOpen: () => document.getElementById('swalNuevoSectorAct')?.focus(),
        preConfirm: () => {
            const val = document.getElementById('swalNuevoSectorAct').value.trim();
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
            await cargarSectoresTutorAct(creado.id_sector);
            Swal.fire({ icon: 'success', title: 'Sector agregado', showConfirmButton: false, timer: 1300 });
        } catch (err) {
            console.error(err);
            mensajeError('No se pudo agregar el sector (puede que ya exista en este municipio).');
        }
    }
}
