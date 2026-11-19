// =====================================================
// VARIABLES GLOBALES
// =====================================================

let tiposOrdenanzaOriginales = [];
let tipoOrdenanzaEditando = null;
let modalTipoOrdenanza = null;


// =====================================================
// INICIALIZAR MÓDULO
// =====================================================

async function inicializarTiposOrdenanza() {

    modalTipoOrdenanza =
        new bootstrap.Modal(
            document.getElementById(
                'modalTipoOrdenanza'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    configurarEventosTiposOrdenanza();

    await cargarTiposOrdenanza();

}


// =====================================================
// CONFIGURAR EVENTOS
// =====================================================

function configurarEventosTiposOrdenanza() {

    document
        .getElementById(
            'btnNuevoTipoOrdenanza'
        )
        .addEventListener(
            'click',
            abrirNuevoTipoOrdenanza
        );

    document
        .getElementById(
            'btnGuardarTipoOrdenanza'
        )
        .addEventListener(
            'click',
            guardarTipoOrdenanza
        );

    document
        .getElementById(
            'txtBuscarTipoOrdenanza'
        )
        .addEventListener(
            'input',
            buscarTiposOrdenanza
        );

}

async function cargarTiposOrdenanza() {

    try {

        tiposOrdenanzaOriginales =
            await obtenerTiposOrdenanza();

        const tbody =
            document.getElementById(
                'tbodyTiposOrdenanza'
            );

        tbody.innerHTML = '';

        tiposOrdenanzaOriginales.forEach(
            tipo => {

                tbody.innerHTML += `
                    <tr>

                        <td>
                            ${tipo.tipo_ordenanza}
                        </td>

                        <td>
                            ${
                                tipo.activo
                                    ? '<span class="badge bg-success">Activo</span>'
                                    : '<span class="badge bg-danger">Inactivo</span>'
                            }
                        </td>

                        <td>

                            <button
                                class="btn btn-sm btn-outline-primary btnEditarTipoOrdenanza"
                                data-id="${tipo.id_tipo_ordenanza}"
                                title="Editar Tipo">

                                <i class="bi bi-pencil-fill"></i>

                            </button>

                            <button
                                class="btn btn-sm ${
                                    tipo.activo
                                        ? 'btn-danger'
                                        : 'btn-success'
                                } btnEstadoTipoOrdenanza"
                                data-id="${tipo.id_tipo_ordenanza}"
                                data-activo="${tipo.activo}"
                                title="${
                                    tipo.activo
                                        ? 'Inactivar Tipo de Ordenanza'
                                        : 'Activar Tipo de Ordenanza'
                                }">

                                <i class="bi bi-power"></i>

                            </button>

                        </td>

                    </tr>
                `;

            });

            configurarBotonesEditarTipoOrdenanza();
            configurarBotonesEstadoTipoOrdenanza();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar los tipos de ordenanza.'
        );

    }

}

function configurarBotonesEditarTipoOrdenanza() {

    document
        .querySelectorAll(
            '.btnEditarTipoOrdenanza'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarTipoOrdenanza
            );

        });

}

function configurarBotonesEstadoTipoOrdenanza() {

    document
        .querySelectorAll(
            '.btnEstadoTipoOrdenanza'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoTipoOrdenanzaClick
            );

        });

}

function abrirEditarTipoOrdenanza() {

    const id =
        Number(
            this.dataset.id
        );

    const tipo =
        tiposOrdenanzaOriginales.find(
            item =>
                item.id_tipo_ordenanza === id
        );

    if (!tipo) {
        return;
    }

    tipoOrdenanzaEditando = tipo;

    document.getElementById(
        'tituloModalTipoOrdenanza'
    ).textContent =
        'Editar Tipo de Ordenanza';

    document.getElementById(
        'txtTipoOrdenanza'
    ).value =
        tipo.tipo_ordenanza;

    modalTipoOrdenanza.show();

}

async function cambiarEstadoTipoOrdenanzaClick() {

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
                    ? '¿Desea inactivar este tipo de ordenanza?'
                    : '¿Desea activar este tipo de ordenanza?'
            );

        if (!confirmado) {
            return;
        }

        await cambiarEstadoTipoOrdenanza(
            id,
            !activoActual
        );

        mensajeExito(
            activoActual
                ? 'Tipo de ordenanza inactivado correctamente.'
                : 'Tipo de ordenanza activado correctamente.'
        );

        await cargarTiposOrdenanza();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cambiar el estado del tipo de ordenanza.'
        );

    }

}

function abrirNuevoTipoOrdenanza() {

    tipoOrdenanzaEditando = null;

    document.getElementById(
        'tituloModalTipoOrdenanza'
    ).textContent =
        'Nuevo Tipo de Ordenanza';

    document.getElementById(
        'txtTipoOrdenanza'
    ).value = '';

    modalTipoOrdenanza.show();

}

async function guardarTipoOrdenanza() {

    const boton =
        document.getElementById(
            'btnGuardarTipoOrdenanza'
        );

    try {

        boton.disabled = true;

        const tipoOrdenanza =
            document.getElementById(
                'txtTipoOrdenanza'
            )
            .value
            .trim();

        if (!tipoOrdenanza) {

            mensajeError(
                'Debe indicar el tipo de ordenanza.'
            );

            return;

        }

        const duplicado =
            tiposOrdenanzaOriginales.find(
                item =>

                    item.tipo_ordenanza
                        .toUpperCase()
                        ===
                    tipoOrdenanza
                        .toUpperCase()

                    &&

                    item.id_tipo_ordenanza
                        !==
                    tipoOrdenanzaEditando?.id_tipo_ordenanza
            );

        if (duplicado) {

            mensajeError(
                'El tipo de ordenanza ya existe.'
            );

            return;

        }

        const datos = {

            tipo_ordenanza:
                tipoOrdenanza

        };

        if (tipoOrdenanzaEditando) {

            await actualizarTipoOrdenanza(
                tipoOrdenanzaEditando.id_tipo_ordenanza,
                datos
            );

            mensajeExito(
                'Tipo de ordenanza actualizado correctamente.'
            );

        } else {

            await guardarTipoOrdenanzaBD(
                datos
            );

            mensajeExito(
                'Tipo de ordenanza guardado correctamente.'
            );

        }

        modalTipoOrdenanza.hide();

        await cargarTiposOrdenanza();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al guardar el tipo de ordenanza.'
        );

    } finally {

        boton.disabled = false;

    }

}

function buscarTiposOrdenanza() {

    const textoBusqueda =
        document
            .getElementById(
                'txtBuscarTipoOrdenanza'
            )
            .value
            .trim()
            .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyTiposOrdenanza'
        );

    tbody.innerHTML = '';

    const tiposFiltrados =
        tiposOrdenanzaOriginales.filter(
            tipo =>

                tipo.tipo_ordenanza
                    ?.toLowerCase()
                    .includes(textoBusqueda)
        );

    tiposFiltrados.forEach(
        tipo => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${tipo.tipo_ordenanza}
                    </td>

                    <td>
                        ${
                            tipo.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                 : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-warning btnEditarTipoOrdenanza"
                            data-id="${tipo.id_tipo_ordenanza}"
                            title="Editar Tipo">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm ${
                                tipo.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            } btnEstadoTipoOrdenanza"
                            data-id="${tipo.id_tipo_ordenanza}"
                            data-activo="${tipo.activo}"
                            title="${
                                tipo.activo
                                    ? 'Inactivar Tipo de Ordenanza'
                                    : 'Activar Tipo de Ordenanza'
                            }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

        }
    );

    configurarBotonesEditarTipoOrdenanza();

    configurarBotonesEstadoTipoOrdenanza();

}

window.inicializarTiposOrdenanza =
    inicializarTiposOrdenanza;