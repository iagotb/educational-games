# Bolas de nieve: mapa grande, dificultad y colina final

Aprobado el 31-12-2026. Orden: módulos, mapa, dificultad, colina. Los números son un punto de partida que se ajusta simulando partidas.

## Módulos
El código vive en `fuentes/bolas-de-nieve/`. `npm run build` genera `bolas-de-nieve.html`, compactado y en un solo fichero. El HTML generado no se edita a mano.

## Mapa
- Se juega también en los jardines de los dos lados, hasta la fachada de las casas de arriba: unos 15 m de ancho en vez de 7,4.
- Casas y coches aparcados bloquean el paso y las bolas. Las vallas solo cortan el paso y tienen huecos.
- Escondites en los jardines. La cámara sigue al jugador también a lo ancho.
- La IA se cubre según de dónde venga el rival, no solo de frente.

## Dificultad (Fácil, Medio, Difícil)
| | Fácil | Medio | Difícil |
|---|---|---|---|
| Movimiento | como antes | cambian de sitio cada 2 tiros | tras cada tiro |
| Coordinación | ninguna | parejas: uno tira y otro avanza | grupo: unos cubren y otros rodean |
| Tiran a la vez | como antes | +1 | +2 |
| Puntería y ritmo | como antes | algo mejores | mejores, siempre con aviso |

- Los compañeros también se coordinan más.
- Todos los modos se pueden elegir desde el principio. Al pasar el nivel 11 se sigue en el modo siguiente; al acabar Difícil hay celebración y se vuelve al menú.
- Día, Tarde y Noche son solo ambiente. Fácil equivale al «Día» anterior. Se mantiene la ayuda tras perder dos veces.

## Nivel 11: la colina del parque
- Equipo nuevo, los Yetis, con un jefe en la cima.
- Mega-bolas que bajan por un carril marcado, con aviso, cada vez más rápido, y rompen los escondites de nieve. Quitan 2 corazones.
- Tres líneas de trincheras, para los dos equipos. Agachado dentro, la mega-bola pasa por encima.
- Fácil: una bola cada 6 s. Medio: cada 5 s. Difícil: dos carriles a la vez, dejando siempre un hueco.
- La altura es solo visual: las reglas se calculan en plano.

## Sin cambios
El modo «Contra otro» conserva su mapa, sin dificultad ni colina.
