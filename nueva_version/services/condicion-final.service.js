window.CondicionFinalService = {
    async obtenerCatalogoCondiciones() {
        const { data, error } = await supabaseClient
            .from('condicion_academica_tabla')
            .select('id_condicion_academica, condicion_academica')
            .eq('activo', true)
            .order('id_condicion_academica');
        if (error) throw error;
        return data || [];
    },

    async obtenerPorCurso(filtros) {
        const { data, error } = await supabaseClient
            .from('estudiantes_inscritos_tabla')
            .select(`
                id_inscripcion,
                numero_orden,
                id_condicion_academica,
                activo,
                estudiantes_tabla (
                    codigo_sigerd,
                    primer_apellido,
                    segundo_apellido,
                    primer_nombre,
                    segundo_nombre
                )
            `)
            .eq('id_ano', filtros.id_ano)
            .eq('id_modalidad', filtros.id_modalidad)
            .eq('id_titulo', filtros.id_titulo)
            .eq('id_grado', filtros.id_grado)
            .eq('id_seccion', filtros.id_seccion)
            .order('numero_orden', { ascending: true, nullsFirst: false })
            .order('id_inscripcion', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    async buscarPorEstudiante(idAno, termino) {
        const { data, error } = await supabaseClient
            .from('estudiantes_inscritos_tabla')
            .select(`
                id_inscripcion,
                numero_orden,
                id_condicion_academica,
                activo,
                grados_tabla ( grado ),
                secciones_tabla ( seccion ),
                modalidades_tabla ( modalidad ),
                titulo_tabla ( titulo ),
                estudiantes_tabla!inner (
                    codigo_sigerd,
                    primer_apellido,
                    segundo_apellido,
                    primer_nombre,
                    segundo_nombre
                )
            `)
            .eq('id_ano', idAno)
            .or(`codigo_sigerd.ilike.%${termino}%,primer_nombre.ilike.%${termino}%,primer_apellido.ilike.%${termino}%`, { foreignTable: 'estudiantes_tabla' })
            .limit(20);

        if (error) throw error;
        return data || [];
    },

    async guardarCambiosMasivos(registros) {
        const promesas = registros.map(r =>
            supabaseClient
                .from('estudiantes_inscritos_tabla')
                .update({
                    id_condicion_academica: r.id_condicion_academica || null,
                    activo: r.activo
                })
                .eq('id_inscripcion', r.id_inscripcion)
        );
        await Promise.all(promesas);
        return registros.length;
    }
};
