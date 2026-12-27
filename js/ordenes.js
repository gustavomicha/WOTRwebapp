// Órdenes que el bot le da al jugador (las elipses rojas de los diagramas).
//   puede(x)      : null si no corresponde; si no, los datos de la orden
//   texto(x, d)   : { t: título, p: [pasos], prio: [criterios de desempate en orden] }
//   hacer(S, d)   : qué cambia en los marcadores al confirmarla
//   mapa          : mueve piezas de la Sombra (borra respuestas viejas del mapa)
//   ataca         : abre el asistente de batalla
//   mueve         : con dado de Ejército permite un segundo movimiento
(function (W) {
  const O = (W.ORDENES = {});
  const def = (id, o) => (O[id] = { puede: () => ({}), hacer: () => {}, ...o });
  const N = (k) => W.ASENTAMIENTOS[k].n;
  const orden = (S, ks, crit) => [...ks].sort((a, b) => {
    for (const f of crit) { const d = f(a) - f(b); if (d) return d; }
    return W.clave(S, a) - W.clave(S, b);
  });
  const nac = (S, k) => S.nac[W.ASENTAMIENTOS[k].nac];
  const aGuerra = (S, k) => (W.ASENTAMIENTOS[k].bando === 'PL' && nac(S, k).paso === 1 ? 1 : 0);
  const noVic = (S) => (k) => (W.daVictoria(S, k) ? 0 : 1);
  const enG = (S) => (k) => (nac(S, k).paso === 0 ? 0 : 1);
  const activa = (S) => (k) => (nac(S, k).activa ? 0 : 1);

  W.elegirObjetivo = (S, ks) => orden(S, ks, [noVic(S), enG(S), (k) => W.rango(S, k)])[0];
  // Objetivos empatados en todo lo que la app sabe: el valor del ejército lo mira el jugador.
  const elegir = (S, ks, crit) => {
    const o = orden(S, ks, crit);
    return { objetivo: o[0], empate: o.filter((k) => crit.every((f) => f(k) === f(o[0]))) };
  };
  const desempate = (d) => (d.empate.length > 1
    ? [`Si más de un ejército puede atacar: ${d.empate.map(N).join(' o ')}. Elegí el del ejército de mayor valor; si también empatan, ${N(d.objetivo)}.`] : []);
  const NOTA_NAZGUL = 'Si el ejército sale de la región de la Comunidad y hay dados en la Búsqueda, dejá ahí un Nazgûl y un Regular (salvo que ataque, que ya no sea móvil sin ellos, o que el Avance la ponga en Mordor).';
  const conDado = (x) => (x.dado === 'C' ? [x.S.serv.saruman === 'juego' ? 'El ejército tiene que llevar un Nazgûl, un Servidor o una Élite de Isengard.' : 'El ejército tiene que llevar un Nazgûl o un Servidor.'] : []);

  const desdeDonde = (S) => { const l = W.entranEnCom(S); return l && l.length ? [`Puede ser uno que esté en ${l.map((k) => W.region(k).n).join(', ').replace(/, ([^,]*)$/, ' o $1')}. Si hay más de uno, elegí al azar.`] : []; };
  const conLider = (x) => (x.dado === 'C' && !W.hayLider(x.S) ? null : {});

  // ---- Amenaza ----
  def('atacarAmenaza', { ataca: true, mapa: true, puede: conLider, texto: (x) => ({ t: 'Atacá la amenaza', p: ['Con el ejército móvil adyacente, atacá al ejército que amenaza.', ...conDado(x)], prio: ['Ejército de la Sombra de mayor valor'] }) });
  def('formarMovil', { mueve: true, mapa: true, puede: conLider, texto: (x) => ({ t: 'Mové para formar un ejército móvil junto a la amenaza', p: ['Uní o mové tropas para que quede un ejército móvil adyacente a la amenaza.', ...conDado(x)], prio: ['Mayor valor posible'] }) });
  def('reforzar', { mueve: true, mapa: true, puede: conLider, texto: (x) => ({ t: 'Reforzá el Baluarte amenazado', p: ['Mové un ejército hacia el Baluarte amenazado para aumentar su guarnición.', ...conDado(x)], prio: ['El que más valor sume'] }) });
  def('haciaAmenaza', { mueve: true, mapa: true, puede: conLider, texto: (x) => ({ t: 'Mové el ejército móvil hacia la amenaza', p: ['Avanzá por el camino a su objetivo más cercano, que lo acerca a la amenaza.', ...conDado(x)] }) });
  def('haciaExpuesto', { mueve: true, mapa: true, puede: conLider, texto: (x) => ({ t: 'Mové una unidad hacia el objetivo expuesto', p: ['Mové una unidad del ejército más cercano un paso hacia el objetivo expuesto. Si entra, lo conquista.', ...conDado(x), NOTA_NAZGUL] }) });

  // ---- Ejércitos ----
  def('atacarObjetivo', {
    ataca: true, mapa: true,
    puede: (x) => elegir(x.S, x.q('movilObj').filter((k) => !x.S.asent[k].asedio), [noVic(x.S), enG(x.S), (k) => aGuerra(x.S, k), activa(x.S)]),
    texto: (x, d) => ({ t: `Atacá ${N(d.objetivo)}`, p: ['Atacá con el ejército móvil adyacente.', ...desempate(d)] }),
  });
  def('atacarConLider', {
    ataca: true, mapa: true,
    puede: (x) => { const ks = x.q('agresivoLider'); return ks.length ? elegir(x.S, ks, [noVic(x.S), enG(x.S), (k) => W.rango(x.S, k)]) : null; },
    texto: (x, d) => ({ t: `Atacá ${N(d.objetivo)}`, p: ['Atacá con el ejército adyacente que tiene al Rey Brujo o todo el Liderazgo que puede aprovechar.', ...desempate(d)] }),
  });
  def('avanzarMovil', {
    mapa: true,
    // Con un ejército ya adyacente a un objetivo se ataca; si no, se avanza hacia el más cercano.
    puede: (x) => {
      const C = x.dado === 'C';
      if (C && !W.hayLider(x.S)) return null;
      let ks = x.soloMover ? [] : x.q('movilObj');
      if (C && ks.length) ks = x.q('movilObjLider').filter((k) => ks.includes(k));
      if (ks.length) return { ataca: true, ...elegir(x.S, ks, [noVic(x.S), enG(x.S), activa(x.S), (k) => aGuerra(x.S, k), (k) => W.rango(x.S, k)]) };
      const bloqueo = x.soloMover ? [] : x.sabe('movilBloqueo') || [];
      if (!bloqueo.length && !x.q(C ? 'movilLiderAvanza' : 'movilAvanza')) return null;
      return { ataca: false, puedeAtacar: !x.soloMover };
    },
    texto: (x, d) => {
      if (d.ataca) return { t: `Atacá ${N(d.objetivo)}`, p: [x.S.asent[d.objetivo].asedio ? 'Asaltá el Baluarte con el ejército que lo asedia.' : 'Atacá con el ejército móvil adyacente.', ...conDado(x), ...desempate(d)] };
      return { t: 'Avanzá un ejército móvil', p: ['Mové un ejército móvil un paso hacia su objetivo más cercano.', ...(d.puedeAtacar ? ['Si un ejército enemigo le corta el camino, atacalo en vez de mover.'] : []), ...conDado(x), NOTA_NAZGUL],
        prio: ['Objetivo de una Nación En Guerra', 'No activa una Nación pasiva', 'No lleva una Nación a En Guerra', 'Ejército de mayor valor', 'No le corta el camino a otro ejército móvil', 'La región tiene a la Comunidad'] };
    },
  });
  def('entrarRegionCom', { mueve: true, mapa: true, texto: (x) => ({ t: 'Llevá un ejército a la región de la Comunidad', p: ['Mové ahí un ejército que no se aleje de su objetivo: da una repetición en la Búsqueda.', ...desdeDonde(x.S)] }) });
  def('ocuparTodo', { mueve: true, mapa: true, texto: () => ({ t: 'Ocupá el Asentamiento vacío', p: ['Mové el ejército entero al Asentamiento sin tropas de la Nación En Guerra y marcá su control.'] }) });
  def('ocuparUna', { mueve: true, mapa: true, texto: () => ({ t: 'Ocupá el Asentamiento vacío con una unidad', p: ['Mové una sola unidad al Asentamiento sin tropas de la Nación En Guerra y marcá su control.'] }) });
  def('unir', { mueve: true, mapa: true, texto: () => ({ t: 'Uní dos ejércitos', p: ['Mové uno hacia el otro para formar un ejército móvil o de mayor valor.', NOTA_NAZGUL],
    prio: ['Se acerca al objetivo', 'Mayor valor posible', 'Mueve el ejército más lejano a su objetivo', 'Deja menos unidades sueltas', 'Termina en un Baluarte'] }) });
  def('moverCualquiera', { mueve: true, mapa: true, puede: conLider, texto: (x) => ({ t: 'Mové un ejército', p: ['Ningún ejército es móvil: mejorá la posición sin crear una amenaza, terminar un asedio, vaciar un Baluarte o un Asentamiento conquistado, ni alejarte del objetivo más cercano.', ...conDado(x)],
    prio: ['No lleva una Nación a En Guerra', 'Mayor valor posible al terminar', 'Su objetivo más cercano ya tiene al lado un ejército que no le alcanza', 'Termina junto a otro ejército de la Sombra', 'Se acerca a su objetivo', 'Ejército de mayor valor'] }) });

  // ---- Personajes ----
  const P_BRUJO = ['Junto a una amenaza que asedia', 'El ejército es móvil', 'La Nación objetivo está En Guerra', 'El ejército pasa a ser móvil con él', 'El ejército enemigo no tiene a Gandalf el Blanco', 'El ejército enemigo no tiene hobbits', 'Junto a una amenaza', 'Está asediando', 'Junto a un objetivo', 'Mayor valor'];
  const P_NAZGUL = ['Junto a una amenaza que asedia', 'Le falta Liderazgo (menos que sus unidades y que 5)', 'Está el Rey Brujo', 'Baluarte de la Sombra asediado', 'Ejército móvil', 'Junto a una amenaza', 'La Nación objetivo está activa', 'Pasa a ser móvil con Nazgûl', 'No está asediando', 'Junto a un objetivo', 'Mayor valor'];
  const P_BOCA = ['Le falta Liderazgo (menos que sus unidades y que 5)', 'Ejército móvil', 'Junto a un objetivo', 'Llega con este dado', 'El más cercano'];
  def('moverPersonajes', {
    mapa: true,
    puede: (x) => (x.partes.length ? { partes: [...x.partes], com: W.nazgulPuedeIrACom(x.S) } : null),
    texto: (x, d) => {
      const g = [];
      if (d.partes.includes('brujo')) g.push({ t: 'Rey Brujo: llevalo al ejército que cumpla primero', prio: P_BRUJO });
      if (d.partes.includes('nazgul')) g.push({ t: `Nazgûl: juntalos y repartilos.${d.com ? ' Primero, uno en la región de la Comunidad.' : ''} Los demás, donde se cumpla primero`, prio: P_NAZGUL });
      if (d.partes.includes('boca')) g.push({ t: 'Boca de Sauron: movelo hacia el ejército que cumpla primero', prio: P_BOCA });
      return { t: 'Mové a los Personajes de la Sombra', p: ['Ninguno puede entrar en una región con un Baluarte de los Pueblos Libres sin asediar.'], grupos: g };
    },
  });

  // ---- Alistar ----
  const VOZ = (S) => (S.serv.saruman === 'juego' ? ['Si toca reclutar en Isengard, usá la Voz de Saruman: si Orthanc está amenazado, mejorá Regulares a Élites; si no, un Regular en cada Asentamiento de Isengard (con 3 Regulares disponibles). No sirve con Orthanc asediado.'] : []);
  const ROTA = 'Si falta la figura: de Élite pasá a Regular, de Regular a Nazgûl, de Nazgûl a Élite.';
  const eliteOReg = (d) => `Una Élite ${d}. Si no hay Élites, un Regular ahí y otro en el Asentamiento más cercano a ese.`;
  const recluta = (id, t, f, prio) => def(id, { mapa: true, puede: (x) => (W.sombraEnGuerra(x.S) ? {} : null), texto: (x) => ({ t, p: [f, ROTA, 'Solo en Asentamientos propios, sin conquistar ni asediar, de Naciones En Guerra.', ...VOZ(x.S)], prio }) });
  recluta('reclutarAmenazado', 'Reclutá en el Baluarte amenazado', eliteOReg('en el Baluarte amenazado'));
  recluta('reclutarExpone', 'Reclutá para dejar expuesto un objetivo', eliteOReg('en el Asentamiento que deja expuesto al objetivo'));
  recluta('reclutarCom', 'Reclutá cerca de la Comunidad', 'Un Regular en el Asentamiento junto a la Comunidad y un Nazgûl en el Baluarte de Sauron más cercano a ese.');
  recluta('reclutarEjercito', 'Reclutá donde haya un ejército', eliteOReg('en la región con ejército que cumpla primero'), ['Está asediando', 'Ejército móvil', 'Pasaría a ser móvil', 'Tiene a Saruman', 'Mayor valor']);
  const CERCA = ['Un objetivo de una Nación En Guerra', 'Un objetivo de una Nación activa', 'Un ejército móvil', 'Un objetivo de una Nación pasiva'];
  recluta('reclutarNazgul', 'Reclutá dos Nazgûl', 'Uno en el Baluarte de Sauron más cercano a lo primero que exista de esta lista, y otro en el Baluarte de Sauron más cercano a ese.', CERCA);
  O.reclutarNazgul.puede = (x) => (W.enGuerra(x.S, 'sauron') ? {} : null);
  O.reclutarNazgul.hacer = (S) => { S.nazgul = Math.min(8, S.nazgul + 2); };
  O.reclutarCom.hacer = (S) => { if (W.enGuerra(S, 'sauron')) S.nazgul = Math.min(8, S.nazgul + 1); };
  recluta('reclutarElite', 'Reclutá una Élite', 'Una Élite en el Asentamiento más cercano a lo primero que exista de esta lista.', CERCA);

  const cual = (S) => ['saruman', 'brujo', 'boca'].find((s) => W.puedeEntrar(S, s)) || null;
  const servidor = {
    mapa: true,
    puede: (x) => { const s = cual(x.S); return s ? { s } : null; },
    texto: (x, d) => ({
      saruman: { t: 'Entra Saruman', p: ['Poné la figura en Orthanc.'] },
      brujo: { t: 'Entra el Rey Brujo', p: ['Ponelo con un ejército de la Sombra que tenga una unidad de Sauron. Todas las Naciones de los Pueblos Libres pasan a activas (la app ya lo marca).'], prio: P_BRUJO },
      boca: { t: 'Entra Boca de Sauron', p: ['Ponelo en un Baluarte de Sauron que controle la Sombra, aunque esté asediado; si se puede, con un ejército.'], prio: ['Está asediando', 'Ejército móvil', 'Pasaría a ser móvil', 'Tiene a Saruman', 'Mayor valor'] },
    })[d.s],
    hacer: (S, d) => W.entraServidor(S, d.s),
  };
  def('servidor', servidor);
  def('servidorReservado', { ...servidor, reservado: true });
  def('politica', {
    puede: (x) => { const n = W.sinGuerra(x.S); return n ? { n } : null; },
    texto: (x, d) => ({ t: `Avanzá a ${W.NACIONES[d.n].n} en la Política`, p: [`Bajá su ficha un paso${x.S.nac[d.n].paso === 1 ? ': queda En Guerra' : ''}.`] }),
    hacer: (S, d) => W.avanzarNacion(S, d.n),
  });

  // ---- Cartas ----
  const simboloDado = { C: 'C', A: 'A', M: 'M' };
  W.dadoSirve = (c, dado) => dado === 'E' || simboloDado[c.simbolo] === dado;
  W.preferida = (S, c) => (S.estrategia === 'C' ? c.simbolo === 'C' : c.simbolo !== 'C');
  // Primera carta jugable en orden de Iniciativa. Pregunta por la situación, nunca por la carta.
  W.elegirCarta = function (x, { filtro, dados }) {
    const S = x.S, ids = S.mano.filter((id) => filtro(W.CARTAS[id]) && !x.imposible('carta:' + id) && dados.some((d) => x.tiene(d) && W.dadoSirve(W.CARTAS[id], d)));
    ids.sort((a, b) => W.CARTAS[a].ini - W.CARTAS[b].ini || W.clave(S, a) - W.clave(S, b));
    return ids.find((id) => !W.CARTAS[id].cond || W.CARTAS[id].cond(x)) || null;
  };
  const carta = (id, filtro) => def(id, {
    mapa: true, esCarta: true,
    puede: (x) => { 
      const c = W.elegirCarta(x, { filtro: (k) => filtro(k, x.S), dados: [x.dado] });
      if (!c) return null;
      const K = W.CARTAS[c], d = K.cond ? K.cond(x) : null;
      return { carta: c, puedeAtacar: !!K.puedeAtacar, noCesa: !!K.noCesa, ...(d && typeof d === 'object' ? d : {}) };
    },
    texto: (x, d) => { const c = W.CARTAS[d.carta]; return { t: `Juega «${c.n}»`, p: typeof c.texto === 'function' ? c.texto(x.S, d) : c.texto, carta: d.carta }; },
    hacer: (S, d, o) => {
      S.mano = S.mano.filter((c) => c !== d.carta);
      const c = W.CARTAS[d.carta];
      (c.enMesa ? S.mesa : S.descarte).push(d.carta);
      if (c.hacer) c.hacer(S, d);
      // La Palantír de Orthanc: robar después de jugar una carta con un dado de Evento.
      if (o.dado === 'E' && S.mesa.includes('P04') && d.carta !== 'P04') { const m = W.mazoParaRobar(S, S.estrategia === 'C' ? 'P' : 'E'); if (m) { W.robar(S, m); W.descartarExceso(S, 'evento'); W.anotar(S, 'La Palantír de Orthanc: la Sombra roba una carta.'); } }
      W.cambio(S, 'libres', 'comunidad');
    },
  });
  carta('cartaPreferida', (c, S) => W.preferida(S, c));
  carta('cartaCualquiera', () => true);
  carta('cartaAlistar', (c) => c.simbolo === 'M');
  carta('cartaPersonaje', (c) => c.simbolo === 'C');
  carta('cartaDescubierta', (c) => !!c.descubierta);
  carta('cartaCorrupcion', (c) => !!c.caza);

  const robo = (id, mazo) => def(id, {
    puede: (x) => { const m = W.mazoParaRobar(x.S, mazo(x.S)); return m ? { mazo: m } : null; },
    texto: (x, d) => ({ t: `La Sombra roba una carta de ${d.mazo === 'P' ? 'Personaje' : 'Estrategia'}`, p: ['No hay nada que hacer en la mesa.'] }),
    hacer: (S, d) => { W.robar(S, d.mazo); W.descartarExceso(S, 'evento'); },
  });
  robo('robarPreferida', (S) => (S.estrategia === 'C' ? 'P' : 'E'));
  robo('robarPersonaje', () => 'P');

  // ---- Otras ----
  def('pasar', { sinDado: true, puede: (x) => (W.sinUsar(x.S).length < x.S.pl.quedan ? {} : null), texto: () => ({ t: 'La Sombra pasa', p: ['Tiene menos dados que vos. Te toca de nuevo.'] }) });
  def('descartarReservado', { sinDado: true, puede: (x) => (x.reserva === null ? null : { descarta: x.reserva }), texto: () => ({ t: 'Descarta el dado que guardaba para un Servidor', p: [] }), hacer: (S, d) => { S.dados[d.descarta].usado = true; } });
  def('descartarDado', {
    sinDado: true,
    puede: (x) => {
      const pref = x.S.estrategia === 'C' ? ['C'] : ['A', 'M', 'H'];
      const libres = x.S.dados.map((d, i) => i).filter((i) => !x.S.dados[i].usado && i !== x.reserva);
      const no = libres.filter((i) => !pref.includes(x.S.dados[i].c)), de = no.length ? no : libres;
      return de.length ? { descarta: de.sort((a, b) => W.clave(x.S, 'd' + a) - W.clave(x.S, 'd' + b))[0] } : null;
    },
    texto: (x, d) => ({ t: `Descarta un dado de ${W.CARA_N[x.S.dados[d.descarta].c]}`, p: ['No tiene ninguna acción útil con él.'] }),
    hacer: (S, d) => { S.dados[d.descarta].usado = true; },
  });
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
