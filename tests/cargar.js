const p = require('path');
for (const f of ['datos', 'cartas', 'estado', 'valor', 'hechos', 'mapa', 'glosario', 'diagramas', 'ordenes', 'motor', 'turno', 'batalla']) require(p.join(__dirname, '..', 'js', f + '.js'));
module.exports = globalThis.WOTR;
