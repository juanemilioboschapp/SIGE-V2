async function obtenerTiposOrdenanza() {

    const { data, error } =
        await supabaseClient
            .from('tipos_ordenanza_tabla')
            .select('*')
            .order('tipo_ordenanza');

    if (error) {
        throw error;
    }

    return data;

}

async function guardarTipoOrdenanzaBD(
    datos
) {

    const { data, error } =
        await supabaseClient
            .from('tipos_ordenanza_tabla')
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function actualizarTipoOrdenanza(
    id,
    datos
) {

    const { data, error } =
        await supabaseClient
            .from('tipos_ordenanza_tabla')
            .update(datos)
            .eq(
                'id_tipo_ordenanza',
                id
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function cambiarEstadoTipoOrdenanza(
    id,
    activo
) {

    const { data, error } =
        await supabaseClient
            .from('tipos_ordenanza_tabla')
            .update({
                activo
            })
            .eq(
                'id_tipo_ordenanza',
                id
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function obtenerTiposOrdenanzaActivos() {

    const { data, error } =
        await supabaseClient
            .from('tipos_ordenanza_tabla')
            .select('*')
            .eq('activo', true)
            .order('tipo_ordenanza');

    if (error) {
        throw error;
    }

    return data;

}