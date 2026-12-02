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

async function obtenerPermisosDisponibles() {
    const { data, error } = await supabaseClient
        .from('permisos_tabla')
        .select('id_permiso, modulo, accion, activo')
        .eq('activo', true)
        .eq('accion', 'ver')
        .order('id_permiso', { ascending: true });

    if (error) {
        console.error('Error al obtener permisos:', error);
        return [];
    }
    return data || [];
}

async function obtenerPermisosPorRol(idRol) {
    const { data, error } = await supabaseClient
        .from('rol_permisos_tabla')
        .select('id_permiso, activo')
        .eq('id_rol', idRol)
        .eq('activo', true);

    if (error) {
        console.error('Error al obtener permisos del rol:', error);
        return [];
    }
    return (data || []).map(item => item.id_permiso);
}

async function guardarPermisosRol(idRol, idsPermisosActivos, todosLosPermisos) {
    const registros = todosLosPermisos.map(permiso => ({
        id_rol: idRol,
        id_permiso: permiso.id_permiso,
        activo: idsPermisosActivos.includes(permiso.id_permiso)
    }));

    const { error } = await supabaseClient
        .from('rol_permisos_tabla')
        .upsert(registros, { onConflict: 'id_rol,id_permiso' });

    return { error };
}

window.obtenerPermisosDisponibles = obtenerPermisosDisponibles;
window.obtenerPermisosPorRol = obtenerPermisosPorRol;
window.guardarPermisosRol = guardarPermisosRol;
window.obtenerRoles = obtenerRoles;
window.crearRol = crearRol;
window.actualizarRol = actualizarRol;
