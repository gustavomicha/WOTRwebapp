// Asistente de batallas (pág. 14 de Queller). El jugador tira y retira bajas; la app decide por la Sombra.
// S.batalla: atacante 'S'|'PL', lugar 'campo'|'region' (campo, en región de Baluarte)|'asedio',
//            objetivo, ronda, etapa 'inicio'|'despues', resp (se borra cada ronda), fijo (toda la batalla)
(function (W) {
  const H = W.HECHOS;
  Object.assign(H, {
    bBrujo: { batalla: true, fijo: true, tipo: 'sn', dep: [], txt: '¿El Rey Brujo está en el ejército de la Sombra?', auto: (S) => (S.serv.brujo === 'juego' ? undefined : false) },
    bSalida: { batalla: true, fijo: true, tipo: 'sn', dep: [], txt: '¿El ejército de la Sombra que ataca está asediado en su Baluarte (es una Salida)?',
      auto: (S) => (S.batalla.objetivo || !Object.keys(S.asent).some((k) => W.ASENTAMIENTOS[k].bando === 'S' && S.asent[k].dueno === 'S' && S.asent[k].asedio) ? false : undefined) },
  });

  W.iniciarBatalla = function (S, { atacante, lugar, objetivo = null, rondas = 1, noCesa = false }) {
    if (S.batalla) throw new Error('Ya hay una batalla en curso');
    const D = objetivo && W.ASENTAMIENTOS[objetivo];
    if (!lugar) lugar = D && D.tipo === 'baluarte' ? (S.asent[objetivo].asedio ? 'asedio' : 'region') : 'campo';
    S.batalla = { atacante, lugar, objetivo, ronda: 1, etapa: 'inicio', resp: {}, fijo: {}, no: {}, rondas, noCesa };
    if (atacante === 'S' && D && D.bando === 'PL') W.nacionAtacada(S, D.nac);
    if (atacante === 'PL' && D && D.bando === 'S') W.nacionAtacada(S, D.nac);
  };

  const uno = (v) => (v ? 1 : 0);
  function elegirCombate(x, crit, filtro = () => true, defensa = false) {
    const S = x.S, B = S.batalla, C = (id) => W.CARTAS[id];
    // Defendiendo, la Iniciativa solo ordena las de Personaje; con las de Estrategia se sortea (código de la 3.3).
    const suerte = (id) => (defensa && C(id).mazo === 'P' ? W.clave(S, 'defensa') : W.clave(S, id));
    // El Balrog de Moria también se puede usar en combate desde la mesa.
    const ids = [...S.mano, ...S.mesa.filter((id) => C(id).combate.durin)].filter((id) => filtro(C(id)) && !B.no[id]).sort((a, b) => {
      for (const f of crit) { const d = f(C(a)) - f(C(b)); if (d) return d; }
      return suerte(a) - suerte(b) || C(a).ini - C(b).ini || W.clave(S, a) - W.clave(S, b);
    });
    return ids.find((id) => { const k = C(id).combate; return k && (!k.cond || k.cond(x)); }) || null;
  }

  W.decidirBatalla = function (S) {
    const x = W.contexto(S), B = S.batalla;
    return W.envolver(x, () => ({ tipo: 'batalla', ...(B.etapa === 'inicio' ? inicio(x, B) : despues(x, B)) }));
  };

  function inicio(x, B) {
    const S = x.S, anota = (txt, v) => x.camino.push({ d: 'batalla', txt, v });
    if (B.atacante === 'PL') {
      if (B.lugar === 'region') {
        const v = x.q('bValorMenor'); anota('Vale lo mismo o menos que el enemigo y tiene menos de 8 unidades', v);
        if (v) return { accion: 'encerrarse', texto: { t: 'La Sombra se encierra en el Baluarte', p: ['Entran hasta 5 unidades; las que sobran se retiran del tablero. Si avanzás a la región, queda asediado.'] } };
      }
      if (B.lugar === 'campo' && B.ronda > 1 && !B.no.retirada) {
        anota('Defiende en campo abierto después de la ronda 1', true);
        return { accion: 'retirada', texto: { t: 'La Sombra se retira', p: ['Mové todo el ejército a una región adyacente libre.'],
          prio: ['No crea una amenaza', 'Se acerca a su objetivo más cercano o a uno expuesto', 'Aumenta los ejércitos móviles', 'Aumenta los ejércitos que igualan o superan a su enemigo', 'Tiene un Asentamiento', 'Forma el ejército de mayor valor', 'Junto al ejército de mayor valor'] } };
      }
      const denethor = B.objetivo === 'minastirith' && S.mesa.includes('E08');
      const cancela = !denethor && x.q('bCartaPL');
      return tirar(x, elegirCombate(x, [
        (c) => (cancela && c.mazo === 'E' && c.combate.cancela ? 0 : 1), (c) => uno(c.descubierta), (c) => uno(c.caza)], () => true, true));
    }
    const base = [(c) => uno(c.descubierta), (c) => uno(c.caza), (c) => c.ini];
    if (x.q('bSalida')) { anota('Es una Salida', true); return tirar(x, elegirCombate(x, base, (c) => c.mazo === 'P')); }
    if (B.ronda === 1 && x.q('bBrujo')) { anota('Está el Rey Brujo y es la primera ronda', true); return tirar(x, elegirCombate(x, [(c) => uno(c.mazo !== 'E'), (c) => uno(!c.durin), ...base])); }
    if (B.lugar === 'asedio' || S.mano.length > 4) { anota('Asedia un Baluarte, o le sobran cartas', true); return tirar(x, elegirCombate(x, [(c) => uno(!c.durin), (c) => uno(c.mazo !== 'E'), ...base])); }
    anota('No hay motivo para gastar una carta', true);
    return tirar(x, null);
  }

  function tirar(x, carta) {
    const S = x.S, k = carta && W.CARTAS[carta];
    const p = [];
    const B = S.batalla;
    if (B.objetivo === 'minastirith' && S.mesa.includes('E08')) p.push('No podés usar carta de Combate: está en juego «La Locura de Denethor».');
    
    p.push(...(carta ? [`La Sombra juega «${k.combate.n}» (carta «${k.n}»).`, k.combate.texto ] : ['La Sombra no juega carta de Combate.']));
    p.push('Tirá los dados de los dos bandos y repetí fallos según el Liderazgo.');
    if (['isengard', 'sauron', 'sureste'].some((n) => !W.enGuerra(S, n)) && S.batalla.atacante === 'S') p.push('Las tropas de Naciones que no están En Guerra no atacan: quedan de retaguardia.');
    return { accion: 'tirar', carta, texto: { t: `Ronda ${S.batalla.ronda}`, p, carta, prio: ['Aprovechar al máximo las cartas jugadas', 'Conservar el mayor valor con la menor cantidad de unidades', 'Conservar al menos una unidad de cada Nación'], prioT: 'Bajas de la Sombra' } };
  }

  function despues(x, B) {
    const S = x.S, fin = (t, p = []) => ({ accion: 'fin', texto: { t, p } });
    if (!B.quedanS) return fin(B.quedanPL ? 'El ejército de la Sombra fue eliminado' : 'Los dos ejércitos fueron eliminados');
    if (!B.quedanPL) {
      if (B.atacante === 'PL') return fin('Tu ejército fue eliminado');
      if (B.lugar === 'asedio') return { accion: 'conquista', texto: { t: 'La Sombra conquista el Baluarte', p: ['Marcá su control. La app ya suma los puntos.'] } };
      if (x.q('bSalida')) return fin('La Salida rompió el asedio', ['El ejército vuelve a ocupar su región, sin avanzar.']);
      return avance(x, B);
    }
    if (B.atacante === 'PL') return x.q('bSigue') ? { accion: 'otraRonda', texto: { t: 'Otra ronda', p: [] } } : fin('Cesás el ataque');
    const seguir = (t) => ({ accion: 'sigue', texto: { t: 'La Sombra sigue atacando', p: [t] }, respuestas: B.lugar === 'asedio' ? ['pelea'] : B.lugar === 'region' ? ['pelea', 'retirada', 'encierro'] : ['pelea', 'retirada'] });
    if (B.ronda < B.rondas) return seguir('El asalto dura tres rondas: no hace falta reducir una Élite.');
    if (B.noCesa && B.lugar !== 'asedio') return seguir('La Sombra no puede cesar este ataque. ¿Peleás otra ronda, te retirás o te encerrás?');
    if (B.lugar === 'asedio' && S.estrategia !== 'M' && !W.enMordor(S)) return fin('La Sombra cesa el ataque', ['El asedio continúa.']);
    if (!W.enMordor(S) && !x.q('bAgresivo')) return fin('La Sombra cesa el ataque');
    if (B.lugar === 'asedio' && !x.q('bElite')) return fin('La Sombra cesa el ataque', ['No tiene Élites para prolongarlo. El asedio continúa.']);
    return seguir(B.lugar === 'asedio' ? 'Reducí una Élite de la Sombra a Regular para pelear otra ronda.' : '¿Peleás otra ronda, te retirás o te encerrás?');
  }

  function avance(x, B) {
    if (B.encerrado) return { accion: 'avanza', texto: { t: 'La Sombra avanza y asedia el Baluarte', p: ['Mové todas las unidades que puedas sin crear una amenaza. Tu ejército queda en la casilla del Baluarte (hasta 5 unidades).'] } };
    const gana = B.objetivo && W.daVictoria(x.S, B.objetivo);
    if (gana || x.q('bAvance')) return { accion: 'avanza', texto: { t: 'La Sombra avanza a la región', p: ['Mové todas las unidades que puedas sin crear una amenaza.'] } };
    return { accion: 'fin', texto: { t: 'La Sombra no avanza', p: [] } };
  }

  // Resultado de la tirada: ¿quedan tropas de cada bando?
  W.batallaTirada = function (S, o, { quedanS, quedanPL }) {
    const B = S.batalla;
    if (B.etapa !== 'inicio' || o.accion !== 'tirar') throw new Error('No es momento de tirar');
    if (o.carta) {
      S.mano = S.mano.filter((c) => c !== o.carta); S.mesa = S.mesa.filter((c) => c !== o.carta); S.descarte.push(o.carta);
      W.anotar(S, `La Sombra jugó «${W.CARTAS[o.carta].combate.n || W.CARTAS[o.carta].n}» en combate.`);
      if (B.ronda === 1 && B.fijo.bBrujo && B.fijo.bBrujo.v) { const m = W.mazoParaRobar(S, W.CARTAS[o.carta].mazo); if (m) { W.robar(S, m); W.descartarExceso(S, 'evento'); } }
    }
    B.quedanS = quedanS; B.quedanPL = quedanPL; B.etapa = 'despues'; W.azar(S);
  };
  W.batallaNoSePuede = (S, o) => { S.batalla.no[o.accion === 'retirada' ? 'retirada' : o.carta] = true; };

  W.confirmarBatalla = function (S, o, respuesta) {
    const B = S.batalla, obj = B.objetivo, D = obj && W.ASENTAMIENTOS[obj];
    const cierra = () => { S.batalla = null; W.cambio(S, 'sombra', 'libres', 'asentamientos'); };
    const otra = () => { B.ronda++; B.etapa = 'inicio'; B.resp = {}; };
    W.anotar(S, o.texto.t + '.');
    switch (o.accion) {
      case 'otraRonda': return otra();
      case 'sigue':
        if (respuesta === 'pelea') return otra();
        if (!o.respuestas.includes(respuesta)) throw new Error('Respuesta inválida: ' + respuesta);
        if (respuesta === 'encierro') { if (D) W.asediar(S, obj, true); B.encerrado = true; }
        B.quedanPL = false; B.resp = {}; return undefined; // se retiró: falta decidir el avance
      case 'encerrarse': if (D && D.tipo === 'baluarte') W.asediar(S, obj, true); return cierra();
      case 'avanza': case 'conquista': if (obj && !B.encerrado) W.capturar(S, obj, 'S'); return cierra();
      case 'fin': case 'retirada': return cierra();
      default: throw new Error('Acción de batalla desconocida: ' + o.accion);
    }
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
