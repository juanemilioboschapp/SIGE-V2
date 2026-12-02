// ==========================================
// SERVICIO DE FORMACIÓN Y SALUD (CATÁLOGOS)
// ==========================================

// 1. ÁREAS DE FORMACIÓN
async function obtenerAreasFormacion() {
  const { data, error } = await supabaseClient
    .from('areas_formacion_tabla')
    .select('*')
    .order('area_formacion', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarAreaFormacion(id, area_formacion) {
  return id
    ? await supabaseClient.from('areas_formacion_tabla').update({ area_formacion }).eq('id_area_formacion', id)
    : await supabaseClient.from('areas_formacion_tabla').insert([{ area_formacion, activo: true }]);
}
async function cambiarEstadoAreaFormacion(id, activo) {
  return await supabaseClient.from('areas_formacion_tabla').update({ activo }).eq('id_area_formacion', id);
}

// 2. POSTGRADOS
async function obtenerPostgrados() {
  const { data, error } = await supabaseClient
    .from('postgrados_tabla')
    .select('*')
    .order('nombre_postgrado', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarPostgrado(id, nombre_postgrado, nivel) {
  return id
    ? await supabaseClient.from('postgrados_tabla').update({ nombre_postgrado, nivel }).eq('id_postgrado', id)
    : await supabaseClient.from('postgrados_tabla').insert([{ nombre_postgrado, nivel, activo: true }]);
}
async function cambiarEstadoPostgrado(id, activo) {
  return await supabaseClient.from('postgrados_tabla').update({ activo }).eq('id_postgrado', id);
}

// 3. TIPOS DE SANGRE
async function obtenerTiposSangre() {
  const { data, error } = await supabaseClient
    .from('tipos_sangre_tabla')
    .select('*')
    .order('tipo_sangre', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarTipoSangre(id, tipo_sangre) {
  return id
    ? await supabaseClient.from('tipos_sangre_tabla').update({ tipo_sangre }).eq('id_tipo_sangre', id)
    : await supabaseClient.from('tipos_sangre_tabla').insert([{ tipo_sangre, activo: true }]);
}
async function cambiarEstadoTipoSangre(id, activo) {
  return await supabaseClient.from('tipos_sangre_tabla').update({ activo }).eq('id_tipo_sangre', id);
}
