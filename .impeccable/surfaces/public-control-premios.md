---
version: 1
slug: "public-control-premios"
primary_target: "public/control.html"
related_targets: ["public/control/assets/control.js", "public/control/assets/control.css"]
---

# Surface brief: cartas de Premios Sistemas en /control

## Mode

Operate. El operador consulta las categorías y mantiene el control explícito sobre ganadores y revelado.

## Audience and job

El operador prepara los Premios Sistemas desde `/control`. Debe reconocer las categorías en una cuadrícula y completar los ganadores desde el formulario existente.

## Requirements

- Mostrar las 37 categorías en el mismo orden del Excel.
- Cada carta tiene un espacio vacío para imagen arriba y el nombre de la categoría abajo.
- Cada carta es seleccionable; al elegirla, `/pantalla` muestra el enfrentamiento de esa categoría y la carta activa se invierte.
- Al elegir una categoría, el servidor sortea el lado del ganador; el estado compartido conserva la posición hasta elegir otra categoría, y el ámbar al revelar sigue al ganador.
- Mantener debajo el formulario que edita categoría y ganador, y revela u oculta premios.
- Usar el sistema existente: negro cacao, cacao elevado, blanco, Press Start 2P y VT323; sin radios, sombras ni nuevos colores.
- Refluir la cuadrícula en pantallas estrechas sin desbordamiento horizontal.

## Open decisions

- Las imágenes se incorporarán después.
