async function obtenerGrados() {

    const { data, error } =
        await supabaseClient
            .from('grados_tabla')
            .select('*')
            .order('grado');

    if (error) {

        console.error(error);
        return [];

    }

    return data;

}

async function guardarGrado(grado) {

    const { error } =
        await supabaseClient
            .from('grados_tabla')
            .insert([
                {
                    grado: grado,
                    activo: true
                }
            ]);

    if (error) {

        console.error(error);
        throw error;

    }

}

async function existeGrado(grado) {

    const { data } =
        await supabaseClient
            .from('grados_tabla')
            .select('id_grado')
            .ilike('grado', grado)
            .limit(1);

    return data.length > 0;

}

async function actualizarGrado(id, grado) {

    const { error } =
        await supabaseClient
            .from('grados_tabla')
            .update({
                grado: grado
            })
            .eq(
                'id_grado',
                id
            );

    if (error) {

        console.error(error);
        throw error;

    }

}

async function existeGradoDuplicado(
    grado,
    idGrado
) {

    const { data } =
        await supabaseClient
            .from('grados_tabla')
            .select('id_grado')
            .ilike(
                'grado',
                grado
            );

    return data.some(
        item =>
            item.id_grado !== idGrado
    );

}

async function cambiarEstadoGrado(
    id,
    activo
) {

    const { error } =
        await supabaseClient
            .from('grados_tabla')
            .update({
                activo: activo
            })
            .eq(
                'id_grado',
                id
            );

    if (error) {

        console.error(error);
        throw error;

    }

}