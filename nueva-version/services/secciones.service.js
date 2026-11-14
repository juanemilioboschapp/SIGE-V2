async function obtenerSecciones() {

    const { data, error } =
        await supabaseClient
            .from('secciones_tabla')
            .select('*')
            .order('seccion');

    if (error) {

        console.error(error);
        return [];
    }

    return data;
}

async function guardarSeccion(seccion) {

    const { error } =
        await supabaseClient
            .from('secciones_tabla')
            .insert([
                {
                    seccion: seccion,
                    activo: true
                }
            ]);

    if (error) {

        console.error(error);
        throw error;

    }

}

async function existeSeccion(seccion) {

    const { data } =
        await supabaseClient
            .from('secciones_tabla')
            .select('id_seccion')
            .ilike('seccion', seccion)
            .limit(1);

    return data.length > 0;

}

async function actualizarSeccion(id, seccion) {

    const { error } =
        await supabaseClient
            .from('secciones_tabla')
            .update({
                seccion: seccion
            })
            .eq(
                'id_seccion',
                id
            );

    if (error) {

        console.error(error);
        throw error;

    }

}

async function existeSeccionDuplicada( seccion, idseccion) {

    const { data } =
        await supabaseClient
            .from('secciones_tabla')
            .select('id_seccion')
            .ilike(
                'seccion',
                seccion
            );

    return data.some(
        item =>
            item.id_seccion !== idseccion
    );

}

async function cambiarEstadoSeccion(id, activo) {

    const { error } =
        await supabaseClient
            .from('secciones_tabla')
            .update({
                activo: activo
            })
            .eq(
                'id_seccion',
                id
            );

    if (error) {

        console.error(error);

        throw error;

    }

}