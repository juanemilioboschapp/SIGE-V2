// ==========================================
// SERVICIO DE GESTIÓN DE PERSONAL
// ==========================================

async function obtenerTodoElPersonal() {
  const { data, error } = await supabaseClient
    .from('personal_tabla')
    .select(`
      *,
      tipos_sangre_tabla(tipo_sangre),
      provincias_tabla(provincia),
      municipios_tabla(municipio),
      sectores_tabla(sector),
      areas_formacion_tabla(area_formacion),
      areas_trabajo_tabla(area_trabajo),
      departamentos_tabla(departamento),
      condiciones_laborales_tabla(condicion_laboral),
      funciones_personal_tabla(funcion),
      centros_educativos(id_centro, codigo_sigerd, nombre),
      personal_postgrados_tabla(
        id_personal_postgrado,
        id_postgrado,
        anio_graduacion,
        institucion,
        fecha_inicio_postgrado,
        fecha_fin_postgrado,
        ciudad_postgrado,
        activo,
        postgrados_tabla(nombre_postgrado, nivel)
      )
    `)
    .order('primer_nombre_empleado', { ascending: true });

  if (error) { console.error(error); return []; }
  return data;
}

async function guardarFichaPersonal(idPersonal, datosPersonal, listaPostgrados) {
  let resPersonal;

  if (idPersonal) {
    resPersonal = await supabaseClient
      .from('personal_tabla')
      .update(datosPersonal)
      .eq('id_personal', idPersonal)
      .select()
      .single();
  } else {
    resPersonal = await supabaseClient
      .from('personal_tabla')
      .insert([datosPersonal])
      .select()
      .single();
  }

  if (resPersonal.error) return resPersonal;

  const idGuardado = resPersonal.data.id_personal;

  // Sincronizar postgrados: limpiar anteriores si es edición e insertar los actuales
  if (idPersonal) {
    await supabaseClient
      .from('personal_postgrados_tabla')
      .delete()
      .eq('id_personal', idGuardado);
  }

  if (listaPostgrados && listaPostgrados.length > 0) {
    const filasPostgrados = listaPostgrados.map(pg => ({
      id_personal: idGuardado,
      id_postgrado: pg.id_postgrado,
      anio_graduacion: pg.anio_graduacion || null,
      institucion: pg.institucion || null,
      fecha_inicio_postgrado: pg.fecha_inicio_postgrado || null,
      fecha_fin_postgrado: pg.fecha_fin_postgrado || null,
      ciudad_postgrado: pg.ciudad_postgrado || null,
      activo: true
    }));

    const resPg = await supabaseClient
      .from('personal_postgrados_tabla')
      .insert(filasPostgrados);

    if (resPg.error) return resPg;
  }

  return resPersonal;
}

async function cambiarEstadoPersonal(idPersonal, activo) {
  return await supabaseClient
    .from('personal_tabla')
    .update({ personal_activo: activo })
    .eq('id_personal', idPersonal);
}
