async function obtenerEstructuraCurricular(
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
                ordenanzas_tabla(
                    ordenanza
                ),
                componentes_curriculares_tabla(
                    componente,
                    tipo_componente
                )
            `)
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
                'id_ordenanza'
            )
            .order(
                'orden_presentacion'
            );

    if (error) {

        throw error;

    }

    return data;

}