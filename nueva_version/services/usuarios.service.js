async function obtenerUsuarios() {
    const { data, error } = await supabaseClient
        .from('usuarios_tabla')
        .select(`
            id_usuario, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido,
            id_rol, id_personal, activo, email,
            roles_tabla ( nombre_rol ),
            personal_tabla!usuarios_tabla_id_personal_fkey ( id_personal, primer_nombre_empleado, primer_apellido_empleado )
        `)
        .order('primer_apellido', { ascending: true });

    if (error) {
        console.error('Error al obtener usuarios:', error);
        return [];
    }
    return data || [];
}

async function obtenerPersonalActivoParaUsuario() {
    const { data, error } = await supabaseClient
        .from('personal_tabla')
        .select('id_personal, primer_nombre_empleado, segundo_nombre_empleado, primer_apellido_empleado, segundo_apellido_empleado, correo_institucional, correo_personal')
        .eq('personal_activo', true)
        .order('primer_apellido_empleado', { ascending: true });

    if (error) {
        console.error('Error al obtener personal:', error);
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

async function enviarCorreoRestablecimientoClave(email) {
    const urlRedireccion = `${window.location.origin}/SIGE-V2/nueva-version/restablecer-clave.html`;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: urlRedireccion
    });
    return { error };
}

async function cambiarClaveDirectaAdmin(email, nuevaPassword) {
    const { data, error } = await supabaseClient.functions.invoke('cambiar-clave-usuario', {
        body: { email, nuevaPassword }
    });
    return { data, error };
}

async function cambiarEstadoUsuarioSistema(idUsuario, activo) {
    const { data, error } = await supabaseClient
        .from('usuarios_tabla')
        .update({ activo: Boolean(activo) })
        .eq('id_usuario', Number(idUsuario))
        .select();

    return { data, error };
}

async function enviarCorreoRestablecimientoClave(email) {
    const urlRedireccion = `${window.location.origin}/SIGE-V2/nueva_version/restablecer-clave.html`;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: urlRedireccion
    });
    return { error };
}

window.cambiarEstadoUsuarioSistema = cambiarEstadoUsuarioSistema;
window.enviarCorreoRestablecimientoClave = enviarCorreoRestablecimientoClave;


window.enviarCorreoRestablecimientoClave = enviarCorreoRestablecimientoClave;
window.cambiarClaveDirectaAdmin = cambiarClaveDirectaAdmin;
window.obtenerUsuarios = obtenerUsuarios;
window.obtenerRolesActivos = obtenerRolesActivos;
window.crearUsuarioSistema = crearUsuarioSistema;
window.actualizarUsuarioSistema = actualizarUsuarioSistema;
window.obtenerPersonalActivoParaUsuario = obtenerPersonalActivoParaUsuario;
