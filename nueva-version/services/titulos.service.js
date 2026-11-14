async function obtenerTitulos() {

    const { data, error } =
        await supabaseClient
            .from('titulo_tabla')
            .select(`
                *,
                modalidades_tabla (
                    modalidad
                )
            `)
            .order('titulo');

    if (error) {
        throw error;
    }

    return data;
}

async function guardarTituloBD(datos) {

    const { data, error } =
        await supabaseClient
            .from('titulo_tabla')
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;
}

async function actualizarTitulo(
    id,
    datos
) {

    const { data, error } =
        await supabaseClient
            .from('titulo_tabla')
            .update(datos)
            .eq('id_titulo', id)
            .select();

    if (error) {
        throw error;
    }

    return data;
}

async function cambiarEstadoTitulo(
    id,
    activo
) {

    const { data, error } =
        await supabaseClient
            .from('titulo_tabla')
            .update({
                activo
            })
            .eq('id_titulo', id)
            .select();

    if (error) {
        throw error;
    }

    return data;
}