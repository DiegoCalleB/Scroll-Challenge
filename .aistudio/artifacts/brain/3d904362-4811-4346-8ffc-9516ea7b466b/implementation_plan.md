# Plan Maestro TFM: Scroll Challenge - Master en Desarrollo de Videojuegos con Inteligencia Artificial

## User Review & Critical Decisions

Tras la sesión de definición inicial y adoptando el estándar de excelencia para **Matrícula de Honor** en un Trabajo de Fin de Máster (TFM) universitario, se establecen las siguientes decisiones críticas de diseño e ingeniería:

- **Eje Central de IA Académica**:
  1. **Dynamic Difficulty Adjustment (DDA) en Tiempo Real**: Algoritmo de control adaptativo basado en modelos cinemáticos y teoría de Flow de Csikszentmihalyi, que modula fricción, tolerancias y zonas de turbulencia según la curva de habilidad del usuario.
  2. **Procedural Content Generation (PCG)**: Motor de generación determinista mediante funciones hash pseudoaleatorias y semillas diarias/semillas de desafío para generar topologías de pista (zonas de aceleración magnética, trampas de gravilla, corrientes de aire y puertos de precisión).
  3. **Agente Fantasma Cognitivo (Ghost AI)**: Red neuronal ligera/modelo cinemático bayesiano entrenado con telemetría de interacción humana (reproduciendo curvas reales de aceleración, latencia motora y microcorrecciones, en vez de un bot rígido lineal).
  4. **Suite de Telemetría y Defensa Académica**: Panel HUD científico integrado para el tribunal que grafica en vivo leyes de Fitts, aceleración instantánea, Jerk (derivada de la aceleración), entropía motora y exportación de datasets empíricos en CSV/JSON.
- **Game Feel & Motor Sensorial**:
  - Partículas desacopladas por física de fluidos en canvas GPU, estelas cromáticas hiperreactivas, pantalla con micro-temblores (screen shake) procedurales según fuerza G, síntesis de audio procedural en Web Audio API reactiva al deslizamiento y micro-hápticos cinéticos.
- **Seguridad y Anticheat Biométrico**:
  - Filtro pasabajos y verificador de integridad táctil: prevención matemática de deslizamientos multidedo (detección de dispersión multitouch no biológica), clamping estricto de touch-continuity (prevención de scroll oscilatorio infinito o retención estática) y firma cinética de lanzamiento ("Flick Signature").

---

## 1. Overview & Core Concept

**Scroll Challenge: Kinetic Precision & Adaptive AI** es una obra de ingeniería lúdica que transforma el gesto más cotidiano de la era moderna (el gesto táctil de scroll/deslizamiento) en una disciplina de alta precisión competitiva, respaldada por teoría matemática de la interacción humano-computadora (HCI) e Inteligencia Artificial adaptativa.

### Objetivos Académicos del TFM
1. **Modelado y Validación de la Cinemática Humana**: Demostrar empíricamente cómo la ley de Fitts y el perfil de velocidad exponencial de los deslizamientos táctiles pueden modularse mediante DDA para maximizar la inmersión y retención sin inducir frustración.
2. **Generación Determinista & Ecosistema Competitivo**: Garantizar reproducibilidad matemática de niveles generados proceduralmente sin dependencias pesadas de servidor, permitiendo juego asíncrono infalsificable.
3. **Agentes Autónomos Biomecánicamente Creíbles**: Desplegar agentes fantasma que compiten contra el usuario respetando las limitaciones biomecánicas reales de una mano humana (fatiga, umbral de reacción e inercia).
4. **Excelencia de Producción (Zero Slop)**: Interfaz de usuario táctica de alto rendimiento visual (estética Neo-Arcade / Cyber-Kinetics) con 60-120 FPS estables tanto en Web PWA como en empaquetado nativo Android.

---

## 2. User Experience & Visual Design

### 2.1 Esquema de Interfaz y Navegación (ASCII Wireframe)

```
+-----------------------------------------------------------------------+
|  [⚡ 120 FPS]   SCROLL CHALLENGE // ACADEMIC RUN   [🔬 TFM METRICS]   |
|  TIEMPO: 08.42s   |   VELOCIDAD: 14,250 px/s   |   G-FORCE: 4.2G      |
+-----------------------------------------------------------------------+
|                                                                       |
|                             [ TARGET: 25,000 px ]                     |
|                                                                       |
|      ||  [RIVAL GHOST (AI - Bayesian Model)]   --> 18,200 px          |
|      ||  [PLAYER CARRIER (Kinetic Particle)]   --> 19,450 px          |
|      ||                                                               |
|   ~ ~||~ ~ [DYNAMIC FRICTION PATCH (PCG Seed #8491)]                 |
|   ▲ ▲||▲ ▲ [KINETIC BOOST FIELD: +20% VEL]                            |
|      ||                                                               |
|      ||        ======================================                 |
|      ||        >>> GESTURE ZONE: WAITING FOR FLICK >>>                |
|      ||        (Anticheat: Single Touch Vector Active)               |
|      ||        ======================================                 |
|                                                                       |
+-----------------------------------------------------------------------+
| [MODE: DDA ADAPTIVE]  |  [STREAK: x8]  | [FLOW STATE: OPTIMAL (0.82)] |
|-----------------------------------------------------------------------|
|  [ 🎮 ARCADE ]   [ 🎯 PRECISION ]   [ 👥 VERSUS AI ]   [ 📊 DEFENSE ] |
+-----------------------------------------------------------------------+
```

### 2.2 Sistema de Diseño & Tokens Visuales (Cyber-Kinetic Arcade)
- **Fondo Base**: `#0a0b10` (Obsidiana Profunda con malla isométrica sutil de subpíxeles).
- **Acento Primario (Jugador / Energía)**: `#00f5ff` (Cian Neón Eléctrico) con resplandores `drop-shadow(0 0 16px rgba(0,245,255,0.4))`.
- **Acento IA / Rival Fantasma**: `#a855f7` (Púrpura Espectral de alta luminancia) con estela de partículas semitransparentes.
- **Acento Crítico / Alerta / Anticheat**: `#ff2a5f` (Rojo Carmesí Hiperalerta).
- **Acento Precisión / Éxito**: `#10b981` (Esmeralda Cuántico).
- **Superficies**: Paneles translúcidos `rgba(18, 20, 32, 0.75)` con desenfoque de fondo `backdrop-blur-md` y bordes finos `rgba(255,255,255,0.08)`.
- **Tipografía**:
  - Display / Métricas: `Space Grotesk` / `JetBrains Mono` con numeración tabular (`font-mono tabular-nums`).
  - Textos UI / Microcopia: `Inter` con kerning optimizado.

### 2.3 Game Feel & Audio Cinemático
- **Motor de Partículas**: Canvas 2D acelerado con emisión de chispas según fricción superficial, polvo cinético y estela de deformación por velocidad (Motion Trail).
- **Screen Shake Procedural**: Desplazamiento y rotación ortogonal decreciente amortiguada por muelle elástico al impactar obstáculos o frenar bruscamente.
- **Síntesis Sonora Procedural**:
  - Oscilador FM variable modulado por la velocidad del scroll (efecto Doppler táctil).
  - Clicks de micro-fricción tipo rueda mecánica con tonos armónicos generados en tiempo real.
  - Alerta sónica en caso de activación del filtro anticheat o infracción de vector.

---

## 3. Key Product Decisions & Trade-Offs

| Decisión Arquitectónica | Opción Seleccionada | Alternativa Descartada | Justificación Académica / TFM |
|---|---|---|---|
| **Modelo de DDA (Ajuste de Dificultad)** | Modelo de Estado de Flujo en Tiempo Real (PID Controller + Matriz de Habilidad) | Red Neuronal DRL en Servidor (PPO/DQN) | El PID adaptativo garantiza respuesta determinista a <16ms en el cliente sin latencia de red, permitiendo demostración auditable en la defensa del tribunal. |
| **Generación de Niveles (PCG)** | Algoritmo Seeded LCG + Perlin Noise 1D | Mapas Estáticos Diseñados a Mano | Cumple los criterios de originalidad y reproducibilidad matemática del TFM: cualquier semilla reproduce exactamente el mismo layout y parámetros físicos. |
| **Comportamiento del Fantasma** | Simulación Cinemática Antropomórfica (Biomechanical Ghost Agent) | Repetición Lineal de Puntuación Máxima | Imita la fatiga motora humana y la dispersión angular de los dedos; proporciona una experiencia versus orgánica y creíble. |
| **Prevención de Trampas** | Detección Biométrica de Vector Único + Umbral de Dispersión Temporal | Detección por Reglas Triviales (ej. solo bloqueo por evento) | Evita falsos positivos en dispositivos con alta tasa de muestreo táctil (240Hz/360Hz) mientras neutraliza scrolls con dos dedos y scrolls oscilatorios infinitos. |
| **Suite de Telemetría** | Panel In-Game con exportación directa CSV/JSON y cálculo de Métricas HCI | Análisis externo en Google Analytics / Post-hoc | Permite que el tribunal de evaluación interactúe en vivo con los datos cinemáticos y valide empíricamente los resultados del TFM. |

---

## 4. Technical Architecture & Data Strategy

### 4.1 Arquitectura del Sistema

```
+------------------------------------------------------------------------+
|                          CAPA DE ENTRADA TÁCTIL                        |
|   [Pointer Events / Touch Events / Capacitor Native Haptics Engine]   |
+------------------------------------------------------------------------+
                                   │
                                   ▼
+------------------------------------------------------------------------+
|                  MOTOR KINÉTICO & FILTRO ANTICHEAT                     |
|  - Validador Biométrico (Rechazo multitouch, control de continuidad)   |
|  - Integrador Cinemático: Verlet / Runge-Kutta 2do Orden              |
|  - Cálculo de Derivadas: Posición -> Velocidad -> Aceleración -> Jerk |
+------------------------------------------------------------------------+
              │                                            │
              ▼                                            ▼
+──────────────────────────────+          +──────────────────────────────+
|   SISTEMA DE IA ADAPTATIVA   |          |  GENERADOR PROCEDURAL (PCG)  |
|  - DDA Controller (Flujo PID)|          |  - Seeded Generator (LCG)    |
|  - Ghost AI (Modelo Motor)   |          |  - Segmentos: Friction, Boost|
|  - Perfil de Habilidad HCI   |          |  - Obstáculos & Target Zones |
+──────────────────────────────+          +──────────────────────────────+
              │                                            │
              └────────────────────┬───────────────────────┘
                                   ▼
+------------------------------------------------------------------------+
|                  MOTOR DE RENDER & FEEDBACK SENSORIAL                  |
|  - Canvas GPU Particles & Dynamic Motion Blur                          |
|  - Web Audio API Procedural Synth (Modulación FM + Filtro Resonante)   |
|  - React 19 UI HUD + Cyber-Kinetic Components                          |
+------------------------------------------------------------------------+
                                   │
                                   ▼
+------------------------------------------------------------------------+
|              SUITE DE EVALUACIÓN ACADÉMICA & TELEMETRÍA                |
|  - Gráficos Sparkline en Vivo (Velocidad, Aceleración, Entropía)      |
|  - Test de Fitts' Law (Tiempo de Índice de Rendimiento)                |
|  - Exportador Académico Dataset (.CSV / .JSON para el Tribunal)       |
+------------------------------------------------------------------------+
```

### 4.2 Modelo de Estado y Estructuras de Datos Clave
- **`KineticState`**: Registro temporal de la trayectoria (`timestamp`, `pos`, `velocity`, `accel`, `jerk`).
- **`AnticheatTelemetry`**: Conteo de toques simultáneos, ratio de oscilación direccional, consistencia de micro-pausas biomecánicas.
- **`DDAProfile`**: Coeficiente de fricción dinámico, ventana de tolerancia de frenada (Target Width), factor de gravedad superficial y nivel de estrés estimado (`flowScore: [0..1]`).
- **`GhostTrajectory`**: Serie temporal parametrizada que reproduce un rival procedural generado mediante distribución Gaussiana adaptada al rango del jugador.
- **`AcademicSessionMetric`**: Registros consolidados con índice de dificultad de Fitts ($ID = \log_2(2D/W)$) y tiempo de adquisición de objetivo para contraste en memoria del TFM.

---

## 5. Fases de Implementación Propuestas (Roadmap de Ejecución)

1. **Fase 1: Motor Cinemático Refinado & Blindaje Anticheat Táctil**
   - Implementar el módulo `src/physics/kineticEngine.ts` con integración numérica suave y cálculo de Jerk.
   - Desarrollar el filtro anticheat estricto que bloquee multitouch anómalo y scrolls oscilatorios infinitos ("infinite finger glue").
2. **Fase 2: Motor de Inteligencia Artificial (DDA + Ghost AI + PCG)**
   - Crear el controlador DDA que ajusta la resistencia cinética en tiempo real para mantener al usuario en el canal de flujo.
   - Implementar el agente fantasma con modelo de dispersión biomecánica humana.
   - Crear el generador procedural determinista basado en semillas numéricas con zonas de turbulencia y aceleración.
3. **Fase 3: Game Feel de Grado Arcade & Feedback Multisensorial**
   - Sistema de partículas en Canvas GPU (residuos cinéticos, chispas de frenado, estelas de plasma).
   - Síntesis Web Audio procedural hiperreactiva con pitch dinámico y micro-clicks hápticos.
4. **Fase 4: Suite de Telemetría & Modo Defensa TFM**
   - Panel de diagnóstico HUD con gráficas en tiempo real de cinemática y leyes de HCI.
   - Exportador de telemetría de sesiones para análisis estadístico (validación de hipótesis del TFM).
5. **Fase 5: Verificación, Compilación y Auditoría de Rendimiento**
   - Verificación de 60-120 FPS sin recolección de basura intrusiva (`requestAnimationFrame` optimizado).
   - Compilación y verificación final con `compile_applet`.
