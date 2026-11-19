
let gradosOriginales = [];

let guardandoGrado = false;

let gradoEditando = null;

async function cargarGrados() {

    const grados =
        await obtenerGrados();
    
        gradosOriginales = grados;

    
    const tbody =
        document.getElementById(
            'tbodyGrados'
        );

    tbody.innerHTML = '';

    grados.forEach(grado => {

            tbody.innerHTML += `
                <tr>

                    <td>${grado.grado}</td>

                    <td>
                        ${
                            grado.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td class="btn-acciones">

                        <button
                            class="btn btn-sm btn-outline-primary btn-editar"
                            data-id="${grado.id_grado}"
                            title="Editar grado">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                        <button
                            class="btn btn-sm btn-estado ${
                                grado.activo
                                    ? 'btn-danger'
                                    : 'btn-success'
                            }"

                            data-id="${grado.id_grado}"

                            data-activo="${grado.activo}"
                            title="${grado.activo
                                        ? 'Inactivar grado'
                                        : 'Activar grado'
                                }">

                            <i class="bi bi-power"></i>

                        </button>

                    </td>

                </tr>
            `;

    });

    configurarBusquedaGrados();

    configurarBotonNuevoGrado();

    configurarBotonesEditarGrado();

    configurarBotonesEstadoGrado();


}

function configurarBusquedaGrados() {

    const txtBuscar =
        document.getElementById(
            'txtBuscarGrado'
        );

    if (!txtBuscar) return;

    txtBuscar.addEventListener(
        'input',
        filtrarGrados
    );

}

function filtrarGrados() {

    const texto =
        document.getElementById(
            'txtBuscarGrado'
        )
        .value
        .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyGrados'
        );

    tbody.innerHTML = '';

    const gradosFiltrados =
        gradosOriginales.filter(
            grado =>
                grado.grado
                    .toLowerCase()
                    .includes(texto)
        );

    gradosFiltrados.forEach(grado => {

        tbody.innerHTML += `
        <tr>

            <td>${grado.grado}</td>

            <td>
                ${
                    grado.activo
                    ? '<span class="badge bg-success">Activo</span>'
                    : '<span class="badge bg-danger">Inactivo</span>'
                }
            </td>

            <td class="btn-acciones">

                <button
                    class="btn btn-sm btn-warning btn-editar"
                    data-id="${grado.id_grado}">

                    <i class="bi bi-pencil-fill"></i>

                </button>

                <button
                    class="btn btn-sm btn-estado ${
                        grado.activo
                            ? 'btn-danger'
                            : 'btn-success'
                    }"

                    data-id="${grado.id_grado}"

                    data-activo="${grado.activo}">

                    <i class="bi ${
                        grado.activo
                            ? 'bi-x-circle-fill'
                            : 'bi-check-circle-fill'
                    }"></i>

                </button>

            </td>

        </tr>
        `;

    });

    configurarBotonesEditarGrado();

    configurarBotonesEstadoGrado();

}

function configurarBotonNuevoGrado() {

    const boton =
        document.getElementById(
            'btnNuevoGrado'
        );

    if (!boton) return;

    boton.addEventListener(
        'click',
        abrirNuevoGrado
    );

    document
    .getElementById(
        'btnGuardarGrado'
    )
    .addEventListener(
        'click',
        guardarNuevoGrado
    );

}

function abrirNuevoGrado() {

    gradoEditando = null;

    document.getElementById(
        'txtGrado'
    ).value = '';
    
    const modal =
        new bootstrap.Modal(

            document.getElementById(
                'modalGrado'
            ),

            {
                backdrop: 'static',
                keyboard: false
            }

        );

    modal.show();

}

async function guardarNuevoGrado() {

   
    if (guardandoGrado) {
        return;
    }

    const btnGuardar =
        document.getElementById(
            'btnGuardarGrado'
        );

    const grado =
        document.getElementById(
            'txtGrado'
        )
        .value
        .trim();

    if (!grado) {

        mensajeAdvertencia(
            'Debe indicar el grado.'
        );

        return;

    }

    guardandoGrado = true;

    btnGuardar.disabled = true;

    try {

        if (gradoEditando) {

            const duplicado =
                await existeGradoDuplicado(
                    grado,
                    gradoEditando
                );

            if (duplicado) {

                mensajeAdvertencia(
                    'El grado ya existe.'
                );

                return;
            }

            await actualizarGrado(
                gradoEditando,
                grado
            );

        } else {

            const existe =
                await existeGrado(
                    grado
                );

            if (existe) {

                mensajeAdvertencia(
                    'El grado ya existe.'
                );

                return;
            }

            await guardarGrado(
                grado
            );

        }

        bootstrap.Modal
            .getInstance(
                document.getElementById(
                    'modalGrado'
                )
            )
            .hide();

        mensajeExito(
            gradoEditando
                ? 'El grado fue actualizado correctamente.'
                : 'El grado fue registrado correctamente.'
        );

        gradoEditando = null;

        await cargarGrados();

    } catch (error) {

        console.error(error);

        console.error(error);

mensajeError(
    error.message || JSON.stringify(error)
);

    } finally {

        guardandoGrado = false;

        btnGuardar.disabled = false;

    }

}

function configurarBotonesEditarGrado() {

    document
        .querySelectorAll('.btn-editar')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarGrado
            );

        });

}

function abrirEditarGrado() {

    const id =
        Number(
            this.dataset.id
        );

    const grado =
        gradosOriginales.find(
            item =>
                item.id_grado === id
        );

    if (!grado) return;

    gradoEditando = id;

    document.getElementById(
        'tituloModalGrado'
    ).textContent =
        'Editar Grado';

    document.getElementById(
        'txtGrado'
    ).value =
        grado.grado;

    const modal =
        new bootstrap.Modal(
            document.getElementById(
                'modalGrado'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    modal.show();

}

function configurarBotonesEstadoGrado() {

    document
        .querySelectorAll('.btn-estado')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoGradoClick
            );

        });

}

async function cambiarEstadoGradoClick() {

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
                ? 'Inactivar Grado'
                : 'Activar Grado',

            activo
                ? '¿Desea inactivar este grado?'
                : '¿Desea activar este grado?'

        );

    if (!confirmar) return;

    try {

        await cambiarEstadoGrado(
            id,
            !activo
        );

        mensajeExito(
            activo
                ? 'Grado inactivado correctamente.'
                : 'Grado activado correctamente.'
        );

        await cargarGrados();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible actualizar el estado.'
        );

    }

}