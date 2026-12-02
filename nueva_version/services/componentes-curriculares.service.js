async function obtenerComponentesCurriculares() {

    const { data, error } =
        await supabaseClient
            .from('componentes_curriculares_tabla')
            .select('*')
            .order('componente');

    if (error) {
        throw error;
    }

    return data;
}

async function guardarComponenteBD(datos) {

    const { data, error } =
        await supabaseClient
            .from('componentes_curriculares_tabla')
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;
}


async function actualizarComponente(id, datos) {

    const { data, error } =
        await supabaseClient
            .from('componentes_curriculares_tabla')
            .update(datos)
            .eq('id_componente', id)
            .select();

    if (error) {
        throw error;
    }

    return data;
}

async function cambiarEstadoComponente(
    id,
    activo
) {

    const { data, error } =
        await supabaseClient
            .from('componentes_curriculares_tabla')
            .update({
                activo
            })
            .eq(
                'id_componente',
                id
            )
            .select();

    if (error) {
        throw error;
    }

    return data;
}