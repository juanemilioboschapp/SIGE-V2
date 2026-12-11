// =========================================================
// SERVICIO DE MANTENIMIENTO TERRITORIAL (PROVINCIAS, MUNICIPIOS, SECTORES)
// =========================================================

// --- PROVINCIAS ---
async function obtenerTodasProvinciasCat() {
    const { data, error } = await supabaseClient
        .from('provincias_tabla')
        .select('*')
        .order('provincia', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function crearProvinciaCat(nombre) {
    const { data, error } = await supabaseClient
        .from('provincias_tabla')
        .insert([{ provincia: nombre.trim(), activo: true }])
        .select()
        .single();
    if (error) throw error;
    return data;
}

async function actualizarProvinciaCat(idProvincia, campos) {
    const { data, error } = await supabaseClient
        .from('provincias_tabla')
        .update(campos)
        .eq('id_provincia', idProvincia)
        .select()
        .single();
    if (error) throw error;
    return data;
}

// --- MUNICIPIOS ---
async function obtenerMunicipiosPorProvinciaCat(idProvincia) {
    if (!idProvincia) return [];
    const { data, error } = await supabaseClient
        .from('municipios_tabla')
        .select('*')
        .eq('id_provincia', Number(idProvincia))
        .order('municipio', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function crearMunicipioCat(idProvincia, nombre) {
    const { data, error } = await supabaseClient
        .from('municipios_tabla')
        .insert([{
            id_provincia: Number(idProvincia),
            municipio: nombre.trim(),
            activo: true
        }])
        .select()
        .single();
    if (error) throw error;
    return data;
}

async function actualizarMunicipioCat(idMunicipio, campos) {
    const { data, error } = await supabaseClient
        .from('municipios_tabla')
        .update(campos)
        .eq('id_municipio', idMunicipio)
        .select()
        .single();
    if (error) throw error;
    return data;
}

// --- SECTORES / BARRIOS ---
async function obtenerSectoresPorMunicipioCat(idMunicipio) {
    if (!idMunicipio) return [];
    const { data, error } = await supabaseClient
        .from('sectores_tabla')
        .select('*')
        .eq('id_municipio', Number(idMunicipio))
        .order('sector', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function crearSectorCat(idMunicipio, nombre) {
    const { data, error } = await supabaseClient
        .from('sectores_tabla')
        .insert([{
            id_municipio: Number(idMunicipio),
            sector: nombre.trim(),
            activo: true
        }])
        .select()
        .single();
    if (error) throw error;
    return data;
}

async function actualizarSectorCat(idSector, campos) {
    const { data, error } = await supabaseClient
        .from('sectores_tabla')
        .update(campos)
        .eq('id_sector', idSector)
        .select()
        .single();
    if (error) throw error;
    return data;
}
