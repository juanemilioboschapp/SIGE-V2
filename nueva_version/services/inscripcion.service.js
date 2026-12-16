// =========================================================
// SERVICIO DEL MÓDULO DE REGISTRO (SIGE V2)
// =========================================================

// Respaldo temporal mientras se completa el módulo de Login
async function obtenerIdUsuarioActual() {
    try {
        const usuarioGuardado = localStorage.getItem('usuario_sige');
        if (usuarioGuardado) {
            const parsed = JSON.parse(usuarioGuardado);
            if (parsed?.id_usuario) return parsed.id_usuario;
        }
        // Si no hay sesión en localStorage, busca el primer usuario activo en BD
        const { data } = await supabaseClient
            .from('usuarios_tabla')
            .select('id_usuario')
            .eq('activo', true)
            .limit(1)
            .maybeSingle();

        return data?.id_usuario || 1;
    } catch {
        return 1;
    }
}

// ---------------------------------------------------------
// 1. CATÁLOGOS DE APOYO PARA REGISTRO
// ---------------------------------------------------------

async function obtenerNacionalidades() {
    const { data, error } = await supabaseClient
        .from('nacionalidad_tabla')
        .select('*')
        .order('nacionalidad');
    if (error) throw error;
    return data;
}

async function obtenerProvinciasActivas() {
    const { data, error } = await supabaseClient
        .from('provincias_tabla')
        .select('*')
        .eq('activo', true)
        .order('provincia');
    if (error) throw error;
    return data;
}

async function obtenerMunicipiosPorProvincia(idProvincia) {
    const { data, error } = await supabaseClient
        .from('municipios_tabla')
        .select('*')
        .eq('id_provincia', idProvincia)
        .eq('activo', true)
        .order('municipio');
    if (error) throw error;
    return data;
}

async function obtenerOficialias() {
    const { data, error } = await supabaseClient
        .from('oficialias_tabla')
        .select('*')
        .order('id_oficialia');
    if (error) throw error;
    return data;
}

async function obtenerSituacionesFamiliaresActivas() {
    const { data, error } = await supabaseClient
        .from('situacion_familiar_tabla')
        .select('*')
        .eq('activo', true)
        .order('situacion_familiar');
    if (error) throw error;
    return data;
}

async function obtenerParentescosActivos() {
    const { data, error } = await supabaseClient
        .from('parentesco_tabla')
        .select('*')
        .eq('activo', true)
        .order('parentesco');
    if (error) throw error;
    return data;
}

async function obtenerOcupacionesActivas() {
    const { data, error } = await supabaseClient
        .from('ocupaciones_tabla')
        .select('*')
        .eq('activo', true)
        .order('ocupacion');
    if (error) throw error;
    return data;
}

async function obtenerNivelesAcademicosActivos() {
    const { data, error } = await supabaseClient
        .from('nivel_academico_tabla')
        .select('*')
        .eq('activo', true)
        .order('nivel_academico');
    if (error) throw error;
    return data;
}

async function obtenerCondicionesAcademicasActivas() {
    const { data, error } = await supabaseClient
        .from('condicion_academica_tabla')
        .select('*')
        .eq('activo', true)
        .order('condicion_academica');
    if (error) throw error;
    return data;
}

// ---------------------------------------------------------
// 2. BÚSQUEDA DE ESTUDIANTES Y TUTORES
// ---------------------------------------------------------

async function buscarEstudiantePorCriterio(termino) {
    const limpio = normalizarParaBusqueda(termino);
    const palabras = limpio.split(/\s+/).filter(Boolean);

    let query = supabaseClient
        .from('estudiantes_tabla')
        .select(`
            *,
            nacionalidad_tabla (nacionalidad),
            situacion_familiar_tabla (situacion_familiar)
        `);

    palabras.forEach(p => {
        query = query.ilike('nombre_busqueda', `%${p}%`);
    });

    const { data, error } = await query
        .order('primer_apellido')
        .limit(25);

    if (error) throw error;
    return data || [];
}


async function existeCodigoSigerd(codigoSigerd) {
    const { data, error } = await supabaseClient
        .from('estudiantes_tabla')
        .select('id_estudiante, primer_nombre, primer_apellido')
        .eq('codigo_sigerd', codigoSigerd.trim())
        .maybeSingle();

    if (error) throw error;
    return data;
}

async function buscarTutorPorDocumento(documento) {
    const limpio = documento.trim();
    const { data, error } = await supabaseClient
        .from('tutores_tabla')
        .select('*')
        .or(`cedula.eq.${limpio},pasaporte.eq.${limpio}`)
        .maybeSingle();

    if (error) throw error;
    return data;
}

async function obtenerTutoresDeEstudiante(idEstudiante) {
    const { data, error } = await supabaseClient
        .from('estudiantes_tutores_tabla')
        .select(`
            *,
            parentesco_tabla (parentesco),
            tutores_tabla (*)
        `)
        .eq('id_estudiante', idEstudiante)
        .eq('activo', true);

    if (error) throw error;
    return data;
}

async function obtenerDocumentosDeEstudiante(idEstudiante) {
    const { data, error } = await supabaseClient
        .from('documentos_depositados_tabla')
        .select('*')
        .eq('id_estudiante', idEstudiante);

    if (error) throw error;
    return data;
}

// ---------------------------------------------------------
// 3. INSCRIPCIÓN (NUEVO INGRESO COMPLETO)
// ---------------------------------------------------------

async function registrarInscripcionCompletaBD({
    datosEstudiante,
    listaTutores,
    documentosSeleccionados,
    vacunasSeleccionadas,
    enfermedadesSeleccionadas,
    dispositivosSeleccionados,
    autorizacionesSeleccionadas,
    datosMatricula
}) {
    
    const idUsuario = await obtenerIdUsuarioActual();
    const ahora = new Date().toISOString();

    // A) Insertar estudiante
    const payloadEstudiante = {
        ...datosEstudiante,
        activo: true,
        fecha_creacion: ahora,
        id_usuario_creacion: idUsuario
    };

    const { data: estCreado, error: errEst } = await supabaseClient
        .from('estudiantes_tabla')
        .insert([payloadEstudiante])
        .select()
        .single();

    if (errEst) throw errEst;
    const idEstudiante = estCreado.id_estudiante;

    // B) Procesar y vincular tutores
    for (const item of listaTutores) {
        let idTutor = item.id_tutor || null;

        if (!idTutor) {
            const { data: tutorCreado, error: errTutor } = await supabaseClient
                .from('tutores_tabla')
                .insert([{
                    ...item.datosTutor,
                    activo: true,
                    fecha_creacion: ahora
                }])
                .select()
                .single();

            if (errTutor) throw errTutor;
            idTutor = tutorCreado.id_tutor;
        } else {
            const { error: errUpdTutor } = await supabaseClient
                .from('tutores_tabla')
                .update(item.datosTutor)
                .eq('id_tutor', idTutor);

            if (errUpdTutor) throw errUpdTutor;
        }

        const { error: errRel } = await supabaseClient
            .from('estudiantes_tutores_tabla')
            .insert([{
                id_estudiante: idEstudiante,
                id_tutor: idTutor,
                id_parentesco: item.id_parentesco,
                es_contacto_principal: item.es_contacto_principal,
                vive_con_estudiante: item.vive_con_estudiante,
                es_tutor_legal: item.es_tutor_legal,
                fallecido: item.fallecido || false,
                activo: true,
                fecha_creacion: ahora
            }]);

        if (errRel) throw errRel;
    }

    // C) Registrar documentos depositados
    if (documentosSeleccionados && documentosSeleccionados.length > 0) {
        const filasDocs = documentosSeleccionados.map(doc => ({
          id_estudiante: idEstudiante,
          id_tipo_documento: doc.id_tipo_documento,
          pendiente: !!doc.pendiente,
          observacion: doc.observacion || null,
          fecha_creacion: ahora
      }));

        const { error: errDocs } = await supabaseClient
            .from('documentos_depositados_tabla')
            .insert(filasDocs);

        if (errDocs) throw errDocs;
    }

        // C.1) Registrar vacunas aplicadas
    if (vacunasSeleccionadas && vacunasSeleccionadas.length > 0) {
        const filasVacunas = vacunasSeleccionadas.map(v => ({
            id_estudiante: idEstudiante,
            id_vacuna: v.id_vacuna,
            observacion: v.observacion || null,
            activo: true,
            fecha_creacion: ahora,
            id_usuario_creacion: idUsuario
        }));

        const { error: errVac } = await supabaseClient
            .from('estudiantes_vacunas_tabla')
            .insert(filasVacunas);

        if (errVac) throw errVac;
    }

    // C.2) Registrar enfermedades o condiciones
    if (enfermedadesSeleccionadas && enfermedadesSeleccionadas.length > 0) {
        const filasEnf = enfermedadesSeleccionadas.map(e => ({
            id_estudiante: idEstudiante,
            id_enfermedad: e.id_enfermedad,
            observacion: e.observacion || null,
            activo: true,
            fecha_creacion: ahora,
            id_usuario_creacion: idUsuario
        }));

        const { error: errEnf } = await supabaseClient
            .from('estudiantes_enfermedades_tabla')
            .insert(filasEnf);

        if (errEnf) throw errEnf;
    }

    // C.3) Registrar dispositivos electrónicos
    if (dispositivosSeleccionados && dispositivosSeleccionados.length > 0) {
        const filasDisp = dispositivosSeleccionados.map(d => ({
            id_estudiante: idEstudiante,
            id_dispositivo: Number(d.id_dispositivo),
            observacion: d.observacion || null
        }));

        const { error: errDisp } = await supabaseClient
            .from('estudiantes_dispositivos_tabla')
            .insert(filasDisp);

        if (errDisp) throw errDisp;
    }

    // C.4) Registrar autorizaciones y consentimientos
    if (autorizacionesSeleccionadas && autorizacionesSeleccionadas.length > 0) {
        const filasAut = autorizacionesSeleccionadas.map(a => ({
            id_estudiante: idEstudiante,
            id_autorizacion: Number(a.id_autorizacion),
            autorizado: !!a.autorizado,
            observacion: a.observacion || null
        }));

        const { error: errAut } = await supabaseClient
            .from('estudiantes_autorizaciones_tabla')
            .insert(filasAut);

        if (errAut) throw errAut;
    }

    // D) Registrar matrícula en estudiantes_inscritos_tabla
    const { data: matriculaCreada, error: errMat } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .insert([{
            ...datosMatricula,
            id_estudiante: idEstudiante,
            id_usuario_inscripcion: idUsuario,
            activo: true,
            fecha_creacion: ahora
        }])
        .select()
        .single();

    if (errMat) throw errMat;

    return { estudiante: estCreado, matricula: matriculaCreada };
}

// ---------------------------------------------------------
// 4. REINSCRIPCIÓN, MODIFICACIÓN Y CONDICIÓN FINAL
// ---------------------------------------------------------

async function obtenerHistorialInscripciones(idEstudiante) {
    const { data, error } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            *,
            ano_escolar_tabla (id_ano, ano_escolar, activo),
            grados_tabla (id_grado, grado),
            secciones_tabla (id_seccion, seccion),
            modalidades_tabla (id_modalidad, modalidad),
            titulo_tabla (id_titulo, titulo),
            condicion_academica_tabla!estudiantes_inscritos_tabla_id_condicion_academica_fkey (id_condicion_academica, condicion_academica)
        `)
        .eq('id_estudiante', idEstudiante)
        .eq('activo', true)
        .order('id_inscripcion', { ascending: false });

    if (error) throw error;
    return data;
}

async function existeInscripcionEnAno(idEstudiante, idAno) {
    const { data, error } = await supabaseClient
    .from('estudiantes_inscritos_tabla')
    .select('id_inscripcion')
    .eq('id_estudiante', idEstudiante)
    .eq('id_ano', idAno)
    .eq('activo', true)
    .limit(1);
    if (error) throw error;
    return data.length > 0;
}

async function registrarReinscripcionBD(datosMatricula) {
    const idUsuario = await obtenerIdUsuarioActual();
    const { data, error } = await supabaseClient
    .from('estudiantes_inscritos_tabla')
    .insert([{
    ...datosMatricula,
    id_usuario_inscripcion: idUsuario,
    activo: true,
    fecha_creacion: new Date().toISOString()
    }])
    .select()
    .single();
    if (error) throw error;
    return data;
}

async function actualizarInscripcionBD(idInscripcion, datosActualizados) {
    const { data, error } = await supabaseClient
    .from('estudiantes_inscritos_tabla')
    .update(datosActualizados)
    .eq('id_inscripcion', idInscripcion)
    .select()
    .single();
    if (error) throw error;
    return data;
}

async function obtenerInscritosPorFiltros({ idAno, idModalidad, idTitulo, idGrado, idSeccion }) {
    let query = supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select(`
            *,
            estudiantes_tabla ( id_estudiante, codigo_sigerd, no_expediente, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, sexo ),
            grados_tabla (grado),
            secciones_tabla (seccion),
            modalidades_tabla (modalidad),
            titulo_tabla (titulo),
            condicion_academica_tabla!estudiantes_inscritos_tabla_id_condicion_academica_fkey (id_condicion_academica, condicion_academica)
        `)
        .eq('id_ano', idAno)
        .eq('activo', true);

    if (idModalidad) query = query.eq('id_modalidad', idModalidad);
    if (idTitulo) query = query.eq('id_titulo', idTitulo);
    if (idGrado) query = query.eq('id_grado', idGrado);
    if (idSeccion) query = query.eq('id_seccion', idSeccion);
    const { data, error } = await query;
    if (error) throw error;
    // Ordenar alfabéticamente por primer apellido y primer nombre
    return data.sort((a, b) => {
    const apA = `${a.estudiantes_tabla?.primer_apellido || ''} ${a.estudiantes_tabla?.primer_nombre || ''}`;
    const apB = `${b.estudiantes_tabla?.primer_apellido || ''} ${b.estudiantes_tabla?.primer_nombre || ''}`;
    return apA.localeCompare(apB);
    });
}

async function actualizarCondicionFinalMasivaBD(listaCambios) {
    // listaCambios: [{ id_inscripcion, id_condicion_academica }]
    for (const item of listaCambios) {
    const { error } = await supabaseClient
    .from('estudiantes_inscritos_tabla')
    .update({ id_condicion_academica: item.id_condicion_academica })
    .eq('id_inscripcion', item.id_inscripcion);
    if (error) throw error;
    }
}

async function obtenerCentrosEducativosActivos() {
    const { data, error } = await supabaseClient
        .from('centros_educativos')
        .select('id_centro, codigo_sigerd, nombre')
        .eq('activo', true)
        .order('nombre', { ascending: true });

    if (error) throw error;
    return data || [];
}
