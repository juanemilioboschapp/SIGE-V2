let estructuraCurricular = [];

async function inicializarEstructuraCurricular() {

    await cargarModalidadesEstructura();

    await cargarGradosEstructura();

    configurarEventosEstructura();

}

function configurarEventosEstructura() {

    document
        .getElementById(
            'cmbModalidadEstructura'
        )
        .addEventListener(
            'change',
            cargarTitulosEstructura
        );

    document
        .getElementById(
            'btnConsultarEstructura'
        )
        .addEventListener(
            'click',
            consultarEstructuraCurricular
        );

}

async function cargarModalidadesEstructura() {

    const combo =
        document.getElementById(
            'cmbModalidadEstructura'
        );

    combo.innerHTML = `
        <option value="">
            Seleccione...
        </option>
    `;

    const modalidades =
        (await obtenerModalidades())
        .filter(
            modalidad =>
                modalidad.activo
        );

    modalidades.forEach(
        modalidad => {

            combo.innerHTML += `
                <option
                    value="${modalidad.id_modalidad}">
                    ${modalidad.modalidad}
                </option>
            `;

        }
    );

}

async function cargarGradosEstructura() {

    const combo =
        document.getElementById(
            'cmbGradoEstructura'
        );

    combo.innerHTML = `
        <option value="">
            Seleccione...
        </option>
    `;

    const grados =
        (await obtenerGrados())
        .filter(
            grado =>
                grado.activo
        );

    grados.forEach(
        grado => {

            combo.innerHTML += `
                <option
                    value="${grado.id_grado}">
                    ${grado.grado}
                </option>
            `;

        }
    );

}

async function cargarTitulosEstructura() {

    const idModalidad =
        document.getElementById(
            'cmbModalidadEstructura'
        ).value;

    const combo =
        document.getElementById(
            'cmbTituloEstructura'
        );

    combo.innerHTML = `
        <option value="">
            Seleccione...
        </option>
    `;

    if (!idModalidad) {
        return;
    }

    const titulos =
        await obtenerTitulosPorModalidad(
            idModalidad
        );

    titulos.forEach(
        titulo => {

            combo.innerHTML += `
                <option
                    value="${titulo.id_titulo}">
                    ${titulo.titulo}
                </option>
            `;

        }
    );

}

async function consultarEstructuraCurricular() {

    try {

        const idModalidad =
            document.getElementById(
                'cmbModalidadEstructura'
            ).value;

        const idTitulo =
            document.getElementById(
                'cmbTituloEstructura'
            ).value;

        const idGrado =
            document.getElementById(
                'cmbGradoEstructura'
            ).value;

        if (
            !idModalidad ||
            !idTitulo ||
            !idGrado
        ) {

            mensajeError(
                'Debe seleccionar Modalidad, Título y Grado.'
            );

            return;

        }

        estructuraCurricular =
            await obtenerEstructuraCurricular(
                idModalidad,
                idTitulo,
                idGrado
            );

        mostrarEstructuraCurricular();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando estructura curricular.'
        );

    }

}

function mostrarEstructuraCurricular() {

    const tbody =
        document.getElementById(
            'tbodyEstructuraCurricular'
        );

    tbody.innerHTML = '';

    let totalGeneral = 0;

    let ordenanzaActual = '';

    let subtotalOrdenanza = 0;

    estructuraCurricular.forEach(
        (item, indice) => {

            const ordenanza =
                item.ordenanzas_tabla?.ordenanza || '';

            if (
                ordenanza !== ordenanzaActual
            ) {

                if (ordenanzaActual !== '') {

                    tbody.innerHTML += `
                        <tr class="table-secondary">

                            <td colspan="3">

                                <strong>
                                    Subtotal ${ordenanzaActual}
                                </strong>

                            </td>

                            <td>

                                <strong>
                                    ${subtotalOrdenanza}
                                </strong>

                            </td>

                        </tr>
                    `;

                    subtotalOrdenanza = 0;

                }

                tbody.innerHTML += `
                    <tr class="table-primary">

                        <td colspan="4">

                            <strong>
                                ORDENANZA:
                                ${ordenanza}
                            </strong>

                        </td>

                    </tr>
                `;

                ordenanzaActual =
                    ordenanza;

            }

            subtotalOrdenanza +=
                Number(
                    item.horas_semanales || 0
                );

            totalGeneral +=
                Number(
                    item.horas_semanales || 0
                );

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${item.componentes_curriculares_tabla?.componente || ''}
                    </td>

                    <td>
                        ${item.componentes_curriculares_tabla?.tipo_componente || ''}
                    </td>

                    <td>
                        ${item.horas_semanales}
                    </td>

                </tr>
            `;

            if (
                indice ===
                estructuraCurricular.length - 1
            ) {

                tbody.innerHTML += `
                    <tr class="table-secondary">

                        <td colspan="2">

                            <strong>
                                Total Horas Semanales Ordenanza ${ordenanzaActual}
                            </strong>

                        </td>

                        <td>

                            <strong>
                                ${subtotalOrdenanza}
                            </strong>

                        </td>

                    </tr>
                `;

            }

        }
    );

    document.getElementById(
        'lblTotalHorasEstructura'
    ).textContent =
        totalGeneral;

}

