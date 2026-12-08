// Obtener todos los documentos (activos e inactivos) para mantenimiento
async function obtenerTodosDocumentosCatalogo() {
    const { data, error } = await supabaseClient
        .from('catalogo_documentos_tabla')
        .select('*')
        .order('id_tipo_documento', { ascending: true });

    if (error) throw error;
    return data || [];
}

// Obtener solo los activos (usado en Inscripción y Reinscripción)
async function obtenerCatalogoDocumentosActivos() {
    const { data, error } = await supabaseClient
        .from('catalogo_documentos_tabla')
        .select('*')
        .eq('activo', true)
        .order('obligatorio', { ascending: false })
        .order('nombre_documento');

    if (error) throw error;
    return data || [];
}

// Crear un nuevo tipo de documento
async function crearDocumentoCatalogo(nombreDocumento, esObligatorio) {
    const { data, error } = await supabaseClient
        .from('catalogo_documentos_tabla')
        .insert([{
            nombre_documento: nombreDocumento,
            obligatorio: esObligatorio,
            activo: true
        }])
        .select();

    if (error) throw error;
    return data[0];
}

// Actualizar nombre, obligatoriedad o estado activo
async function actualizarDocumentoCatalogo(idTipoDocumento, campos) {
    const { error } = await supabaseClient
        .from('catalogo_documentos_tabla')
        .update(campos)
        .eq('id_tipo_documento', idTipoDocumento);

    if (error) throw error;
}