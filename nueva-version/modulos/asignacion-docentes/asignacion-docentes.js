let asignacionesOriginal = [];
let titulosCatalogoCache = [];
let asigDocEditandoId = null;
let guardandoAsigDoc = false;
let listaDocentesCache = [];

// ==========================================
// 1. CARGA DE CATÁLOGOS INICIALES
// ==========================================
async function cargarCatalogosAsigDoc() {
  const [anos, personal, modalidades, titulos, grados, secciones] = await Promise.all([
    obtenerAnosEscolares(),
    obtenerTodoElPersonal(),
    obtenerModalidades(),
    obtenerTitulos(),
    obtenerGrados(),
    obtenerSecciones()
  ]);

  const anosActivos = (anos || []).filter(a => a.activo);
  const docentesActivos = (personal || []).filter(p => p.personal_activo);
  const modalidadesActivas = (modalidades || []).filter(m => m.activo);
  titulosCatalogoCache = (titulos || []).filter(t => t.activo);
  const gradosActivos = (grados || []).filter(g => g.activo);
  const seccionesActivas = (secciones || []).filter(s => s.activo);

  // Combos del formulario
  llenarComboAsigDoc('selAnoAsigDoc', anosActivos, 'id_ano', 'ano_escolar', 'Seleccione año...');
  llenarComboAsigDoc('selModalidadAsigDoc', modalidadesActivas, 'id_modalidad', 'modalidad', 'Seleccione modalidad...');
  llenarComboAsigDoc('selGradoAsigDoc', gradosActivos, 'id_grado', 'grado', 'Seleccione grado...');
  llenarComboAsigDoc('selSeccionAsigDoc', seccionesActivas, 'id_seccion', 'seccion', 'Seleccione sección...');

  // Combo de docentes (Nombre completo + Cédula)
  const listaDocentes = docentesActivos.map(d => ({
    id_personal: d.id_personal,
    etiqueta: `${d.primer_nombre_empleado} ${d.segundo_nombre_empleado || ''} ${d.primer_apellido_empleado} ${d.segundo_apellido_empleado || ''} (${formatearCedulaVisual(d.cedula_empleado)})`.replace(/\s+/g, ' ').trim()
  }));
  llenarComboAsigDoc('selDocenteAsigDoc', listaDocentes, 'id_personal', 'etiqueta', 'Escriba nombre o cédula del docente...');

  // Combos de filtros en tabla
  llenarComboAsigDoc('selFiltroAnoAsigDoc', anosActivos, 'id_ano', 'ano_escolar', 'Todos los años...');
  llenarComboAsigDoc('selFiltroDocenteAsigDoc', listaDocentes, 'id_personal', 'etiqueta', 'Todos los docentes...');

  // Seleccionar primer año activo por defecto si existe
  if (anosActivos.length > 0) {
    setValorSelect('#selAnoAsigDoc', anosActivos[0].id_ano);
    setValorSelect('#selFiltroAnoAsigDoc', anosActivos[0].id_ano);
  }

  // Inicializar combos dependientes deshabilitados
  activarBuscadorSelect('#selTituloAsigDoc', 'Seleccione modalidad primero...');
  habilitarSelectBuscable('#selTituloAsigDoc', false);
  activarBuscadorSelect('#selComponenteAsigDoc', 'Seleccione modalidad y grado...');
  habilitarSelectBuscable('#selComponenteAsigDoc', false);

  listaDocentesCache = listaDocentes;

  // Combos Pestaña 2 (Por Curso)
  llenarComboAsigDoc('selAnoCursoAsig', anosActivos, 'id_ano', 'ano_escolar', 'Seleccione año...');
  llenarComboAsigDoc('selModalidadCursoAsig', modalidadesActivas, 'id_modalidad', 'modalidad', 'Seleccione modalidad...');
  llenarComboAsigDoc('selGradoCursoAsig', gradosActivos, 'id_grado', 'grado', 'Seleccione grado...');
  llenarComboAsigDoc('selSeccionCursoAsig', seccionesActivas, 'id_seccion', 'seccion', 'Seleccione sección...');
  if (anosActivos.length > 0) setValorSelect('#selAnoCursoAsig', anosActivos.id_ano);

  activarBuscadorSelect('#selTituloCursoAsig', 'Seleccione modalidad primero...');
  habilitarSelectBuscable('#selTituloCursoAsig', false);


}

function llenarComboAsigDoc(idSelect, lista, campoId, campoTexto, placeholder) {
  const select = document.getElementById(idSelect);
  select.innerHTML = `<option value="">${placeholder}</option>` +
    lista.map(item => `<option value="${item[campoId]}">${item[campoTexto]}</option>`).join('');
  activarBuscadorSelect(select, placeholder);
}

// ==========================================
// 2. CASCADAS: MODALIDAD -> TÍTULO -> MATERIAS
// ==========================================
function actualizarTitulosPorModalidad(idModalidad, idTituloSeleccionar = null) {
  const selTitulo = document.getElementById('selTituloAsigDoc');
  selTitulo.innerHTML = '<option value="">No aplica / Sin título...</option>';

  if (!idModalidad) {
    selTitulo.disabled = true;
    activarBuscadorSelect(selTitulo, 'Seleccione modalidad primero...');
    return;
  }

  const filtrados = titulosCatalogoCache.filter(t => String(t.id_modalidad) === String(idModalidad));
  if (filtrados.length === 0) {
    // Modalidad Académica u otra sin títulos técnicos
    selTitulo.disabled = true;
    activarBuscadorSelect(selTitulo, 'No aplica título');
    return;
  }

  selTitulo.innerHTML = '<option value="">Seleccione título...</option>' +
    filtrados.map(t => `<option value="${t.id_titulo}">${t.titulo}</option>`).join('');
  selTitulo.disabled = false;
  activarBuscadorSelect(selTitulo, 'Escriba para buscar título...');
  if (idTituloSeleccionar) setValorSelect(selTitulo, idTituloSeleccionar);
}

async function cargarComponentesSegunEstructura(idCompSeleccionar = null) {
  const idModalidad = document.getElementById('selModalidadAsigDoc').value;
  const idTitulo = document.getElementById('selTituloAsigDoc').value;
  const idGrado = document.getElementById('selGradoAsigDoc').value;
  const selComp = document.getElementById('selComponenteAsigDoc');

  selComp.innerHTML = '<option value="">Seleccione asignatura/módulo...</option>';

  if (!idModalidad || !idGrado) {
    selComp.disabled = true;
    activarBuscadorSelect(selComp, 'Seleccione modalidad y grado...');
    return;
  }

  let query = supabaseClient
    .from('detalle_ordenanza_curricular_tabla')
    .select('id_componente, orden_presentacion, componentes_curriculares_tabla(id_componente, codigo, componente, activo)')
    .eq('id_modalidad', idModalidad)
    .eq('id_grado', idGrado)
    .order('orden_presentacion', { ascending: true });

  query = idTitulo ? query.eq('id_titulo', idTitulo) : query.is('id_titulo', null);

  const { data, error } = await query;
  if (error) {
    console.error('Error cargando estructura curricular:', error);
    return;
  }

  // Evitar componentes duplicados si hay varias ordenanzas
  const unicos = [];
  const vistos = new Set();
  (data || []).forEach(row => {
    const comp = row.componentes_curriculares_tabla;
    if (comp && comp.activo && !vistos.has(comp.id_componente)) {
      vistos.add(comp.id_componente);
      unicos.push(comp);
    }
  });

  if (unicos.length === 0) {
    selComp.disabled = true;
    activarBuscadorSelect(selComp, 'Sin materias configuradas en estructura');
    return;
  }

  selComp.innerHTML += unicos
    .map(c => `<option value="${c.id_componente}">${c.codigo ? c.codigo + ' - ' : ''}${c.componente}</option>`)
    .join('');
  selComp.disabled = false;
  activarBuscadorSelect(selComp, 'Escriba para buscar materia...');
  if (idCompSeleccionar) setValorSelect(selComp, idCompSeleccionar);
}

// ==========================================
// 3. LISTADO Y FILTROS
// ==========================================
async function cargarListadoAsigDoc() {
  asignacionesOriginal = await obtenerAsignacionesDocentes();
  filtrarYRenderizarAsigDoc();
}

function filtrarYRenderizarAsigDoc() {
  const idAno = document.getElementById('selFiltroAnoAsigDoc').value;
  const idDoc = document.getElementById('selFiltroDocenteAsigDoc').value;
  const q = document.getElementById('txtBuscarAsigDoc').value.toLowerCase().trim();
  const estado = document.getElementById('selFiltroEstadoAsigDoc').value;

  const filtrados = asignacionesOriginal.filter(item => {
    const coincideAno = !idAno || String(item.id_ano) === idAno;
    const coincideDoc = !idDoc || String(item.id_personal) === idDoc;
    const coincideEstado = estado === 'todos' || (estado === 'activos' && item.activo) || (estado === 'inactivos' && !item.activo);

    const textoFila = `${item.componentes_curriculares_tabla?.componente || ''} ${item.grados_tabla?.grado || ''} ${item.secciones_tabla?.seccion || ''} ${item.titulo_tabla?.titulo || ''}`.toLowerCase();
    const coincideTexto = !q || textoFila.includes(q);

    return coincideAno && coincideDoc && coincideEstado && coincideTexto;
  });

  renderizarTablaAsigDoc(filtrados);
}

function renderizarTablaAsigDoc(lista) {
  const tbody = document.getElementById('tbodyAsigDoc');
  tbody.innerHTML = '';

  lista.forEach(item => {
    const emp = item.personal_tabla;
    const docente = emp ? `${emp.primer_nombre_empleado} ${emp.primer_apellido_empleado}` : '-';
    const mod = item.modalidades_tabla?.modalidad || '-';
    const tit = item.titulo_tabla?.titulo ? ` / ${item.titulo_tabla.titulo}` : '';
    const gradoSec = `${item.grados_tabla?.grado || ''} - ${item.secciones_tabla?.seccion || ''}`;
    const materia = item.componentes_curriculares_tabla?.componente || '-';

    tbody.innerHTML += `
      <tr>
        <td>${item.ano_escolar_tabla?.ano_escolar || '-'}</td>
        <td>${docente}</td>
        <td>${mod}${tit}</td>
        <td>${gradoSec}</td>
        <td>${materia}</td>
        <td>${item.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>'}</td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-asig" data-id="${item.id_asignacion}" title="Editar">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-asig ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_asignacion}" data-activo="${item.activo}" title="Activar/Inactivar">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-asig').forEach(btn => {
    btn.addEventListener('click', () => cargarAsigDocEnFormulario(Number(btn.dataset.id)));
  });

  document.querySelectorAll('.btn-estado-asig').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} esta asignación?`))) return;

      const { error } = await cambiarEstadoAsignacionDocente(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito('Estado actualizado correctamente');
      cargarListadoAsigDoc();
    });
  });
}

async function cargarAsigDocEnFormulario(idAsignacion) {
  const item = asignacionesOriginal.find(a => a.id_asignacion === idAsignacion);
  if (!item) return;

  asigDocEditandoId = item.id_asignacion;
  document.getElementById('txtBtnGuardarAsigDoc').textContent = 'Actualizar Carga';

  setValorSelect('#selAnoAsigDoc', item.id_ano);
  setValorSelect('#selDocenteAsigDoc', item.id_personal);
  setValorSelect('#selModalidadAsigDoc', item.id_modalidad);
  actualizarTitulosPorModalidad(item.id_modalidad, item.id_titulo);
  setValorSelect('#selGradoAsigDoc', item.id_grado);
  setValorSelect('#selSeccionAsigDoc', item.id_seccion);
  await cargarComponentesSegunEstructura(item.id_componente);
}

function limpiarFormularioAsigDoc() {
  asigDocEditandoId = null;
  document.getElementById('txtBtnGuardarAsigDoc').textContent = 'Asignar Carga';
  ['#selDocenteAsigDoc', '#selModalidadAsigDoc', '#selGradoAsigDoc', '#selSeccionAsigDoc'].forEach(s => setValorSelect(s, ''));
  actualizarTitulosPorModalidad(null);
  cargarComponentesSegunEstructura();
}

function configurarEventosAsigDoc() {
  document.getElementById('btnLimpiarAsigDoc').addEventListener('click', limpiarFormularioAsigDoc);
  document.getElementById('selFiltroAnoAsigDoc').addEventListener('change', filtrarYRenderizarAsigDoc);
  document.getElementById('selFiltroDocenteAsigDoc').addEventListener('change', filtrarYRenderizarAsigDoc);
  document.getElementById('txtBuscarAsigDoc').addEventListener('input', filtrarYRenderizarAsigDoc);
  document.getElementById('selFiltroEstadoAsigDoc').addEventListener('change', filtrarYRenderizarAsigDoc);

  document.getElementById('selModalidadAsigDoc').addEventListener('change', async e => {
    actualizarTitulosPorModalidad(e.target.value);
    await cargarComponentesSegunEstructura();
  });
  document.getElementById('selTituloAsigDoc').addEventListener('change', () => cargarComponentesSegunEstructura());
  document.getElementById('selGradoAsigDoc').addEventListener('change', () => cargarComponentesSegunEstructura());

  document.getElementById('btnGuardarAsigDoc').addEventListener('click', async () => {
    if (guardandoAsigDoc) return;

    const datos = {
      id_ano: document.getElementById('selAnoAsigDoc').value || null,
      id_personal: document.getElementById('selDocenteAsigDoc').value || null,
      id_modalidad: document.getElementById('selModalidadAsigDoc').value || null,
      id_titulo: document.getElementById('selTituloAsigDoc').value || null,
      id_grado: document.getElementById('selGradoAsigDoc').value || null,
      id_seccion: document.getElementById('selSeccionAsigDoc').value || null,
      id_componente: document.getElementById('selComponenteAsigDoc').value || null
    };

    if (!datos.id_ano || !datos.id_personal || !datos.id_modalidad || !datos.id_grado || !datos.id_seccion || !datos.id_componente) {
      return mensajeAdvertencia('Complete todos los campos obligatorios (*)');
    }
    if (!document.getElementById('selTituloAsigDoc').disabled && !datos.id_titulo) {
      return mensajeAdvertencia('Seleccione el título correspondiente a esta modalidad');
    }
    if (!asigDocEditandoId) datos.activo = true;

    guardandoAsigDoc = true;
    const { error } = await guardarAsignacionDocente(datos, asigDocEditandoId);
    guardandoAsigDoc = false;

    if (error) return mensajeError(obtenerMensajeErrorSupabase(error, 'Esta asignatura ya fue asignada para ese año, grado, sección y modalidad/título.'));

    mensajeExito(asigDocEditandoId ? 'Asignación actualizada' : 'Carga docente asignada correctamente');
    // Mantenemos Año, Docente, Modalidad, Título, Grado y Sección para asignar varias materias seguidas rápido
    asigDocEditandoId = null;
    document.getElementById('txtBtnGuardarAsigDoc').textContent = 'Asignar Carga';
    setValorSelect('#selComponenteAsigDoc', '');
    await cargarListadoAsigDoc();
  });

  // Eventos Pestaña 2 (Por Curso)
  document.getElementById('selModalidadCursoAsig').addEventListener('change', async e => {
    actualizarTitulosCursoAsig(e.target.value);
    await cargarTablaMateriasCursoAsig();
  });
  ['selAnoCursoAsig', 'selTituloCursoAsig', 'selGradoCursoAsig', 'selSeccionCursoAsig'].forEach(id => {
    document.getElementById(id).addEventListener('change', cargarTablaMateriasCursoAsig);
  });

  document.getElementById('btnGuardarCursoAsig').addEventListener('click', async () => {
    if (guardandoAsigDoc) return;

    const cabecera = {
      id_ano: document.getElementById('selAnoCursoAsig').value || null,
      id_modalidad: document.getElementById('selModalidadCursoAsig').value || null,
      id_titulo: document.getElementById('selTituloCursoAsig').value || null,
      id_grado: document.getElementById('selGradoCursoAsig').value || null,
      id_seccion: document.getElementById('selSeccionCursoAsig').value || null
    };

    if (!cabecera.id_ano || !cabecera.id_modalidad || !cabecera.id_grado || !cabecera.id_seccion) {
      return mensajeAdvertencia('Seleccione Año, Modalidad, Grado y Sección');
    }
    if (!document.getElementById('selTituloCursoAsig').disabled && !cabecera.id_titulo) {
      return mensajeAdvertencia('Seleccione el Título');
    }

    const filas = Array.from(document.querySelectorAll('#tbodyMateriasCursoAsig tr[data-id-componente]'));
    if (filas.length === 0) return mensajeAdvertencia('No hay asignaturas cargadas para guardar');

    const listaItems = filas.map(tr => ({
      id_componente: Number(tr.dataset.idComponente),
      id_personal: tr.querySelector('.sel-docente-fila').value || null
    }));

    guardandoAsigDoc = true;
    const { error } = await guardarAsignacionesMasivasCurso(cabecera, listaItems);
    guardandoAsigDoc = false;

    if (error) return mensajeError(obtenerMensajeErrorSupabase(error));

    mensajeExito('Carga docente del curso guardada correctamente');
    await cargarListadoAsigDoc();
  });


}

// ==========================================
// 4. ASIGNACIÓN MASIVA POR CURSO (PESTAÑA 2)
// ==========================================
function actualizarTitulosCursoAsig(idModalidad) {
  const selTitulo = document.getElementById('selTituloCursoAsig');
  selTitulo.innerHTML = '<option value="">No aplica / Sin título...</option>';

  if (!idModalidad) {
    selTitulo.disabled = true;
    activarBuscadorSelect(selTitulo, 'Seleccione modalidad primero...');
    return;
  }

  const filtrados = titulosCatalogoCache.filter(t => String(t.id_modalidad) === String(idModalidad));
  if (filtrados.length === 0) {
    selTitulo.disabled = true;
    activarBuscadorSelect(selTitulo, 'No aplica título');
    return;
  }

  selTitulo.innerHTML = '<option value="">Seleccione título...</option>' +
    filtrados.map(t => `<option value="${t.id_titulo}">${t.titulo}</option>`).join('');
  selTitulo.disabled = false;
  activarBuscadorSelect(selTitulo, 'Escriba para buscar título...');
}

async function cargarTablaMateriasCursoAsig() {
  const idAno = document.getElementById('selAnoCursoAsig').value;
  const idModalidad = document.getElementById('selModalidadCursoAsig').value;
  const selTitulo = document.getElementById('selTituloCursoAsig');
  const idTitulo = selTitulo.value;
  const idGrado = document.getElementById('selGradoCursoAsig').value;
  const idSeccion = document.getElementById('selSeccionCursoAsig').value;
  const tbody = document.getElementById('tbodyMateriasCursoAsig');

  if (!idAno || !idModalidad || !idGrado || !idSeccion || (!selTitulo.disabled && !idTitulo)) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">Complete Año, Modalidad, Título (si aplica), Grado y Sección...</td></tr>';
    return;
  }

  let query = supabaseClient
    .from('detalle_ordenanza_curricular_tabla')
    .select('id_componente, orden_presentacion, componentes_curriculares_tabla(id_componente, codigo, componente, tipo_componente, activo)')
    .eq('id_modalidad', idModalidad)
    .eq('id_grado', idGrado)
    .order('orden_presentacion', { ascending: true });

  query = idTitulo ? query.eq('id_titulo', idTitulo) : query.is('id_titulo', null);

  const { data, error } = await query;
  if (error) return console.error(error);

  const unicos = [];
  const vistos = new Set();
  (data || []).forEach(row => {
    const c = row.componentes_curriculares_tabla;
    if (c && c.activo && !vistos.has(c.id_componente)) {
      vistos.add(c.id_componente);
      unicos.push(c);
    }
  });

  if (unicos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-warning py-3">No hay materias configuradas en la estructura curricular para esta combinación.</td></tr>';
    return;
  }

  // Buscar asignaciones ya guardadas para este curso
  const existentes = asignacionesOriginal.filter(a =>
    String(a.id_ano) === String(idAno) &&
    String(a.id_modalidad) === String(idModalidad) &&
    String(a.id_titulo || '') === String(idTitulo || '') &&
    String(a.id_grado) === String(idGrado) &&
    String(a.id_seccion) === String(idSeccion)
  );

  const opcionesDocentes = '<option value="">-- Sin asignar --</option>' +
    listaDocentesCache.map(d => `<option value="${d.id_personal}">${d.etiqueta}</option>`).join('');

  tbody.innerHTML = unicos.map(comp => {
    const asigActual = existentes.find(e => String(e.id_componente) === String(comp.id_componente));
    return `
      <tr data-id-componente="${comp.id_componente}">
        <td>${comp.codigo || '-'}</td>
        <td>${comp.componente}</td>
        <td>${comp.tipo_componente || '-'}</td>
        <td>
          <select class="form-select form-select-sm sel-docente-fila" id="selDocComp_${comp.id_componente}">
            ${opcionesDocentes}
          </select>
        </td>
      </tr>`;
  }).join('');

  unicos.forEach(comp => {
    const asigActual = existentes.find(e => String(e.id_componente) === String(comp.id_componente));
    const selEl = document.getElementById(`selDocComp_${comp.id_componente}`);
    activarBuscadorSelect(selEl, 'Escriba nombre o cédula del docente...');
    if (asigActual) setValorSelect(selEl, asigActual.id_personal);
  });
}


async function inicializarAsignacionDocentes() {
  configurarEventosAsigDoc();
  await cargarCatalogosAsigDoc();
  await cargarListadoAsigDoc();
}
