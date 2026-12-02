let titulosOriginales = [];
let tituloEditando = null;
let modalTitulo = null;

async function cargarComboModalidades() {

    try {

        const modalidades =
            await obtenerModalidades();

        const combo =
            document.getElementById(
                'cmbModalidadTitulo'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

        modalidades
            .filter(
                modalidad =>
                    modalidad.activo
            )
            .forEach(modalidad => {

                combo.innerHTML += `
                    <option
                        value="${modalidad.id_modalidad}">
                        ${modalidad.modalidad}
                    </option>
                `;

            });

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar las modalidades.'
        );

    }

}

async function inicializarTitulos() {

    modalTitulo = new bootstrap.Modal(
        document.getElementById(
            'modalTitulo'
        ),
        {
            backdrop: 'static',
            keyboard: false
        }
    );

    configurarEventosTitulos();

    await cargarComboModalidades();

    await cargarTitulos();

}

function configurarEventosTitulos() {

    document
        .getElementById('btnNuevoTitulo')
        .addEventListener(
            'click',
            abrirNuevoTitulo
        );

    document
        .getElementById('btnGuardarTitulo')
        .addEventListener(
            'click',
            guardarTitulo
        );

    document
        .getElementById('txtBuscarTitulo')
        .addEventListener(
            'input',
            buscarTitulos
        );

}function configurarEventosTitulos() {

    document
        .getElementById('btnNuevoTitulo')
        .addEventListener(
            'click',
            abrirNuevoTitulo
        );

    document
        .getElementById('btnGuardarTitulo')
        .addEventListener(
            'click',
            guardarTitulo
        );

    document
        .getElementById('txtBuscarTitulo')
        .addEventListener(
            'input',
            buscarTitulos
        );

}

async function cargarTitulos() {

    try {

        titulosOriginales =
            await obtenerTitulos();

        const tbody =
            document.getElementById(
                'tbodyTitulos'
            );

        tbody.innerHTML = '';

        titulosOriginales.forEach(
            titulo => {

                tbody.innerHTML += `
                    <tr>

                        <td>
                            ${titulo.modalidades_tabla.modalidad}
                        </td>

                        <td>
                            ${titulo.titulo}
                        </td>

                        <td>
                            ${
                                titulo.activo
                                    ? '<span class="badge bg-success">Activo</span>'
                                    : '<span class="badge bg-danger">Inactivo</span>'
                            }
                        </td>

                        <td>

                            <button
                                class="btn btn-sm btn-outline-primary btnEditarTitulo"
                                data-id="${titulo.id_titulo}"
                                title="Editar Título">

                                <i class="bi bi-pencil-fill"></i>

                            </button>

                            <button
                                class="btn btn-sm ${
                                    titulo.activo
                                        ? 'btn-danger'
                                        : 'btn-success'
                                } btnEstadoTitulo"
                                data-id="${titulo.id_titulo}"
                                data-activo="${titulo.activo}"
                                title="${
                                    titulo.activo
                                        ? 'Inactivar Título'
                                        : 'Activar Título'
                                }">

                                <i class="bi bi-power"></i>

                            </button>

                        </td>

                    </tr>
                `;

            }
        );

        configurarBotonesEditarTitulo();
        configurarBotonesEstadoTitulo();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cargar los títulos.'
        );

    }

}

function abrirNuevoTitulo() {

    tituloEditando = null;

    document.getElementById(
        'tituloModalTitulo'
    ).textContent = 'Nuevo Título';

    document.getElementById(
        'cmbModalidadTitulo'
    ).value = '';

    document.getElementById(
        'txtTitulo'
    ).value = '';

    modalTitulo.show();

}

async function guardarTitulo() {

    const boton =
        document.getElementById(
            'btnGuardarTitulo'
        );

    try {

        boton.disabled = true;

        const idModalidad =
            document.getElementById(
                'cmbModalidadTitulo'
            ).value;

        const titulo =
            document.getElementById(
                'txtTitulo'
            )
            .value
            .trim();

        if (!idModalidad) {

            mensajeError(
                'Debe seleccionar la modalidad.'
            );

            return;
        }

        if (!titulo) {

            mensajeError(
                'Debe indicar el título.'
            );

            return;
        }

        const duplicado =
            titulosOriginales.find(
                item =>

                    Number(item.id_modalidad) ===
                    Number(idModalidad)

                    &&

                    item.titulo
                        .toUpperCase()
                        ===
                    titulo.toUpperCase()

                    &&

                    item.id_titulo !==
                    tituloEditando?.id_titulo
            );

        if (duplicado) {

            mensajeError(
                'Ya existe ese título para la modalidad seleccionada.'
            );

            return;
        }

        const datos = {

            id_modalidad:
                Number(idModalidad),

            titulo

        };

        if (tituloEditando) {

            await actualizarTitulo(
                tituloEditando.id_titulo,
                datos
            );

            mensajeExito(
                'Título actualizado correctamente.'
            );

        } else {

            await guardarTituloBD(
                datos
            );

            mensajeExito(
                'Título guardado correctamente.'
            );

        }

        modalTitulo.hide();

        await cargarTitulos();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al guardar el título.'
        );

    } finally {

        boton.disabled = false;

    }

}

function buscarTitulos() {

    const textoBusqueda =
        document
            .getElementById(
                'txtBuscarTitulo'
            )
            .value
            .trim()
            .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyTitulos'
        );

    tbody.innerHTML = '';

    const titulosFiltrados =
        titulosOriginales.filter(
            titulo =>

                titulo.titulo
                    ?.toLowerCase()
                    .includes(textoBusqueda)

                ||

                titulo.modalidades_tabla.modalidad
                    ?.toLowerCase()
                    .includes(textoBusqueda)
        );

    titulosFiltrados.forEach(
        titulo => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${titulo.modalidades_tabla.modalidad}
                    </td>

                    <td>
                        ${titulo.titulo}
                    </td>

                    <td>
                        ${
                            titulo.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-warning btnEditarTitulo"
                            data-id="${titulo.id_titulo}"
                            title="Editar Título">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm ${
                                titulo.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            } btnEstadoTitulo"
                            data-id="${titulo.id_titulo}"
                            data-activo="${titulo.activo}"
                            title="${
                                titulo.activo
                                    ? 'Inactivar Título'
                                    : 'Activar Título'
                            }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

        }
    );

    configurarBotonesEditarTitulo();

    configurarBotonesEstadoTitulo();

}

function configurarBotonesEditarTitulo() {

    document
        .querySelectorAll(
            '.btnEditarTitulo'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarTitulo
            );

        });

}

function abrirEditarTitulo() {

    const id =
        Number(
            this.dataset.id
        );

    const titulo =
        titulosOriginales.find(
            item =>
                item.id_titulo === id
        );

    if (!titulo) {
        return;
    }

    tituloEditando = titulo;

    document.getElementById(
        'tituloModalTitulo'
    ).textContent =
        'Editar Título';

    document.getElementById(
        'cmbModalidadTitulo'
    ).value =
        titulo.id_modalidad;

    document.getElementById(
        'txtTitulo'
    ).value =
        titulo.titulo;

    modalTitulo.show();

}

function configurarBotonesEstadoTitulo() {

    document
        .querySelectorAll(
            '.btnEstadoTitulo'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoTituloClick
            );

        });

}

async function cambiarEstadoTituloClick() {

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
                    ? '¿Desea inactivar este título?'
                    : '¿Desea activar este título?'
            );

        if (!confirmado) {
            return;
        }

        await cambiarEstadoTitulo(
            id,
            !activoActual
        );

        mensajeExito(
            activoActual
                ? 'Título inactivado correctamente.'
                : 'Título activado correctamente.'
        );

        await cargarTitulos();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error al cambiar el estado del título.'
        );

    }

}

window.inicializarTitulos =
    inicializarTitulos;




