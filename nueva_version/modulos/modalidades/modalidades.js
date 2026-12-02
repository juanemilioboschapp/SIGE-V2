
let modalidadesOriginales = [];

let guardandoModalidad = false;

let modalidadEditando = null;

async function cargarModalidades() {

    const modalidades =
        await obtenerModalidades();
    
        modalidadesOriginales = modalidades;

    
    const tbody =
        document.getElementById(
            'tbodyModalidades'
        );

    tbody.innerHTML = '';

    modalidades.forEach(modalidad => {

            tbody.innerHTML += `
                <tr>

                    <td>${modalidad.modalidad}</td>

                    <td>
                        ${
                            modalidad.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td class="btn-acciones">

                        <button
                            class="btn btn-sm btn-outline-primary btn-editar"
                            data-id="${modalidad.id_modalidad}"
                            title="Editar modalidad">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm btn-estado ${
                                modalidad.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            }"

                            data-id="${modalidad.id_modalidad}"

                            data-activo="${modalidad.activo}"
                            title="${modalidad.activo
                                        ? 'Inactivar modalidad'
                                        : 'Activar modalidad'
                                }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

    });

    configurarBusquedaModalidades();

    configurarBotonNuevaModalidad();

    configurarBotonesEditarModalidad();

    configurarBotonesEstadoModalidad();


}

function configurarBusquedaModalidades() {

    const txtBuscar =
        document.getElementById(
            'txtBuscarModalidad'
        );

    if (!txtBuscar) return;

    txtBuscar.addEventListener(
        'input',
        filtrarModalidades
    );

}

function filtrarModalidades() {

    const texto =
        document.getElementById(
            'txtBuscarModalidad'
        )
        .value
        .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyModalidades'
        );

    tbody.innerHTML = '';

    const modalidadesFiltradas =
        modalidadesOriginales.filter(
            modalidad =>
                modalidad.modalidad
                    .toLowerCase()
                    .includes(texto)
        );

    modalidadesFiltradas.forEach(modalidad => {

        tbody.innerHTML += `
        <tr>

            <td>${modalidad.modalidad}</td>

            <td>
                ${
                    modalidad.activo
                    ? '<span class="badge bg-success">Activo</span>'
                    : '<span class="badge bg-danger">Inactivo</span>'
                }
            </td>

            <td class="btn-acciones">

                <button
                    class="btn btn-sm btn-warning btn-editar"
                    data-id="${modalidad.id_modalidad}">

                    <i class="bi bi-pencil-fill"></i>

                </button>

                <button
                    class="btn btn-sm btn-estado ${
                        modalidad.activo
                            ? 'btn-danger'
                            : 'btn-success'
                    }"

                    data-id="${modalidad.id_modalidad}"

                    data-activo="${modalidad.activo}">

                    <i class="bi ${
                        modalidad.activo
                            ? 'bi-x-circle-fill'
                            : 'bi-check-circle-fill'
                    }"></i>

                </button>

            </td>

        </tr>
        `;

    });

    configurarBotonesEditarModalidad()
    configurarBotonesEstadoModalidad()

}

function configurarBotonNuevaModalidad() {

    const boton =
        document.getElementById(
            'btnNuevaModalidad'
        );

    if (!boton) return;

    boton.addEventListener(
        'click',
        abrirNuevaModalidad
    );

    document
    .getElementById(
        'btnGuardarModalidad'
    )
    .addEventListener(
        'click',
        guardarNuevaModalidad
    );

}

function abrirNuevaModalidad() {

    document.getElementById(
        'txtModalidad'
    ).value = '';

    const modal =
        new bootstrap.Modal(

            document.getElementById(
                'modalModalidad'
            ),

            {
                backdrop: 'static',
                keyboard: false
            }

        );

    modal.show();

}

async function guardarNuevaModalidad() {

    if (guardandoModalidad) {
        return;
    }

    const btnGuardar =
        document.getElementById(
            'btnGuardarModalidad'
        );

    const modalidad =
        document.getElementById(
            'txtModalidad'
        )
        .value
        .trim();

    if (!modalidad) {

        mensajeAdvertencia(
            'Debe indicar la modalidad.'
        );

        return;

    }

    guardandoModalidad = true;

    btnGuardar.disabled = true;

    try {

        if (modalidadEditando) {

            const duplicada =
                await existeModalidadDuplicada(
                    modalidad,
                    modalidadEditando
                );

            if (duplicada) {

                mensajeAdvertencia(
                    'La modalidad ya existe.'
                );

                return;
            }

            await actualizarModalidad(
                modalidadEditando,
                modalidad
            );

        } else {

            const existe =
                await existeModalidad(
                    modalidad
                );

            if (existe) {

                mensajeAdvertencia(
                    'La modalidad ya existe.'
                );

                return;
            }

            await guardarModalidad(
                modalidad
            );

        }

        bootstrap.Modal
            .getInstance(
                document.getElementById(
                    'modalModalidad'
                )
            )
            .hide();

        mensajeExito(
            modalidadEditando
                ? 'La modalidad fue actualizada correctamente.'
                : 'La modalidad fue registrada correctamente.'
        );

        modalidadEditando = null;

        await cargarModalidades();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible guardar la modalidad.'
        );

    } finally {

        guardandoModalidad = false;

        btnGuardar.disabled = false;

    }

}

function configurarBotonesEditarModalidad() {

    document
        .querySelectorAll('.btn-editar')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarModalidad
            );

        });

}

function abrirEditarModalidad() {

    const id =
        Number(
            this.dataset.id
        );

    const modalidad =
        modalidadesOriginales.find(
            item =>
                item.id_modalidad === id
        );

    if (!modalidad) return;

    modalidadEditando = id;

    document.getElementById(
        'tituloModalModalidad'
    ).textContent =
        'Editar Modalidad';

    document.getElementById(
        'txtModalidad'
    ).value =
        modalidad.modalidad;

    const modal =
        new bootstrap.Modal(
            document.getElementById(
                'modalModalidad'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    modal.show();

}

function configurarBotonesEstadoModalidad() {

    document
        .querySelectorAll('.btn-estado')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstado
            );

        });

}

async function cambiarEstado() {

    console.log('CLICK ESTADO');

    const id =
        Number(
            this.dataset.id
        );

    const activo =
        this.dataset.activo === 'true';

    const confirmar =
        await confirmarAccion(

            activo
                ? 'Inactivar Modalidad'
                : 'Activar Modalidad',

            activo
                ? '¿Desea inactivar esta modalidad?'
                : '¿Desea activar esta modalidad?'

        );

    if (!confirmar) return;

    try {

        await cambiarEstadoModalidad(
            id,
            !activo
        );

        mensajeExito(
            activo
                ? 'Modalidad inactivada correctamente.'
                : 'Modalidad activada correctamente.'
        );

        await cargarModalidades();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible actualizar el estado.'
        );

    }

}