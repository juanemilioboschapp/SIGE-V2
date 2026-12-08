// Diccionario global en memoria cargado desde Supabase
window.DICCIONARIO_ORTOGRAFIA_BD = {};

// Cargar palabras activas en memoria al iniciar la app
async function inicializarDiccionarioOrtografiaGlobal() {
    try {
        const { data, error } = await supabaseClient
            .from('catalogo_ortografia_tabla')
            .select('palabra_incorrecta, palabra_correcta')
            .eq('activo', true);

        if (error) throw error;

        const mapa = {};
        (data || []).forEach(item => {
            mapa[item.palabra_incorrecta.toLowerCase().trim()] = item.palabra_correcta.trim();
        });
        window.DICCIONARIO_ORTOGRAFIA_BD = mapa;
    } catch (error) {
        console.error('Error cargando diccionario de ortografía:', error);
    }
}

// Obtener todas las reglas para el mantenimiento
async function obtenerTodasReglasOrtografia() {
    const { data, error } = await supabaseClient
        .from('catalogo_ortografia_tabla')
        .select('*')
        .order('palabra_incorrecta', { ascending: true });

    if (error) throw error;
    return data || [];
}

// Crear una nueva regla ortográfica
async function crearReglaOrtografia(incorrecta, correcta) {
    const clave = incorrecta.toLowerCase().trim();
    const valor = correcta.trim();

    const { data, error } = await supabaseClient
        .from('catalogo_ortografia_tabla')
        .insert([{
            palabra_incorrecta: clave,
            palabra_correcta: valor,
            activo: true
        }])
        .select();

    if (error) throw error;

    // Actualizar diccionario en memoria al instante
    window.DICCIONARIO_ORTOGRAFIA_BD[clave] = valor;
    return data[0];
}

// Actualizar regla existente
async function actualizarReglaOrtografia(idOrtografia, campos) {
    const { error } = await supabaseClient
        .from('catalogo_ortografia_tabla')
        .update(campos)
        .eq('id_ortografia', idOrtografia);

    if (error) throw error;
    await inicializarDiccionarioOrtografiaGlobal();
}

// Eliminar regla
async function eliminarReglaOrtografia(idOrtografia) {
    const { error } = await supabaseClient
        .from('catalogo_ortografia_tabla')
        .delete()
        .eq('id_ortografia', idOrtografia);

    if (error) throw error;
    await inicializarDiccionarioOrtografiaGlobal();
}