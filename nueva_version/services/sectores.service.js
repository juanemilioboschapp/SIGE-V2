async function obtenerSectoresActivosPorMunicipio(idMunicipio = null) {
    if (!idMunicipio) return [];

    const { data, error } = await supabaseClient
        .from('sectores_tabla')
        .select('*')
        .eq('activo', true)
        .eq('id_municipio', Number(idMunicipio))
        .order('sector', { ascending: true });

    if (error) throw error;
    return data || [];
}

async function crearSectorRapidoBD(idMunicipio, nombreSector) {
    if (!idMunicipio) {
        throw new Error('Primero debe seleccionar un Municipio.');
    }

    const { data, error } = await supabaseClient
        .from('sectores_tabla')
        .insert([{
            id_municipio: Number(idMunicipio),
            sector: nombreSector.trim(),
            activo: true
        }])
        .select()
        .single();
    if (error) throw error;
    return data;
}
