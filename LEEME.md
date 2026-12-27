# Guerra del Anillo · Queller

App para jugar en solitario a *La Guerra del Anillo* (2ª edición, juego básico) contra el bot **Queller**, que conduce a la Sombra. Pensada para tablet y en castellano.

**Jugar:** https://gustavomicha.github.io/WOTRwebapp/

## Instalar

Botón «Instalar como app» en la portada o en el Menú (en iPhone/iPad: Safari → Compartir → «Agregar a inicio»). Al abrirla por primera vez baja todo (unos 11 MB) y después funciona sin conexión.

## Cómo se usa

- La app tira los Dados de Acción de la Sombra, asigna dados a la Búsqueda, maneja sus cartas y te dice qué hace en cada acción. Cuando algo depende del tablero, te lo pregunta.
- La Búsqueda, los combates y tus cartas se resuelven en la mesa.
- Las palabras subrayadas de las preguntas se tocan y explican la regla. «Reglas» abre el diccionario completo.
- «Objetivos» dice, desde cualquier región, qué quiere conquistar un ejército de la Sombra, por dónde va y qué valor necesita.
- Los marcadores de los costados se corrigen tocándolos. Se guarda sola y se puede deshacer.

Las decisiones de reglas están en [INTERPRETACIONES.md](INTERPRETACIONES.md).

## Desarrollo

Sin compilación. Pruebas: `node --test tests/reglas.test.js` y `node tests/simulacion.js 100 1`. Después de agregar o sacar archivos: `python tools/archivos.py`.

## Créditos

Queller es de Quitch ([wotr-queller-bot](https://github.com/Quitch/wotr-queller-bot), CC BY-NC 4.0). *War of the Ring* © Ares Games; ilustraciones de John Howe. Ayuda no oficial y sin fines de lucro, para quienes tienen el juego.
