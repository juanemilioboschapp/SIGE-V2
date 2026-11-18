async function obtenerOrdenanzasCurriculares() {

    const { data, error } =
        await supabaseClient
            .from('ordenanzas_tabla')
            .select(`
                id_ordenanza,
                ordenanza
            `)
            .eq('activo', true);

    if (error) {
        throw error;
    }

    return data;

}

async function obtenerTitulosPorModalidad(idModalidad) {

    const { data, error } =
        await supabaseClient
            .from('titulo_tabla')
            .select('*')
            .eq(
                'id_modalidad',
                idModalidad
            )
            .eq(
                'activo',
                true
            )
            .order('titulo');

    if (error) {
        throw error;
    }

    return data;

}

async function obtenerDetalleOrdenanzaCurricular(
    idOrdenanza,
    idModalidad,
    idTitulo,
    idGrado
) {

    const { data, error } =
        await supabaseClient
            .from(
                'detalle_ordenanza_curricular_tabla'
            )
            .select(`
                *,
                componentes_curriculares_tabla (
                    componente,
                    tipo_componente
                )
            `)
            .eq(
                'id_ordenanza',
                idOrdenanza
            )
            .eq(
                'id_modalidad',
                idModalidad
            )
            .eq(
                'id_titulo',
                idTitulo
            )
            .eq(
                'id_grado',
                idGrado
            )
            .order(
                'orden_presentacion'
            );

    if (error) {
        throw error;
    }

    return data;

}