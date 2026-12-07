async function obtenerOrdenanzasCurriculares() {
    const { data, error } = await supabaseClient
        .from('ordenanzas_tabla')
        .select(`
            id_ordenanza, 
            ordenanza, 
            ordenanzas_tipos_tabla (tipos_ordenanza_tabla (tipo_ordenanza)),
            id_forma_evaluacion, 
            formas_evaluacion_tabla ( forma_evaluacion )
        `)
        .eq('activo', true)
        .order('ordenanza');

    if (error) {
        throw error;
    }

    return data.filter(ordenanza => {
        if (!ordenanza.ordenanzas_tipos_tabla || ordenanza.ordenanzas_tipos_tabla.length === 0) {
            return true;
        }
        return ordenanza.ordenanzas_tipos_tabla.some(relacion =>
            relacion.tipos_ordenanza_tabla?.tipo_ordenanza
                ?.toUpperCase()
                .includes('CURRICULAR')
        );
    });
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

async function obtenerComponentesCurricularesActivos() {

    const { data, error } =
        await supabaseClient
            .from(
                'componentes_curriculares_tabla'
            )
            .select('*')
            .eq('activo', true)
            .order('componente');

    if (error) {
        throw error;
    }

    return data;

}

async function guardarDetalleOrdenanzaCurricularBD(datos) {

    const { data, error } =
        await supabaseClient
            .from(
                'detalle_ordenanza_curricular_tabla'
            )
            .insert([datos])
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function duplicarDetalleOrdenanzaCurricular(
    registros
) {

    const { data, error } =
        await supabaseClient
            .from(
                'detalle_ordenanza_curricular_tabla'
            )
            .insert(
                registros
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function existeDetalleOrdenanzaCurricular(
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
            .select(
                'id_detalle'
            )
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
            .limit(1);

    if (error) {
        throw error;
    }

    return data.length > 0;

}

async function actualizarDetalleOrdenanzaCurricularBD(
    idDetalle,
    datos
) {

    const { data, error } =
        await supabaseClient
            .from(
                'detalle_ordenanza_curricular_tabla'
            )
            .update(datos)
            .eq(
                'id_detalle',
                idDetalle
            )
            .select();

    if (error) {
        throw error;
    }

    return data;

}

async function eliminarDetalleOrdenanzaCurricularBD(
    idDetalle
) {

    const { error } =
        await supabaseClient
            .from(
                'detalle_ordenanza_curricular_tabla'
            )
            .delete()
            .eq(
                'id_detalle',
                idDetalle
            );

    if (error) {
        throw error;
    }

}

async function actualizarOrdenDetalleOrdenanza(
    idDetalle,
    orden
) {

    const { error } =
        await supabaseClient
            .from(
                'detalle_ordenanza_curricular_tabla'
            )
            .update({
                orden_presentacion: orden
            })
            .eq(
                'id_detalle',
                idDetalle
            );

    if (error) {
        throw error;
    }

}
