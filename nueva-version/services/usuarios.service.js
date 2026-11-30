async function obtenerUsuarios() {
    const { data, error } = await supabaseClient
        .from('usuarios_tabla')
        .select('id_usuario, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, id_rol, activo, email, fecha_creacion, roles_tabla(nombre_rol)')
        .order('primer_apellido', { ascending: true });

    if (error) {
        console.error('Error al obtener usuarios:', error);
        return [];
    }
    return data || [];
}

async function obtenerRolesActivos() {
    const { data, error } = await supabaseClient
        .from('roles_tabla')
        .select('id_rol, nombre_rol')
        .eq('activo', true)
        .order('nombre_rol', { ascending: true });

    if (error) {
        console.error('Error al obtener roles:', error);
        return [];
    }
    return data || [];
}

async function crearUsuarioSistema(datosUsuario, password) {
    // 1. Cliente secundario sin sesión persistente para no cerrar la sesión del admin
    const clienteTemp = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
    });

    const { error: authError } = await clienteTemp.auth.signUp({
        email: datosUsuario.email,
        password: password
    });

    if (authError && !authError.message.toLowerCase().includes('already registered')) {
        return { error: authError };
    }

    // 2. Insertar perfil en usuarios_tabla (sin guardar clave en texto plano)
    const { data, error } = await supabaseClient
        .from('usuarios_tabla')
        .insert([{ ...datosUsuario, password: null }])
        .select();

    return { data, error };
}

async function actualizarUsuarioSistema(idUsuario, datosUsuario) {
    const { data, error } = await supabaseClient
        .from('usuarios_tabla')
        .update(datosUsuario)
        .eq('id_usuario', idUsuario)
        .select();

    return { data, error };
}

window.obtenerUsuarios = obtenerUsuarios;
window.obtenerRolesActivos = obtenerRolesActivos;
window.crearUsuarioSistema = crearUsuarioSistema;
window.actualizarUsuarioSistema = actualizarUsuarioSistema;
