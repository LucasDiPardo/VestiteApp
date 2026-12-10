# Vestite · Probador de ropa 2D

Web app para cargar tu ropa, probártela sobre una foto tuya y armar combinaciones.
Todo corre en el navegador y se guarda **solo en tu dispositivo** (IndexedDB). No hay backend.

## Cómo correrlo en tu compu

Necesitás [Node.js](https://nodejs.org/) 20 o más nuevo.

```bash
git clone https://github.com/LucasDiPardo/VestiteApp.git
cd VestiteApp
npm install
npm run dev
```

Abrí http://localhost:5173 en Chrome o Edge.

Para probarlo desde el celular en la misma red Wi‑Fi: `npm run dev -- --host` y abrí la dirección "Network" que aparece.

Otros comandos: `npm run build` (versión optimizada en `dist/`), `npm run preview` (sirve esa versión).

## Cómo se usa

1. **Armario → Agregar prendas.** Sacá una foto de cada prenda estirada sobre la cama, desde arriba y con buena luz. Elegí categoría y estilo y tocá **Quitar fondo**.
   - *IA (más preciso)*: modelo que corre en tu navegador. La primera vez descarga ~40 MB; después queda en caché.
   - *Simple (fondo liso)*: sin descargas, borra el color de la cama. Sirve cuando el fondo es parejo.
2. **Probador → Subir foto de cuerpo entero** (de frente, brazos un poco separados, fondo liso).
3. Tocá prendas de la izquierda para ponértelas. Arrastrá, agrandá con las esquinas, rotá, espejá, traé adelante/atrás. Las flechas del teclado mueven fino.
4. **Guardar outfit** y después verlos en **Mis outfits**.
5. **Sugerencias** arma combinaciones automáticas por color y estilo.

## Estructura

```
src/
  domain/      Modelo (prendas, outfits, categorías, posiciones). Sin dependencias de UI.
  storage/     Repositorios sobre IndexedDB. Único lugar que sabe dónde se guardan los datos.
  services/    Lógica: quitado de fondo, color, sugerencias, utilidades de imagen.
  state/       Estado global de la app (React context).
  components/  Pantallas y componentes.
```

Las posiciones de las prendas se guardan normalizadas (0..1 respecto de la foto), así un outfit se ve igual en cualquier tamaño de pantalla.
El quitado de fondo está detrás de la interfaz `BackgroundRemover`, para poder cambiar de motor sin tocar el resto.

## Licencias a tener en cuenta

`@imgly/background-removal` es **AGPL‑3.0**. Para uso personal no hay problema; si se vende a tiendas hay que
comprar su licencia comercial o reemplazar el motor (ver `src/services/backgroundRemoval.ts`).
