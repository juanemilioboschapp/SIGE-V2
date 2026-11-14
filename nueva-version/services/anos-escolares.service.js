async function obtenerAnosEscolares() {

    const { data, error } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .select('*')
            .order(
                'ano_escolar',
                {
                    ascending: false
                }
            );

    if (error) {

        console.error(error);

        return [];

    }

    return data;

}

async function guardarAnoEscolar(datos) {

    const { error } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .insert([
                datos
            ]);

    if (error) {

        console.error(error);

        throw error;

    }

}

async function existeAnoEscolar(anoEscolar) {

    const { data } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .select('id_ano')
            .ilike(
                'ano_escolar',
                anoEscolar
            )
            .limit(1);

    return data.length > 0;

}

async function actualizarAnoEscolar(id, datos) {

    const { error } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .update(datos)
            .eq(
                'id_ano',
                id
            );

    if (error) {

        console.error(error);

        throw error;

    }

}

async function existeAnoEscolarDuplicado(anoEscolar, idAno) {

    const { data } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .select('id_ano')
            .ilike(
                'ano_escolar',
                anoEscolar
            );

    return data.some(
        item =>
            item.id_ano !== idAno
    );

}

async function activarAnoEscolar(idAno) {

    const { error: error1 } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .update({
                activo: false
            })
            .neq(
                'id_ano',
                idAno
            );

    if (error1) {

        console.error(error1);

        throw error1;

    }

    const { error: error2 } =
        await supabaseClient
            .from('ano_escolar_tabla')
            .update({
                activo: true
            })
            .eq(
                'id_ano',
                idAno
            );

    if (error2) {

        console.error(error2);

        throw error2;

    }

}
