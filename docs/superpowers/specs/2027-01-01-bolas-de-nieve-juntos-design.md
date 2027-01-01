# Bolas de nieve: modo «Juntos»

Aprobado el 01-01-2027. Dos personas juegan en el mismo ordenador y en el mismo equipo: una con el teclado y otra con el ratón.

## Menú
- Botón «Juntos» junto a «Contra otro», solo en aparatos con ratón. Usa el modo, los rivales y la calle elegidos.
- «Jugadores» en 2: los dos solos. En 3: les acompaña un niño que lleva el juego. En 1 se juega con 2.

## Controles
| | Teclado | Ratón |
|---|---|---|
| Correr | Flechas o WASD | Clic en el suelo o en un escondite |
| Tirar | X o Intro, al rival más a mano | Clic en el rival o en su muro |
| Agacharse | Espacio | Botón derecho, clic en su niño o botón grande |

## Reglas
- Cada uno tiene su fuerza, arma y munición. Color naranja para el teclado y azul para el ratón.
- Si uno cae, pasa a llevar al tercer niño si sigue en pie; si no, espera. Se pierde cuando caen todos.
- Distancia máxima a lo largo de la calle (`LEASH`): nadie puede alejarse más del otro.
- El número y la dificultad de los rivales no cambian.

## Cámara
Una sola pantalla que sigue el punto medio y se aleja si los jugadores se separan.

## Por dentro
`g.lead` guarda quién lleva a cada niño. En «Contra otro» son uno de cada equipo; en «Juntos», los dos del equipo 0. El mando 0 es el teclado y el 1, el ratón.
