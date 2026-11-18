// =====================================================
// VARIABLES GLOBALES
// =====================================================

let componentesOriginales = [];
let componenteEditando = null;
let modalComponente = null;

// =====================================================
// INICIALIZAR MÓDULO
// =====================================================

async function inicializarComponentesCurriculares() {

    modalComponente = new bootstrap.Modal(
        document.getElementById('modalComponente'),
        {
            backdrop: 'static',
            keyboard: false
        }
    );

    configurarEventosComponentes();

    await cargarComponentesCurriculares();
}

// =====================================================
// CONFIGURAR EVENTOS
// =====================================================

function configurarEventosComponentes() {

    document
        .getElementById('btnNuevoComponente')
        .addEventListener(
            'click',
            abrirNuevoComponente
        );

    document
        .getElementById('btnGuardarComponente')
        .addEventListener(
            'click',
            guardarComponente
        );

    document
        .getElementById('txtBuscarComponente')
        .addEventListener(
            'input',
            buscarComponentes
        );
}

// =====================================================
// CARGAR COMPONENTES CURRICULARES
// =====================================================

async function cargarComponentesCurriculares() {

    try {

        componentesOriginales =
            await obtenerComponentesCurriculares();

        const tbody =
            document.getElementById(
                'tbodyComponentes'
            );

        tbody.innerHTML = '';

        componentesOriginales.forEach(
            componente => {

                tbody.innerHTML += `
                    <tr>
                        <td>${componente.codigo}</td>

                        <td>${componente.tipo_componente}</td>

                        <td>${componente.componente}</td>

                        <td>
                            ${componente.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                            }
                        </td>

                        <td>

                            <button
                                class="btn btn-sm btn-warning btnEditarComponente"
                                data-id="${componente.id_componente}"
                                title="Editar componente curricular">

                                <i class="bi bi-pencil-fill"></i>

                            </button>

                            <button
                                class="btn btn-sm ${
                                    componente.activo
                                        ? 'btn-danger'
                                        : 'btn-success'
                                } btnEstadoComponente"
                                data-id="${componente.id_componente}"
                                data-activo="${componente.activo}"
                                title="${
                                    componente.activo
                                        ? 'Inactivar componente curricular'
                                        : 'Activar componente curricular'
                                }">

                                <i class="bi bi-power"></i>

                            </button>

                        </td>

                    </tr>
                `;

            }
        );

        configurarBotonesEditarComponente();
        configurarBotonesEstadoComponente();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar los componentes curriculares.'
        );
    }
}

function configurarBotonesEditarComponente() {

    document
        .querySelectorAll('.btnEditarComponente')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarComponente
            );

        });

}

function configurarBotonesEstadoComponente() {

    document
        .querySelectorAll(
            '.btnEstadoComponente'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoComponenteClick
            );

        });

}

// =====================================================
// NUEVO COMPONENTE CURRICULAR
// =====================================================

function abrirNuevoComponente() {

    componenteEditando = null;

    document.getElementById(
        'tituloModalComponente'
    ).textContent =
        'Nuevo Componente Curricular';

    document.getElementById(
        'txtCodigoComponente'
    ).value = '';

    document.getElementById(
        'txtComponente'
    ).value = '';

    document.getElementById(
        'cmbTipoComponente'
    ).value = 'COMPONENTE';

    modalComponente.show();
}

// =====================================================
// GUARDAR
// =====================================================

async function guardarComponente() {

    const boton =
        document.getElementById(
            'btnGuardarComponente'
        );

    try {

        boton.disabled = true;

        const codigo =
            document
                .getElementById(
                    'txtCodigoComponente'
                )
                .value
                .trim();

        const componente =
            document
                .getElementById(
                    'txtComponente'
                )
                .value
                .trim();

        const tipoComponente =
            document
                .getElementById(
                    'cmbTipoComponente'
                )
                .value;

        if (!codigo) {

            mensajeError(
                'Debe indicar el código.'
            );

            return;
        }

        if (!componente) {

            mensajeError(
                'Debe indicar el componente curricular.'
            );

            return;
        }

        const codigoDuplicado =
            componentesOriginales.find(
                item =>
                    item.codigo.toUpperCase() ===
                        codigo.toUpperCase() &&
                    item.id_componente !==
                        componenteEditando?.id_componente
            );

        if (codigoDuplicado) {

            mensajeError(
                'Ya existe un componente curricular con ese código.'
            );

            return;
        }

        const componenteDuplicado =
            componentesOriginales.find(
                item =>
                    item.componente.toUpperCase() ===
                        componente.toUpperCase() &&
                    item.id_componente !==
                        componenteEditando?.id_componente
            );

        if (componenteDuplicado) {

            mensajeError(
                'El componente curricular ya existe.'
            );

            return;
        }

        const datos = {
            codigo,
            componente,
            tipo_componente: tipoComponente
        };

        if (componenteEditando) {

            await actualizarComponente(
                componenteEditando.id_componente,
                datos
            );

            mensajeExito(
                'Componente curricular actualizado correctamente.'
            );

        } else {

            await guardarComponenteBD(
                datos
            );

            mensajeExito(
                'Componente curricular guardado correctamente.'
            );
        }

        modalComponente.hide();

        await cargarComponentesCurriculares();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al guardar el componente curricular.'
        );

    } finally {

        boton.disabled = false;
    }
}



// =====================================================
// BÚSQUEDA
// =====================================================

function buscarComponentes() {

    const textoBusqueda =
        document
            .getElementById(
                'txtBuscarComponente'
            )
            .value
            .trim()
            .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyComponentes'
        );

    tbody.innerHTML = '';

    const componentesFiltrados =
        componentesOriginales.filter(
            componente =>

                componente.codigo
                    ?.toLowerCase()
                    .includes(textoBusqueda)

                ||

                componente.componente
                    ?.toLowerCase()
                    .includes(textoBusqueda)

                ||

                componente.tipo_componente
                    ?.toLowerCase()
                    .includes(textoBusqueda)
        );

    componentesFiltrados.forEach(
        componente => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${componente.codigo}
                    </td>

                    <td>
                        ${componente.tipo_componente}
                    </td>

                    <td>
                        ${componente.componente}
                    </td>

                    <td>
                        ${
                            componente.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-warning btnEditarComponente"
                            data-id="${componente.id_componente}"
                            title="Editar Componente Curricular">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm ${
                                componente.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            } btnEstadoComponente"
                            data-id="${componente.id_componente}"
                            data-activo="${componente.activo}"
                            title="${componente.activo
                                    ? 'Inactivar Componente Curricular'
                                    : 'Activar Componente Curricular'
                            }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

        }
    );

    configurarBotonesEditarComponente();

    configurarBotonesEstadoComponente();
}

function abrirEditarComponente() {

    const id =
        Number(this.dataset.id);

    const componente =
        componentesOriginales.find(
            item =>
                item.id_componente === id
        );

    if (!componente) {
        return;
    }

    componenteEditando = componente;

    document.getElementById(
        'tituloModalComponente'
    ).textContent =
        'Editar Componente Curricular';

    document.getElementById(
        'txtCodigoComponente'
    ).value = componente.codigo;

    document.getElementById(
        'txtComponente'
    ).value = componente.componente;

    document.getElementById(
        'cmbTipoComponente'
    ).value = componente.tipo_componente;

    modalComponente.show();
}

// =====================================================
// Cambiar estado componente
// =====================================================

async function cambiarEstadoComponenteClick() {

    try {

        const id =
            Number(
                this.dataset.id
            );

        const activoActual =
            this.dataset.activo === 'true';

        const confirmar =
            await confirmarAccion(
                activoActual
                    ? '¿Desea inactivar este componente curricular?'
                    : '¿Desea activar este componente curricular?'
            );

        if (!confirmar) {
            return;
        }

        await cambiarEstadoComponente(
            id,
            !activoActual
        );

        mensajeExito(
            activoActual
                ? 'Componente curricular inactivado correctamente.'
                : 'Componente curricular activado correctamente.'
        );

        await cargarComponentesCurriculares();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cambiar el estado del componente curricular.'
        );
    }
}


