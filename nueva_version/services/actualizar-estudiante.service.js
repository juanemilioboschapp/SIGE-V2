// =========================================================
// SERVICIO DE ACTUALIZACIÓN DE FICHA DEL ESTUDIANTE (SIGE V2)
// =========================================================

async function buscarEstudiantesGeneralAct(termino) {
    const limpio = normalizarParaBusqueda(termino);
    const palabras = limpio.split(/\s+/).filter(Boolean);

    let query = supabaseClient
        .from('estudiantes_tabla')
        .select('id_estudiante, codigo_sigerd, no_expediente, cedula, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, activo');

    palabras.forEach(p => {
        query = query.ilike('nombre_busqueda', `%${p}%`);
    });

    const { data, error } = await query
        .order('primer_apellido', { ascending: true })
        .limit(20);

    if (error) throw error;
    return data || [];
}

async function obtenerFichaCompletaEstudianteAct(idEstudiante) {
    const [resEst, resTutores, resDocs, resVacunas, resEnfermedades] = await Promise.all([
        supabaseClient
            .from('estudiantes_tabla')
            .select('*')
            .eq('id_estudiante', idEstudiante)
            .single(),
        supabaseClient
            .from('estudiantes_tutores_tabla')
            .select('*, parentesco_tabla(parentesco), tutores_tabla(*)')
            .eq('id_estudiante', idEstudiante)
            .eq('activo', true),
        supabaseClient
            .from('documentos_depositados_tabla')
            .select('*')
            .eq('id_estudiante', idEstudiante),
        supabaseClient
            .from('estudiantes_vacunas_tabla')
            .select('*')
            .eq('id_estudiante', idEstudiante)
            .eq('activo', true),
        supabaseClient
            .from('estudiantes_enfermedades_tabla')
            .select('*')
            .eq('id_estudiante', idEstudiante)
            .eq('activo', true)
    ]);

    if (resEst.error) throw resEst.error;
    if (resTutores.error) throw resTutores.error;
    if (resDocs.error) throw resDocs.error;
    if (resVacunas.error) throw resVacunas.error;
    if (resEnfermedades.error) throw resEnfermedades.error;

    return {
        estudiante: resEst.data,
        tutores: resTutores.data || [],
        documentos: resDocs.data || [],
        vacunas: resVacunas.data || [],
        enfermedades: resEnfermedades.data || []
    };
}

async function buscarTutoresExistentesAct(termino) {
    const q = termino.trim();
    const { data, error } = await supabaseClient
        .from('tutores_tabla')
        .select('*')
        .eq('activo', true)
        .or(`cedula.ilike.%${q}%,pasaporte.ilike.%${q}%,primer_nombre.ilike.%${q}%,primer_apellido.ilike.%${q}%`)
        .limit(15);

    if (error) throw error;
    return data || [];
}

async function guardarActualizacionEstudianteBD({
    idEstudiante,
    datosEstudiante,
    listaTutores,
    documentosSeleccionados,
    vacunasSeleccionadas,
    enfermedadesSeleccionadas
    }) {
    const idUsuario = await obtenerIdUsuarioActual();
    const ahora = new Date().toISOString();

    // 1. Actualizar datos del estudiante en estudiantes_tabla
    const { error: errEst } = await supabaseClient
        .from('estudiantes_tabla')
        .update({
            ...datosEstudiante,
            fecha_actualizacion: ahora,
            id_usuario_actualizacion: idUsuario
        })
        .eq('id_estudiante', idEstudiante);

    if (errEst) throw errEst;

    // 2. Desactivar todas las relaciones previas de tutores del estudiante
    const { error: errDesactRel } = await supabaseClient
        .from('estudiantes_tutores_tabla')
        .update({ activo: false })
        .eq('id_estudiante', idEstudiante);

    if (errDesactRel) throw errDesactRel;

    // 3. Actualizar o crear tutores y vincular los vigentes
    for (let i = 0; i < listaTutores.length; i++) {
        const item = listaTutores[i];
        let idTutor = item.id_tutor || null;

        if (idTutor) {
            const { error: errUpdTutor } = await supabaseClient
                .from('tutores_tabla')
                .update(item.datosTutor)
                .eq('id_tutor', idTutor);
            if (errUpdTutor) throw errUpdTutor;
        } else {
            const { data: tutorCreado, error: errNewTutor } = await supabaseClient
                .from('tutores_tabla')
                .insert([{
                    ...item.datosTutor,
                    activo: true,
                    fecha_creacion: ahora
                }])
                .select()
                .single();
            if (errNewTutor) throw errNewTutor;
            idTutor = tutorCreado.id_tutor;
        }

        if (item.id_estudiante_tutor) {
            const { error: errUpdRel } = await supabaseClient
                .from('estudiantes_tutores_tabla')
                .update({
                    id_tutor: idTutor,
                    id_parentesco: item.id_parentesco,
                    es_contacto_principal: item.es_contacto_principal,
                    vive_con_estudiante: item.vive_con_estudiante,
                    es_tutor_legal: item.es_tutor_legal,
                    fallecido: item.fallecido || false,
                    activo: true
                })
                .eq('id_estudiante_tutor', item.id_estudiante_tutor);
            if (errUpdRel) throw errUpdRel;
        } else {
            const { error: errNewRel } = await supabaseClient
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
            if (errNewRel) throw errNewRel;
        }
    }

   // 4. Sincronizar documentos depositados
    const { error: errDelDocs } = await supabaseClient
        .from('documentos_depositados_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);

    if (errDelDocs) throw errDelDocs;

    if (documentosSeleccionados && documentosSeleccionados.length > 0) {
        const filasDocs = documentosSeleccionados.map(doc => ({
            id_estudiante: idEstudiante,
            id_tipo_documento: doc.id_tipo_documento,
            pendiente: !!doc.pendiente,
            observacion: doc.observacion || null,
            fecha_creacion: ahora
        }));

        const { error: errInsDocs } = await supabaseClient
            .from('documentos_depositados_tabla')
            .insert(filasDocs);

        if (errInsDocs) throw errInsDocs;
    }

    // 5. Sincronizar vacunas del estudiante
    const { error: errDelVac } = await supabaseClient
        .from('estudiantes_vacunas_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);

    if (errDelVac) throw errDelVac;

    if (vacunasSeleccionadas && vacunasSeleccionadas.length > 0) {
        const filasVac = vacunasSeleccionadas.map(v => ({
            id_estudiante: idEstudiante,
            id_vacuna: v.id_vacuna,
            observacion: v.observacion || null,
            activo: true,
            fecha_creacion: ahora,
            id_usuario_creacion: idUsuario
        }));

        const { error: errInsVac } = await supabaseClient
            .from('estudiantes_vacunas_tabla')
            .insert(filasVac);

        if (errInsVac) throw errInsVac;
    }

    // 6. Sincronizar enfermedades del estudiante
    const { error: errDelEnf } = await supabaseClient
        .from('estudiantes_enfermedades_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);

    if (errDelEnf) throw errDelEnf;

    if (enfermedadesSeleccionadas && enfermedadesSeleccionadas.length > 0) {
        const filasEnf = enfermedadesSeleccionadas.map(e => ({
            id_estudiante: idEstudiante,
            id_enfermedad: e.id_enfermedad,
            observacion: e.observacion || null,
            activo: true,
            fecha_creacion: ahora,
            id_usuario_creacion: idUsuario
        }));

        const { error: errInsEnf } = await supabaseClient
            .from('estudiantes_enfermedades_tabla')
            .insert(filasEnf);

        if (errInsEnf) throw errInsEnf;
    }

    return true;

}
