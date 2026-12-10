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
                .eq('id_centro', id)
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

async function buscarCentrosEducativosRapido(termino) {
    const q = (termino || '').trim();
    if (q.length < 2) return [];

    const { data, error } = await supabaseClient
        .from('centros_educativos')
        .select(`
            id_centro, codigo_sigerd, nombre,
            distritos_educativos_tabla ( nombre_distrito )
        `)
        .eq('activo', true)
        .or(`nombre.ilike.%${q}%,codigo_sigerd.ilike.%${q}%`)
        .order('nombre', { ascending: true })
        .limit(25);

    if (error) {
        console.error('Error buscando centros educativos:', error);
        return [];
    }
    return data || [];
}

async function obtenerCentroEducativoPorId(idCentro) {
    if (!idCentro) return null;
    const { data, error } = await supabaseClient
        .from('centros_educativos')
        .select(`
            id_centro, codigo_sigerd, nombre,
            distritos_educativos_tabla ( nombre_distrito )
        `)
        .eq('id_centro', idCentro)
        .maybeSingle();

    if (error) {
        console.error('Error cargando centro por ID:', error);
        return null;
    }
    return data;
}



