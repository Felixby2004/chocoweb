# Actividades, dinámicas y sorteo en vivo

Documento de definición para Chocoweb, el aplicativo del evento **Premios Sistemas**.

> La transmisión del sorteo usa la opción existente **Mostrar en pantalla** de `/control`: el sorteo se prepara en privado y solo sale a `/pantalla` cuando el operador elige la escena **Sorteo**.
>
> **Estado:** el itinerario en vivo, el sorteo preparado en privado, la publicación de actividades abiertas y el leaderboard con historial están implementados.

## 1. Resumen

El evento tiene un itinerario que avanza durante el día, actividades que se sortean y se juegan, y un top con los puntos de cada estudiante. La entidad que suma puntos es la **actividad**: un juego, una dinámica o un reto. Todas se guardan en la entidad existente `games`; la interfaz las llama **Actividades**.

La regla central:

- El sorteo se **prepara** en `/control` sin que la sala lo vea.
- Recién cuando el operador elige **Mostrar en pantalla > Sorteo** aparece en `/pantalla`.
- La actividad se juega y se registra el resultado.
- Al cerrarla se aplican los puntos de la tabla por puesto.
- El top se actualiza en vivo.
- El historial de puntos queda solo en `/control`.

## 2. Lo que ya existe

No se rehace lo que ya funciona:

- `state.games`: catálogo de juegos con `id`, `name`, `mode`, `players`, `teams`, `perTeam`, `points`, `played`.
- `state.draw`: sorteo en curso con fases `game`, `players` y `result`, ruletas y desempates.
- `server/draw.js`: elección de juego y jugadores sin repetidos, equipos y duelo de desempate.
- `/pantalla`: escenas `contador`, `itinerario`, `sorteo`, `leaderboard` y `premios`.
- `/control`: pestañas Contador, Itinerario, Sorteo (hoy; en la propuesta se llama Actividades), Leaderboard, Premios Sistemas y Datos.
- `/control > Mostrar en pantalla`: lista de escenas que cambia la escena pública. Se reutiliza como disparador de la transmisión del sorteo preparado.
- `state.itinerary`: bloques con hora, título, nota, `activityId` opcional y `activityPending`; marca manual del bloque actual.
- `state.log`: historial de puntos con `id`, `ts`, `kind`, `label`, `changes` y `restore`.
- `points.undo` y `leaderboard.reset`.

La implementación extiende esto; no cambia el nombre `games` ni borra el flujo actual.

## 3. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Entidad de datos | Se mantiene `games`. La interfaz dice **Actividades**. |
| Tipos | `juego`, `dinamica`, `reto`. Todos suman puntos. |
| Participación | Se define por actividad: `draw` (sortea) u `open` (abierta). |
| Formato de sorteo | Individual (`ffa`) o por equipos (`teams`). |
| Puntos | Tabla por actividad y puesto: 1.º, 2.º, 3.º... |
| Puntos de participación | Opcionales, configurables por actividad. |
| Momento de los puntos | Al cerrar cada actividad. El top se mueve en vivo. |
| Resultado | Se registra ganador y participantes. |
| Itinerario | Avance manual. Cada bloque puede vincular una actividad. |
| Top | Público en `/pantalla`, con las primeras N posiciones. |
| Historial | Solo en `/control`, por estudiante. |
| Ajustes manuales | Sí, con motivo obligatorio. |
| Transmisión | Explícita: preparar en `/control` y usar **Mostrar en pantalla > Sorteo**. |

### 3.1 Requerimientos cubiertos

| Requerimiento | Dónde se define |
|---|---|
| Itinerario en vivo, modificable y con marca de lo actual | Sección 6 |
| Sorteo de actividades al azar o elegido a mano | Secciones 5.1 y 5.2 |
| Transmitir el sorteo a `/pantalla` | Sección 5.2, con la opción **Mostrar en pantalla > Sorteo** |
| Participación individual, por equipos o abierta | Secciones 4.3 y 4.4 |
| Puntos por puesto y puntos de participación | Sección 7 |
| Top público con los puntos de cada estudiante | Sección 7.3 |
| Historial con los puntos y cuándo se asignaron | Sección 7.4 |
| Ajustes manuales por problemas técnicos | Sección 7.5 |
| Cambios, cancelaciones y deshacer | Sección 5.5 |

## 4. Conceptos

### 4.1 Actividad

Una actividad es una unidad del evento que se puede sortear, jugar y puntuar. Vive en `state.games` con campos nuevos. Ejemplos: un juego de preguntas, una silla musical, un reto de código, un karaoke.

### 4.2 Tipos

- `juego`: actividad con reglas de juego y, normalmente, ganador.
- `dinamica`: actividad más libre, de participación o espectáculo.
- `reto`: prueba corta con un resultado concreto.

El tipo es una etiqueta visible; no cambia las reglas de sorteo ni de puntaje. Sirve para el itinerario, el catálogo y la sala.

### 4.3 Participación

Cada actividad declara cómo se participa:

- `draw`: el servidor sortea participantes. Puede ser individual o por equipos. Nadie se repite dentro de la misma actividad. Se aplican las reglas actuales de desempate.
- `open`: participa quien quiera. No hay sorteo de personas. El operador registra quiénes participaron y quiénes ganaron al cerrar.

La participación se elige en el catálogo, pero el operador puede cambiarla al preparar el sorteo si la actividad lo permite.

### 4.4 Formatos

Para `draw`:

- `ffa`: se sortean N participantes individuales.
- `teams`: se sortean N participantes y se reparten al azar en T equipos de M integrantes.

Para `open`:

- No hay equipos fijos. El operador puede registrar participantes individuales o grupos en el momento del cierre.

## 5. Flujo

### 5.1 Preparar

En `/control > Actividades`:

1. El operador elige una actividad del catálogo o deja “Al azar”.
2. Elige el formato si corresponde: individual o equipos, cantidad de jugadores, equipos e integrantes.
3. Pulsa **Preparar sorteo**.

El servidor guarda un borrador en `state.draft`:

- La actividad elegida, o la que salió al azar.
- `chosenBy: 'random' | 'manual'`.
- El formato y los cupos.
- La hora de preparación.

El borrador **no** cambia la escena ni el sorteo público. La sala sigue viendo el contador, el itinerario o lo que esté en pantalla. El operador ve el borrador en `/control`.

Si el operador eligió una actividad a mano, la sala igual verá una ruleta y un resultado, como si hubiera sido al azar. El carácter manual queda registrado en `chosenBy` para auditoría, pero no se muestra en `/pantalla`.

### 5.2 Transmitir el sorteo

La transmisión usa la opción que ya existe en `/control`: **Mostrar en pantalla**. La escena **Sorteo** de esa lista es el disparador; no se agrega un botón nuevo como única vía.

1. El operador prepara el sorteo en la pestaña Actividades.
2. El panel muestra: “Preparado: Trivia de Sistemas. La sala sigue viendo: Itinerario.”
3. El operador elige **Mostrar en pantalla > Sorteo** (o la tecla `3`).
4. Si hay un borrador, el servidor lo convierte en el sorteo público, fija `gameStartedAt` y cambia la escena. La ruleta gira en `/pantalla`.
5. Si no hay borrador, la opción solo muestra la escena de Sorteo: el sorteo actual o la pantalla de espera. No inventa un sorteo.

Si hay un borrador, la opción de Sorteo avisa que va a transmitirlo y pide un segundo clic. Así no se dispara por accidente frente al público. El panel de Actividades puede ofrecer un atajo **Mostrar Sorteo** que ejecuta la misma acción, pero la vía principal es la opción existente.

Si la actividad es `draw`:

- Después de que la ruleta de actividad se detiene, el operador pulsa **“Sortear y transmitir jugadores”**.
- El servidor sortea las personas y las reparte en equipos si corresponde.
- Las ruletas de jugadores giran en `/pantalla`, que ya está en la escena Sorteo.
- Si hay desempate, se juega el duelo pixel actual antes de resolver el cupo.

Si la actividad es `open`:

- No hay ruleta de jugadores.
- El operador pulsa **“Publicar actividad”** para mostrar la tarjeta con nombre, descripción y formato dentro de la escena Sorteo.
- La sala participa; el operador registra el resultado al cerrar.

Atajo opcional: **“Sorteo completo”** usa la misma opción de Mostrar en pantalla y, cuando termina la ruleta de actividad, encadena la de jugadores sin una segunda pulsación. No reemplaza la vía principal.

### 5.3 Desarrollar

La actividad ya está en pantalla. Según el formato:

- `draw` + `ffa`: los jugadores sorteados aparecen en sus columnas. El operador marca el 1.º, y opcionalmente 2.º y 3.º.
- `draw` + `teams`: los equipos aparecen agrupados con letra. El operador marca el equipo ganador, y opcionalmente el segundo y el tercero. Cada integrante del equipo recibe los puntos del puesto.
- `open`: el operador registra quiénes participaron. Por defecto se ofrecen todos los presentes, con casillas para desmarcar ausentes. Luego marca el 1.º, 2.º y 3.º; puede seleccionar varias personas en un puesto para registrar un empate o un grupo.

Mientras la actividad está en curso, `/pantalla` muestra:

- El nombre y el tipo de la actividad.
- La descripción o instrucciones, si existen.
- Los participantes o equipos.
- El estado: en curso, cerrando o resultado.

### 5.4 Cerrar y sumar

El cierre es el momento en que se aplican los puntos.

En `/control`, el operador ve:

- El puesto 1.º con un selector de participante o equipo.
- Los puestos 2.º y 3.º opcionales, que puede agregar o quitar.
- La tabla de puntos por puesto, precargada desde la actividad y editable para este cierre.
- Los puntos de participación, precargados y editables.
- Un resumen: “Trivia de Sistemas: 1.º Ana +10, 2.º Beto +5, participación +1 a 12 personas”.

Al pulsar **“Cerrar y sumar”**:

- Se crean las entradas del historial con un `closeId` común.
- Se suman los puntos a cada participante.
- La actividad se marca como cerrada.
- El top se actualiza en todas las pantallas.
- `/pantalla` muestra el resultado y los puntos ganados.

El cierre no se puede hacer dos veces. Si el operador se equivoca, usa **“Deshacer cierre”** (ver 5.5).

### 5.5 Cancelar, repetir y deshacer

- **Cancelar**: descarta el borrador o el sorteo en curso, no toca puntos y devuelve la sala a la escena anterior. Si el sorteo ya se transmitió, `/pantalla` vuelve a la escena que estaba antes.
- **Sortear otra**: descarta el borrador o el resultado actual y vuelve a preparar. Si la actividad ya se transmitió, se puede volver a sortear mientras no haya cierre.
- **Repetir actividad**: una actividad cerrada puede volver a sortearse si su configuración lo permite. Cada sorteo y cada cierre generan su propio `seq` y `closeId`.
- **Deshacer cierre**: revierte todas las entradas del último `closeId`, devuelve los puntos a como estaban y deja la actividad en estado de resultado sin puntos, lista para corregir y volver a cerrar. No borra que la actividad se jugó.
- **Deshacer ajuste manual**: revierte la última entrada manual.

## 6. Itinerario

El itinerario es manual. No avanza solo por el reloj: los eventos se atrasan y la sala no debe ver una actividad que todavía no ocurrió.

Cada bloque tiene:

- `id`, `time`, `title`, `note`.
- `activityId` opcional: la actividad vinculada.
- `activityPending`: `true` cuando el bloque tiene una actividad por definir o sortear.

En `/control > Itinerario`:

- **Anterior**, **Siguiente** y **Marcar ahora** cambian el bloque actual.
- Un selector en **Datos > Itinerario** permite vincular una actividad al bloque o dejarlo `por sortear`.
- **Iniciar actividad** abre `/control > Actividades` con esa actividad ya elegida (o con «Al azar» si el bloque está por sortear). El operador todavía decide cuándo prepararla y transmitirla con **Mostrar en pantalla > Sorteo**.

En `/pantalla`:

- Se ve una ventana de 7 bloques centrada en el actual.
- El bloque actual se invierte y lleva una placa `ahora`.
- Los bloques pasados bajan a tinta 3 y se tachan.
- El siguiente se marca como `siguiente`.
- Si el bloque tiene actividad, se muestra una etiqueta con su nombre. Si está por sortear, la etiqueta dice `por sortear` con borde discontinuo. Cuando el catálogo tenga tipo, la etiqueta podrá mostrar también `juego`, `dinámica` o `reto`.
- Al pie se ve la cuenta hasta el siguiente bloque y una barra de progreso.

Las actividades fuera del itinerario se preparan y transmiten igual desde la pestaña Actividades, con `itineraryId: null`.

Si se edita el itinerario, se conserva el bloque actual por `id` y se conservan los vínculos `activityId` que sigan existiendo. Si se elimina un bloque, su actividad no se borra: solo se pierde el vínculo.

## 7. Puntos

### 7.1 Tabla por puesto

Cada actividad tiene `pointsByPlace`, un arreglo de enteros:

```js
pointsByPlace: [10, 5, 2] // 1.º, 2.º, 3.º
```

- El largo puede ser de 1 a 5 puestos.
- El valor de cada puesto puede ser 0.
- Al cerrar, el operador puede editar la tabla solo para ese cierre. La tabla del catálogo queda como valor por defecto.
- Si un puesto no se registra, ese valor no se aplica.
- En equipos, cada integrante del equipo del puesto recibe los puntos correspondientes.
- Si dos participantes empatan en un puesto, se puede registrar el mismo puesto para ambos; cada uno recibe los puntos. Para evitar duplicados, el operador usa “Agregar al mismo puesto”.

### 7.2 Participación

`participationPoints` es opcional y vale 0 por defecto.

- Se aplica a cada participante registrado, además de los puntos de su puesto.
- En una actividad abierta, se aplica a todos los que el operador marcó como participantes.
- En una actividad sorteada, se aplica a todos los jugadores sorteados.
- Si el operador no quiere dar puntos por participar, deja 0.

El historial separa las entradas:

- `Trivia de Sistemas · 1.º`: +10.
- `Trivia de Sistemas · participación`: +1.

Así se entiende de dónde salió cada punto.

### 7.3 Top en vivo

La escena **Leaderboard** de `/pantalla`:

- Muestra las primeras N posiciones, configurable en `/control` (3 a 15; por defecto 10).
- Solo muestra participantes con puntos distintos de 0.
- Ordena por puntos y, en empate, por nombre.
- Cuando un cierre cambia puntos, la fila afectada pasa a ámbar un momento y se reordena con la animación actual.
- Si no hay puntos todavía, muestra “Todavía nadie tiene puntos”.

El top es público. No muestra el historial ni los motivos de los ajustes.

### 7.4 Historial

El historial completo queda en `/control > Leaderboard`.

Cada fila de participante se puede abrir para ver:

- Fecha y hora de cada movimiento.
- Actividad y puesto, si viene de un cierre.
- Puntos sumados o restados.
- Motivo, si es un ajuste manual.
- Si el movimiento pertenece a un cierre, el resto de los movimientos de ese `closeId`.

El historial no se publica en `/pantalla`.

### 7.5 Ajustes manuales

El admin puede sumar o restar puntos cuando hay un problema técnico o una corrección.

- Comando: `points.adjust({ id, delta, note })`.
- `delta` entre -100 y 100, distinto de 0.
- `note` obligatoria, máximo 120 caracteres.
- Se guarda con `kind: 'manual'`, `ts` y el nombre del participante.
- Se ve en el historial como “Ajuste manual: <motivo>”.
- Los botones rápidos de +1, +5 y -1 también registran un motivo por defecto (“Ajuste rápido”) para que nunca haya puntos sin rastro.

### 7.6 Deshacer

- `points.undo` revierte la última entrada.
- Si la última entrada pertenece a un cierre, revierte todo el grupo `closeId`, no solo un participante.
- Si es un ajuste manual, revierte solo ese ajuste.
- Deshacer un cierre deja la actividad en `result` sin puntos, para corregir y volver a cerrar.
- No se borran entradas del historial: se agrega un movimiento de corrección cuando hace falta.

## 8. Pantalla y control

### 8.1 `/pantalla`

La escena de sorteo se reutiliza para la actividad:

- **Borrador**: no se muestra. La sala sigue en la escena actual.
- **Sorteo transmitido**: ruleta de actividad; después, ruletas de jugadores si corresponde.
- **Actividad publicada**: tarjeta con nombre, tipo, descripción y formato.
- **En curso**: participantes o equipos, con la actividad en el encabezado.
- **Resultado**: podio con 1.º, 2.º y 3.º, puntos ganados y, si hay, participación.
- **Cierre**: el top refleja los puntos nuevos.

Reglas visuales:

- Sin colores, fuentes, sombras ni radios nuevos.
- Se reutilizan `reel.js`, `fx.js` y los sonidos actuales.
- El ámbar solo marca lo que cambió.
- Con movimiento reducido, la ruleta resuelve sin giro y el resultado aparece sin animación.
- Una pantalla que entra tarde usa los tiempos del servidor para saltar al punto correcto: si el sorteo ya terminó, muestra el resultado; si el cierre ya ocurrió, muestra el top actualizado.
- La transición entre escenas se mantiene; `dvd` sigue sin salir antes del Sorteo.

### 8.2 `/control`

Pestañas:

- **Contador**
- **Itinerario**
- **Actividades**
- **Leaderboard**
- **Premios Sistemas**
- **Datos**

La lista **Mostrar en pantalla** conserva la escena **Sorteo**: esa entrada es la que transmite el borrador. La pestaña **Actividades** es donde se prepara y se cierra; no reemplaza la lista de escenas.

En **Actividades**:

- Catálogo resumido con tipo y formato.
- Selector “Al azar” o actividad concreta.
- Formato: individual o equipos; jugadores, equipos e integrantes.
- **Preparar sorteo**.
- Resumen del borrador: “Preparado: X. La sala sigue viendo: Itinerario.”
- Aviso: “Para transmitirlo, usa **Mostrar en pantalla > Sorteo**.”
- **Mostrar en pantalla > Sorteo** es la acción de transmisión. Si hay borrador, lo convierte en sorteo público, guarda `returnScene` y pide confirmación; si no, solo muestra la escena. La tecla `3` hace lo mismo.
- Atajo opcional **Mostrar Sorteo** dentro del panel, que ejecuta la misma acción.
- **Sortear y transmitir jugadores** cuando la actividad lo requiere.
- **Publicar actividad** para las abiertas.
- **Sortear otra**, **Cancelar**.
- Resultado: selectores de 1.º, 2.º y 3.º; tabla de puntos editable; participación.
- **Cerrar y sumar**.
- **Deshacer cierre**.

En **Itinerario**:

- Anterior, Siguiente, Marcar ahora.
- Vincular actividad.
- Iniciar actividad del bloque.

En **Leaderboard**:

- Top N.
- Buscar participante.
- Historial por participante.
- Ajuste manual con motivo.
- Deshacer.

En **Datos**:

- Editor de actividades: nombre, tipo, descripción, formato, modo, jugadores/equipos, tabla de puntos, participación, duración y materiales.
- Importar participantes.
- Itinerario.
- Los juegos actuales se migran a actividades con `type: 'juego'`, `format: 'draw'` y `pointsByPlace: [points]`.

La vista previa de `/control` sigue mostrando `/pantalla?preview=1` y refleja la escena pública, no el borrador. El borrador se ve en el panel de control; la escena pública cambia recién con **Mostrar en pantalla > Sorteo**.

## 9. Modelo de datos

### 9.1 `state.games`

Se mantiene el nombre `games`. Se agregan estos campos:

```js
{
  id,
  name,
  type: 'juego' | 'dinamica' | 'reto',
  desc,
  format: 'draw' | 'open',
  mode: 'ffa' | 'teams',
  players,
  teams,
  perTeam,
  pointsByPlace: [10, 5, 2],
  participationPoints: 0,
  durationMin,
  materials,
  played
}
```

Compatibilidad: un `games` viejo con `points` se normaliza a `pointsByPlace: [points]`, `type: 'juego'`, `format: 'draw'` y `participationPoints: 0`.

### 9.2 `state.draft`

Solo visible para `/control`. La vista pública lo elimina.

```js
draft: null | {
  gameId,
  chosenBy: 'random' | 'manual',
  mode: 'ffa' | 'teams',
  players,
  teams,
  perTeam,
  preparedAt
}
```

### 9.3 `state.draw`

Se mantiene `draw` y su forma actual, con el resultado ampliado:

```js
draw: null | {
  seq,
  phase: 'game' | 'published' | 'players' | 'result',
  chosenBy: 'random' | 'manual',
  returnScene: 'contador' | 'itinerario' | 'sorteo' | 'leaderboard' | 'premios',
  gameStartedAt,
  playersStartedAt,
  publishedAt,
  game: { ...snapshot },
  players: [{ participantId, name, team, slot }],
  tie,
  result: {
    placements: [{ place, participantIds, team }],
    participantIds: [],
    pointsByPlace: [10, 5, 2],
    participationPoints: 0,
    closeId,
    closedAt
  }
}
```

- `chosenBy` conserva si la actividad salió al azar o se eligió a mano. La vista pública lo elimina.
- `publishedAt` registra cuándo se publicó una actividad abierta; antes de eso, `/pantalla` no recibe la actividad.
- `returnScene` guarda la escena que estaba en `/pantalla` al transmitir, para que **Cancelar** vuelva ahí.
- `placements` guarda el podio. Para equipos, `team` y los integrantes salen de `players`.
- `participantIds` guarda quiénes participaron, para los puntos de participación.
- `closeId` agrupa las entradas del historial de ese cierre.
- El `winner` actual se deriva de `placements[0]`; la pantalla se adapta a `result`.

### 9.4 `state.log`

Se mantiene la forma actual y se agregan campos:

```js
{
  id,
  ts,
  kind: 'game' | 'manual',
  gameId,
  closeId,
  place,
  label,
  changes: [{ participantId, name, delta }],
  note
}
```

- Un cierre genera una entrada por participante y por concepto (puesto o participación).
- Un ajuste manual genera una entrada con `kind: 'manual'` y `note`.
- El historial se muestra solo en `/control`.

## 10. Comandos

### Catálogo

- `games.set({ games })` — guarda el catálogo extendido.
- `games.resetPlayed()` — marca todas como no jugadas.

### Sorteo

- `draw.prepare({ gameId, mode, players, teams, perTeam })` — crea el borrador. No cambia la escena ni el sorteo público.
- `scene.set({ scene: 'sorteo' })` — es la opción **Mostrar en pantalla > Sorteo**. Si hay borrador, lo transmite: pasa a `draw`, fija `gameStartedAt`, guarda `returnScene` y cambia la escena. Si no hay borrador, solo muestra la escena de Sorteo.
- `draw.transmit()` — función interna que ejecuta la transmisión anterior; la interfaz la llama desde `scene.set` cuando hay borrador.
- `draw.players()` — sortea y transmite los jugadores. Solo para `format: 'draw'`.
- `draw.publish()` — publica la tarjeta de la actividad abierta.
- `draw.redraw()` — descarta el resultado actual y vuelve a preparar.
- `draw.cancel()` — cancela el borrador o el sorteo y vuelve a `draw.returnScene`.
- `draw.close({ placements, pointsByPlace, participationPoints, participantIds })` — registra el resultado y suma los puntos.
- `draw.undoClose()` — revierte el último cierre y deja la actividad en resultado sin puntos.

### Puntos

- `points.adjust({ id, delta, note })` — ajuste manual con motivo.
- `points.undo()` — revierte la última entrada o el último cierre completo.

### Itinerario

- `itinerary.set({ items })` — incluye `activityId` por bloque.
- `itinerary.current({ index })` — marca el bloque actual.

Los nombres `draw.game` y `draw.winner` actuales se conservan como alias durante la migración para no romper las pruebas ni el estado guardado. `draw.transmit` se llama desde `scene.set` cuando hay borrador; la opción visible para el operador sigue siendo **Mostrar en pantalla > Sorteo**.

## 11. Casos límite

- **No hay participantes suficientes**: `draw.prepare` y `draw.players` fallan con un mensaje claro antes de transmitir. La sala no ve un sorteo roto.
- **Actividad elegida a mano**: la sala ve la ruleta igual. `chosenBy: 'manual'` queda solo en `/control`.
- **Cancelar después de transmitir**: la sala vuelve a la escena anterior; no se suman puntos.
- **Cerrar sin ganador**: no se permite. El 1.º es obligatorio.
- **Puesto sin participantes suficientes**: los puestos 2.º y 3.º son opcionales; si no hay, no se aplican.
- **Empate en un puesto**: se permite registrar el mismo puesto para varios participantes o equipos. Cada uno recibe los puntos.
- **Actividad abierta con muchos presentes**: el operador puede usar “Todos los presentes” y desmarcar ausentes. El historial solo guarda a los marcados.
- **Participante ausente al cerrar**: se puede desmarcar antes de cerrar; si ya se cerró, se corrige con un ajuste manual.
- **Deshacer un cierre**: revierte todos los puntos del grupo y deja la actividad lista para corregir. No borra que se jugó.
- **Repetir una actividad**: cada sorteo tiene su `seq`; cada cierre su `closeId`. No se mezclan historiales.
- **Pantalla que entra tarde**: si el sorteo ya terminó, muestra el resultado; si el cierre ya ocurrió, muestra el top actualizado.
- **Cambio de escena durante el sorteo**: la escena pública cambia, pero el sorteo conserva su estado y sus tiempos. Al volver a Sorteo, la pantalla salta al punto que corresponde. Para descartarlo, se usa Cancelar.
- **Movimiento reducido**: sin giro ni duelo; el resultado se revela sin animación.
- **Vista previa de `/control`**: no transmite nada; solo muestra lo que ya está público.

## 12. Catálogo de ejemplo

Estos datos son de ejemplo y deben marcarse como tales hasta que el operador cargue el catálogo real.

| Actividad | Tipo | Participación | Formato | Puntos |
|---|---|---|---|---|
| Trivia de Sistemas | reto | abierta | individual | 10, 5, 2 |
| Silla musical | dinámica | sortea | individual, 8 jugadores | 10, 5, 2 |
| Pictionary técnico | juego | sortea | equipos, 3 de 2 | 10, 5, 2 |
| Karaoke | dinámica | abierta | individual | 10, 5, 2 |
| Adivina el output | reto | sortea | individual, 5 jugadores | 10, 5, 2 |

Cómo se juega cada una, como ejemplo editable:

- **Trivia de Sistemas**: el operador hace preguntas de la carrera al público; quien responde primero suma. Al cerrar se marcan los tres primeros puestos entre los participantes.
- **Silla musical**: se sortean 8 jugadores, suena la música y se quitan sillas hasta que queda uno. Al cerrar se registra el 1.º, 2.º y 3.º.
- **Pictionary técnico**: se sortean 6 jugadores en 3 equipos de 2; cada equipo dibuja un concepto y los demás adivinan. Al cerrar se marca el equipo ganador y, si se quiere, el segundo y el tercero.
- **Karaoke**: participa quien quiera; el operador anota a los valientes y al final elige el podio. La participación puede dar puntos extra.
- **Adivina el output**: se sortean 5 jugadores y se muestra un fragmento de código; gana quien acierta la salida. Se registra el podio.

El operador puede cambiar nombres, reglas, formatos y puntos desde `/control > Datos`. El catálogo real se carga antes del evento.

El evento de ejemplo pasa a llamarse **Premios Sistemas**. La marca del producto sigue siendo Chocoweb.

## 13. Implementación

### Fase 1. Documento y contrato

- Crear `ACTIVIDADES.md` en la raíz.
- Actualizar `README.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/surfaces/public-pantalla-html.md` y `AGENTS.md`.

### Fase 2. Servidor

- Extender `games` y normalizar el estado viejo.
- Agregar `draft`.
- Extender `draw` con `result`, `placements`, `closeId`.
- Implementar `draw.prepare`, la transmisión desde `scene.set` cuando hay borrador (**Mostrar en pantalla > Sorteo**), `draw.publish`, `draw.cancel`, `draw.close`, `draw.undoClose`.
- Implementar `points.adjust` con motivo.
- Ajustar `undoLast` para revertir cierres completos.
- Asegurar que `view()` elimine `draft` y `chosenBy` para la pantalla pública.
- Pruebas nuevas y actualización de las existentes.

### Fase 3. Control

- Pestaña Actividades con preparar, aviso y atajo de **Mostrar en pantalla > Sorteo**, jugadores, publicar, cerrar, cancelar y deshacer.
- Editor de actividades en Datos.
- Vínculo de actividad en Itinerario.
- Historial por participante y ajuste manual en Leaderboard.
- Botones y estados de espera sincronizados con los tiempos del servidor.

### Fase 4. Pantalla

- Subestados de la actividad: sorteo, publicada, en curso, resultado.
- Podio y puntos.
- Actualización del top.
- Movimiento reducido y entrada tardía.

### Fase 5. Pulido y verificación

- Transiciones y sonidos existentes.
- Accesibilidad: foco, etiquetas, `aria-live`.
- Responsive de `/control` a 390 px.
- Consola limpia.

## 14. Pruebas y verificación

### Pruebas automáticas

- `draw.prepare` no cambia `scene`, `draw` ni la vista pública.
- `scene.set({ scene: 'sorteo' })` con borrador transmite: crea `draw`, fija `gameStartedAt` y guarda `returnScene`.
- `scene.set({ scene: 'sorteo' })` sin borrador no crea `draw`; solo cambia la escena.
- La vista pública no incluye `draft` ni `draw.chosenBy`; la de control sí.
- Sorteo al azar y elegido a mano.
- Sorteo de jugadores sin repetidos, con equipos y con desempate.
- Actividad abierta sin ruleta de jugadores.
- Cierre con 1.º, 2.º y 3.º; puntos por puesto y participación.
- `closeId` agrupa las entradas.
- `draw.undoClose` revierte todo el cierre y reabre el resultado.
- `points.adjust` exige motivo y queda en el historial.
- El historial no se publica.
- El itinerario conserva el bloque actual y el vínculo al reordenar.
- Persistencia del estado con los campos nuevos.
- Compatibilidad con un `state.json` viejo.

### Verificación manual

- `npm test`.
- Detector de impeccable: `[]`.
- Playwright a 1920×1080, 1280×1024 y 1280×720.
- `/control` a 390 px sin desbordamiento horizontal.
- `?preview=1` no transmite.
- Movimiento reducido: sin giro, sin duelo, resultado directo.
- Cero errores de consola.
- El audio se mide; no se audita.

## 15. Abierto

- Catálogo real de actividades: lo carga el operador.
- Contenido y mecánica de “Premios Sistemas”: sin definir.
- Si el operador quiere un atajo “Sorteo completo” o prefiere la pausa entre actividad y jugadores. Se implementa el atajo, pero la pausa y **Mostrar en pantalla > Sorteo** son la vía principal.
- Si el top debe mostrar todas las posiciones o solo las primeras N. Se mantiene el top N actual.
- Si las actividades abiertas deben registrar a todos los presentes por defecto. Se ofrece “Todos los presentes” con opción de desmarcar.
- Si un empate en una actividad abierta se resuelve con un duelo. En esta versión lo decide el operador; el duelo queda para el sorteo de personas.
