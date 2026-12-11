---
version: 1
slug: "public-control-premios"
primary_target: "public/control.html"
related_targets: ["public/control/assets/control.js", "public/control/assets/control.css"]
---

# Premios Sistemas en /control

## Modo y tarea

El operador selecciona una de las categorías, carga las dos fotos y revela al ganador desde la parte superior. Las categorías, el ganador y el segundo puesto se editan al final del panel.

## Requisitos

- Conservar las 37 categorías iniciales y su orden. Las cartas muestran una miniatura si hay foto.
- Al seleccionar una categoría, la carta se invierte y la sala ve una foto sin nombre. Revelar sustituye la vista por la foto del ganador y su nombre en ámbar.
- Aceptar PNG, JPG y WebP con un máximo de 8 MB por foto. Guardar las imágenes en la carpeta de datos del servidor.
- Mantener los botones y campos en cacao, con texto blanco, líneas rectas y las dos fuentes pixel. La cuadrícula se adapta sin desbordamiento horizontal.
