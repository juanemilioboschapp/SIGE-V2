// =====================================================
// VARIABLES GLOBALES
// =====================================================

let ordenanzasOriginales = [];
let ordenanzaEditando = null;
let modalOrdenanza = null;


// =====================================================
// INICIALIZAR MÓDULO
// =====================================================

async function inicializarOrdenanzas() {

    modalOrdenanza =
        new bootstrap.Modal(
            document.getElementById(
                'modalOrdenanza'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    configurarEventosOrdenanzas();

    await cargarTiposOrdenanzaCheckboxes();

    await cargarFormasEvaluacion();

    await cargarOrdenanzas();

}


// =====================================================
// CONFIGURAR EVENTOS
// =====================================================

function configurarEventosOrdenanzas() {

    document
        .getElementById(
            'btnNuevaOrdenanza'
        )
        .addEventListener(
            'click',
            abrirNuevaOrdenanza
        );

    document
        .getElementById(
            'btnGuardarOrdenanza'
        )
        .addEventListener(
            'click',
            guardarOrdenanza
        );

    document
        .getElementById(
            'txtBuscarOrdenanza'
        )
        .addEventListener(
            'input',
            buscarOrdenanzas
        );

}

async function cargarOrdenanzas() {

    try {

        ordenanzasOriginales =
            await obtenerOrdenanzas();

        const tbody =
            document.getElementById(
                'tbodyOrdenanzas'
            );

        tbody.innerHTML = '';

        ordenanzasOriginales.forEach(
            ordenanza => {

                tbody.innerHTML += `
                    <tr>

                        <td>
                            ${ordenanza.ordenanza}
                        </td>

                        <td>
                            ${ordenanza.descripcion}
                        </td>

                        <td>
                            ${ordenanza.ordenanzas_tipos_tabla?.map(
                            item => item.tipos_ordenanza_tabla.tipo_ordenanza).join(', ')}
                        </td>

                        <td>
                            ${
                                ordenanza.activo
                                    ? '<span class="badge bg-success">Activo</span>'
                                    : '<span class="badge bg-danger">Inactivo</span>'
                            }
                        </td>

                        <td>

                            <button
                                class="btn btn-sm btn-outline-primary btnEditarOrdenanza"
                                data-id="${ordenanza.id_ordenanza}"
                                title="Editar Ordenanza">

                                <i class="bi bi-pencil-fill"></i>

                            </button>

                            <button
                                class="btn btn-sm ${
                                    ordenanza.activo
                                        ? 'btn-danger'
                                        : 'btn-success'
                                } btnEstadoOrdenanza"
                                data-id="${ordenanza.id_ordenanza}"
                                data-activo="${ordenanza.activo}"
                                title="${
                                    ordenanza.activo
                                        ? 'Inactivar Ordenanza'
                                        : 'Activar Ordenanza'
                                }">

                                <i class="bi bi-power"></i>

                            </button>

                        </td>

                    </tr>
                `;

        });

        configurarBotonesEditarOrdenanza();

        configurarBotonesEstadoOrdenanza();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar las ordenanzas.'
        );

    }

}

function configurarBotonesEditarOrdenanza() {

    document
        .querySelectorAll(
            '.btnEditarOrdenanza'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarOrdenanza
            );

        });

}

function configurarBotonesEstadoOrdenanza() {

    document
        .querySelectorAll(
            '.btnEstadoOrdenanza'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoOrdenanzaClick
            );

        });

}

async function cambiarEstadoOrdenanzaClick() {

    try {

        const id =
            Number(
                this.dataset.id
            );

        const activoActual =
            this.dataset.activo === 'true';

        const confirmado =
            await confirmarAccion(
                activoActual
                    ? '¿Desea inactivar esta ordenanza?'
                    : '¿Desea activar esta ordenanza?'
            );

        if (!confirmado) {
            return;
        }

        await cambiarEstadoOrdenanza(
            id,
            !activoActual
        );

        mensajeExito(
            activoActual
                ? 'Ordenanza inactivada correctamente.'
                : 'Ordenanza activada correctamente.'
        );

        await cargarOrdenanzas();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cambiar el estado de la ordenanza.'
        );

    }

}

function abrirEditarOrdenanza() {

    const id =
        Number(
            this.dataset.id
        );

    const ordenanza =
        ordenanzasOriginales.find(
            item =>
                item.id_ordenanza === id
        );

    if (!ordenanza) {
        return;
    }

    ordenanzaEditando = ordenanza;

    document.getElementById(
        'tituloModalOrdenanza'
    ).textContent =
        'Editar Ordenanza';

    document.getElementById(
        'txtOrdenanza'
    ).value =
        ordenanza.ordenanza;

    document.getElementById(
        'txtDescripcionOrdenanza'
    ).value =
        ordenanza.descripcion;

    // Limpiar todos los checks

    document
        .querySelectorAll('.chkTipoOrdenanza')
        .forEach(check => {
            check.checked = false;
        });

    // Marcar los tipos asociados

    ordenanza.ordenanzas_tipos_tabla
        ?.forEach(relacion => {

            const checkbox =
                document.getElementById(
                    `tipo_${relacion.id_tipo_ordenanza}`
                );

            if (checkbox) {
                checkbox.checked = true;
            }

        });

    validarFormaEvaluacion();

        document.getElementById(
            'cmbFormaEvaluacion'
        ).value =
            ordenanza.id_forma_evaluacion || '';
    
     modalOrdenanza.show();

}

async function cargarComboTiposOrdenanza() {

    try {

        const tipos =
            await obtenerTiposOrdenanzaActivos();

        const combo =
            document.getElementById(
                'cmbTipoOrdenanza'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

        tipos.forEach(
            tipo => {

                combo.innerHTML += `
                    <option
                        value="${tipo.id_tipo_ordenanza}">
                        ${tipo.tipo_ordenanza}
                    </option>
                `;

            }
        );

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar los tipos de ordenanza.'
        );

    }

}

function abrirNuevaOrdenanza() {

    ordenanzaEditando = null;

    document.getElementById(
        'tituloModalOrdenanza'
    ).textContent =
        'Nueva Ordenanza';

    document.getElementById(
        'txtOrdenanza'
    ).value = '';

    document.getElementById(
        'txtDescripcionOrdenanza'
    ).value = '';

    document
    .querySelectorAll('.chkTipoOrdenanza')
    .forEach(check => {
        check.checked = false;
    });

    document.getElementById(
    'cmbFormaEvaluacion'
    ).value = '';

    document.getElementById(
        'grupoFormaEvaluacion'
    ).style.display = 'none';
    
    validarFormaEvaluacion();

    
    
    modalOrdenanza.show();

}

async function guardarOrdenanza() {

    const boton =
        document.getElementById(
            'btnGuardarOrdenanza'
        );

    try {

        boton.disabled = true;

        const ordenanza =
            document.getElementById(
                'txtOrdenanza'
            )
            .value
            .trim();

        const descripcion =
            document.getElementById(
                'txtDescripcionOrdenanza'
            )
            .value
            .trim();

        const tiposSeleccionados =
            obtenerTiposOrdenanzaSeleccionados();

        const idFormaEvaluacion =
            document.getElementById(
                'cmbFormaEvaluacion'
            ).value;

        const tiposMarcados =
            document.querySelectorAll(
                '.chkTipoOrdenanza:checked'
            );

        let requiereFormaEvaluacion = false;

        tiposMarcados.forEach(check => {

            const texto =
                check.parentElement
                    .querySelector('label')
                    .textContent
                    .trim()
                    .toUpperCase();

            if (
                texto.includes('EVALU')
            ) {
                requiereFormaEvaluacion = true;
            }

        });

        if (tiposSeleccionados.length === 0) {

            mensajeError(
                'Debe seleccionar al menos un tipo de ordenanza.'
            );

            return;

        }

        if (
            requiereFormaEvaluacion &&
            !idFormaEvaluacion
        ) {

            mensajeError(
                'Debe seleccionar la forma de evaluación.'
            );

            return;

        }

        if (!ordenanza) {

            mensajeError(
                'Debe indicar la ordenanza.'
            );

            return;

        }

        if (!descripcion) {

            mensajeError(
                'Debe indicar la descripción.'
            );

            return;

        }

        const duplicada =
            ordenanzasOriginales.find(
                item =>

                    item.ordenanza
                        .toUpperCase()
                    ===
                    ordenanza
                        .toUpperCase()

                    &&

                    item.id_ordenanza
                    !==
                    ordenanzaEditando?.id_ordenanza
            );

        if (duplicada) {

            mensajeError(
                'La ordenanza ya existe.'
            );

            return;

        }

        const datos = {

            ordenanza,

            descripcion,

            id_forma_evaluacion:
                requiereFormaEvaluacion
                    ? Number(idFormaEvaluacion)
                    : null

        };

        if (ordenanzaEditando) {

            await actualizarOrdenanza(
                ordenanzaEditando.id_ordenanza,
                datos,
                tiposSeleccionados
            );

            mensajeExito(
                'Ordenanza actualizada correctamente.'
            );

        } else {

            await guardarOrdenanzaBD(
                datos,
                tiposSeleccionados
            );

            mensajeExito(
                'Ordenanza guardada correctamente.'
            );

        }

        modalOrdenanza.hide();

        await cargarOrdenanzas();

    } catch (error) {

        console.error(error);

        mensajeError(
            error.message ||
            'Error al guardar la ordenanza.'
        );

    } finally {

        boton.disabled = false;

    }

}

function buscarOrdenanzas() {

    const textoBusqueda =
        document
            .getElementById(
                'txtBuscarOrdenanza'
            )
            .value
            .trim()
            .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyOrdenanzas'
        );

    tbody.innerHTML = '';

    const ordenanzasFiltradas =
        ordenanzasOriginales.filter(
            ordenanza => {

                const tipos =
                    (ordenanza.ordenanzas_tipos_tabla || [])
                        .map(
                            item =>
                                item.tipos_ordenanza_tabla?.tipo_ordenanza || ''
                        )
                        .join(', ')
                        .toLowerCase();

                return (

                    ordenanza.ordenanza
                        ?.toLowerCase()
                        .includes(textoBusqueda)

                    ||

                    ordenanza.descripcion
                        ?.toLowerCase()
                        .includes(textoBusqueda)

                    ||

                    tipos.includes(textoBusqueda)

                );

            }
        );

    ordenanzasFiltradas.forEach(
        ordenanza => {

            const tipos =
                (ordenanza.ordenanzas_tipos_tabla || [])
                    .map(
                        item =>
                            item.tipos_ordenanza_tabla?.tipo_ordenanza || ''
                    )
                    .join(', ');

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${ordenanza.ordenanza}
                    </td>

                    <td>
                        ${ordenanza.descripcion}
                    </td>

                    <td>
                        ${tipos}
                    </td>

                    <td>
                        ${
                            ordenanza.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-outline-primary btnEditarOrdenanza"
                            data-id="${ordenanza.id_ordenanza}"
                            title="Editar Ordenanza">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm ${
                                ordenanza.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            } btnEstadoOrdenanza"
                            data-id="${ordenanza.id_ordenanza}"
                            data-activo="${ordenanza.activo}"
                            title="${
                                ordenanza.activo
                                    ? 'Inactivar Ordenanza'
                                    : 'Activar Ordenanza'
                            }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

        }
    );

    configurarBotonesEditarOrdenanza();

    configurarBotonesEstadoOrdenanza();

}

async function cargarTiposOrdenanzaCheckboxes() {

    try {

        const { data, error } = await supabaseClient
            .from('tipos_ordenanza_tabla')
            .select('*')
            .eq('activo', true)
            .order('tipo_ordenanza');

        if (error) throw error;

        const contenedor =
            document.getElementById(
                'contenedorTiposOrdenanza'
            );

        contenedor.innerHTML = '';

        data.forEach(tipo => {

            contenedor.innerHTML += `
                <div class="form-check">
                    <input
                        class="form-check-input chkTipoOrdenanza"
                        type="checkbox"
                        value="${tipo.id_tipo_ordenanza}"
                        id="tipo_${tipo.id_tipo_ordenanza}">

                    <label
                        class="form-check-label"
                        for="tipo_${tipo.id_tipo_ordenanza}">
                        ${tipo.tipo_ordenanza}
                    </label>
                </div>
            `;

        });

        document
    .querySelectorAll('.chkTipoOrdenanza')
    .forEach(check => {

        check.addEventListener(
            'change',
            validarFormaEvaluacion
        );

    });

    } catch (error) {

        console.error(error);

        mensajeError(error.message);

    }

}

function obtenerTiposOrdenanzaSeleccionados() {

    const tipos = [];

    document
        .querySelectorAll('.chkTipoOrdenanza:checked')
        .forEach(check => {

            tipos.push(Number(check.value));

        });

    return tipos;

}

// =====================================================
// FORMAS DE EVALUACIÓN
// =====================================================

async function cargarFormasEvaluacion() {

    try {

        const formas =
            await obtenerFormasEvaluacionActivas();

        const combo =
            document.getElementById(
                'cmbFormaEvaluacion'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

        formas.forEach(
            forma => {

                combo.innerHTML += `
                    <option
                        value="${forma.id_forma_evaluacion}">
                        ${forma.forma_evaluacion}
                    </option>
                `;

            }
        );

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar las formas de evaluación.'
        );

    }
}

function validarFormaEvaluacion() {

    const tiposSeleccionados =
        document.querySelectorAll(
            '.chkTipoOrdenanza:checked'
        );

    let esEvaluacion = false;

    tiposSeleccionados.forEach(
        check => {

            const texto =
                check.parentElement
                    .querySelector('label')
                    .textContent
                    .trim()
                    .toUpperCase();

            if (
                texto.includes('EVALU')
            ) {
                esEvaluacion = true;
            }

        }
    );

    document.getElementById(
        'grupoFormaEvaluacion'
    ).style.display =
        esEvaluacion
            ? 'block'
            : 'none';

    if (!esEvaluacion) {

        document.getElementById(
            'cmbFormaEvaluacion'
        ).value = '';

    }

}

window.inicializarOrdenanzas =
    inicializarOrdenanzas;