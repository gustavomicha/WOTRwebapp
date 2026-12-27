// Partidas completas con respuestas y jugadas al azar. Uso: node tests/simulacion.js [partidas] [semilla]
const W = require('./cargar.js');
const total = +process.argv[2] || 3000, base = +process.argv[3] || 1;
// 'real' usa frecuencias parecidas a una partida de verdad para medir cuánto pregunta.
const REAL = process.argv[4] === 'real' ? { amenaza: 0.06, expuesto: 0.05, brujoMovil: 0.8, asentVacio: 0.1, movilAvanza: 0.8, fusion: 0.4 } : {};
const cartas = {}, combate = {};
const vistos = new Set(), usadas = {}, preguntadas = {}, ganan = {}; let acciones = 0, preguntas = 0, turnos = 0, maxP = 0, anillos = 0, batallas = 0; const porAccion = {};
function azar(seed) { return () => { seed = (seed + 0x9e3779b9) | 0; let t = seed ^ (seed >>> 16); t = Math.imul(t, 0x21f0aaad); t ^= t >>> 15; t = Math.imul(t, 0x735a2d97); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; }; }
const invariantes = (S) => {
  const todas = [...S.mazo.P, ...S.mazo.E, ...S.mano, ...S.mesa, ...S.descarte];
  if (todas.length !== 48 || new Set(todas).size !== 48) throw new Error('cartas perdidas o repetidas: ' + todas.length);
  if (S.mano.length > 6) throw new Error('mano de ' + S.mano.length);
  if (S.nazgul < 0 || S.nazgul > 8 || S.anillos.s < 0 || S.anillos.pl + S.anillos.s > 3) throw new Error('marcador fuera de rango');
  if (S.pl.quedan < 0) throw new Error('dados propios negativos');
  if (S.dados.length + S.caza !== S.totalDados && S.fase === 'accion') throw new Error('dados de la Sombra: ' + S.dados.length + '+' + S.caza);
};
for (let g = 0; g < total; g++) {
  const r = azar(base * 100003 + g), S0 = W.nuevaPartida({ semilla: base * 7919 + g }); let S = S0, seguidas = 0; const si = 0.15 + 0.7 * r();
  const elige = (a) => a[Math.floor(r() * a.length)];
  try {
    for (let paso = 0; !S.ganador && S.turno < 40; paso++) {
      if (paso > 20000) throw new Error('no termina');
      if (paso % 25 === 0) S = JSON.parse(JSON.stringify(S)); // el estado sobrevive a guardarlo
      if (r() < 0.004) W.ajustarNazgul(S, -1 - Math.floor(r() * 8));
      if (r() < 0.004) W.eliminarServidor(S, elige(['saruman', 'brujo', 'boca']));
      const foto = r() < 0.05 ? JSON.stringify(S) : null;
      const p = W.pendiente(S);
      if (foto && foto !== JSON.stringify(S)) throw new Error('decidir modificó el estado');
      for (const c of p.camino || []) if (c.n) vistos.add(c.d + '.' + c.n + '=' + c.v);
      if (p.tipo === 'pregunta') {
        preguntas++; if (++seguidas > 40) throw new Error('demasiadas preguntas seguidas');
        preguntadas[p.k] = (preguntadas[p.k] || 0) + 1;
        W.responder(S, p.k, p.forma === 'obj' || p.forma === 'nac' ? p.opciones.filter(() => r() < si * 0.4) : p.forma === 'num' ? elige(p.opciones) : r() < (REAL[p.k] ?? si)); if (p.junto) W.responder(S, p.junto, r() < (REAL[p.junto] ?? si)); continue;
      }
      if (p.tipo === 'orden' || p.tipo === 'nada') { porAccion[seguidas] = (porAccion[seguidas] || 0) + 1; }
      maxP = Math.max(maxP, seguidas); seguidas = 0;
      if (p.tipo === 'inicio') { W.iniciarTurno(S); turnos++; }
      else if (p.tipo === 'caza') {
        if (S.com.oculta && !W.enMordor(S) && r() < 0.3) W.declarar(S, elige(['lorien', 'moria', 'edoras', 'morannon', 'minasmorgul']));
        if (['morannon', 'minasmorgul'].includes(S.com.lugar) && !W.enMordor(S) && r() < 0.5) W.entrarEnMordor(S);
        const q = W.decidirCaza(S); if (q.tipo !== 'caza') continue;
        const max = Math.max(1, S.com.companeros.length); if (q.n > max || q.n < (S.recuperados ? 1 : 0)) throw new Error('Búsqueda fuera de límite');
        S.totalDados = W.reservaSombra(S); W.tirar(S, q.n);
      } else if (p.tipo === 'jugador') {
        const puedePasar = S.pl.quedan < W.sinUsar(S).length;
        if (!S.pl.quedan || (puedePasar && r() < 0.2)) W.accionPL(S, 'pasar');
        else {
          if (S.pl.dados === null && r() < 0.3) W.cargarDadosPL(S, Array.from({ length: S.pl.quedan }, () => elige(['C', 'E', 'M', 'H', 'W'])));
          if (S.anillos.pl && !S.pl.anilloUsado && r() < 0.05) W.anilloPL(S, S.pl.dados ? S.pl.dados.findIndex((d) => !d.usado) : 0, 'C');
          const t = !S.com.oculta && r() < 0.5 ? 'ocultar' : elige(['moverCom', 'ejercito', 'alistar', 'politica', 'companeros', 'carta', 'ejercito']);
          const op = { dado: S.pl.dados ? S.pl.dados.findIndex((d) => !d.usado) : undefined };
          if (t === 'politica') op.nacion = elige(['elfos', 'enanos', 'norte', 'rohan', 'gondor']);
          if (t === 'ejercito' && r() < 0.4) { const b = elige([null, 'orthanc', 'moria', 'umbar']); if (!b || S.asent[b].dueno === 'S') op.ataca = b ? { objetivo: b } : { lugar: 'campo' }; }
          if (t === 'moverCom' && !S.com.oculta) continue;
          if (t === 'companeros') { if (!S.com.companeros.length) continue; W.quitarCompanero(S, elige(S.com.companeros)); }
          if (process.argv[4] === 'real' && ['ejercito', 'alistar', 'carta', 'companeros'].includes(t) && !op.ataca) op.lejos = r() < 0.5; // «No cambia nada para la Sombra»
          W.accionPL(S, t, op);
          if (t === 'moverCom' && r() < 0.35) { W.corrupcion(S, Math.floor(r() * 3)); if (W.enMordor(S)) W.pasoMordor(S, 1); if (r() < 0.4) W.descubrir(S, elige(['moria', 'lorien', 'fangorn'])); }
          if (r() < 0.02) S.pl.aragorn = true;
          if (r() < 0.05 && !S.pl.gandalfB) { S.pl.gandalfB = S.pl.gandalfBEntro = true; }
        }
      } else if (p.tipo === 'orden') {
        acciones++;
        if (r() < 0.08 && p.orden !== 'pasar' && p.orden !== 'descartarDado') { W.noSePuede(S, p); continue; }
        if (p.pago && !p.pago.gratis) { const D = S.dados[p.pago.i]; if (D.usado) throw new Error('dado usado'); if (!p.pago.anillo && !p.pago.mensajero && !(p.orden === 'servidorReservado') && !({ C: 'C', E: 'E', A: 'AH', M: 'MH' }[p.pago && p.dado].includes(D.c))) throw new Error(`dado ${D.c} para ${p.dado}`); if (p.pago.anillo) anillos++; }
        if (p.datos.carta) cartas[p.datos.carta] = (cartas[p.datos.carta] || 0) + 1;
        usadas[p.orden] = (usadas[p.orden] || 0) + 1; W.confirmar(S, p, { ataco: r() < 0.3 });
      } else if (p.tipo === 'nada') { if (S.accion) W.sinSegundo(S); else throw new Error('la Sombra se trabó con dados ' + JSON.stringify(S.dados)); }
      else if (p.tipo === 'batalla') {
        batallas++;
        if (p.accion === 'tirar') { if (p.carta && r() < 0.1) { W.batallaNoSePuede(S, p); continue; } if (p.carta) combate[p.carta] = (combate[p.carta] || 0) + 1; W.batallaTirada(S, p, { quedanS: r() < 0.75, quedanPL: r() < 0.65 }); }
        else if (p.accion === 'retirada' && r() < 0.1) W.batallaNoSePuede(S, p);
        else W.confirmarBatalla(S, p, p.respuestas && elige(p.respuestas));
      } else if (p.tipo === 'finTurno') W.finTurno(S);
      invariantes(S);
    }
    const f = S.ganador ? S.ganador.bando : 'sin final'; ganan[f] = (ganan[f] || 0) + 1;
  } catch (e) { console.error(`FALLA partida ${g} turno ${S.turno}: ${e.stack.split('\n').slice(0, 5).join('\n')}`); process.exit(1); }
}
const faltan = [];
for (const d in W.DIAGRAMAS) for (const n in W.DIAGRAMAS[d].nodos) if (['si', 'paso'].includes(W.DIAGRAMAS[d].nodos[n].k)) for (const v of [true, false]) if (!vistos.has(`${d}.${n}=${v}`)) faltan.push(`${d}.${n}=${v}`);
console.log({ partidas: total, turnos, acciones, preguntas, porAccion: +(preguntas / acciones).toFixed(2), maxSeguidas: maxP, anillos, batallas, ganan });
console.log('preguntas por decisión:', JSON.stringify(porAccion));
console.log('más preguntadas:', Object.entries(preguntadas).sort((a, b) => b[1] - a[1]).slice(0, 12).map((e) => e.join(' ')).join(', '));
console.log('órdenes nunca vistas:', Object.keys(W.ORDENES).filter((o) => !usadas[o]).join(', ') || 'ninguna');
console.log('cartas nunca jugadas:', Object.keys(W.CARTAS).filter((c) => !cartas[c]).join(', ') || 'ninguna', '| nunca en combate:', Object.keys(W.CARTAS).filter((c) => !combate[c]).join(', ') || 'ninguna');
console.log('hechos nunca preguntados:', Object.keys(W.HECHOS).filter((k) => k !== 'no' && !preguntadas[k]).join(', ') || 'ninguno');
console.log('salidas nunca recorridas:', faltan.join(', ') || 'ninguna');
