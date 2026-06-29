# Design: Gameplay Improvements v1.1
**Fecha:** 2026-06-15  
**Estado:** Aprobado

---

## Contexto

El juego ya está en producción en Google Play. Se necesitan 4 mejoras para: (1) corregir el link de descarga en los shares, (2) afinar la dificultad del modo target, (3) mejorar la calidad y originalidad de los castigos del modo party, y (4) aumentar la viralidad añadiendo tarjeta visual al compartir resultados.

---

## Cambio 1: Link de compartir → Play Store

**Problema:** Al compartir resultados, el link apunta a GitHub Pages y Vercel en lugar de la app real.

**Solución:** Reemplazar todas las URLs de share en `src/App.tsx` por el link de Play Store:
```
https://play.google.com/store/apps/details?id=com.scrollchallenge.game&pcampaignid=web_share
```

**Archivos afectados:** `src/App.tsx` — buscar y reemplazar las 3 ocurrencias:
- `https://diegocalleb.github.io/Scroll-Challenge/` (línea ~388)
- `https://scroll-challenge.vercel.app` (líneas ~1840, ~1843)

---

## Cambio 2: Umbral de acierto 95%

**Problema:** Actualmente solo el 100% se considera bullseye. Cualquier resultado inferior, aunque sea 99%, se trata como fallo. Esto es demasiado exigente.

**Solución:** Cambiar el umbral de "acierto" de 100% a ≥95%.

**Reglas nuevas:**
- `score >= 95%` → jugada válida / acierto (visual de éxito, texto positivo)
- `score < 95%` → fallo / cerca pero no suficiente
- `score === 0%` (sobrepasó el target) → sigue siendo fallo total

**Impacto en lógica de multijugador** (`src/App.tsx`, líneas ~2269-2288):
- Antes: busca `score === 100` primero, luego mejor %
- Después: busca `score >= 95` primero, de entre esos gana el mayor %. Si nadie llega a 95%, gana el mayor % (comportamiento actual sin cambios)

**Impacto en daily challenge:**
- Si el mejor intento del día ≥ 95%, mostrar como "completado" (badge visual de éxito)
- El streak ya funciona por días jugados (no por nota), no necesita cambios

**Constante a definir:**
```typescript
const TARGET_HIT_THRESHOLD = 95; // % mínimo para considerar acierto en modo target
```

---

## Cambio 3: Castigos renovados

**Criterio:** Solo castigos ejecutables dentro del grupo. Nada que involucre terceros (llamadas, mensajes). Sin referencias ofensivas.

### Kids (6-12) — 18 castigos
Absurdos, físicos, sin vergüenza social:
1. Imita a un pingüino caminando por la habitación y volviendo
2. Haz tu mejor imitación de un anuncio de televisión durante 20 segundos
3. Cuenta hasta 20 alternando voz normal y voz de robot
4. Actúa como si el suelo fuera lava durante los próximos 30 segundos
5. Haz 5 saltos con los brazos abiertos y grita "¡Soy un pájaro!"
6. Describe lo que ves en la habitación usando solo sonidos de animales
7. Canta el título de tu película favorita con voz operística
8. Haz tu mejor cara de foto de pasaporte durante 10 segundos sin reírte
9. Actúa como si fueras un robot con batería baja durante 30 segundos
10. Inventa un baile de 15 segundos para la canción del "soy un monstruo"
11. Mueve los labios sin hacer sonido mientras otro lee esto en voz alta
12. Haz que el jugador a tu izquierda adivine qué animal estás imitando
13. Di "supercalifragilísticoespialidoso" tan rápido como puedas 3 veces
14. Imita a un dinosaurio intentando coger el teléfono con sus bracitos cortos
15. Haz que alguien del grupo te tome una foto con tu mejor pose de superhéroe
16. Explica las reglas del juego como si fueras un presentador de televisión muy emocionado
17. Actúa como si acabaras de ver algo increíble fuera de la ventana durante 20 segundos
18. Haz el gesto de "cámara lenta" mientras finges que marcan un gol

### Teens (13-17) — 18 castigos
Vergüenza social interna al grupo, humor generacional:
1. Da un discurso de 30 segundos como si acabaras de ganar un Oscar por perder este juego
2. Haz una pose de foto de perfil durante 10 segundos y aguanta sin reírte
3. Explica qué es Tik Tok a alguien mayor del grupo como si fuera arqueología
4. Actúa como un NPC de videojuego que sigue repitiendo la misma frase
5. Haz tu mejor lip sync de 15 segundos a una canción que elija el grupo
6. Describe tu vida usando solo emojis... pero en voz alta, diciendo el nombre del emoji
7. Actúa como si el resto del grupo fueran tus fans y acabaras de salir al escenario
8. Da las gracias por el castigo con un discurso de aceptación de 20 segundos
9. Haz una crítica cinematográfica de la última vez que perdiste algo
10. Actúa como influencer intentando vender el primer objeto que veas en la habitación
11. Haz 3 preguntas filosóficas seguidas con cara muy seria
12. Imita el modo en que cada jugador del grupo sujetaría un bolígrafo
13. Cuenta un cotilleo inventado sobre un personaje de ficción con toda la seriedad del mundo
14. Da una charla motivacional de 30 segundos sobre la importancia de perder
15. Actúa como si fueras el protagonista de una serie justo antes del giro de guion final
16. Haz tu propia versión del baile de un videojuego que elija el grupo
17. Explica por qué has perdido usando términos científicos inventados
18. Imita cómo reaccionaría tu yo de 5 años al ver que has perdido

### Adults (18+) — 20 castigos
Humor ácido, ambiente de fiesta, vergüenza social divertida sin involucrar externos:
1. Actúa como el dueño del local durante 2 minutos: tú decides dónde se sienta cada uno
2. Haz una pedida de matrimonio al jugador a tu derecha usando solo lo que tengas en los bolsillos
3. Cuenta una historia que empiece por "solo fue una vez, lo juro" en 30 segundos
4. Imita a un sommelier describiendo el agua que haya en la mesa con toda la seriedad
5. Da un brindis de 30 segundos en honor al jugador que más te ganó esta noche
6. Actúa como si acabaras de ver el menú del restaurante más caro del mundo
7. Elige a alguien del grupo y dale el mejor consejo de vida que se te ocurra ahora mismo
8. Haz un monólogo de 30 segundos sobre por qué perder este juego fue en realidad una victoria
9. Baila con la silla durante 20 segundos como si fuera tu pareja de baile oficial
10. Explica tu estrategia en el juego como si fueras un entrenador de fútbol en rueda de prensa
11. Haz 10 flexiones... o negocia con el grupo cuántas de verdad vas a hacer
12. Actúa como un detective de película describiendo misteriosamente por qué perdiste
13. Presenta al jugador de tu izquierda como si fuera el protagonista de una película de acción
14. Inventa un eslogan publicitario para el grupo de esta noche y véndelo en 20 segundos
15. Haz tu mejor imitación de cómo crees que juegaría cada persona del grupo al fútbol
16. Cuenta en 30 segundos la excusa más elaborada posible para explicar tu rendimiento
17. Elige una canción y cántale el estribillo al jugador que más ha ganado esta noche
18. Actúa como si fueras el juez de un talent show valorando el rendimiento del grupo
19. Describe el bar/local donde estáis como si fuera una atracción turística de cinco estrellas
20. Haz una imitación del jugador que más ha ganado esta noche celebrando un gol

### Mixed (todas edades) — 18 castigos
Sin referencias a bebida, edad o contexto. Ejecutables en cualquier grupo:
1. Haz tu mejor pose de estatua durante 15 segundos sin moverte
2. Di el nombre de 10 países en menos de 10 segundos
3. Cuenta hasta 30 en otro idioma (el que mejor sepas o el que peor sepas)
4. Imita a un presentador del tiempo explicando el clima de la habitación
5. Haz que alguien del grupo adivine qué canción estás tarareando
6. Describe a cada jugador del grupo con una sola palabra en 20 segundos
7. Actúa como si fueras un robot que acaba de aprender a saludar a humanos
8. Haz una reverencia digna de premio de teatro y aguanta 5 segundos
9. Imita al jugador que más risas ha dado esta partida
10. Da las instrucciones para hervir agua como si fuera la receta más complicada del mundo
11. Actúa como guía turístico describiendo la mesa de juego como si fuera un monumento histórico
12. Inventa un superpoder directamente relacionado con perder y explícalo en serio
13. Haz una mímica de la jugada que acabas de perder para que el grupo la adivine
14. Describe tu estrategia perdedora como si fuera la táctica más avanzada del mundo
15. Canta el jingle de cualquier anuncio y para justo cuando el grupo adivine cuál es
16. Actúa como si acabaras de recibir un Oscar de consolación por tu rendimiento
17. Explica en 20 segundos por qué en realidad eras el favorito para ganar
18. Haz la mímica de un deporte que elija el grupo durante 15 segundos

---

## Cambio 4: Tarjeta visual al compartir

**Objetivo:** Al compartir resultados, generar y compartir una imagen PNG en lugar de solo texto. Aumenta la viralidad y el aspecto visual en redes sociales y chats.

**Implementación técnica** (sin dependencias nuevas):

### Paso 1: Crear `generateShareCard(cardData): Promise<File | null>`
```typescript
interface ShareCardData {
  mode: 'dive' | 'time' | 'target' | 'daily';
  score: number;         // % en target/daily, cm en dive/time
  targetDepth?: number;  // solo en target/daily
  attempts?: { score: number }[];  // solo en daily
  isRecord?: boolean;
}
```

La función:
1. Crea un `<canvas>` 1080×1080 off-screen
2. Dibuja con `canvas.getContext('2d')`:
   - Fondo: gradiente oscuro (#0a0a1a → #1a1a3a)
   - Título: "Scroll Challenge" (blanco, arriba centrado)
   - Badge de modo: rectángulo con color por modo
   - Número grande: profundidad o % de acierto (fuente grande, color acento)
   - Para daily: barra visual de intentos (rectángulos de color)
   - Si isRecord: texto "NUEVO RÉCORD" con color dorado
   - Pie: link de Play Store (texto pequeño, gris)
3. `canvas.toBlob()` → `new File([blob], 'scroll-result.png', { type: 'image/png' })`
4. Retorna el `File` o `null` si falla

### Paso 2: Refactorizar `shareText()`
```typescript
async function shareResult(
  title: string,
  text: string,
  cardData: ShareCardData,
  fallbackAlert: string
)
```

Flujo:
1. `generateShareCard(cardData)` → `file`
2. Si `file` y `navigator.canShare?.({ files: [file] })`:
   → `navigator.share({ title, text, files: [file] })`
3. Elif `Share.canShare()` (Capacitor sin soporte de archivos):
   → `Share.share({ title, text, url: PLAYSTORE_URL })`
4. Elif `navigator.share`:
   → `navigator.share({ title, text, url: PLAYSTORE_URL })`
5. Else:
   → `navigator.clipboard.writeText(text + '\n' + PLAYSTORE_URL)`
   → alert(fallbackAlert)

### Paso 3: Actualizar llamadas a `shareText()`
Las llamadas actuales en líneas ~1822-1846 y ~353-389 pasan a `shareResult()` con el `cardData` correspondiente construido en contexto.

---

## Verificación

1. **Link:** Compartir desde cualquier modo → el texto/URL apunta a Play Store
2. **Umbral 95%:** En target mode, llegar a 97% muestra indicador de éxito. En multijugador, el de 98% gana al de 96% cuando ambos superan 95%. Si nadie llega a 95%, gana el mejor %.
3. **Castigos:** Abrir modo party → seleccionar rango de edad → perder → verificar que el castigo asignado corresponde al rango y que no hay referencias a llamadas o contacto con terceros
4. **Tarjeta visual:** Compartir resultado → verificar que se abre el diálogo nativo con imagen adjunta. En dispositivos sin soporte, cae en share de texto.

---

## Archivos a modificar

- `src/App.tsx` — único archivo (toda la lógica está aquí):
  - Líneas ~388, ~1840, ~1843: URLs
  - Líneas ~616-619: cálculo de score (añadir lógica de threshold)
  - Líneas ~2269-2288: lógica de ganador en multijugador
  - Líneas ~2291-2440: contenido de castigos (reemplazar completamente)
  - Líneas ~353-389: función `shareText()` → `shareResult()` + `generateShareCard()`
  - Líneas ~1822-1846: llamadas a share
