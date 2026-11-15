// =====================================================
// VARIABLES GLOBALES
// =====================================================

let asignaturasOriginales = [];
let asignaturaEditando = null;
let modalAsignatura = null;

// =====================================================
// INICIALIZAR MÓDULO
// =====================================================

async function inicializarAsignaturas() {
    
    modalAsignatura = new bootstrap.Modal(
        document.getElementById('modalAsignatura'),
        {
            backdrop: 'static',
            keyboard: false
        }
    );

    configurarEventosAsignaturas();

    await cargarAsignaturas();
}

// =====================================================
// CONFIGURAR EVENTOS
// =====================================================

function configurarEventosAsignaturas() {

    document
        .getElementById('btnNuevaAsignatura')
        .addEventListener(
            'click',
            abrirNuevaAsignatura
        );

    document
        .getElementById('btnGuardarAsignatura')
        .addEventListener(
            'click',
            guardarAsignatura
        );

    document
        .getElementById('txtBuscarAsignatura')
        .addEventListener(
            'input',
            buscarAsignaturas
        );
}

// =====================================================
// CARGAR ASIGNATURAS
// =====================================================

async function cargarAsignaturas() {

    try {

        asignaturasOriginales =
            await obtenerAsignaturas();

        const tbody =
            document.getElementById(
                'tbodyAsignaturas'
            );

        tbody.innerHTML = '';

        asignaturasOriginales.forEach(
            asignatura => {

                tbody.innerHTML += `
                    <tr>
                        <td>${asignatura.codigo}</td>
                        <td>${asignatura.asignatura}</td>
                        <td>${asignatura.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                            }
                        </td>

                        <td>

                            <button
                            class="btn btn-sm btn-warning btnEditarAsignatura"
                            data-id="${asignatura.id_asignatura}"
                            title="Editar asignatura">

                            <i class="bi bi-pencil-fill"></i>

                            </button>
                            
                            <button
                                class="btn btn-sm ${
                                    asignatura.activo
                                        ? 'btn-danger'
                                        : 'btn-success'
                                } btnEstadoAsignatura"
                                data-id="${asignatura.id_asignatura}"
                                data-activo="${asignatura.activo}"
                                title="${asignatura.activo
                                        ? 'Inactivar asignatura'
                                        : 'Activar asignatura'
                                }">

                                <i class="bi bi-power"></i>

                            </button>

                        </td>

                    </tr>
                `;

            }
        );

        configurarBotonesEditarAsignatura();
        configurarBotonesEstadoAsignatura();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar las asignaturas.'
        );
    }
}

function configurarBotonesEditarAsignatura() {

    document
        .querySelectorAll('.btnEditarAsignatura')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarAsignatura
            );

        });

}

function configurarBotonesEstadoAsignatura() {

    document
        .querySelectorAll(
            '.btnEstadoAsignatura'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoAsignaturaClick
            );

        });

}

// =====================================================
// NUEVA ASIGNATURA
// =====================================================

function abrirNuevaAsignatura() {

    asignaturaEditando = null;

    document.getElementById(
        'tituloModalAsignatura'
    ).textContent = 'Nueva Asignatura';

    document.getElementById(
        'txtCodigoAsignatura'
    ).value = '';

    document.getElementById(
        'txtAsignatura'
    ).value = '';

    modalAsignatura.show();
}

// =====================================================
// GUARDAR
// =====================================================

async function guardarAsignatura() {

    const boton =
        document.getElementById(
            'btnGuardarAsignatura'
        );

    try {

        boton.disabled = true;

        const codigo =
            document
                .getElementById(
                    'txtCodigoAsignatura'
                )
                .value
                .trim();

        const asignatura =
            document
                .getElementById(
                    'txtAsignatura'
                )
                .value
                .trim();

        if (!codigo) {

            mensajeError(
                'Debe indicar el código.'
            );

            return;
        }

        if (!asignatura) {

            mensajeError(
                'Debe indicar la asignatura.'
            );

            return;
        }

        const codigoDuplicado =
            asignaturasOriginales.find(
                item =>
                    item.codigo.toUpperCase() ===
                    codigo.toUpperCase() &&
                    item.id_asignatura !==
                    asignaturaEditando?.id_asignatura
            );

        if (codigoDuplicado) {

            mensajeError(
                'Ya existe una asignatura con ese código.'
            );

            return;
        }

        const asignaturaDuplicada =
            asignaturasOriginales.find(
                item =>
                    item.asignatura.toUpperCase() ===
                    asignatura.toUpperCase() &&
                    item.id_asignatura !==
                    asignaturaEditando?.id_asignatura
            );

        if (asignaturaDuplicada) {

            mensajeError(
                'La asignatura ya existe.'
            );

            return;
        }

        const datos = {
            codigo,
            asignatura
        };

        if (asignaturaEditando) {

            await actualizarAsignatura(
                asignaturaEditando.id_asignatura,
                datos
            );

            mensajeExito(
                'Asignatura actualizada correctamente.'
            );

        } else {

            await guardarAsignaturaBD(
                datos
            );

            mensajeExito(
                'Asignatura guardada correctamente.'
            );

        }

        modalAsignatura.hide();

        await cargarAsignaturas();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al guardar la asignatura.'
        );

    } finally {

        boton.disabled = false;

    }
}

// =====================================================
// BÚSQUEDA
// =====================================================

function buscarAsignaturas() {

    const textoBusqueda =
        document
            .getElementById(
                'txtBuscarAsignatura'
            )
            .value
            .trim()
            .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyAsignaturas'
        );

    tbody.innerHTML = '';

    const asignaturasFiltradas =
        asignaturasOriginales.filter(
            asignatura =>

                asignatura.codigo
                    ?.toLowerCase()
                    .includes(textoBusqueda)

                ||

                asignatura.asignatura
                    ?.toLowerCase()
                    .includes(textoBusqueda)
        );

    asignaturasFiltradas.forEach(
        asignatura => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${asignatura.codigo}
                    </td>

                    <td>
                        ${asignatura.asignatura}
                    </td>

                    <td>
                        ${
                            asignatura.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-warning btnEditarAsignatura"
                            data-id="${asignatura.id_asignatura}"
                            title="Editar Asignatura">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm ${
                                asignatura.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            } btnEstadoAsignatura"
                            data-id="${asignatura.id_asignatura}"
                            data-activo="${asignatura.activo}"
                            title="${asignatura.activo
                                    ? 'Inactivar Asignatura'
                                    : 'Activar Asignatura'
                            }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

        }
    );

    configurarBotonesEditarAsignatura();

    configurarBotonesEstadoAsignatura();
}

function abrirEditarAsignatura() {

    const id =
        Number(this.dataset.id);

    const asignatura =
        asignaturasOriginales.find(
            item =>
                item.id_asignatura === id
        );

    if (!asignatura) {
        return;
    }

    asignaturaEditando = asignatura;

    document.getElementById(
        'tituloModalAsignatura'
    ).textContent = 'Editar Asignatura';

    document.getElementById(
        'txtCodigoAsignatura'
    ).value = asignatura.codigo;

    document.getElementById(
        'txtAsignatura'
    ).value = asignatura.asignatura;

    modalAsignatura.show();
}

// =====================================================
// Cambiar estado asignatura
// =====================================================

async function cambiarEstadoAsignaturaClick() {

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
                    ? '¿Desea inactivar esta asignatura?'
                    : '¿Desea activar esta asignatura?'
            );

        if (!confirmar) {
            return;
        }

        await cambiarEstadoAsignatura(
            id,
            !activoActual
        );

        mensajeExito(
            activoActual
                ? 'Asignatura inactivada correctamente.'
                : 'Asignatura activada correctamente.'
        );

        await cargarAsignaturas();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cambiar el estado de la asignatura.'
        );

    }
}


