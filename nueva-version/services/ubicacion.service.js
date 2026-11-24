// ==========================================
// SERVICIO DE UBICACIÓN GEOGRÁFICA
// ==========================================

async function obtenerProvincias() {
  const { data, error } = await supabaseClient
    .from('provincias_tabla')
    .select('*')
    .order('provincia', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}

async function guardarProvincia(id, provincia) {
  return id
    ? await supabaseClient.from('provincias_tabla').update({ provincia }).eq('id_provincia', id)
    : await supabaseClient.from('provincias_tabla').insert([{ provincia, activo: true }]);
}

async function cambiarEstadoProvincia(id, activo) {
  return await supabaseClient.from('provincias_tabla').update({ activo }).eq('id_provincia', id);
}

async function obtenerMunicipios(idProvincia = null) {
  let query = supabaseClient
    .from('municipios_tabla')
    .select('id_municipio, municipio, activo, id_provincia, provincias_tabla(provincia)')
    .order('municipio', { ascending: true });

  if (idProvincia) query = query.eq('id_provincia', idProvincia).eq('activo', true);

  const { data, error } = await query;
  if (error) { console.error(error); return []; }

  // Ordenar primero por Provincia (A-Z) y luego por Municipio (A-Z)
  return data.sort((a, b) => {
    const provA = a.provincias_tabla?.provincia || '';
    const provB = b.provincias_tabla?.provincia || '';
    const cmpProv = provA.localeCompare(provB, 'es');
    return cmpProv !== 0 ? cmpProv : a.municipio.localeCompare(b.municipio, 'es');
  });
}


async function guardarMunicipio(id, id_provincia, municipio) {
  return id
    ? await supabaseClient.from('municipios_tabla').update({ id_provincia, municipio }).eq('id_municipio', id)
    : await supabaseClient.from('municipios_tabla').insert([{ id_provincia, municipio, activo: true }]);
}

async function cambiarEstadoMunicipio(id, activo) {
  return await supabaseClient.from('municipios_tabla').update({ activo }).eq('id_municipio', id);
}

async function obtenerSectores() {
  const { data, error } = await supabaseClient
    .from('sectores_tabla')
    .select('id_sector, sector, activo, id_municipio, municipios_tabla(municipio, id_provincia, provincias_tabla(provincia))')
    .order('sector', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}

async function guardarSector(id, id_municipio, sector) {
  return id
    ? await supabaseClient.from('sectores_tabla').update({ id_municipio, sector }).eq('id_sector', id)
    : await supabaseClient.from('sectores_tabla').insert([{ id_municipio, sector, activo: true }]);
}

async function cambiarEstadoSector(id, activo) {
  return await supabaseClient.from('sectores_tabla').update({ activo }).eq('id_sector', id);
}
