async function obtenerDatosReporteMatricula({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion }) {
    let query = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, numero_orden, fecha_inscripcion, fecha_novedad, motivo,
            grados_tabla ( id_grado, grado ),
            secciones_tabla ( id_seccion, seccion ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo ),
            condicion_academica_tabla!estudiantes_inscritos_tabla_id_condicion_academica_fkey ( id_condicion_academica, condicion_academica ),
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
    // 1. Obtener matrícula filtrada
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

    // 2. Obtener catálogo de documentos obligatorios activos
    const { data: docsObligatorios, error: errCat } = await supabaseClient
        .from('catalogo_documentos_tabla')
        .select('id_tipo_documento, nombre_documento, obligatorio')
        .eq('obligatorio', true)
        .eq('activo', true);

    if (errCat) throw errCat;
    if (!docsObligatorios || docsObligatorios.length === 0) return [];

    // 3. Consultar TODOS los documentos registrados de esos estudiantes (sin filtrar pendiente=true)
    const idsEstudiantes = matriculas.map(m => m.estudiantes_tabla.id_estudiante);
    const { data: docsRegistrados, error: errDocs } = await supabaseClient
        .from('documentos_depositados_tabla')
        .select('id_documento, id_estudiante, id_tipo_documento, pendiente, observacion')
        .in('id_estudiante', idsEstudiantes);

    if (errDocs) throw errDocs;

    // Agrupar registros por id_estudiante -> Map(id_tipo_documento -> registro)
    const mapaDocsPorEst = new Map();
    (docsRegistrados || []).forEach(d => {
        if (!mapaDocsPorEst.has(d.id_estudiante)) {
            mapaDocsPorEst.set(d.id_estudiante, new Map());
        }
        mapaDocsPorEst.get(d.id_estudiante).set(d.id_tipo_documento, d);
    });

    // 4. Armar lista de pendientes reales por estudiante (sin registro o con pendiente === true)
    const resultado = [];
    matriculas.forEach(m => {
        const idEst = m.estudiantes_tabla.id_estudiante;
        const regsEst = mapaDocsPorEst.get(idEst) || new Map();
        const faltantes = [];

        docsObligatorios.forEach(cat => {
            const reg = regsEst.get(cat.id_tipo_documento);
            if (!reg || reg.pendiente === true) {
                faltantes.push({
                    id_tipo_documento: cat.id_tipo_documento,
                    pendiente: true,
                    observacion: reg?.observacion || '',
                    catalogo_documentos_tabla: {
                        id_tipo_documento: cat.id_tipo_documento,
                        nombre_documento: cat.nombre_documento,
                        obligatorio: true
                    }
                });
            }
        });

        if (faltantes.length > 0) {
            resultado.push({
                ...m,
                estudiantes_tabla: {
                    ...m.estudiantes_tabla,
                    documentos_depositados_tabla: faltantes
                }
            });
        }
    });

    return resultado;
}

async function obtenerDatosReporteRegistroGrado({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion }) {
    let query = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            id_inscripcion, numero_orden, id_estudiante, id_condicion_academica_anterior,
            grados_tabla ( id_grado, grado ),
            secciones_tabla ( id_seccion, seccion ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( id_titulo, titulo ),
            condicion_anterior:condicion_academica_tabla!id_condicion_academica_anterior ( condicion_academica ),
            estudiantes_tabla!inner (
                id_estudiante, codigo_sigerd, primer_nombre, segundo_nombre,
                primer_apellido, segundo_apellido, sexo, fecha_nacimiento,
                cedula, pasaporte, libro, folio, no_acta, ano_acta, otras_enfermedades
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

    const { data: actuales, error } = await query;
    if (error) throw error;
    if (!actuales || !actuales.length) return [];

    const idsEst = actuales.map(r => r.id_estudiante);

    // Consultar tutores, enfermedades y años escolares en paralelo
    const [resTutores, resEnf, resAnos] = await Promise.all([
        supabaseClient
            .from('estudiantes_tutores_tabla')
            .select(`
                id_estudiante, es_contacto_principal, es_tutor_legal,
                parentesco_tabla ( parentesco ),
                tutores_tabla (
                    primer_nombre, segundo_nombre, primer_apellido, segundo_apellido,
                    telefono_celular, calle, no_casa, barrio,
                    sectores_tabla ( sector ),
                    municipios_tabla ( municipio )
                )
            `)
            .eq('activo', true)
            .in('id_estudiante', idsEst),
        supabaseClient
            .from('estudiantes_enfermedades_tabla')
            .select('id_estudiante, observacion, enfermedades_tabla ( enfermedad )')
            .eq('activo', true)
            .in('id_estudiante', idsEst),
        supabaseClient
            .from('ano_escolar_tabla')
            .select('id_ano, ano_escolar')
            .order('ano_escolar', { ascending: false })
    ]);

    // Agrupar tutores por estudiante
    const mapaTutores = new Map();
    (resTutores.data || []).forEach(t => {
        if (!mapaTutores.has(t.id_estudiante)) mapaTutores.set(t.id_estudiante, []);
        mapaTutores.get(t.id_estudiante).push(t);
    });

    // Agrupar enfermedades por estudiante
    const mapaEnf = new Map();
    (resEnf.data || []).forEach(e => {
        if (!mapaEnf.has(e.id_estudiante)) mapaEnf.set(e.id_estudiante, []);
        mapaEnf.get(e.id_estudiante).push(e);
    });

    // Buscar año escolar anterior para reinscripciones
    const anos = resAnos.data || [];
    const idxActual = anos.findIndex(a => Number(a.id_ano) === Number(id_ano));
    const idAnoAnterior = (idxActual > -1 && anos[idxActual + 1]) ? anos[idxActual + 1].id_ano : null;

    const mapaCondPrev = new Map();
    if (idAnoAnterior) {
        const { data: prevs } = await supabaseClient
            .from('estudiantes_inscritos_tabla')
            .select('id_estudiante, cond_final:condicion_academica_tabla!id_condicion_academica ( condicion_academica )')
            .eq('id_ano', idAnoAnterior)
            .in('id_estudiante', idsEst);

        (prevs || []).forEach(p => {
            if (p.cond_final?.condicion_academica) {
                mapaCondPrev.set(p.id_estudiante, p.cond_final.condicion_academica);
            }
        });
    }

    return actuales.map(reg => ({
        ...reg,
        tutores_lista: mapaTutores.get(reg.id_estudiante) || [],
        enfermedades_lista: mapaEnf.get(reg.id_estudiante) || [],
        condicion_anterior_resuelta:
            mapaCondPrev.get(reg.id_estudiante) ||
            reg.condicion_anterior?.condicion_academica ||
            ''
    }));
}

window.obtenerDatosReporteRegistroGrado = obtenerDatosReporteRegistroGrado;
window.obtenerOfertasMatriculadasPorAnoReporte = obtenerOfertasMatriculadasPorAnoReporte;
window.obtenerTodosAnosEscolaresReporte = obtenerTodosAnosEscolaresReporte;
window.obtenerDatosReporteDocumentosPendientes = obtenerDatosReporteDocumentosPendientes;