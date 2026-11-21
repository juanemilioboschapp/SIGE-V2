async function inicializarOrdenListado() {
    await cargarCombosOrdenListado();
    configurarEventosOrdenListado();
}

async function cargarCombosOrdenListado() {
    // 1. Año Escolar
    const { data: anos } = await supabaseClient
        .from('ano_escolar_tabla')
        .select('id_ano, ano_escolar')
        .eq('activo', true)
        .order('id_ano', { ascending: false });
    llenarSelectOrden('ordenIdAno', anos, 'id_ano', 'ano_escolar');

    // 2. Modalidad
    const { data: modalidades } = await supabaseClient
        .from('modalidades_tabla')
        .select('id_modalidad, modalidad')
        .eq('activo', true)
        .order('modalidad');
    llenarSelectOrden('ordenIdModalidad', modalidades, 'id_modalidad', 'modalidad');

    // 3. Título
    const { data: titulos } = await supabaseClient
        .from('titulo_tabla')
        .select('id_titulo, titulo')
        .eq('activo', true)
        .order('titulo');
    llenarSelectOrden('ordenIdTitulo', titulos, 'id_titulo', 'titulo');

    // 4. Grado
    const { data: grados } = await supabaseClient
        .from('grados_tabla')
        .select('id_grado, grado')
        .eq('activo', true)
        .order('id_grado');
    llenarSelectOrden('ordenIdGrado', grados, 'id_grado', 'grado');

    // 5. Sección
    const { data: secciones } = await supabaseClient
        .from('secciones_tabla')
        .select('id_seccion, seccion')
        .eq('activo', true)
        .order('seccion');
    llenarSelectOrden('ordenIdSeccion', secciones, 'id_seccion', 'seccion');
}

function llenarSelectOrden(idSelect, datos, campoId, campoTexto) {
    const select = document.getElementById(idSelect);
    if (!select) return;
    select.innerHTML = '<option value="">Seleccione...</option>';
    (datos || []).forEach(item => {
        const opt = document.createElement('option');
        opt.value = item[campoId];
        opt.textContent = item[campoTexto];
        select.appendChild(opt);
    });
}

function configurarEventosOrdenListado() {
    const ids = ['ordenIdAno', 'ordenIdModalidad', 'ordenIdTitulo', 'ordenIdGrado', 'ordenIdSeccion'];
    
    const obtenerFiltros = () => ({
        id_ano: document.getElementById('ordenIdAno').value,
        id_modalidad: document.getElementById('ordenIdModalidad').value,
        id_titulo: document.getElementById('ordenIdTitulo').value,
        id_grado: document.getElementById('ordenIdGrado').value,
        id_seccion: document.getElementById('ordenIdSeccion').value
    });

    const refrescarTabla = async () => {
        const f = obtenerFiltros();
        const tbody = document.getElementById('tbodyOrdenListado');
        const contador = document.getElementById('contadorEstudiantesOrden');

        if (!f.id_ano || !f.id_modalidad || !f.id_titulo || !f.id_grado || !f.id_seccion) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">Seleccione todos los filtros.</td></tr>';
            contador.textContent = '0 estudiantes';
            return;
        }

        const lista = await window.OrdenListadoService.obtenerListado(f);
        contador.textContent = `${lista.length} estudiantes`;

        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">No hay inscritos activos en este curso.</td></tr>';
            return;
        }

        tbody.innerHTML = lista.map(item => {
            const e = item.estudiantes_tabla;
            const nombre = `${e.primer_apellido} ${e.segundo_apellido || ''} ${e.primer_nombre} ${e.segundo_nombre || ''}`.replace(/\s+/g, ' ').trim();
            const orden = item.numero_orden
                ? `<span class="badge bg-primary">${item.numero_orden}</span>`
                : `<span class="badge bg-warning text-dark">Sin asignar</span>`;
            return `<tr>
                <td class="text-center fw-bold">${orden}</td>
                <td>${e.codigo_sigerd}</td>
                <td>${nombre}</td>
                <td class="text-center">${item.fecha_inscripcion}</td>
            </tr>`;
        }).join('');
    };

    ids.forEach(id => document.getElementById(id)?.addEventListener('change', refrescarTabla));

    document.getElementById('btnOrdenAlfabetico')?.addEventListener('click', async () => {
        const f = obtenerFiltros();
        if (!f.id_ano || !f.id_modalidad || !f.id_titulo || !f.id_grado || !f.id_seccion) {
            return Swal.fire('Atención', 'Seleccione todos los filtros.', 'warning');
        }
        const res = await Swal.fire({
            title: '¿Ordenar alfabéticamente?',
            text: 'Esto asignará números del 1 en adelante y sobrescribirá el orden actual.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, ordenar'
        });
        if (!res.isConfirmed) return;

        const total = await window.OrdenListadoService.generarOrdenAlfabetico(f);
        Swal.fire('Listo', `Se ordenaron ${total} estudiantes.`, 'success');
        refrescarTabla();
    });

    document.getElementById('btnOrdenSiguiente')?.addEventListener('click', async () => {
        const f = obtenerFiltros();
        if (!f.id_ano || !f.id_modalidad || !f.id_titulo || !f.id_grado || !f.id_seccion) {
            return Swal.fire('Atención', 'Seleccione todos los filtros.', 'warning');
        }
        const total = await window.OrdenListadoService.asignarSiguienteNumero(f);
        if (total === 0) {
            Swal.fire('Información', 'No hay estudiantes pendientes por numerar.', 'info');
        } else {
            Swal.fire('Listo', `Se asignó el número siguiente a ${total} estudiante(s).`, 'success');
            refrescarTabla();
        }
    });
}

