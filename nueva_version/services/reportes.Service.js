async function obtenerDatosReporteMatricula({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion }) {
    let query = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, numero_orden, fecha_inscripcion, fecha_novedad, motivo,
            grados_tabla ( id_grado, grado ),
            secciones_tabla ( id_seccion, seccion ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo ),
            condicion_academica_tabla ( id_condicion_academica, condicion_academica ),
            estudiantes_tabla!inner (
                id_estudiante, codigo_sigerd, no_expediente, primer_nombre, segundo_nombre,
                primer_apellido, segundo_apellido, sexo, fecha_nacimiento, cedula,
                nacionalidad_tabla ( id_nacionalidad, nacionalidad )
            )
        `)
        .eq('id_ano', id_ano)
        .eq('activo', true)
        .eq('estudiantes_tabla.activo', true)
        .order('id_grado', { ascending: true })
        .order('id_seccion', { ascending: true })
        .order('numero_orden', { ascending: true, nullsFirst: false });

    if (id_grado) query = query.eq('id_grado', id_grado);
    if (id_modalidad) query = query.eq('id_modalidad', id_modalidad);
    if (id_titulo) query = query.eq('id_titulo', id_titulo);
    if (id_seccion) query = query.eq('id_seccion', id_seccion);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

async function obtenerEncabezadoCentroReporte() {
    const { data, error } = await supabaseClient
        .from('datos_centro_tabla')
        .select('*')
        .eq('activo', true)
        .limit(1)
        .maybeSingle();
    if (error) {
        console.error('Error cargando datos del centro:', error);
        return null;
    }
    return data;
}

async function obtenerTodosAnosEscolaresReporte() {
    const { data, error } = await supabaseClient
        .from('ano_escolar_tabla')
        .select('id_ano, ano_escolar, activo')
        .order('ano_escolar', { ascending: false });

    if (error) {
        console.error('Error al cargar años escolares para reportes:', error);
        return [];
    }
    return data || [];
}

async function obtenerDatosReporteEdades({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion }) {
    let query = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, id_grado, id_modalidad, id_titulo, id_seccion,
            grados_tabla ( id_grado, grado ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo ),
            secciones_tabla ( id_seccion, seccion ),
            estudiantes_tabla!inner ( sexo, fecha_nacimiento )
        `)
        .eq('id_ano', id_ano)
        .eq('activo', true);

    if (id_grado) query = query.eq('id_grado', id_grado);
    if (id_modalidad) query = query.eq('id_modalidad', id_modalidad);
    if (id_titulo) query = query.eq('id_titulo', id_titulo);
    if (id_seccion) query = query.eq('id_seccion', id_seccion);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

async function obtenerOfertasMatriculadasPorAnoReporte(id_ano) {
    const { data, error } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_grado, id_modalidad, id_titulo,
            grados_tabla ( id_grado, grado ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo )
        `)
        .eq('id_ano', id_ano)
        .eq('activo', true);

    if (error) {
        console.error('Error cargando ofertas matriculadas para reporte:', error);
        return [];
    }

    // Eliminar duplicados y ordenar por grado
    const mapaUnico = new Map();
    (data || []).forEach(item => {
        const clave = `${item.id_grado}|${item.id_modalidad}|${item.id_titulo}`;
        if (!mapaUnico.has(clave)) {
            mapaUnico.set(clave, item);
        }
    });

    return Array.from(mapaUnico.values()).sort((a, b) => (a.id_grado || 0) - (b.id_grado || 0));
}

async function obtenerDatosReporteDocumentosPendientes({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion }) {
    // 1. Obtener matrícula filtrada usando la misma relación ya probada
    let queryMat = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, numero_orden,
            grados_tabla ( id_grado, grado ),
            secciones_tabla ( id_seccion, seccion ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo ),
            estudiantes_tabla!inner (
                id_estudiante, codigo_sigerd, primer_nombre, segundo_nombre,
                primer_apellido, segundo_apellido, sexo
            )
        `)
        .eq('id_ano', id_ano)
        .eq('activo', true)
        .eq('estudiantes_tabla.activo', true)
        .order('id_grado', { ascending: true })
        .order('id_seccion', { ascending: true })
        .order('numero_orden', { ascending: true, nullsFirst: false });

    if (id_grado) queryMat = queryMat.eq('id_grado', id_grado);
    if (id_modalidad) queryMat = queryMat.eq('id_modalidad', id_modalidad);
    if (id_titulo) queryMat = queryMat.eq('id_titulo', id_titulo);
    if (id_seccion) queryMat = queryMat.eq('id_seccion', id_seccion);

    const { data: matriculas, error: errMat } = await queryMat;
    if (errMat) throw errMat;
    if (!matriculas || matriculas.length === 0) return [];

    // 2. Consultar documentos pendientes de esos estudiantes
    const idsEstudiantes = matriculas.map(m => m.estudiantes_tabla.id_estudiante);
    const { data: docsPendientes, error: errDocs } = await supabaseClient
        .from('documentos_depositados_tabla')
        .select(`
            id_documento, id_estudiante, id_tipo_documento, pendiente, observacion,
            catalogo_documentos_tabla ( id_tipo_documento, nombre_documento, obligatorio )
        `)
        .eq('pendiente', true)
        .in('id_estudiante', idsEstudiantes);

    if (errDocs) throw errDocs;
    if (!docsPendientes || docsPendientes.length === 0) return [];

    // 3. Agrupar documentos por id_estudiante y devolver solo quienes tienen pendientes
    const mapaDocs = new Map();
    docsPendientes.forEach(d => {
        if (!mapaDocs.has(d.id_estudiante)) mapaDocs.set(d.id_estudiante, []);
        mapaDocs.get(d.id_estudiante).push(d);
    });

    return matriculas
        .filter(m => mapaDocs.has(m.estudiantes_tabla.id_estudiante))
        .map(m => ({
            ...m,
            estudiantes_tabla: {
                ...m.estudiantes_tabla,
                documentos_depositados_tabla: mapaDocs.get(m.estudiantes_tabla.id_estudiante)
            }
        }));
}

window.obtenerOfertasMatriculadasPorAnoReporte = obtenerOfertasMatriculadasPorAnoReporte;
window.obtenerTodosAnosEscolaresReporte = obtenerTodosAnosEscolaresReporte;
window.obtenerDatosReporteDocumentosPendientes = obtenerDatosReporteDocumentosPendientes;