// Pantallas. Todo se dibuja a partir de S (la partida) y U (lo que está abierto o a medio elegir).
(function (W) {
  const $ = (id) => document.getElementById(id), CLAVE = 'wotr-queller-1';
  let S = null, hist = [], U = { modal: null, f: {} }, cayeron = false;
  const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const copia = (x) => JSON.parse(JSON.stringify(x));
  let instala = null; // aviso de Chrome para instalar, si lo dio
  const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const NAC = Object.keys(W.NACIONES), ASE = Object.keys(W.ASENTAMIENTOS), dePL = (n) => W.NACIONES[n].bando === 'PL';
  const nombre = (k) => (W.region(k) || { n: k }).n;
  const CARA_PL = { C: 'Personaje', E: 'Evento', M: 'Alistar', H: 'Alistar/Ejército', W: 'Voluntad del Oeste' };

  // --- Guardado y deshacer ---
  const guardar = () => {
    for (let n = 40; n >= 0; n = n ? n >> 1 : -1) { try { localStorage.setItem(CLAVE, JSON.stringify({ S, hist: hist.slice(-n || hist.length) })); return; } catch (x) { hist = hist.slice(-n || hist.length); } }
  };
  const cargar = () => { try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && g.S && g.S.v === 1) { S = g.S; hist = g.hist || []; return true; } } catch (x) { /* sin partida guardada */ } return false; };
  function hacer(f) {
    const antes = JSON.stringify(S);
    try { f(); automatico(); } catch (x) { S = JSON.parse(antes); avisar(x.message); console.error(x); return dibujar(); }
    hist.push(antes); if (hist.length > 60) hist.shift();
    U = { modal: null, f: {} }; guardar(); dibujar();
  }
  // Pasos que no necesitan al jugador
  function automatico() {
    for (let i = 0; i < 20; i++) {
      const p = W.pendiente(S);
      if (p.tipo === 'nada') { W.sinSegundo(S); continue; }
      if (p.tipo === 'caza' && S.comLista) { W.tirar(S, p.n); S.comLista = false; S.sinDados = false; cayeron = true; continue; }
      return;
    }
  }
  let reloj; const avisar = (t) => { $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(reloj); reloj = setTimeout(() => { $('aviso').hidden = true; }, 3500); };

  // --- Piezas ---
  const b = (a, t, o = {}) => `<button class="b ${o.c || ''}" data-a="${a}"${o.v !== undefined ? ` data-v="${e(o.v)}"` : ''}${o.dis ? ' disabled' : ''}>${t}${o.s ? `<small>${o.s}</small>` : ''}</button>`;
  const dado = (bando, c, o = {}) => `<${o.a ? 'button' : 'span'} class="dado ${o.c || ''}" ${o.a ? `data-a="${o.a}" data-v="${o.v}"` : ''} ${o.st ? `style="${o.st}"` : ''} aria-label="${(bando === 'S' ? W.CARA_N : CARA_PL)[c]}"><img src="img/dados/${bando}_${c}.webp" alt=""></${o.a ? 'button' : 'span'}>`;
  const cuenta = (k, v, min = 0, max = 99) => `<span class="cuenta"><button data-a="menos" data-v="${k}" data-min="${min}" aria-label="Menos">−</button><b>${v}</b><button data-a="mas" data-v="${k}" data-max="${max}" aria-label="Más">+</button></span>`;
  const carta = (id) => `<button data-a="zoom" data-v="img/cartas/${id}.webp" aria-label="Ampliar ${e(W.CARTAS[id].n)}"><img class="carta" src="img/cartas/${id}.webp" alt="${e(W.CARTAS[id].n)}"></button>`;
  // Texto con los términos del diccionario tocables. Cada pantalla marca cada término una vez.
  let vistos = new Set();
  const gl = (t) => W.marcarTerminos(e(t), (k, m) => `<button class="term" data-a="regla" data-v="${k}">${m}</button>`, vistos);
  const prio = (t, l) => (l && l.length ? `<div class="prio"><h3>${t}</h3><ol>${l.map((x) => `<li>${gl(x)}</li>`).join('')}</ol></div>` : '');
  const escena = (cls, cap, t, cuerpo, pie) => `<section class="escena ${cls}"><div class="cima"><div class="cap">${cap}</div>${cls === 'som' && !U.pantalla ? `<span>${verObj()}${calcular()}${porque()}</span>` : ''}</div><h2>${t}</h2>${cuerpo}<div class="pie">${pie}</div></section>`;
  const parr = (l) => (l || []).map((x) => `<p>${gl(x)}</p>`).join('');
  const lug = (k, o = {}) => { const A = S.asent[k], D = W.region(k); return `<button class="ficha ${o.c || ''} ${A && A.dueno === 'S' && !o.sinColor ? 'som' : ''} ${A && A.asedio ? 'ase' : ''}" data-a="${o.a}" data-v="${k}">${A ? `<img src="img/lugares/${k}.webp" alt="">` : ''}<span>${e(D.n)}</span>${o.s ? `<small>${o.s}</small>` : ''}</button>`; };

  // --- Columnas ---
  function izquierda() {
    const C = S.com, pista = (n, max, v, fin) => Array.from({ length: max + 1 }, (_, i) => `<i class="${i === v ? 'on' : i < v ? 'ya' : ''} ${i === fin ? 'fin' : ''}">${i}</i>`).join('');
    return `<div class="col">
      <button class="marco" data-a="abrir" data-v="asent"><h2>Puntos de Victoria</h2><div class="cont pvs"><div><b class="s">${W.pv(S, 'S')}<small style="font-size:1.1rem"> / 10</small></b><span>La Sombra</span></div><div><b class="l">${W.pv(S, 'PL')}<small style="font-size:1.1rem"> / 4</small></b><span>Pueblos Libres</span></div></div></button>
      <button class="marco" data-a="abrir" data-v="com"><h2>La Comunidad</h2><div class="cont">
        <div class="fila"><span class="lugar">${W.enMordor(S) ? 'Marca de Mordor' : e(nombre(C.lugar))}</span><span class="sello ${C.oculta ? '' : 'r'}">${C.oculta ? 'Oculta' : 'Descubierta'}</span></div>
        <div class="fila" style="margin-top:.3rem"><span>${W.enMordor(S) ? 'Paso' : 'Avance'}</span><b>${W.enMordor(S) ? `${C.mordor} de 5` : C.avance}</b></div>
        <div class="fila"><span>Corrupción</span><b>${C.corrupcion}</b></div><div class="pista">${pista('c', 12, C.corrupcion, 12)}</div>
        <div class="caras">${Object.keys(W.COMPANEROS).map((k) => `<img class="cara ${C.companeros.includes(k) ? '' : 'no'}" src="img/retratos/${k}.webp" alt="${W.COMPANEROS[k]}">`).join('')}</div></div></button>
      <button class="marco" data-a="abrir" data-v="pl"><h2>Tus dados</h2><div class="cont">${misDados()}<div class="fila"><span>Anillos Élficos</span><b><span class="l">${S.anillos.pl}</span> · <span class="s">${S.anillos.s}</span></b></div></div></button>
    </div>`;
  }
  const misDados = () => (S.fase !== 'accion' ? '<p class="gris">Se tiran después de la Búsqueda.</p>'
    : S.pl.dados ? `<div class="dados" style="--x:0">${S.pl.dados.map((d) => dado('L', d.c, { c: d.usado ? 'u' : '' })).join('')}</div>` : `<div class="fila"><span>Sin usar</span><b>${S.pl.quedan}</b></div>`);
  function derecha() {
    const s = (k, n) => `<div><img class="cara ${S.serv[k] === 'juego' ? '' : 'no'}" src="img/retratos/${k}.webp" alt="">${n}${S.serv[k] === 'eliminado' ? '<br>†' : ''}</div>`;
    return `<div class="col">
      <button class="marco" data-a="abrir" data-v="serv"><h2>Servidores</h2><div class="cont serv">${s('saruman', 'Saruman')}${s('brujo', 'Rey Brujo')}${s('boca', 'Boca')}<div><div class="naz">${S.nazgul}</div>Nazgûl</div></div></button>
      <button class="marco" data-a="abrir" data-v="pol"><h2>Marcador Político</h2><div class="cont">${NAC.map(nacion).join('')}</div></button>
      <button class="marco" data-a="abrir" data-v="cartas"><h2>Cartas de la Sombra</h2><div class="cont"><div class="fila"><span>En la mano</span><b>${S.mano.length}</b></div><div class="fila"><span>Sobre la mesa</span><b>${S.mesa.length}</b></div>${S.mesa.map((id) => `<div class="gris">· ${e(W.CARTAS[id].n)}</div>`).join('')}</div></button>
    </div>`;
  }
  const pasos = (n) => { const N = S.nac[n]; return `<span class="pasos">${[3, 2, 1, 0].map((p) => `<i class="${p === 0 ? 'g' : ''} ${N.paso === p ? 'x' : ''}"></i>`).join('')}</span>`; };
  const nacion = (n) => `<div class="nac ${S.nac[n].activa ? '' : 'pas'}"><img src="img/naciones/${n}.webp" alt=""><span class="n">${n === 'sureste' ? 'Sur y Este' : W.NACIONES[n].n}</span>${pasos(n)}</div>`;

  function tiraDados() {
    const O = ['C', 'A', 'H', 'M', 'E'], l = S.dados.map((d) => d).sort((a, z) => O.indexOf(a.c) - O.indexOf(z.c));
    const vacio = S.fase !== 'accion' ? `<span class="gris">La Sombra tiene ${W.reservaSombra(S)} dados</span>` : l.map((d, i) => dado('S', d.c, { c: (d.usado ? 'u ' : '') + (cayeron ? 'cae' : ''), st: `animation-delay:${i * 60}ms` })).join('');
    return `<div class="marco"><div class="cont dados" style="padding:.4rem .7rem">${vacio}<div class="caza">Casilla de<br>Búsqueda <b>${S.caza}</b>${dado('S', 'O')}</div></div></div>`;
  }

  // --- Centro: lo que toca ahora ---
  function centro() {
    const p = W.pendiente(S); U.p = p; vistos = new Set();
    if (U.pantalla) return PANTALLAS[U.pantalla](p);
    if (p.tipo === 'inicio') return S.turno === 0
      ? escena('', 'Preparación', 'Todo listo para partir', '<p>Armá el tablero como indica el reglamento. Dejá en la caja los mazos y los dados de Acción de la Sombra: los lleva la app.</p><p>Las cartas y los dados de los Pueblos Libres, la Búsqueda y los combates se juegan en la mesa.</p>', b('turno', 'Empezar el turno 1', { c: 'p' }))
      : escena('', `Turno ${S.turno} terminado`, 'Un nuevo día en la Tierra Media', '<p>Robá tus dos cartas y recuperá tus dados. La Sombra hace lo mismo.</p>', b('turno', `Empezar el turno ${S.turno + 1}`, { c: 'p' }));
    if (S.fase === 'comunidad' && !S.comLista) {
      const mordor = ['morannon', 'minasmorgul'].includes(S.com.lugar) && !W.enMordor(S);
      return escena('lib', `Turno ${S.turno} · Fase de la Comunidad`, '¿Declarás la Comunidad?', `<p>${W.enMordor(S) ? 'En Mordor no se declara. Podés cambiar de Guía.' : S.com.oculta ? 'Si la declarás en una Ciudad o un Baluarte de los Pueblos Libres, la app cura 1 de Corrupción y activa la Nación.' : 'La Comunidad está Descubierta: no se puede declarar.'}</p>`,
        (S.com.oculta && !W.enMordor(S) ? b('pantalla', 'Declararla…', { v: 'declarar' }) : '') + (mordor ? b('mordor', 'Entrar en Mordor') : '') + b('comLista', 'Seguir', { c: 'p', s: 'La Sombra asigna la Búsqueda y tira' }));
    }
    if (p.tipo === 'pregunta') return pregunta(p);
    if (p.tipo === 'jugador') return S.pl.dados === null && !S.sinDados && S.pl.quedan ? cargarDados() : jugador();
    if (p.tipo === 'orden') return orden(p);
    if (p.tipo === 'batalla') return batalla(p);
    if (p.tipo === 'finTurno') return escena('', `Turno ${S.turno}`, 'Comprobación de victoria', `<p>Nadie tiene más dados. La Sombra suma <b class="s">${W.pv(S, 'S')}</b> de 10 y los Pueblos Libres <b class="l">${W.pv(S, 'PL')}</b> de 4.</p>${W.enMordor(S) && !S.movioEnMordor ? '<p>La Comunidad no avanzó en Mordor: la app suma 1 de Corrupción.</p>' : ''}`, b('finTurno', 'Terminar el turno', { c: 'p' }));
    return '';
  }

  const porque = () => b('abrir', '¿Por qué?', { v: 'porque', c: 'mini' });
  const calcular = () => b('abrir', 'Valores', { v: 'calc', c: 'mini' });
  const verObj = () => b('objetivo', 'Objetivos', { v: '', c: 'mini' });
  function pregunta(p) {
    const cap = S.batalla ? `Batalla · ronda ${S.batalla.ronda}` : S.accion && S.accion.segundo ? gl('La Sombra observa · segundo movimiento') : 'La Sombra observa', prev = !S.batalla && S.previas ? S.previas[p.k] : undefined;
    const tit = gl(p.txt), nota = (t, x) => `<p class="ayuda"><b>${t}</b> ${gl(x)}</p>`;
    const ay = (S.accion && S.accion.segundo ? nota('Mismo dado.', 'El dado de Ejército mueve dos ejércitos. Falta el segundo, que tiene que ser otro.') : '') + (p.ayuda ? `<p class="ayuda">${gl(p.ayuda)}</p>` : '')
      + (S.batalla || p.forma === 'obj' || !/objetivo/.test(p.txt + (p.ayuda || '')) ? '' : nota('Objetivos hoy.', W.objetivosTexto(S)))
      + (p.k === 'entraRegionCom' && W.entranEnCom(S) ? nota('Desde dónde.', `Sirve un ejército de la Sombra que esté en ${W.entranEnCom(S).map(nombre).join(', ').replace(/, ([^,]*)$/, ' o $1')}. Desde las otras regiones vecinas se alejaría.`) : '')
      + (S.turno === 1 && !S.batalla ? (p.k === 'fusion' ? nota('Tablero inicial.', W.INICIO.unir) : /móvil/.test(p.txt) ? nota('Tablero inicial.', W.INICIO.movil) : '') : '');
    if (p.junto) {
      const J = W.HECHOS[p.junto];
      return escena('som', cap, gl('¿Hay alguna amenaza o algún objetivo expuesto?'), `<p class="ayuda"><b>Amenaza.</b> ${gl(p.ayuda)}</p><p class="ayuda"><b>Expuesto.</b> ${gl(J.ayuda)}</p>`,
        b('dos', 'Nada', { v: '00', c: 'gr p' }) + b('dos', 'Hay amenaza', { v: '10', c: 'gr' }) + b('dos', 'Hay expuesto', { v: '01', c: 'gr' }) + b('dos', 'Las dos cosas', { v: '11', c: 'gr' }));
    }
    if (p.forma === 'sn') return escena('som', cap, tit, ay, [['No', 0], ['Sí', 1]].map(([t, v]) => b('sn', t, { v, c: 'gr' + (prev === !!v ? ' antes' : ''), s: prev === !!v ? 'como la última vez' : '' })).join(''));
    if (p.forma === 'num') return escena('som', cap, tit, ay, p.opciones.map((n) => b('num', n === 2 ? '2 o más' : n, { v: n, c: 'gr' })).join(''));
    const sel = U.f.sel || [];
    const f = p.forma === 'obj' ? [...p.opciones].sort((a, z) => W.rango(S, a) - W.rango(S, z)).map((k) => lug(k, { a: 'elige', c: sel.includes(k) ? 'on' : '', sinColor: true, s: S.asent[k].asedio ? 'asediado' : '' })).join('')
      : p.opciones.map((n) => `<button class="ficha ${sel.includes(n) ? 'on' : ''}" data-a="elige" data-v="${n}"><img src="img/naciones/${n}.webp" alt=""><span>${W.NACIONES[n].n}</span></button>`).join('');
    return escena('som', cap, tit, `${ay}<div class="fichas">${f}</div>`, b('elegidos', sel.length ? 'Listo' : 'Ninguno', { c: 'p gr', s: sel.length ? sel.map((k) => (W.NACIONES[k] ? W.NACIONES[k].n : nombre(k))).join(', ') : '' }));
  }

  const MUEVE = ['ocuparTodo', 'ocuparUna', 'haciaExpuesto', 'avanzarMovil', 'moverCualquiera', 'unir', 'haciaAmenaza'];
  function orden(p) {
    const T = p.texto, pg = p.pago, c = pg && !pg.gratis && S.dados[pg.i] ? S.dados[pg.i].c : null;
    const paga = c ? `<p class="fila" style="justify-content:flex-start;align-items:center">${dado('S', pg.anillo ? pg.t : c)}<span>${pg.anillo ? `Gasta un Anillo Élfico: cambia ${W.CARA_N[c]} por ${W.CARA_N[pg.t]}` : pg.mensajero ? 'Usa Alistar como Ejército (Emisario de la Torre Oscura)' : `Usa un dado de ${W.CARA_N[c]}`}</span></p>` : '';
    const cu = `${paga}<div class="pasosO">${parr(T.p)}</div>${prio(T.prioT || 'Si hay más de una opción, en este orden', T.prio)}${(T.grupos || []).map((g) => prio(e(g.t), g.prio)).join('')}${S.turno === 1 && p.orden === 'unir' ? `<p class="ayuda"><b>Tablero inicial.</b> ${gl(W.INICIO.unir)}</p>` : ''}`;
    const ataca = p.datos && p.datos.puedeAtacar && !p.ataca;
    const conq = MUEVE.includes(p.orden) && !p.ataca || (T.carta && ataca);
    return escena('som', p.esSegundo ? gl('La Sombra · segundo movimiento, con otro ejército') : 'Acción de la Sombra', gl(T.t), T.carta ? `<div class="conCarta"><div>${cu}</div>${carta(T.carta)}</div>` : cu,
      b('hecho', p.ataca ? 'Resolver la batalla' : 'Hecho', { c: 'p gr' }) + (ataca ? b('ataco', 'Atacó', { c: 'gr', s: 'a un ejército en el camino' }) : '') + (conq ? b('pantalla', 'Conquistó…', { v: 'conquisto', c: 'gr' }) : '')
      + (p.orden === 'pasar' || p.orden === 'descartarDado' || p.orden === 'descartarReservado' ? '' : b('nose', 'No se puede', { c: 'gr' })));
  }

  function batalla(p) {
    const B = S.batalla, T = p.texto, cap = `Batalla${B.objetivo ? ' · ' + e(nombre(B.objetivo)) : ''} · ronda ${B.ronda}`;
    const cu = `<div class="pasosO">${parr(T.p)}</div>${prio(T.prioT || 'En este orden', T.prio)}`;
    // Regla 14: el jugador elige su carta antes de ver la de Queller.
    if (p.accion === 'tirar' && B.atacante === 'S' && B.vi !== B.ronda && !(B.objetivo === 'minastirith' && S.mesa.includes('E08'))) {
      return escena('som', cap, 'Elegí tu carta de Combate', `<div class="pasosO"><p>Ponela boca abajo, o decidí no jugar ninguna. Después vas a ver qué hace la Sombra.</p>${B.rondas > 1 && B.ronda === 1 ? '<p>En esta ronda solo podés usar una si hay un Compañero en la batalla.</p>' : ''}</div>`, b('vi', 'Ya elegí', { c: 'p gr' }));
    }
    let pie;
    if (p.accion === 'tirar') pie = '<p style="flex-basis:100%;margin:0">Después de tirar y retirar bajas, ¿quién sigue en pie?</p>' + b('tirada', 'Los dos', { v: '11', c: 'gr p' }) + b('tirada', 'Solo la Sombra', { v: '10', c: 'gr' }) + b('tirada', 'Solo vos', { v: '01', c: 'gr' }) + b('tirada', 'Nadie', { v: '00', c: 'gr' }) + (p.carta ? b('cartaNo', 'Esa carta no se puede jugar', { c: 'ch' }) : '');
    else if (p.accion === 'sigue') pie = p.respuestas.map((r) => b('sigue', { pelea: 'Otra ronda', retirada: 'Me retiro', encierro: 'Me encierro en el Baluarte' }[r], { v: r, c: 'gr' + (p.respuestas.length === 1 ? ' p' : '') })).join('');
    else {
      const gane = p.accion === 'fin' && B.atacante === 'PL' && !B.quedanS && B.quedanPL && B.objetivo && S.asent[B.objetivo].dueno === 'S';
      pie = gane ? b('gane', `Avancé y conquisté ${e(nombre(B.objetivo))}`, { v: 1, c: 'gr a' }) + b('gane', 'No avancé', { v: 0, c: 'gr' }) : b('sigue', 'Hecho', { c: 'p gr' });
      if (p.accion === 'retirada') pie += b('cartaNo', 'No puede retirarse', { c: 'gr' });
    }
    return escena('som', cap, e(T.t), T.carta ? `<div class="conCarta"><div>${cu}</div>${carta(T.carta)}</div>` : cu, pie);
  }

  // --- Turno del jugador ---
  function cargarDados() {
    const l = U.f.dados || [], n = S.pl.quedan;
    return escena('lib', `Turno ${S.turno} · Tu tirada`, `¿Qué sacaste con tus ${n} dados?`, `<p>Tocá una cara por cada dado. Con esto la app te ofrece solo lo que cada dado permite.</p><div class="dados" style="margin:.6rem 0">${['C', 'E', 'M', 'H', 'W'].map((c) => `<span style="display:grid;justify-items:center;width:6.2rem;gap:.2rem;text-align:center;line-height:1.05">${dado('L', c, { a: 'cara', v: c, st: 'width:4.4rem;height:4.4rem' })}<small>${CARA_PL[c]}</small></span>`).join('')}</div><div class="prio"><h3>Tus dados · ${l.length} de ${n}</h3><div class="dados">${l.map((c, i) => dado('L', c, { a: 'sacaCara', v: i })).join('')}</div></div>`,
      b('dadosListos', 'Listo', { c: 'a', dis: l.length !== n }) + b('saltear', 'Saltear'));
  }
  const AC = {
    moverCom: ['Mover la Comunidad', 'CHW'.replace('H', ''), 'y resolver la Búsqueda'], ocultar: ['Ocultar la Comunidad', 'CW', ''],
    ejercito: ['Mover ejércitos', 'CHW', ''], atacar: ['Atacar', 'CHW', ''], alistar: ['Reclutar', 'MHW', ''], politica: ['Avanzar una Nación', 'MHW', 'en la Política'],
    companeros: ['Separar Compañeros', 'CW', 'de la Comunidad'], moverComp: ['Mover Compañeros', 'CW', 'que ya están en el mapa'], carta: ['Carta de Evento', 'CEMHW', 'jugar o robar'], personaje: ['Traer un Personaje', 'W', 'Aragorn o Gandalf el Blanco'], otra: ['Otra acción', 'CEMHW', 'habilidades especiales'],
  };
  const puede = (k) => (k === 'moverCom' ? S.com.oculta : k === 'ocultar' ? !S.com.oculta : k === 'companeros' ? S.com.companeros.length && !W.enMordor(S) : k === 'personaje' ? !S.pl.aragorn || !S.pl.gandalfB : true);
  function jugador() {
    const D = S.pl.dados, i = U.f.dado, c = D && i !== undefined ? D[i].c : null, pasa = S.pl.quedan < W.sinUsar(S).length;
    const l = Object.keys(AC).filter((k) => puede(k) && (!D || (c && AC[k][1].includes(c))));
    return escena('lib', `Turno ${S.turno} · Te toca`, D ? 'Elegí un dado' : '¿Qué hiciste?', `${D ? `<div class="dados" style="margin-bottom:.6rem">${D.map((d, j) => (d.usado ? dado('L', d.c, { c: 'u' }) : dado('L', d.c, { a: 'miDado', v: j, c: j === i ? 'sel' : '', st: 'width:3.9rem;height:3.9rem' }))).join('')}</div>` : `<p>Te quedan ${S.pl.quedan} dados.</p>`}
      <div class="acciones">${l.map((k) => b('accion', AC[k][0], { v: k, s: AC[k][2] })).join('')}</div>`,
      (pasa ? b('pasar', 'Pasar') : '') + (S.anillos.pl && !S.pl.anilloUsado && (!D || c) ? b('pantalla', 'Usar un Anillo Élfico', { v: 'anillo', c: 'ch' }) : ''));
  }
  const volver = b('volver', 'Volver');
  const cerca = (k, t, x) => escena('lib', 'Tu acción', t, `<p>${x}</p>`, b('accionYa', 'Sí, puede importar', { v: k + '|0', c: 'a gr', s: 'cerca de ejércitos o Baluartes de la Sombra' }) + b('accionYa', 'No cambia nada para la Sombra', { v: k + '|1', c: 'gr', s: 'la app no vuelve a preguntar' }) + volver);
  const lugares = (a, filtro) => {
    const g = [['Baluartes y Ciudades', W.ASENTAMIENTOS], ['Villas', W.VILLAS], ['Otras regiones', W.REGIONES]];
    return g.map(([t, O]) => { const l = Object.keys(O).filter(filtro || (() => true)).sort((x, y) => O[x].n.localeCompare(O[y].n, 'es')); return l.length ? `<div class="prio"><h3>${t}</h3><div class="lista">${l.map((k) => b(a, e(O[k].n), { v: k, c: 'ch' + (U.f.lugar === k ? ' on' : '') })).join('')}</div></div>` : ''; }).join('');
  };
  const PANTALLAS = {
    declarar: () => escena('lib', 'Fase de la Comunidad', '¿Dónde la declarás?', `<p>Avance: ${S.com.avance} desde ${e(nombre(S.com.lugar))}.</p>${lugares('declara')}`, volver),
    ejercito: () => cerca('ejercito', 'Movés ejércitos', 'Hacé el movimiento en el tablero. ¿Puede cambiar algo para la Sombra?'),
    alistar: () => cerca('alistar', 'Reclutás', 'Poné las tropas en el tablero. ¿Puede cambiar algo para la Sombra?'),
    carta: () => cerca('carta', 'Carta de Evento', 'Resolvela en la mesa; si cambia un marcador, tocalo para corregirlo. ¿Cambió algo en el mapa que le importe a la Sombra?'),
    moverComp: () => cerca('companeros', 'Movés Compañeros', '¿Se sumaron a un ejército que pueda preocupar a la Sombra?'),
    otra: () => cerca('otra', 'Otra acción', 'Resolvela en la mesa; si cambia un marcador, tocalo para corregirlo. ¿Cambió algo en el mapa?'),
    atacar: () => escena('lib', 'Tu acción', '¿Dónde atacás?', `<div class="fichas">${ASE.filter((k) => S.asent[k].dueno === 'S').map((k) => lug(k, { a: 'ataca', sinColor: true, s: S.asent[k].asedio ? 'asediado' : '' })).join('')}</div>`, b('ataca', 'En otra región', { v: '', c: 'a' }) + volver),
    politica: () => escena('lib', 'Tu acción', '¿Qué Nación avanza?', `<div class="fichas">${NAC.filter(dePL).map((n) => { const N = S.nac[n], no = N.paso === 0 || (!N.activa && N.paso === 1); return `<button class="ficha" data-a="nacion" data-v="${n}" ${no ? 'disabled' : ''}><img src="img/naciones/${n}.webp" alt=""><span>${W.NACIONES[n].n}</span><small>${N.paso === 0 ? 'En Guerra' : N.activa ? `a ${N.paso}` : 'pasiva'}</small></button>`; }).join('')}</div>`, volver),
    companeros: () => { const s = U.f.sel || []; return escena('lib', 'Tu acción', '¿Quiénes dejan la Comunidad?', `<div class="fichas">${S.com.companeros.map((k) => `<button class="ficha ${s.includes(k) ? 'on' : ''}" data-a="elige" data-v="${k}"><img src="img/retratos/${k}.webp" alt="" style="height:5rem;object-fit:cover;object-position:top"><span>${W.COMPANEROS[k]}</span></button>`).join('')}</div>`, b('separar', 'Listo', { c: 'a', dis: !s.length }) + volver); },
    personaje: () => escena('lib', 'Voluntad del Oeste', '¿Quién llega?', '<p>Cada uno suma un dado a tu reserva desde el próximo turno.</p>', (S.pl.aragorn ? '' : b('llega', 'Aragorn', { v: 'aragorn', c: 'a gr' })) + (S.pl.gandalfB ? '' : b('llega', 'Gandalf el Blanco', { v: 'gandalfB', c: 'a gr' })) + volver),
    anillo: () => escena('lib', 'Anillo Élfico', '¿A qué cara cambia?', '<p>El Anillo pasa a la Sombra. No puede dar una Voluntad del Oeste.</p>', S.pl.dados ? ['C', 'E', 'M', 'H'].map((c) => dado('L', c, { a: 'usaAnillo', v: c, st: 'width:4.4rem;height:4.4rem' })).join('') + volver : b('usaAnillo', 'Ya lo cambié', { v: 'C', c: 'a' }) + volver),
    moverCom: () => {
      const f = U.f, n = Math.min(5, S.caza), mas = S.pl.enCaza, M = W.enMordor(S), s = f.sel || [];
      const bus = M ? '<p>En Mordor no se tira: robá una loseta de Búsqueda. Los Ojos valen tantos puntos como dados hay en la Casilla, contando los tuyos.</p>'
        : `<p class="pasosO">${n ? `La Sombra tira <b>${n}</b> ${n === 1 ? 'dado' : 'dados'} y acierta con <b>${Math.max(2, 6 - mas)}${mas ? ' o más' : ''}</b>${mas ? ` (+${mas} por tus dados en la Casilla; el 1 siempre falla)` : ''}. Repite una vez los fallos por cada uno que haya en la región donde termina: Baluarte de la Sombra, ejército y Nazgûl.` : 'No hay dados en la Casilla de Búsqueda: la Comunidad avanza sin peligro.'}</p>`;
      return escena('lib', 'Movés la Comunidad', M ? 'Un paso más hacia el fuego' : `Avance ${S.com.avance + 1}`, `${bus}
        ${M ? `<div class="campo"><span>¿Avanzó un paso?</span>${b('campo', f.quieta ? 'No' : 'Sí', { v: 'quieta', c: 'ch' })}</div>` : ''}
        <div class="campo"><span>Corrupción que sumaste</span>${cuenta('corr', f.corr || 0, -3, 12)}</div>
        <div class="campo"><span>Compañeros eliminados o separados</span><span class="lista">${S.com.companeros.map((k) => `<button data-a="elige" data-v="${k}" aria-label="${W.COMPANEROS[k]}"><img class="cara ${s.includes(k) ? 'no' : ''}" src="img/retratos/${k}.webp" alt=""></button>`).join('') || '—'}</span></div>
        <div class="campo"><span>¿Quedó Descubierta?</span>${b('campo', f.desc ? 'Sí' : 'No', { v: 'desc', c: 'ch' + (f.desc ? ' on' : '') })}</div>
        ${f.desc && !M ? `<p style="margin-top:.5rem">¿En qué región?</p>${lugares('lugar')}` : ''}`, b('movida', 'Listo', { c: 'a gr', dis: f.desc && !M && !f.lugar }) + volver);
    },
    conquisto: () => escena('som', 'La Sombra conquista', '¿Qué Asentamiento tomó?', lugares('conquista', (k) => (S.asent[k] ? S.asent[k].dueno === 'PL' : W.VILLAS[k] && W.VILLAS[k].bando === 'PL' && !(S.villas || {})[k])), volver),
  };

  // --- Ventanas ---
  const vent = (t, c) => `<div class="vent" role="dialog" aria-label="${t}"><header><span>${t}</span><button class="bt" data-a="cerrar">Cerrar</button></header><div class="cuerpo">${c}</div></div>`;
  const MODAL = {
    zoom: () => `<button data-a="cerrar" aria-label="Cerrar"><img class="zoom" src="${U.img}" alt=""></button>`,
    asent: () => vent('Baluartes y Ciudades', `<p>Tocá uno para cambiar quién lo controla o si está asediado.</p>${U.f.as ? `<div class="prio"><h3>${nombre(U.f.as)}</h3><div class="lista">${b('duenio', 'Lo controla la Sombra', { v: 'S', c: 'ch' + (S.asent[U.f.as].dueno === 'S' ? ' on' : '') })}${b('duenio', 'Lo controlan los Pueblos Libres', { v: 'PL', c: 'ch' + (S.asent[U.f.as].dueno === 'PL' ? ' on' : '') })}${W.ASENTAMIENTOS[U.f.as].tipo === 'baluarte' ? b('asedio', S.asent[U.f.as].asedio ? 'Asediado' : 'Sin asedio', { c: 'ch' + (S.asent[U.f.as].asedio ? ' on' : '') }) : ''}</div></div>` : ''}
      ${[['Pueblos Libres', 'PL'], ['La Sombra', 'S']].map(([t, bd]) => `<h3>${t}</h3><div class="fichas">${ASE.filter((k) => W.ASENTAMIENTOS[k].bando === bd).map((k) => lug(k, { a: 'verAs', c: U.f.as === k ? 'on' : '', s: [S.asent[k].dueno !== bd ? 'conquistado' : '', S.asent[k].asedio ? 'asediado' : ''].filter(Boolean).join(', ') })).join('')}</div>`).join('')}`),
    com: () => { const C = S.com, M = W.enMordor(S); return vent('La Comunidad', `
      <div class="campo"><span>Corrupción</span>${cuenta('S.corr', C.corrupcion, 0, 12)}</div>
      <div class="campo"><span>${M ? 'Paso en Mordor' : 'Avance'}</span>${M ? cuenta('S.mordor', C.mordor, 0, 5) : cuenta('S.avance', C.avance, 0, 12)}</div>
      <div class="campo"><span>Estado</span>${b('oculta', C.oculta ? 'Oculta' : 'Descubierta', { c: 'ch' })}</div>
      <h3>Compañeros en la Comunidad</h3><div class="fichas">${Object.keys(W.COMPANEROS).map((k) => `<button class="ficha" data-a="comp" data-v="${k}"><img class="${C.companeros.includes(k) ? '' : 'cara no'}" src="img/retratos/${k}.webp" alt="" style="height:5rem;width:4rem;object-fit:cover;object-position:top"><span>${W.COMPANEROS[k]}</span></button>`).join('')}</div>
      ${M ? '' : `<h3>Última posición: ${e(nombre(C.lugar))}</h3>${U.f.verLug ? lugares('ubica') : b('verLug', 'Cambiar la región', { c: 'ch' })}`}`); },
    pl: () => vent('Pueblos Libres', `<div class="campo"><span>Tus dados sin usar</span>${cuenta('S.quedan', S.pl.quedan, 0, 6)}</div><div class="campo"><span>Tus Anillos Élficos</span>${cuenta('S.anPL', S.anillos.pl, 0, 3)}</div><div class="campo"><span>Anillos de la Sombra</span>${cuenta('S.anS', S.anillos.s, 0, 3)}</div>
      <div class="campo"><span>Aragorn, Heredero de Isildur</span>${b('enJuego', S.pl.aragorn ? 'En juego' : 'No', { v: 'aragorn', c: 'ch' + (S.pl.aragorn ? ' on' : '') })}</div><div class="campo"><span>Gandalf el Blanco</span>${b('enJuego', S.pl.gandalfB ? 'En juego' : 'No', { v: 'gandalfB', c: 'ch' + (S.pl.gandalfB ? ' on' : '') })}</div>`),
    serv: () => vent('Servidores y Nazgûl', `${Object.keys(W.SERVIDORES).map((k) => `<div class="campo"><button data-a="zoom" data-v="img/personajes/t${{ saruman: '08', brujo: '09', boca: '10' }[k]}.webp" aria-label="Ver su carta"><img class="cara" style="width:3.2rem;height:4rem" src="img/retratos/${k}.webp" alt=""></button><span style="flex:1;font-family:var(--t)">${W.SERVIDORES[k].replace(/^el /, '')}</span><span class="lista">${[['fuera', 'No entró'], ['juego', 'En juego'], ['eliminado', 'Eliminado']].map(([v, t]) => b('serv', t, { v: `${k}|${v}`, c: 'ch' + (S.serv[k] === v ? ' on' : '') })).join('')}</span></div>`).join('')}<div class="campo"><span>Nazgûl en el mapa</span>${cuenta('S.naz', S.nazgul, 0, 8)}</div>`),
    pol: () => vent('Marcador Político', NAC.map((n) => { const N = S.nac[n]; return `<div class="campo"><span style="display:flex;gap:.6rem;align-items:center;flex:1"><img src="img/naciones/${n}.webp" alt="" width="40" height="40">${W.NACIONES[n].n}</span>${dePL(n) ? b('activa', N.activa ? 'Activa' : 'Pasiva', { v: n, c: 'ch' + (N.activa ? ' on' : '') }) : ''}<span class="lista">${[3, 2, 1, 0].map((q) => b('paso', q || 'En Guerra', { v: `${n}|${q}`, c: 'ch' + (N.paso === q ? ' on' : ''), dis: q === 0 && !N.activa })).join('')}</span></div>`; }).join('')),
    cartas: () => vent('Cartas de la Sombra', `<p>En la mano tiene ${S.mano.length}. Quedan ${S.mazo.P.length} de Personaje y ${S.mazo.E.length} de Estrategia en los mazos.</p><h3>Sobre la mesa</h3>${S.mesa.length ? `<div class="lista">${S.mesa.map((id) => `<div>${carta(id)}${b('quitaMesa', 'Descartarla', { v: id, c: 'ch' })}</div>`).join('')}</div>` : '<p class="gris">Ninguna.</p>'}<h3>Jugadas</h3><p class="gris">En el Registro ves las que ya usó.</p>`),
    registro: () => vent('Registro', `<ul class="reg">${(() => { let t = null; return S.registro.filter((r) => !r.secreto || S.ganador).map((r) => { const c = r.t !== t ? `<li class="t">${r.t ? `Turno ${r.t}` : 'Preparación'}</li>` : ''; t = r.t; return c + `<li>${e(r.txt)}</li>`; }).join(''); })()}</ul>`),
    porque: () => { const c = (U.p && U.p.camino || []).filter((x) => x.txt); return vent('¿Por qué?', `<p>Lo que Queller miró para llegar acá, en orden. Puede contarte algo de su mano.</p><ul class="reg">${c.map((x) => `<li>${e(x.txt)}${typeof x.v === 'boolean' ? `: <b class="${x.v ? 'l' : 's'}">${x.v ? 'sí' : 'no'}</b>` : ''}</li>`).join('') || '<li>Es lo primero que mira.</li>'}</ul>`); },
    calc: () => { const c = U.calc || (U.calc = { s: { reg: 5, eli: 1, lid: 1, lugar: 'abierto' }, l: { reg: 2, eli: 1, lid: 1, capitan: 0, lugar: 'baluarte' } });
      const lado = (k, t, cl) => { const x = c[k], v = W.valor({ ...x, defiende: x.lugar !== 'abierto' && x.lugar !== 'salida', salida: x.lugar === 'salida' }); return `<div><h3 class="${cl}">${t}</h3><div class="tot ${cl}">${v}</div>${[['reg', 'Regulares'], ['eli', 'Élites'], ['lid', 'Liderazgo'], ...(k === 'l' ? [['capitan', 'Capitanes del Oeste']] : [])].map(([q, n]) => `<div class="campo"><span>${n}</span>${cuenta(`calc.${k}.${q}`, x[q], 0, 12)}</div>`).join('')}<div class="lista" style="margin-top:.5rem">${[['abierto', 'Ataca o campo'], ['fortificado', 'Defiende Ciudad o Fortificación'], ['baluarte', 'Defiende Baluarte'], ['salida', 'Salida']].map(([q, n]) => b('calcL', n, { v: `${k}|${q}`, c: 'ch' + (x.lugar === q ? ' on' : '') })).join('')}</div></div>`; };
      return vent('Valor de los ejércitos', `<div class="calc">${lado('s', 'La Sombra', 's')}${lado('l', 'Pueblos Libres', 'l')}</div><p class="ayuda" style="margin-top:.8rem">Para atacar, contá solo tropas de Naciones En Guerra. Para saber si es móvil, no cuentes a Saruman. Con un valor igual o mayor, el ejército alcanza para atacar.</p>`); },
    instalar: () => vent('Instalar como app', `<div class="pasosO">${/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? '<p>1. Abrí esta página en Safari.</p><p>2. Tocá el botón Compartir.</p><p>3. Elegí «Agregar a inicio».</p>'
      : '<p>1. Abrí esta página en Chrome.</p><p>2. Tocá el menú ⋮.</p><p>3. Elegí «Instalar app» o «Agregar a la pantalla principal».</p>'}</div><p class="gris" style="margin-top:1rem">Queda un ícono en la pantalla de inicio. La partida guardada es la misma.</p>`),
    reglas: () => {
      vistos = new Set([U.regla]);
      const g = W.GLOSARIO[U.regla], t = (x) => { const s = typeof x === 'function' ? x(S) : x; return s ? `<p>${gl(s)}</p>` : ''; };
      if (g) return vent(g.t, `<div class="regla">${g.d.map(t).join('')}${g.ol ? `<ol>${g.ol.map((x) => `<li>${gl(x)}</li>`).join('')}</ol>` : ''}${(g.d2 || []).map(t).join('')}</div><div class="lista" style="margin-top:1rem">${b('regla', 'Todas las reglas', { v: '' })}</div>`);
      return vent('Diccionario de reglas', `<div class="fichas" style="grid-template-columns:repeat(auto-fill,minmax(15rem,1fr))">${Object.keys(W.GLOSARIO).sort((x, y) => W.GLOSARIO[x].t.localeCompare(W.GLOSARIO[y].t, 'es')).map((k) => b('regla', e(W.GLOSARIO[k].t), { v: k })).join('')}</div>`);
    },
    objetivos: () => {
      const k = U.region, pals = (n) => `${n} ${n === 1 ? 'región' : 'regiones'}`;
      vistos = new Set();
      if (!k) {
        const casa = [...ASE.filter((x) => W.ASENTAMIENTOS[x].bando === 'S'), ...Object.keys(W.VILLAS).filter((x) => W.VILLAS[x].bando === 'S'), 'gorgoroth'].sort((x, y) => nombre(x).localeCompare(nombre(y), 'es'));
        const fila = (x) => { const o = W.objetivoDesde(S, x); return `<button data-a="objetivo" data-v="${x}"><span>${e(nombre(x))}</span><b>${o ? e(o.iguales.map(nombre).join(' o ')) : '—'}</b><i>${o ? o.dist : ''}</i></button>`; };
        return vent('Objetivos de la Sombra', `<p>${gl('El objetivo de un ejército depende de dónde está. Tocá la región para ver el camino.')}</p><div class="prio"><h3>Tierras de la Sombra · objetivo · regiones</h3><div class="objs">${casa.map(fila).join('')}</div></div>${lugares('objetivo', (x) => !casa.includes(x))}`);
      }
      const o = W.objetivoDesde(S, k), pie = `<div class="prio"><h3>Si se mueve a…</h3><div class="lista">${W.VECINAS[k].map((x) => b('objetivo', e(nombre(x)), { v: x, c: 'ch' })).join('')}</div></div><div class="lista" style="margin-top:.8rem">${b('objetivo', 'Elegir otra región', { v: '' })}</div>`;
      if (!o) return vent(e(nombre(k)), `<p>La Sombra no tiene objetivos.</p>${pie}`);
      const N = (x) => W.region(x).nac, val = W.GUARNICION[o.objetivo], pas = o.camino.filter((x) => N(x));
      const otros = o.cerca.filter((x) => !o.iguales.includes(x));
      return vent(`Desde ${e(nombre(k))}`, `<div class="obj">${o.iguales.map((x) => `<div><img src="img/lugares/${x}.webp" alt=""><b>${e(nombre(x))}</b></div>`).join('<span>o</span>')}<p>${o.dist ? `A <b>${pals(o.dist)}</b>.` : 'Ya está en su objetivo: lo asedia.'}${o.iguales.length > 1 ? ' Empatan en todo: elegí al azar.' : ''}</p></div>
        ${o.dist ? `<p class="ruta">${[k, ...o.camino].map((x) => `<span>${e(nombre(x))}</span>`).join(' → ')}</p>` : ''}
        ${o.pasos.length > 1 ? `<p class="ayuda">También puede empezar por ${e(o.pasos.filter((x) => x !== o.camino[0]).map(nombre).join(' o '))}: es igual de corto.</p>` : ''}
        ${val !== undefined ? `<p class="ayuda"><b>Valor que necesita: ${val}</b> con la guarnición inicial. Si cambiaste sus tropas, calculalo en «Valores».</p>` : ''}
        ${otros.length ? `<p class="ayuda">${e(otros.map(nombre).join(' y '))} ${otros.length > 1 ? 'están' : 'está'} a la misma distancia, pero ${gl('Desempate entre objetivos').replace('Desempate', 'el desempate')} favorece a ${e(nombre(o.objetivo))}.</p>` : ''}
        ${pas.length ? `<p class="ayuda">El camino pasa por tierras de otra Nación (${e([...new Set(pas.map((x) => W.NACIONES[N(x)].n))].join(', '))}). ${gl('Las unidades de otra Nación solo pueden entrar si están En Guerra.')}</p>` : ''}${pie}`);
    },
    menu: () => vent('Menú', `<div class="lista" style="flex-direction:column;align-items:stretch">${b('objetivo', 'Objetivos de la Sombra', { v: '' })}${b('abrir', 'Valor de los ejércitos', { v: 'calc' })}${b('exportar', 'Guardar una copia de la partida')}${b('importar', 'Cargar una copia')}${b('pantallaCompleta', 'Pantalla completa')}${instalada() ? '' : b('instalar', 'Instalar como app')}${U.f.seguro ? b('nueva', 'Sí, abandonar esta partida', { c: 'p' }) : b('campo', 'Nueva partida', { v: 'seguro' })}</div><p class="gris" style="margin-top:1rem">Queller es de Quitch (CC BY-NC 4.0). Guerra del Anillo © Ares Games. Ilustraciones de John Howe. Ayuda no oficial para quienes tienen el juego.</p>`),
  };

  // --- Dibujar ---
  function dibujar() {
    const m = $('modal');
    if (!S) {
      const g = localStorage.getItem(CLAVE);
      $('app').innerHTML = `<main class="portada"><div class="arte" style="background-image:url(img/arte/portada.webp)"></div><div class="txt"><h1>La Guerra del Anillo</h1><p style="font-size:1.35rem">Queller conduce a la Sombra. Vos, a los Pueblos Libres.</p><div class="lista" style="margin-top:1rem">${g ? b('continuar', 'Seguir la partida', { c: 'p' }) : ''}${g && !U.f.seguro ? b('campo', 'Nueva partida', { v: 'seguro' }) : b('nueva', g ? 'Sí, empezar de cero' : 'Nueva partida', { c: g ? '' : 'p', s: g ? 'se pierde la partida guardada' : '' })}${instalada() ? '' : b('instalar', 'Instalar como app')}</div></div></main>`;
    } else if (S.ganador && !U.verMesa) {
      const s = S.ganador.bando === 'S';
      $('app').innerHTML = `<main class="portada"><div class="arte" style="background-image:url(img/arte/${s ? 'rey_brujo' : 'gandalf'}.webp)"></div><div class="txt"><h1>${s ? 'La Sombra cubre la Tierra Media' : 'Los Pueblos Libres triunfan'}</h1><p style="font-size:1.35rem">En el turno ${S.turno}, ${e(S.ganador.motivo)}.</p><div class="lista">${b('nueva', 'Nueva partida', { c: 'p' })}${b('abrir', 'Registro', { v: 'registro' })}${b('deshacer', 'Deshacer')}</div></div></main>`;
    } else {
      const col = [...document.querySelectorAll('.col')].map((c) => c.scrollTop), esc = document.querySelector('.escena'), y = esc && U.mismo ? esc.scrollTop : 0;
      $('app').innerHTML = `<div class="mesa"><header class="banda"><h1>Guerra del Anillo ${S.turno ? `<small>· Turno ${S.turno}</small>` : ''}</h1><button class="bt" data-a="deshacer" ${hist.length ? '' : 'disabled'}>Deshacer</button><button class="bt" data-a="regla" data-v="">Reglas</button><button class="bt" data-a="abrir" data-v="registro">Registro</button><button class="bt" data-a="abrir" data-v="menu">Menú</button></header><div class="cols">${izquierda()}<main class="centro">${tiraDados()}${centro()}</main>${derecha()}</div></div>`;
      document.querySelectorAll('.col').forEach((c, i) => { c.scrollTop = col[i] || 0; });
      const n = document.querySelector('.escena'); if (n) n.scrollTop = y;
    }
    U.mismo = false; cayeron = false;
    const cu = m.querySelector('.cuerpo'), sy = cu && !m.hidden ? cu.scrollTop : 0;
    m.hidden = !U.modal; m.innerHTML = U.modal ? MODAL[U.modal]() : '';
    const c2 = m.querySelector('.cuerpo'); if (c2) c2.scrollTop = sy;
  }
  const quedo = () => { U.mismo = true; dibujar(); };
  // Cambios hechos desde una ventana: se guardan y la ventana sigue abierta.
  const ajuste = (f) => { const m = U.modal, ff = U.f; hacer(f); if (S && !S.ganador) { U.modal = m; U.f = ff; dibujar(); } };
  const alterna = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  const accion = (tipo, op = {}, post) => hacer(() => { const t0 = S.pl.dados ? U.f.dado : undefined; W.accionPL(S, tipo, { dado: t0, ...op }); if (post) post(); });

  const NUM = {
    corr: (d) => { U.f.corr = (U.f.corr || 0) + d; },
    'S.corr': (d) => W.corrupcion(S, d), 'S.avance': (d) => { S.com.avance = Math.max(0, S.com.avance + d); W.cambio(S, 'avance'); },
    'S.mordor': (d) => W.pasoMordor(S, d), 'S.naz': (d) => W.ajustarNazgul(S, d),
    'S.quedan': (d) => { S.pl.quedan += d; S.pl.dados = null; S.sinDados = true; S.pl.voluntad = null; W.cambio(S, 'dadosPL'); if (S.fase === 'accion' || S.fase === 'fin') { if (S.fase === 'fin' && S.pl.quedan) S.fase = 'accion'; if (!S.batalla && !S.accion) W.pasarTurno(S, S.turnoDe === 'S' ? 'PL' : 'S'); } },
    'S.anPL': (d) => { S.anillos.pl += d; }, 'S.anS': (d) => { S.anillos.s += d; },
  };
  const contar = (el, d) => {
    const k = el.dataset.v, act = +el.parentNode.querySelector('b').textContent;
    if ((d < 0 && act <= +el.dataset.min) || (d > 0 && act >= +el.dataset.max)) return;
    if (k.startsWith('calc.')) { const [, l, q] = k.split('.'); U.calc[l][q] += d; return quedo(); }
    if (k.startsWith('S.')) return ajuste(() => NUM[k](d));
    NUM[k](d); quedo();
  };

  const A = {
    nueva: () => { S = null; hist = []; U = { modal: null, f: {} }; S = W.nuevaPartida(); guardar(); dibujar(); },
    continuar: () => { if (!cargar()) { avisar('No se pudo leer la partida guardada.'); localStorage.removeItem(CLAVE); } dibujar(); },
    deshacer: () => { if (!hist.length) return; S = JSON.parse(hist.pop()); U = { modal: null, f: {} }; guardar(); dibujar(); },
    abrir: (v) => { U.antes = U.f; U.modal = v; if (v !== 'porque' && v !== 'calc') U.f = {}; quedo(); },
    cerrar: () => { U.modal = null; if (U.antes) { U.f = U.antes; U.antes = null; } quedo(); },
    zoom: (v) => { U.img = v; U.antes = U.antes || U.f; U.modal = 'zoom'; quedo(); },
    objetivo: (v) => { U.antes = U.antes || U.f; U.region = v; U.modal = 'objetivos'; $('modal').innerHTML = ''; quedo(); },
    regla: (v) => { U.antes = U.antes || U.f; U.regla = v; U.modal = 'reglas'; quedo(); },
    pantalla: (v) => { U.pantalla = v; dibujar(); }, volver: () => { U.pantalla = null; const d = U.f.dado; U.f = d === undefined ? {} : { dado: d }; dibujar(); },
    campo: (v) => { U.f[v] = !U.f[v]; quedo(); }, lugar: (v) => { U.f.lugar = v; quedo(); },
    elige: (v) => { U.f.sel = alterna(U.f.sel || [], v); quedo(); },
    menos: (v, el) => contar(el, -1), mas: (v, el) => contar(el, 1),
    turno: () => hacer(() => W.iniciarTurno(S)), finTurno: () => hacer(() => W.finTurno(S)), comLista: () => hacer(() => { S.comLista = true; }),
    declara: (v) => hacer(() => W.declarar(S, v)), mordor: () => hacer(() => W.entrarEnMordor(S)),
    // respuestas
    sn: (v) => hacer(() => W.responder(S, U.p.k, v === '1')), num: (v) => hacer(() => W.responder(S, U.p.k, +v)),
    dos: (v) => hacer(() => { W.responder(S, U.p.k, v[0] === '1'); W.responder(S, U.p.junto, v[1] === '1'); }),
    elegidos: () => hacer(() => W.responder(S, U.p.k, U.f.sel || [])),
    hecho: () => hacer(() => W.confirmar(S, U.p)), ataco: () => hacer(() => W.confirmar(S, U.p, { ataco: true })), nose: () => hacer(() => W.noSePuede(S, U.p)),
    conquista: (v) => hacer(() => { W.confirmar(S, U.p); if (S.asent[v]) W.capturar(S, v, 'S'); else { (S.villas = S.villas || {})[v] = true; W.nacionAtacada(S, W.VILLAS[v].nac); W.anotar(S, `${W.VILLAS[v].n}: ahora lo controla la Sombra.`); } }),
    // batalla
    tirada: (v) => hacer(() => W.batallaTirada(S, U.p, { quedanS: v[0] === '1', quedanPL: v[1] === '1' })), cartaNo: () => hacer(() => W.batallaNoSePuede(S, U.p)),
    sigue: (v) => hacer(() => W.confirmarBatalla(S, U.p, v)), gane: (v) => hacer(() => { const o = S.batalla.objetivo; W.confirmarBatalla(S, U.p); if (v === '1') W.capturar(S, o, 'PL'); }),
    vi: () => hacer(() => { S.batalla.vi = S.batalla.ronda; }),
    // jugador
    cara: (v) => { const l = U.f.dados || []; if (l.length < S.pl.quedan) U.f.dados = [...l, v]; quedo(); }, sacaCara: (v) => { U.f.dados = U.f.dados.filter((_, i) => i !== +v); quedo(); },
    dadosListos: () => hacer(() => W.cargarDadosPL(S, U.f.dados)), saltear: () => hacer(() => { S.sinDados = true; }),
    miDado: (v) => { U.f.dado = +v; quedo(); },
    accion: (v) => (v === 'ocultar' ? accion('ocultar', { nota: 'Ocultaste la Comunidad.' }) : A.pantalla(v)),
    accionYa: (v) => { const [k, l] = v.split('|'); accion(k, { lejos: l === '1', nota: { ejercito: 'Moviste ejércitos.', alistar: 'Reclutaste.', carta: 'Usaste una carta de Evento.', companeros: 'Moviste Compañeros.' }[k] }); },
    ataca: (v) => accion('ejercito', { ataca: v ? { objetivo: v } : { lugar: 'campo' }, nota: v ? `Atacaste ${nombre(v)}.` : 'Atacaste a un ejército de la Sombra.' }),
    nacion: (v) => accion('politica', { nacion: v, nota: `Avanzaste a ${W.NACIONES[v].n} en la Política.` }),
    separar: () => { const s = U.f.sel; accion('companeros', { nota: `Dejan la Comunidad: ${s.map((k) => W.COMPANEROS[k]).join(', ')}.` }, () => s.forEach((k) => W.quitarCompanero(S, k))); },
    llega: (v) => accion('personaje', { nota: v === 'aragorn' ? 'Aragorn reclama su herencia.' : 'Llega Gandalf el Blanco.' }, () => { S.pl[v] = true; if (v === 'gandalfB') S.pl.gandalfBEntro = true; W.cambio(S, 'libres'); }),
    pasar: () => accion('pasar'), usaAnillo: (v) => hacer(() => W.anilloPL(S, U.f.dado, v)),
    movida: () => { const f = U.f, M = W.enMordor(S); accion('moverCom', { nota: 'Moviste la Comunidad.' }, () => { (f.sel || []).forEach((k) => W.quitarCompanero(S, k)); if (f.corr) W.corrupcion(S, f.corr); if (S.ganador) return; if (f.desc) W.descubrir(S, f.lugar); if (M && !f.quieta) W.pasoMordor(S, 1); }); },
    // ajustes
    verAs: (v) => { U.f.as = U.f.as === v ? null : v; quedo(); }, duenio: (v) => ajuste(() => W.capturar(S, U.f.as, v)), asedio: () => ajuste(() => W.asediar(S, U.f.as, !S.asent[U.f.as].asedio)),
    oculta: () => ajuste(() => { S.com.oculta = !S.com.oculta; W.cambio(S, 'comunidad'); }), verLug: () => { U.f.verLug = true; quedo(); }, ubica: (v) => ajuste(() => W.ubicar(S, v)),
    comp: (v) => ajuste(() => { S.com.companeros = Object.keys(W.COMPANEROS).filter((k) => (k === v ? !S.com.companeros.includes(k) : S.com.companeros.includes(k))); }),
    enJuego: (v) => ajuste(() => { S.pl[v] = !S.pl[v]; if (v === 'gandalfB' && S.pl[v]) S.pl.gandalfBEntro = true; W.cambio(S, 'libres'); }),
    serv: (v) => { const [k, e2] = v.split('|'); ajuste(() => { if (e2 === 'juego') W.entraServidor(S, k); else if (e2 === 'eliminado') { S.serv[k] = 'juego'; W.eliminarServidor(S, k); } else { S.serv[k] = 'fuera'; W.cambio(S, 'sombra'); } }); },
    activa: (v) => ajuste(() => { if (!W.activarNacion(S, v)) { S.nac[v].activa = false; if (S.nac[v].paso === 0) S.nac[v].paso = 1; W.cambio(S, 'politica', 'politicaPL'); } }),
    paso: (v) => { const [n, q] = v.split('|'); ajuste(() => { S.nac[n].paso = +q; W.cambio(S, 'politica', ...(dePL(n) ? ['politicaPL'] : [])); }); },
    quitaMesa: (v) => ajuste(() => W.quitarDeMesa(S, v)), calcL: (v) => { const [l, q] = v.split('|'); U.calc[l].lugar = q; quedo(); },
    instalar: () => { if (!instala) return A.abrir('instalar'); const i = instala; instala = null; Promise.resolve(i.prompt()).catch(() => A.abrir('instalar')); },
    pantallaCompleta: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => avisar('Este navegador no permite pantalla completa.')); },
    exportar: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `guerra-del-anillo-turno-${S.turno}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    importar: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { const n = JSON.parse(await i.files[0].text()); if (n.v !== 1 || !n.mazo) throw new Error(); hacer(() => { S = n; W.pendiente(S); }); } catch (x) { avisar('Ese archivo no es una partida.'); } }; i.click(); },
  };
  document.addEventListener('click', (ev) => {
    if (ev.target.id === 'modal') return A.cerrar();
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    A[el.dataset.a](el.dataset.v, el);
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && U.modal) A.cerrar(); });
  W.app = { get S() { return S; }, get U() { return U; } };
  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); instala = ev; });
  window.addEventListener('appinstalled', () => { instala = null; dibujar(); avisar('Listo: la app quedó instalada.'); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  dibujar();
})(window.WOTR);
