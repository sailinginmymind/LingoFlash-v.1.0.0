/**
 * LingoFlash 🎀 Hello Kitty Edition
 * Core Application Logic - Refactoring v2.0
 *
 * Struttura:
 *  - App.state     → stato reattivo dell'applicazione
 *  - App.ui        → riferimenti DOM (cache)
 *  - App.init()    → bootstrap
 *  - App.*         → handlers, renderer, utility
 */

const App = {

    // ─── STATO APPLICAZIONE ──────────────────────────────────────────────────

    state: {
        cartellaAttiva:       null,   // Nome cartella corrente
        ultimaParolaQuiz:     null,   // Oggetto parola estratta per il quiz
        isSoluzioneMostrata:  false,  // Controllo spoiler
        debounceTimer:        null    // Timer per l'autocomplete
    },

    // ─── CACHE ELEMENTI DOM ───────────────────────────────────────────────────

    ui: {},

    /**
     * Inizializza la cache dei riferimenti DOM.
     * Chiamato una volta sola all'avvio per evitare query ripetute.
     */
   _cacheUI() {
        this.ui = {
            engInput:       document.getElementById('eng-word'),
            targetInput:    document.getElementById('target-word'),
            pronInput:      document.getElementById('pronunciation'),
            folderList:     document.getElementById('folder-list'),
            quizWord:       document.getElementById('word-to-translate'),
            answerArea:     document.getElementById('answer-area'),
            solutionContent:document.getElementById('solution-content'),
            btnShow:        document.getElementById('btn-show-answer'),
            langSelect:     document.getElementById('target-lang'),
            btnSpeak:       document.getElementById('btn-speak'),
            wordsListBody:  document.getElementById('words-list-body'),
            newFolderInput: document.getElementById('new-folder-name'),
            resultTarget:   document.getElementById('result-target'),
            resultPron:     document.getElementById('result-pronunciation'),
            btnToggleNew:   document.getElementById('btn-toggle-new-folder'),
            newFolderArea:  document.getElementById('new-folder-input-area'),
            btnCancelFolder:document.getElementById('btn-cancel-folder'),
            fileInput:      document.getElementById('file-import'),
            btnExport:      document.getElementById('btn-export'),
            btnImportTrigger: document.getElementById('btn-import-trigger'),
            folderDisplay:  document.getElementById('folder-selected-name'), 
            quizFolderSelect: document.getElementById('quiz-folder-select'),        
    
        };
    },

    // ─── BOOTSTRAP ────────────────────────────────────────────────────────────

    init() {
        this._cacheUI();
        this._bindEvents();
        this._setupKeyboardShortcuts();
        this.refreshFolders();
        console.log("🎀 LingoFlash Loaded — Buono studio!");
    },

    // ─── BINDING EVENTI ───────────────────────────────────────────────────────

   _bindEvents() {
    // --- LOGICA CAMBIO SCHERMATE (NUOVO) ---
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.onclick = () => {
                const targetId = btn.getAttribute('data-target');

                // Rimuovi "active" dai bottoni e aggiungilo al cliccato
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Nascondi tutte le pagine e mostra quella corretta
                document.querySelectorAll('.page-content').forEach(page => {
                    page.style.display = 'none';
                    page.classList.remove('active');
                });

                const targetPage = document.getElementById(targetId);
                if (targetPage) {
                    targetPage.style.display = 'block';
                    targetPage.classList.add('active');
                }
            };
        });
    // 1. Bottoni Principali
    document.getElementById('btn-add-folder').onclick  = () => this.handleCreateFolder();
    document.getElementById('btn-save').onclick        = () => this.handleSaveWord();
    document.getElementById('btn-generate').onclick    = () => this.handleGenerateQuiz();
    document.getElementById('btn-search-pron').onclick = () => this.handleQuickSearch();
    
    // 2. Toggle Area Nuova Cartella (Quello che abbiamo aggiunto ora)
    this.ui.btnToggleNew.onclick = () => {
        this.ui.newFolderArea.classList.remove('hidden');
        this.ui.btnToggleNew.classList.add('hidden');
        this.ui.newFolderInput.focus();
    };

    this.ui.btnCancelFolder.onclick = () => {
        this.ui.newFolderArea.classList.add('hidden');
        this.ui.btnToggleNew.classList.remove('hidden');
        this.ui.newFolderInput.value = '';
    };

    // 3. Backup ed Export (Messo una volta sola)
    this.ui.btnExport.onclick = () => this.handleExport();
    this.ui.btnImportTrigger.onclick = () => this.ui.fileInput.click();
    this.ui.fileInput.onchange = (e) => this.handleImport(e);
    
   // 4. Quiz e Audio
    this.ui.btnShow.onclick = () => this.toggleSolution(true);
    
    // --- NUOVO: SELETTORE RAPIDO CARTELLA ---
    if (this.ui.quizFolderSelect) {
        this.ui.quizFolderSelect.onchange = (e) => {
            this.state.cartellaAttiva = e.target.value;
            this.refreshFolders();
        };
    }

    if (this.ui.btnSpeak) {
        this.ui.btnSpeak.onclick = () => {
            const text = this.ui.resultTarget ? this.ui.resultTarget.innerText : '';
            this.speak(text);
        };
    }

    // 5. Autocomplete (Debounce)
    this.ui.engInput.oninput = (e) => {
        if (e.isComposing) return;
        clearTimeout(this.state.debounceTimer);
        this.state.debounceTimer = setTimeout(
            () => this.handleAutocomplete(e.target.value), 500
        );
    };
    // 6. Invio rapido per salvare le parole
    [this.ui.engInput, this.ui.targetInput, this.ui.pronInput].forEach(input => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault(); // Evita strani comportamenti del form
                this.handleSaveWord();
            }
        });
    });
},


    // ─── MAPPA BANDIERE ───────────────────────────────────────────────────────

    getFlag(langCode) {
        const flags = {
            'zh-TW': '🇹🇼',
            'zh-CN': '🇨🇳',
            'ja':    '🇯🇵',
            'ko':    '🇰🇷',
            'vi':    '🇻🇳',
            'en':    '🇬🇧',
            'fr':    '🇫🇷',
            'it':    '🇮🇹'
        };
        return flags[langCode] || '📂';
    },

    // ─── RENDER CARTELLE ──────────────────────────────────────────────────────

    refreshFolders() {
        const folders = StorageManager.getFolders();
        const keys    = Object.keys(folders);
        this.ui.folderList.innerHTML = '';

        if (keys.length === 0) {
            this.ui.folderList.innerHTML = `<div class="empty-state">🎀 Crea la tua prima cartella!</div>`;
            this._toggleInterface(false);
            this._clearDisplay();
            return;
        }

        // Se la cartella attiva non esiste più, seleziona la prima disponibile
        if (!this.state.cartellaAttiva || !folders[this.state.cartellaAttiva]) {
            this.state.cartellaAttiva = keys[0];
        }

        this._toggleInterface(true);
        this.ui.folderDisplay.innerText = this.state.cartellaAttiva;

        // Sincronizza il selettore lingua con la cartella attiva
        const currentLang = folders[this.state.cartellaAttiva]?.lang || 'zh-TW';
        this.ui.langSelect.value = currentLang;

        keys.forEach(name => {
            const folderData = folders[name];
            const isActive   = name === this.state.cartellaAttiva;
            const wordCount  = folderData.words ? folderData.words.length : 0;

            const container = document.createElement('div');
            container.className = `folder-item ${isActive ? 'active' : ''}`;
            
            // Definiamo l'HTML una sola volta con la matitina inclusa
            container.innerHTML = `
                <button class="folder-btn" type="button">
                    <span>${this.getFlag(folderData.lang)}</span>
                    ${this._escapeHTML(name)}
                    <small class="word-count">${wordCount}</small>
                </button>
                <div class="folder-actions">
                    <span class="edit-folder" title="Rinomina cartella" role="button" style="cursor:pointer; margin-right:8px;">✏️</span>
                    <span class="delete-folder" title="Elimina cartella" role="button" aria-label="Elimina ${name}">🗑️</span>
                </div>
            `;

            // LOGICA: Click sulla cartella per attivarla
            container.querySelector('.folder-btn').onclick = () => {
                this.state.cartellaAttiva = name;
                this.ui.langSelect.value  = folderData.lang;
                this.refreshFolders();
            };

            // LOGICA: Click sulla matita per rinominare
            container.querySelector('.edit-folder').onclick = (e) => {
                e.stopPropagation(); 
                const newName = prompt(`Rinomina la cartella "${name}" in:`, name);
                if (newName && newName.trim() !== "" && newName.trim() !== name) {
                    const success = StorageManager.renameFolder(name, newName.trim());
                    if (success) {
                        if (this.state.cartellaAttiva === name) this.state.cartellaAttiva = newName.trim();
                        this.refreshFolders();
                        this.toast("Cartella rinominata! 🎀");
                    } else {
                        this.toast("⚠️ Nome già esistente o non valido", "warn");
                    }
                }
            };

            // LOGICA: Click sul cestino per eliminare
            container.querySelector('.delete-folder').onclick = (e) => {
                e.stopPropagation();
                this.handleDeleteFolder(name);
            };

            this.ui.folderList.appendChild(container);
        }); // <-- Assicurati che questa parentesi chiuda il forEach correttamente
        // Aggiorna il selettore rapido nella pagina Studio
        if (this.ui.quizFolderSelect) {
            this.ui.quizFolderSelect.innerHTML = keys.map(name => {
                const folderData = folders[name];
                const flag = this.getFlag(folderData.lang);
                return `<option value="${name}" ${name === this.state.cartellaAttiva ? 'selected' : ''}>
                    ${flag} ${this._escapeHTML(name)}
                </option>`;
            }).join('');
        }

        this.renderWordsList();
    },

    // ─── RENDER LISTA PAROLE ──────────────────────────────────────────────────

    renderWordsList() {
    const tbody = this.ui.wordsListBody;
    if (!tbody) return;

    const folders = StorageManager.getFolders();
    const folder  = folders[this.state.cartellaAttiva];
    tbody.innerHTML = '';

    if (!folder || !Array.isArray(folder.words) || folder.words.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px; color:#bbb;">🎀 Nessuna parola ancora</td></tr>`;
        return;
    }

    folder.words.forEach(word => {
        const tr = document.createElement('tr');
        // AGGIUNGIAMO IL DATA-ID QUI
        tr.setAttribute('data-id', word.id); 
        
        tr.innerHTML = `
            <td><strong>${this._escapeHTML(word.eng)}</strong></td>
            <td>${this._escapeHTML(word.target)}</td>
            <td><small>${this._escapeHTML(word.pron || '—')}</small></td>
            <td>
                <button class="btn-delete-word" title="Rimuovi parola" type="button">🗑️</button>
            </td>
        `;
        tr.querySelector('.btn-delete-word').onclick = () => this.handleDeleteWord(word.id);
        tbody.appendChild(tr);
    });

    // ATTIVA LO SWIPE DOPO AVER CREATO LE RIGHE
    this.enableSwipeToDelete();
},

    // ─── CRUD: CARTELLE ───────────────────────────────────────────────────────

    handleCreateFolder() {
        const name = this.ui.newFolderInput.value.trim();
        if (!name) {
            this.toast("⚠️ Inserisci un nome per la cartella", 'warn');
            return;
        }
        const created = StorageManager.createFolder(name, this.ui.langSelect.value);
        if (!created) {
            this.toast("⚠️ Esiste già una cartella con questo nome", 'warn');
            return;
        }
        this.state.cartellaAttiva   = name;
        this.ui.newFolderInput.value = '';
        this.ui.newFolderArea.classList.add('hidden'); // Nasconde l'input
        this.ui.btnToggleNew.classList.remove('hidden'); // Mostra di nuovo il tasto + 
        this.refreshFolders();
        this.toast("Cartella creata! 🎀");
    },

    handleDeleteFolder(name) {
        if (!confirm(`Vuoi eliminare la cartella "${name}" e tutte le sue parole? Questa azione è irreversibile.`)) return;
        StorageManager.deleteFolder(name);
        this.state.cartellaAttiva = null;
        this.refreshFolders();
        this.toast("Cartella eliminata");
    },

    // ─── CRUD: PAROLE ─────────────────────────────────────────────────────────

   handleSaveWord() {
        // Funzione interna veloce per capitalizzare la prima lettera
        const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

        const word = {
            eng:    capitalize(this.ui.engInput.value.trim()),
            target: capitalize(this.ui.targetInput.value.trim()),
            pron:   capitalize(this.ui.pronInput.value.trim())
        };

        if (!word.eng || !word.target) {
            this.toast("⚠️ Inserisci almeno la parola e la traduzione", 'warn');
            return;
        }

        const saved = StorageManager.saveWord(this.state.cartellaAttiva, word);
        if (!saved) {
            this.toast("⚠️ Errore durante il salvataggio", 'warn');
            return;
        }

        // Reset campi input
        this.ui.engInput.value = this.ui.targetInput.value = this.ui.pronInput.value = '';
        this.ui.engInput.focus();
        this.renderWordsList();
        this.refreshFolders(); // aggiorna contatore
        this.toast("✨ Parola salvata!");
    },

  enableSwipeToDelete() {
    if (window.innerWidth > 768) return;

    const rows = document.querySelectorAll('#words-list-body tr');
    
    rows.forEach(row => {
        let startX = 0;
        const tds = row.querySelectorAll('td');
        const wordId = row.getAttribute('data-id');

        // Reset immediato se per caso la riga è rimasta spostata
        tds.forEach(td => td.style.transform = 'translateX(0)');

        row.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            row.classList.add('swiping'); 
            tds.forEach(td => td.style.transition = 'none');
        }, {passive: true});

        row.addEventListener('touchmove', (e) => {
            let currentX = e.touches[0].clientX;
            let diff = startX - currentX;
            if (diff > 0) {
                let move = diff > 120 ? 120 + (diff - 120) * 0.2 : diff;
                tds.forEach(td => td.style.transform = `translateX(-${move}px)`);
                row.style.backgroundColor = `rgba(214, 48, 49, ${0.8 + (Math.min(diff/200, 1) * 0.2)})`;
            }
        }, {passive: true});

        row.addEventListener('touchend', (e) => {
            let endX = e.changedTouches[0].clientX;
            let finalDiff = startX - endX;

            row.classList.remove('swiping');
            tds.forEach(td => td.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)');

            if (finalDiff > 150) {
                // 1. Feedback visivo immediato
                tds.forEach(td => td.style.transform = 'translateX(-100%)');
                row.style.opacity = '0';

                // 2. ELIMINAZIONE (Usiamo App.handleDeleteWord per essere sicuri del puntamento)
                setTimeout(() => {
                    App.handleDeleteWord(wordId); 
                }, 300);
            } else {
                tds.forEach(td => td.style.transform = `translateX(0)`);
                row.style.backgroundColor = ''; 
            }
        });
    });
},

   handleDeleteWord(wordId) {
    // 1. Elimina dal database (LocalStorage) tramite lo StorageManager
    StorageManager.deleteWord(this.state.cartellaAttiva, wordId);
    
    // 2. Mostra un feedback all'utente
    this.toast("🗑️ Parola eliminata");
    
    // 3. AGGIORNA LA VISTA (Fondamentale!)
    this.renderWordsList();
    this.refreshFolders(); // Per aggiornare il conteggio parole nella sidebar
},

    // Funzione per scaricare il JSON
handleExport() {
    const data = StorageManager.getFolders();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `LingoFlash_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    
    this.toast("Backup scaricato! 📂");
},

// Funzione per caricare il JSON
handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const importedData = JSON.parse(e.target.result);
            
            // Un piccolo controllo di sicurezza: deve essere un oggetto
            if (typeof importedData !== 'object') throw new Error();

            if (confirm("Vuoi unire questi dati a quelli esistenti? (Le cartelle con lo stesso nome verranno sovrascritte)")) {
                const currentData = StorageManager.getFolders();
                const mergedData = { ...currentData, ...importedData };
                
                StorageManager._saveAll(mergedData);
                this.refreshFolders();
                this.toast("Dati importati con successo! ✨");
            }
        } catch (err) {
            this.toast("Errore: il file non è un backup valido ❌", "warn");
        }
    };
    reader.readAsText(file);
},
    // ─── QUIZ ─────────────────────────────────────────────────────────────────

    handleGenerateQuiz() {
        const folders = StorageManager.getFolders();
        const folder  = folders[this.state.cartellaAttiva];
        const words   = folder && Array.isArray(folder.words) ? folder.words : [];

        if (words.length === 0) {
            this.toast("⚠️ Aggiungi parole prima di giocare!", 'warn');
            return;
        }

        // Evita di ripetere la stessa parola due volte di fila (se ci sono abbastanza parole)
        let randomWord;
        if (words.length > 1 && this.state.ultimaParolaQuiz) {
            const filtered = words.filter(w => w.id !== this.state.ultimaParolaQuiz.id);
            randomWord = filtered[Math.floor(Math.random() * filtered.length)];
        } else {
            randomWord = words[Math.floor(Math.random() * words.length)];
        }

        this.state.ultimaParolaQuiz = randomWord;

        this.ui.quizWord.innerText        = randomWord.eng;
        this.ui.resultTarget.innerText    = randomWord.target;
        this.ui.resultPron.innerText      = randomWord.pron || '—';

        this.ui.answerArea.classList.remove('hidden');
        this.toggleSolution(false);
    },

    toggleSolution(show) {
        this.state.isSoluzioneMostrata = show;
        if (show) {
            this.ui.solutionContent.classList.remove('hidden');
            this.ui.solutionContent.classList.add('reveal');
            this.ui.btnShow.parentElement.classList.add('hidden');
        } else {
            this.ui.solutionContent.classList.remove('reveal');
            this.ui.solutionContent.classList.add('hidden');
            this.ui.btnShow.parentElement.classList.remove('hidden');
        }
    },

    

    // ─── AUTOCOMPLETE / TRADUZIONE ────────────────────────────────────────────

    /**
     * Traduzione automatica tramite MyMemory API.
     * Gestisce correttamente:
     *  - Debounce (evitare troppe chiamate)
     *  - Composizione IME (Cinese/Giapponese/Coreano)
     *  - Codici lingua corretti (zh-TW vs zh)
     */
    async handleAutocomplete(val) {
        if (!val || val.length < 2) return;

        const lang = this.ui.langSelect.value;

        // MyMemory usa "zh-TW" e "zh-CN" nativamente — corretto
        const langpair = `en|${lang}`;

        try {
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(val)}&langpair=${encodeURIComponent(langpair)}`;
            const res  = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();

            const translated = data?.responseData?.translatedText;
            if (translated && translated !== val.toUpperCase()) {
                this.ui.targetInput.value = translated;
            }
        } catch (e) {
            // Silenzioso: l'autocomplete è una comodità, non un requisito
            console.warn("Autocomplete non disponibile:", e.message);
        }
    },

    // ─── TEXT TO SPEECH ───────────────────────────────────────────────────────

    /**
     * Legge il testo nella lingua corretta della cartella attiva.
     * Gestisce la selezione della voce in modo asincrono (API asincrona del browser).
     */
    speak(text) {
        if (!text || !window.speechSynthesis) return;

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        // Recupera la lingua dalla cartella attiva (più preciso del selettore globale)
        const folders = StorageManager.getFolders();
        const folder  = folders[this.state.cartellaAttiva];
        utterance.lang = folder ? folder.lang : this.ui.langSelect.value;

        // Tenta di usare una voce specifica per quella lingua se disponibile
        const voices     = window.speechSynthesis.getVoices();
        const matchVoice = voices.find(v => v.lang.startsWith(utterance.lang));
        if (matchVoice) utterance.voice = matchVoice;

        utterance.rate   = 0.8;
        utterance.pitch  = 1.0;
        utterance.volume = 1.0;

        window.speechSynthesis.speak(utterance);
    },

    // ─── RICERCA PRONUNCIA ────────────────────────────────────────────────────

    handleQuickSearch() {
        const word = this.ui.targetInput.value.trim() || this.ui.engInput.value.trim();
        if (!word) return;
        const lang = this.ui.langSelect.value;
        const url  = `https://www.google.com/search?q=pronunciation+${encodeURIComponent(word)}+${encodeURIComponent(lang)}`;
        window.open(url, '_blank', 'noopener');
    },

    // ─── SCORCIATOIE DA TASTIERA ─────────────────────────────────────────────

    _setupKeyboardShortcuts() {
        window.addEventListener('keydown', (e) => {
            // Non attivare shortcut se si sta scrivendo in un input
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this.handleGenerateQuiz();
                    break;
                case 'Enter':
                    if (this.ui.answerArea && !this.ui.answerArea.classList.contains('hidden') && !this.state.isSoluzioneMostrata) {
                        this.toggleSolution(true);
                    }
                    break;
            }
        });
    },

    // ─── UI UTILITY ───────────────────────────────────────────────────────────

 _toggleInterface(enabled) {
    // Blocchiamo solo le zone dove si scrivono parole o si gioca
    const zoneDaBloccare = [
        document.getElementById('input-section'),
        document.getElementById('quiz-section'),
        document.getElementById('list-section')
    ];

    zoneDaBloccare.forEach(el => {
        if (el) {
            el.style.opacity = enabled ? '1' : '0.5';
            el.style.pointerEvents = enabled ? '' : 'none';
        }
    });
    
    // La sidebar (dove c'è "+ Nuova Cartella") deve essere SEMPRE cliccabile
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.style.opacity = '1';
        sidebar.style.pointerEvents = 'all';
    }
},

    _clearDisplay() {
        if (this.ui.folderDisplay) this.ui.folderDisplay.innerText = 'Seleziona una cartella';
    },

    /**
     * Sfugge HTML per prevenire XSS nel rendering dinamico del DOM.
     */
    _escapeHTML(str) {
        if (typeof str !== 'string') return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    /**
     * Toast notification leggero.
     * @param {string} msg     - Testo del messaggio
     * @param {'info'|'warn'}  - Tipo (opzionale)
     */
    toast(msg, type = 'info') {
        const t = document.createElement('div');
        t.className  = 'lf-toast';
        t.innerText  = msg;
        t.style.background = type === 'warn' ? '#ff9900' : '#ff4d6d';
        document.body.appendChild(t);

        // Forza reflow per animazione CSS
        requestAnimationFrame(() => t.classList.add('visible'));

        setTimeout(() => {
            t.classList.remove('visible');
            setTimeout(() => t.remove(), 400);
        }, 2200);
    }
};
// ─── AVVIO ────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => App.init());