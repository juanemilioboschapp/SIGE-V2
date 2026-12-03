// ==================== VACUNAS ====================
async function obtenerVacunas() {
    const { data, error } = await supabaseClient
        .from('vacunas_tabla')
        .select('*')
        .order('vacuna');
    if (error) { console.error(error); return []; }
    return data;
}

async function guardarVacuna(vacuna) {
    const { error } = await supabaseClient
        .from('vacunas_tabla')
        .insert([{ vacuna: vacuna, activo: true }]);
    if (error) throw error;
}

async function actualizarVacuna(id, vacuna) {
    const { error } = await supabaseClient
        .from('vacunas_tabla')
        .update({ vacuna: vacuna })
        .eq('id_vacuna', id);
    if (error) throw error;
}

async function existeVacuna(vacuna, idExcluir = null) {
    const { data } = await supabaseClient
        .from('vacunas_tabla')
        .select('id_vacuna')
        .ilike('vacuna', vacuna);
    return (data || []).some(item => item.id_vacuna !== idExcluir);
}

async function cambiarEstadoVacuna(id, activo) {
    const { error } = await supabaseClient
        .from('vacunas_tabla')
        .update({ activo: activo })
        .eq('id_vacuna', id);
    if (error) throw error;
}

// ==================== ENFERMEDADES ====================
async function obtenerEnfermedades() {
    const { data, error } = await supabaseClient
        .from('enfermedades_tabla')
        .select('*')
        .order('enfermedad');
    if (error) { console.error(error); return []; }
    return data;
}

async function guardarEnfermedad(enfermedad) {
    const { error } = await supabaseClient
        .from('enfermedades_tabla')
        .insert([{ enfermedad: enfermedad, activo: true }]);
    if (error) throw error;
}

async function actualizarEnfermedad(id, enfermedad) {
    const { error } = await supabaseClient
        .from('enfermedades_tabla')
        .update({ enfermedad: enfermedad })
        .eq('id_enfermedad', id);
    if (error) throw error;
}

async function existeEnfermedad(enfermedad, idExcluir = null) {
    const { data } = await supabaseClient
        .from('enfermedades_tabla')
        .select('id_enfermedad')
        .ilike('enfermedad', enfermedad);
    return (data || []).some(item => item.id_enfermedad !== idExcluir);
}

async function cambiarEstadoEnfermedad(id, activo) {
    const { error } = await supabaseClient
        .from('enfermedades_tabla')
        .update({ activo: activo })
        .eq('id_enfermedad', id);
    if (error) throw error;
}
