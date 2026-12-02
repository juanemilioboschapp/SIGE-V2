async function obtenerOficialias() {
  const { data, error } = await supabaseClient
    .from('oficialias_tabla')
    .select('*')
    .order('oficialia', { ascending: true });
  if (error) { console.error(error); return []; }
  return data;
}

async function guardarOficialia(id, oficialia) {
  return id
    ? await supabaseClient.from('oficialias_tabla').update({ oficialia }).eq('id_oficialia', id)
    : await supabaseClient.from('oficialias_tabla').insert([{ oficialia, activo: true }]);
}

async function cambiarEstadoOficialia(id, activo) {
  return await supabaseClient.from('oficialias_tabla').update({ activo }).eq('id_oficialia', id);
}
