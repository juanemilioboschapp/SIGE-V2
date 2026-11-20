let modalDatosCentro = null;
let centros = [];
let centroEditando = null;

async function inicializarDatosCentro() {

    modalDatosCentro =
        new bootstrap.Modal(
            document.getElementById(
                'modalDatosCentro'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    configurarEventosDatosCentro();
    await cargarCentros();

}

async function cargarCentros() {

    try {

        centros = await obtenerCentros();

        mostrarCentros();

        if (centros.length > 0) {

            actualizarSidebarCentro(
                centros[0]
            );

        }

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error cargando los centros.'
        );

    }

}

function actualizarSidebarCentro(centro) {

    const logoSidebar =
        document.getElementById(
            'logoSidebar'
        );

    const nombreCentroSidebar =
        document.getElementById(
            'nombreCentroSidebar'
        );

    if (nombreCentroSidebar) {

        nombreCentroSidebar.textContent =
            centro.nombre_centro ||
            'SIGE V2';

    }

    if (
        logoSidebar &&
        centro.logo_centro_url
    ) {

        logoSidebar.src =
            centro.logo_centro_url;

    }

}

function mostrarCentros() {

    const tbody =
        document.getElementById(
            'tbodyDatosCentro'
        );

    tbody.innerHTML = '';

    centros.forEach(
        centro => {

            tbody.innerHTML += `
                <tr>

                    <td>
                        ${centro.codigo_centro}
                    </td>

                    <td>
                        ${centro.nombre_centro}
                    </td>

                    <td>
                        ${centro.regional}
                    </td>

                    <td>
                        ${centro.distrito}
                    </td>

                    <td>
                        ${centro.director || ''}
                    </td>

                    <td>
                        ${
                            centro.activo
                                ? '<span class="badge bg-success">Activo</span>'
                                : '<span class="badge bg-danger">Inactivo</span>'
                        }
                    </td>

                    <td>

                        <button
                            class="btn btn-sm btn-outline-primary btnEditarCentro"
                            data-id="${centro.id_centro}"
                            title="Editar">

                            <i class="bi bi-pencil-fill"></i>

                        </button>

                    </td>

                </tr>
            `;

        }
    );

    document
    .querySelectorAll(
        '.btnEditarCentro'
    )
    .forEach(boton => {

        boton.addEventListener(
            'click',
            editarCentro
        );

    });

}

function editarCentro() {

    const idCentro =
        Number(
            this.dataset.id
        );

    const centro =
        centros.find(
            item =>
                item.id_centro ===
                idCentro
        );

    if (!centro) {
        return;
    }

    centroEditando =
        centro;

    document.getElementById(
        'tituloModalCentro'
    ).textContent =
        'Editar Centro';

    cargarDatosCentroEnFormulario(
        centro
    );

    modalDatosCentro.show();

}

function cargarDatosCentroEnFormulario(centro) {

    document.getElementById(
        'txtNombreCentro'
    ).value =
        centro.nombre_centro || '';

    document.getElementById(
        'txtCodigoCentro'
    ).value =
        centro.codigo_centro || '';

    document.getElementById(
        'txtRegional'
    ).value =
        centro.regional || '';

    document.getElementById(
        'txtDistrito'
    ).value =
        centro.distrito || '';

    document.getElementById(
        'txtProvincia'
    ).value =
        centro.provincia || '';

    document.getElementById(
        'txtMunicipio'
    ).value =
        centro.municipio || '';

    document.getElementById(
        'txtDireccion'
    ).value =
        centro.direccion || '';

    document.getElementById(
        'txtTelefono'
    ).value =
        centro.telefono || '';

    document.getElementById(
        'txtCorreo'
    ).value =
        centro.correo || '';

    document.getElementById(
        'txtEslogan'
    ).value =
        centro.eslogan || '';

    document.getElementById(
        'txtDirector'
    ).value =
        centro.director || '';

    document.getElementById(
        'txtCoordinadorRegistro'
    ).value =
        centro.coordinador_registro_secretario_docente || '';

    document.getElementById(
        'txtDirectorDistrital'
    ).value =
        centro.director_distrital || '';

    document.getElementById(
        'txtTecnicoAcreditacion'
    ).value =
        centro.tecnico_acreditacion_titulacion_estudios || '';

    if (centro.logo_minerd_url) {

    document.getElementById(
        'previewLogoMinerd'
    ).src =
        centro.logo_minerd_url;

    document.getElementById(
        'previewLogoMinerd'
    ).style.display =
        'block';

    document.getElementById(
        'textoLogoMinerd'
    ).style.display =
        'none';

    } else {

        document.getElementById(
            'previewLogoMinerd'
        ).style.display =
            'none';

        document.getElementById(
            'textoLogoMinerd'
        ).style.display =
            'block';
    }

    if (centro.logo_centro_url) {

        document.getElementById(
            'previewLogoCentro'
        ).src =
            centro.logo_centro_url;

        document.getElementById(
            'previewLogoCentro'
        ).style.display =
            'block';

        document.getElementById(
            'textoLogoCentro'
        ).style.display =
            'none';

    } else {

        document.getElementById(
            'previewLogoCentro'
        ).style.display =
            'none';

        document.getElementById(
            'textoLogoCentro'
        ).style.display =
            'block';
    }
        
}

function configurarEventosDatosCentro() {

    document
        .getElementById(
            'btnNuevoCentro'
        )
        .addEventListener(
            'click',
            nuevoCentro
        );

    document
        .getElementById(
            'fileLogoMinerd'
        )
        .addEventListener(
            'change',
            mostrarPreviewLogoMinerd
        );

    document
        .getElementById(
            'fileLogoCentro'
        )
        .addEventListener(
            'change',
            mostrarPreviewLogoCentro
        );

    document
        .getElementById(
            'btnGuardarCentro'
        )
        .addEventListener(
            'click',
            guardarCentro
        );

}

function nuevoCentro() {

    centroEditando = null;

    document.getElementById(
        'tituloModalCentro'
    ).textContent =
        'Nuevo Centro';

    document.getElementById(
        'fileLogoMinerd'
    ).value = '';

    document.getElementById(
        'fileLogoCentro'
    ).value = '';

    document.getElementById(
        'previewLogoMinerd'
    ).src = '';

    document.getElementById(
        'previewLogoCentro'
    ).src = '';

    document.getElementById(
        'previewLogoMinerd'
    ).style.display =
        'none';

    document.getElementById(
        'previewLogoCentro'
    ).style.display =
        'none';

    document.getElementById(
        'textoLogoMinerd'
    ).style.display =
        'block';

    document.getElementById(
        'textoLogoCentro'
    ).style.display =
        'block';

    modalDatosCentro.show();

}

function mostrarPreviewLogoMinerd() {

    const archivo =
        document.getElementById(
            'fileLogoMinerd'
        ).files[0];

    if (!archivo) {
        return;
    }

    const tiposPermitidos = [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp'
    ];

    if (
        !tiposPermitidos.includes(
            archivo.type
        )
    ) {

        mensajeError(
            'Solo se permiten imágenes PNG, JPG, JPEG o WEBP.'
        );

        document.getElementById(
            'fileLogoMinerd'
        ).value = '';

        return;

    }

    if (
        archivo.size >
        2 * 1024 * 1024
    ) {

        mensajeError(
            'El logo MINERD no puede superar 2 MB.'
        );

        document.getElementById(
            'fileLogoMinerd'
        ).value = '';

        return;

    }

    const preview =
        document.getElementById(
            'previewLogoMinerd'
        );

    preview.src =
        URL.createObjectURL(
            archivo
        );

    preview.style.display =
        'block';

    document.getElementById(
        'textoLogoMinerd'
    ).style.display =
        'none';

}

function mostrarPreviewLogoCentro() {

    const archivo =
        document.getElementById(
            'fileLogoCentro'
        ).files[0];

    if (!archivo) {
        return;
    }

    const tiposPermitidos = [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp'
    ];

    if (
        !tiposPermitidos.includes(
            archivo.type
        )
    ) {

        mensajeError(
            'Solo se permiten imágenes PNG, JPG, JPEG o WEBP.'
        );

        document.getElementById(
            'fileLogoCentro'
        ).value = '';

        return;

    }

    if (
        archivo.size >
        2 * 1024 * 1024
    ) {

        mensajeError(
            'El logo del centro no puede superar 2 MB.'
        );

        document.getElementById(
            'fileLogoCentro'
        ).value = '';

        return;

    }

    const preview =
        document.getElementById(
            'previewLogoCentro'
        );

    preview.src =
        URL.createObjectURL(
            archivo
        );

    preview.style.display =
        'block';

    document.getElementById(
        'textoLogoCentro'
    ).style.display =
        'none';

}

async function guardarCentro() {

    try {

        if (
            !document.getElementById(
                'txtNombreCentro'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar el nombre del centro.'
            );

            return;

        }

        if (
            !document.getElementById(
                'txtCodigoCentro'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar el código del centro.'
            );

            return;

        }

        if (
            !document.getElementById(
                'txtRegional'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar la regional.'
            );

            return;

        }

        if (
            !document.getElementById(
                'txtDistrito'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar el distrito.'
            );

            return;

        }

        if (
            !document.getElementById(
                'txtProvincia'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar la provincia.'
            );

            return;

        }

        if (
            !document.getElementById(
                'txtMunicipio'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar el municipio.'
            );

            return;

        }

        if (
            !document.getElementById(
                'txtDireccion'
            ).value.trim()
        ) {

            mensajeError(
                'Debe indicar la dirección.'
            );

            return;

        }

        const logoMinerd =
            document.getElementById(
                'fileLogoMinerd'
            ).files[0];

        const logoCentro =
            document.getElementById(
                'fileLogoCentro'
            ).files[0];

        let logoMinerdUrl = null;

        let logoCentroUrl = null;

        if (logoMinerd) {

            logoMinerdUrl =
                await subirLogoStorage(
                    logoMinerd,
                    'minerd'
                );

        }

        if (logoCentro) {

            logoCentroUrl =
                await subirLogoStorage(
                    logoCentro,
                    'centro'
                );

        }

        const datos = {

            nombre_centro:
                document.getElementById(
                    'txtNombreCentro'
                ).value.trim(),

            codigo_centro:
                document.getElementById(
                    'txtCodigoCentro'
                ).value.trim(),

            regional:
                document.getElementById(
                    'txtRegional'
                ).value.trim(),

            distrito:
                document.getElementById(
                    'txtDistrito'
                ).value.trim(),

            provincia:
                document.getElementById(
                    'txtProvincia'
                ).value.trim(),

            municipio:
                document.getElementById(
                    'txtMunicipio'
                ).value.trim(),

            direccion:
                document.getElementById(
                    'txtDireccion'
                ).value.trim(),

            telefono:
                document.getElementById(
                    'txtTelefono'
                ).value.trim(),

            correo:
                document.getElementById(
                    'txtCorreo'
                ).value.trim(),

            director:
                document.getElementById(
                    'txtDirector'
                ).value.trim(),

            coordinador_registro_secretario_docente:
                document.getElementById(
                    'txtCoordinadorRegistro'
                ).value.trim(),

            director_distrital:
                document.getElementById(
                    'txtDirectorDistrital'
                ).value.trim(),

            tecnico_acreditacion_titulacion_estudios:
                document.getElementById(
                    'txtTecnicoAcreditacion'
                ).value.trim(),

            eslogan:
                document.getElementById(
                    'txtEslogan'
                ).value.trim()

        };

        if (logoMinerdUrl) {

            datos.logo_minerd_url =
                logoMinerdUrl;

        }

        if (logoCentroUrl) {

            datos.logo_centro_url =
                logoCentroUrl;

        }

        if (centroEditando) {

            await actualizarCentroBD(
                centroEditando.id_centro,
                datos
            );

            mensajeExito(
                'Centro actualizado correctamente.'
            );

        } else {

            await guardarCentroBD(
                datos
            );

            mensajeExito(
                'Centro guardado correctamente.'
            );

        }

        await cargarCentros();

        modalDatosCentro.hide();

    } catch (error) {

        console.error(error);

        mensajeError(
            'Error guardando los datos del centro.'
        );

    }

}

async function subirLogoStorage(archivo, carpeta) {

    if (!archivo) {
        return null;
    }

    const extension =
        archivo.name
        .split('.')
        .pop();

    const nombreArchivo =
        `${carpeta}-${Date.now()}.${extension}`;

    const ruta =
        `${carpeta}/${nombreArchivo}`;

    const { error } =
        await supabaseClient
            .storage
            .from(
                'logos-institucionales'
            )
            .upload(
                ruta,
                archivo,
                {
                    upsert: true
                }
            );

    if (error) {
        throw error;
    }

    const {
        data
    } =
        supabaseClient
            .storage
            .from(
                'logos-institucionales'
            )
            .getPublicUrl(
                ruta
            );

    return data.publicUrl;

}