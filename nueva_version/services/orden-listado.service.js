window.OrdenListadoService = {
    async obtenerListado(filtros) {
        const { data, error } = await supabaseClient
            .from('estudiantes_inscritos_tabla')
            .select(`
                id_inscripcion,
                numero_orden,
                fecha_inscripcion,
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
            .eq('activo', true)
            .order('numero_orden', { ascending: true, nullsFirst: false })
            .order('id_inscripcion', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    async generarOrdenAlfabetico(filtros) {
        const inscritos = await this.obtenerListado(filtros);

        inscritos.sort((a, b) => {
            const eA = a.estudiantes_tabla;
            const eB = b.estudiantes_tabla;
            const nomA = `${eA.primer_apellido} ${eA.segundo_apellido || ''} ${eA.primer_nombre} ${eA.segundo_nombre || ''}`.replace(/\s+/g, ' ').trim();
            const nomB = `${eB.primer_apellido} ${eB.segundo_apellido || ''} ${eB.primer_nombre} ${eB.segundo_nombre || ''}`.replace(/\s+/g, ' ').trim();
            return nomA.localeCompare(nomB, 'es', { sensitivity: 'base' });
        });

        const promesas = inscritos.map((item, idx) =>
            supabaseClient
                .from('estudiantes_inscritos_tabla')
                .update({ numero_orden: idx + 1 })
                .eq('id_inscripcion', item.id_inscripcion)
        );

        await Promise.all(promesas);
        return inscritos.length;
    },

    async asignarSiguienteNumero(filtros) {
        const inscritos = await this.obtenerListado(filtros);
        const asignados = inscritos.map(i => i.numero_orden).filter(n => n !== null);
        let ultimo = asignados.length > 0 ? Math.max(...asignados) : 0;

        const pendientes = inscritos.filter(i => i.numero_orden === null);
        if (pendientes.length === 0) return 0;

        const promesas = pendientes.map(est => {
            ultimo += 1;
            return supabaseClient
                .from('estudiantes_inscritos_tabla')
                .update({ numero_orden: ultimo })
                .eq('id_inscripcion', est.id_inscripcion);
        });

        await Promise.all(promesas);
        return pendientes.length;
    },

    async guardarOrdenManual(cambios) {
        const promesas = cambios.map(c =>
            supabaseClient
                .from('estudiantes_inscritos_tabla')
                .update({ numero_orden: c.numero_orden })
                .eq('id_inscripcion', c.id_inscripcion)
        );

        const resultados = await Promise.all(promesas);
        const conError = resultados.find(r => r.error);
        if (conError) throw conError.error;
        return cambios.length;
    }
};
