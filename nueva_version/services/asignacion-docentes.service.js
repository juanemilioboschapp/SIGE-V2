// ==========================================
// SERVICIO DE ASIGNACIÓN DOCENTE
// ==========================================

async function obtenerAsignacionesDocentes(idAno = null) {
  let query = supabaseClient
    .from('asignacion_docentes_tabla')
    .select(`
      *,
      ano_escolar_tabla(id_ano, ano_escolar),
      personal_tabla(id_personal, primer_nombre_empleado, segundo_nombre_empleado, primer_apellido_empleado, segundo_apellido_empleado, cedula_empleado),
      modalidades_tabla(id_modalidad, modalidad),
      titulo_tabla(id_titulo, titulo),
      grados_tabla(id_grado, grado),
      secciones_tabla(id_seccion, seccion),
      componentes_curriculares_tabla(id_componente, codigo, componente, tipo_componente)
    `)
    .order('id_asignacion', { ascending: false });

  if (idAno) {
    query = query.eq('id_ano', idAno);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error al obtener asignaciones docentes:', error);
    return [];
  }
  return data || [];
}

async function guardarAsignacionDocente(datos, idAsignacion = null) {
  if (idAsignacion) {
    return await supabaseClient
      .from('asignacion_docentes_tabla')
      .update(datos)
      .eq('id_asignacion', idAsignacion)
      .select()
      .single();
  }

  return await supabaseClient
    .from('asignacion_docentes_tabla')
    .insert([datos])
    .select()
    .single();
}

async function cambiarEstadoAsignacionDocente(idAsignacion, activo) {
  return await supabaseClient
    .from('asignacion_docentes_tabla')
    .update({ activo })
    .eq('id_asignacion', idAsignacion);
}

async function eliminarAsignacionDocente(idAsignacion) {
  return await supabaseClient
    .from('asignacion_docentes_tabla')
    .delete()
    .eq('id_asignacion', idAsignacion);
}

async function guardarAsignacionesMasivasCurso(cabecera, listaItems) {
  // 1. Limpiar asignaciones previas de ese curso exacto para evitar conflictos con el UNIQUE
  let delQuery = supabaseClient
    .from('asignacion_docentes_tabla')
    .delete()
    .eq('id_ano', cabecera.id_ano)
    .eq('id_modalidad', cabecera.id_modalidad)
    .eq('id_grado', cabecera.id_grado)
    .eq('id_seccion', cabecera.id_seccion);

  delQuery = cabecera.id_titulo
    ? delQuery.eq('id_titulo', cabecera.id_titulo)
    : delQuery.is('id_titulo', null);

  const resDel = await delQuery;
  if (resDel.error) return resDel;

  // 2. Insertar todas las materias que tengan un docente seleccionado
  const filas = listaItems
    .filter(item => item.id_personal)
    .map(item => ({
      id_ano: cabecera.id_ano,
      id_modalidad: cabecera.id_modalidad,
      id_titulo: cabecera.id_titulo || null,
      id_grado: cabecera.id_grado,
      id_seccion: cabecera.id_seccion,
      id_componente: item.id_componente,
      id_personal: item.id_personal,
      activo: true
    }));

  if (filas.length === 0) return { data: [], error: null };

  return await supabaseClient
    .from('asignacion_docentes_tabla')
    .insert(filas)
    .select();
}
