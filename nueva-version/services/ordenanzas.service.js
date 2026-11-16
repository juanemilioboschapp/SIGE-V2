async function obtenerOrdenanzas() {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .select(`
                *,
                ordenanzas_tipos_tabla (
                    id_tipo_ordenanza,
                    tipos_ordenanza_tabla (
                        tipo_ordenanza
                    )
                )
            `)
            .order('ordenanza');

    if (error) {
        throw error;
    }

    return data;

}

async function guardarOrdenanzaBD(datos, tiposSeleccionados) {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    const idOrdenanza =
        data[0].id_ordenanza;

    const relaciones =
        tiposSeleccionados.map(
            idTipo => ({
                id_ordenanza: idOrdenanza,
                id_tipo_ordenanza: idTipo
            })
        );

    const { error: errorTipos } =
        await supabaseClient
            .from('ordenanzas_tipos_tabla')
            .insert(relaciones);

    if (errorTipos) {
        throw errorTipos;
    }

    return data;

}

async function actualizarOrdenanza(id, datos, tiposSeleccionados) {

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

    const { error: errorDelete } =
        await supabaseClient
            .from('ordenanzas_tipos_tabla')
            .delete()
            .eq(
                'id_ordenanza',
                id
            );

    if (errorDelete) {
        throw errorDelete;
    }

    const relaciones =
        tiposSeleccionados.map(
            idTipo => ({
                id_ordenanza: id,
                id_tipo_ordenanza: idTipo
            })
        );

    const { error: errorInsert } =
        await supabaseClient
            .from('ordenanzas_tipos_tabla')
            .insert(relaciones);

    if (errorInsert) {
        throw errorInsert;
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