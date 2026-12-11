async function obtenerCatalogoDispositivosActivos() {
    const { data, error } = await supabaseClient
        .from('catalogo_dispositivos_tabla')
        .select('*')
        .eq('activo', true)
        .order('id_dispositivo', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function obtenerCatalogoAutorizacionesActivas() {
    const { data, error } = await supabaseClient
        .from('catalogo_autorizaciones_tabla')
        .select('*')
        .eq('activo', true)
        .order('id_autorizacion', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function obtenerDispositivosYAutorizacionesEstudiante(idEstudiante) {
    const [resDisp, resAut] = await Promise.all([
        supabaseClient.from('estudiantes_dispositivos_tabla').select('*').eq('id_estudiante', idEstudiante),
        supabaseClient.from('estudiantes_autorizaciones_tabla').select('*').eq('id_estudiante', idEstudiante)
    ]);
    if (resDisp.error) throw resDisp.error;
    if (resAut.error) throw resAut.error;
    return {
        dispositivos: resDisp.data || [],
        autorizaciones: resAut.data || []
    };
}

async function guardarDispositivosYAutorizacionesEstudianteBD(idEstudiante, dispositivosSeleccionados, autorizacionesSeleccionadas) {
    // 1. Sincronizar Dispositivos
    const { error: errDelDisp } = await supabaseClient
        .from('estudiantes_dispositivos_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);
    if (errDelDisp) throw errDelDisp;

    if (dispositivosSeleccionados && dispositivosSeleccionados.length > 0) {
        const filasDisp = dispositivosSeleccionados.map(d => ({
            id_estudiante: idEstudiante,
            id_dispositivo: Number(d.id_dispositivo),
            observacion: d.observacion || null
        }));
        const { error: errInsDisp } = await supabaseClient
            .from('estudiantes_dispositivos_tabla')
            .insert(filasDisp);
        if (errInsDisp) throw errInsDisp;
    }

    // 2. Sincronizar Autorizaciones
    const { error: errDelAut } = await supabaseClient
        .from('estudiantes_autorizaciones_tabla')
        .delete()
        .eq('id_estudiante', idEstudiante);
    if (errDelAut) throw errDelAut;

    if (autorizacionesSeleccionadas && autorizacionesSeleccionadas.length > 0) {
        const filasAut = autorizacionesSeleccionadas.map(a => ({
            id_estudiante: idEstudiante,
            id_autorizacion: Number(a.id_autorizacion),
            autorizado: !!a.autorizado,
            observacion: a.observacion || null
        }));
        const { error: errInsAut } = await supabaseClient
            .from('estudiantes_autorizaciones_tabla')
            .insert(filasAut);
        if (errInsAut) throw errInsAut;
    }
}

// =========================================================
// MANTENIMIENTO DE CATÁLOGO: DISPOSITIVOS ELECTRÓNICOS
// =========================================================
async function obtenerTodosDispositivosCat() {
    const { data, error } = await supabaseClient
        .from('catalogo_dispositivos_tabla')
        .select('*')
        .order('id_dispositivo', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function crearDispositivoCat(nombre) {
    const { data, error } = await supabaseClient
        .from('catalogo_dispositivos_tabla')
        .insert([{ nombre_dispositivo: nombre.trim(), activo: true }])
        .select();
    if (error) throw error;
    return data[0];
}

async function actualizarDispositivoCat(idDispositivo, campos) {
    const { data, error } = await supabaseClient
        .from('catalogo_dispositivos_tabla')
        .update(campos)
        .eq('id_dispositivo', Number(idDispositivo))
        .select();
    if (error) throw error;
    return data;
}


// =========================================================
// MANTENIMIENTO DE CATÁLOGO: AUTORIZACIONES Y CONSENTIMIENTOS
// =========================================================
async function obtenerTodasAutorizacionesCat() {
    const { data, error } = await supabaseClient
        .from('catalogo_autorizaciones_tabla')
        .select('*')
        .order('id_autorizacion', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function crearAutorizacionCat(nombre, descripcion) {
    const { data, error } = await supabaseClient
        .from('catalogo_autorizaciones_tabla')
        .insert([{
            nombre_autorizacion: nombre.trim(),
            descripcion: descripcion ? descripcion.trim() : null,
            activo: true
        }])
        .select();
    if (error) throw error;
    return data[0];
}

async function actualizarAutorizacionCat(idAutorizacion, campos) {
    const { error } = await supabaseClient
        .from('catalogo_autorizaciones_tabla')
        .update(campos)
        .eq('id_autorizacion', idAutorizacion);
    if (error) throw error;
}


