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

    await cargarComboTiposOrdenanza();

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
                            ${ordenanza.tipos_ordenanza_tabla.tipo_ordenanza}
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
                                class="btn btn-sm btn-warning btnEditarOrdenanza"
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

    document.getElementById(
        'cmbTipoOrdenanza'
    ).value =
        ordenanza.id_tipo_ordenanza;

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

    document.getElementById(
        'cmbTipoOrdenanza'
    ).value = '';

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

        const idTipoOrdenanza =
            document.getElementById(
                'cmbTipoOrdenanza'
            )
            .value;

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

        if (!idTipoOrdenanza) {

            mensajeError(
                'Debe seleccionar el tipo de ordenanza.'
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

            id_tipo_ordenanza:
                Number(
                    idTipoOrdenanza
                )

        };

        if (ordenanzaEditando) {

            await actualizarOrdenanza(
                ordenanzaEditando.id_ordenanza,
                datos
            );

            mensajeExito(
                'Ordenanza actualizada correctamente.'
            );

        } else {

            await guardarOrdenanzaBD(
                datos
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
            ordenanza =>

                ordenanza.ordenanza
                    ?.toLowerCase()
                    .includes(textoBusqueda)

                ||

                ordenanza.descripcion
                    ?.toLowerCase()
                    .includes(textoBusqueda)

                ||

                ordenanza.tipos_ordenanza_tabla.tipo_ordenanza
                    ?.toLowerCase()
                    .includes(textoBusqueda)
        );

    ordenanzasFiltradas.forEach(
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
                        ${ordenanza.tipos_ordenanza_tabla.tipo_ordenanza}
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
                            class="btn btn-sm btn-warning btnEditarOrdenanza"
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

window.inicializarOrdenanzas =
    inicializarOrdenanzas;