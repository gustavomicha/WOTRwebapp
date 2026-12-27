// Datos fijos del juego básico (2ª edición). Nombres: reglamento de Devir.
(function (W) {
  W.NACIONES = {
    elfos:    { n: 'Elfos',    bando: 'PL', paso: 3, activa: true },
    enanos:   { n: 'Enanos',   bando: 'PL', paso: 3, activa: false },
    norte:    { n: 'El Norte', bando: 'PL', paso: 3, activa: false },
    rohan:    { n: 'Rohan',    bando: 'PL', paso: 3, activa: false },
    gondor:   { n: 'Gondor',   bando: 'PL', paso: 2, activa: false },
    isengard: { n: 'Isengard', bando: 'S',  paso: 1, activa: true },
    sauron:   { n: 'Sauron',   bando: 'S',  paso: 1, activa: true },
    sureste:  { n: 'Hombres del Sur y del Este', bando: 'S', paso: 2, activa: true },
  }; // paso = casillas que faltan para "En Guerra" (0)

  const b = (n, nac, bando) => ({ n, nac, bando, tipo: 'baluarte', pv: 2 });
  const c = (n, nac, bando) => ({ n, nac, bando, tipo: 'ciudad', pv: 1 });
  W.ASENTAMIENTOS = {
    rivendel:     b('Rivendel', 'elfos', 'PL'),
    lorien:       b('Lórien', 'elfos', 'PL'),
    bosque:       b('Reino del Bosque', 'elfos', 'PL'),
    puertos:      b('Puertos Grises', 'elfos', 'PL'),
    erebor:       b('Erebor', 'enanos', 'PL'),
    helm:         b('Abismo de Helm', 'rohan', 'PL'),
    minastirith:  b('Minas Tirith', 'gondor', 'PL'),
    dolamroth:    b('Dol Amroth', 'gondor', 'PL'),
    valle:        c('Valle', 'norte', 'PL'),
    comarca:      c('La Comarca', 'norte', 'PL'),
    edoras:       c('Edoras', 'rohan', 'PL'),
    pelargir:     c('Pelargir', 'gondor', 'PL'),
    orthanc:      b('Orthanc', 'isengard', 'S'),
    moria:        b('Moria', 'sauron', 'S'),
    dolguldur:    b('Dol Guldur', 'sauron', 'S'),
    gundabad:     b('Monte Gundabad', 'sauron', 'S'),
    baraddur:     b('Barad-dûr', 'sauron', 'S'),
    morannon:     b('Morannon', 'sauron', 'S'),
    minasmorgul:  b('Minas Morgul', 'sauron', 'S'),
    umbar:        b('Umbar', 'sureste', 'S'),
    angmar:       c('Angmar', 'sauron', 'S'),
    lejanoharad:  c('Lejano Harad', 'sureste', 'S'),
  };

  // Villas: no dan puntos, pero son Asentamientos.
  const v = (n, nac, bando) => ({ n, nac, bando });
  W.VILLAS = {
    eredluin: v('Ered Luin', 'enanos', 'PL'), colinashierro: v('Colinas de Hierro', 'enanos', 'PL'),
    bree: v('Bree', 'norte', 'PL'), carroca: v('La Carroca', 'norte', 'PL'),
    oestemnet: v('Oestemnet', 'rohan', 'PL'), folde: v('Folde', 'rohan', 'PL'),
    lamedon: v('Lamedon', 'gondor', 'PL'), lossarnach: v('Lossarnach', 'gondor', 'PL'),
    tbnorte: v('Tierras Brunas del Norte', 'isengard', 'S'), tbsur: v('Tierras Brunas del Sur', 'isengard', 'S'),
    nurn: v('Nurn', 'sauron', 'S'), cercanoharad: v('Cercano Harad', 'sureste', 'S'),
    rhunnorte: v('Rhûn del Norte', 'sureste', 'S'), rhunsur: v('Rhûn del Sur', 'sureste', 'S'),
  };
  // Resto de las regiones, con los nombres del tablero en castellano. nac: dentro de esas fronteras.
  const r = (n, nac = null) => ({ n, nac });
  W.REGIONES = {
    eredluinnorte: r('Ered Luin del Norte', 'enanos'), forlindon: r('Forlindon'), harlindon: r('Harlindon'), colinastorre: r('Colinas de la Torre'),
    eredluinsur: r('Ered Luin del Sur'), evendim: r('Evendim'), arnor: r('Arnor'), quebradasnorte: r('Quebradas del Norte', 'norte'), gamos: r('Los Gamos', 'norte'),
    bosqueviejo: r('Bosque Viejo'), cardolan: r('Cardolan'), minhiriath: r('Minhiriath'), tharbad: r('Tharbad'), landasetten: r('Landas de Etten'),
    colinasviento: r('Colinas del Viento'), quebradassur: r('Quebradas del Sur'), bosquetrolls: r('Bosque de los Trolls'), vadosbruinen: r('Vados del Bruinen'),
    pasoalto: r('Paso Alto'), acebeda: r('Acebeda'), montegram: r('Monte Gram', 'sauron'), nidoaguilas: r('Nido de Águilas'), puertatrasgos: r('Puerta de los Trasgos'),
    antiguovado: r('Antiguo Vado'), camposgladios: r('Campos Gladios'), vallesombrio: r('Valle Sombrío'), rhosgobel: r('Rhosgobel', 'norte'),
    bnseptentrional: r('Bosque Negro Septentrional'), bnoccidental: r('Bosque Negro Occidental'), bnoriental: r('Bosque Negro Oriental'), bnmeridional: r('Bosque Negro Meridional', 'sauron'),
    brezal: r('Brezal Marchito'), viejocamino: r('Viejo Camino del Bosque', 'norte'), estrechos: r('Estrechos del Bosque'), vsanduin: r('Valle Septentrional del Anduin'), vmanduin: r('Valle Meridional del Anduin'),
    parth: r('Parth Celebrant'), fangorn: r('Fangorn'), estemnet: r('Estemnet', 'rohan'), vadosisen: r('Vados del Isen', 'rohan'), quebradarohan: r('Quebrada de Rohan', 'isengard'),
    enedwaith: r('Enedwaith'), druwaith: r('Drúwaith Iaur'), andrast: r('Andrast'), anfalas: r('Anfalas', 'gondor'), erech: r('Erech', 'gondor'), druadan: r('Bosque de Drúadan', 'gondor'), osgiliath: r('Osgiliath'),
    ithiliennorte: r('Ithilien del Norte'), ithiliensur: r('Ithilien del Sur'), harondoroeste: r('Harondor del Oeste'), harondoreste: r('Harondor del Este'),
    cienaga: r('Ciénaga de los Muertos'), emynocc: r('Emyn Muil Occidentales'), emynori: r('Emyn Muil Orientales'), dagorlad: r('Dagorlad'), ceniza: r('Montañas de Ceniza'),
    pardasocc: r('Tierras Pardas Occidentales'), pardasori: r('Tierras Pardas Orientales'), nadie: r('Tierras de Nadie'), rhovseptentrional: r('Rhovanion Septentrional'), rhovmeridional: r('Rhovanion Meridional'),
    vallecarnen: r('Valle del Carnen'), vallecelduin: r('Valle del Celduin'), dorwseptentrional: r('Dorwinion Septentrional'), dorwmeridional: r('Dorwinion Meridional'),
    rhuneste: r('Rhûn del Este', 'sureste'), khand: r('Khand', 'sureste'), gorgoroth: r('Gorgoroth', 'sauron'),
  };
  W.region = (id) => W.ASENTAMIENTOS[id] || W.VILLAS[id] || W.REGIONES[id] || null;

  // Caras del Dado de Acción de la Sombra, en el orden de la tabla d6 (1..6).
  W.CARAS = ['O', 'C', 'E', 'M', 'H', 'A'];
  W.CARA_N = { O: 'Ojo', C: 'Personaje', E: 'Evento', M: 'Alistar', H: 'Alistar/Ejército', A: 'Ejército' };
  W.COMPANEROS = {
    gandalf: 'Gandalf el Gris', trancos: 'Trancos', boromir: 'Boromir', legolas: 'Legolas',
    gimli: 'Gimli', merry: 'Meriadoc', pippin: 'Peregrin',
  };
  W.SERVIDORES = { saruman: 'Saruman', brujo: 'el Rey Brujo', boca: 'Boca de Sauron' };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
