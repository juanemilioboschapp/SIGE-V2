// =========================================================
// SERVICIO DE REINSCRIPCIÓN (SIGE V2)
// =========================================================

async function obtenerFichaCompletaEstudianteReins(idEstudiante) {
    const [resEst, resTutores, resDocs, resHistorial, resVacunas, resEnfermedades] = await Promise.all([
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
            .from('estudiantes_inscritos_tabla')
            .select('*, ano_escolar_tabla(id_ano, ano_escolar), grados_tabla(grado), secciones_tabla(seccion), modalidades_tabla(modalidad), titulo_tabla(titulo), condicion_academica_tabla(condicion_academica)')
            .eq('id_estudiante', idEstudiante)
            .eq('activo', true)
            .order('id_inscripcion', { ascending: false }),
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
    if (resHistorial.error) throw resHistorial.error;
    if (resVacunas.error) throw resVacunas.error;
    if (resEnfermedades.error) throw resEnfermedades.error;

    return {
        estudiante: resEst.data,
        tutores: resTutores.data || [],
        documentos: resDocs.data || [],
        historial: resHistorial.data || [],
        vacunas: resVacunas.data || [],
        enfermedades: resEnfermedades.data || []
    };
}


async function procesarReinscripcionCompletaBD({
    idEstudiante,
    datosEstudiante,
    listaTutores,
    documentosSeleccionados,
    vacunasSeleccionadas,
    enfermedadesSeleccionadas,
    datosMatricula
    }) {

    const idUsuario = await obtenerIdUsuarioActual();
    const ahora = new Date().toISOString();

    // 1. Verificar que no tenga inscripción activa en el año escolar seleccionado
    const { data: duplicada, error: errDup } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select('id_inscripcion')
        .eq('id_estudiante', idEstudiante)
        .eq('id_ano', datosMatricula.id_ano)
        .eq('activo', true)
        .limit(1);

    if (errDup) throw errDup;
    if (duplicada && duplicada.length > 0) {
        throw new Error('Este estudiante ya se encuentra inscrito en el año escolar seleccionado.');
    }

    // 2. Actualizar datos del estudiante
    const { error: errEst } = await supabaseClient
        .from('estudiantes_tabla')
        .update({
            ...datosEstudiante,
            fecha_actualizacion: ahora,
            id_usuario_actualizacion: idUsuario
        })
        .eq('id_estudiante', idEstudiante);

    if (errEst) throw errEst;

    // 3. Sincronizar tutores (desactivar relaciones previas y actualizar/crear las actuales)
    const { error: errDesactRel } = await supabaseClient
        .from('estudiantes_tutores_tabla')
        .update({ activo: false })
        .eq('id_estudiante', idEstudiante);

    if (errDesactRel) throw errDesactRel;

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
        const filasDocs = documentosSeleccionados.map(function (doc) {
            return {
                id_estudiante: idEstudiante,
                id_tipo_documento: doc.id_tipo_documento,
                pendiente: !!doc.pendiente,
                observacion: doc.observacion || null,
                fecha_creacion: ahora
            };
        });

        const { error: errInsDocs } = await supabaseClient
            .from('documentos_depositados_tabla')
            .insert(filasDocs);

        if (errInsDocs) throw errInsDocs;
    }


    // 4.1. Sincronizar vacunas del estudiante
    const { error: errDelVac } = await supabaseClient
        .from('estudiantes_vacunas_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);

    if (errDelVac) throw errDelVac;

    if (vacunasSeleccionadas && vacunasSeleccionadas.length > 0) {
        const filasVac = vacunasSeleccionadas.map(function (vac) {
            return {
                id_estudiante: idEstudiante,
                id_vacuna: vac.id_vacuna,
                observacion: vac.observacion || null,
                activo: true,
                fecha_creacion: ahora,
                id_usuario_creacion: idUsuario
            };
        });

        const { error: errInsVac } = await supabaseClient
            .from('estudiantes_vacunas_tabla')
            .insert(filasVac);

        if (errInsVac) throw errInsVac;
    }

    // 4.2. Sincronizar enfermedades del estudiante
    const { error: errDelEnf } = await supabaseClient
        .from('estudiantes_enfermedades_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);

    if (errDelEnf) throw errDelEnf;

    if (enfermedadesSeleccionadas && enfermedadesSeleccionadas.length > 0) {
        const filasEnf = enfermedadesSeleccionadas.map(function (enf) {
            return {
                id_estudiante: idEstudiante,
                id_enfermedad: enf.id_enfermedad,
                observacion: enf.observacion || null,
                activo: true,
                fecha_creacion: ahora,
                id_usuario_creacion: idUsuario
            };
        });

        const { error: errInsEnf } = await supabaseClient
            .from('estudiantes_enfermedades_tabla')
            .insert(filasEnf);

        if (errInsEnf) throw errInsEnf;
    }


    // 5. Insertar la nueva matrícula en estudiantes_inscritos_tabla
    const { data: nuevaMatricula, error: errMat } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .insert([{
            ...datosMatricula,
            id_estudiante: idEstudiante,
            id_usuario_inscripcion: idUsuario,
            id_condicion_academica: null,
            activo: true,
            fecha_creacion: ahora
        }])
        .select()
        .single();

    if (errMat) throw errMat;

    return nuevaMatricula;
}
