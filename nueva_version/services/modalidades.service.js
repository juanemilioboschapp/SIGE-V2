async function obtenerModalidades() {

    const { data, error } =
        await supabaseClient
            .from('modalidades_tabla')
            .select('*')
            .order('modalidad');

    if (error) {

        console.error(error);
        return [];
    }

    return data;
}

async function guardarModalidad(
    modalidad
) {

    const { error } =
        await supabaseClient
            .from('modalidades_tabla')
            .insert([
                {
                    modalidad: modalidad,
                    activo: true
                }
            ]);

    if (error) {

        console.error(error);
        throw error;

    }

}

async function existeModalidad(
    modalidad
) {

    const { data } =
        await supabaseClient
            .from('modalidades_tabla')
            .select('id_modalidad')
            .ilike('modalidad', modalidad)
            .limit(1);

    return data.length > 0;

}

async function actualizarModalidad(
    id,
    modalidad
) {

    const { error } =
        await supabaseClient
            .from('modalidades_tabla')
            .update({
                modalidad: modalidad
            })
            .eq(
                'id_modalidad',
                id
            );

    if (error) {

        console.error(error);
        throw error;

    }

}

async function existeModalidadDuplicada(
    modalidad,
    idModalidad
) {

    const { data } =
        await supabaseClient
            .from('modalidades_tabla')
            .select('id_modalidad')
            .ilike(
                'modalidad',
                modalidad
            );

    return data.some(
        item =>
            item.id_modalidad !== idModalidad
    );

}

async function cambiarEstadoModalidad(
    id,
    activo
) {

    const { error } =
        await supabaseClient
            .from('modalidades_tabla')
            .update({
                activo: activo
            })
            .eq(
                'id_modalidad',
                id
            );

    if (error) {

        console.error(error);

        throw error;

    }

}