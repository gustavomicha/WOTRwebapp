const W = require('./cargar.js'), test = require('node:test'), eq = require('assert').strictEqual, ok = require('assert'), deq = ok.deepStrictEqual;
// Partida en la fase de acción con los dados y respuestas que se pidan.
const mesa = (est, dados, f = () => {}, hechos = {}) => {
  const S = W.nuevaPartida({ semilla: 7 }); S.estrategia = est; S.fase = 'accion'; S.turnoDe = 'S'; S.turno = 1; S.pl.quedan = 1; S.mano = [];
  S.dados = [...dados].map((c) => ({ c, usado: false })); f(S);
  for (const k in hechos) S.hechos[k] = { v: hechos[k] };
  return S;
};
const guerra = (S, ...ns) => ns.forEach((n) => { S.nac[n].paso = 0; S.nac[n].activa = true; });
const pide = (S, k) => { const d = W.decidir(S); eq(d.tipo, 'pregunta', JSON.stringify(d.texto)); eq(d.k, k); };
const manda = (S, o) => { const d = W.decidir(S); eq(d.tipo, 'orden', 'pregunta ' + d.k); eq(d.orden, o); return d; };

test('valores de la hoja de ayuda', () => {
  const T = [[0, 2, 1, 10], [1, 2, 1, 13], [1, 1, 1, 9], [1, 2, 1, 13], [1, 0, 0, 3], [1, 1, 1, 9], [3, 1, 1, 15], [3, 0, 0, 9]];
  for (const [reg, eli, lid, v] of T) eq(W.valor({ reg, eli, lid, lugar: 'baluarte', defiende: true }), v);
  eq(W.valor({ reg: 5, eli: 1, lid: 1 }), 13); eq(W.valor({ reg: 4, eli: 1 }), 11);
  eq(W.valor({ reg: 0, eli: 0, lid: 3 }), 0); eq(W.valor({ reg: 5, eli: 1, lid: 1, salida: true }), 6);
});
test('puntos de victoria: total posible y conquista', () => {
  const S = W.nuevaPartida({ semilla: 1 }); eq(W.pv(S, 'S'), 0);
  W.capturar(S, 'helm', 'S'); eq(W.pv(S, 'S'), 2); eq(S.nac.rohan.activa, true); eq(S.nac.rohan.paso, 2);
  W.capturar(S, 'helm', 'PL'); eq(W.pv(S, 'S'), 0); eq(W.pv(S, 'PL'), 0);
  W.capturar(S, 'orthanc', 'PL'); W.capturar(S, 'moria', 'PL'); eq(W.pv(S, 'PL'), 4);
});
test('una Nación pasiva no llega a En Guerra', () => { const S = W.nuevaPartida({ semilla: 1 }); W.avanzarNacion(S, 'rohan', 5); eq(S.nac.rohan.paso, 1); W.activarNacion(S, 'rohan'); W.avanzarNacion(S, 'rohan'); eq(S.nac.rohan.paso, 0); });
test('dado de Alistar: lleva a la guerra en orden Isengard, Sauron, Sur y Este', () => {
  const S = mesa('M', 'MMM', (s) => { s.pl.voluntad = 0; }); let d = manda(S, 'politica'); eq(d.datos.n, 'isengard'); W.confirmar(S, d); S.turnoDe = 'S';
  d = manda(S, 'servidor'); eq(d.datos.s, 'saruman'); W.confirmar(S, d); eq(W.reservaSombra(S), 8);
  d = manda(S, 'politica'); eq(d.datos.n, 'sauron');
});
test('con Voluntad del Oeste guarda el dado de Alistar para el final', () => {
  const S = mesa('M', 'M', (s) => { guerra(s, 'isengard', 'sauron', 'sureste'); s.pl.quedan = 1; s.pl.voluntad = null; });
  pide(S, 'voluntad'); W.responder(S, 'voluntad', false); eq(manda(S, 'servidor').datos.s, 'saruman');
  W.responder(S, 'voluntad', true); const d = manda(S, 'servidorReservado'); eq(d.pago.i, 0);
  W.confirmar(S, d); eq(S.serv.saruman, 'juego'); eq(S.dados[0].usado, true);
});
test('sin dados que sirvan no pregunta por amenazas', () => {
  const S = mesa('C', 'E', () => {}, {}); delete S.hechos.amenaza; delete S.hechos.expuesto;
  eq(manda(S, 'robarPreferida').datos.mazo, 'P');
});
test('amenaza: ataca con Personaje antes que con Ejército', () => {
  const S = mesa('C', 'AC', (s) => guerra(s, 'isengard', 'rohan'), { amenaza: true, expuesto: false, movilAmenaza: true, formarMovilAmenaza: false, reforzarAmenazado: false, caminoAmenaza: false });
  eq(manda(S, 'atacarAmenaza').dado, 'C'); W.noSePuede(S, W.decidir(S)); eq(manda(S, 'atacarAmenaza').dado, 'A');
});
test('amenazas: solo cuentan Naciones En Guerra o activas a un paso (3.3)', () => {
  const S = mesa('M', 'A'); eq(W.sabe(S, 'amenaza'), false);
  S.nac.gondor.activa = true; eq(S.nac.gondor.paso, 2); eq(W.sabe(S, 'amenaza'), false);
  S.nac.gondor.paso = 1; delete S.hechos.amenaza; eq(W.sabe(S, 'amenaza'), undefined);
});
test('Anillo: trae un Servidor aunque falte el dado, y solo uno por turno', () => {
  const S = mesa('C', 'EE', (s) => { guerra(s, 'isengard'); s.anillos.s = 1; s.pl.voluntad = 0; });
  const d = manda(S, 'servidor'); eq(d.pago.anillo, true); W.confirmar(S, d); eq(S.anillos.s, 0); eq(S.anilloUsado, true); eq(S.serv.saruman, 'juego');
});
test('sin Anillo ni dado de Alistar no trae al Servidor', () => { const S = mesa('C', 'E', (s) => guerra(s, 'isengard')); eq(manda(S, 'robarPreferida').orden, 'robarPreferida'); });
test('Mensajero de la Torre Oscura: Alistar como Ejército, una vez por turno', () => {
  const S = mesa('M', 'MM', (s) => { guerra(s, 'isengard', 'sauron', 'sureste'); s.serv = { saruman: 'juego', brujo: 'eliminado', boca: 'juego' }; });
  const x = W.contexto(S); deq(x.pagar('A'), { i: 0, mensajero: true }); S.mensajeroUsado = true; eq(x.pagar('A'), null);
});
test('la Sombra pasa solo con menos dados que el jugador', () => {
  const S = mesa('C', 'E', (s) => { s.pl.quedan = 2; }); manda(S, 'pasar'); S.pl.quedan = 1; manda(S, 'robarPreferida');
});
test('Militar: ataca el objetivo que da la victoria antes que uno En Guerra', () => {
  const S = mesa('M', 'A', (s) => { guerra(s, 'isengard', 'sauron', 'sureste', 'rohan'); for (const k of ['rivendel', 'lorien', 'puertos']) W.capturar(s, k, 'S'); for (const k of ['comarca', 'valle']) W.capturar(s, k, 'S'); s.serv = { saruman: 'juego', brujo: 'eliminado', boca: 'eliminado' }; },
    { amenaza: false, expuesto: false, movilObj: ['edoras', 'minastirith'] });
  eq(W.pv(S, 'S'), 8); eq(manda(S, 'avanzarMovil').datos.objetivo, 'minastirith');
});
test('dado de Ejército: dos movimientos, y el segundo no ataca', () => {
  const S = mesa('M', 'A', (s) => guerra(s, 'sauron'), { amenaza: false, expuesto: false, movilObj: [], movilBloqueo: [], entraRegionCom: false, asentVacio: false, fusion: true });
  const d = manda(S, 'unir'); eq(d.segundo, true); W.confirmar(S, d); eq(S.turnoDe, 'S'); eq(S.dados[0].usado, true);
  for (let i = 0; i < 20; i++) { const q = W.decidir(S); if (q.tipo !== 'pregunta') { eq(q.esSegundo, true); eq(q.ataca, false); W.confirmar(S, q); break; } W.responder(S, q.k, q.forma === 'obj' ? S.asent && ['lorien'] : q.k === 'fusion'); }
  eq(S.accion, null); eq(S.turnoDe, 'PL');
});
test('mover la Comunidad no borra lo que se sabe de los ejércitos', () => {
  const S = mesa('M', 'A', (s) => { s.turnoDe = 'PL'; s.pl.quedan = 3; }, { amenaza: false, movilObj: ['lorien'], fueraMordor: true });
  W.accionPL(S, 'moverCom'); ok('movilObj' in S.hechos && 'amenaza' in S.hechos && !('fueraMordor' in S.hechos)); eq(S.pl.enCaza, 1); eq(S.com.avance, 1);
  S.turnoDe = 'PL'; W.accionPL(S, 'ejercito'); ok(!('amenaza' in S.hechos));
});
test('un movimiento de la Sombra conserva "no hay amenaza" pero no "hay amenaza"', () => { const S = mesa('M', 'A', () => {}, { amenaza: false }); W.cambio(S, 'sombra'); ok('amenaza' in S.hechos); S.hechos.amenaza.v = true; W.cambio(S, 'sombra'); ok(!('amenaza' in S.hechos)); });
test('Búsqueda: mínimos, máximos y casos de cada estrategia', () => {
  const S = W.nuevaPartida({ semilla: 3 }); S.fase = 'comunidad'; const n = () => W.decidirCaza(S).n;
  S.estrategia = 'M'; eq(n(), 0); S.recuperados = 1; eq(n(), 1); S.recuperados = 0; S.com.avance = 6; eq(n(), 2);
  S.com.companeros = []; eq(n(), 1); S.com.companeros = ['trancos', 'gimli', 'merry']; S.com.mordor = 2; eq(n(), 3);
  S.com.mordor = null; S.estrategia = 'C'; eq(n(), 1); S.serv.saruman = 'juego'; eq(n(), 2); S.com.avance = 3; eq(n(), 2); S.com.lugar = 'puertos'; S.com.avance = 0; eq(n(), 1);
});
test('cambio de estrategia: a Corrupción al robar, a Militar después de declarar', () => {
  let S = W.nuevaPartida({ semilla: 3 }); S.estrategia = 'M'; S.com.corrupcion = 1; W.iniciarTurno(S); eq(S.estrategia, 'C');
  S = W.nuevaPartida({ semilla: 3 }); S.estrategia = 'M'; W.iniciarTurno(S); eq(S.estrategia, 'M'); // empate: no cambia
  S = W.nuevaPartida({ semilla: 3 }); S.estrategia = 'C'; W.capturar(S, 'valle', 'S'); S.com.corrupcion = 1; W.iniciarTurno(S); eq(S.estrategia, 'C');
  W.declarar(S, 'lorien'); eq(S.com.corrupcion, 0); W.tirar(S, W.decidirCaza(S).n); eq(S.estrategia, 'M');
});
test('Militar también repite la fase 5 con un Anillo, y el Servidor guardado va antes de descartar (3.3)', () => {
  ok(Object.values(W.DIAGRAMAS.fase5M.nodos).some((n) => n.k === 'otraVuelta')); eq(W.DIAGRAMAS.fase5M.nodos.reserva.sig, 'descarte');
  const S = mesa('M', 'ME', (s) => { guerra(s, 'isengard', 'sauron', 'sureste'); s.pl.voluntad = 1; s.mano = []; s.mazo = { P: [], E: [] }; }, { movilObj: [], movilBloqueo: [] });
  eq(manda(S, 'servidorReservado').datos.s, 'saruman');
});
test('Anillo por el Rey Brujo: solo si puede sumarse a un ejército móvil (3.3)', () => {
  const f = (s) => { guerra(s, 'isengard', 'sauron', 'sureste'); s.serv = { saruman: 'juego', brujo: 'juego', boca: 'eliminado' }; s.anillos = { pl: 2, s: 1 }; s.mazo = { P: [], E: [] }; };
  const h = { brujoMovil: false, brujoPuede: true, movilObj: [], movilBloqueo: [] };
  const d = manda(mesa('M', 'E', f, h), 'moverPersonajes'); eq(d.pago.anillo, true); eq(d.pago.t, 'C');
});
test('Alistar/Ejército: antes del último movimiento prueba en Alistar (3.3)', () => {
  const S = mesa('M', 'H', (s) => { guerra(s, 'isengard', 'sauron', 'sureste'); s.serv = { saruman: 'juego', brujo: 'eliminado', boca: 'eliminado' }; }, { movilObj: [], movilBloqueo: [], entraRegionCom: false, asentVacio: false, fusion: false, movilAvanza: false, reclutaExpone: false, comJuntoSombra: false, reclutaEjercito: true });
  const d = manda(S, 'reclutarEjercito'); eq(d.pago.i, 0); W.confirmar(S, d); eq(S.dados[0].usado, true); eq(S.accion, null);
});
test('si te encerrás, la Sombra avanza y asedia sin conquistar (3.3)', () => {
  const S = mesa('M', 'A', (s) => guerra(s, 'isengard', 'rohan')); W.iniciarBatalla(S, { atacante: 'S', objetivo: 'helm' });
  S.batalla.etapa = 'despues'; S.batalla.quedanS = S.batalla.quedanPL = true; W.responder(S, 'bAgresivo', true);
  W.confirmarBatalla(S, W.pendiente(S), 'encierro'); const d = W.pendiente(S); eq(d.accion, 'avanza'); W.confirmarBatalla(S, d);
  eq(S.asent.helm.dueno, 'PL'); eq(S.asent.helm.asedio, true); eq(S.batalla, null);
});
test('descarte por límite de mano: Corrupción tira Estrategia y guarda "Comunidad Descubierta"', () => {
  const S = W.nuevaPartida({ semilla: 3 }); S.estrategia = 'C'; S.mano = ['P05', 'P07', 'P01', 'P02', 'P04', 'E00', 'E12']; W.descartarExceso(S, 'turno'); deq(S.descarte, ['E00']);
  S.mano.push('P13'); W.descartarExceso(S, 'turno'); ok(['P01', 'P04', 'P13'].includes(S.descarte[1]));
});
test('batalla: la Sombra ataca, sigue mientras es agresiva y conquista', () => {
  const S = mesa('M', 'A', (s) => guerra(s, 'isengard')); W.iniciarBatalla(S, { atacante: 'S', objetivo: 'edoras' }); eq(S.nac.rohan.activa, true);
  let o = W.pendiente(S); eq(o.accion, 'tirar'); eq(o.carta, null); W.batallaTirada(S, o, { quedanS: true, quedanPL: true });
  eq(W.pendiente(S).k, 'bAgresivo'); W.responder(S, 'bAgresivo', true); o = W.pendiente(S); eq(o.accion, 'sigue'); W.confirmarBatalla(S, o, 'pelea'); eq(S.batalla.ronda, 2);
  W.batallaTirada(S, W.pendiente(S), { quedanS: true, quedanPL: false }); W.responder(S, 'bAvance', true); W.confirmarBatalla(S, W.pendiente(S)); eq(S.asent.edoras.dueno, 'S'); eq(S.batalla, null);
});
test('batalla: en Corrupción no prolonga un asedio', () => {
  const S = mesa('C', 'A', (s) => { guerra(s, 'isengard'); W.asediar(s, 'helm', true); }); W.iniciarBatalla(S, { atacante: 'S', objetivo: 'helm' }); eq(S.batalla.lugar, 'asedio');
  W.batallaTirada(S, W.pendiente(S), { quedanS: true, quedanPL: true }); eq(W.pendiente(S).accion, 'fin'); eq(S.asent.helm.asedio, true);
});
test('batalla: defiende una ronda en campo abierto y después se retira', () => {
  const S = mesa('M', 'A'); W.iniciarBatalla(S, { atacante: 'PL', lugar: 'campo' }); W.responder(S, 'bCartaPL', false);
  W.batallaTirada(S, W.pendiente(S), { quedanS: true, quedanPL: true }); W.responder(S, 'bSigue', true); W.confirmarBatalla(S, W.pendiente(S)); eq(W.pendiente(S).accion, 'retirada');
});
test('victoria: la de la Sombra tiene prioridad y se revisa al final del turno', () => {
  const S = mesa('M', ''); for (const k of ['rivendel', 'lorien', 'puertos', 'erebor', 'helm']) W.capturar(S, k, 'S'); for (const k of ['orthanc', 'moria']) W.capturar(S, k, 'PL');
  eq(S.ganador, null); S.fase = 'fin'; W.finTurno(S); eq(S.ganador.bando, 'S');
});

// ---- Cartas reales ----
const limpio = { amenaza: false, expuesto: false, movilObj: [], movilBloqueo: [], nazgulCom: true };
test('mazos: 24 y 24, numerados 1 a 24, con 11 de Ejército y 13 de Alistar', () => {
  for (const m of ['P', 'E']) deq(Object.values(W.CARTAS).filter((c) => c.mazo === m).map((c) => c.num).sort((a, b) => a - b), Array.from({ length: 24 }, (_, i) => i + 1));
  const s = (k) => Object.values(W.CARTAS).filter((c) => c.simbolo === k).length; deq([s('C'), s('A'), s('M')], [24, 11, 13]);
  for (const [id, c] of Object.entries(W.CARTAS)) ok(c.combate.n && c.combate.texto && c.texto, id);
  for (const id in W.CARTAS) ok(require('fs').existsSync(require('path').join(__dirname, '..', 'img', 'cartas', id + '.webp')), id);
});
test('Comunidad Descubierta: Herida de Morgul suma sola la Corrupción', () => {
  const S = mesa('C', 'C', (s) => { s.mano = ['P07', 'P11']; s.com.oculta = false; s.com.lugar = 'moria'; s.com.corrupcion = 3; }, limpio);
  const d = manda(S, 'cartaDescubierta'); eq(d.datos.carta, 'P07'); W.confirmar(S, d); eq(S.com.corrupcion, 5); deq(S.descarte, ['P07']);
});
test('Patrulla de Orcos no se juega si la Comunidad está en un Asentamiento propio', () => {
  for (const [lugar, v] of [['rivendel', false], ['bree', false], ['moria', true], ['fangorn', true]]) { const S = mesa('C', 'C', (s) => { s.com.lugar = lugar; }); eq(!!W.CARTAS.P11.cond(W.contexto(S)), v, lugar); }
});
test('Grond: tres rondas de asalto sin reducir Élites', () => {
  const S = mesa('C', 'C', (s) => { guerra(s, 'sauron', 'gondor'); s.serv.brujo = 'juego'; W.asediar(s, 'minastirith', true); s.mano = ['P01']; }, { ...limpio, brujoMovil: true, agresivoLider: [], movilLiderAvanza: false, nazgulSueltos: false, brujoAsedia: ['minastirith'] });
  S.serv.saruman = 'eliminado'; S.nac.sureste.paso = 0; const d = manda(S, 'cartaPreferida'); eq(d.ataca, true); W.confirmar(S, d); eq(S.batalla.rondas, 3); eq(S.batalla.lugar, 'asedio'); eq(W.pendiente(S).k, 'bBrujo'); W.responder(S, 'bBrujo', true);
  for (const r of [1, 2]) { W.batallaTirada(S, W.pendiente(S), { quedanS: true, quedanPL: true }); eq(W.pendiente(S).accion, 'sigue'); W.confirmarBatalla(S, W.pendiente(S), 'pelea'); eq(S.batalla.ronda, r + 1); }
  W.batallaTirada(S, W.pendiente(S), { quedanS: true, quedanPL: true }); eq(W.pendiente(S).accion, 'fin');
});
test('El Ojo Sin Párpado pasa dados a la Casilla y no pierde ninguno', () => {
  const S = mesa('C', 'CEMA', (s) => { s.com.mordor = 1; s.com.companeros = ['gimli', 'trancos']; s.mano = ['P21']; s.caza = 1; }); const x = W.contexto(S), d = W.CARTAS.P21.cond(x); eq(d.ojos, 2);
  S.dados[0].usado = true; W.CARTAS.P21.hacer(S, d); eq(S.caza, 3); eq(S.dados.length, 2);
});
test('La Palantír de Orthanc roba al jugar una carta con dado de Evento, no con Personaje', () => {
  for (const [dado, n] of [['E', 1], ['C', 0]]) {
    const S = mesa('C', dado, (s) => { s.mano = ['P22']; s.mazo.P = s.mazo.P.filter((c) => c !== 'P22'); s.mesa = ['P04']; s.serv.saruman = 'juego'; s.nazgul = 0; }, limpio);
    const d = manda(S, 'cartaPreferida'); W.confirmar(S, d); eq(S.mano.length, n);
  }
});
test('cartas de la mesa que se van solas', () => {
  const S = mesa('C', 'C', (s) => { s.mesa = ['P00', 'P04', 'P15', 'P18']; s.serv.saruman = 'juego'; }); W.activarNacion(S, 'rohan'); ok(!S.mesa.includes('P00'));
  W.declarar(S, 'lorien'); deq(S.mesa, ['P04']); W.eliminarServidor(S, 'saruman'); deq(S.mesa, []);
});
test('El Daño de Durin se usa desde la mesa y sale del juego', () => {
  const S = mesa('C', 'A', (s) => { s.mesa = ['P03']; guerra(s, 'sauron'); W.asediar(s, 'lorien', true); }); W.iniciarBatalla(S, { atacante: 'S', objetivo: 'lorien' }); W.responder(S, 'bMoria', true);
  const o = W.pendiente(S); eq(o.carta, 'P03'); W.batallaTirada(S, o, { quedanS: true, quedanPL: true }); deq(S.mesa, []); deq(S.descarte, ['P03']);
});
test('si el Servidor guardado no puede entrar, el bot no se traba', () => {
  const S = mesa('M', 'M', (s) => { guerra(s, 'isengard', 'sauron', 'sureste'); s.pl.voluntad = 1; }); W.noSePuede(S, manda(S, 'servidorReservado')); W.confirmar(S, manda(S, 'descartarReservado')); eq(S.dados[0].usado, true);
});
test('después de llevar un ejército a la Comunidad, el segundo movimiento no lo vuelve a preguntar', () => {
  const S = mesa('C', 'A', (s) => { s.com.lugar = 'acebeda'; s.caza = 3; }); let p;
  while ((p = W.pendiente(S)).tipo === 'pregunta' && p.k !== 'entraRegionCom') W.responder(S, p.k, p.forma === 'sn' ? false : []);
  eq(p.k, 'entraRegionCom'); W.responder(S, 'entraRegionCom', true); const o = W.pendiente(S); eq(o.orden, 'entrarRegionCom'); W.confirmar(S, o);
  p = W.pendiente(S); eq(p.k, 'fusion'); eq(S.accion.segundo, true); W.responder(S, 'fusion', true); const d = W.pendiente(S); eq(d.orden, 'unir'); eq(d.esSegundo, true);
});
test('diccionario: marca los términos de las preguntas y todas sus claves existen', () => {
  const S = W.nuevaPartida({ semilla: 1 }), usados = new Set();
  for (const H of Object.values(W.HECHOS)) W.marcarTerminos(H.txt + ' ' + (H.ayuda || ''), (k, m) => { ok(W.GLOSARIO[k]); usados.add(k); return m; });
  for (const k of ['objetivo', 'movil', 'amenaza', 'expuesto', 'cercano', 'valor', 'guerra']) ok(usados.has(k), k);
  const m = []; W.marcarTerminos('¿Hay algún ejército móvil que pueda mover hacia su objetivo más cercano, o un objetivo expuesto?', (k, t) => { m.push(k + ':' + t); return t; });
  deq(m, ['movil:ejército móvil', 'objetivo:objetivo', 'cercano:más cercano', 'expuesto:objetivo expuesto']);
  for (const g of Object.values(W.GLOSARIO)) for (const x of [...g.d, ...(g.d2 || [])]) eq(/undefined|NaN/.test(typeof x === 'function' ? x(S) : x), false);
  ok(W.objetivosTexto(S).startsWith('Baluartes: ')); ok(!W.objetivosTexto(S).includes('Ciudades')); W.activarNacion(S, 'gondor'); ok(W.objetivosTexto(S).includes('Pelargir'));
});
test('mapa: 105 regiones unidas, y objetivos y valores iniciales iguales a la hoja de Queller', () => {
  const S = W.nuevaPartida({ semilla: 1 }); eq(Object.keys(W.VECINAS).length, 105); eq(Object.keys(W.distancias('moria')).length, 105);
  const G = W.GUARNICION; deq([G.rivendel, G.lorien, G.bosque, G.erebor, G.helm, G.puertos, G.minastirith, G.dolamroth], [10, 13, 9, 13, 3, 9, 15, 9]);
  const hoja = { gundabad: 'bosque rivendel', tbnorte: 'lorien rivendel', dolguldur: 'bosque lorien', moria: 'lorien', orthanc: 'helm', tbsur: 'helm', rhunsur: 'erebor', baraddur: 'minastirith', nurn: 'minastirith', morannon: 'minastirith', minasmorgul: 'minastirith', umbar: 'minastirith', lejanoharad: 'minastirith' };
  for (const [k, v] of Object.entries(hoja)) eq([...W.objetivoDesde(S, k).cerca].sort().join(' '), v, k);
  eq(W.objetivoDesde(S, 'rhunnorte').objetivo, 'bosque'); eq(W.objetivoDesde(S, 'tbnorte').objetivo, 'rivendel');
  W.activarNacion(S, 'gondor'); eq(W.objetivoDesde(S, 'umbar').objetivo, 'pelargir'); // como avisa la hoja
});
test('mapa: desde dónde se entra en la región de la Comunidad sin alejarse', () => {
  const S = W.nuevaPartida({ semilla: 1 }); S.com.lugar = 'acebeda'; deq([...W.entranEnCom(S)].sort(), ['moria', 'quebradassur', 'tbnorte']);
  S.com.lugar = 'rivendel'; deq(W.entranEnCom(S), []);
});
test('mapa: la app contesta sola si el camino de la Comunidad pasa por un Baluarte de la Sombra', () => {
  const S = W.nuevaPartida({ semilla: 1 }), r = (lugar, avance) => { S.com.lugar = lugar; S.com.avance = avance; return W.rutaPorBaluarte(S); };
  eq(r('acebeda', 1), true); // Moria está al lado
  eq(r('rivendel', 0), false); eq(r('rivendel', 1), true); // Moria está a 3 regiones de Rivendel
  eq(r('moria', 0), true); eq(r('puertos', 0), false); eq(r('minastirith', 0), false); eq(r('minastirith', 1), true); // Minas Morgul está a 3
  W.capturar(S, 'moria', 'PL'); eq(r('acebeda', 1), false); // Moria ya no es de la Sombra
});
