async function obtenerAsignaturas() {

    const { data, error } =
        await supabaseClient
            .from('asignaturas_tabla')
            .select('*')
            .order('asignatura');

    if (error) {
        throw error;
    }

    return data;
}

async function guardarAsignaturaBD(datos) {

    const { data, error } =
        await supabaseClient
            .from('asignaturas_tabla')
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;
}

async function actualizarAsignatura(id, datos) {

    const { data, error } =
        await supabaseClient
            .from('asignaturas_tabla')
            .update(datos)
            .eq('id_asignatura', id)
            .select();

    if (error) {
        throw error;
    }

    return data;
}

async function cambiarEstadoAsignatura(
    id,
    activo
) {

    const { data, error } =
        await supabaseClient
            .from('asignaturas_tabla')
            .update({
                activo
            })
            .eq(
                'id_asignatura',
                id
            )
            .select();

    if (error) {
        throw error;
    }

    return data;
}