// Las 48 cartas de Evento de la Sombra. El id sale de la hoja del mod (img/cartas/<id>.webp); num es el impreso.
//   simbolo: C Personaje, A Ejército, M Alistar   ini: Iniciativa de Combate
//   descubierta: exige "Comunidad descubierta"
//   loseta: agrega o hace robar una loseta de Búsqueda     caza: lo anterior, o puede sumar Corrupción
//   cond(x): si se puede jugar y sirve de algo. Puede devolver un objeto con datos para la orden
//   texto: instrucciones propias, no el texto impreso
(function (W) {
  const J = (S, s) => S.serv[s] === 'juego', G = (S, n) => W.enGuerra(S, n);
  const todas = (S) => ['isengard', 'sauron', 'sureste'].every((n) => G(S, n));
  const avanzo = (x) => !W.enMordor(x.S) && x.S.com.avance >= 1;
  const lejosDeAsent = (x) => W.enMordor(x.S) || !W.enAsentPL(x.S);
  const enMapa = (x) => !W.enMordor(x.S);
  const nazgulACom = (x) => x.S.nazgul > 0 && enMapa(x) && (W.nazgulPuedeIrACom(x.S) || x.q('nazgulCom'));
  const LOS = 'Robá una loseta de Búsqueda. Si muestra un Ojo o es una Especial de la Comunidad, descartala sin efecto. Si no, resolvela como una Búsqueda con éxito.';
  const NAZ = 'Mové Nazgûl con las prioridades de siempre: uno con la Comunidad, y el resto a los ejércitos que cumplan primero (amenaza que asedia, le falta Liderazgo, Rey Brujo, móvil, mayor valor).';
  const DONDE = 'Elegí la región con ejército que cumpla primero: está asediando, es móvil, pasaría a ser móvil, tiene a Saruman, mayor valor.';
  const ELREG = 'Élites si hay; si no, Regulares.';
  const loseta = (n) => ({ loseta: true, caza: true, texto: [`Separá la loseta especial «${n}»: entra en la Reserva de Búsqueda cuando la Comunidad esté en Mordor. Si ya está, agregala ahora.`] });

  // --- Efectos de Combate, compartidos por varias cartas ---
  const lid = (n) => (x) => x.q('bNazgul') >= n;
  const K = {
    hedor:    { n: 'Hedor Repelente', cond: lid(1), texto: 'Si el Liderazgo de los Nazgûl iguala o supera al tuyo, no repetís tirada por Líder.' },
    miedo:    { n: 'Miedo y Desesperación', cond: lid(1), texto: 'Antes de tirar, la Sombra renuncia a Liderazgo de los Nazgûl: tirás un dado de Combate menos por punto, mínimo uno. Renunciá a todo lo que te quite dados.' },
    palabras: { n: 'Palabras de Poder', cond: (x) => x.q('bNazgul') >= 1 && x.q('bCompanero'), texto: 'Se anulan el Liderazgo y las habilidades de un Compañero tuyo esta ronda: el de mayor Liderazgo.' },
    durin:    { n: 'El Daño de Durin', cond: (x) => x.q('bMoria'), texto: 'Antes de la tirada, la Sombra ataca con tres dados extra: impacta con 4+ y las bajas se retiran ya.' },
    crueles:  { n: 'Crueles como la Muerte', cond: lid(2), texto: 'La Sombra resta 2 a su Liderazgo de Nazgûl y suma 1 a todos los dados de Combate.' },
    terribles:{ n: 'Son Terribles', cond: lid(1), texto: 'La Sombra resta 1 a su Liderazgo de Nazgûl y suma 1 a los dados de la Repetición por Líder.' },
    halito:   { n: 'Hálito Negro', cond: lid(1), texto: 'Si la Repetición por Líder de la Sombra impacta, elimina además a un Líder tuyo; o a un Compañero, si los impactos igualan su Nivel (se elige el Compañero si alcanza).' },
    senor:    { n: 'Uno para el Señor Oscuro', cond: (x) => x.q('bComunidad'), texto: 'La Sombra suma 1 a los dados de Combate y de Repetición por Líder.' },
    brujeria: { n: 'Brujería de Orthanc', cond: (x) => x.S.batalla.lugar !== 'campo' && x.q('bIsengard'), texto: 'La Sombra suma 1 a los dados de Combate.' },
    matar:    { n: 'Venimos a Matar', cond: (x) => x.q('bElites'), texto: 'Después de las bajas, la Sombra ataca de nuevo solo con sus Élites (hasta cinco dados): impacta con 5+.' },
    enconada: { n: 'Lucha Enconada', texto: 'Los dos ejércitos suman 2 a todos los dados de Combate y de Repetición.' },
    hueste:   { n: 'Gran Hueste', texto: 'Después de las bajas, si la Sombra tiene al menos el doble de unidades que vos, causa un impacto automático.' },
    asalto:   { n: 'Asalto Implacable', texto: 'Antes de tirar, la Sombra puede recibir hasta dos impactos para sumar 1 a sus dados de Combate por cada uno. Hacelo solo si después sigue valiendo igual o más que vos.' },
    embestida:{ n: 'Embestida', texto: 'Después de las bajas, la Sombra puede recibir hasta cuatro impactos y tirar un dado por cada uno: impacta con 4+. Hacelo solo si después sigue valiendo igual o más que vos.' },
    desesp:   { n: 'Batalla Desesperada', texto: 'Los dos ejércitos suman 1 a todos los dados de Combate y de Repetición.' },
    mumakil:  { n: 'Mûmakil', cond: (x) => x.q('bMumakil'), texto: 'La Sombra suma 1 a los dados de Combate. Si termina la ronda con más impactos que vos, causa uno más.' },
    nube:     { n: 'Nube de Murciélagos', cancela: true, texto: 'Anula tu carta de Combate. Si no jugaste ninguna, la Sombra suma 1 a los dados de la Repetición por Líder.' },
  };
  const asedio3 = (x, k) => { const o = x.q(k); return o.length ? { ataca: true, objetivo: W.elegirObjetivo(x.S, o), rondas: 3 } : null; };
  const recluta = (n) => (S) => { S.nazgul = Math.min(8, S.nazgul + n); };

  const C = {
    P00: { num: 22, n: 'Lengua de Serpiente', ini: 3, c: 'hedor', enMesa: true, cond: (x) => J(x.S, 'saruman') && !x.S.nac.rohan.activa,
      texto: ['Queda sobre la mesa. Rohan solo se activa por la habilidad de un Compañero, si declarás la Comunidad en Edoras o el Abismo de Helm, o si los atacan.', 'Se descarta cuando Rohan se active o Saruman sea eliminado (lo hace la app).'] },
    P01: { num: 20, n: 'Grond, Martillo Infernal', ini: 3, c: 'miedo', cond: (x) => J(x.S, 'brujo') && asedio3(x, 'brujoAsedia'),
      texto: ['El ejército del Rey Brujo asalta el Baluarte que asedia, durante tres rondas.', 'En la primera ronda no podés usar carta de Combate, salvo que haya un Compañero en la batalla.'] },
    P02: { num: 23, n: 'Los Espectros del Anillo Están Fuera', ini: 1, c: 'palabras', puedeAtacar: true, cond: (x) => x.S.nazgul > 0 || J(x.S, 'brujo'),
      texto: [NAZ, 'Después mové hasta dos ejércitos que tengan Nazgûl, o atacá con uno, siempre hacia sus objetivos y solo si es móvil.'] },
    P03: { num: 17, n: 'El Balrog de Moria', ini: 2, c: 'durin', enMesa: true, loseta: true, caza: true, cond: enMapa,
      texto: ['Queda sobre la mesa. Si la Comunidad, declarada o Descubierta, entra en Moria, sale o la cruza, se descarta y robás una loseta de Búsqueda extra. También puede usarse como carta de Combate.'] },
    P04: { num: 21, n: 'La Palantír de Orthanc', ini: 3, c: 'crueles', enMesa: true, cond: (x) => J(x.S, 'saruman'),
      texto: ['Queda sobre la mesa. Cada vez que la Sombra juegue una carta con un dado de Evento, roba otra (lo hace la app).', 'Podés descartarla con una Voluntad del Oeste, o con un dado cualquiera y un Anillo Élfico.'] },
    P05: { num: 13, n: 'La Atracción del Anillo', ini: 4, c: 'terribles', descubierta: true, caza: true, cond: (x) => !x.S.com.oculta,
      texto: ['Sacá al azar una ficha de Compañero de la Comunidad. Elegí: sumás Corrupción igual a su Nivel, o lo eliminás.', 'Si Gollum es el Guía, sumá 1 de Corrupción en vez de eso.'] },
    P06: { num: 10, n: 'Clima Cruel', ini: 3, c: 'crueles', cond: avanzo, texto: ['Mové la figura de la Comunidad a una región adyacente: la que más la aleje de Mordor. Si empatan, la más cercana a un ejército de la Sombra.'] },
    P07: { num: 12, n: 'Herida de Morgul', ini: 6, c: 'halito', descubierta: true, caza: true, cond: (x) => !x.S.com.oculta,
      texto: ['Suma 2 de Corrupción si tenías 3 o menos; si no, 1. La app ya lo sumó.'], hacer: (S) => W.corrupcion(S, S.com.corrupcion <= 3 ? 2 : 1) },
    P08: { num: 9, n: 'La Búsqueda de los Nazgûl', ini: 3, c: 'hedor', cond: (x) => avanzo(x) && x.S.com.oculta && nazgulACom(x),
      texto: [NAZ, 'Con un Nazgûl en su región, la Comunidad queda Descubierta: mové su figura según el Avance y marcalo.'] },
    P09: { num: 11, n: '¡El Ataque de los Nazgûl!', ini: 6, c: 'halito', cond: (x) => avanzo(x) && nazgulACom(x),
      texto: [NAZ, 'Con un Nazgûl en su región, hacé una tirada de Búsqueda como si hubieras movido la Comunidad.', 'Si no hay dados en la Casilla de Búsqueda, descartá en cambio una carta de Personaje tuya de la mesa, si tenés.'] },
    P10: { num: 14, n: 'La Disolución de la Comunidad', ini: 3, c: 'miedo', descubierta: true, loseta: true, caza: true, cond: (x) => !x.S.com.oculta,
      texto: ['Robá una loseta de Búsqueda. Si muestra un Ojo o es una Especial de la Comunidad, descartala sin efecto.', 'Si no, separá tantos Compañeros como su número, en la región de la Comunidad. Ignorá los íconos de Descubrir y Parada.', 'Si Gollum es el Guía, sumá 1 de Corrupción en vez de eso.'] },
    P11: { num: 5, n: 'Patrulla de Orcos', ini: 3, c: 'crueles', loseta: true, caza: true, cond: lejosDeAsent, texto: [LOS] },
    P12: { num: 3, n: 'Y Seguían Trotando y Trotando', ini: 3, c: 'senor', ...loseta('Y Seguían Trotando y Trotando') },
    P13: { num: 8, n: 'Los Cirios de los Cadáveres', ini: 3, c: 'miedo', caza: true, cond: lejosDeAsent, texto: ['Tirá tres dados y sumá 1 de Corrupción por cada 4 o más.', 'Si Gollum es el Guía, solo por cada 6.'] },
    P14: { num: 24, n: 'El Capitán Negro Dirige', ini: 3, c: 'hedor', puedeAtacar: true, cond: (x) => J(x.S, 'brujo') && { recluta: x.S.nazgul < 6 },
      texto: (S, d) => [d.recluta ? 'Reclutá dos Nazgûl en la región del Rey Brujo.' : NAZ, 'Después el ejército del Rey Brujo mueve o ataca hacia su objetivo, si es móvil.'], hacer: (S, d) => { if (d.recluta) recluta(2)(S); } },
    P15: { num: 16, n: 'Bandadas de Crebain', ini: 4, c: 'terribles', enMesa: true, cond: enMapa,
      texto: ['Queda sobre la mesa. En la próxima tirada de Búsqueda se descarta para sumar 1 a todos los dados, repeticiones incluidas.', 'También se descarta si declarás la Comunidad en una Ciudad o Baluarte tuyo.'] },
    P16: { num: 6, n: 'El Daño de Isildur', ini: 3, c: 'crueles', loseta: true, caza: true, cond: lejosDeAsent, texto: [LOS, 'El Daño de Búsqueda no se puede reducir de ninguna manera antes de usar el Anillo.'] },
    P17: { num: 19, n: 'Terribles Encantamientos', ini: 3, c: 'brujeria', cond: (x) => x.S.nazgul > 0 && x.q('nazgulJuntoPL'),
      texto: ['Con un ejército que tenga Nazgûl, junto a uno tuyo o en su misma región: tirá un dado por Nazgûl, hasta 5. Cada 5 o más es un impacto contra tu ejército.', 'Elegí el ejército con más Nazgûl; si empatan, el que ataque a un objetivo.'] },
    P18: { num: 15, n: 'Agotados por el Dolor y el Esfuerzo', ini: 1, c: 'palabras', enMesa: true, cond: (x) => x.S.com.companeros.length > 0,
      texto: ['Queda sobre la mesa. Si un Compañero de la Comunidad es baja, descartás además una carta de Personaje tuya: primero una de la mesa; si no, una al azar de la mano.', 'Se descarta si declarás la Comunidad en una Ciudad o Baluarte tuyo.'] },
    P19: { num: 1, n: 'El Antro de Ella-Laraña', ini: 3, c: 'senor', ...loseta('El Antro de Ella-Laraña') },
    P20: { num: 7, n: 'La Cosa Inmunda de las Profundidades', ini: 4, c: 'terribles', loseta: true, caza: true, cond: lejosDeAsent, texto: [LOS, 'Si hay daño, tenés que reducirlo eliminando un Compañero al azar (si queda alguno) antes de usar el Anillo.'] },
    P21: { num: 18, n: 'El Ojo Sin Párpado', ini: 1, c: 'palabras',
      cond: (x) => { const libres = W.sinUsar(x.S).length - 1; if (libres < 1 || !x.S.pl.quedan) return null; const n = Math.min(3, libres, W.dadosDeCaza(x)); return n > 0 ? { ojos: n } : null; },
      texto: (S, d) => [`La Sombra pasa ${d.ojos} dado${d.ojos > 1 ? 's' : ''} sin usar a la Casilla de Búsqueda. La app ya lo marcó: poné ${d.ojos > 1 ? 'esos dados' : 'ese dado'} en el tablero.`],
      hacer: (S, d) => W.pasarAOjos(S, d.ojos) },
    P22: { num: 2, n: '¡El Anillo es Mío!', ini: 3, c: 'senor', ...loseta('¡El Anillo es Mío!') },
    P23: { num: 4, n: '¡Dáselo a Nosotros!', ini: 3, c: 'senor', ...loseta('¡Dáselo a Nosotros!') },

    E00: { num: 13, n: 'Semi-orcos y Hombres-bestiales', s: 'A', ini: 7, c: 'matar', cond: (x) => G(x.S, 'isengard'), texto: ['Reclutá una unidad de Isengard donde haya un ejército de la Sombra. ' + ELREG, DONDE] },
    E01: { num: 10, n: 'Corsarios de Umbar', s: 'A', ini: 3, c: 'enconada', puedeAtacar: true, noCesa: true, cond: (x) => G(x.S, 'sureste') && x.S.asent.umbar.dueno === 'S' && x.q('desembarco'),
      texto: ['Mové el ejército de Umbar a la región costera de Gondor donde conquiste algo o venza con más ventaja.', 'Si hay un ejército tuyo, empieza una batalla y la Sombra no puede cesar el ataque, salvo que ya estuvieras asediado.'] },
    E02: { num: 17, n: 'Muchos Reyes al Servicio de Mordor', s: 'M', ini: 7, c: 'hueste', texto: ['Reclutá dos Regulares de los Hombres del Sur y del Este en cada uno de tres de sus Asentamientos.', 'Prioridad: los que tengan un ejército; después, los más cercanos a un objetivo.'] },
    E03: { num: 11, n: 'La Furia de los Dunlendinos', s: 'M', ini: 3, c: 'asalto', cond: (x) => G(x.S, 'isengard'),
      texto: ['Reclutá dos Regulares de Isengard en una región libre junto a las Tierras Brunas del Norte o del Sur: la que deje expuesto un objetivo o, si no, la más cercana a uno.', 'Llevá ahí hasta cuatro unidades de Isengard desde las Tierras Brunas.'] },
    E04: { num: 2, n: 'Los Combatientes Uruk-hai', s: 'A', ini: 7, c: 'embestida', cond: (x) => J(x.S, 'saruman') && asedio3(x, 'isengardAsedia'),
      texto: ['El ejército con unidades de Isengard asalta el Baluarte que asedia, durante tres rondas.', 'En la primera ronda no podés usar carta de Combate, salvo que haya un Compañero en la batalla.'] },
    E05: { num: 1, n: 'Retorno a Valinor', s: 'A', ini: 3, c: 'enconada',
      cond: (x) => { const e = Object.keys(x.S.asent).filter((k) => W.ASENTAMIENTOS[k].nac === 'elfos'); return e.some((k) => x.S.asent[k].dueno === 'S') && e.some((k) => x.S.asent[k].dueno === 'PL' && !x.S.asent[k].asedio); },
      texto: ['Por cada Baluarte élfico sin asediar, tirá un dado por unidad élfica en su región, hasta 5. Cada 6 es un impacto contra ese ejército.'] },
    E06: { num: 22, n: 'El Despertar de los Monstruos', s: 'M', ini: 3, c: 'desesp', texto: ['Reclutá un Regular de Sauron en Angmar, otro en las Landas de Etten y otro en las Colinas del Viento, y una Élite de Sauron en el Bosque de los Trolls.'] },
    E07: { num: 6, n: 'El Cuervo que Anuncia Tempestades', s: 'M', ini: 7, c: 'hueste', cond: (x) => { const n = x.q('comEnNacion'); return n.length ? { nacion: [...n].sort((a, b) => x.S.nac[a].paso - x.S.nac[b].paso || W.clave(x.S, a) - W.clave(x.S, b))[0] } : null; },
      texto: (S, d) => [`Atrasá un paso a ${W.NACIONES[d.nacion].n} en la Política (la app ya lo marcó).`, 'Eliminá un Líder o una unidad de esa Nación, a tu elección.'], hacer: (S, d) => W.retrasarNacion(S, d.nacion) },
    E08: { num: 3, n: 'La Locura de Denethor', s: 'A', ini: 3, c: 'brujeria', enMesa: true, cond: (x) => x.S.asent.minastirith.dueno === 'PL' && x.S.asent.minastirith.asedio,
      texto: ['Eliminá un Líder tuyo en Minas Tirith.', 'Queda sobre la mesa: no podés usar cartas de Combate en batallas de Minas Tirith. Podés descartarla con una Voluntad del Oeste, o con cualquier dado si Gandalf o Aragorn están ahí.'] },
    E09: { num: 24, n: 'Los Fosos de Mordor', s: 'M', ini: 3, c: 'desesp', cond: (x) => G(x.S, 'sauron'), texto: ['Reclutá dos Regulares de Sauron en cada uno de tres Baluartes de Sauron.', 'Prioridad: los amenazados, los que tengan un ejército, los más cercanos a un objetivo.'] },
    E10: { num: 8, n: 'La Sombra se Alarga', s: 'A', ini: 4, c: 'mumakil', cond: (x) => x.q('fusionLejos'),
      texto: ['Mové dos ejércitos de la Sombra hasta dos regiones cada uno, hasta una región con otro ejército que no esté asediado, para formar ejércitos móviles o de mayor valor.', 'No pueden dejar ni sumar unidades en el camino.'] },
    E11: { num: 4, n: 'Al Día Siguiente no Amaneció', s: 'A', ini: 3, c: 'asalto', cond: (x) => todas(x.S) && x.q('voluntad') && { voluntad: true },
      texto: ['Descartá todos tus dados sin usar con Voluntad del Oeste.'], hacer: (S, d) => W.perderVoluntad(S, d.cuantos) },
    E12: { num: 12, n: 'El Retorno del Rey Brujo', s: 'M', ini: 0, c: 'nube', cond: (x) => J(x.S, 'brujo') && x.S.asent.angmar.dueno === 'S', texto: ['Llevá al Rey Brujo a Angmar y reclutá ahí dos Regulares y una Élite de Sauron.'] },
    E13: { num: 7, n: 'Las Sombras se Reúnen', s: 'A', ini: 4, c: 'mumakil', cond: (x) => x.q('fusionLejos'), texto: ['Mové un ejército de la Sombra hasta tres regiones, hasta una región con otro ejército que no esté asediado, para formar un ejército móvil o de mayor valor.', 'No puede dejar ni sumar unidades en el camino.'] },
    E14: { num: 20, n: 'Los Orcos se Multiplican de Nuevo', s: 'M', ini: 7, c: 'embestida', cond: (x) => ['dolguldur', 'gundabad'].some((k) => x.S.asent[k].dueno === 'S'), texto: ['Reclutá tres Regulares de Sauron en Dol Guldur y tres en Monte Gundabad.'] },
    E15: { num: 9, n: 'La Sombra se Mueve', s: 'A', ini: 0, c: 'nube', cond: (x) => todas(x.S), texto: ['Mové hasta cuatro ejércitos distintos de la Sombra, una región cada uno: primero los móviles hacia su objetivo; después, los que puedan unirse.'] },
    E16: { num: 14, n: 'Olog-hai', s: 'A', ini: 7, c: 'matar', cond: (x) => G(x.S, 'sauron'), texto: ['Reclutá una unidad de Sauron donde haya un ejército de la Sombra. ' + ELREG, DONDE] },
    E17: { num: 16, n: 'Un Nuevo Poder está Apareciendo', s: 'M', ini: 7, c: 'hueste', cond: (x) => J(x.S, 'saruman'), texto: ['Reclutá dos Regulares de Isengard en las Tierras Brunas del Norte, dos en las del Sur y dos unidades en Orthanc. ' + ELREG] },
    E18: { num: 19, n: 'Sombras en las Montañas Nubladas', s: 'M', ini: 7, c: 'embestida', texto: ['Reclutá dos unidades de Sauron y un Nazgûl en Moria o en Monte Gram: donde se forme el mejor ejército para un objetivo cercano. ' + ELREG], hacer: recluta(1) },
    E19: { num: 15, n: 'Trolls de las Colinas', s: 'A', ini: 7, c: 'matar', cond: (x) => G(x.S, 'sauron'), texto: ['Cambiá dos Regulares de Sauron por dos Élites, en cualquier lugar.', DONDE] },
    E20: { num: 5, n: 'Amenazas y Promesas', s: 'M', ini: 3, c: 'brujeria', enMesa: true, cond: (x) => Object.keys(W.NACIONES).some((n) => W.NACIONES[n].bando === 'PL' && !x.S.nac[n].activa && x.S.nac[n].paso > 1),
      texto: ['Queda sobre la mesa. No podés avanzar una Nación pasiva con un dado de Alistar.', 'Se descarta cuando una Nación tuya avance por un ataque o por la habilidad de un Compañero.'] },
    E21: { num: 18, n: 'El Rey es Descubierto', s: 'M', ini: 3, c: 'asalto', cond: (x) => x.S.pl.aragorn && x.S.asent.minasmorgul.dueno === 'S', texto: ['Reclutá cinco Regulares de Sauron y un Nazgûl en Minas Morgul.'], hacer: recluta(1) },
    E22: { num: 21, n: 'Horda del Este', s: 'M', ini: 3, c: 'enconada', cond: (x) => G(x.S, 'sureste'), texto: ['Reclutá cinco Regulares de los Hombres del Sur y del Este en una región libre de su Nación junto al borde este del mapa: donde haya un ejército o, si no, la más cercana a un objetivo.'] },
    E23: { num: 23, n: 'Una Guerra Largamente Premeditada', s: 'M', ini: 3, c: 'desesp', cond: (x) => todas(x.S), texto: ['Reclutá cinco Regulares de los Hombres del Sur y del Este en Gorgoroth y cinco de Sauron en Nurn.'] },
  };
  W.CARTAS = {};
  for (const id in C) { const { c, s, ...o } = C[id]; W.CARTAS[id] = { ...o, mazo: id[0], simbolo: s || 'C', combate: { ...K[c], durin: c === 'durin' } }; }
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
