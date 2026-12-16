// services/calificaciones.service.js
async function obtenerContextoDocenteLogueado() {
    const { data: authData } = await supabaseClient.auth.getUser();
    const email = authData?.user?.email;
    if (!email) return { esDocenteRestringido: false, asignaciones: [] };

    const { data: usuario } = await supabaseClient
        .from('usuarios_tabla')
        .select('id_usuario, id_personal, roles_tabla(nombre_rol)')
        .eq('email', email)
        .maybeSingle();

    const nombreRol = (usuario?.roles_tabla?.nombre_rol || '').toUpperCase();
    // Si tiene id_personal y su rol es Docente (no Admin/Director/Coordinador/Secretaría)
    const esDocente = Boolean(usuario?.id_personal) && nombreRol.includes('DOCENTE');

    if (!esDocente) {
        return { esDocenteRestringido: false, asignaciones: [] };
    }

    const { data: asigs, error } = await supabaseClient
        .from('asignacion_docentes_tabla')
        .select('id_ano, id_modalidad, id_titulo, id_grado, id_seccion, id_componente')
        .eq('id_personal', usuario.id_personal)
        .eq('activo', true);

    if (error) throw error;
    return { esDocenteRestringido: true, id_personal: usuario.id_personal, asignaciones: asigs || [] };
}

async function obtenerFiltrosBaseCalificaciones() {
    const [ctxDocente, anos, modalidades, titulos, grados, secciones] = await Promise.all([
        obtenerContextoDocenteLogueado(),
        supabaseClient.from('ano_escolar_tabla').select('*').eq('activo', true).order('ano_escolar', { ascending: false }),
        supabaseClient.from('modalidades_tabla').select('*').eq('activo', true).order('modalidad'),
        supabaseClient.from('titulo_tabla').select('*').eq('activo', true),
        supabaseClient.from('grados_tabla').select('*').eq('activo', true).order('id_grado'),
        supabaseClient.from('secciones_tabla').select('*').eq('activo', true).order('seccion')
    ]);

    if (anos.error) throw anos.error;
    if (modalidades.error) throw modalidades.error;
    if (titulos.error) throw titulos.error;
    if (grados.error) throw grados.error;
    if (secciones.error) throw secciones.error;

    let listaAnos = anos.data || [];
    let listaSecciones = secciones.data || [];

    if (ctxDocente.esDocenteRestringido) {
        const anosPermitidos = new Set(ctxDocente.asignaciones.map(a => Number(a.id_ano)));
        const seccionesPermitidas = new Set(ctxDocente.asignaciones.map(a => Number(a.id_seccion)));
        listaAnos = listaAnos.filter(a => anosPermitidos.has(Number(a.id_ano)));
        listaSecciones = listaSecciones.filter(s => seccionesPermitidas.has(Number(s.id_seccion)));
    }

    return {
        ctxDocente,
        anos: listaAnos,
        modalidades: modalidades.data || [],
        titulos: titulos.data || [],
        grados: grados.data || [],
        secciones: listaSecciones
    };
}

async function obtenerOfertasConfiguradasPorAno(id_ano, ctxDocente = null) {
    const { data, error } = await supabaseClient
        .from('ordenanzas_evaluacion_grado_tabla')
        .select(`
            id_asignacion_ordenanza, id_ano, id_modalidad, id_titulo, id_grado,
            grados_tabla ( id_grado, grado ),
            modalidades_tabla ( id_modalidad, modalidad ),
            titulo_tabla ( * )
        `)
        .match({ id_ano, activo: true })
        .order('id_grado', { ascending: true });

    if (error) throw error;

    const ofertasUnicas = new Map();
    (data || []).forEach(o => {
        if (ctxDocente?.esDocenteRestringido) {
            const tieneCurso = ctxDocente.asignaciones.some(a =>
                Number(a.id_ano) === Number(id_ano) &&
                Number(a.id_grado) === Number(o.id_grado) &&
                Number(a.id_modalidad) === Number(o.id_modalidad) &&
                Number(a.id_titulo || 0) === Number(o.id_titulo || 0)
            );
            if (!tieneCurso) return;
        }

        const clave = `${o.id_grado}|${o.id_modalidad}|${o.id_titulo}`;
        if (!ofertasUnicas.has(clave)) {
            ofertasUnicas.set(clave, o);
        }
    });

    return Array.from(ofertasUnicas.values());
}

async function obtenerComponentesGrado({ id_ano, id_modalidad, id_titulo, id_grado, id_seccion = null, numero_semestre = null }, ctxDocente = null) {
    const { data: configs, error: errCfg } = await supabaseClient
        .from('ordenanzas_evaluacion_grado_tabla')
        .select('id_ordenanza_curricular')
        .match({ id_ano, id_modalidad, id_titulo, id_grado, activo: true });

    if (errCfg) throw errCfg;
    const idsCurr = [...new Set((configs || []).map(c => c.id_ordenanza_curricular).filter(Boolean))];
    if (!idsCurr.length) return [];

    let query = supabaseClient
        .from('detalle_ordenanza_curricular_tabla')
        .select(`
            id_componente, id_ordenanza, orden_presentacion, semestre_aplicacion,
            componentes_curriculares_tabla ( id_componente, codigo, componente, tipo_componente )
        `)
        .in('id_ordenanza', idsCurr)
        .match({ id_modalidad, id_titulo, id_grado, activo: true });

    if (numero_semestre) {
        query = query.or(`semestre_aplicacion.is.null,semestre_aplicacion.eq.${numero_semestre}`);
    }

    const { data, error } = await query.order('orden_presentacion', { ascending: true });
    if (error) throw error;

    const unicos = new Map();
    (data || []).forEach(item => {
        if (ctxDocente?.esDocenteRestringido) {
            const tieneAsignatura = ctxDocente.asignaciones.some(a =>
                Number(a.id_ano) === Number(id_ano) &&
                Number(a.id_grado) === Number(id_grado) &&
                Number(a.id_modalidad) === Number(id_modalidad) &&
                Number(a.id_titulo || 0) === Number(id_titulo || 0) &&
                (!id_seccion || Number(a.id_seccion) === Number(id_seccion)) &&
                Number(a.id_componente) === Number(item.id_componente)
            );
            if (!tieneAsignatura) return;
        }

        if (!unicos.has(item.id_componente)) unicos.set(item.id_componente, item);
    });
    return Array.from(unicos.values());
}

async function obtenerAsignacionesOrdenanzaEval(id_ano) {
    let query = supabaseClient
        .from('ordenanzas_evaluacion_grado_tabla')
        .select(`
            id_asignacion_ordenanza, id_ano, id_modalidad, id_titulo, id_grado, id_ordenanza, id_ordenanza_curricular, id_forma_evaluacion, minimo_aprobatorio,
            ano_escolar_tabla(ano_escolar),
            modalidades_tabla(modalidad),
            titulo_tabla(*),
            grados_tabla(grado),
            formas_evaluacion_tabla(id_forma_evaluacion, forma_evaluacion),
            ord_eval:ordenanzas_tabla!fk_oeg_ordenanza(id_forma_evaluacion, ordenanza, minimo_aprobatorio, formas_evaluacion_tabla(forma_evaluacion)),
            ord_curr:ordenanzas_tabla!fk_oeg_ordenanza_curricular(ordenanza)
        `)
        .eq('activo', true);

    if (id_ano) query = query.eq('id_ano', id_ano);
    const { data, error } = await query.order('id_asignacion_ordenanza', { ascending: false });
    if (error) throw error;
    return data || [];
}

async function obtenerOrdenanzaEvaluacionGrado({ id_ano, id_modalidad, id_titulo, id_grado }) {
    const { data, error } = await supabaseClient
        .from('ordenanzas_evaluacion_grado_tabla')
        .select(`
            id_ordenanza, id_ordenanza_curricular, id_forma_evaluacion, minimo_aprobatorio,
            formas_evaluacion_tabla ( id_forma_evaluacion, forma_evaluacion ),
            ordenanzas_tabla!fk_oeg_ordenanza (
                id_ordenanza, ordenanza, descripcion, id_forma_evaluacion, minimo_aprobatorio,
                formas_evaluacion_tabla ( id_forma_evaluacion, forma_evaluacion )
            ),
            ord_curr:ordenanzas_tabla!fk_oeg_ordenanza_curricular ( ordenanza )
        `)
        .match({ id_ano, id_modalidad, id_titulo, id_grado, activo: true });

    if (error) throw error;
    if (!data?.length) return null;

    const base = data[0].ordenanzas_tabla;
    const idFormaFinal = data[0].id_forma_evaluacion ?? base.id_forma_evaluacion;
    const formaObjFinal = data[0].formas_evaluacion_tabla || base.formas_evaluacion_tabla;
    const minimoFinal = data[0].minimo_aprobatorio ?? base.minimo_aprobatorio ?? 70;

    const evaluaciones = [...new Set(data.map(d => d.ordenanzas_tabla?.ordenanza).filter(Boolean))];
    const curriculares = [...new Set(data.map(d => d.ord_curr?.ordenanza).filter(Boolean))];

    return {
        ...base,
        ordenanza: evaluaciones.join(' / '),
        id_forma_evaluacion: idFormaFinal,
        formas_evaluacion_tabla: formaObjFinal,
        minimo_aprobatorio: Number(minimoFinal),
        ordenanzas_curriculares_texto: curriculares.join(' / ')
    };
}

async function obtenerPlantillaYControlCalif({ id_ano, id_forma_evaluacion }) {
    const [resCampos, resControl] = await Promise.all([
        supabaseClient
            .from('plantilla_evaluacion_campos_tabla')
            .select('*')
            .match({ id_forma_evaluacion, activo: true })
            .order('orden', { ascending: true }),
        supabaseClient
            .from('control_periodos_ano_tabla')
            .select('id_campo, cerrado')
            .eq('id_ano', id_ano)
    ]);

    if (resCampos.error) throw resCampos.error;
    if (resControl.error) throw resControl.error;

    const cerradosSet = new Set(
        (resControl.data || []).filter(c => c.cerrado).map(c => c.id_campo)
    );

    const campos = (resCampos.data || []).map(c => ({
        ...c,
        cerrado: cerradosSet.has(c.id_campo)
    }));

    return campos;
}

async function obtenerEstudiantesYNotasVertical({ id_ano, id_modalidad, id_titulo, id_grado, id_seccion, id_componente, ciclo }) {
    const { data: inscritos, error: errInsc } = await supabaseClient
        .from('estudiantes_inscritos_tabla')
        .select('id_inscripcion, numero_orden, id_condicion_academica, condicion_academica_tabla!estudiantes_inscritos_tabla_id_condicion_academica_fkey ( condicion_academica ), estudiantes_tabla ( * )')
        .match({ id_ano, id_modalidad, id_titulo, id_grado, id_seccion, activo: true })
        .order('numero_orden', { ascending: true, nullsFirst: false });

    if (errInsc) throw errInsc;
    if (!inscritos?.length) return [];

    const ids = inscritos.map(i => i.id_inscripcion);
    const { data: encabezados, error: errEnc } = await supabaseClient
        .from('calificaciones_encabezado_tabla')
        .select(`
            id_calificacion, id_inscripcion, situacion_final,
            calificaciones_valores_tabla ( id_campo, valor, id_calendario_eval, plantilla_evaluacion_campos_tabla ( codigo_campo ) )
        `)
        .eq('id_componente', id_componente)
        .eq('ciclo', ciclo)
        .in('id_inscripcion', ids);

    if (errEnc) throw errEnc;

    const mapa = new Map();
    (encabezados || []).forEach(enc => {
        const valores = {};
        (enc.calificaciones_valores_tabla || [])
            .filter(v => v.id_calendario_eval === null)
            .forEach(v => {
                const cod = v.plantilla_evaluacion_campos_tabla?.codigo_campo;
                if (cod) valores[cod] = v.valor;
            });
        mapa.set(enc.id_inscripcion, { ...enc, valores });
    });

    return inscritos.map(est => ({ ...est, registro: mapa.get(est.id_inscripcion) || null }));
}

async function guardarNotasVerticalBD(listaEstudiantes) {
    // 1. Guardar/actualizar encabezados
    const encabezadosPayload = listaEstudiantes.map(e => e.encabezado);
    const { data: encGuardados, error: errEnc } = await supabaseClient
        .from('calificaciones_encabezado_tabla')
        .upsert(encabezadosPayload, { onConflict: 'id_inscripcion,id_componente,ciclo' })
        .select('id_calificacion, id_inscripcion');

    if (errEnc) throw errEnc;

    const mapaIdCalif = new Map((encGuardados || []).map(g => [g.id_inscripcion, g.id_calificacion]));
    const idsCalificacion = Array.from(mapaIdCalif.values());
    if (!idsCalificacion.length) return;

    // 2. Consultar valores regulares existentes (id_calendario_eval IS NULL)
    const { data: existentes, error: errExist } = await supabaseClient
        .from('calificaciones_valores_tabla')
        .select('id_valor, id_calificacion, id_campo')
        .in('id_calificacion', idsCalificacion)
        .is('id_calendario_eval', null);

    if (errExist) throw errExist;

    const mapaExistentes = new Map(
        (existentes || []).map(x => [`${x.id_calificacion}_${x.id_campo}`, x.id_valor])
    );

    const aInsertar = [];
    const aActualizar = [];

    listaEstudiantes.forEach(e => {
        const id_calificacion = mapaIdCalif.get(e.encabezado.id_inscripcion);
        if (!id_calificacion) return;

        e.valores.forEach(v => {
            const idValorExistente = mapaExistentes.get(`${id_calificacion}_${v.id_campo}`);
            if (idValorExistente) {
                aActualizar.push({ id_valor: idValorExistente, valor: v.valor });
            } else {
                aInsertar.push({
                    id_calificacion,
                    id_campo: v.id_campo,
                    valor: v.valor,
                    id_calendario_eval: null
                });
            }
        });
    });

    // 3. Insertar nuevos y actualizar existentes sin tocar pendientes
    if (aInsertar.length > 0) {
        const { error: errIns } = await supabaseClient
            .from('calificaciones_valores_tabla')
            .insert(aInsertar);
        if (errIns) throw errIns;
    }

    for (const item of aActualizar) {
        const { error: errUpd } = await supabaseClient
            .from('calificaciones_valores_tabla')
            .update({ valor: item.valor })
            .eq('id_valor', item.id_valor);
        if (errUpd) throw errUpd;
    }
}

async function obtenerOrdenanzasPorTipo(palabraClave) {
    const { data, error } = await supabaseClient
        .from('ordenanzas_tabla')
        .select(`
            id_ordenanza, ordenanza, descripcion, minimo_aprobatorio,
            formas_evaluacion_tabla(forma_evaluacion),
            ordenanzas_tipos_tabla(id_tipo_ordenanza, tipos_ordenanza_tabla(tipo_ordenanza))
        `)
        .eq('activo', true)
        .order('ordenanza');

    if (error) throw error;

    const clave = String(palabraClave || '').toUpperCase().trim();
    const idBuscado = clave.includes('CURRICULAR') ? 1 : (clave.includes('EVALU') ? 2 : null);

    const filtradas = (data || []).filter(o =>
        o.ordenanzas_tipos_tabla?.some(r =>
            (idBuscado && Number(r.id_tipo_ordenanza) === idBuscado) ||
            r.tipos_ordenanza_tabla?.tipo_ordenanza?.toUpperCase().includes(clave)
        )
    );

    return filtradas.length > 0 ? filtradas : (data || []);
}

async function guardarAsignacionOrdenanzaEvalBD(datos) {
    const { data, error } = await supabaseClient
        .from('ordenanzas_evaluacion_grado_tabla')
        .upsert([datos], { onConflict: 'id_ano,id_modalidad,id_titulo,id_grado,id_ordenanza,id_ordenanza_curricular' })
        .select();

    if (error) throw error;
    return data;
}

async function eliminarAsignacionOrdenanzaEvalBD(id) {
    const { error } = await supabaseClient
        .from('ordenanzas_evaluacion_grado_tabla')
        .delete()
        .eq('id_asignacion_ordenanza', id);

    if (error) throw error;
}

// =====================================================
// CONFIGURACIÓN: PLANTILLAS Y CONTROL DE PERÍODOS
// =====================================================
async function obtenerFormasEvaluacionActivas() {
    const { data, error } = await supabaseClient
        .from('formas_evaluacion_tabla')
        .select('*')
        .eq('activo', true)
        .order('id_forma_evaluacion');
    if (error) throw error;
    return data || [];
}

async function obtenerCamposPlantillaPorForma(id_forma_evaluacion) {
    const { data, error } = await supabaseClient
        .from('plantilla_evaluacion_campos_tabla')
        .select('*')
        .eq('id_forma_evaluacion', id_forma_evaluacion)
        .order('orden', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function guardarCampoPlantillaBD(datos) {
    const { data, error } = await supabaseClient
        .from('plantilla_evaluacion_campos_tabla')
        .upsert([datos], { onConflict: 'id_forma_evaluacion,codigo_campo' })
        .select();
    if (error) throw error;
    return data;
}

async function cambiarEstadoCampoPlantillaBD(id_campo, activo) {
    const { error } = await supabaseClient
        .from('plantilla_evaluacion_campos_tabla')
        .update({ activo })
        .eq('id_campo', id_campo);
    if (error) throw error;
}

async function guardarControlPeriodoBD({ id_ano, id_campo, cerrado }) {
    const { error } = await supabaseClient
        .from('control_periodos_ano_tabla')
        .upsert([{
            id_ano,
            id_campo,
            cerrado,
            fecha_cierre: cerrado ? new Date().toISOString() : null
        }], { onConflict: 'id_ano,id_campo' });
    if (error) throw error;
}


