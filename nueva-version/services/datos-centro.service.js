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

