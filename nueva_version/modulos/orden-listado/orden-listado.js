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

function validarDuplicadosOrdenManual() {
    const inputs = Array.from(document.querySelectorAll('.inp-orden-manual'));
    const conteo = {};

    inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val !== '') conteo[val] = (conteo[val] || 0) + 1;
    });

    let duplicado = null;
    inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val !== '' && conteo[val] > 1) {
            inp.classList.add('is-invalid', 'border-danger');
            duplicado = val;
        } else {
            inp.classList.remove('is-invalid', 'border-danger');
        }
    });

    return duplicado;
}

function moverFilaOrdenManual(btn, direccion) {
    const tr = btn.closest('tr');
    const tbody = tr.parentElement;
    const trVecino = direccion === 'arriba' ? tr.previousElementSibling : tr.nextElementSibling;
    if (!trVecino) return;

    const inpActual = tr.querySelector('.inp-orden-manual');
    const inpVecino = trVecino.querySelector('.inp-orden-manual');

    // Intercambiar los valores numéricos
    const tempVal = inpActual.value;
    inpActual.value = inpVecino.value;
    inpVecino.value = tempVal;

    // Intercambiar visualmente las filas en la tabla
    if (direccion === 'arriba') {
        tbody.insertBefore(tr, trVecino);
    } else {
        tbody.insertBefore(trVecino, tr);
    }

    validarDuplicadosOrdenManual();
    actualizarVisibilidadFlechasOrden();
}

function actualizarVisibilidadFlechasOrden() {
    const filas = Array.from(document.querySelectorAll('#tbodyOrdenListado tr'));
    filas.forEach((tr, idx) => {
        const btnArriba = tr.querySelector('.btn-subir-orden');
        const btnAbajo = tr.querySelector('.btn-bajar-orden');
        if (btnArriba) {
            btnArriba.classList.toggle('invisible', idx === 0);
            btnArriba.disabled = (idx === 0);
        }
        if (btnAbajo) {
            btnAbajo.classList.toggle('invisible', idx === filas.length - 1);
            btnAbajo.disabled = (idx === filas.length - 1);
        }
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
            const valOrden = item.numero_orden !== null && item.numero_orden !== undefined ? item.numero_orden : '';

            return `<tr>
                <td class="text-center">
                    <div class="input-group input-group-sm justify-content-center">
                        <button type="button" class="btn btn-outline-secondary px-1 btn-subir-orden" onclick="moverFilaOrdenManual(this, 'arriba')" title="Subir posición">
                            <i class="bi bi-arrow-up"></i>
                        </button>
                        <input type="number" min="1" class="form-control form-control-sm text-center fw-bold inp-orden-manual"
                            data-id-inscripcion="${item.id_inscripcion}"
                            value="${valOrden}"
                            placeholder="-"
                            oninput="validarDuplicadosOrdenManual()"
                            style="max-width: 62px;">
                        <button type="button" class="btn btn-outline-secondary px-1 btn-bajar-orden" onclick="moverFilaOrdenManual(this, 'abajo')" title="Bajar posición">
                            <i class="bi bi-arrow-down"></i>
                        </button>
                    </div>
                </td>
                <td>${e.codigo_sigerd}</td>
                <td>${nombre}</td>
                <td class="text-center">${item.fecha_inscripcion}</td>
            </tr>`;
        }).join('');

        actualizarVisibilidadFlechasOrden();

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

    document.getElementById('btnGuardarOrdenManual')?.addEventListener('click', async () => {
        const f = obtenerFiltros();
        if (!f.id_ano || !f.id_modalidad || !f.id_titulo || !f.id_grado || !f.id_seccion) {
            return Swal.fire('Atención', 'Seleccione todos los filtros.', 'warning');
        }

        const inputs = Array.from(document.querySelectorAll('.inp-orden-manual'));
        if (inputs.length === 0) return;

        const numeroDuplicado = validarDuplicadosOrdenManual();
        if (numeroDuplicado) {
            return Swal.fire('Números duplicados', `El número de orden ${numeroDuplicado} está repetido. Corríjalo antes de guardar.`, 'warning');
        }

        const cambios = [];
        for (const inp of inputs) {
            const raw = inp.value.trim();
            const num = raw === '' ? null : Number(raw);
            if (num !== null && (!Number.isInteger(num) || num < 1)) {
                inp.focus();
                return Swal.fire('Valor inválido', 'Todos los números de orden deben ser enteros mayores o iguales a 1.', 'warning');
            }
            cambios.push({
                id_inscripcion: Number(inp.dataset.idInscripcion),
                numero_orden: num
            });
        }

        await ejecutarConBloqueoBoton('btnGuardarOrdenManual', async () => {
            try {
                await window.OrdenListadoService.guardarOrdenManual(cambios);
                Swal.fire({
                    icon: 'success',
                    title: 'Orden guardado',
                    text: 'La numeración manual del listado se actualizó correctamente.',
                    showConfirmButton: false,
                    timer: 1600
                });
                await refrescarTabla();
            } catch (err) {
                console.error(err);
                mensajeError('Error al guardar el orden manual: ' + (err.message || 'Verifique los datos.'));
            }
        }, 'Guardando...');
    });
}
