let modalDetalleOrdenanza = null;
let modalDuplicarEstructura = null;
let detalleOrdenanzaCurricular = [];
let detalleOrdenanzaEditando = null;

async function inicializarDetalleOrdenanzaCurricular() {

    modalDetalleOrdenanza =
        new bootstrap.Modal(
            document.getElementById(
                'modalDetalleOrdenanza'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
    );

    modalDuplicarEstructura =
        new bootstrap.Modal(
            document.getElementById(
                'modalDuplicarEstructura'
            )
    );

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

    document
        .getElementById(
            'btnNuevoDetalleOrdenanza'
        )
        .addEventListener(
            'click',
            abrirNuevoDetalleOrdenanza
        );

    document
        .getElementById(
            'btnGuardarDetalleOrdenanza'
        )
        .addEventListener(
            'click',
            guardarDetalleOrdenanzaCurricular
        );
    
    document
        .getElementById(
            'btnDuplicarEstructura'
        )
        .addEventListener(
            'click',
            abrirDuplicarEstructura
        );

    document
        .getElementById(
            'btnConfirmarDuplicacion'
        )
        .addEventListener(
            'click',
            duplicarEstructuraCurricular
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

    let totalHoras = 0;

    detalleOrdenanzaCurricular.forEach(
        item => {

            totalHoras += Number(item.horas_semanales || 0);
            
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
                                class="btn btn-sm btn-outline-primary btnEditarDetalleOrdenanza"
                                data-id="${item.id_detalle}"
                                title="Editar">

                                <i class="bi bi-pencil-fill"></i>

                            </button>

                            <button
                                class="btn btn-sm btn-danger btnEliminarDetalleOrdenanza"
                                data-id="${item.id_detalle}"
                                title="Eliminar">

                                <i class="bi bi-trash-fill"></i>

                            </button>

                                ${
                                detalleOrdenanzaCurricular.indexOf(item) > 0
                                ? `
                            <button
                                class="btn btn-sm btn-outline-success btnSubirDetalleOrdenanza"
                                data-id="${item.id_detalle}"
                                title="Mover arriba">

                                <i class="bi bi-chevron-up"></i>

                            </button>
                                        `
                                        : ''
                                }

                                ${
                                detalleOrdenanzaCurricular.indexOf(item) <
                                detalleOrdenanzaCurricular.length - 1
                                ? `
                            <button
                                class="btn btn-sm btn-outline-primary btnBajarDetalleOrdenanza"
                                data-id="${item.id_detalle}"
                                title="Mover abajo">

                                <i class="bi bi-chevron-down"></i>

                            </button>
                            `
                            : ''
                            }

                        </td>

                </tr>
            `;

    });

    document.getElementById(
        'lblTotalHorasSemanales'
    ).textContent =
        Number(totalHoras);

    document
    .querySelectorAll(
        '.btnEditarDetalleOrdenanza'
    )
    .forEach(boton => {

        boton.addEventListener(
            'click',
            abrirEditarDetalleOrdenanza
        );

    });

    document
    .querySelectorAll(
        '.btnEliminarDetalleOrdenanza'
    )
    .forEach(boton => {

        boton.addEventListener(
            'click',
            eliminarDetalleOrdenanzaCurricular
        );

    });

    document
    .querySelectorAll(
        '.btnSubirDetalleOrdenanza'
    )
    .forEach(boton => {

        boton.addEventListener(
            'click',
            subirDetalleOrdenanza
        );

    });

document
    .querySelectorAll(
        '.btnBajarDetalleOrdenanza'
    )
    .forEach(boton => {

        boton.addEventListener(
            'click',
            bajarDetalleOrdenanza
        );

    });

    

}

function abrirNuevoDetalleOrdenanza() {

    detalleOrdenanzaEditando = null;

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
            'Debe seleccionar Ordenanza, Modalidad, Título y Grado.'
        );

        return;

    }

    document.getElementById(
        'cmbComponenteCurricular'
    ).value = '';

    document.getElementById(
        'txtHorasSemanales'
    ).value = '';

    document.getElementById(
        'txtOrdenPresentacion'
    ).value =
        detalleOrdenanzaCurricular.length + 1;

    document.getElementById(
        'tituloModalDetalleOrdenanza'
    ).textContent =
        'Agregar Componente';

    cargarComboComponentesCurriculares();
   
    modalDetalleOrdenanza.show();

}

async function cargarComboComponentesCurriculares() {

    try {

        const componentes =
            await obtenerComponentesCurricularesActivos();

        const combo =
            document.getElementById(
                'cmbComponenteCurricular'
            );

        combo.innerHTML = `
            <option value="">
                Seleccione...
            </option>
        `;

        componentes.forEach(
            componente => {

                combo.innerHTML += `
                    <option
                        value="${componente.id_componente}">
                        ${componente.componente}
                    </option>
                `;

            }
        );

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando componentes.'
        );

    }

}

async function guardarDetalleOrdenanzaCurricular() {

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

        const idComponente =
            document.getElementById(
                'cmbComponenteCurricular'
            ).value;

        const horasSemanales =
            document.getElementById(
                'txtHorasSemanales'
            ).value;

        const ordenPresentacion =
            document.getElementById(
                'txtOrdenPresentacion'
            ).value;

        if (!idComponente) {

            mensajeError(
                'Debe seleccionar un componente.'
            );

            return;

        }

        if (!horasSemanales) {

            mensajeError(
                'Debe indicar las horas semanales.'
            );

            return;

        }

        if (!ordenPresentacion) {

            mensajeError(
                'Debe indicar el orden de presentación.'
            );

            return;

        }

        const datos = {

            id_ordenanza:
                Number(idOrdenanza),

            id_modalidad:
                Number(idModalidad),

            id_titulo:
                Number(idTitulo),

            id_grado:
                Number(idGrado),

            id_componente:
                Number(idComponente),

            horas_semanales:
                Number(horasSemanales),

            orden_presentacion:
                Number(ordenPresentacion),

            activo: true

        };

        if (detalleOrdenanzaEditando) {

            await actualizarDetalleOrdenanzaCurricularBD(
                detalleOrdenanzaEditando.id_detalle,
                datos
            );

            mensajeExito(
                'Componente actualizado correctamente.'
            );

            } else {

            await guardarDetalleOrdenanzaCurricularBD(
                datos
            );

            mensajeExito(
                'Componente agregado correctamente.'
            );

        }

        mensajeExito(
            'Componente agregado correctamente.'
        );

        modalDetalleOrdenanza.hide();

        await buscarDetalleOrdenanzaCurricular();

        } catch (error) {

        console.error(error);

        if (
            error.message?.includes(
                'uq_detalle_ordenanza_curricular'
            )
        ) {

            mensajeError(
                'Ese componente ya existe para esa estructura curricular.'
            );

            return;

        }

        mensajeError(
            'Error al guardar el componente.'
        );

    }

}

function abrirDuplicarEstructura() {

    if (detalleOrdenanzaCurricular.length === 0) {

        mensajeError(
            'Debe cargar la estructura curricular con el botón Buscar antes de duplicarla.'
        );

        return;

    }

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
            'Debe seleccionar Ordenanza, Modalidad, Título y Grado.'
        );

        return;

    }

    cargarComboGradoDestino(
        idGrado
    );

    modalDuplicarEstructura.show();

}

async function cargarComboGradoDestino(
    idGradoActual
) {

    const combo =
        document.getElementById(
            'cmbGradoDestino'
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
                grado.activo &&
                Number(
                    grado.id_grado
                ) !== Number(
                    idGradoActual
                )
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

async function duplicarEstructuraCurricular() {

    try {

        if (
            detalleOrdenanzaCurricular.length === 0
         ) {

            mensajeError(
                'Debe cargar la estructura curricular con el botón Buscar antes de duplicarla.'
            );

            return;

        }

        const gradoDestino =
            document.getElementById(
                'cmbGradoDestino'
            ).value;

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

        if (!gradoDestino) {

            mensajeError(
                'Debe seleccionar un grado destino.'
            );

            return;

        }

        const existeDestino =
            await existeDetalleOrdenanzaCurricular(
                idOrdenanza,
                idModalidad,
                idTitulo,
                gradoDestino
            );

        if (existeDestino) {

            mensajeError(
                'El grado destino ya posee una estructura curricular cargada.'
            );

            return;

        }

        if (
            detalleOrdenanzaCurricular.length === 0
        ) {

            mensajeError(
                'No existen componentes para duplicar.'
            );

            return;

        }

        const registros = [];

        detalleOrdenanzaCurricular.forEach(
            item => {

                registros.push({

                    id_ordenanza:
                        item.id_ordenanza,

                    id_modalidad:
                        item.id_modalidad,

                    id_titulo:
                        item.id_titulo,

                    id_grado:
                        Number(
                            gradoDestino
                        ),

                    id_componente:
                        item.id_componente,

                    horas_semanales:
                        item.horas_semanales,

                    orden_presentacion:
                        item.orden_presentacion,

                    activo:
                        item.activo

                });

            }
        );

        await duplicarDetalleOrdenanzaCurricular(
            registros
        );

        mensajeExito(
            'Estructura duplicada correctamente.'
        );

        modalDuplicarEstructura.hide();

    } catch (error) {

        console.error(error);

        mensajeError(
            'El grado destino ya posee componentes cargados.'
        );

    }

}

async function abrirEditarDetalleOrdenanza() {

    const id =
        Number(
            this.dataset.id
        );

    const detalle =
        detalleOrdenanzaCurricular.find(
            item =>
                item.id_detalle === id
        );

    if (!detalle) {
        return;
    }

    detalleOrdenanzaEditando =
        detalle;

    document.getElementById(
        'tituloModalDetalleOrdenanza'
    ).textContent =
        'Editar Componente';

    await cargarComboComponentesCurriculares();

    document.getElementById(
        'cmbComponenteCurricular'
    ).value =
        detalle.id_componente;

    document.getElementById(
        'txtHorasSemanales'
    ).value =
        detalle.horas_semanales;

    document.getElementById(
        'txtOrdenPresentacion'
    ).value =
        detalle.orden_presentacion;

    modalDetalleOrdenanza.show();

}

async function eliminarDetalleOrdenanzaCurricular() {

    const id =
        Number(
            this.dataset.id
        );

    const resultado =
        await Swal.fire({

            title:
                '¿Desea eliminar este componente?',

            text:
                'Esta acción no se puede deshacer.',

            icon:
                'warning',

            showCancelButton:
                true,

            confirmButtonText:
                'Sí',

            cancelButtonText:
                'No'

        });

    if (!resultado.isConfirmed) {
        return;
    }

    try {

        await eliminarDetalleOrdenanzaCurricularBD(
            id
        );

        mensajeExito(
            'Componente eliminado correctamente.'
        );

        await buscarDetalleOrdenanzaCurricular();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error eliminando componente.'
        );

    }

}

async function subirDetalleOrdenanza() {

    const id =
        Number(
            this.dataset.id
        );

    const indice =
        detalleOrdenanzaCurricular.findIndex(
            item =>
                item.id_detalle === id
        );

    if (indice <= 0) {
        return;
    }

    const actual =
        detalleOrdenanzaCurricular[indice];

    const anterior =
        detalleOrdenanzaCurricular[indice - 1];

    try {

        await actualizarOrdenDetalleOrdenanza(
            actual.id_detalle,
            anterior.orden_presentacion
        );

        await actualizarOrdenDetalleOrdenanza(
            anterior.id_detalle,
            actual.orden_presentacion
        );

        await buscarDetalleOrdenanzaCurricular();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error actualizando el orden.'
        );

    }

}

async function bajarDetalleOrdenanza() {

    const id =
        Number(
            this.dataset.id
        );

    const indice =
        detalleOrdenanzaCurricular.findIndex(
            item =>
                item.id_detalle === id
        );

    if (
        indice === -1 ||
        indice ===
        detalleOrdenanzaCurricular.length - 1
    ) {
        return;
    }

    const actual =
        detalleOrdenanzaCurricular[indice];

    const siguiente =
        detalleOrdenanzaCurricular[indice + 1];

    try {

        await actualizarOrdenDetalleOrdenanza(
            actual.id_detalle,
            siguiente.orden_presentacion
        );

        await actualizarOrdenDetalleOrdenanza(
            siguiente.id_detalle,
            actual.orden_presentacion
        );

        await buscarDetalleOrdenanzaCurricular();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error actualizando el orden.'
        );

    }

}
