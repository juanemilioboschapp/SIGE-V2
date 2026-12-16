async function obtenerInscritosTraslados({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion, incluir_inactivos = false }) {
    let query = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, id_estudiante, numero_orden, activo, fecha_novedad, motivo, id_condicion_academica,
            estudiantes_tabla ( id_estudiante, codigo_sigerd, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido ),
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




async function obtenerCondicionesAcademicasTraslado() {
    const { data, error } = await supabaseClient
        .from('condicion_academica_tabla')
        .select('id_condicion_academica, condicion_academica')
        .order('id_condicion_academica');
    if (error) throw error;
    return data || [];
}

async function actualizarNovedadInscripcion(id_inscripcion, datos) {
    const { error } = await supabaseClient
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

async function obtenerOfertasMatriculadasPorAnoTraslado(id_ano) {
    const { data, error } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_grado, id_modalidad, id_titulo,
            grados_tabla ( id_grado, grado ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo )
        `)
        .eq('id_ano', Number(id_ano))
        .order('id_grado', { ascending: true });

    if (error) throw error;

    const mapa = new Map();
    (data || []).forEach(item => {
        if (!item.id_grado || !item.id_modalidad || !item.id_titulo) return;
        const clave = `${item.id_grado}|${item.id_modalidad}|${item.id_titulo}`;
        if (!mapa.has(clave)) {
            const g = item.grados_tabla?.grado || '';
            const m = item.modalidades_tabla?.modalidad || '';
            const t = item.titulo_tabla?.titulo || '';
            mapa.set(clave, {
                clave,
                etiqueta: [g, m, t].filter(Boolean).join(' - ')
            });
        }
    });

    return Array.from(mapa.values());
}

