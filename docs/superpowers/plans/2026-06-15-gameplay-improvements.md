# Gameplay Improvements v1.1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the share link, soften the 95% scoring threshold, rewrite punishments with more original content, and add a visual share card on supported devices.

**Architecture:** All changes are in a single file (`src/App.tsx`). Two new module-level constants (`PLAYSTORE_URL`, `TARGET_HIT_THRESHOLD`) drive the link and scoring changes. One new function (`generateShareCard`) handles canvas drawing. The existing `shareText` helper is kept; a new `shareResult` wrapper calls the card generator and falls back to text-only share.

**Tech Stack:** React 19, TypeScript, Web Canvas API, Capacitor Share API, Web Share API v2 (files)

---

## Task 1: Add module-level constants and fix share URLs

**Files:**
- Modify: `src/App.tsx` — lines ~353–389 (shareText, shareDailyResult) and ~1837–1843 (handleShare)

- [ ] **Step 1: Add two constants at the top of the file, just before the `shareText` function (around line 353)**

```typescript
const PLAYSTORE_URL = 'https://play.google.com/store/apps/details?id=com.scrollchallenge.game&pcampaignid=web_share';
const TARGET_HIT_THRESHOLD = 95; // % mínimo para considerar acierto en modo target/golf
```

- [ ] **Step 2: Update `shareDailyResult` (line 388) — replace the hardcoded GitHub URL**

Find:
```typescript
const text = `⛳ Scroll Challenge · Daily #${cfg.dayNumber}\n${t('targetHit')} GOLF · ${cfg.targetDepth}cm\n${bar} ${scoreLabel}\n\nhttps://diegocalleb.github.io/Scroll-Challenge/`;
```
Replace with:
```typescript
const text = `⛳ Scroll Challenge · Daily #${cfg.dayNumber}\n${t('targetHit')} GOLF · ${cfg.targetDepth}cm\n${bar} ${scoreLabel}\n\n${PLAYSTORE_URL}`;
```

- [ ] **Step 3: Update `handleShare` inside `GameOverOverlay` (lines ~1840–1843) — replace both Vercel URLs**

Find:
```typescript
text += `\n\nPlay here: https://scroll-challenge.vercel.app`;
```
Replace both occurrences (target branch and dive/time branch) with:
```typescript
text += `\n\n${PLAYSTORE_URL}`;
```

- [ ] **Step 4: Verify with grep that no old URLs remain**

Run: `grep -n "github\|vercel" src/App.tsx`
Expected: zero matches related to share links (only non-share references, if any)

- [ ] **Step 5: Build to verify no TypeScript errors**

Run: `npm run build`
Expected: Compiled successfully with no errors

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx
git commit -m "fix: replace share URLs with Play Store link and add scoring constants"
```

---

## Task 2: Apply 95% threshold to golf mode scoring and visuals

**Files:**
- Modify: `src/App.tsx` — lines ~1898–1930 (GameOverOverlay golf visuals), ~1831–1833 (share emoji bar), ~2274–2282 (MultiResultsOverlay winner logic)

This task updates every `=== 100` / `!== 100` comparison that determines golf mode success to use `TARGET_HIT_THRESHOLD` instead.

- [ ] **Step 1: Update the accuracy display color in `GameOverOverlay` (line ~1898)**

Find:
```typescript
${golfMode && parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) !== 100 ? 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)] border-red-500/30' : golfMode ? 'text-green-400 drop-shadow-[0_0_20px_rgba(74,222,128,0.8)] border-green-400/30' : 'text-yellow-400 drop-shadow-[0_0_20px_rgba(253,224,71,0.8)] border-yellow-400/30'}
```
Replace with:
```typescript
${golfMode && parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) < TARGET_HIT_THRESHOLD ? 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)] border-red-500/30' : golfMode ? 'text-green-400 drop-shadow-[0_0_20px_rgba(74,222,128,0.8)] border-green-400/30' : 'text-yellow-400 drop-shadow-[0_0_20px_rgba(253,224,71,0.8)] border-yellow-400/30'}
```

- [ ] **Step 2: Update the ball animation (lines ~1916–1918) to trigger at threshold**

Find:
```typescript
left: parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) === 100 ? 'calc(100% - 37px)' : 'calc(100% - 80px)',
y: parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) === 100 ? [0, -20, 0, 10] : [0, -20, 0],
scale: parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) === 100 ? [1, 1, 1, 0] : 1
```
Replace with:
```typescript
left: parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) >= TARGET_HIT_THRESHOLD ? 'calc(100% - 37px)' : 'calc(100% - 80px)',
y: parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) >= TARGET_HIT_THRESHOLD ? [0, -20, 0, 10] : [0, -20, 0],
scale: parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) >= TARGET_HIT_THRESHOLD ? [1, 1, 1, 0] : 1
```

- [ ] **Step 3: Update the "HOLE IN ONE / MISS" label (lines ~1929–1930)**

Find:
```typescript
`${parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) === 100 ? 'text-green-400' : 'text-red-500'}`
{parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) === 100 ? (lang === 'es' ? '¡HOYO EN UNO!' : 'HOLE IN ONE!') : (lang === 'es' ? '¡FALLO!' : 'MISS!')}
```
Replace with:
```typescript
`${parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) >= TARGET_HIT_THRESHOLD ? 'text-green-400' : 'text-red-500'}`
{parseFloat(((depth > targetDepth ? 0 : depth / targetDepth) * 100).toFixed(1)) >= TARGET_HIT_THRESHOLD ? (lang === 'es' ? '¡HOYO EN UNO!' : 'HOLE IN ONE!') : (lang === 'es' ? '¡FALLO!' : 'MISS!')}
```

- [ ] **Step 4: Update share emoji bar green threshold in `handleShare` (line ~1832)**

Find:
```typescript
if (pct >= 100) fillEmoji = '🟩';
```
(Inside the `if (dailyConfig)` block in `handleShare`)
Replace with:
```typescript
if (pct >= TARGET_HIT_THRESHOLD) fillEmoji = '🟩';
```

- [ ] **Step 5: Update share emoji bar green threshold in `shareDailyResult` (line ~383)**

Find:
```typescript
if (pct >= 100) fillEmoji = '🟩';
```
(Inside `shareDailyResult` function — different location from Step 4)
Replace with:
```typescript
if (pct >= TARGET_HIT_THRESHOLD) fillEmoji = '🟩';
```

- [ ] **Step 6: Update multiplayer golf winner detection in `MultiResultsOverlay` (lines ~2274–2282)**

Find:
```typescript
if (isGolf) {
    winners = sortedScores.filter(s => s.acc === 100);
    topScore = winners.length > 0 ? 100 : -1;
    // Castigo solo al/los más alejados del objetivo (por distancia absoluta).
    const nonWinners = sortedScores.filter(s => s.acc !== 100);
    if (nonWinners.length > 0) {
        const distOf = (s: typeof sortedScores[number]) => Math.abs(s.depth - state.targetDepth);
        const worstDist = Math.max(...nonWinners.map(distOf));
        losers = nonWinners.filter(s => distOf(s) === worstDist);
    } else {
        losers = [];
    }
}
```
Replace with:
```typescript
if (isGolf) {
    winners = sortedScores.filter(s => s.acc >= TARGET_HIT_THRESHOLD);
    topScore = winners.length > 0 ? winners[0].acc : -1;
    // Castigo solo al/los más alejados del objetivo (por distancia absoluta).
    const nonWinners = sortedScores.filter(s => s.acc < TARGET_HIT_THRESHOLD);
    if (nonWinners.length > 0) {
        const distOf = (s: typeof sortedScores[number]) => Math.abs(s.depth - state.targetDepth);
        const worstDist = Math.max(...nonWinners.map(distOf));
        losers = nonWinners.filter(s => distOf(s) === worstDist);
    } else {
        losers = [];
    }
}
```

- [ ] **Step 7: Build to verify no TypeScript errors**

Run: `npm run build`
Expected: Compiled successfully

- [ ] **Step 8: Commit**

```bash
git add src/App.tsx
git commit -m "feat: change golf hit threshold to 95% for scoring and visuals"
```

---

## Task 3: Replace PUNISHMENTS content

**Files:**
- Modify: `src/App.tsx` — the `PUNISHMENTS` constant inside `MultiResultsOverlay` (lines ~2291–2439)

Replace the entire `PUNISHMENTS` object with the following. It starts at the line that reads `const PUNISHMENTS: Record<AgeRange, { es: string[], en: string[] }> = {` and ends at the closing `};` before `const ageRange`.

- [ ] **Step 1: Replace the full PUNISHMENTS constant**

Find the block starting with:
```typescript
    const PUNISHMENTS: Record<AgeRange, { es: string[], en: string[] }> = {
        kids: {
```
...and ending with the closing `};` before `const ageRange: AgeRange = state.multiplayer.ageRange || 'adults';`

Replace it entirely with:

```typescript
    const PUNISHMENTS: Record<AgeRange, { es: string[], en: string[] }> = {
        kids: {
            es: [
                "Imita a un pingüino caminando por la habitación y volviendo",
                "Haz tu mejor imitación de un anuncio de televisión durante 20 segundos",
                "Cuenta hasta 20 alternando voz normal y voz de robot",
                "Actúa como si el suelo fuera lava durante los próximos 30 segundos",
                "Haz 5 saltos con los brazos abiertos y grita '¡Soy un pájaro!'",
                "Describe lo que ves en la habitación usando solo sonidos de animales",
                "Canta el título de tu película favorita con voz operística",
                "Haz tu mejor cara de foto de pasaporte durante 10 segundos sin reírte",
                "Actúa como si fueras un robot con batería baja durante 30 segundos",
                "Inventa un baile de 15 segundos para una canción de monstruos",
                "Mueve los labios sin hacer sonido mientras otro lee esto en voz alta",
                "Haz que el jugador a tu izquierda adivine qué animal estás imitando",
                "Di 'supercalifragilísticoespialidoso' tan rápido como puedas 3 veces",
                "Imita a un dinosaurio intentando coger el teléfono con sus bracitos cortos",
                "Explica las reglas del juego como si fueras un presentador de televisión muy emocionado",
                "Actúa como si acabaras de ver algo increíble fuera de la ventana durante 20 segundos",
                "Haz el gesto de cámara lenta mientras finges que marcas un gol",
                "Haz que alguien del grupo te tome una foto con tu mejor pose de superhéroe",
            ],
            en: [
                "Waddle like a penguin across the room and back",
                "Do your best TV commercial impression for 20 seconds",
                "Count to 20 alternating normal voice and robot voice",
                "Act like the floor is lava for the next 30 seconds",
                "Do 5 jumping jacks and shout 'I'm a bird!'",
                "Describe what you see in the room using only animal sounds",
                "Sing your favorite movie title in an opera voice",
                "Hold your best passport photo face for 10 seconds without laughing",
                "Act like a robot running out of battery for 30 seconds",
                "Invent a 15-second monster dance and perform it",
                "Lip-sync silently while someone else reads this aloud",
                "Make the player to your left guess what animal you're imitating",
                "Say 'supercalifragilisticexpialidocious' as fast as possible 3 times",
                "Imitate a T-Rex trying to pick up a phone with its tiny arms",
                "Explain the game rules as an overly excited TV host",
                "Act like you just spotted something incredible outside the window for 20 seconds",
                "Do a slow-motion goal celebration",
                "Have someone take a photo of you in your best superhero pose",
            ],
        },
        teens: {
            es: [
                "Da un discurso de 30 segundos como si acabaras de ganar un Oscar por perder este juego",
                "Haz una pose de foto de perfil durante 10 segundos y aguanta sin reírte",
                "Explica qué es TikTok a alguien mayor del grupo como si fuera arqueología",
                "Actúa como un NPC de videojuego que sigue repitiendo la misma frase durante 30 segundos",
                "Haz tu mejor lip sync de 15 segundos a una canción que elija el grupo",
                "Describe tu vida usando emojis pero en voz alta, diciendo el nombre de cada emoji",
                "Actúa como si el resto del grupo fueran tus fans y acabaras de salir al escenario",
                "Da las gracias por el castigo con un discurso de aceptación de 20 segundos",
                "Haz una crítica cinematográfica de la última vez que perdiste algo importante",
                "Actúa como influencer intentando vender el primer objeto que veas en la habitación",
                "Haz 3 preguntas filosóficas seguidas con cara muy seria",
                "Imita el modo en que cada jugador del grupo sujetaría un bolígrafo",
                "Cuenta un cotilleo inventado sobre un personaje de ficción con toda la seriedad del mundo",
                "Da una charla motivacional de 30 segundos sobre la importancia de perder",
                "Actúa como si fueras el protagonista de una serie justo antes del giro de guion final",
                "Haz tu propia versión del baile de un videojuego que elija el grupo",
                "Explica por qué has perdido usando términos científicos inventados",
                "Imita cómo reaccionaría tu yo de 5 años al ver que has perdido",
            ],
            en: [
                "Give a 30-second Oscar speech for losing this game",
                "Hold your best profile photo pose for 10 seconds without laughing",
                "Explain what TikTok is to an older player as if it were ancient history",
                "Act like an NPC stuck repeating the same line for 30 seconds",
                "Lip-sync for 15 seconds to a song the group picks",
                "Describe your life using emojis — but say each emoji name out loud",
                "Walk in as if you're a celebrity at your own premiere",
                "Give a 20-second acceptance speech for this punishment",
                "Give a movie review of the last time you lost something important",
                "Try to sell the first object you see in the room as an influencer",
                "Ask 3 deep philosophical questions in a row with a very serious face",
                "Imitate how each player in the group holds a pen",
                "Gossip about a fictional character as if it's real breaking news",
                "Give a 30-second motivational talk about the importance of losing",
                "Act like the protagonist of a series right before the final plot twist",
                "Do your version of a video game victory dance the group picks",
                "Explain why you lost using entirely made-up scientific terms",
                "Imitate how your 5-year-old self would react to losing right now",
            ],
        },
        adults: {
            es: [
                "Actúa como el dueño del local durante 2 minutos: tú decides dónde se sienta cada uno",
                "Haz una pedida de matrimonio al jugador a tu derecha usando solo lo que tengas en los bolsillos",
                "Cuenta una historia que empiece por 'solo fue una vez, lo juro' en 30 segundos",
                "Actúa como sommelier describiendo el agua que haya en la mesa con toda la seriedad",
                "Da un brindis de 30 segundos en honor al jugador que más te ganó esta noche",
                "Actúa como si acabaras de ver el menú del restaurante más caro del mundo",
                "Elige a alguien del grupo y dale el mejor consejo de vida que se te ocurra ahora mismo",
                "Haz un monólogo de 30 segundos sobre por qué perder este juego fue en realidad una victoria",
                "Baila con la silla durante 20 segundos como si fuera tu pareja de baile oficial",
                "Explica tu estrategia en el juego como si fueras un entrenador de fútbol en rueda de prensa",
                "Haz 10 flexiones... o negocia con el grupo cuántas de verdad vas a hacer",
                "Actúa como un detective de película describiendo misteriosamente por qué perdiste",
                "Presenta al jugador de tu izquierda como si fuera el protagonista de una película de acción",
                "Inventa un eslogan publicitario para el grupo de esta noche y véndelo en 20 segundos",
                "Haz tu mejor imitación de cómo crees que jugaría cada persona del grupo al fútbol",
                "Cuenta en 30 segundos la excusa más elaborada posible para explicar tu rendimiento",
                "Elige una canción y cántale el estribillo al jugador que más ha ganado esta noche",
                "Actúa como si fueras el juez de un talent show valorando el rendimiento del grupo",
                "Describe el local donde estáis como si fuera una atracción turística de cinco estrellas",
                "Haz una imitación del jugador que más ha ganado esta noche celebrando un gol",
            ],
            en: [
                "Act like you own the place for 2 minutes — tell everyone where to sit",
                "Propose to the player on your right using only what's in your pockets",
                "Tell a story that starts with 'it only happened once, I swear' — 30 seconds",
                "Act like a sommelier describing the water on the table, completely seriously",
                "Give a 30-second toast in honor of the player who beat you most tonight",
                "React like you just saw the most expensive restaurant menu in the world",
                "Give the best life advice you can think of right now to someone in the group",
                "Give a 30-second monologue on why losing this game was actually a win",
                "Dance with your chair for 20 seconds as if it's your official partner",
                "Explain your game strategy as a football manager at a post-match press conference",
                "Do 10 push-ups — or negotiate with the group how many you'll actually do",
                "Act like a movie detective explaining exactly why you lost",
                "Introduce the player to your left as the action-movie protagonist they deserve to be",
                "Invent a slogan for tonight's group and pitch it in 20 seconds",
                "Imitate how you think each person in the group plays football",
                "Spend 30 seconds giving the most elaborate excuse for your performance",
                "Pick a song and sing the chorus to the player who won the most tonight",
                "Act as the judge of a talent show scoring everyone's performance",
                "Describe the place you're in as a five-star tourist attraction",
                "Imitate the player who won the most tonight celebrating a goal",
            ],
        },
        mixed: {
            es: [
                "Mantén tu mejor pose de estatua durante 15 segundos sin moverte",
                "Di el nombre de 10 países en menos de 10 segundos",
                "Cuenta hasta 30 en otro idioma (el que mejor o peor sepas)",
                "Imita a un presentador del tiempo explicando el clima de la habitación",
                "Haz que alguien del grupo adivine qué canción estás tarareando",
                "Describe a cada jugador del grupo con una sola palabra en 20 segundos",
                "Actúa como un robot que acaba de aprender a saludar a humanos",
                "Haz una reverencia digna de premio de teatro y aguanta 5 segundos",
                "Imita al jugador que más risas ha dado esta partida",
                "Da las instrucciones para hervir agua como si fuera la receta más complicada del mundo",
                "Actúa como guía turístico describiendo la mesa de juego como si fuera un monumento histórico",
                "Inventa un superpoder directamente relacionado con perder y explícalo en serio",
                "Haz una mímica de la jugada que acabas de perder para que el grupo la adivine",
                "Describe tu estrategia perdedora como si fuera la táctica más avanzada del mundo",
                "Canta el jingle de cualquier anuncio y para justo cuando el grupo adivine cuál es",
                "Actúa como si acabaras de recibir un Oscar de consolación por tu rendimiento",
                "Explica en 20 segundos por qué en realidad eras el favorito para ganar",
                "Haz la mímica de un deporte que elija el grupo durante 15 segundos",
            ],
            en: [
                "Hold your best statue pose for 15 seconds without moving",
                "Name 10 countries in under 10 seconds",
                "Count to 30 in another language (best or worst you know)",
                "Imitate a weather presenter reporting on the climate in this room",
                "Make someone in the group guess what song you're humming",
                "Describe each player in the group with one word in 20 seconds",
                "Act like a robot that just learned how to greet humans",
                "Take a bow worthy of a theatre award and hold it for 5 seconds",
                "Imitate the player who made the most people laugh this round",
                "Give instructions for boiling water as if it were the most complex recipe ever",
                "Act as a tour guide describing the game table as a historical monument",
                "Invent a superpower directly related to losing and explain it seriously",
                "Mime your losing move so the group can guess what happened",
                "Describe your losing strategy as if it were the most advanced tactic ever invented",
                "Sing a jingle from any commercial and stop the moment someone guesses which one",
                "Act like you just received a consolation Oscar for your performance",
                "Explain in 20 seconds why you were actually the favorite to win",
                "Act out a sport the group picks for 15 seconds",
            ],
        },
    };
```

- [ ] **Step 2: Verify the closing `};` and the next line `const ageRange` are still intact**

Read lines around the end of the PUNISHMENTS block to confirm structure is valid.

- [ ] **Step 3: Build to verify no TypeScript errors**

Run: `npm run build`
Expected: Compiled successfully

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: rewrite punishments with original, group-only content for all age ranges"
```

---

## Task 4: Add generateShareCard() and shareResult() functions

**Files:**
- Modify: `src/App.tsx` — add two functions after `shareText` (around line 377)

- [ ] **Step 1: Add the `ShareCardData` interface and `generateShareCard` function immediately after `shareText` (after line 376)**

```typescript
interface ShareCardData {
    mode: 'dive' | 'time' | 'target' | 'daily';
    score: number;
    targetDepth?: number;
    dayNumber?: number;
    isRecord?: boolean;
}

async function generateShareCard(data: ShareCardData): Promise<File | null> {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Background
        const grad = ctx.createLinearGradient(0, 0, 0, 1080);
        grad.addColorStop(0, '#0a0a1a');
        grad.addColorStop(1, '#1a1a3a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1080, 1080);

        // Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 52px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SCROLL CHALLENGE', 540, 130);

        // Mode badge
        const modeColors: Record<string, string> = {
            dive: '#f97316', time: '#22d3ee', target: '#a78bfa', daily: '#34d399'
        };
        const modeLabels: Record<string, string> = {
            dive: 'ONE SHOT', time: '15s SPRINT', target: 'TARGET', daily: 'DAILY GOLF'
        };
        ctx.fillStyle = modeColors[data.mode] || '#22d3ee';
        ctx.font = 'bold 36px monospace';
        ctx.fillText(modeLabels[data.mode] || data.mode.toUpperCase(), 540, 200);

        // Score (big number)
        const isPercentage = data.mode === 'target' || data.mode === 'daily';
        const scoreText = isPercentage
            ? `${data.score.toFixed(0)}%`
            : `${data.score.toFixed(1)}cm`;
        const scoreColor = isPercentage && data.score >= TARGET_HIT_THRESHOLD
            ? '#4ade80'
            : isPercentage && data.score > 0
                ? '#facc15'
                : '#ffffff';
        ctx.fillStyle = scoreColor;
        ctx.font = 'bold 220px monospace';
        ctx.fillText(scoreText, 540, 580);

        // Target info
        if (data.targetDepth) {
            ctx.fillStyle = '#888888';
            ctx.font = '32px monospace';
            ctx.fillText(`Target: ${data.targetDepth}cm`, 540, 650);
        }

        // Daily info
        if (data.mode === 'daily' && data.dayNumber) {
            ctx.fillStyle = '#aaaaaa';
            ctx.font = '36px monospace';
            ctx.fillText(`Daily #${data.dayNumber}`, 540, 710);

            // Progress bar (10 blocks)
            const pct = data.score;
            const filled = Math.round(pct / 10);
            const barColor = pct >= TARGET_HIT_THRESHOLD ? '#4ade80' : pct >= 70 ? '#facc15' : pct >= 40 ? '#fb923c' : '#f87171';
            const blockW = 72, blockH = 36, gap = 8;
            const totalW = 10 * blockW + 9 * gap;
            const startX = (1080 - totalW) / 2;
            for (let i = 0; i < 10; i++) {
                ctx.fillStyle = i < filled ? barColor : '#333333';
                ctx.fillRect(startX + i * (blockW + gap), 740, blockW, blockH);
            }
        }

        // Record badge
        if (data.isRecord) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 40px monospace';
            ctx.fillText('★ NUEVO RÉCORD', 540, 880);
        }

        // Footer link
        ctx.fillStyle = '#555555';
        ctx.font = '22px monospace';
        ctx.fillText('play.google.com/store/apps/details?id=com.scrollchallenge.game', 540, 980);

        return new Promise(resolve => {
            canvas.toBlob(blob => {
                if (!blob) return resolve(null);
                resolve(new File([blob], 'scroll-result.png', { type: 'image/png' }));
            }, 'image/png');
        });
    } catch {
        return null;
    }
}

async function shareResult(
    title: string,
    text: string,
    cardData: ShareCardData,
    fallbackAlert: string
): Promise<boolean> {
    try {
        const file = await generateShareCard(cardData);
        if (
            file &&
            typeof navigator !== 'undefined' &&
            typeof (navigator as any).canShare === 'function' &&
            (navigator as any).canShare({ files: [file] })
        ) {
            await (navigator as any).share({ title, text, files: [file] });
            return true;
        }
    } catch (e) {
        if (e && typeof e === 'object' && 'message' in e && /cancel/i.test(String((e as any).message))) {
            return false;
        }
    }
    // Fall back to text-only share
    return shareText(title, text, fallbackAlert);
}
```

- [ ] **Step 2: Build to verify no TypeScript errors**

Run: `npm run build`
Expected: Compiled successfully

---

## Task 5: Wire shareResult() into handleShare and shareDailyResult

**Files:**
- Modify: `src/App.tsx` — `handleShare` (~line 1822) and `shareDailyResult` (~line 378)

- [ ] **Step 1: Update `shareDailyResult` to use `shareResult`**

Find the end of `shareDailyResult` where it calls `shareText`:
```typescript
    return shareText(t('heroTitle'), text, t('dailyCopied'));
```
Replace with:
```typescript
    return shareResult(t('heroTitle'), text, {
        mode: 'daily',
        score: result.score,
        targetDepth: cfg.targetDepth,
        dayNumber: cfg.dayNumber,
        isRecord: false,
    }, t('dailyCopied'));
```

- [ ] **Step 2: Update `handleShare` in `GameOverOverlay` to use `shareResult`**

Find the final call in `handleShare`:
```typescript
      const shareSucceeded = await shareText(t('heroTitle'), text, t('shareAlert'));
```
Replace with:
```typescript
      const cardData: ShareCardData = {
          mode: dailyConfig ? 'daily' : mode === 'target' ? 'target' : mode === 'time' ? 'time' : 'dive',
          score: scoreVal,
          targetDepth: (mode === 'target' || dailyConfig) ? targetDepth : undefined,
          dayNumber: dailyConfig?.dayNumber,
          isRecord: isNewRecord,
      };
      const shareSucceeded = await shareResult(t('heroTitle'), text, cardData, t('shareAlert'));
```

Note: `isNewRecord` is available in `GameOverOverlay` as a prop. Check the component props to confirm the variable name — it may be `isNewRecord` or `state.isNewRecord`. Look at the component signature and use the correct name.

- [ ] **Step 3: Build to verify no TypeScript errors**

Run: `npm run build`
Expected: Compiled successfully

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add visual share card via canvas with Play Store link fallback"
```

---

## Verification

### Manual tests to run after all tasks are complete:

**1. Share link:**
- Play any mode → tap Share → confirm the text/URL contains `play.google.com/store/apps/details?id=com.scrollchallenge.game`
- On a device with Web Share support: confirm dialog opens with image attachment

**2. 95% threshold — single player:**
- Play target mode → scroll to ~97% of target → confirm the game over screen shows green/positive state ("HOLE IN ONE" or equivalent), not red "MISS"
- Play target mode → scroll to ~80% → confirm it shows red "MISS"

**3. 95% threshold — multiplayer:**
- Set up 3-player game in target mode
- Player A: 97%, Player B: 96%, Player C: 80%
- Expected: Players A and B are winners, Player C gets punishment
- Set up a game where nobody reaches 95%: confirm fallback (highest % wins, all others get punishment)

**4. Punishments:**
- Open party mode → select each age range → lose → tap spin → verify castigos are from the new list
- Confirm none of the new punishments ask players to contact someone outside the group

**5. Visual card:**
- On Android device: share a result → confirm native share sheet opens with a PNG image
- On desktop browser without file share support: confirm text-only share still works

---

## Notes

- All changes are in `src/App.tsx`. No new files created.
- `PLAYSTORE_URL` and `TARGET_HIT_THRESHOLD` are module-level constants defined near the top of the file — accessible everywhere including canvas drawing and UI comparisons.
- `generateShareCard` is purely functional (no React hooks, no side effects) — safe to call from anywhere.
- `shareText` is unchanged — `shareResult` wraps it as a fallback.
