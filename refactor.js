const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf-8');

// Remove Firebase imports
code = code.replace(/import \{ auth, db \} from '\.\/firebase';\n/, '');
code = code.replace(/import \{ signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User \} from 'firebase\/auth';\n/, '');
code = code.replace(/import \{ doc, setDoc, getDoc, collection, query, orderBy, limit, getDocs, serverTimestamp, onSnapshot \} from 'firebase\/firestore';\n/, '');

// Replace user state with localNickname
code = code.replace(/const \[user, setUser\] = useState<User \| null>\(null\);\n/, "const [localNickname, setLocalNickname] = useState(() => localStorage.getItem('sc_nickname') || 'Unknown Pilot');\n");
code = code.replace(/const \[userProfile, setUserProfile\] = useState<any>\(null\);\n\s*const \[userCountry, setUserCountry\] = useState<string>\('XX'\);\n/, "");

// Remove useEffect for auth
code = code.replace(/useEffect\(\(\) => \{\n\s*const timer = setTimeout[\s\S]*?\]\);\n/, `useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
}, []);\n`);

// Update triggerGameOver - remove firebase saving
code = code.replace(/\/\/ Always attempt to save to Firebase if authenticated[\s\S]*?\/\/ -----------------------------------------------/g, `
        // Save local score
        const localScores = JSON.parse(localStorage.getItem(\`sc_scores_\${played}\`) || '[]');
        localScores.push({
            id: Date.now().toString(),
            nickname: localStorage.getItem('sc_nickname') || 'Unknown Pilot',
            depth: finalScoreValue,
            mode: played,
            date: new Date().toISOString()
        });
        localScores.sort((a: any, b: any) => b.depth - a.depth);
        if(localScores.length > 100) localScores.length = 100;
        localStorage.setItem(\`sc_scores_\${played}\`, JSON.stringify(localScores));
        // -----------------------------------------------`);

// Fix profile overlay signature
code = code.replace(/function ProfileOverlay\(\{[\s\S]*?\}\) \{/m, `function ProfileOverlay({ 
    localNickname,
    setLocalNickname,
    onClose, 
    lang, 
    burnoutEnabled, 
    setBurnoutEnabled 
}: { 
    localNickname: string,
    setLocalNickname: (v: string)=>void,
    onClose: ()=>void, 
    lang: Language,
    burnoutEnabled: boolean,
    setBurnoutEnabled: (v: boolean)=>void
}) {`);

// Update profile saving logic
code = code.replace(/const \[nickname, setNickname\] = useState\(userProfile\?\.nickname \|\| ''\);[\s\S]*?setSaving\(false\);\n\s*\};/, `const [nickname, setNickname] = useState(localNickname);
    const [saving, setSaving] = useState(false);

    const handleSave = () => {
        setSaving(true);
        const newNick = nickname.substring(0, 20);
        setLocalNickname(newNick);
        localStorage.setItem('sc_nickname', newNick);
        onClose();
        setSaving(false);
    };`);

// Update profile rendering
code = code.replace(/<img src=\{user\.photoURL \|\| ''\}.*?\/>\n/, `<div className="w-24 h-24 rounded-full border-2 border-cyan-400 flex items-center justify-center font-mono text-cyan-400 text-3xl mb-6 shadow-[0_0_15px_rgba(34,211,238,0.5)]">{(localNickname[0] || 'U').toUpperCase()}</div>\n`);
code = code.replace(/placeholder=\{user\.displayName \|\| t\('placeholderNick'\)\}/, `placeholder={t('placeholderNick')}`);

// Refactor Leaderboard
code = code.replace(/function LeaderboardOverlay\(\{[\s\S]*?\}\) \{/m, `function LeaderboardOverlay({ onClose, lang }: { onClose: ()=>void, lang: Language }) {`);
code = code.replace(/const colName = scope === 'global' \? \`scores_\$\{mode\}\` : \`scores_\$\{mode\}_\$\{userCountry\}\`;[\s\S]*?setScores\(s\);/m, `const localScores = JSON.parse(localStorage.getItem(\`sc_scores_\${mode}\`) || '[]');
                setScores(localScores.slice(0, 50));`);

// Fix Top Menu rendering Profile Overlay
code = code.replace(/<ProfileOverlay user=\{user\} userProfile=\{userProfile\} onClose=\{[\s\S]*?\/>/, `<ProfileOverlay localNickname={localNickname} setLocalNickname={setLocalNickname} onClose={() => setShowProfile(false)} lang={lang} burnoutEnabled={burnoutEnabled} setBurnoutEnabled={handleBurnoutToggle} />`);
code = code.replace(/<LeaderboardOverlay userCountry=\{userCountry\}/, `<LeaderboardOverlay `);

code = code.replace(/\{!auth\.currentUser && <span.*?<\/span>\}/g, '');

fs.writeFileSync('src/App.tsx', code);
console.log("App.tsx refactored successfully.");
