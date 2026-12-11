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
- Al seleccionar una categoría, la carta se invierte y la sala ve las dos fotos sin marco, con el nombre debajo. Revelar inicia el redoble y luego muestra la foto, el sticker y el nombre del ganador.
- Aceptar fotos PNG, JPG y WebP y un sticker opcional PNG, WebP o GIF por finalista, hasta 8 MB por archivo. En Vercel, guardar los archivos en Supabase Storage.
- Al seleccionar una de las diez categorías habilitadas, mostrar los controles de su apuesta junto al botón de revelar. Al iniciar el redoble, cerrar esa ronda. Al mostrar el resultado, repartir el pozo.
- Mantener los botones y campos en cacao, con texto blanco, líneas rectas y las dos fuentes pixel. La cuadrícula se adapta sin desbordamiento horizontal.
