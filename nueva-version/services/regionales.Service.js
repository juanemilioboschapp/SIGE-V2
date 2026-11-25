const regionalesService = {
    async obtenerRegionales() {
        const { data, error } = await supabaseClient
            .from('regionales_educativas_tabla')
            .select('*')
            .order('codigo_regional', { ascending: true });
        if (error) throw error;
        return data;
    },

    async guardarRegional(regional, id = null) {
        if (id) {
            const { data, error } = await supabaseClient
                .from('regionales_educativas_tabla')
                .update(regional)
                .eq('id_regional', id)
                .select();
            if (error) throw error;
            return data;
        }
        const { data, error } = await supabaseClient
            .from('regionales_educativas_tabla')
            .insert([regional])
            .select();
        if (error) throw error;
        return data;
    },

    async obtenerDistritos() {
        const { data, error } = await supabaseClient
            .from('distritos_educativos_tabla')
            .select('*, regionales_educativas_tabla(codigo_regional, nombre_regional)')
            .order('codigo_distrito', { ascending: true });
        if (error) throw error;
        return data;
    },

    async guardarDistrito(distrito, id = null) {
        if (id) {
            const { data, error } = await supabaseClient
                .from('distritos_educativos_tabla')
                .update(distrito)
                .eq('id_distrito', id)
                .select();
            if (error) throw error;
            return data;
        }
        const { data, error } = await supabaseClient
            .from('distritos_educativos_tabla')
            .insert([distrito])
            .select();
        if (error) throw error;
        return data;
    }
};
