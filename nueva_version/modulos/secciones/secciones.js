
let seccionesOriginales = [];

let guardandoSeccion = false;

let seccionEditando = null;

async function cargarSecciones() {

    const secciones =
        await obtenerSecciones();
    
        seccionesOriginales = secciones;

    
    const tbody =
        document.getElementById(
            'tbodySecciones'
        );

    tbody.innerHTML = '';

    secciones.forEach(seccion => {

            tbody.innerHTML += `
                <tr>

                    <td>${seccion.seccion}</td>

                    <td>
                        ${
                            seccion.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td class="btn-acciones">

                        <button
                            class="btn btn-sm btn-outline-primary btn-editar"
                            data-id="${seccion.id_seccion}"
                            title="Editar sección">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm btn-estado ${
                                seccion.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            }"

                            data-id="${seccion.id_seccion}"
                            data-activo="${seccion.activo}"
                            title="${seccion.activo
                                        ? 'Inactivar sección'
                                        : 'Activar sección'
                                }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

    });

    configurarBusquedaSecciones();

    configurarBotonNuevaSeccion();

    configurarBotonesEditarSeccion();

    configurarBotonesEstadoSeccion();


}

function configurarBusquedaSecciones() {

    const txtBuscar =
        document.getElementById(
            'txtBuscarSeccion'
        );

    if (!txtBuscar) return;

    txtBuscar.addEventListener(
        'input',
        filtrarSecciones
    );

}

function filtrarSecciones() {

    const texto =
        document.getElementById(
            'txtBuscarSeccion'
        )
        .value
        .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodySecciones'
        );

    tbody.innerHTML = '';

    const seccionesFiltradas =
        seccionesOriginales.filter(
            seccion =>
                seccion.seccion
                    .toLowerCase()
                    .includes(texto)
        );

    seccionesFiltradas.forEach(seccion => {

        tbody.innerHTML += `
        <tr>

            <td>${seccion.seccion}</td>

            <td>
                ${
                    seccion.activo
                    ? '<span class="badge bg-success">Activo</span>'
                    : '<span class="badge bg-danger">Inactivo</span>'
                }
            </td>

            <td class="btn-acciones">

                <button
                    class="btn btn-sm btn-warning btn-editar"
                    data-id="${seccion.id_seccion}">

                    <i class="bi bi-pencil-fill"></i>

                </button>

                <button
                    class="btn btn-sm btn-estado ${
                        seccion.activo
                            ? 'btn-danger'
                            : 'btn-success'
                    }"

                    data-id="${seccion.id_seccion}"

                    data-activo="${seccion.activo}">

                    <i class="bi ${
                        seccion.activo
                            ? 'bi-x-circle-fill'
                            : 'bi-check-circle-fill'
                    }"></i>

                </button>

            </td>

        </tr>
        `;

    });

    configurarBotonesEditarSeccion();

    configurarBotonesEstadoSeccion();

}

function configurarBotonNuevaSeccion() {

    const boton =
        document.getElementById(
            'btnNuevaSeccion'
        );

    if (!boton) return;

    boton.addEventListener(
        'click',
        abrirNuevaSeccion
    );

    document
    .getElementById(
        'btnGuardarSeccion'
    )
    .addEventListener(
        'click',
        guardarNuevaSeccion
    );

}

function abrirNuevaSeccion() {

    seccionEditando = null;

    document.getElementById(
        'txtSeccion'
    ).value = '';

    const modal =
        new bootstrap.Modal(

            document.getElementById(
                'modalSeccion'
            ),

            {
                backdrop: 'static',
                keyboard: false
            }

        );

    modal.show();

}

async function guardarNuevaSeccion() {

    if (guardandoSeccion) {
        return;
    }

    const btnGuardar =
        document.getElementById(
            'btnGuardarSeccion'
        );

    const seccion =
        document.getElementById(
            'txtSeccion'
        )
        .value
        .trim();

    if (!seccion) {

        mensajeAdvertencia(
            'Debe indicar la sección.'
        );

        return;

    }

    guardandoSeccion = true;

    btnGuardar.disabled = true;

    try {

        if (seccionEditando) {

            const duplicada =
                await existeSeccionDuplicada(
                    seccion,
                    seccionEditando
                );

            if (duplicada) {

                mensajeAdvertencia(
                    'La sección ya existe.'
                );

                return;
            }

            await actualizarSeccion(
                seccionEditando,
                seccion
            );

        } else {

            const existe =
                await existeSeccion(
                    seccion
                );

            if (existe) {

                mensajeAdvertencia(
                    'La sección ya existe.'
                );

                return;
            }

            await guardarSeccion(
                seccion
            );

        }

        bootstrap.Modal
            .getInstance(
                document.getElementById(
                    'modalSeccion'
                )
            )
            .hide();

        mensajeExito(
            seccionEditando
                ? 'La sección fue actualizada correctamente.'
                : 'La sección fue registrada correctamente.'
        );

        seccionEditando = null;

        await cargarSecciones();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible guardar la sección.'
        );

    } finally {

        guardandoSeccion = false;

        btnGuardar.disabled = false;

    }

}

function configurarBotonesEditarSeccion() {

    document
        .querySelectorAll('.btn-editar')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarSeccion
            );

        });

}

function abrirEditarSeccion() {

    const id =
        Number(
            this.dataset.id
        );

    const seccion =
        seccionesOriginales.find(
            item =>
                item.id_seccion === id
        );

    if (!seccion) return;

    seccionEditando = id;

    document.getElementById(
        'tituloModalSeccion'
    ).textContent =
        'Editar Sección';

    document.getElementById(
        'txtSeccion'
    ).value =
        seccion.seccion;

    const modal =
        new bootstrap.Modal(
            document.getElementById(
                'modalSeccion'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    modal.show();

}

function configurarBotonesEstadoSeccion() {

    document
        .querySelectorAll('.btn-estado')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoSeccionClick
            );

        });

}

async function cambiarEstadoSeccionClick() {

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
                ? 'Inactivar Seccion'
                : 'Activar Seccion',

            activo
                ? '¿Desea inactivar esta sección?'
                : '¿Desea activar esta sección?'

        );

    if (!confirmar) return;

    try {

        await cambiarEstadoSeccion(
            id,
            !activo
        );

        mensajeExito(
            activo
                ? 'Sección inactivada correctamente.'
                : 'Sección activada correctamente.'
        );

        await cargarSecciones();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible actualizar el estado.'
        );

    }

}