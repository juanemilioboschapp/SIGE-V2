const centrosService = {
    async obtenerTodos() {
        const { data, error } = await supabaseClient
            .from('centros_educativos')
            .select(`
                *,
                regionales_educativas_tabla (id_regional, codigo_regional, nombre_regional),
                distritos_educativos_tabla (id_distrito, codigo_distrito, nombre_distrito)
            `)
            .order('nombre', { ascending: true })
            .limit(100);
        if (error) throw error;
        return data;
    },

    async buscar(termino) {
        const q = termino.trim();
        if (!q) return this.obtenerTodos();

        const { data, error } = await supabaseClient
            .from('centros_educativos')
            .select(`
                *,
                regionales_educativas_tabla (id_regional, codigo_regional, nombre_regional),
                distritos_educativos_tabla (id_distrito, codigo_distrito, nombre_distrito)
            `)
            .or(`codigo_sigerd.ilike.%${q}%,codigo_planta.ilike.%${q}%,nombre.ilike.%${q}%`)
            .order('nombre', { ascending: true })
            .limit(100);
        if (error) throw error;
        return data;
    },

    async guardar(centro, id = null) {
        const payload = { ...centro };
        if ('telefono' in payload) {
            payload.telefono = payload.telefono ? payload.telefono.replace(/\D/g, '') : null;
        }

        if (id) {
            const { data, error } = await supabaseClient
                .from('centros_educativos')
                .update(payload)
                .eq('id', id)
                .select();
            if (error) throw error;
            return data;
        }

        const { data, error } = await supabaseClient
            .from('centros_educativos')
            .insert([payload])
            .select();
        if (error) throw error;
        return data;
    }
};


