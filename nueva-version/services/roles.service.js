async function obtenerRoles() {
    const { data, error } = await supabaseClient
        .from('roles_tabla')
        .select('id_rol, nombre_rol, activo')
        .order('nombre_rol', { ascending: true });

    if (error) {
        console.error('Error al obtener roles:', error);
        return [];
    }
    return data || [];
}

async function crearRol(datosRol) {
    const { data, error } = await supabaseClient
        .from('roles_tabla')
        .insert([datosRol])
        .select();

    return { data, error };
}

async function actualizarRol(idRol, datosRol) {
    const { data, error } = await supabaseClient
        .from('roles_tabla')
        .update(datosRol)
        .eq('id_rol', idRol)
        .select();

    return { data, error };
}

window.obtenerRoles = obtenerRoles;
window.crearRol = crearRol;
window.actualizarRol = actualizarRol;
