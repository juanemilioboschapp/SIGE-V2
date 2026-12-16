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
        // 1. Limpiamos tildes, pasamos a minúsculas y quitamos espacios extra
        const terminoLimpio = (termino || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();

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
            // 2. Buscamos por codigo_sigerd o por el campo nombre_busqueda
            .or(`codigo_sigerd.ilike.%${terminoLimpio}%,nombre_busqueda.ilike.%${terminoLimpio}%`, { foreignTable: 'estudiantes_tabla' })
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
    },

        // --- MÉTODOS PARA EL MANTENIMIENTO DEL CATÁLOGO ---
    async obtenerTodoCatalogo() {
        const { data, error } = await supabaseClient
            .from('condicion_academica_tabla')
            .select('id_condicion_academica, condicion_academica, activo')
            .order('id_condicion_academica', { ascending: true });
        if (error) throw error;
        return data || [];
    },

    formatearNombrePropio(texto) {
        const diccionario = window.DICCIONARIO_ORTOGRAFIA_BD || {};
        const conectores = ['de', 'del', 'la', 'las', 'el', 'los', 'en', 'y', 'o', 'a', 'por', 'para', 'con'];

        return texto
            .trim()
            .replace(/\s+/g, ' ')
            .split(' ')
            .map((palabra, i) => {
                const clave = palabra.toLowerCase();

                // 1. Si existe en tu diccionario ortográfico de Supabase, usa la palabra corregida
                if (diccionario[clave]) {
                    const corregida = diccionario[clave];
                    return i === 0
                        ? corregida.charAt(0).toUpperCase() + corregida.slice(1)
                        : corregida;
                }

                // 2. Si no está en el diccionario, aplica formato Nombre Propio normal
                if (i > 0 && conectores.includes(clave)) {
                    return clave;
                }
                return clave.charAt(0).toUpperCase() + clave.slice(1);
            })
            .join(' ');
    },


    async crearCondicion(condicion) {
        const { data, error } = await supabaseClient
            .from('condicion_academica_tabla')
            .insert([{ condicion_academica: this.formatearNombrePropio(condicion), activo: true }])
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async actualizarCondicion(id, campos) {
        const payload = { ...campos };
        if (payload.condicion_academica) {
            payload.condicion_academica = this.formatearNombrePropio(payload.condicion_academica);
        }
        const { data, error } = await supabaseClient
            .from('condicion_academica_tabla')
            .update(payload)
            .eq('id_condicion_academica', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },


};
