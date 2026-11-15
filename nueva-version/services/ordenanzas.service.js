async function obtenerOrdenanzas() {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .select(`
                *,
                tipos_ordenanza_tabla (
                    tipo_ordenanza
                )
            `)
            .order('ordenanza');

    if (error) {
        throw error;
    }

    return data;

}

async function guardarOrdenanzaBD(datos) {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function actualizarOrdenanza(
    id,
    datos
) {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .update(datos)
            .eq(
                'id_ordenanza',
                id
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function cambiarEstadoOrdenanza(
    id,
    activo
) {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .update({
                activo
            })
            .eq(
                'id_ordenanza',
                id
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}