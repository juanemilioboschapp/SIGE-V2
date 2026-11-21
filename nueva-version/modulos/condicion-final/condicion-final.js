let catalogoCondicionesCf = [];

async function inicializarCondicionFinal() {
    catalogoCondicionesCf = await window.CondicionFinalService.obtenerCatalogoCondiciones();
    await cargarCombosCondicionFinal();
    configurarEventosCondicionFinal();
}

async function cargarCombosCondicionFinal() {
    const llenar = (id, datos, valKey, txtKey, textoDefecto = 'Seleccione...') => {
        const sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = `<option value="">${textoDefecto}</option>`;
        (datos || []).forEach(d => {
            const opt = document.createElement('option');
            opt.value = d[valKey];
            opt.textContent = d[txtKey];
            sel.appendChild(opt);
        });
    };

    const [anos, mods, tits, grads, secs] = await Promise.all([
        supabaseClient.from('ano_escolar_tabla').select('id_ano, ano_escolar').eq('activo', true).order('id_ano', { ascending: false }),
        supabaseClient.from('modalidades_tabla').select('id_modalidad, modalidad').eq('activo', true).order('modalidad'),
        supabaseClient.from('titulo_tabla').select('id_titulo, titulo').eq('activo', true).order('titulo'),
        supabaseClient.from('grados_tabla').select('id_grado, grado').eq('activo', true).order('id_grado'),
        supabaseClient.from('secciones_tabla').select('id_seccion, seccion').eq('activo', true).order('seccion')
    ]);

    llenar('cfIdAno', anos.data, 'id_ano', 'ano_escolar');
    if (anos.data && anos.data.length > 0) document.getElementById('cfIdAno').value = anos.data[0].id_ano;
    llenar('cfIdModalidad', mods.data, 'id_modalidad', 'modalidad');
    llenar('cfIdTitulo', tits.data, 'id_titulo', 'titulo');
    llenar('cfIdGrado', grads.data, 'id_grado', 'grado');
    llenar('cfIdSeccion', secs.data, 'id_seccion', 'seccion');
    llenar('cfSelectMasivo', catalogoCondicionesCf, 'id_condicion_academica', 'condicion_academica', 'Asignar condición a todos...');
}

function construirOpcionesCondicion(idSeleccionado) {
    let html = '<option value="">-- Sin asignar --</option>';
    catalogoCondicionesCf.forEach(c => {
        const sel = String(c.id_condicion_academica) === String(idSeleccionado) ? 'selected' : '';
        html += `<option value="${c.id_condicion_academica}" ${sel}>${c.condicion_academica}</option>`;
    });
    return html;
}

function renderizarFilasCf(tbody, lista, esIndividual = false) {
    if (!lista || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">No se encontraron registros.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(item => {
        const e = item.estudiantes_tabla;
        const nombre = `${e.primer_apellido} ${e.segundo_apellido || ''} ${e.primer_nombre} ${e.segundo_nombre || ''}`.replace(/\s+/g, ' ').trim();
        const colExtra = esIndividual
            ? `<td>${item.grados_tabla?.grado || ''} - ${item.secciones_tabla?.seccion || ''} (${item.titulo_tabla?.titulo || ''})</td>`
            : `<td class="text-center fw-bold">${item.numero_orden || '-'}</td>`;

        return `<tr data-id-inscripcion="${item.id_inscripcion}">
            ${esIndividual ? `<td>${e.codigo_sigerd}</td><td>${nombre}</td>${colExtra}` : `${colExtra}<td>${e.codigo_sigerd}</td><td>${nombre}</td>`}
            <td>
                <select class="form-select form-select-sm sel-condicion-cf">
                    ${construirOpcionesCondicion(item.id_condicion_academica)}
                </select>
            </td>
            <td class="text-center">
                <input type="checkbox" class="form-check-input chk-activo-cf" ${item.activo ? 'checked' : ''}>
            </td>
        </tr>`;
    }).join('');
}

function configurarEventosCondicionFinal() {
    const filtrosCurso = ['cfIdAno', 'cfIdModalidad', 'cfIdTitulo', 'cfIdGrado', 'cfIdSeccion'];

    const cargarTablaCurso = async () => {
        const f = {
            id_ano: document.getElementById('cfIdAno').value,
            id_modalidad: document.getElementById('cfIdModalidad').value,
            id_titulo: document.getElementById('cfIdTitulo').value,
            id_grado: document.getElementById('cfIdGrado').value,
            id_seccion: document.getElementById('cfIdSeccion').value
        };
        const tbody = document.getElementById('tbodyCfCurso');
        if (!f.id_ano || !f.id_modalidad || !f.id_titulo || !f.id_grado || !f.id_seccion) return;
        const lista = await window.CondicionFinalService.obtenerPorCurso(f);
        renderizarFilasCf(tbody, lista, false);
    };

    filtrosCurso.forEach(id => document.getElementById(id)?.addEventListener('change', cargarTablaCurso));

    // Aplicar misma condición a toda la lista del curso
    document.getElementById('btnAplicarMasivo')?.addEventListener('click', () => {
        const val = document.getElementById('cfSelectMasivo').value;
        if (!val) return Swal.fire('Atención', 'Seleccione una condición primero.', 'warning');
        document.querySelectorAll('#tbodyCfCurso .sel-condicion-cf').forEach(sel => sel.value = val);
    });

    // Buscar estudiante individual
    const ejecutarBusquedaIndiv = async () => {
        const idAno = document.getElementById('cfIdAno').value;
        const txt = document.getElementById('txtBuscarCfEst').value.trim();
        if (!idAno || txt.length < 2) return Swal.fire('Atención', 'Seleccione el Año Escolar y escriba al menos 2 letras o números.', 'warning');
        const lista = await window.CondicionFinalService.buscarPorEstudiante(idAno, txt);
        renderizarFilasCf(document.getElementById('tbodyCfIndiv'), lista, true);
    };
    document.getElementById('btnBuscarCfEst')?.addEventListener('click', ejecutarBusquedaIndiv);

    // Función genérica para guardar filas de cualquier tabla
    const guardarDesdeTabla = async (idTbody) => {
        const filas = Array.from(document.querySelectorAll(`#${idTbody} tr[data-id-inscripcion]`));
        if (filas.length === 0) return Swal.fire('Atención', 'No hay registros para guardar.', 'warning');

        const registros = filas.map(tr => ({
            id_inscripcion: tr.dataset.idInscripcion,
            id_condicion_academica: tr.querySelector('.sel-condicion-cf').value || null,
            activo: tr.querySelector('.chk-activo-cf').checked
        }));

        await window.CondicionFinalService.guardarCambiosMasivos(registros);
        Swal.fire('Guardado', `Se actualizaron ${registros.length} registro(s) correctamente.`, 'success');
    };

    document.getElementById('btnGuardarCfCurso')?.addEventListener('click', () => guardarDesdeTabla('tbodyCfCurso'));
    document.getElementById('btnGuardarCfIndiv')?.addEventListener('click', () => guardarDesdeTabla('tbodyCfIndiv'));
}
