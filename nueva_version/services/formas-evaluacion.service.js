async function obtenerFormasEvaluacionActivas() {

    const { data, error } =
        await supabaseClient
            .from('formas_evaluacion_tabla')
            .select('*')
            .eq('activo', true)
            .order('forma_evaluacion');

    if (error) {
        throw error;
    }

    return data;
}