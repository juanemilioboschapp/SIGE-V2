import { supabase } from './supabaseClient.js'; // Ajusta la ruta/nombre si tu cliente se llama distinto (ej. window.supabaseClient)

export const calendarioEvaluacionesService = {
  // Cargar catálogos base para los selectores
  async obtenerCatalogosBase() {
    const [resAnos, resFormas, resCampos] = await Promise.all([
      supabase
        .from('ano_escolar_tabla')
        .select('id_ano, ano_escolar, activo')
        .order('ano_escolar', { ascending: false }),
      supabase
        .from('formas_evaluacion_tabla')
        .select('id_forma_evaluacion, forma_evaluacion')
        .eq('activo', true)
        .order('forma_evaluacion'),
      supabase
        .from('plantilla_evaluacion_campos_tabla')
        .select('id_campo, id_forma_evaluacion, codigo_campo, nombre_mostrar, grupo, orden')
        .eq('activo', true)
        .order('orden', { ascending: true })
    ]);

    if (resAnos.error) throw resAnos.error;
    if (resFormas.error) throw resFormas.error;
    if (resCampos.error) throw resCampos.error;

    return {
      anos: resAnos.data || [],
      formas: resFormas.data || [],
      campos: resCampos.data || []
    };
  },

  // Listar fechas registradas con sus relaciones
  async listarCalendario(filtros = {}) {
    let query = supabase
      .from('calendario_evaluaciones_tabla')
      .select(`
        id_calendario_eval,
        id_ano,
        id_forma_evaluacion,
        id_campo,
        semestre,
        fecha_evaluacion,
        fecha_cierre,
        activo,
        ano_escolar_tabla ( ano_escolar ),
        formas_evaluacion_tabla ( forma_evaluacion ),
        plantilla_evaluacion_campos_tabla ( codigo_campo, nombre_mostrar, grupo )
      `)
      .order('id_ano', { ascending: false })
      .order('fecha_evaluacion', { ascending: true });

    if (filtros.id_ano) query = query.eq('id_ano', filtros.id_ano);
    if (filtros.id_forma_evaluacion) query = query.eq('id_forma_evaluacion', filtros.id_forma_evaluacion);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  // Guardar (crear o actualizar) una fecha de evaluación
  async guardarFechaEvaluacion(payload, idEditar = null) {
    const registro = {
      id_ano: Number(payload.id_ano),
      id_forma_evaluacion: Number(payload.id_forma_evaluacion),
      id_campo: Number(payload.id_campo),
      semestre: payload.semestre ? Number(payload.semestre) : null,
      fecha_evaluacion: payload.fecha_evaluacion,
      fecha_cierre: payload.fecha_cierre || null,
      activo: payload.activo !== undefined ? payload.activo : true
    };

    if (idEditar) {
      const { data, error } = await supabase
        .from('calendario_evaluaciones_tabla')
        .update(registro)
        .eq('id_calendario_eval', idEditar)
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase
        .from('calendario_evaluaciones_tabla')
        .insert([registro])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  },

  // Cerrar o reabrir convocatoria individualmente
  async cambiarEstadoConvocatoria(idCalendarioEval, activo, fechaCierre = null) {
    const { data, error } = await supabase
      .from('calendario_evaluaciones_tabla')
      .update({
        activo,
        fecha_cierre: !activo && !fechaCierre ? new Date().toISOString().split('T')[0] : fechaCierre
      })
      .eq('id_calendario_eval', idCalendarioEval)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Eliminar registro si aún no se ha usado
  async eliminarFechaEvaluacion(idCalendarioEval) {
    const { error } = await supabase
      .from('calendario_evaluaciones_tabla')
      .delete()
      .eq('id_calendario_eval', idCalendarioEval);

    if (error) throw error;
    return true;
  }
};
