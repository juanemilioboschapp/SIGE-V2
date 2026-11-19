let anosEscolaresOriginales = [];

let guardandoAnoEscolar = false;

let anoEscolarEditando = null;

async function cargarAnosEscolares() {

    console.log('CARGANDO AÑOS ESCOLARES');

    const anosEscolares =
        await obtenerAnosEscolares();

    console.log(anosEscolares);

    anosEscolaresOriginales =
        anosEscolares;

    const tbody =
        document.getElementById(
            'tbodyAnosEscolares'
        );

    tbody.innerHTML = '';

    anosEscolares.forEach(ano => {

        tbody.innerHTML += `
            <tr>

                <td>${ano.ano_escolar}</td>

                <td>
                    ${formatearFecha(
                        ano.fecha_inicio
                    )}
                </td>

                <td>
                    ${formatearFecha(
                        ano.fecha_fin
                    )}
                </td>

                <td>
                    ${
                        ano.activo
                            ? '<span class="badge bg-success">Activo</span>'
                            : '<span class="badge bg-danger">Inactivo</span>'
                    }
                </td>

                <td class="btn-acciones">

                    <button
                        
                    class="btn btn-sm btn-outline-primary btn-editar"
                        data-id="${ano.id_ano}"
                        title="Editar año escolar">

                        <i class="bi bi-pencil-fill"></i>

                    </button>

                    <button
                        class="btn btn-sm btn-estado ${
                            ano.activo
                                ? 'btn-danger'
                                : 'btn-success'
                        }"
                        data-id="${ano.id_ano}"
                        data-activo="${ano.activo}"
                        title="${ano.activo
                                        ? 'Inactivar año escolar'
                                        : 'Activar año escolar'
                                }">

                        <i class="bi bi-power"></i>

                    </button>

                </td>

            </tr>
        `;

    });

    
    configurarBotonNuevoAnoEscolar();

    configurarBotonesEditarAnoEscolar();

    configurarBotonesEstadoAnoEscolar();

    configurarBusquedaAnosEscolares();
    
}

function formatearFecha(fecha) {

    if (!fecha) return '';

    const partes =
        fecha.split('-');

    return `${partes[2]}/${partes[1]}/${partes[0]}`;

}

function configurarBotonNuevoAnoEscolar() {

    const boton =
        document.getElementById(
            'btnNuevoAnoEscolar'
        );

    if (!boton) return;

    boton.addEventListener(
        'click',
        abrirNuevoAnoEscolar
    );

    document
        .getElementById(
            'btnGuardarAnoEscolar'
        )
        .addEventListener(
            'click',
            guardarNuevoAnoEscolar
        );

}

function abrirNuevoAnoEscolar() {

    anoEscolarEditando = null;

    document.getElementById(
        'tituloModalAnoEscolar'
    ).textContent =
        'Nuevo Año Escolar';

    document.getElementById(
        'txtAnoEscolar'
    ).value = '';

    document.getElementById(
        'txtFechaInicio'
    ).value = '';

    document.getElementById(
        'txtFechaFin'
    ).value = '';

    const modal =
        new bootstrap.Modal(
            document.getElementById(
                'modalAnoEscolar'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    modal.show();

}

async function guardarNuevoAnoEscolar() {

    if (guardandoAnoEscolar) {
        return;
    }

    const btnGuardar =
        document.getElementById(
            'btnGuardarAnoEscolar'
        );

    const anoEscolar =
        document.getElementById(
            'txtAnoEscolar'
        )
        .value
        .trim();

    const fechaInicio =
        document.getElementById(
            'txtFechaInicio'
        )
        .value;

    const fechaFin =
        document.getElementById(
            'txtFechaFin'
        )
        .value;

    if (!anoEscolar) {

        mensajeAdvertencia(
            'Debe indicar el año escolar.'
        );

        return;

    }

    if (!fechaInicio) {

        mensajeAdvertencia(
            'Debe indicar la fecha de inicio.'
        );

        return;

    }

    if (!fechaFin) {

        mensajeAdvertencia(
            'Debe indicar la fecha final.'
        );

        return;

    }

    if (fechaFin < fechaInicio) {

        mensajeAdvertencia(
            'La fecha final no puede ser menor que la fecha inicial.'
        );

        return;

    }

    guardandoAnoEscolar = true;

    btnGuardar.disabled = true;

    try {

        const datos = {

            ano_escolar: anoEscolar,

            fecha_inicio: fechaInicio,

            fecha_fin: fechaFin

        };

        if (anoEscolarEditando) {

            const duplicado =
                await existeAnoEscolarDuplicado(
                    anoEscolar,
                    anoEscolarEditando
                );

            if (duplicado) {

                mensajeAdvertencia(
                    'El año escolar ya existe.'
                );

                return;

            }

            await actualizarAnoEscolar(
                anoEscolarEditando,
                datos
            );

        } else {

            const existe =
                await existeAnoEscolar(
                    anoEscolar
                );

            if (existe) {

                mensajeAdvertencia(
                    'El año escolar ya existe.'
                );

                return;

            }

            await guardarAnoEscolar(
                datos
            );

        }

        bootstrap.Modal
            .getInstance(
                document.getElementById(
                    'modalAnoEscolar'
                )
            )
            .hide();

        mensajeExito(
            anoEscolarEditando
                ? 'El año escolar fue actualizado correctamente.'
                : 'El año escolar fue registrado correctamente.'
        );

        anoEscolarEditando = null;

        await cargarAnosEscolares();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible guardar el año escolar.'
        );

    } finally {

        guardandoAnoEscolar = false;

        btnGuardar.disabled = false;

    }

}

function configurarBotonesEditarAnoEscolar() {

    document
        .querySelectorAll('.btn-editar')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                abrirEditarAnoEscolar
            );

        });

}

function abrirEditarAnoEscolar() {

    const id =
        Number(
            this.dataset.id
        );

    const ano =
        anosEscolaresOriginales.find(
            item =>
                item.id_ano === id
        );

    if (!ano) return;

    anoEscolarEditando = id;

    document.getElementById(
        'tituloModalAnoEscolar'
    ).textContent =
        'Editar Año Escolar';

    document.getElementById(
        'txtAnoEscolar'
    ).value =
        ano.ano_escolar || '';

    document.getElementById(
        'txtFechaInicio'
    ).value =
        ano.fecha_inicio || '';

    document.getElementById(
        'txtFechaFin'
    ).value =
        ano.fecha_fin || '';

    const modal =
        new bootstrap.Modal(
            document.getElementById(
                'modalAnoEscolar'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    modal.show();

}

function configurarBotonesEstadoAnoEscolar() {

    document
        .querySelectorAll('.btn-estado')
        .forEach(boton => {

            boton.addEventListener(
                'click',
                cambiarEstadoAnoEscolar
            );

        });

}

async function cambiarEstadoAnoEscolar() {

    const id =
        Number(
            this.dataset.id
        );

    const activo =
        this.dataset.activo === 'true';

    const confirmar =
        await confirmarAccion(

            activo
                ? 'Inactivar Año Escolar'
                : 'Activar Año Escolar',

            activo
                ? '¿Desea inactivar este año escolar?'
                : '¿Desea activar este año escolar?'

        );

    if (!confirmar) {
        return;
    }

    try {

        if (activo) {

            await actualizarAnoEscolar(
                id,
                {
                    activo: false
                }
            );

            mensajeExito(
                'Año escolar inactivado correctamente.'
            );

        } else {

            await activarAnoEscolar(
                id
            );

            mensajeExito(
                'Año escolar activado correctamente.'
            );

        }

        await cargarAnosEscolares();

    } catch (error) {

        console.error(error);

        mensajeError(
            'No fue posible actualizar el estado.'
        );

    }

}

function configurarBusquedaAnosEscolares() {

    const txtBuscar =
        document.getElementById(
            'txtBuscarAnoEscolar'
        );

    if (!txtBuscar) return;

    txtBuscar.addEventListener(
        'input',
        filtrarAnosEscolares
    );

}

function filtrarAnosEscolares() {

    const texto =
        document.getElementById(
            'txtBuscarAnoEscolar'
        )
        .value
        .toLowerCase();

    const tbody =
        document.getElementById(
            'tbodyAnosEscolares'
        );

    tbody.innerHTML = '';

    const anosFiltrados =
        anosEscolaresOriginales.filter(
            ano =>
                ano.ano_escolar
                    .toLowerCase()
                    .includes(texto)
        );

    anosFiltrados.forEach(ano => {

        tbody.innerHTML += `
            <tr>

                <td>${ano.ano_escolar}</td>

                <td>
                    ${formatearFecha(
                        ano.fecha_inicio
                    )}
                </td>

                <td>
                    ${formatearFecha(
                        ano.fecha_fin
                    )}
                </td>

                <td>
                    ${
                        ano.activo
                            ? '<span class="badge bg-success">Activo</span>'
                            : '<span class="badge bg-danger">Inactivo</span>'
                    }
                </td>

                <td class="btn-acciones">

                    <button
                        class="btn btn-sm btn-warning btn-editar"
                        data-id="${ano.id_ano}">

                        <i class="bi bi-pencil-fill"></i>

                    </button>

                    <button
                        class="btn btn-sm btn-estado ${
                            ano.activo
                                ? 'btn-danger'
                                : 'btn-success'
                        }"
                        data-id="${ano.id_ano}"
                        data-activo="${ano.activo}">

                        <i class="bi ${
                            ano.activo
                                ? 'bi-x-circle-fill'
                                : 'bi-check-circle-fill'
                        }"></i>

                    </button>

                </td>

            </tr>
        `;

    });

    configurarBotonesEditarAnoEscolar();

    configurarBotonesEstadoAnoEscolar();

}