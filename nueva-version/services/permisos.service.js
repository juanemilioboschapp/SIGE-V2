async function obtenerTodosLosPermisos() {
    const { data, error } = await supabaseClient
        .from('permisos_tabla')
        .select('id_permiso, modulo, accion, activo')
        .order('modulo', { ascending: true })
        .order('accion', { ascending: true });

    if (error) {
        console.error('Error al obtener permisos:', error);
        return [];
    }
    return data || [];
}

async function crearPermiso(datosPermiso) {
    const { data, error } = await supabaseClient
        .from('permisos_tabla')
        .insert([datosPermiso])
        .select();

    return { data, error };
}

async function actualizarPermiso(idPermiso, datosPermiso) {
    const { data, error } = await supabaseClient
        .from('permisos_tabla')
        .update(datosPermiso)
        .eq('id_permiso', idPermiso)
        .select();

    return { data, error };
}

window.obtenerTodosLosPermisos = obtenerTodosLosPermisos;
window.crearPermiso = crearPermiso;
window.actualizarPermiso = actualizarPermiso;
