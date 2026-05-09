/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, orderBy, limit, getDocs, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App as CapacitorApp } from '@capacitor/app';
import { Shovel, Bone, ThumbsUp, Eye, Shield, Flame, Crown, Zap, Timer, Target as TargetIcon, Trophy } from 'lucide-react';

const TRANSLATIONS = {
  en: {
    heroTitle: "SCROLL CHALLENGE",
    heroSub: "THE ULTIMATE SCROLLING SPORT",
    loginBtn: "LOGIN WITH GOOGLE",
    rankingsBtn: "RANKINGS",
    singleFlick: "SINGLE FLICK",
    singleFlickDesc: "1 brutal swipe.\nMax Inertia.",
    bestOdometer: "BEST:",
    sprint15: "15s SPRINT",
    sprint15Desc: "15 seconds.\nManage the heat.",
    targetHit: "TARGET HIT",
    targetHitDesc: "3 swipes.\nHit the exact mark.",
    systemHalted: "SYSTEM HALTED",
    targetModeTitle: "TARGET MATCH",
    targetLabel: "TARGET:",
    reachedLabel: "REACHED:",
    accuracyLabel: "ACCURACY (FINAL SCORE)",
    finalDepthLabel: "SCROLL DIST. (cm)",
    shareResults: "SHARE RESULTS",
    shareAlert: "Copied to clipboard",
    shareTargetText: "I achieved {perc}% accuracy in SCROLL CHALLENGE's target mode! Surgeon precision. What about you? #ScrollChallenge",
    shareDiveText: "I just reached {depth}cm in SCROLL CHALLENGE! Beat my mark. #ScrollChallenge",
    rebootSystem: "REBOOT SYSTEM",
    worldRankings: "WORLD RANKINGS",
    authRequired: "AUTH REQUIRED",
    closeBtn: "CLOSE",
    dive: "DIVE",
    time: "TIME",
    target: "TARGET",
    global: "GLOBAL",
    fetchingCloud: "FETCHING CLOUD DATA...",
    noDataFound: "NO DATA FOUND FOR THIS REGION/MODE.",
    pilotId: "PILOT ID:",
    regionLabel: "REGION:",
    bullseye: "BULLSEYE",
    pilotConfig: "PILOT CONFIGURATION",
    callsignLabel: "CALLSIGN (NICKNAME)",
    placeholderNick: "Enter nickname",
    cancelBtn: "CANCEL",
    confirmBtn: "CONFIRM",
    syncingBtn: "SYNCING...",
    hudPulse: "System Pulse",
    hudAttempts: "ATTEMPTS",
    hudRemaining: "Remaining",
    hudSystemJammed: "SYSTEM JAMMED",
    hudCooling: "COOLING DOWN...",
    hudShadow: "SHADOW (RIVAL)",
    hudUnknown: "UNKNOWN",
    hudDepth: "Scroll Distance",
    hudBurnout: "FINGER BURNOUT METER",
    hudIfFull: "IF FULL = JAMMED!",
    hudFriction: "SCROLL RESISTANCE (Increases with depth)",
    milestoneUnlocked: "Achievement Unlocked",
    flicksLeft: "FLICKS | TGT:",
    flicksShort: "FLICKS",
    goShort: "GO",
    m1_name: "Office Mole",
    m1_desc: "You've started digging your own digital grave.",
    m2_name: "Tennis Elbow",
    m2_desc: "Inertia is taking its toll.",
    m3_name: "Titanium Thumb",
    m3_desc: "You definitely need a break.",
    m4_name: "End of Internet",
    m4_desc: "You've seen things no one would believe.",
    m5_name: "Helm's Deep",
    m5_desc: "Even dwarves fear digging this deep.",
    m6_name: "Earth's Core",
    m6_desc: "You are melting your screen's glass.",
    m7_name: "Scroll God",
    m7_desc: "Your thumb now has a consciousness of its own.",
    newRecordText: "NEW RECORD!",
    burnoutToggle: "FINGER BURNOUT MECHANIC",
    burnoutEnabled: "ENABLED",
    burnoutDisabled: "DISABLED",
    arcadeMode: "ARCADE MODE",
    arcadeLevel: "LEVEL",
    levelClear: "LEVEL CLEARED!",
    nextLevel: "NEXT LEVEL",
    retryLevel: "RETRY LEVEL",
    arcadeCompleted: "ARCADE COMPLETED!",
    partyMode: "PARTY MODE", players: "PLAYERS", passDevice: "PASS THE DEVICE TO", player: "PLAYER", ready: "READY", results: "FINAL RESULTS", accuracy: "ACCURACY", winner: "WINS!", tie: "IT'S A TIE!", startParty: "START PARTY", targetDepthIs: "TARGET IS",
  },
  es: {
    heroTitle: "SCROLL CHALLENGE",
    heroSub: "EL DEPORTE DE SCROLL DEFINITIVO",
    loginBtn: "ACCEDER CON GOOGLE",
    rankingsBtn: "RANKINGS",
    singleFlick: "UN LATIGAZO",
    singleFlickDesc: "1 swipe brutal.\nInercia Máxima.",
    bestOdometer: "RÉCORD:",
    sprint15: "SPRINT 15s",
    sprint15Desc: "15 segundos.\nControla el calor.",
    targetHit: "OBJETIVO",
    targetHitDesc: "3 impulsos.\nFrena en la marca exacta.",
    systemHalted: "SISTEMA DETENIDO",
    targetModeTitle: "PARTIDA DE OBJETIVO",
    targetLabel: "OBJETIVO:",
    reachedLabel: "ALCANZADO:",
    accuracyLabel: "PRECISIÓN (PUNTUACIÓN FINAL)",
    finalDepthLabel: "DISTANCIA (cm)",
    shareResults: "COMPARTIR RESULTADO",
    shareAlert: "Copiado al portapapeles",
    shareTargetText: "¡He logrado una precisión del {perc}% en SCROLL CHALLENGE! Precisión de cirujano. ¿Y tú qué? #ScrollChallenge",
    shareDiveText: "¡He alcanzado {depth}cm en SCROLL CHALLENGE! Supera mi marca. #ScrollChallenge",
    rebootSystem: "REINICIAR SISTEMA",
    worldRankings: "RANKING GLOBAL",
    authRequired: "REQUIERE SESIÓN",
    closeBtn: "CERRAR",
    dive: "LIBRE",
    time: "RELOJ",
    target: "META",
    global: "GLOBAL",
    fetchingCloud: "OBTENIENDO DATOS...",
    noDataFound: "NO HAY DATOS PARA ESTA REGIÓN/MODO.",
    pilotId: "ID PILOTO:",
    regionLabel: "REGIÓN:",
    bullseye: "¡DIANA!",
    pilotConfig: "CONFIGURACIÓN",
    callsignLabel: "ALIAS (APODO)",
    placeholderNick: "Introduce tu apodo",
    cancelBtn: "CANCELAR",
    confirmBtn: "CONFIRMAR",
    syncingBtn: "GUARDANDO...",
    hudPulse: "Pulso del Sist.",
    hudAttempts: "INTENTOS",
    hudRemaining: "Restante",
    hudSystemJammed: "SISTEMA BLOQUEADO",
    hudCooling: "ENFRIANDO...",
    hudShadow: "FANTASMA (RIVAL)",
    hudUnknown: "DESCONOCIDO",
    hudDepth: "Distancia",
    hudBurnout: "MEDIDOR DE QUEMADURA",
    hudIfFull: "¡SI SE LLENA = BLOQUEO!",
    hudFriction: "RESISTENCIA AL SCROLL (Aumenta abajo)",
    milestoneUnlocked: "Logro Desbloqueado",
    flicksLeft: "FLICKS | META:",
    flicksShort: "FLICKS",
    goShort: "GO",
    m1_name: "Topo de Oficina",
    m1_desc: "Has empezado a cavar tu propia tumba digital.",
    m2_name: "Codo de Tenista",
    m2_desc: "La inercia empieza a pasarte factura.",
    m3_name: "Pulgar de Titanio",
    m3_desc: "Definitivamente necesitas un descanso.",
    m4_name: "El Fin del Internet",
    m4_desc: "Has visto cosas que nadie creería.",
    m5_name: "Abismo de Helm",
    m5_desc: "Incluso los enanos temen cavar tan hondo.",
    m6_name: "Núcleo Terrestre",
    m6_desc: "Estás fundiendo el cristal de tu pantalla.",
    m7_name: "Dios del Scroll",
    m7_desc: "Tu pulgar ahora tiene consciencia propia.",
    newRecordText: "¡NUEVO RÉCORD!",
    burnoutToggle: "MECÁNICA DE QUEMADURA",
    burnoutEnabled: "ACTIVADA",
    burnoutDisabled: "DESACTIVADA",
    arcadeMode: "MODO ARCADE",
    arcadeLevel: "NIVEL",
    levelClear: "¡NIVEL COMPLETADO!",
    nextLevel: "SIGUIENTE NIVEL",
    retryLevel: "REINTENTAR",
    arcadeCompleted: "¡ARCADE COMPLETADO!",
    partyMode: "MODO FIESTA", players: "JUGADORES", passDevice: "PÁSALE EL DISP. A", player: "JUGADOR", ready: "LISTO", results: "RESULTADOS", accuracy: "PRECISIÓN", winner: "¡GANA!", tie: "¡EMPATE!", startParty: "EMPEZAR FIESTA", targetDepthIs: "EL OBJETIVO ES",
  }
};

type Language = 'en' | 'es';
type Mode = 'menu' | 'dive' | 'time' | 'target' | 'gameover' | 'multi_transition' | 'multi_results';

interface GameState {
  velocity: number;
  depth: number;
  heat: number;
  isJammed: boolean;
  jamEndTime: number;
  mode: Mode;
  playedMode: 'dive' | 'time' | 'target';
  swipesLeft: number;
  timeLeft: number;
  targetDepth: number;
  highScoreDive: number;
  highScoreTime: number;
  highScoreTarget: number;
  lastMilestoneIdx: number;
  isDragging: boolean;
  lastY: number;
  lastTime: number;
  hapticAccumulator: number;
  lang: Language;
  isNewRecord: boolean;
  burnoutEnabled: boolean;
  hasStarted: boolean;
  multiplayer: {
    active: boolean;
    numPlayers: number;
    currentPlayer: number;
    scores: { player: number, depth: number, acc: number }[];
  };
}

const MILESTONES = [
  { depth: 5, key: "m1", icon: Shovel },
  { depth: 20, key: "m2", icon: Bone },
  { depth: 50, key: "m3", icon: ThumbsUp },
  { depth: 100, key: "m4", icon: Eye },
  { depth: 200, key: "m5", icon: Shield },
  { depth: 500, key: "m6", icon: Flame },
  { depth: 1000, key: "m7", icon: Crown }
];

const getBgColor = (depth: number) => {
  if (depth < 300) {
    let t = Math.min(depth / 300, 1);
    let r = 20 - 15 * t; 
    let g = 20 - 5 * t; 
    let b = 25 + 35 * t; 
    return `rgb(${r},${g},${b})`;
  } else if (depth < 800) {
    let t = Math.min((depth - 300) / 500, 1);
    let r = 5 + 55 * t; 
    let g = 15 - 10 * t; 
    let b = 60 - 55 * t; 
    return `rgb(${r},${g},${b})`;
  } else {
    return `rgb(60,5,5)`;
  }
}

const getNeonColor = (depth: number) => {
  if (depth < 300) return '#94a3b8'; 
  if (depth < 800) return '#22d3ee'; 
  return '#ef4444'; 
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
      const saved = localStorage.getItem('sc_lang');
      if (saved === 'en' || saved === 'es') return saved;
      return navigator.language.startsWith('es') ? 'es' : 'en';
  });
  const [burnoutEnabledSetting, setBurnoutEnabledSetting] = useState<boolean>(() => {
      const saved = localStorage.getItem('sc_burnout_opt');
      return saved === null ? true : saved === 'true';
  });
  const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;

  const [uiMode, setUiMode] = useState<Mode>('menu');
  const [flashMilestone, setFlashMilestone] = useState<{name: string, depth: number, desc: string, icon?: any} | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userCountry, setUserCountry] = useState<string>('XX');
  const [opponent, setOpponent] = useState<{nickname: string, depth: number} | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
      const timer = setTimeout(() => {
          setShowSplash(false);
      }, 1500);
      return () => clearTimeout(timer);
  }, []);

  const gameState = useRef<GameState>({
    velocity: 0,
    depth: 0,
    heat: 0,
    isJammed: false,
    jamEndTime: 0,
    mode: 'menu',
    playedMode: 'dive',
    swipesLeft: 1,
    timeLeft: 60,
    targetDepth: 0,
    highScoreDive: parseInt(localStorage.getItem('dd_high_dive') || '0'),
    highScoreTime: parseInt(localStorage.getItem('dd_high_time') || '0'),
    highScoreTarget: parseInt(localStorage.getItem('dd_high_target_pct') || '0'),
    lastMilestoneIdx: -1,
    isDragging: false,
    lastY: 0,
    lastTime: performance.now(),
    hapticAccumulator: 0,
    lang: lang,
    isNewRecord: false,
    burnoutEnabled: burnoutEnabledSetting,
    hasStarted: false,
    multiplayer: {
      active: false,
      numPlayers: 1,
      currentPlayer: 1,
      scores: []
    }
  });

  useEffect(() => {
      gameState.current.lang = lang;
      localStorage.setItem('sc_lang', lang);
  }, [lang]);

  useEffect(() => {
      gameState.current.burnoutEnabled = burnoutEnabledSetting;
      localStorage.setItem('sc_burnout_opt', String(burnoutEnabledSetting));
  }, [burnoutEnabledSetting]);

  const bgContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const depthRef = useRef<HTMLDivElement>(null);
  const heatBarRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const timerLabelRef = useRef<HTMLDivElement>(null);
  const jamOverlayRef = useRef<HTMLDivElement>(null);

  const setUiModeRef = useRef(setUiMode);
  const setFlashMilestoneRef = useRef(setFlashMilestone);
  
  useEffect(() => {
    setUiModeRef.current = setUiMode;
    setFlashMilestoneRef.current = setFlashMilestone;
  }, [setUiMode, setFlashMilestone]);

  useEffect(() => {
    const uc = (navigator.language.split('-')[1] || navigator.language.substring(0, 2)).toUpperCase();
    setUserCountry(uc.length === 2 ? uc : 'XX');

    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    // Mobile Back button handling
    let listener: any = null;
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
        if (uiMode !== 'menu') {
            setUiMode('menu');
        } else if (!canGoBack) {
            CapacitorApp.exitApp();
        }
    }).then(l => listener = l).catch(e => console.warn(e));
    
    return () => {
        if (listener) listener.remove();
    };
  }, [uiMode]);

    useEffect(() => {
     if (user) {
         const unsubProfile = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
             if (docSnap.exists()) {
                 setUserProfile(docSnap.data());
             }
         });
         return () => unsubProfile();
     } else {
         setUserProfile(null);
     }
  }, [user]);

  useEffect(() => {
      let unsubOpponent: () => void = () => {};
      
      if (uiMode === 'dive' && gameState.current.depth > 0) {
          const q = query(
              collection(db, 'scores_dive'),
              orderBy('depth', 'desc'),
              limit(10)
          );
          
          unsubOpponent = onSnapshot(q, (snap) => {
              if (!snap.empty) {
                  // Pick a random leaderboard user as a "ghost/shadow" target each time they load the view
                  const docs = snap.docs;
                  const randomOpponentIndex = Math.floor(Math.random() * docs.length);
                  const data = docs[randomOpponentIndex].data();
                  setOpponent({ nickname: data.nickname || data.displayName, depth: data.depth });
              }
          });
      }

      return () => unsubOpponent();
  }, [uiMode]);

  useEffect(() => {
    let animId = 0;
    
    // Virtual speed lines mapped to scrollVelocity (Dynamic Speed Lines Mechanic)
    const speedLines = Array.from({ length: 100 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        speedFactor: Math.random() * 0.8 + 0.2,
        length: Math.random() * 80 + 20,
        width: Math.random() * 3 + 1,
    }));
    let currentLineAlpha = 0;

    const triggerGameOver = async () => {
        const s = gameState.current;
        const played = s.playedMode;

        let isNewLocalBest = false;
        
        let newScoreValue = parseFloat(s.depth.toFixed(1));
        if (played === 'target') {
            newScoreValue = s.depth > s.targetDepth ? 0 : parseFloat(((s.depth / s.targetDepth) * 100).toFixed(1));
            
            if (s.multiplayer.active) {
                s.multiplayer.scores.push({
                    player: s.multiplayer.currentPlayer,
                    depth: s.depth,
                    acc: newScoreValue
                });
                if (s.multiplayer.currentPlayer < s.multiplayer.numPlayers) {
                    s.mode = 'multi_transition';
                    setUiModeRef.current('multi_transition');
                } else {
                    s.mode = 'multi_results';
                    setUiModeRef.current('multi_results');
                }
                return;
            }

            if (newScoreValue > s.highScoreTarget) {
                s.highScoreTarget = newScoreValue;
                localStorage.setItem('dd_high_target_pct', newScoreValue.toString());
                isNewLocalBest = true;
            }
        } else if (played === 'time') {
            if (s.depth > s.highScoreTime) {
                s.highScoreTime = s.depth;
                localStorage.setItem('dd_high_time', s.highScoreTime.toString());
                isNewLocalBest = true;
            }
        } else {
            if (s.depth > s.highScoreDive) {
                s.highScoreDive = s.depth;
                localStorage.setItem('dd_high_dive', s.highScoreDive.toString());
                isNewLocalBest = true;
            }
        }

        s.isNewRecord = isNewLocalBest;
        s.mode = 'gameover';
        setUiModeRef.current('gameover');

        // Always attempt to save to Firebase if authenticated
        if (auth.currentUser) {
            const uid = auth.currentUser.uid;
            const country = (navigator.language.split('-')[1] || navigator.language.substring(0, 2)).toUpperCase().substr(0, 2) || 'XX';

            try {
                let activeNickname = auth.currentUser.displayName || 'Unknown Pilot';
                try {
                    const userDoc = await getDoc(doc(db, 'users', uid));
                    if (userDoc.exists() && userDoc.data().nickname) {
                        activeNickname = userDoc.data().nickname;
                    }
                } catch (e) { }

                // Check their existing score in Firebase to not overwrite their best
                const existingScoreDoc = await getDoc(doc(db, `scores_${played}`, uid));
                const existingScore = existingScoreDoc.exists() ? existingScoreDoc.data().depth : -1;

                if (newScoreValue > existingScore) {
                    const scoreData = {
                        uid,
                        displayName: (auth.currentUser.displayName || 'Unknown').substring(0, 99),
                        nickname: activeNickname.substring(0, 20),
                        photoURL: auth.currentUser.photoURL || '',
                        country,
                        mode: played,
                        depth: newScoreValue,
                        timestamp: serverTimestamp()
                    };

                    await setDoc(doc(db, `scores_${played}`, uid), scoreData);
                    await setDoc(doc(db, `scores_${played}_${country}`, uid), scoreData);
                }
            } catch (err) {
                console.error("Failed to save score:", err);
            }
        }
    };

    const triggerMilestone = async (name: string, depth: number, desc: string, icon?: any) => {
        try { await Haptics.vibrate(); } catch(e){}
        setFlashMilestoneRef.current({ name, depth, desc, icon });
        setTimeout(() => {
            setFlashMilestoneRef.current(null);
        }, 4000);
    };

    const loop = () => {
        const state = gameState.current;
        const now = performance.now();

        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                const cw = window.innerWidth;
                const ch = window.innerHeight;
                canvas.width = cw;
                canvas.height = ch;

                const bg = getBgColor(state.depth);
                
                ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
                ctx.fillRect(0, 0, cw, ch);

                const neon = getNeonColor(state.depth);
                ctx.strokeStyle = neon;
                
                let displayV = state.velocity;
                let isStaticUI = state.mode === 'menu' || state.mode === 'gameover';
                
                // Graceful Decay of Alpha using Lerp
                let targetAlpha = 0;
                if (!isStaticUI) {
                    targetAlpha = Math.min(1, Math.abs(displayV) * 0.05);
                } else {
                    displayV = 0.5;
                    targetAlpha = 0.1;
                }
                currentLineAlpha = currentLineAlpha + (targetAlpha - currentLineAlpha) * 0.1; // Lerp
                
                ctx.globalAlpha = currentLineAlpha;
                
                ctx.beginPath();
                for (let p of speedLines) {
                    // Velocity sync
                    p.y -= displayV * p.speedFactor * 3; 
                    
                    const maxLen = p.length * Math.max(1, Math.abs(displayV) / 5);
                    if (p.y < -maxLen * 2) {
                        p.y = ch + maxLen;
                        p.x = Math.random() * cw;
                    } else if (p.y > ch + maxLen * 2) {
                        p.y = -maxLen;
                        p.x = Math.random() * cw;
                    }

                    ctx.lineWidth = p.width;
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x, p.y + (displayV >= 0 ? maxLen : -maxLen));
                }
                ctx.stroke();
                ctx.globalAlpha = 1.0;
                
                if (bgContainerRef.current) {
                    // Immersive UI handles its background explicitly via atmosphere
                    // bgContainerRef.current.style.backgroundColor = bg;
                }
            }
        }

        if (state.mode === 'dive' || state.mode === 'time' || state.mode === 'target') {
            
            let fMod = 1;
            let hMod = 1;
            let timeLimit = false;

            if ((state.mode === 'time' || timeLimit) && state.hasStarted) {
                state.timeLeft -= 1/60;
                if (state.timeLeft <= 0) {
                    state.timeLeft = 0;
                    triggerGameOver();
                }
            }

            if (!state.isDragging) {
                let depthFriction = Math.min(0.02, state.depth * 0.00005) * fMod;
                let frictionBase = 1 - (0.015 * fMod);
                let friction = Math.max(0.85, frictionBase - depthFriction);
                state.velocity *= friction;
                if (Math.abs(state.velocity) < 0.05) state.velocity = 0;
            }

            if (state.burnoutEnabled) {
                if (state.isJammed) {
                    state.velocity = 0;
                    if (now > state.jamEndTime) {
                        state.isJammed = false;
                        state.heat = 0;
                    }
                } else {
                    let speed = Math.abs(state.velocity);
                    if (speed > 10) {
                        state.heat += ((speed - 10) * 0.08) * hMod;
                    } else {
                        state.heat -= 0.5 * hMod;
                    }
                    state.heat = Math.max(0, Math.min(100, state.heat));

                    if (state.heat >= 100) {
                        state.isJammed = true;
                        state.jamEndTime = now + 3000;
                        try { Haptics.vibrate(); } catch(e){}
                    }
                }
            } else {
                state.heat = 0;
                state.isJammed = false;
            }

            if (state.velocity > 0) {
                let delta = state.velocity * 0.05; 
                state.depth += delta;

                state.hapticAccumulator += delta;
                if (state.hapticAccumulator > 5) {
                    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
                    state.hapticAccumulator = 0;
                }
            } else if (state.velocity < 0) {
                 state.velocity = 0; 
            }

            const nextMil = MILESTONES[state.lastMilestoneIdx + 1];
            if (nextMil && state.depth >= nextMil.depth) {
                state.lastMilestoneIdx++;
                
                const unlockedRaw = localStorage.getItem('sc_unlocked_achievements');
                const unlocked = unlockedRaw ? JSON.parse(unlockedRaw) as string[] : [];
                
                if (!unlocked.includes(nextMil.key)) {
                    unlocked.push(nextMil.key);
                    localStorage.setItem('sc_unlocked_achievements', JSON.stringify(unlocked));
                    
                    const mName = TRANSLATIONS[state.lang][`${nextMil.key}_name` as keyof typeof TRANSLATIONS['en']];
                    const mDesc = TRANSLATIONS[state.lang][`${nextMil.key}_desc` as keyof typeof TRANSLATIONS['en']];
                    triggerMilestone(mName || '', nextMil.depth, mDesc || '', nextMil.icon);
                }
            }

            if ((state.mode === 'dive' || state.mode === 'target') && state.swipesLeft <= 0 && state.velocity === 0 && !state.isDragging) {
                triggerGameOver();
            }

            if (depthRef.current) {
                depthRef.current.innerHTML = state.depth.toFixed(1) + '<span>cm</span>';
            }
            if (heatBarRef.current) heatBarRef.current.style.width = `${state.heat}%`;
            if (timeRef.current && timerLabelRef.current) {
                const tr = TRANSLATIONS[state.lang];
                const isTime = state.mode === 'time';
                const isTarget = state.mode === 'target';
                
                if (isTime) {
                    timerLabelRef.current.innerText = tr.hudPulse;
                    timeRef.current.innerHTML = state.timeLeft.toFixed(1) + '<span style="font-size: 0.5em; opacity: 0.6; margin-left: 2px;">s</span>';
                } else if (isTarget) {
                    timerLabelRef.current.innerText = tr.hudAttempts;
                    timeRef.current.innerHTML = `${state.swipesLeft} <span style="font-size: 0.4em; opacity: 0.6;">${tr.flicksShort}</span><div style="font-size: 14px; color: var(--accent-cyan); letter-spacing: 2px; margin-top: 4px; font-weight: 500;">${tr.targetLabel} ${state.targetDepth.toFixed(1)}cm</div>`;
                } else {
                    timerLabelRef.current.innerText = tr.hudRemaining;
                    timeRef.current.innerHTML = `${state.swipesLeft} <span style="font-size: 0.4em; opacity: 0.6;">${state.swipesLeft > 0 ? tr.goShort : tr.flicksShort}</span>`;
                }
            }
            
            if (jamOverlayRef.current) {
                if (state.isJammed) {
                    jamOverlayRef.current.style.opacity = '1';
                } else {
                    jamOverlayRef.current.style.opacity = '0';
                }
            }
            if (heatBarRef.current) {
                heatBarRef.current.style.backgroundColor = state.isJammed ? '#dc2626' : '#22d3ee';
            }
        }

        animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const startGame = (targetMode: 'dive' | 'time' | 'target', multiPlayers: number = 1) => {
    const state = gameState.current;
    state.mode = targetMode;
    state.playedMode = targetMode;
    state.velocity = 0;
    state.depth = 0;
    state.heat = 0;
    state.isJammed = false;
    state.lastMilestoneIdx = -1;
    state.isNewRecord = false;
    state.hasStarted = false;

    if (multiPlayers > 1) {
        state.multiplayer = { active: true, numPlayers: multiPlayers, currentPlayer: 1, scores: [] };
    } else {
        state.multiplayer = { active: false, numPlayers: 1, currentPlayer: 1, scores: [] };
    }

    state.swipesLeft = targetMode === 'target' ? 3 : 1;
    state.timeLeft = targetMode === 'time' ? 15 : 60;
    state.targetDepth = Math.floor(Math.random() * 80) + 20; // max 100, min 20
    
    setUiMode(targetMode);
  };

  const nextMultiplayerTurn = () => {
    const state = gameState.current;
    state.multiplayer.currentPlayer += 1;
    state.mode = 'target';
    state.velocity = 0;
    state.depth = 0;
    state.heat = 0;
    state.isJammed = false;
    state.swipesLeft = 3; 
    state.hasStarted = false;
    // Keep targetDepth the same
    setUiMode('target');
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const state = gameState.current;
    if (state.mode === 'menu' || state.mode === 'gameover') return;
    if (state.isJammed) return;

    if ((state.mode === 'dive' || state.mode === 'target') && state.swipesLeft <= 0) return; 

    state.isDragging = true;
    state.lastY = e.clientY;
    state.lastTime = performance.now();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const state = gameState.current;
    if (!state.isDragging) return;
    
    const now = performance.now();
    const dt = Math.max(now - state.lastTime, 1);
    const currentY = e.clientY;
    const dy = currentY - state.lastY; 
    
    const v = (-dy / dt) * 2; 

    if (Math.abs(dy) > 2) {
      state.hasStarted = true;
    }

    state.velocity = state.velocity * 0.7 + v * 0.3;

    state.lastY = currentY;
    state.lastTime = now;
  };

  const onPointerUp = () => {
    const state = gameState.current;
    if (state.isDragging) {
        state.isDragging = false;
        state.hasStarted = true;
        if (state.mode === 'dive' || state.mode === 'target') {
            state.swipesLeft--;
        }
    }
  };

  return (
    <div 
      ref={bgContainerRef}
      className="fixed inset-0 select-none overflow-hidden transition-colors duration-1000"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
      style={{ touchAction: 'none', backgroundColor: 'var(--bg)' }}
    >
      <AnimatePresence>
          {showSplash && (
              <motion.div 
                   key="splash"
                   initial={{ opacity: 1 }}
                   exit={{ opacity: 0 }}
                   transition={{ duration: 0.8 }}
                   className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-[#082f49]"
              >
                   <motion.div 
                       animate={{ scale: [1, 1.05, 1], filter: ['brightness(1)', 'brightness(1.5)', 'brightness(1)'] }} 
                       transition={{ repeat: Infinity, duration: 1.5 }}
                       className="w-32 h-32 mb-8 relative"
                   >
                       <img src="/icon.svg" alt="Icon" className="w-full h-full drop-shadow-[0_0_20px_rgba(34,211,238,0.5)] rounded-3xl" />
                   </motion.div>
                   <div className="text-cyan-400 font-mono text-sm tracking-[0.3em] animate-pulse">SYSTEM BOOTING...</div>
              </motion.div>
          )}
      </AnimatePresence>

      <div className="atmosphere"></div>
      <div className="drum-ring ring-1"></div>
      <div className="drum-ring ring-2"></div>

      <div className="shaft">
          <div className="grid-lines"></div>
      </div>

      <canvas ref={canvasRef} className="absolute inset-0 z-0 mix-blend-screen pointer-events-none" />

      <AnimatePresence>
          {(uiMode === 'dive' || uiMode === 'time' || uiMode === 'target') && (
              <motion.div 
                 initial={{ opacity: 0 }} 
                 animate={{ opacity: 1 }} 
                 exit={{ opacity: 0 }}
                 className="hud-overlay"
              >
                  <div className="hud-top">
                      <div>
                          <div className="mode-tag">
                            MODE: {uiMode === 'time' ? t('sprint15') : uiMode === 'target' ? t('targetModeTitle') : t('singleFlick')}
                          </div>
                          {gameState.current.multiplayer.active && (
                            <div className="text-yellow-400 font-black italic mt-2 text-sm drop-shadow-[0_0_5px_rgba(234,179,8,0.8)] uppercase tracking-widest">
                               {t('player')} {gameState.current.multiplayer.currentPlayer} / {gameState.current.multiplayer.numPlayers}
                            </div>
                          )}
                          <div style={{ marginTop: '12px', fontSize: '11px', opacity: 0.8, fontFamily: 'var(--font-mono)' }}>
                              {`${t('bestOdometer')} ${uiMode === 'time' ? `${gameState.current.highScoreTime.toFixed(1)}cm` : uiMode === 'target' ? `${gameState.current.highScoreTarget.toFixed(1)}%` : `${gameState.current.highScoreDive.toFixed(1)}cm`}`}
                          </div>
                      </div>
                      <div className="timer-box">
                          <div ref={timerLabelRef} className="timer-label">{uiMode === 'time' ? t('hudPulse') : uiMode === 'target' ? t('hudAttempts') : t('hudRemaining')}</div>
                          <div ref={timeRef} className="timer-val">...</div>
                      </div>
                  </div>

                  <div className="flex-1 flex items-center justify-center relative">
                       <div ref={jamOverlayRef} className="absolute flex flex-col items-center opacity-0 transition-opacity duration-300">
                            <span className="text-[var(--accent-red)] font-bold text-5xl tracking-widest drop-shadow-[0_0_15px_var(--accent-red)]">{t('hudSystemJammed')}</span>
                            <span className="text-[#ffb3c6] font-mono mt-2 animate-pulse">{t('hudCooling')}</span>
                       </div>

                       {opponent && uiMode === 'dive' && gameState.current.depth > opponent.depth && (
                         <div className="absolute top-1/4 right-8 flex flex-col items-end opacity-50 z-10 pointer-events-none">
                            <span className="text-white/30 font-mono text-xs mb-1">{t('hudShadow')}</span>
                            <span className="text-cyan-300 font-bold tracking-widest">{opponent.nickname || t('hudUnknown')}</span>
                            <span className="text-white font-mono text-xl">{opponent.depth.toFixed(1)}cm</span>
                         </div>
                       )}
                  </div>

                  <div className="hud-bottom">
                      <div className="stat-group">
                          <div className="label">{t('hudDepth')}</div>
                          <div ref={depthRef} className="odometer">0<span>M</span></div>
                      </div>

                      {burnoutEnabledSetting && (
                      <div className="stat-group">
                          <div className="heat-container">
                              <div className="label" style={{display: 'flex', justifyContent: 'space-between', paddingBottom: '4px'}}>
                                  <span style={{color: '#22d3ee'}}>{t('hudBurnout')}</span>
                                  <span style={{color: 'var(--accent-red)'}}>{t('hudIfFull')}</span>
                              </div>
                              <div className="heat-bar-outer">
                                  <div ref={heatBarRef} className="heat-bar-inner"></div>
                              </div>
                          </div>
                      </div>
                      )}
                      
                      <div className="stat-group">
                          <div className="friction-indicator">
                              <div className="label">{t('hudFriction')}</div>
                              <div style={{fontSize: '24px'}}>{Math.max(0, 0.985 - Math.min(0.02, gameState.current.depth * 0.0000005)).toFixed(2)}<span style={{fontSize: '12px', opacity: 0.5}}>μ</span></div>
                          </div>
                      </div>
                  </div>
              </motion.div>
          )}
      </AnimatePresence>

      <AnimatePresence>
          {uiMode === 'menu' && !showLeaderboard && !showProfile && (
              <MenuOverlay 
                  onStart={startGame} 
                  hsDive={gameState.current.highScoreDive} 
                  hsTime={gameState.current.highScoreTime}
                  hsTarget={gameState.current.highScoreTarget}
                  user={user}
                  userProfile={userProfile}
                  onLeaderboard={() => setShowLeaderboard(true)}
                  onProfile={() => setShowProfile(true)}
                  lang={lang}
                  setLang={setLang}
              />
          )}
          {uiMode === 'menu' && showLeaderboard && (
              <LeaderboardOverlay userCountry={userCountry} onClose={() => setShowLeaderboard(false)} lang={lang} />
          )}
          {uiMode === 'menu' && showProfile && user && (
              <ProfileOverlay 
                user={user} 
                userProfile={userProfile} 
                onClose={() => setShowProfile(false)} 
                lang={lang} 
                burnoutEnabled={burnoutEnabledSetting}
                setBurnoutEnabled={setBurnoutEnabledSetting}
              />
          )}
          {uiMode === 'multi_transition' && (
              <MultiTransitionOverlay 
                 state={gameState.current}
                 onNext={nextMultiplayerTurn}
                 lang={lang}
              />
          )}
          {uiMode === 'multi_results' && (
              <MultiResultsOverlay 
                 state={gameState.current}
                 onRestart={() => setUiMode('menu')}
                 lang={lang}
              />
          )}
          {uiMode === 'gameover' && (
              <GameOverOverlay mode={gameState.current.playedMode as any} depth={gameState.current.depth} targetDepth={gameState.current.targetDepth} onRestart={() => setUiMode('menu')} lang={lang} isNewRecord={gameState.current.isNewRecord} />
          )}
      </AnimatePresence>

      <AnimatePresence>
          {flashMilestone && (
              <motion.div
                  key="milestone"
                  initial={{ filter: 'blur(20px)', opacity: 0, scale: 0.8 }}
                  animate={{ filter: 'blur(0px)', opacity: 1, scale: 1 }}
                  exit={{ filter: 'blur(10px)', opacity: 0, scale: 1.2 }}
                  className="milestone-container"
              >
                  <div className="depth-marker">{flashMilestone.depth.toFixed(1)}cm</div>
                  <div className="milestone-card">
                      <div className="flex items-center justify-center p-2 sm:p-4 bg-white/5 rounded-xl border border-white/10 mb-4 h-16 sm:h-24 text-cyan-400">
                          {flashMilestone.icon ? (
                              <flashMilestone.icon strokeWidth={1.5} className="w-10 h-10 sm:w-16 sm:h-16 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                          ) : (
                              <div className="text-3xl sm:text-4xl">🏆</div>
                          )}
                      </div>
                      <div className="milestone-info">
                          <div style={{ color: 'var(--accent-cyan)', fontSize: '10px', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '1px' }}>{t('milestoneUnlocked')}</div>
                          <h3>{flashMilestone.name}</h3>
                          <p>{flashMilestone.desc}</p>
                      </div>
                  </div>
              </motion.div>
          )}
      </AnimatePresence>

    </div>
  );
}

function MenuOverlay({ onStart, hsDive, hsTime, hsTarget, user, userProfile, onLeaderboard, onProfile, lang, setLang }: { 
    onStart: (m: 'dive'|'time'|'target', multiPlayers?: number)=>void, 
    hsDive: number, hsTime: number, hsTarget: number,
    user: User | null, userProfile: any, 
    onLeaderboard: ()=>void, onProfile: ()=>void,
    lang: Language, setLang: (l: Language)=>void
}) {
  const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
  const [showPartyConfig, setShowPartyConfig] = useState(false);
  const [numPlayers, setNumPlayers] = useState(2);

  const handleLogin = async () => {
    try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
        if (auth.currentUser) {
            const uid = auth.currentUser.uid;
            const displayName = auth.currentUser.displayName || 'Scroller';
            const country = navigator.language.split('-')[1]?.toUpperCase() || 'XX';
            try {
               await setDoc(doc(db, 'users', uid), { 
                   displayName: displayName.substring(0, 99), 
                   photoURL: auth.currentUser.photoURL || '', 
                   country: country.substring(0, 2) 
               }, { merge: true });
            } catch (e) {
               console.warn("Failed to write to users collection:", e);
            }
        }
    } catch (e) {
        console.error("Login failed:", e);
    }
  };

  return (
    <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        onPointerDown={e => e.stopPropagation()} 
    >
        {showPartyConfig && (
            <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
                <div className="flex flex-col items-center p-8 border border-yellow-500/30 bg-black rounded-3xl max-w-sm w-full shadow-[0_0_50px_rgba(234,179,8,0.2)]">
                    <TargetIcon className="w-12 h-12 text-yellow-400 mb-4" />
                    <h2 className="text-3xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-tr from-yellow-400 to-orange-200 mb-2 uppercase">{t('targetModeTitle')}</h2>
                    
                    <div className="flex items-center gap-6 my-8">
                        <button onClick={()=>setNumPlayers(Math.max(1, numPlayers-1))} className="w-12 h-12 rounded-full border border-yellow-500/50 text-yellow-400 text-2xl flex items-center justify-center hover:bg-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.2)]">-</button>
                        <div className="text-5xl font-black italic text-white w-20 text-center drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]">{numPlayers}</div>
                        <button onClick={()=>setNumPlayers(Math.min(8, numPlayers+1))} className="w-12 h-12 rounded-full border border-yellow-500/50 text-yellow-400 text-2xl flex items-center justify-center hover:bg-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.2)]">+</button>
                    </div>
                    <div className="text-yellow-300 font-mono tracking-widest text-sm mb-8 uppercase">
                        {numPlayers} {numPlayers === 1 ? t('player') : t('players')}
                    </div>

                    <button onClick={() => { setShowPartyConfig(false); onStart('target', numPlayers); }} className="w-full py-4 bg-yellow-600 hover:bg-yellow-500 text-black font-black italic tracking-widest text-xl rounded transition-colors mb-4 uppercase shadow-[0_0_20px_rgba(234,179,8,0.4)]">
                        {numPlayers === 1 ? t('targetModeTitle') : t('startParty')}
                    </button>
                    <button onClick={() => setShowPartyConfig(false)} className="text-white/50 hover:text-white uppercase font-mono text-xs tracking-widest p-2">
                        {t('closeBtn')}
                    </button>
                </div>
            </div>
        )}

        <div className="max-w-4xl w-full p-6 md:p-8 flex flex-col items-center overflow-y-auto max-h-screen no-scrollbar relative">
             <div className="w-full flex justify-between items-center mb-12 sm:absolute sm:top-6 sm:inset-x-0 sm:px-8 pointer-events-none">
                 <div className="pointer-events-auto">
                    <button 
                        onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
                        className="px-3 py-1.5 text-[10px] font-mono border border-white/20 bg-white/5 hover:bg-white/10 text-white rounded transition-colors"
                    >
                        {lang === 'en' ? 'ESPAÑOL' : 'ENGLISH'}
                    </button>
                 </div>
                 
                 <div className="flex items-center gap-2 sm:gap-4 pointer-events-auto">
                     {user ? (
                         <button onClick={onProfile} className="flex items-center gap-2 text-white/80 hover:text-white px-2 py-1 sm:px-3 sm:py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all font-mono text-[10px] sm:text-xs">
                             <img src={user.photoURL || ''} alt="" className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border border-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.5)]" referrerPolicy="no-referrer" />
                             <span className="max-w-[80px] truncate">{userProfile?.nickname || user.displayName?.toUpperCase()}</span>
                         </button>
                     ) : (
                         <button onClick={handleLogin} className="px-3 py-1.5 text-[10px] sm:text-xs font-mono border border-white/20 bg-white/5 hover:bg-white/10 text-white rounded transition-colors">
                             {t('loginBtn')}
                         </button>
                     )}
                     <button onClick={onLeaderboard} className="px-3 py-1.5 text-[10px] sm:text-xs font-mono border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 rounded transition-colors">
                         {t('rankingsBtn')}
                     </button>
                 </div>
             </div>

             <div className="text-center mb-6 mt-4 sm:mt-8">
                 <h1 className="text-5xl sm:text-6xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-tr from-cyan-600 via-cyan-300 to-white drop-shadow-[0_0_15px_rgba(34,211,238,0.8)]">{t('heroTitle')}</h1>
                 <p className="text-white/60 font-mono tracking-[0.4em] text-sm mt-4 uppercase">{t('heroSub')}</p>
             </div>

             <div className="w-full max-w-5xl px-4 flex flex-col gap-3">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                      {/* Mode: SINGLE FLICK */}
                   <button 
                       onClick={() => onStart('dive')}
                       className="group relative flex flex-row items-center gap-4 p-4 bg-black/40 border border-cyan-500/20 hover:border-cyan-500/50 rounded-2xl transition-all hover:translate-y-[-2px] hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] overflow-hidden text-left"
                   >
                       <div className="absolute top-0 left-0 w-1 h-full bg-cyan-400 scale-y-0 group-hover:scale-y-100 transition-transform duration-500" />
                       <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 group-hover:bg-cyan-500/20 transition-colors shrink-0">
                           <Zap className="w-5 h-5 text-cyan-400" />
                       </div>
                       <div className="flex-1 min-w-0">
                           <h2 className="text-base font-black italic tracking-tighter group-hover:text-cyan-300 transition-colors uppercase leading-none mb-1">{t('singleFlick')}</h2>
                           <div className="flex items-center gap-2 text-[10px] text-cyan-400 font-mono">
                               <Trophy className="w-2.5 h-2.5 opacity-60" />
                               {hsDive.toFixed(1)}cm
                           </div>
                       </div>
                   </button>

                   {/* Mode: 15s SPRINT */}
                   <button 
                       onClick={() => onStart('time')}
                       className="group relative flex flex-row items-center gap-4 p-4 bg-black/40 border border-red-500/20 hover:border-red-500/50 rounded-2xl transition-all hover:translate-y-[-2px] hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] overflow-hidden text-left"
                   >
                       <div className="absolute top-0 left-0 w-1 h-full bg-red-400 scale-y-0 group-hover:scale-y-100 transition-transform duration-500" />
                       <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 group-hover:bg-red-500/20 transition-colors shrink-0">
                           <Timer className="w-5 h-5 text-red-400" />
                       </div>
                       <div className="flex-1 min-w-0">
                           <h2 className="text-base font-black italic tracking-tighter group-hover:text-red-300 transition-colors uppercase leading-none mb-1">{t('sprint15')}</h2>
                           <div className="flex items-center gap-2 text-[10px] text-red-400 font-mono">
                               <Trophy className="w-2.5 h-2.5 opacity-60" />
                               {hsTime.toFixed(1)}cm
                           </div>
                       </div>
                   </button>

                   {/* Mode: TARGET MATCH */}
                   <button 
                       onClick={() => setShowPartyConfig(true)}
                       className="group relative flex flex-row items-center gap-4 p-4 bg-black/40 border border-yellow-500/20 hover:border-yellow-500/50 rounded-2xl transition-all hover:translate-y-[-2px] hover:shadow-[0_0_20px_rgba(234,179,8,0.15)] overflow-hidden text-left"
                   >
                       <div className="absolute top-0 left-0 w-1 h-full bg-yellow-400 scale-y-0 group-hover:scale-y-100 transition-transform duration-500" />
                       <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 group-hover:bg-yellow-500/20 transition-colors shrink-0">
                           <TargetIcon className="w-5 h-5 text-yellow-400" />
                       </div>
                       <div className="flex-1 min-w-0">
                           <h2 className="text-base font-black italic tracking-tighter group-hover:text-yellow-300 transition-colors uppercase leading-none mb-1">{t('targetHit')}</h2>
                           <div className="flex items-center gap-2 text-[10px] text-yellow-500 font-mono">
                               <Trophy className="w-2.5 h-2.5 opacity-60" />
                               {Math.floor(hsTarget)}%
                           </div>
                       </div>
                   </button>
                 </div>
              </div>
        </div>
    </motion.div>
  );
}

function GameOverOverlay({ mode, depth, targetDepth, onRestart, lang, isNewRecord }: { mode: Mode, depth: number, targetDepth: number, onRestart: ()=>void, lang: Language, isNewRecord: boolean }) {
  const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;

  const handleShare = async () => {
      let text = '';
      const scoreVal = mode === 'target' 
          ? (depth > targetDepth ? 0 : parseFloat(((depth / targetDepth) * 100).toFixed(1)))
          : parseFloat(depth.toFixed(1));

      if (mode === 'target') {
          text = t('shareTargetText').replace('{perc}', String(scoreVal));
      } else {
          text = t('shareDiveText').replace('{depth}', scoreVal.toFixed(1));
      }
      text += `\n\nPlay here: https://scroll-challenge.vercel.app`;
      
      try {
          if (navigator.share) {
              await navigator.share({
                  title: t('heroTitle'),
                  text: text,
              });
          } else {
              await navigator.clipboard.writeText(text);
              alert(t('shareAlert'));
          }
      } catch (e) {
          console.error(e);
      }
  };

  return (
    <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
        onPointerDown={e => e.stopPropagation()} 
    >
        <div className="flex flex-col items-center p-12 border border-white/10 bg-white/5 rounded-3xl max-w-sm w-full mx-4 text-center relative overflow-hidden">
             
             {isNewRecord && (
                 <motion.div 
                     initial={{ scale: 0, rotate: -15, opacity: 0 }}
                     animate={{ scale: [1.2, 1], rotate: [-15, 0], opacity: 1 }}
                     transition={{ duration: 0.5, type: 'spring' }}
                     className="absolute top-4 -right-12 bg-red-600/90 text-white font-black px-12 py-1 rotate-[45deg] border-y border-white/50 drop-shadow-[0_0_15px_rgba(220,38,38,0.8)] tracking-widest text-xs z-10"
                 >
                     {t('newRecordText')}
                 </motion.div>
             )}

             <div className="text-xl tracking-[0.5em] text-white/50 mb-4 font-mono">{t('systemHalted')}</div>
             
             {mode === 'target' ? (
                 <div className="w-full flex flex-col items-center mt-2">
                     <div className="w-full bg-black/40 rounded p-4 mb-6 border border-white/10 flex flex-col gap-3">
                         <div className="flex justify-between items-center font-mono text-sm">
                             <span className="text-white/50 tracking-widest">{t('targetLabel')}</span>
                             <span className="text-yellow-400 font-bold">{targetDepth.toFixed(1)}cm</span>
                         </div>
                         <div className="flex justify-between items-center font-mono text-sm">
                             <span className="text-white/50 tracking-widest">{t('reachedLabel')}</span>
                             <span className="text-white font-bold">{depth.toFixed(1)}cm</span>
                         </div>
                     </div>
                     
                     <div className="text-yellow-400/80 tracking-widest font-mono text-sm mb-2 uppercase font-bold">{t('accuracyLabel')}</div>
                     <div className="text-7xl sm:text-8xl font-black tracking-tighter text-yellow-400 drop-shadow-[0_0_20px_rgba(253,224,71,0.8)] mb-8 bg-black/60 px-8 py-4 rounded-2xl border border-yellow-400/30">
                         {depth > targetDepth ? 0 : parseFloat(((depth / targetDepth) * 100).toFixed(1))}%
                     </div>
                 </div>
             ) : (
                 <>
                     <div className="text-7xl sm:text-8xl font-black tracking-tighter text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.9)] mt-4 mb-2 bg-black/60 px-8 py-4 rounded-2xl border border-white/20">
                         {depth.toFixed(1)}
                     </div>
                     <div className="text-cyan-400 tracking-widest font-mono text-sm mb-8">{t('finalDepthLabel')}</div>
                 </>
             )}

             <div className="flex flex-col gap-4 w-full">
                 <button 
                     onClick={handleShare}
                     className="w-full py-4 bg-white text-black font-bold font-mono tracking-widest rounded transition-all hover:bg-gray-200 shadow-[0_0_15px_rgba(255,255,255,0.4)]"
                 >
                     {t('shareResults')}
                 </button>
                 <button 
                     onClick={onRestart}
                     className="w-full py-4 border border-cyan-500/50 hover:bg-cyan-500/20 text-cyan-300 font-mono tracking-widest rounded transition-colors"
                 >
                     {t('rebootSystem')}
                 </button>
             </div>
        </div>
    </motion.div>
  );
}

function LeaderboardOverlay({ userCountry, onClose, lang }: { userCountry: string, onClose: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const [mode, setMode] = useState<'dive'|'time'|'target'>('dive');
    const [scope, setScope] = useState<'global'|'country'>('global');
    const [scores, setScores] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchScores = async () => {
            setLoading(true);
            try {
                const colName = scope === 'global' ? `scores_${mode}` : `scores_${mode}_${userCountry}`;
                const sortOrder = mode === 'target' ? 'desc' : 'desc'; // All modes higher is better now
                const q = query(collection(db, colName), orderBy("depth", sortOrder), limit(10));
                const snap = await getDocs(q);
                const s = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setScores(s);
            } catch (err) {
                console.error("Leaderboard fetch error:", err);
            }
            setLoading(false);
        };
        fetchScores();
    }, [mode, scope, userCountry]);

    return (
        <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: 50 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg"
            onPointerDown={e => e.stopPropagation()} 
        >
            <div className="max-w-3xl w-full p-8 border border-cyan-500/30 bg-cyan-900/10 rounded-3xl backdrop-blur-xl max-h-[80vh] flex flex-col">
                <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                        <h2 className="text-2xl font-mono text-cyan-400 tracking-[0.2em] flex items-center gap-4">
                           {t('worldRankings')}
                           {!auth.currentUser && <span className="text-xs text-red-500 bg-red-500/10 px-2 py-1 rounded border border-red-500/20">{t('authRequired')}</span>}
                        </h2>
                    <button onClick={onClose} className="text-white/50 hover:text-white font-mono text-xs tracking-widest">{t('closeBtn')}</button>
                </div>

                <div className="flex gap-4 mb-6">
                    <div className="flex bg-black/40 rounded border border-white/10 p-1">
                        <button onClick={() => setMode('dive')} className={`px-4 py-2 font-mono text-xs ${mode === 'dive' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50'}`}>{t('dive')}</button>
                        <button onClick={() => setMode('time')} className={`px-4 py-2 font-mono text-xs ${mode === 'time' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50'}`}>{t('time')}</button>
                        <button onClick={() => setMode('target')} className={`px-4 py-2 font-mono text-xs ${mode === 'target' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50'}`}>{t('target')}</button>
                    </div>
                    <div className="flex bg-black/40 rounded border border-white/10 p-1">
                        <button onClick={() => setScope('global')} className={`px-4 py-2 font-mono text-xs flex items-center gap-2 ${scope === 'global' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50'}`}>
                            {t('global')}
                        </button>
                        <button onClick={() => setScope('country')} className={`px-4 py-2 font-mono text-xs flex items-center gap-2 ${scope === 'country' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50'}`}>
                            {userCountry}
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-4 space-y-2">
                    {loading ? (
                        <div className="text-white/30 text-center font-mono py-10">{t('fetchingCloud')}</div>
                    ) : scores.length === 0 ? (
                        <div className="text-white/30 text-center font-mono py-10">{t('noDataFound')}</div>
                    ) : (
                        scores.map((s, i) => {
                            let rankStyles = "text-cyan-500/50";
                            let bgStyles = "bg-white/5 hover:bg-white/10";
                            let glow = "";
                            
                            if (i === 0) {
                                rankStyles = "text-yellow-400 font-bold drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]";
                                bgStyles = "bg-yellow-500/10 border-yellow-500/30";
                                glow = "shadow-[0_4px_24px_-8px_rgba(250,204,21,0.3)]";
                            } else if (i === 1) {
                                rankStyles = "text-gray-300 font-bold drop-shadow-[0_0_8px_rgba(209,213,219,0.8)]";
                                bgStyles = "bg-gray-300/10 border-gray-300/30";
                            } else if (i === 2) {
                                rankStyles = "text-amber-600 font-bold drop-shadow-[0_0_8px_rgba(217,119,6,0.8)]";
                                bgStyles = "bg-amber-600/10 border-amber-600/30";
                            }

                            return (
                            <div key={s.id} className={`flex justify-between items-center p-4 border border-white/5 rounded transition-all ${bgStyles} ${glow}`}>
                                <div className="flex items-center gap-4">
                                    <span className={`font-mono w-8 text-right text-lg ${rankStyles}`}>{i === 0 ? '👑' : `#${i+1}`}</span>
                                    
                                    {s.photoURL ? (
                                        <img src={s.photoURL} alt="avatar" referrerPolicy="no-referrer" className="w-10 h-10 rounded-full border border-white/20" />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center font-mono text-cyan-500/50">?</div>
                                    )}

                                    <div className="flex flex-col">
                                        <span className="text-white font-bold text-lg tracking-tight">{s.nickname || s.displayName}</span>
                                        <span className="text-cyan-300/70 text-[10px] font-mono mt-1">{t('pilotId')} {s.uid.substring(0, 6)} | {t('regionLabel')} {s.country}</span>
                                    </div>
                                </div>
                                <div className="font-mono text-cyan-300 text-2xl font-bold">
                                    {mode === 'target' && s.depth === 100 ? t('bullseye') : s.depth.toFixed(1)}
                                    {!(mode === 'target' && s.depth === 100) && <span className="text-xs text-white/40 ml-1">{mode === 'target' ? '%' : 'cm'}</span>}
                                </div>
                            </div>
                        )})
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function ProfileOverlay({ 
    user, 
    userProfile, 
    onClose, 
    lang, 
    burnoutEnabled, 
    setBurnoutEnabled 
}: { 
    user: User, 
    userProfile: any, 
    onClose: ()=>void, 
    lang: Language,
    burnoutEnabled: boolean,
    setBurnoutEnabled: (v: boolean)=>void
}) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const [nickname, setNickname] = useState(userProfile?.nickname || '');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        try {
            await setDoc(doc(db, 'users', user.uid), { nickname: nickname.substring(0, 20) }, { merge: true });
            onClose();
        } catch (e) {
            console.error(e);
        }
        setSaving(false);
    };

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0, scale: 1.05 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
            onPointerDown={e => e.stopPropagation()} 
        >
            <div className="flex flex-col items-center p-8 border border-cyan-500/30 bg-cyan-900/10 rounded-3xl max-w-sm w-full backdrop-blur-xl">
                 <div className="text-cyan-400 tracking-widest font-mono text-xs mb-8">{t('pilotConfig')}</div>
                 
                 <img src={user.photoURL || ''} alt="" className="w-24 h-24 rounded-full border-2 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] mb-6" referrerPolicy="no-referrer" />
                 
                 <div className="w-full mb-6">
                     <label className="block text-white/50 font-mono text-[10px] mb-2">{t('callsignLabel')}</label>
                     <input 
                         type="text" 
                         value={nickname}
                         onChange={e => setNickname(e.target.value)}
                         maxLength={20}
                         placeholder={user.displayName || t('placeholderNick')}
                         className="w-full bg-black/50 border border-white/20 rounded px-4 py-3 text-white font-mono focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(34,211,238,0.3)] transition-all"
                     />
                 </div>

                 <div className="w-full mb-10 flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl">
                     <div className="flex flex-col text-left">
                        <span className="text-white font-mono text-[10px] uppercase tracking-wider">{t('burnoutToggle')}</span>
                        <span className="text-cyan-400 font-bold text-[10px] mt-1">
                            {burnoutEnabled ? t('burnoutEnabled') : t('burnoutDisabled')}
                        </span>
                     </div>
                     <button 
                        onClick={() => setBurnoutEnabled(!burnoutEnabled)}
                        className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${burnoutEnabled ? 'bg-cyan-500' : 'bg-white/20'}`}
                     >
                        <motion.div 
                            animate={{ x: burnoutEnabled ? 20 : 0 }}
                            className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-lg"
                        />
                     </button>
                 </div>

                 <div className="flex gap-4 w-full">
                     <button 
                         onClick={onClose}
                         className="flex-1 py-3 border border-white/20 text-white/70 hover:text-white hover:bg-white/5 font-mono tracking-widest rounded transition-colors"
                     >
                         {t('cancelBtn')}
                     </button>
                     <button 
                         onClick={handleSave}
                         disabled={saving}
                         className="flex-1 py-3 border border-cyan-500/50 bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 font-mono tracking-widest rounded transition-colors disabled:opacity-50"
                     >
                         {saving ? t('syncingBtn') : t('confirmBtn')}
                     </button>
                 </div>
            </div>
        </motion.div>
    );
}

function MultiTransitionOverlay({ state, onNext, lang }: { state: GameState, onNext: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const mp = state.multiplayer;
    const prevPlayer = mp.currentPlayer;
    const nextPlayer = mp.currentPlayer + 1;
    const lastScore = mp.scores[mp.scores.length - 1];

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-4"
        >
            <div className="flex flex-col items-center w-full max-w-sm">
                <div className="mb-12 flex flex-col items-center opacity-80">
                    <div className="text-white/50 font-mono text-sm tracking-widest uppercase mb-2">{t('player')} {prevPlayer} {t('accuracyLabel')}</div>
                    <div className="text-5xl font-black text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">{lastScore.acc.toFixed(1)}%</div>
                    <div className="text-white/40 text-xs font-mono mt-2 tracking-widest">{lastScore.depth.toFixed(1)}cm / {state.targetDepth.toFixed(1)}cm</div>
                </div>

                <div className="w-full h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent mb-12"></div>

                <div className="text-cyan-300 font-mono tracking-widest mb-4 uppercase text-center text-sm">
                    {t('passDevice')}
                </div>
                <div className="text-6xl font-black italic text-white drop-shadow-[0_0_20px_rgba(34,211,238,0.5)] mb-12 uppercase">
                    {t('player')} {nextPlayer}
                </div>

                <button 
                    onClick={onNext}
                    className="w-full py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black italic tracking-widest text-2xl rounded-xl transition-all shadow-[0_0_30px_rgba(34,211,238,0.3)] shadow-cyan-500/20 uppercase"
                >
                    {t('ready')}
                </button>
            </div>
        </motion.div>
    );
}

function MultiResultsOverlay({ state, onRestart, lang }: { state: GameState, onRestart: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const mp = state.multiplayer;
    
    // sort scores descending based on acc
    const sortedScores = [...mp.scores].sort((a, b) => b.acc - a.acc);
    const topScore = sortedScores[0].acc;
    const winners = sortedScores.filter(s => s.acc === topScore);

    return (
        <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-4 py-12 overflow-y-auto"
        >
            <div className="flex flex-col items-center w-full max-w-md bg-zinc-900/50 border border-white/10 rounded-3xl p-6 shadow-[0_0_50px_rgba(34,211,238,0.2)]">
                <TargetIcon className="w-12 h-12 text-cyan-400 mb-4 opacity-50" />
                <div className="text-cyan-400 font-mono tracking-widest uppercase mb-2 text-sm">{t('results')}</div>
                <div className="text-3xl sm:text-4xl font-black italic text-transparent bg-clip-text bg-gradient-to-tr from-cyan-400 to-white drop-shadow-md mb-8 uppercase text-center">
                    {winners.length > 1 ? t('tie') : `${t('player')} ${winners[0].player} ${t('winner')}`}
                </div>

                <div className="w-full flex flex-col gap-3 mb-8">
                    {sortedScores.map((score, i) => (
                        <div key={score.player} className={`flex items-center justify-between p-4 rounded-xl border ${i === 0 ? 'bg-cyan-500/20 border-cyan-500/50' : 'bg-black/50 border-white/10'}`}>
                            <div className="flex items-center gap-4">
                                <div className={`font-black text-2xl ${i === 0 ? 'text-cyan-400' : 'text-white/50'}`}>#{i + 1}</div>
                                <div className={`font-bold uppercase ${i === 0 ? 'text-white' : 'text-white/80'}`}>{t('player')} {score.player}</div>
                            </div>
                            <div className="flex flex-col items-end">
                                <div className={`font-mono font-bold text-xl ${i === 0 ? 'text-cyan-300' : 'text-white/60'}`}>{score.acc.toFixed(1)}%</div>
                                <div className="text-[10px] text-white/30 font-mono mt-1">{score.depth.toFixed(1)}cm / {state.targetDepth.toFixed(1)}cm</div>
                            </div>
                        </div>
                    ))}
                </div>

                <button 
                    onClick={onRestart}
                    className="w-full py-4 border border-white/20 hover:bg-white/10 text-white font-mono tracking-widest text-sm rounded-xl transition-all uppercase"
                >
                    {t('closeBtn')}
                </button>
            </div>
        </motion.div>
    );
}