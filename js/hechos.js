// Lo que el bot necesita saber del mapa. Cada hecho:
//   dep   : qué cambios borran la respuesta guardada
//   auto  : si se puede deducir de los marcadores, devuelve el valor y no se pregunta
//   tipo  : 'sn' (sí/no) u 'obj' (elegir objetivos de una lista; [] = ninguno)
//   firmeEnNo : un "no" sigue valiendo después de que mueva la Sombra
// Cambios posibles: sombra, libres, politica, asentamientos, lugarCom, avance, dadosPL.
// 'politica' es cualquier Nación; 'politicaPL', solo las de los Pueblos Libres
(function (W) {
  const MAPA = ['sombra', 'libres', 'politica', 'asentamientos'];
  // Que avance una Nación de la Sombra no cambia amenazas, objetivos expuestos ni refuerzos.
  const MAPA_PL = ['sombra', 'libres', 'politicaPL', 'asentamientos'];
  const H = (W.HECHOS = {});
  const def = (id, txt, o = {}) => (H[id] = { txt, dep: MAPA, tipo: 'sn', ...o });

  W.MOVIL = 'Ejército móvil: puede avanzar hacia su objetivo más cercano sin crear una amenaza y su valor alcanza para vencer a ese objetivo y a lo que haya en el camino (o llegó a las 10 unidades). No cuentes a Saruman.';
  W.sombraEnGuerra = (S) => ['isengard', 'sauron', 'sureste'].some((n) => W.enGuerra(S, n));

  // --- Objetivos (glosario, "Target") ---
  W.objetivos = function (S) {
    return Object.keys(S.asent).filter((k) => {
      const D = W.ASENTAMIENTOS[k], A = S.asent[k];
      if (A.dueno !== 'PL') return false;
      if (D.bando === 'S') return D.tipo === 'baluarte';
      return D.tipo === 'baluarte' || S.nac[D.nac].activa;
    });
  };
  W.rango = function (S, k) {
    const D = W.ASENTAMIENTOS[k], N = S.nac[D.nac];
    if (D.bando === 'S') return 1;
    const g = N.paso === 0 ? 0 : N.activa ? 1 : 2;
    if (D.tipo === 'baluarte') return S.asent[k].asedio ? 50 + g : 30 + g;
    return 40 + g;
  };
  W.daVictoria = (S, k) => W.ASENTAMIENTOS[k].bando === 'PL' && W.pv(S, 'S') + W.ASENTAMIENTOS[k].pv >= 10;
  const guerraSinAsedio = (S, k) => W.enGuerra(S, W.ASENTAMIENTOS[k].nac) && !S.asent[k].asedio;
  W.guerraSinAsedio = guerraSinAsedio;
  const sinAtaque = (S) => (W.sombraEnGuerra(S) && W.objetivos(S).length ? undefined : []);

  // --- Amenaza y expuestos ---
  def('amenaza', '¿Hay alguna amenaza para la Sombra?', {
    firmeEnNo: true, dep: MAPA_PL, junto: 'expuesto', // se preguntan en la misma pantalla
    // Solo amenazan ejércitos de Naciones En Guerra, o activas a un paso de estarlo (Queller 3.3).
    auto: (S) => {
      const cuentan = Object.keys(W.NACIONES).some((n) => W.NACIONES[n].bando === 'PL' && S.nac[n].activa && S.nac[n].paso <= 1);
      const fangorn = S.serv.saruman === 'juego' && S.pl.gandalfB;
      return !fangorn && !cuentan ? false : undefined;
    },
    ayuda: 'Un ejército de una Nación de los Pueblos Libres En Guerra (o activa y a un paso de estarlo), que no sea la guarnición de un Baluarte propio, a 2 regiones o menos de un Baluarte de la Sombra sin conquistar y con más valor que su guarnición. También: Orthanc con Saruman y menos de 4 puntos de golpe, con Gandalf el Blanco en juego y un Compañero en Fangorn.',
  });
  def('expuesto', '¿Hay algún objetivo expuesto?', {
    firmeEnNo: true, dep: MAPA_PL,
    ayuda: 'Un Baluarte (o una Ciudad de una Nación activa) de los Pueblos Libres sin tropas, al que un ejército de la Sombra puede llegar por el camino más corto sin cruzarse con ejércitos enemigos.',
    // Sin Naciones En Guerra la Sombra no puede salir de sus fronteras.
    auto: (S) => (W.objetivos(S).length && W.sombraEnGuerra(S) ? undefined : false),
  });
  def('movilAmenaza', '¿Hay un ejército móvil adyacente a la amenaza?', { ayuda: W.MOVIL });
  def('formarMovilAmenaza', '¿Se puede formar, con un movimiento, un ejército móvil adyacente a la amenaza?', { ayuda: W.MOVIL });
  def('reforzarAmenazado', '¿Algún ejército puede moverse para reforzar el Baluarte amenazado?', { dep: MAPA_PL, ayuda: 'Un Nazgûl o Servidor que se mueve solo también cuenta, si a la Sombra le queda un dado de Personaje.' });
  def('caminoAmenaza', '¿Algún ejército móvil se acerca a la amenaza al ir hacia su objetivo más cercano?', { ayuda: W.MOVIL });
  def('reclutaAmenazado', '¿Se puede reclutar en el Baluarte amenazado?', {
    ayuda: 'Tiene que ser de una Nación En Guerra, no estar asediado ni conquistado, y tener figuras disponibles.',
    auto: (S) => (W.sombraEnGuerra(S) ? undefined : false),
  });
  def('liderazgoAsediado', '¿La amenaza está asediando un Baluarte de la Sombra que aprovecharía más Liderazgo?', {
    auto: (S) => (Object.keys(S.asent).some((k) => W.ASENTAMIENTOS[k].bando === 'S' && S.asent[k].dueno === 'S' && S.asent[k].asedio) ? undefined : false),
  });
  def('haciaExpuesto', '¿Algún ejército puede moverse hacia el objetivo expuesto?');

  // --- Ejércitos y objetivos ---
  def('movilObj', '¿Qué objetivos tienen un ejército móvil adyacente?', {
    tipo: 'obj', auto: sinAtaque,
    ayuda: W.MOVIL + ' Un ejército que asedia un Baluarte cuenta como adyacente a él.',
  });
  def('movilBloqueo', '¿Hay un ejército móvil junto a un ejército enemigo que le corta el camino a un objetivo? ¿A cuál?', { tipo: 'obj', auto: sinAtaque, ayuda: W.MOVIL });
  def('movilObjLider', '¿Cuáles de esos ejércitos móviles llevan un Nazgûl o un Servidor?', { tipo: 'obj', auto: sinAtaque, opciones: (S) => W.sabe(S, 'movilObj') || [] });
  def('agresivoLider', '¿Qué objetivos tienen adyacente un ejército con valor igual o mayor que el defensor, y con el Rey Brujo o todo el Liderazgo que puede aprovechar?', {
    tipo: 'obj', auto: sinAtaque,
    ayuda: 'El Liderazgo aprovechable es 5 o la cantidad de unidades, lo que sea menor.',
  });
  def('movilLiderAvanza', '¿Hay un ejército móvil con Nazgûl o Servidor que pueda mover o atacar hacia su objetivo más cercano?', { ayuda: W.MOVIL });
  def('movilAvanza', '¿Hay algún ejército móvil que pueda mover o atacar hacia su objetivo más cercano?', { ayuda: W.MOVIL });
  def('asentVacio', '¿Algún ejército puede entrar en un Asentamiento vacío de una Nación En Guerra?', {
    ayuda: 'Cuentan también las Villas.',
    auto: (S) => (Object.keys(W.NACIONES).some((n) => W.NACIONES[n].bando === 'PL' && W.enGuerra(S, n)) ? undefined : false),
  });
  def('asentAleja', '¿Entrar ahí lo aleja de su objetivo más cercano?');
  def('fusion', '¿Hay dos ejércitos de la Sombra, al menos uno no móvil, que al unirse formen un ejército móvil más o uno de mayor valor que los dos?', { ayuda: 'Hasta 10 unidades por región, y sin alejar a un ejército móvil de su objetivo. ' + W.MOVIL });

  // --- Personajes de la Sombra ---
  def('nazgulCom', '¿Hay algún Nazgûl en la región de la Comunidad?', { dep: ['sombra', 'lugarCom'], ayuda: 'El Rey Brujo no cuenta.', auto: (S) => (S.nazgul ? undefined : false) });
  def('brujoMovil', '¿El Rey Brujo está en un ejército móvil?', { ayuda: W.MOVIL });
  def('brujoPuede', '¿El Rey Brujo puede unirse a un ejército móvil, o volver móvil a uno al sumarse?', { ayuda: W.MOVIL });
  def('nazgulSueltos', '¿Hay Nazgûl fuera de un ejército móvil que puedan unirse a uno, o volver móvil a uno?', { ayuda: W.MOVIL, auto: (S) => (S.nazgul ? undefined : false) });
  def('bocaMovil', '¿Boca de Sauron está en un ejército móvil?', { ayuda: W.MOVIL });

  // --- Comunidad ---
  def('rutaBaluarte', '¿El camino más corto de la Comunidad pasa por un Baluarte de la Sombra, y está a 2 de Avance o menos de él, o ya lo pasó?', { dep: ['lugarCom', 'avance', 'asentamientos'], auto: (S) => W.rutaPorBaluarte(S) });
  def('fueraMordor', '¿Con su Avance actual, la Comunidad sigue fuera de Mordor?', {
    dep: ['lugarCom', 'avance'], ayuda: 'Contá desde la figura tantas regiones como marca el Avance, hacia Morannon o Minas Morgul.',
    auto: (S) => (W.enMordor(S) ? false : S.com.avance === 0 || (S.com.lugar === 'rivendel' && S.com.avance <= 5) ? true : undefined),
  });
  def('entraRegionCom', '¿Un ejército de la Sombra puede entrar en la región de la Comunidad, que hoy no tiene ninguno, sin alejarse de su objetivo?', { dep: [...MAPA, 'lugarCom'], auto: (S) => { const l = W.entranEnCom(S); return l && !l.length ? false : undefined; } });
  def('comJuntoSombra', '¿La Comunidad está junto a un Asentamiento de la Sombra, sin ejércitos de la Sombra en su región ni en las vecinas?', { dep: ['sombra', 'asentamientos', 'lugarCom'] });

  // --- Reclutar ---
  def('reclutaExpone', '¿Reclutando se puede lograr que un objetivo quede expuesto?', { ayuda: H.expuesto.ayuda });
  def('reclutaEjercito', '¿Se puede reclutar en una región que ya tenga un ejército de la Sombra?');

  def('voluntad', '¿Te queda algún dado de Voluntad del Oeste?', { dep: ['dadosPL'], auto: (S) => (S.pl.quedan === 0 ? false : S.pl.voluntad === null ? undefined : S.pl.voluntad > 0) });

  // --- Condiciones de cartas. Se pregunta por la situación, sin nombrar la carta ---
  const asediados = (S) => Object.keys(S.asent).filter((k) => W.ASENTAMIENTOS[k].bando === 'PL' && S.asent[k].dueno === 'PL' && S.asent[k].asedio);
  const alguno = (S) => (asediados(S).length ? undefined : []);
  def('brujoAsedia', '¿El Rey Brujo está asediando un Baluarte con un ejército que vale igual o más que el defensor? ¿Cuál?', { tipo: 'obj', auto: alguno, opciones: asediados });
  def('isengardAsedia', '¿Qué Baluartes están asediados por un ejército con unidades de Isengard que vale igual o más que el defensor?', { tipo: 'obj', auto: alguno, opciones: asediados });
  def('nazgulJuntoPL', '¿Hay un ejército de la Sombra con Nazgûl junto a un ejército tuyo, o en su misma región?', { auto: (S) => (S.nazgul ? undefined : false) });
  def('desembarco', '¿El ejército de Umbar podría vencer (o entrar sin pelear) en alguna región costera de Gondor?', { ayuda: 'Costeras: Anfalas, Dol Amroth, Lamedon y Pelargir. Tiene que valer igual o más que el defensor.' });
  def('fusionLejos', '¿Algún ejército de la Sombra podría moverse hasta dos regiones para unirse a otro y formar un ejército móvil o de mayor valor?', { ayuda: W.MOVIL });
  def('comEnNacion', '¿En qué Naciones están la Comunidad o algún Compañero?', {
    tipo: 'nac', dep: ['libres', 'lugarCom', 'politica'], ayuda: 'Solo cuentan Naciones que todavía no están En Guerra.',
    opciones: (S) => Object.keys(W.NACIONES).filter((n) => W.NACIONES[n].bando === 'PL' && !W.enGuerra(S, n)),
    auto: (S) => (H.comEnNacion.opciones(S).length ? undefined : []),
  });

  // Órdenes que el jugador marcó como imposibles: "no:<orden>"
  def('no', '', { dep: [...MAPA, 'lugarCom'] });

  // --- Batalla (se guardan en S.batalla y se borran en cada ronda) ---
  def('bValorMenor', '¿El ejército de la Sombra vale lo mismo o menos que el tuyo y tiene menos de 8 unidades?', { batalla: true });
  def('bAgresivo', 'Si la batalla sigue, ¿el ejército de la Sombra vale igual o más que el tuyo?', { batalla: true });
  def('bElite', '¿Queda una unidad de Élite de la Sombra para reducir a Regular y seguir el asedio?', { batalla: true });
  def('bAvance', '¿Avanzar acerca al ejército a su objetivo más cercano, o elimina una amenaza?', { batalla: true });
  def('bNazgul', '¿Cuánto Liderazgo de Nazgûl tiene el ejército de la Sombra?', { batalla: true, fijo: true, tipo: 'num', opciones: () => [0, 1, 2], ayuda: 'Cada Nazgûl suma 1 y el Rey Brujo 2. Si hay 2 o más, elegí 2.', auto: (S) => (S.nazgul || S.serv.brujo === 'juego' ? undefined : 0) });
  def('bCompanero', '¿Hay algún Compañero en tu ejército?', { batalla: true, fijo: true });
  def('bMoria', '¿El ejército que defiende está a dos regiones o menos de Moria?', { batalla: true, fijo: true });
  def('bComunidad', '¿El ejército que defiende está en la región de la Comunidad?', { batalla: true, fijo: true });
  def('bIsengard', '¿Hay unidades de Isengard en la batalla, y el defensor está en un Baluarte?', { batalla: true });
  def('bElites', '¿Hay alguna Élite de la Sombra en la batalla?', { batalla: true });
  def('bMumakil', '¿Hay alguna Élite de los Hombres del Sur y del Este en la batalla?', { batalla: true });
  def('bSigue', '¿Seguís atacando?', { batalla: true });
  def('bCartaPL', '¿Jugaste una carta de Combate en esta ronda?', { batalla: true, ayuda: 'Elegila y mostrala antes que Queller.' });
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
