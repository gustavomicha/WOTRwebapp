// Fronteras del tablero (las negras gruesas no se cruzan y no figuran) y objetivo desde cada región.
(function (W) {
  // Cada frontera está una sola vez: región: vecinas que todavía no aparecieron.
  const F = {
    eredluinnorte: 'eredluin evendim', eredluin: 'evendim colinastorre puertos', forlindon: 'puertos', puertos: 'colinastorre harlindon', harlindon: 'eredluinsur',
    colinastorre: 'evendim comarca eredluinsur', evendim: 'comarca arnor quebradasnorte gamos', arnor: 'angmar landasetten quebradasnorte', angmar: 'montegram landasetten',
    montegram: 'gundabad landasetten', gundabad: 'nidoaguilas', landasetten: 'bosquetrolls colinasviento quebradasnorte', quebradasnorte: 'colinasviento bree gamos',
    bree: 'gamos colinasviento quebradassur', gamos: 'comarca quebradassur bosqueviejo cardolan', colinasviento: 'bosquetrolls quebradassur',
    quebradassur: 'bosquetrolls acebeda cardolan tbnorte', bosquetrolls: 'rivendel vadosbruinen acebeda', rivendel: 'vadosbruinen', vadosbruinen: 'acebeda pasoalto',
    pasoalto: 'puertatrasgos', puertatrasgos: 'antiguovado', acebeda: 'moria tbnorte', moria: 'tbnorte vallesombrio', nidoaguilas: 'carroca antiguovado',
    antiguovado: 'carroca rhosgobel camposgladios', camposgladios: 'vallesombrio rhosgobel vsanduin', vallesombrio: 'lorien vsanduin vmanduin parth', lorien: 'parth',
    parth: 'vmanduin pardasocc estemnet fangorn', fangorn: 'estemnet oestemnet vadosisen', carroca: 'rhosgobel bnseptentrional bnoccidental viejocamino',
    rhosgobel: 'vsanduin viejocamino estrechos', vsanduin: 'vmanduin estrechos dolguldur', vmanduin: 'pardasocc dolguldur', dolguldur: 'pardasocc pardasori bnmeridional bnoriental estrechos',
    bnmeridional: 'bnoriental rhovseptentrional rhovmeridional pardasori', bnoriental: 'estrechos viejocamino rhovseptentrional', estrechos: 'viejocamino',
    viejocamino: 'bosque bnoccidental rhovseptentrional valle', bnoccidental: 'bnseptentrional bosque', bnseptentrional: 'brezal bosque', brezal: 'bosque erebor valle', bosque: 'valle',
    erebor: 'valle colinashierro', colinashierro: 'valle vallecarnen rhuneste', valle: 'vallecarnen rhovseptentrional', vallecarnen: 'rhuneste rhunnorte vallecelduin rhovseptentrional',
    vallecelduin: 'rhovseptentrional rhovmeridional dorwseptentrional rhunnorte', rhovseptentrional: 'rhovmeridional', rhovmeridional: 'dorwseptentrional dorwmeridional nadie pardasori',
    dorwseptentrional: 'dorwmeridional rhunnorte', dorwmeridional: 'nadie rhunsur ceniza', nadie: 'pardasori emynori dagorlad ceniza', pardasori: 'pardasocc emynori emynocc',
    pardasocc: 'emynocc estemnet', emynocc: 'emynori estemnet cienaga druadan', emynori: 'dagorlad cienaga ithiliennorte', cienaga: 'ithiliennorte druadan osgiliath',
    ithiliennorte: 'dagorlad osgiliath ithiliensur minasmorgul', dagorlad: 'ceniza morannon', ceniza: 'rhunsur', rhunsur: 'rhuneste', rhunnorte: 'rhuneste',
    morannon: 'gorgoroth', gorgoroth: 'baraddur minasmorgul nurn', minasmorgul: 'ithiliensur', osgiliath: 'druadan minastirith lossarnach pelargir ithiliensur harondoroeste',
    druadan: 'folde estemnet minastirith', minastirith: 'lossarnach', lossarnach: 'pelargir', pelargir: 'lamedon harondoroeste', lamedon: 'dolamroth erech', dolamroth: 'erech anfalas',
    erech: 'anfalas', anfalas: 'andrast', andrast: 'druwaith', druwaith: 'enedwaith quebradarohan vadosisen', enedwaith: 'minhiriath tharbad tbsur quebradarohan',
    quebradarohan: 'tbsur orthanc vadosisen', orthanc: 'vadosisen', tbsur: 'tbnorte tharbad', tbnorte: 'tharbad cardolan', tharbad: 'cardolan minhiriath',
    cardolan: 'bosqueviejo minhiriath eredluinsur', minhiriath: 'eredluinsur', eredluinsur: 'comarca bosqueviejo', bosqueviejo: 'comarca',
    vadosisen: 'oestemnet helm', helm: 'oestemnet', oestemnet: 'estemnet edoras folde', edoras: 'folde', folde: 'estemnet',
    umbar: 'cercanoharad harondoroeste', cercanoharad: 'harondoroeste harondoreste lejanoharad khand', lejanoharad: 'khand', harondoreste: 'harondoroeste ithiliensur', harondoroeste: 'ithiliensur',
  };
  const V = (W.VECINAS = {});
  for (const k of [...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS), ...Object.keys(W.REGIONES)]) V[k] = [];
  for (const [a, l] of Object.entries(F)) for (const z of l.split(' ')) { if (!V[a] || !V[z] || V[a].includes(z)) throw new Error(`Mapa: ${a}-${z}`); V[a].push(z); V[z].push(a); }

  // Valor de cada guarnición con el despliegue inicial, defendiendo su Asentamiento.
  const g = (reg, eli, lid, lugar) => W.valor({ reg, eli, lid, defiende: true, lugar });
  W.GUARNICION = {
    rivendel: g(0, 2, 1, 'baluarte'), lorien: g(1, 2, 1, 'baluarte'), bosque: g(1, 1, 1, 'baluarte'), puertos: g(1, 1, 1, 'baluarte'), erebor: g(1, 2, 1, 'baluarte'), helm: g(1, 0, 0, 'baluarte'),
    minastirith: g(3, 1, 1, 'baluarte'), dolamroth: g(3, 0, 0, 'baluarte'), valle: g(1, 0, 1, 'fortificado'), comarca: g(1, 0, 0, 'fortificado'), edoras: g(1, 1, 0, 'fortificado'), pelargir: g(1, 0, 0, 'fortificado'),
  };

  W.distancias = function (de) {
    const d = { [de]: 0 }, c = [de];
    for (const k of c) for (const v of V[k]) if (d[v] === undefined) { d[v] = d[k] + 1; c.push(v); }
    return d;
  };
  // Objetivo de un ejército de la Sombra que está en la región k. iguales: los que empatan aun después del desempate.
  W.objetivoDesde = function (S, k) {
    const d = W.distancias(k), l = W.objetivos(S).filter((o) => d[o] !== undefined);
    if (!l.length) return null;
    const n = Math.min(...l.map((o) => d[o])), val = (o) => W.GUARNICION[o] ?? 99;
    const cerca = l.filter((o) => d[o] === n).sort((a, z) => W.rango(S, a) - W.rango(S, z) || val(a) - val(z));
    const o = cerca[0], iguales = cerca.filter((x) => W.rango(S, x) === W.rango(S, o) && val(x) === val(o));
    // Entre los caminos más cortos, el que pisa menos regiones de otras Naciones.
    const a = W.distancias(o), nac = (x) => (W.region(x).nac && x !== o ? 1 : 0), memo = {};
    const mejor = (x) => { if (x === o) return { c: 0, r: [] }; return (memo[x] = memo[x] || V[x].filter((v) => a[v] === a[x] - 1).map((v) => { const m = mejor(v); return { c: m.c + nac(v), r: [v, ...m.r] }; }).sort((p, q) => p.c - q.c)[0]); };
    return { objetivo: o, dist: n, cerca, iguales, camino: mejor(k).r, pasos: V[k].filter((v) => a[v] === n - 1) };
  };
  // ¿Algún camino más corto de la Comunidad a Mordor pasa por un Baluarte de la Sombra que está a 2 de Avance o menos, o que ya pasó?
  // Cuenta desde la figura; Morannon y Minas Morgul, por donde se entra en Mordor, también son Baluartes del camino.
  W.rutaPorBaluarte = function (S) {
    const L = S.com.lugar; if (W.enMordor(S) || !V[L]) return undefined;
    const d = W.distancias(L), fin = ['morannon', 'minasmorgul'], n = Math.min(...fin.map((k) => d[k]));
    const metas = fin.filter((k) => d[k] === n).map((k) => W.distancias(k));
    return Object.keys(W.ASENTAMIENTOS).some((b) => W.ASENTAMIENTOS[b].tipo === 'baluarte' && S.asent[b].dueno === 'S'
      && d[b] <= S.com.avance + 2 && metas.some((m) => d[b] + m[b] === n));
  };
  // Regiones vecinas a la Comunidad desde las que un ejército entra sin quedar más lejos de su objetivo más cercano (que puede pasar a ser otro).
  W.entranEnCom = function (S) {
    const L = S.com.lugar; if (!V[L]) return null;
    const N = W.region(L).nac; if (N && W.NACIONES[N].bando === 'PL' && !W.sombraEnGuerra(S)) return []; // nadie puede cruzar esa frontera
    const m = (k) => { const o = W.objetivoDesde(S, k); return o ? o.dist : 0; }, aca = m(L);
    return V[L].filter((k) => m(k) >= aca);
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
