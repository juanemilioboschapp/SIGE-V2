let detalleOrdenanzaCurricular = [];

async function inicializarDetalleOrdenanzaCurricular() {

    await cargarComboOrdenanzasCurriculares();

    await cargarComboModalidadesCurriculares();

    await cargarComboGradosCurriculares();

    configurarEventosDetalleOrdenanzaCurricular();

}

function configurarEventosDetalleOrdenanzaCurricular() {

    document
        .getElementById(
            'cmbModalidadCurricular'
        )
        .addEventListener(
            'change',
            cargarTitulosPorModalidad
        );
    
    document
        .getElementById(
            'btnBuscarDetalleOrdenanza'
        )
        .addEventListener(
            'click',
            buscarDetalleOrdenanzaCurricular
        );

}

async function cargarComboOrdenanzasCurriculares() {

    try {

        const ordenanzas =
            await obtenerOrdenanzasCurriculares();

        const combo =
            document.getElementById(
                'cmbOrdenanzaCurricular'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

        ordenanzas.forEach(
            ordenanza => {

                combo.innerHTML += `
                    <option
                        value="${ordenanza.id_ordenanza}">
                        ${ordenanza.ordenanza}
                    </option>
                `;

            }
        );

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando ordenanzas.'
        );

    }

}

async function cargarComboModalidadesCurriculares() {

    try {

        const modalidades =
        (await obtenerModalidades())
        .filter(
            modalidad =>
                modalidad.activo === true
        );

        const combo =
            document.getElementById(
                'cmbModalidadCurricular'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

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

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando modalidades.'
        );

    }

}

async function cargarComboGradosCurriculares() {

    try {

        const grados =
            (await obtenerGrados())
            .filter(
                grado =>
                    grado.activo === true
            );

        const combo =
            document.getElementById(
                'cmbGradoCurricular'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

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

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando grados.'
        );

    }

}

async function cargarTitulosPorModalidad() {

    try {

        const idModalidad =
            document.getElementById(
                'cmbModalidadCurricular'
            ).value;

        const combo =
            document.getElementById(
                'cmbTituloCurricular'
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

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando títulos.'
        );

    }

}

async function buscarDetalleOrdenanzaCurricular() {

    try {

        const idOrdenanza =
            document.getElementById(
                'cmbOrdenanzaCurricular'
            ).value;

        const idModalidad =
            document.getElementById(
                'cmbModalidadCurricular'
            ).value;

        const idTitulo =
            document.getElementById(
                'cmbTituloCurricular'
            ).value;

        const idGrado =
            document.getElementById(
                'cmbGradoCurricular'
            ).value;

        if (
            !idOrdenanza ||
            !idModalidad ||
            !idTitulo ||
            !idGrado
        ) {

            mensajeError(
                'Debe seleccionar todos los filtros.'
            );

            return;

        }

        detalleOrdenanzaCurricular =
            await obtenerDetalleOrdenanzaCurricular(
                idOrdenanza,
                idModalidad,
                idTitulo,
                idGrado
            );

        mostrarDetalleOrdenanzaCurricular();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando el detalle curricular.'
        );

    }

}

function mostrarDetalleOrdenanzaCurricular() {

    const tbody =
        document.getElementById(
            'tbodyDetalleOrdenanzaCurricular'
        );

    tbody.innerHTML = '';

    detalleOrdenanzaCurricular.forEach(
        item => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${item.orden_presentacion}
                    </td>

                    <td>
                        ${item.componentes_curriculares_tabla?.componente || ''}
                    </td>

                    <td>
                        ${item.componentes_curriculares_tabla?.tipo_componente || ''}
                    </td>

                    <td>
                        ${item.horas_semanales}
                    </td>

                    <td>
                        ${
                            item.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-warning">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                    </td>

                </tr>
            `;

        });

}



