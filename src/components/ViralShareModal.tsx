/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Viral Share & Flex Card Suite
 * Designed to maximize social engagement, duels, and viral reach.
 */

import React, { useState } from 'react';
import { Share2, Trophy, Copy, Check, MessageSquare, Twitter, Sparkles, Shield } from 'lucide-react';

interface ViralShareModalProps {
    score: number;
    mode: string;
    isNewRecord: boolean;
    lang: 'en' | 'es';
    onClose: () => void;
}

const TAUNTS_EN = [
    "100% Anti-Cheat proof! Our AI blocks every exploit. Can your pure thumb beat this?",
    "Try to cheat and the TFM physics engine stops you instantly. Beat my score legally if you dare!",
    "Pure thumb velocity with zero exploits. Prove your reflexes are legit!",
    "The ultimate scrolling sport champion. Come and take my crown!"
];

const TAUNTS_ES = [
    "¡100% Anti-Trampas! El sistema TFM bloquea cualquier hack al instante. ¿Superas mi marca con pulgar legal?",
    "Intenta hacer trampas y la física te frena en seco. ¡A ver si igualas este score con habilidad pura!",
    "Velocidad de pulgar sin exploits ni atajos. ¡Demuestra que tus reflejos son legales!",
    "El rey indiscutible del scroll. ¡Ven y quítame la corona si te atreves!"
];

export const ViralShareModal: React.FC<ViralShareModalProps> = ({
    score,
    mode,
    isNewRecord,
    lang,
    onClose
}) => {
    const [copied, setCopied] = useState(false);
    const [tauntIdx, setTauntIdx] = useState(0);

    const taunts = lang === 'es' ? TAUNTS_ES : TAUNTS_EN;
    const currentTaunt = taunts[tauntIdx];

    const shareText = `${currentTaunt} 🎮 Score: ${score.toFixed(1)}${mode === 'target' ? '%' : 'cm'} [Scroll Challenge TFM]`;
    const shareUrl = window.location.href;

    const handleCopy = () => {
        navigator.clipboard.writeText(`${shareText} - ${shareUrl}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleWhatsApp = () => {
        const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + " " + shareUrl)}`;
        window.open(url, '_blank');
    };

    const handleTwitter = () => {
        const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
        window.open(url, '_blank');
    };

    const cycleTaunt = () => {
        setTauntIdx((prev) => (prev + 1) % taunts.length);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
            <div className="relative w-full max-w-md bg-gradient-to-b from-gray-900 via-black to-gray-950 border border-yellow-500/40 rounded-3xl p-6 shadow-[0_0_50px_rgba(234,179,8,0.2)] text-white overflow-hidden">
                
                {/* Background glow */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-yellow-500/20 border border-yellow-400/40">
                            <Share2 className="w-5 h-5 text-yellow-400 animate-bounce" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black italic tracking-wider text-yellow-300 uppercase">
                                {lang === 'es' ? '¡Desafía a tus Amigos!' : 'Challenge Your Friends!'}
                            </h3>
                            <p className="text-[10px] font-mono text-white/50 uppercase tracking-widest">
                                {lang === 'es' ? 'Anticheat invicto · Pura habilidad' : 'Anti-cheat undefeated · Pure skill'}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors text-xs font-mono"
                    >
                        ✕
                    </button>
                </div>

                {/* Score Flex Card Preview */}
                <div className="bg-gradient-to-r from-cyan-950/40 via-purple-950/40 to-yellow-950/40 border border-white/15 rounded-2xl p-4 mb-5 text-center relative overflow-hidden">
                    <div className="absolute top-2 right-2 flex items-center gap-1 text-[9px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/30">
                        <Shield className="w-3 h-3" />
                        <span>100% ANTI-CHEAT PROOF</span>
                    </div>

                    <div className="text-[11px] font-mono text-white/60 uppercase tracking-widest mb-1">
                        {mode.toUpperCase()} {isNewRecord && '🔥 NEW RECORD'}
                    </div>
                    <div className="text-4xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-200">
                        {score.toFixed(1)} {mode === 'target' ? '%' : 'cm'}
                    </div>
                    <div className="mt-2 text-[10px] font-mono text-yellow-200/70 flex items-center justify-center gap-1">
                        <Sparkles className="w-3 h-3 text-yellow-400" />
                        <span>Scroll Challenge · TFM Masterpiece</span>
                    </div>
                </div>

                {/* Taunt selector */}
                <div className="mb-5">
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-mono text-white/60 uppercase tracking-wider">
                            {lang === 'es' ? 'Mensaje Desafiant / Burlas:' : 'Viral Taunt Message:'}
                        </label>
                        <button 
                            onClick={cycleTaunt}
                            className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 underline"
                        >
                            {lang === 'es' ? '🔄 Cambiar frase' : '🔄 Cycle taunt'}
                        </button>
                    </div>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-xs font-mono text-yellow-100/90 italic">
                        "{currentTaunt}"
                    </div>
                </div>

                {/* Share Action Buttons */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                    <button
                        onClick={handleWhatsApp}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black italic tracking-wider text-xs rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all"
                    >
                        <MessageSquare className="w-4 h-4" />
                        <span>WHATSAPP</span>
                    </button>
                    <button
                        onClick={handleTwitter}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-sky-600 hover:bg-sky-500 text-white font-black italic tracking-wider text-xs rounded-xl shadow-[0_0_15px_rgba(2,132,199,0.3)] transition-all"
                    >
                        <Twitter className="w-4 h-4" />
                        <span>X / TWITTER</span>
                    </button>
                </div>

                <button
                    onClick={handleCopy}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-mono text-xs rounded-xl transition-all"
                >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-yellow-400" />}
                    <span>{copied ? (lang === 'es' ? '¡Enlace copiado al portapapeles!' : 'Link copied to clipboard!') : (lang === 'es' ? 'Copiar enlace y resultado' : 'Copy link & score')}</span>
                </button>
            </div>
        </div>
    );
};
