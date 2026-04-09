/**
 * 🎀 CARTUCCIA AUTO-INSTALLANTE
 * Si attiva da sola all'apertura dell'app
 */

const DatiVerifica = {
    "📚 Verifica: Vocaboli": {
        lang: "zh-TW",
        words: [
            { id: 201, eng: "Birthday", target: "生日", pron: "shēngrì" },
            { id: 202, eng: "Language", target: "語言", pron: "yǔyán" },
            { id: 203, eng: "Approximately", target: "左右", pron: "zuǒyòu" },
            { id: 204, eng: "Spain", target: "西班牙", pron: "xībānyá" },
            { id: 205, eng: "Gift / Present", target: "禮物", pron: "lǐwù" },
            { id: 206, eng: "Pork Knuckles", target: "豬腳", pron: "zhūjiǎo" },
            { id: 207, eng: "Egg", target: "蛋", pron: "dàn" },
            { id: 208, eng: "Cake", target: "蛋糕", pron: "dàngāo" },
            { id: 209, eng: "Spanish (language)", target: "西班牙文", pron: "xībānyáwén" },
            { id: 210, eng: "Gate / Entrance", target: "門口", pron: "ménkǒu" },
            { id: 211, eng: "This Year", target: "今年", pron: "jīnnián" },
            { id: 212, eng: "Extra Fine Noodles", target: "麵線", pron: "miànxiàn" },
            { id: 213, eng: "Tradition / Customs", target: "傳統", pron: "chuántǒng" },
            { id: 214, eng: "Happy", target: "快樂", pron: "kuàilè" },
            { id: 215, eng: "With Enthusiasm", target: "熱心", pron: "rèxīn" },
            { id: 216, eng: "The Same / Alike", target: "一樣", pron: "yíyàng" },
            { id: 217, eng: "Young", target: "年輕", pron: "niánqīng" },
            { id: 218, eng: "A little / Some", target: "一點", pron: "yìdiǎn" },
            { id: 219, eng: "Old (vecchio/anziano)", target: "老", pron: "lǎo" },
            { id: 220, eng: "Old Person (persona anziana)", target: "老人", pron: "lǎorén" },
            { id: 221, eng: "Old (di età grande)", target: "年紀大", pron: "niánjì dà" },
            { id: 222, eng: "To come back", target: "回來", pron: "huílái" },
            { id: 223, eng: "To forget", target: "忘", pron: "wàngle" },
            { id: 224, eng: "To remember", target: "記得", pron: "jìde" },
            { id: 225, eng: "To exchange", target: "交換", pron: "jiāohuàn" },
            { id: 226, eng: "To celebrate", target: "過", pron: "guò" },
            { id: 227, eng: "To order (something in advance)", target: "訂", pron: "dìng" },
            { id: 228, eng: "To wish (happiness, good luck, etc.)", target: "祝", pron: "zhù" },
            { id: 229, eng: "How come?", target: "怎麼", pron: "zěnme" },
            { id: 230, eng: "Certainly / Of course", target: "當然", pron: "dāngrán" },
            { id: 231, eng: "So (very)", target: "那麼", pron: "nàme" },
            { id: 232, eng: "To", target: "對", pron: "duì" },
            { id: 233, eng: "Particle indicating realization", target: "啊", pron: "a" },
            { id: 234, eng: "Verbal particle (completed action)", target: "了", pron: "le" }
        ]
    },
    "💬 Verifica: Frasi Utili": {
        lang: "zh-TW",
        words: [
            { id: 301, eng: "Happy Birthday", target: "生日快樂", pron: "shēngrì kuàilè" },
            { id: 302, eng: "This is s/he speaking", target: "我就是", pron: "wǒ jiù shì" },
            { id: 303, eng: "Long time no see", target: "好久不見", pron: "hǎojiǔ bújiàn" },
            { id: 304, eng: "No need to stand on formalities", target: "不必客氣", pron: "búbì kèqì" },
            { id: 305, eng: "That's very kind of you", target: "太客氣(了)", pron: "tài kèqì" },
            { id: 306, eng: "Don't mention it / It's my pleasure", target: "哪裡,哪裡", pron: "nǎlǐ, nǎlǐ" },
            { id: 307, eng: "Most of / Mostly", target: "大部分", pron: "dà bùfèn" },
            { id: 308, eng: "May everything go your way", target: "萬事如意", pron: "wànshì rúyì" },
            { id: 309, eng: "May all your wishes come true", target: "心想事成", pron: "xīnxiǎng shìchéng" }
        ]
    }
};

// Logica di auto-installazione "Insistente"
(function autoInstall() {
    const STORAGE_KEY = 'lingoflash_data';
    const currentData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    let updated = false;

    // Inserisce le cartelle se non esistono
    for (const folderName in DatiVerifica) {
        if (!currentData[folderName]) {
            currentData[folderName] = DatiVerifica[folderName];
            updated = true;
        }
    }

    if (updated) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData));
        console.log("🎀 Cartucce salvate nel database!");
    }

    // Funzione per forzare la visualizzazione
    const forceRefresh = () => {
        if (window.App && typeof window.App.renderFolders === 'function') {
            window.App.renderFolders(); // Usa renderFolders invece di refresh
            console.log("✨ Interfaccia aggiornata con le nuove cartucce!");
        } else {
            // Se l'app non è pronta, riprova tra 100ms
            setTimeout(forceRefresh, 100);
        }
    };

    forceRefresh();
})();