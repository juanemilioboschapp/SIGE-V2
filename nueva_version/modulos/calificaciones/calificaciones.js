let ordenanzaActualCalif = null;
let plantillaCamposCalif = [];
let estudiantesNotasActual = [];
let ctxDocenteCalif = null;
let todasSeccionesCalif = [];

function llenarComboCalif(id, lista, campoId, campoTexto) {
    const cmb = document.getElementById(id);
    if (!cmb) return;
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    (lista || []).forEach(item => {
        const texto = typeof campoTexto === 'function' ? campoTexto(item) : item[campoTexto];
        cmb.innerHTML += `<option value="${item[campoId]}">${texto}</option>`;
    });
}

async function inicializarCalificaciones() {
    try {
        const filtros = await obtenerFiltrosBaseCalificaciones();
        ctxDocenteCalif = filtros.ctxDocente;
        todasSeccionesCalif = filtros.secciones;

        llenarComboCalif('cmbCalifAno', filtros.anos, 'id_ano', 'ano_escolar');
        llenarComboCalif('cmbCalifSeccion', filtros.secciones, 'id_seccion', 'seccion');

        document.getElementById('cmbCalifAno').addEventListener('change', cargarOfertasDelAnoCalif);
        document.getElementById('cmbCalifOferta').addEventListener('change', manejarCambioContextoCalif);
        document.getElementById('cmbCalifSeccion').addEventListener('change', async () => {
            const ctx = obtenerContextoFiltrosCalif();
            if (ctx.id_ano && ctx.id_grado && ctx.id_modalidad && ctx.id_titulo) {
                const componentes = await obtenerComponentesGrado(ctx, ctxDocenteCalif);
                llenarComboCalif('cmbCalifComponente', componentes, 'id_componente', c => c.componentes_curriculares_tabla.componente);
            }
            await cargarMatrizCalificaciones();
        });
        document.getElementById('cmbCalifComponente').addEventListener('change', cargarMatrizCalificaciones);

        document.getElementById('cmbCalifSemestre').addEventListener('change', async () => {
            const cmbComp = document.getElementById('cmbCalifComponente');
            const idComponentePrevio = cmbComp.value;

            const ctx = obtenerContextoFiltrosCalif();
            const componentes = await obtenerComponentesGrado(ctx, ctxDocenteCalif);
            llenarComboCalif('cmbCalifComponente', componentes, 'id_componente', c => c.componentes_curriculares_tabla.componente);

            if (idComponentePrevio && Array.from(cmbComp.options).some(opt => opt.value === idComponentePrevio)) {
                cmbComp.value = idComponentePrevio;
                await cargarMatrizCalificaciones();
            } else {
                ocultarTablasCalificaciones();
            }
        });

        document.getElementById('btnGuardarCalificaciones').addEventListener('click', guardarCalificacionesMatriz);
    } catch (e) {
        console.error(e);
        mensajeError('Error al inicializar módulo de calificaciones.');
    }
}

function ocultarTablasCalificaciones() {
    document.getElementById('contenedorTablaSemestral').style.display = 'none';
    document.getElementById('contenedorTablaPeriodos').style.display = 'none';
    document.getElementById('contenedorTablaCompetencias').style.display = 'none';
    document.getElementById('btnGuardarCalificaciones').disabled = true;
}

async function cargarOfertasDelAnoCalif() {
    const idAno = Number(document.getElementById('cmbCalifAno').value);
    const cmb = document.getElementById('cmbCalifOferta');
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    await manejarCambioContextoCalif();
    if (!idAno) return;

    try {
        const ofertas = await obtenerOfertasConfiguradasPorAno(idAno, ctxDocenteCalif);
        ofertas.forEach(o => {
            const grado = o.grados_tabla?.grado || '';
            const mod = o.modalidades_tabla?.modalidad || '';
            const tit = o.titulo_tabla?.titulo || o.titulo_tabla?.nombre || '';
            cmb.innerHTML += `<option value="${o.id_grado}|${o.id_modalidad}|${o.id_titulo}">${grado} - ${mod} - ${tit}</option>`;
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error cargando grados y títulos del año.');
    }
}

async function manejarCambioContextoCalif() {
    ordenanzaActualCalif = null;
    const ctx = obtenerContextoFiltrosCalif();
    ocultarTablasCalificaciones();
    document.getElementById('badgeMinimoAprobatorio').textContent = 'Mínimo aprobatorio: --';
    document.getElementById('barraSubfiltrosCalif').style.display = 'none';
    document.getElementById('cmbCalifComponente').innerHTML = '<option value="">Seleccione...</option>';

    // Filtrar secciones disponibles según el contexto del docente y el curso elegido
    let seccionesDisponibles = todasSeccionesCalif;
    if (ctxDocenteCalif?.esDocenteRestringido) {
        if (ctx.id_ano && ctx.id_grado && ctx.id_modalidad && ctx.id_titulo) {
            const idsSecCurso = new Set(
                ctxDocenteCalif.asignaciones
                    .filter(a =>
                        Number(a.id_ano) === Number(ctx.id_ano) &&
                        Number(a.id_grado) === Number(ctx.id_grado) &&
                        Number(a.id_modalidad) === Number(ctx.id_modalidad) &&
                        Number(a.id_titulo || 0) === Number(ctx.id_titulo || 0)
                    )
                    .map(a => Number(a.id_seccion))
            );
            seccionesDisponibles = todasSeccionesCalif.filter(s => idsSecCurso.has(Number(s.id_seccion)));
        } else {
            seccionesDisponibles = [];
        }
    }
    llenarComboCalif('cmbCalifSeccion', seccionesDisponibles, 'id_seccion', 'seccion');

    if (!ctx.id_ano || !ctx.id_modalidad || !ctx.id_titulo || !ctx.id_grado) return;

    try {
        const ordenanza = await obtenerOrdenanzaEvaluacionGrado(ctx);
        ordenanzaActualCalif = ordenanza;
        if (!ordenanza) {
            document.getElementById('lblInfoOrdenanza').textContent = 'Sin ordenanza de evaluación asignada a este grado.';
            return;
        }

        plantillaCamposCalif = await obtenerPlantillaYControlCalif({
            id_ano: ctx.id_ano,
            id_forma_evaluacion: ordenanza.id_forma_evaluacion
        });

        const forma = ordenanza.formas_evaluacion_tabla?.forma_evaluacion?.toUpperCase() || '';
        const esSemestral = forma.includes('SEMEST');

        document.getElementById('lblInfoOrdenanza').textContent = `Ordenanza: ${ordenanza.ordenanza} (${forma})`;
        document.getElementById('badgeMinimoAprobatorio').textContent = `Mínimo aprobatorio: ${ordenanza.minimo_aprobatorio}`;
        document.getElementById('barraSubfiltrosCalif').style.display = 'flex';
        document.getElementById('grupoCmbSemestre').style.display = esSemestral ? 'block' : 'none';

        const ctxComp = obtenerContextoFiltrosCalif();
        if (esSemestral) {
            document.getElementById('cmbCalifSemestre').value = '1';
            ctxComp.numero_semestre = 1;
        }

        const componentes = await obtenerComponentesGrado(ctxComp, ctxDocenteCalif);
        llenarComboCalif('cmbCalifComponente', componentes, 'id_componente', c => c.componentes_curriculares_tabla.componente);
    } catch (e) {
        console.error(e);
        mensajeError('Error al consultar la ordenanza del grado.');
    }
}

function obtenerContextoFiltrosCalif() {
    const ofertaVal = document.getElementById('cmbCalifOferta').value || '';
    const [id_grado, id_modalidad, id_titulo] = ofertaVal.split('|').map(Number);
    const forma = ordenanzaActualCalif?.formas_evaluacion_tabla?.forma_evaluacion?.toUpperCase() || '';
    const esSemestral = forma.includes('SEMEST');

    return {
        id_ano: Number(document.getElementById('cmbCalifAno').value) || null,
        id_grado: id_grado || null,
        id_modalidad: id_modalidad || null,
        id_titulo: id_titulo || null,
        id_seccion: Number(document.getElementById('cmbCalifSeccion').value) || null,
        id_componente: Number(document.getElementById('cmbCalifComponente').value) || null,
        numero_semestre: esSemestral ? (Number(document.getElementById('cmbCalifSemestre').value) || 1) : null,
        ciclo: esSemestral ? (Number(document.getElementById('cmbCalifSemestre').value) || 1) : 0
    };
}

function recalcularFilaSemestral(tr) {
    const min = Number(ordenanzaActualCalif?.minimo_aprobatorio || 70);
    const val = cod => { const el = tr.querySelector(`[data-codigo="${cod}"]`); return el.value === '' ? null : Math.min(100, Math.max(0, Number(el.value))); };
    const set = (c, v, rojo = false) => { const el = tr.querySelector(`[data-calc="${c}"]`); el.textContent = v ?? ''; el.classList.toggle('text-danger', rojo); };
    const toggleLock = (cod, cond) => { const el = tr.querySelector(`[data-codigo="${cod}"]`); el.disabled = el.dataset.cerrado === '1' || !cond; };

    const [p1, p2, p3, p4, cpfs, cpc, cpex] = ['P1', 'P2', 'P3', 'P4', 'CPFS', 'CPC', 'CPEX'].map(val);
    const parciales = [p1, p2, p3, p4].filter(v => v !== null);
    const pcp = parciales.length === 4 ? Math.round(parciales.reduce((a, b) => a + b, 0) / 4) : null;
    const pct70_pcp = pcp !== null ? Math.round(pcp * 0.7) : null;
    const pct30_cpfs = cpfs !== null ? Math.round(cpfs * 0.3) : null;
    const cfs = (pct70_pcp !== null && pct30_cpfs !== null) ? pct70_pcp + pct30_cpfs : null;

    const reqComp = cfs !== null && cfs < min;
    toggleLock('CPC', reqComp);
    const pct50_pcp = reqComp ? Math.round(pcp * 0.5) : null;
    const pct50_cpc = (reqComp && cpc !== null) ? Math.round(cpc * 0.5) : null;
    const cc = (pct50_pcp !== null && pct50_cpc !== null) ? pct50_pcp + pct50_cpc : null;

    const reqExt = reqComp && cc !== null && cc < min;
    toggleLock('CPEX', reqExt);
    const pct30_pcp = reqExt ? Math.round(pcp * 0.3) : null;
    const pct70_cpex = (reqExt && cpex !== null) ? Math.round(cpex * 0.7) : null;
    const cex = (pct30_pcp !== null && pct70_cpex !== null) ? pct30_pcp + pct70_cpex : null;

    let sit = '';
    if (cfs !== null) sit = cfs >= min ? 'Aprobada' : (cc !== null ? (cc >= min ? 'Aprobada' : (cex !== null ? (cex >= min ? 'Aprobada' : 'Pendiente') : 'Extraordinario')) : 'Completivo');

    set('pcp', pcp); set('pct70_pcp', pct70_pcp); set('pct30_cpfs', pct30_cpfs); set('cfs', cfs, cfs !== null && cfs < min);
    set('pct50_pcp', pct50_pcp); set('pct50_cpc', pct50_cpc); set('cc', cc, cc !== null && cc < min);
    set('pct30_pcp', pct30_pcp); set('pct70_cpex', pct70_cpex); set('cex', cex, cex !== null && cex < min);
    set('situacion_final', sit, sit === 'Pendiente');

    tr._resumen = { situacion_final: sit || null };
    tr._valores = { P1: p1, P2: p2, P3: p3, P4: p4, CPFS: cpfs, CFS: cfs, CPC: reqComp ? cpc : null, CC: reqComp ? cc : null, CPEX: reqExt ? cpex : null, CEX: reqExt ? cex : null };
}

function recalcularFilaPeriodos(tr) {
    const min = Number(ordenanzaActualCalif?.minimo_aprobatorio || 70);
    const val = cod => { const el = tr.querySelector(`[data-codigo="${cod}"]`); return el.value === '' ? null : Math.min(100, Math.max(0, Number(el.value))); };
    const set = (c, v, rojo = false) => { const el = tr.querySelector(`[data-calc="${c}"]`); el.textContent = v ?? ''; el.classList.toggle('text-danger', rojo); };
    const toggleLock = (cod, cond) => { const el = tr.querySelector(`[data-codigo="${cod}"]`); el.disabled = el.dataset.cerrado === '1' || !cond; };

    const [p1, p2, p3, p4, cpc, cpex] = ['P1', 'P2', 'P3', 'P4', 'CPC', 'CPEX'].map(val);
    const parciales = [p1, p2, p3, p4].filter(v => v !== null);
    const cf = parciales.length === 4 ? Math.round(parciales.reduce((a, b) => a + b, 0) / 4) : null;

    const reqComp = cf !== null && cf < min;
    toggleLock('CPC', reqComp);
    const pct50_cf = reqComp ? Math.round(cf * 0.5) : null;
    const pct50_cpc = (reqComp && cpc !== null) ? Math.round(cpc * 0.5) : null;
    const cc = (pct50_cf !== null && pct50_cpc !== null) ? pct50_cf + pct50_cpc : null;

    const reqExt = reqComp && cc !== null && cc < min;
    toggleLock('CPEX', reqExt);
    const pct30_cf = reqExt ? Math.round(cf * 0.3) : null;
    const pct70_cpex = (reqExt && cpex !== null) ? Math.round(cpex * 0.7) : null;
    const cex = (pct30_cf !== null && pct70_cpex !== null) ? pct30_cf + pct70_cpex : null;

    let sit = '';
    if (cf !== null) sit = cf >= min ? 'Aprobada' : (cc !== null ? (cc >= min ? 'Aprobada' : (cex !== null ? (cex >= min ? 'Aprobada' : 'Pendiente') : 'Extraordinario')) : 'Completivo');

    set('cf', cf, cf !== null && cf < min);
    set('pct50_cf', pct50_cf); set('pct50_cpc', pct50_cpc); set('cc', cc, cc !== null && cc < min);
    set('pct30_cf', pct30_cf); set('pct70_cpex', pct70_cpex); set('cex', cex, cex !== null && cex < min);
    set('situacion_final', sit, sit === 'Pendiente');

    tr._resumen = { situacion_final: sit || null };
    tr._valores = { P1: p1, P2: p2, P3: p3, P4: p4, CF: cf, CPC: reqComp ? cpc : null, CC: reqComp ? cc : null, CPEX: reqExt ? cpex : null, CEX: reqExt ? cex : null };
}

async function cargarMatrizCalificaciones() {
    const ctx = obtenerContextoFiltrosCalif();
    const forma = ordenanzaActualCalif?.formas_evaluacion_tabla?.forma_evaluacion?.toUpperCase() || '';
    ocultarTablasCalificaciones();
    if (!ctx.id_seccion || !ctx.id_componente) return;

    const esSemestral = forma.includes('SEMEST');
    const esPeriodos = forma.includes('PERIOD') || forma.includes('PERÍOD');
    const esCompetencias = forma.includes('COMPET');
    if (!esSemestral && !esPeriodos && !esCompetencias) return;

    const cerrados = new Map(plantillaCamposCalif.map(c => [c.codigo_campo, c.cerrado]));

    try {
        estudiantesNotasActual = await obtenerEstudiantesYNotasVertical(ctx);
        const tbodyId = esSemestral ? 'tbodyCalifSemestral' : (esPeriodos ? 'tbodyCalifPeriodos' : 'tbodyCalifCompetencias');
        const contId = esSemestral ? 'contenedorTablaSemestral' : (esPeriodos ? 'contenedorTablaPeriodos' : 'contenedorTablaCompetencias');
        const tbody = document.getElementById(tbodyId);
        const anchoInp = esCompetencias ? '28px' : '44px';

        tbody.innerHTML = '';

        if (esSemestral) {
            document.getElementById('thTituloSemestre').textContent = ctx.numero_semestre === 1 ? 'PRIMER SEMESTRE' : 'SEGUNDO SEMESTRE';
        }

        estudiantesNotasActual.forEach((item, idx) => {
            const est = item.estudiantes_tabla || {};
            const apellidos = [est.primer_apellido, est.segundo_apellido].filter(Boolean).join(' ');
            const nombres = [est.primer_nombre, est.segundo_nombre].filter(Boolean).join(' ');
            const nombre = [apellidos, nombres].filter(Boolean).join(', ');

            const condTexto = (item.condicion_academica_tabla?.condicion_academica || '').toUpperCase();
            const esTrasladado = condTexto.includes('TRANSFER') || condTexto.includes('TRASLAD');
            const esAbandono = condTexto.includes('ABANDON') || condTexto.includes('RETIR');
            const claseFila = esTrasladado ? 'fila-traslado' : (esAbandono ? 'fila-abandono' : '');
            const badgeEstado = esTrasladado
                ? ' <span class="badge text-dark ms-1" style="background-color:#fd7e14;">Transferido</span>'
                : (esAbandono ? ' <span class="badge bg-danger ms-1">Abandono</span>' : '');

            
            
            const v = item.registro?.valores || {};
            const inpHtml = cod => `<td><input type="number" min="0" max="100" style="width:${anchoInp};" class="form-control form-control-sm text-center p-0 inp-nota" data-codigo="${cod}" data-cerrado="${cerrados.get(cod) ? '1' : '0'}" ${cerrados.get(cod) ? 'disabled' : ''} value="${v[cod] ?? ''}"></td>`;

            if (esSemestral) {
                tbody.innerHTML += `
                    <tr data-idx="${idx}" class="${claseFila}">
                        <td>${item.numero_orden || idx + 1}</td>
                        <td class="text-start text-nowrap">${nombre}${badgeEstado}</td>
                        ${['P1', 'P2', 'P3', 'P4'].map(inpHtml).join('')}
                        <td class="fw-bold" data-calc="pcp"></td><td data-calc="pct70_pcp"></td>
                        ${inpHtml('CPFS')}<td data-calc="pct30_cpfs"></td><td class="fw-bold" data-calc="cfs"></td>
                        <td data-calc="pct50_pcp"></td>${inpHtml('CPC')}<td data-calc="pct50_cpc"></td><td class="fw-bold" data-calc="cc"></td>
                        <td data-calc="pct30_pcp"></td>${inpHtml('CPEX')}<td data-calc="pct70_cpex"></td><td class="fw-bold" data-calc="cex"></td>
                        <td class="fw-bold" data-calc="situacion_final"></td>
                    </tr>`;
                recalcularFilaSemestral(tbody.lastElementChild);
            } else if (esPeriodos) {
                tbody.innerHTML += `
                    <tr data-idx="${idx}" class="${claseFila}">
                        <td>${item.numero_orden || idx + 1}</td>
                        <td class="text-start text-nowrap">${nombre}${badgeEstado}</td>
                        ${['P1', 'P2', 'P3', 'P4'].map(inpHtml).join('')}
                        <td class="fw-bold" data-calc="cf"></td>
                        <td data-calc="pct50_cf"></td>${inpHtml('CPC')}<td data-calc="pct50_cpc"></td><td class="fw-bold" data-calc="cc"></td>
                        <td data-calc="pct30_cf"></td>${inpHtml('CPEX')}<td data-calc="pct70_cpex"></td><td class="fw-bold" data-calc="cex"></td>
                        <td class="fw-bold" data-calc="situacion_final"></td>
                    </tr>`;
                recalcularFilaPeriodos(tbody.lastElementChild);
            } else {
                const bloqueComp = c => ['P1', 'RP1', 'P2', 'RP2', 'P3', 'RP3', 'P4', 'RP4'].map(p => inpHtml(`C${c}_${p}`)).join('');
                tbody.innerHTML += `
                    <tr data-idx="${idx}" class="${claseFila}">
                        <td>${item.numero_orden || idx + 1}</td>
                        <td class="text-start text-nowrap">${nombre}${badgeEstado}</td>
                        ${[1, 2, 3, 4].map(bloqueComp).join('')}
                        <td class="fw-bold bg-light" data-calc="pc1"></td>
                        <td class="fw-bold bg-light" data-calc="pc2"></td>
                        <td class="fw-bold bg-light" data-calc="pc3"></td>
                        <td class="fw-bold bg-light" data-calc="pc4"></td>
                        <td class="fw-bold" data-calc="cf"></td>
                        <td data-calc="pct50_cf"></td>${inpHtml('CPC')}<td data-calc="pct50_cpc"></td><td class="fw-bold" data-calc="cc"></td>
                        <td data-calc="pct30_cf"></td>${inpHtml('CPEX')}<td data-calc="pct70_cpex"></td><td class="fw-bold" data-calc="cex"></td>
                        ${inpHtml('CPES')}<td class="fw-bold" data-calc="ces"></td>
                        <td class="fw-bold" data-calc="situacion_final"></td>
                    </tr>`;
                recalcularFilaCompetencias(tbody.lastElementChild);
            }

        });

        tbody.querySelectorAll('.inp-nota').forEach(inp => {
            inp.addEventListener('input', e => {
                const el = e.target;
                if (el.value !== '' && (isNaN(Number(el.value)) || Number(el.value) < 0 || Number(el.value) > 100)) {
                    mensajeError('La calificación debe estar entre 0 y 100.');
                    el.value = '';
                }
                const tr = el.closest('tr');
                if (esSemestral) recalcularFilaSemestral(tr);
                else if (esPeriodos) recalcularFilaPeriodos(tr);
                else recalcularFilaCompetencias(tr);
            });

            if (esCompetencias) {
                inp.addEventListener('change', e => {
                    const el = e.target;
                    const cod = el.dataset.codigo;
                    if (!cod.includes('_RP') || el.value === '') return;
                    const tr = el.closest('tr');
                    const pVal = tr.querySelector(`[data-codigo="${cod.replace('_RP', '_P')}"]`)?.value;
                    if (pVal !== '' && Number(el.value) < Number(pVal)) {
                        mensajeAdvertencia(`La recuperación (${cod}) no puede ser menor que la calificación del período (${pVal}).`);
                        el.value = '';
                        recalcularFilaCompetencias(tr);
                    }
                });
            }
        });

        document.getElementById(contId).style.display = 'block';
        document.getElementById('btnGuardarCalificaciones').disabled = estudiantesNotasActual.length === 0;
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar calificaciones.');
    }
}

function recalcularFilaCompetencias(tr) {
    const min = Number(ordenanzaActualCalif?.minimo_aprobatorio || 70);
    const val = cod => { const el = tr.querySelector(`[data-codigo="${cod}"]`); return el.value === '' ? null : Math.min(100, Math.max(0, Number(el.value))); };
    const set = (c, v, rojo = false) => { const el = tr.querySelector(`[data-calc="${c}"]`); el.textContent = v ?? ''; el.classList.toggle('text-danger', rojo); };
    const toggleLock = (cod, cond) => { const el = tr.querySelector(`[data-codigo="${cod}"]`); el.disabled = el.dataset.cerrado === '1' || !cond; };

    const valoresGuardar = {};
    const promediosComp = [];

    for (let c = 1; c <= 4; c++) {
        const efectivos = [];
        for (let p = 1; p <= 4; p++) {
            const codP = `C${c}_P${p}`;
            const codRP = `C${c}_RP${p}`;
            const notaP = val(codP);
            const reqRP = notaP !== null && notaP < min;
            toggleLock(codRP, reqRP);

            const notaRP = reqRP ? val(codRP) : null;
            if (!reqRP && tr.querySelector(`[data-codigo="${codRP}"]`).value !== '') {
                tr.querySelector(`[data-codigo="${codRP}"]`).value = '';
            }

            valoresGuardar[codP] = notaP;
            valoresGuardar[codRP] = notaRP;

            if (notaP !== null) {
                efectivos.push(notaRP !== null && notaRP >= notaP ? notaRP : notaP);
            }
        }
        const pc = efectivos.length === 4 ? Math.round(efectivos.reduce((a, b) => a + b, 0) / 4) : null;
        set(`pc${c}`, pc, pc !== null && pc < min);
        if (pc !== null) promediosComp.push(pc);
    }

    const cf = promediosComp.length === 4 ? Math.round(promediosComp.reduce((a, b) => a + b, 0) / 4) : null;
    const reqComp = cf !== null && cf < min;
    toggleLock('CPC', reqComp);
    const cpc = reqComp ? val('CPC') : null;
    if (!reqComp && tr.querySelector('[data-codigo="CPC"]')?.value !== '') {
        tr.querySelector('[data-codigo="CPC"]').value = '';
    }
    const pct50_cf = reqComp ? Math.round(cf * 0.5) : null;
    const pct50_cpc = (reqComp && cpc !== null) ? Math.round(cpc * 0.5) : null;
    const cc = (pct50_cf !== null && pct50_cpc !== null) ? pct50_cf + pct50_cpc : null;

    const reqExt = reqComp && cc !== null && cc < min;
    toggleLock('CPEX', reqExt);
    const cpex = reqExt ? val('CPEX') : null;
    if (!reqExt && tr.querySelector('[data-codigo="CPEX"]')?.value !== '') {
        tr.querySelector('[data-codigo="CPEX"]').value = '';
    }
    const pct30_cf = reqExt ? Math.round(cf * 0.3) : null;
    const pct70_cpex = (reqExt && cpex !== null) ? Math.round(cpex * 0.7) : null;
    const cex = (pct30_cf !== null && pct70_cpex !== null) ? pct30_cf + pct70_cpex : null;
    // Evaluación Especial: examen vale (100 - CF) y CES = CF + CPES
    const reqEsp = reqExt && cex !== null && cex < min;
    const inpCpes = tr.querySelector('[data-codigo="CPES"]');
    toggleLock('CPES', reqEsp);

    let cpes = null;
    let ces = null;

    if (reqEsp && cf !== null) {
        const maxCpes = Math.max(0, 100 - cf);
        if (inpCpes) {
            inpCpes.max = maxCpes;
            inpCpes.title = `Valor máximo de la prueba especial: ${maxCpes} pts (100 - ${cf})`;
        }

        if (inpCpes && inpCpes.value !== '') {
            const vCpes = Number(inpCpes.value);
            if (isNaN(vCpes) || vCpes < 0 || vCpes > maxCpes) {
                mensajeAdvertencia(`Para una CF de ${cf}, la prueba especial (CPES) no puede ser mayor a ${maxCpes} puntos.`);
                inpCpes.value = '';
                cpes = null;
                ces = null;
            } else {
                cpes = vCpes;
                ces = cf + cpes;
            }
        }
    } else if (inpCpes) {
        inpCpes.removeAttribute('max');
        inpCpes.title = '';
        if (inpCpes.value !== '') inpCpes.value = '';
    }

    let sit = '';
    if (cf !== null) {
        if (cf >= min) sit = 'Aprobada';
        else if (cc === null) sit = 'Completivo';
        else if (cc >= min) sit = 'Aprobada';
        else if (cex === null) sit = 'Extraordinario';
        else if (cex >= min) sit = 'Aprobada';
        else if (ces === null) sit = 'Especial';
        else sit = ces >= min ? 'Aprobada' : 'Reprobada';
    }

    set('cf', cf, cf !== null && cf < min);
    set('pct50_cf', pct50_cf); set('pct50_cpc', pct50_cpc); set('cc', cc, cc !== null && cc < min);
    set('pct30_cf', pct30_cf); set('pct70_cpex', pct70_cpex); set('cex', cex, cex !== null && cex < min);
    set('ces', ces, ces !== null && ces < min);
    set('situacion_final', sit, sit === 'Reprobada');

    tr._resumen = { situacion_final: sit || null };
    tr._valores = { ...valoresGuardar, CF: cf, CPC: cpc, CC: cc, CPEX: cpex, CEX: cex, CPES: cpes, CES: ces };
}

async function guardarCalificacionesMatriz() {
    const btn = document.getElementById('btnGuardarCalificaciones');
    const ctx = obtenerContextoFiltrosCalif();
    const forma = ordenanzaActualCalif?.formas_evaluacion_tabla?.forma_evaluacion?.toUpperCase() || '';
    const tbodyId = forma.includes('SEMEST') ? 'tbodyCalifSemestral' : (forma.includes('COMPET') ? 'tbodyCalifCompetencias' : 'tbodyCalifPeriodos');
    const mapaCampos = new Map(plantillaCamposCalif.map(c => [c.codigo_campo, c.id_campo]));

    try {
        btn.disabled = true;

        const filasConDatos = Array.from(document.querySelectorAll(`#${tbodyId} tr`)).filter(tr => {
            const idx = Number(tr.dataset.idx);
            const estActual = estudiantesNotasActual[idx];
            const valoresObj = tr._valores || {};
            const tieneAlgunaNota = Object.values(valoresObj).some(v => v !== null && v !== undefined && v !== '');
            const teniaRegistroPrevio = !!(estActual?.registro && Object.keys(estActual.registro.valores || {}).length > 0);
            return tieneAlgunaNota || teniaRegistroPrevio;
        });

        if (filasConDatos.length === 0) {
            mensajeAdvertencia('No hay calificaciones digitadas para guardar.');
            return;
        }

        const payload = filasConDatos.map(tr => {
            const idx = Number(tr.dataset.idx);
            const valoresObj = tr._valores || {};
            const resumenObj = tr._resumen || { situacion_final: null };

            return {
                encabezado: {
                    id_inscripcion: estudiantesNotasActual[idx].id_inscripcion,
                    id_componente: ctx.id_componente,
                    id_ordenanza: ordenanzaActualCalif.id_ordenanza,
                    ciclo: ctx.ciclo,
                    ...resumenObj,
                    fecha_actualizacion: new Date().toISOString()
                },
                valores: Object.entries(valoresObj)
                    .filter(([cod]) => mapaCampos.has(cod))
                    .map(([cod, valor]) => ({ id_campo: mapaCampos.get(cod), valor }))
            };
        });

        await guardarNotasVerticalBD(payload);
        mensajeExito(`Calificaciones guardadas correctamente (${payload.length} estudiante(s)).`);

        // Limpiar campos y ocultar tabla después de guardar
        ordenanzaActualCalif = null;
        estudiantesNotasActual = [];
        document.getElementById('cmbCalifAno').value = '';
        document.getElementById('cmbCalifOferta').innerHTML = '<option value="">Seleccione año escolar...</option>';
        document.getElementById('cmbCalifSeccion').value = '';
        document.getElementById('cmbCalifComponente').innerHTML = '<option value="">Seleccione...</option>';
        document.getElementById('lblInfoOrdenanza').textContent = 'Seleccione los filtros para detectar la ordenanza';
        document.getElementById('badgeMinimoAprobatorio').textContent = 'Mínimo aprobatorio: --';
        document.getElementById('barraSubfiltrosCalif').style.display = 'none';
        ocultarTablasCalificaciones();
    } catch (e) {
        console.error(e);
        mensajeError(e.message || 'Error al guardar calificaciones.');
    } finally {
        btn.disabled = false;
        document.getElementById('btnGuardarCalificaciones').disabled = true;
    }
}

window.inicializarCalificaciones = inicializarCalificaciones;
