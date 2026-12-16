async function obtenerInscritosParaNovedades({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion, incluir_inactivos = false }) {
    let query = supabase
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, numero_orden, activo, fecha_novedad, motivo, id_condicion_academica,
            estudiantes_tabla ( id_estudiante, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, cedula, codigo_estudiante ),
            condicion_academica_tabla!estudiantes_inscritos_tabla_id_condicion_academica_fkey ( id_condicion_academica, condicion_academica )
        `)
        .eq('id_ano', id_ano)
        .eq('id_grado', id_grado)
        .eq('id_modalidad', id_modalidad)
        .eq('id_titulo', id_titulo)
        .eq('id_seccion', id_seccion)
        .order('numero_orden', { ascending: true, nullsFirst: false });

    if (!incluir_inactivos) query = query.eq('activo', true);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

async function obtenerCondicionesAcademicas() {
    const { data, error } = await supabase
        .from('condicion_academica_tabla')
        .select('id_condicion_academica, condicion_academica')
        .order('id_condicion_academica');
    if (error) throw error;
    return data || [];
}

async function guardarNovedadInscripcion(id_inscripcion, datos) {
    const { error } = await supabase
        .from('estudiantes_inscritos_tabla')
        .update({
            activo: datos.activo,
            id_condicion_academica: datos.id_condicion_academica || null,
            fecha_novedad: datos.fecha_novedad || null,
            motivo: datos.motivo || null
        })
        .eq('id_inscripcion', id_inscripcion);
    if (error) throw error;
}
