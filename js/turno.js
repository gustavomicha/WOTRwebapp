// Secuencia del turno: fases 1 a 4 de Queller, alternancia de acciones y fin de turno.
(function (W) {
  // --- Cartas: robar y descartar ---
  W.mazoParaRobar = (S, m) => (S.mazo[m].length ? m : S.mazo[m === 'P' ? 'E' : 'P'].length ? (m === 'P' ? 'E' : 'P') : null);
  W.robar = function (S, m) { const c = S.mazo[m].pop(); if (c) S.mano.push(c); return c; };
  W.descartarExceso = function (S, cuando) {
    while (S.mano.length > 6) {
      const C = (id) => W.CARTAS[id], b = (v) => (v ? 1 : 0);
      const desc = (id) => b(C(id).descubierta), tile = (id) => b(C(id).loseta), per = (id) => b(C(id).mazo === 'P'), ini = (id) => -C(id).ini;
      let crit;
      if (cuando === 'evento') crit = [(id) => b(W.preferida(S, C(id))), desc, tile, ini];
      else crit = S.estrategia === 'C' && S.mano.filter((id) => !per(id)).length > 1 ? [desc, tile, per, ini] : [desc, tile, (id) => 1 - per(id), ini];
      const [fuera] = [...S.mano].sort((a, z) => { for (const f of crit) { const d = f(a) - f(z); if (d) return d; } return W.clave(S, a) - W.clave(S, z); });
      S.mano = S.mano.filter((id) => id !== fuera); S.descarte.push(fuera);
      W.anotar(S, 'La Sombra descarta una carta por límite de mano.');
    }
  };

  const cambiarEstrategia = (S, e) => { S.estrategia = e; W.anotar(S, `La Sombra cambia a estrategia ${W.nombreEstrategia(S)}.`, true); };
  // De Corrupción a Militar se cambia en la fase 2, con la Corrupción que haya después de declarar.
  const estrategiaCaza = (S) => (S.estrategia === 'C' && S.com.corrupcion < W.pv(S, 'S') ? 'M' : S.estrategia);

  // --- Fases 1 y 2: dados, cartas y estrategia. Después el jugador hace su fase de la Comunidad ---
  W.iniciarTurno = function (S) {
    if (S.ganador || S.fase !== 'inicio') throw new Error('No es momento de empezar un turno');
    S.turno++;
    S.recuperados = S.pl.enCaza; S.pl.enCaza = 0;
    S.anilloUsado = S.pl.anilloUsado = S.mensajeroUsado = false;
    S.movioEnMordor = false; S.dados = []; S.caza = 0; S.accion = null;
    for (const m of ['P', 'E']) W.robar(S, m);
    if (S.estrategia === 'M' && W.pv(S, 'S') < S.com.corrupcion) cambiarEstrategia(S, 'C');
    W.descartarExceso(S, 'turno');
    W.anotar(S, `Turno ${S.turno}.`);
    S.pl.quedan = W.reservaPL(S); S.pl.dados = null; S.pl.voluntad = null; W.cambio(S, 'dadosPL');
    S.fase = 'comunidad';
  };

  // --- Fase 3: dados para la Búsqueda ---
  W.decidirCaza = function (S) {
    const x = W.contexto(S);
    return W.envolver(x, () => {
      const max = Math.max(1, S.com.companeros.length), min = S.recuperados > 0 ? 1 : 0;
      const n = cuantos(x, max);
      return { tipo: 'caza', n: Math.min(max, Math.max(min, n)) };
    });
  };
  function cuantos(x, max) {
    const S = x.S;
    if (W.enMordor(S)) return max;
    if (S.fase === 'comunidad' ? estrategiaCaza(S) === 'M' : S.estrategia === 'M') return S.com.avance > 5 ? 2 : W.enInicio(S) ? 0 : 1;
    if (W.enInicio(S)) return W.clave(S, 'caza') < 0.5 ? 0 : 1;
    if (W.reservaSombra(S) === 7) return 1;
    if (W.objetivos(S).some((k) => W.daVictoria(S, k)) && x.q('movilObj').some((k) => W.daVictoria(S, k))) return 1;
    if (S.com.avance > 4) return 2;
    return x.q('rutaBaluarte') ? 2 : 1;
  }

  // El Ojo Sin Párpado: tantos dados como apartaría en la fase 3, al azar entre los no preferidos.
  W.dadosDeCaza = (x) => cuantos(x, Math.max(1, x.S.com.companeros.length));
  W.pasarAOjos = function (S, n) {
    const pref = S.estrategia === 'C' ? ['C'] : ['A', 'M', 'H'];
    const i = S.dados.map((_, k) => k).filter((k) => !S.dados[k].usado).sort((a, b) => pref.includes(S.dados[a].c) - pref.includes(S.dados[b].c) || W.clave(S, 'o' + a) - W.clave(S, 'o' + b)).slice(0, n);
    S.dados = S.dados.filter((_, k) => !i.includes(k)); S.caza += i.length;
  };

  // --- Fase 4: tirada ---
  W.tirar = function (S, enCaza) {
    if (S.fase !== 'comunidad') throw new Error('No es momento de tirar');
    if (estrategiaCaza(S) !== S.estrategia) cambiarEstrategia(S, 'M');
    S.dados = []; S.caza = enCaza;
    for (let i = W.reservaSombra(S) - enCaza; i > 0; i--) {
      const c = W.CARAS[W.d6(S) - 1];
      if (c === 'O') S.caza++; else S.dados.push({ c, usado: false });
    }
    W.anotar(S, `La Sombra aparta ${enCaza} para la Búsqueda y saca ${S.caza - enCaza} Ojo${S.caza - enCaza === 1 ? '' : 's'}: ${S.caza} en la Casilla.`);
    S.fase = 'accion'; S.turnoDe = 'PL';
  };

  // --- Dados del jugador (opcional). Caras: C, E, M, H, W (Voluntad del Oeste) ---
  W.cargarDadosPL = function (S, caras) {
    const usados = W.reservaPL(S) - S.pl.quedan;
    if (caras.length !== S.pl.quedan) throw new Error(`Tenés ${S.pl.quedan} dados, no ${caras.length}`);
    if (usados) W.anotar(S, 'Dados propios cargados con el turno empezado.');
    S.pl.dados = caras.map((c) => ({ c, usado: false }));
    contarVoluntad(S);
  };
  const contarVoluntad = (S) => { S.pl.voluntad = S.pl.dados ? S.pl.dados.filter((d) => d.c === 'W' && !d.usado).length : null; W.cambio(S, 'dadosPL'); };
  // Al Día Siguiente no Amaneció. Si no cargaste tus dados, cuantos lo decís vos.
  W.perderVoluntad = function (S, cuantos = 1) {
    if (S.pl.dados) { cuantos = 0; for (const d of S.pl.dados) if (d.c === 'W' && !d.usado) { d.usado = true; cuantos++; } }
    S.pl.quedan = Math.max(0, S.pl.quedan - cuantos); contarVoluntad(S); if (!S.pl.dados) S.pl.voluntad = 0;
  };
  W.anilloPL = function (S, i, cara) {
    if (!S.anillos.pl || S.pl.anilloUsado) throw new Error('No podés usar un Anillo Élfico ahora');
    if (cara === 'W') throw new Error('Un Anillo no puede dar una Voluntad del Oeste');
    S.anillos.pl--; S.anillos.s++; S.pl.anilloUsado = true;
    if (S.pl.dados) { S.pl.dados[i].c = cara; contarVoluntad(S); }
    W.anotar(S, 'Usaste un Anillo Élfico: pasa a la Sombra.');
  };

  // Qué cambia en el mapa con cada acción del jugador. Mover u ocultar la Comunidad no toca los ejércitos.
  const EFECTO = { moverCom: ['avance'], ocultar: [], ejercito: ['libres'], alistar: ['libres'], politica: [], companeros: ['libres'], carta: ['libres', 'comunidad'], personaje: ['libres'], otra: ['libres', 'comunidad'] };
  W.accionPL = function (S, tipo, op = {}) {
    if (S.fase !== 'accion' || S.turnoDe !== 'PL' || S.batalla) throw new Error('No es tu acción');
    if (tipo === 'pasar') {
      if (S.pl.quedan >= W.sinUsar(S).length) throw new Error('Solo podés pasar si tenés menos dados que la Sombra');
      W.anotar(S, 'Pasaste.'); S.turnoDe = 'S'; return;
    }
    if (!EFECTO[tipo]) throw new Error('Acción desconocida: ' + tipo);
    if (!S.pl.quedan) throw new Error('No te quedan dados');
    if (S.pl.dados) { const D = S.pl.dados[op.dado]; if (!D || D.usado) throw new Error('Elegí un dado sin usar'); D.usado = true; }
    S.pl.quedan--; contarVoluntad(S);
    if (tipo === 'moverCom') {
      if (!S.com.oculta) throw new Error('La Comunidad está Descubierta: primero hay que ocultarla');
      S.pl.enCaza++;
      if (W.enMordor(S)) S.movioEnMordor = true; else S.com.avance++;
    }
    if (tipo === 'ocultar') { S.com.oculta = true; S.movioEnMordor = true; W.cambio(S, 'comunidad'); }
    if (tipo === 'politica') W.avanzarNacion(S, op.nacion);
    if (!op.lejos) W.cambio(S, ...EFECTO[tipo]); // lejos: el jugador dice que no cambia nada para la Sombra
    W.anotar(S, op.nota || 'Jugaste un dado.');
    if (op.ataca) W.iniciarBatalla(S, { atacante: 'PL', ...op.ataca });
    W.pasarTurno(S, 'PL');
  };
  // En Mordor el Avance es la Marca de Mordor: lo mueve la loseta que se robó.
  W.pasoMordor = function (S, n) { S.com.mordor = Math.min(5, S.com.mordor + n); if (S.com.mordor === 5 && S.com.corrupcion < 12) W.terminar(S, 'PL', 'el Anillo cayó en las Grietas del Destino'); };

  // Juega el otro bando; si no tiene dados, sigue el mismo. Sin dados de nadie, termina el turno.
  W.pasarTurno = function (S, de) {
    const quedan = { S: W.sinUsar(S).length, PL: S.pl.quedan }, otro = de === 'S' ? 'PL' : 'S';
    if (!quedan.S && !quedan.PL) { S.turnoDe = null; S.fase = 'fin'; } else S.turnoDe = quedan[otro] ? otro : de;
  };

  W.finTurno = function (S) {
    if (S.fase !== 'fin' || S.batalla) throw new Error('El turno no terminó');
    if (W.enMordor(S) && !S.movioEnMordor) { W.corrupcion(S, 1); W.anotar(S, 'La Comunidad no avanzó en Mordor: +1 de Corrupción.'); }
    if (W.pv(S, 'S') >= 10) W.terminar(S, 'S', 'conquistó 10 Puntos de Victoria');
    else if (W.pv(S, 'PL') >= 4) W.terminar(S, 'PL', 'conquistaron 4 Puntos de Victoria');
    S.fase = 'inicio';
  };

  // Lo que hay que mostrar ahora.
  W.pendiente = function (S) {
    if (S.ganador) return { tipo: 'ganador' };
    if (S.batalla) return W.decidirBatalla(S);
    if (S.fase === 'inicio') return { tipo: 'inicio' };
    if (S.fase === 'comunidad') return W.decidirCaza(S);
    if (S.fase === 'fin') return { tipo: 'finTurno' };
    return S.turnoDe === 'PL' ? { tipo: 'jugador' } : W.decidir(S);
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
