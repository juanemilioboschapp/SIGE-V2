async function obtenerCentros() {

    const { data, error } =
        await supabaseClient
            .from(
                'datos_centro_tabla'
            )
            .select('*')
            .order(
               'nombre_centro'
            );
    if (error) {
        throw er*or;
    }

    return data;

}

async function guardarCentroBD(
    datos
) {

    const { data, error } =
        await supabaseClient
            .from(
                'datos_centro_tabla'
            )
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function actualizarCentroBD(
    idCentro,
    datos
) {

    const { data, error } =
        await supabaseClient
            .from(
                'datos_centro_tabla'
            )
            .update(datos)
            .eq(
                'id_centro',
                idCentro
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function cargarCentroSidebar() {

    try {

        const centros = await obtenerCentros();

        if (!centros || centros.length === 0) {
            return;
        }

        const centro = centros[0];

        const logoSidebar =
            document.getElementById('logoSidebar');

        const nombreCentroSidebar =
            document.getElementById('nombreCentroSidebar');

        if (nombreCentroSidebar) {

            nombreCentroSidebar.textContent =
                centro.nombre_centro || 'SIGE V2';

        }

        if (
            logoSidebar &&
            centro.logo_centro_url
        ) {

            logoSidebar.src =
                centro.logo_centro_url;

        }

    } catch (error) {

        console.error(
            'Error cargando centro:',
            error
        );

    }

}

