// ==========================================
// SERVICIO DE ESTRUCTURA LABORAL (CATÁLOGOS)
// ==========================================

// 1. ÁREAS DE TRABAJO
async function obtenerAreasTrabajo() {
  const { data, error } = await supabaseClient
    .from('areas_trabajo_tabla')
    .select('*')
    .order('area_trabajo', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarAreaTrabajo(id, area_trabajo) {
  return id
    ? await supabaseClient.from('areas_trabajo_tabla').update({ area_trabajo }).eq('id_area_trabajo', id)
    : await supabaseClient.from('areas_trabajo_tabla').insert([{ area_trabajo, activo: true }]);
}
async function cambiarEstadoAreaTrabajo(id, activo) {
  return await supabaseClient.from('areas_trabajo_tabla').update({ activo }).eq('id_area_trabajo', id);
}

// 2. DEPARTAMENTOS
async function obtenerDepartamentos() {
  const { data, error } = await supabaseClient
    .from('departamentos_tabla')
    .select('*')
    .order('departamento', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarDepartamento(id, departamento) {
  return id
    ? await supabaseClient.from('departamentos_tabla').update({ departamento }).eq('id_departamento', id)
    : await supabaseClient.from('departamentos_tabla').insert([{ departamento, activo: true }]);
}
async function cambiarEstadoDepartamento(id, activo) {
  return await supabaseClient.from('departamentos_tabla').update({ activo }).eq('id_departamento', id);
}

// 3. CONDICIONES LABORALES
async function obtenerCondicionesLaborales() {
  const { data, error } = await supabaseClient
    .from('condiciones_laborales_tabla')
    .select('*')
    .order('condicion_laboral', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarCondicionLaboral(id, condicion_laboral) {
  return id
    ? await supabaseClient.from('condiciones_laborales_tabla').update({ condicion_laboral }).eq('id_condicion_laboral', id)
    : await supabaseClient.from('condiciones_laborales_tabla').insert([{ condicion_laboral, activo: true }]);
}
async function cambiarEstadoCondicionLaboral(id, activo) {
  return await supabaseClient.from('condiciones_laborales_tabla').update({ activo }).eq('id_condicion_laboral', id);
}

// 4. FUNCIONES / CARGOS
async function obtenerFuncionesPersonal() {
  const { data, error } = await supabaseClient
    .from('funciones_personal_tabla')
    .select('*')
    .order('funcion', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}
async function guardarFuncionPersonal(id, funcion) {
  return id
    ? await supabaseClient.from('funciones_personal_tabla').update({ funcion }).eq('id_funcion', id)
    : await supabaseClient.from('funciones_personal_tabla').insert([{ funcion, activo: true }]);
}
async function cambiarEstadoFuncionPersonal(id, activo) {
  return await supabaseClient.from('funciones_personal_tabla').update({ activo }).eq('id_funcion', id);
}
