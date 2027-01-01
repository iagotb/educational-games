# Fuentes de los juegos

`bolas-de-nieve.html` se genera desde `fuentes/bolas-de-nieve/`. No lo edites a mano: los cambios se perderían.

- Instalar: `npm install`
- Construir: `npm run build`
- Probar las reglas: `npm test` (las pruebas están en `fuentes/pruebas/`)

| Módulo | Qué contiene |
|---|---|
| `data.js` | Equipos, mapas, armas y niveles |
| `yards.js` | Los jardines: casas, vallas, coches y escondites de cada manzana |
| `hill.js`, `slope.js` | La colina del nivel 11: forma y reglas (`hill.js`) y dibujo (`slope.js`) |
| `game.js` | Reglas, movimiento e IA. No dibuja nada, así que se puede simular |
| `mirror.js`, `link.js`, `versus.js` | Modo «Contra otro» y conexión entre aparatos |
| `clay.js`, `kids.js`, `props.js` | Figuras de plastilina: niños y decorado |
| `stage.js`, `puppet.js`, `camera.js` | Escena, muñecos y cámara |
| `battle.js`, `events.js`, `loop.js` | Montar cada batalla y dibujarla |
| `input.js`, `menu.js`, `choice.js`, `sound.js` | Controles, menú, opciones guardadas y sonido |
| `state.js` | Estado compartido de la partida |
| `pagina.html` | HTML y estilos; `<!--JUEGO-->` marca dónde va el código |

En el modo «Juntos» (`st.pair`) hay dos jugadores en el mismo equipo: `g.lead[0]` va con el teclado y `g.lead[1]`, con el ratón.
