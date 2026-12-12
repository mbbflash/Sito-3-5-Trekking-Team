/* Quiz della cena sociale Tre Quinti Trekking (change quiz-annuale).
   Arriva dalla repo mbbflash/app-quiz-annuale-3-5 quasi invariato: resta JavaScript fino alla riscrittura in React.
   Modifiche: grafica del sito, ora del server Firebase per i tempi, clic senza script in pagina, password nel QR. */
    /* =========================================================================
       1. CONFIGURAZIONE DI PRODUZIONE
       ========================================================================= */

    // Configurazione Firebase Realtime Database (GRATUITO su console.firebase.google.com).
    // Incolla qui la configurazione del TUO progetto Firebase (vedi README.md).
    // Se databaseURL resta vuoto l'app funziona in modalità locale (un solo dispositivo).
    const FIREBASE_CONFIG = {
      apiKey: "AIzaSyCXdKtrSGqUHYBJeQTAJl6UumjRKPL5YuI",
      authDomain: "quiz-tre-quinti-7b2a0.firebaseapp.com",
      databaseURL: "https://quiz-tre-quinti-7b2a0-default-rtdb.europe-west1.firebasedatabase.app",
      projectId: "quiz-tre-quinti-7b2a0",
      storageBucket: "quiz-tre-quinti-7b2a0.firebasestorage.app",
      messagingSenderId: "759559200528",
      appId: "1:759559200528:web:9dda96b1ec6dcfb4128f95"
    };

    // URL della Web App Google Apps Script collegata al Google Sheet (vedi README.md).
    // Serve per verificare il PIN organizzatori (salvato SOLO nel foglio, scheda Config)
    // e per caricare domande / salvare risultati sul foglio.
    const SHEETS_API_URL = "https://script.google.com/macros/s/AKfycbxRO1_H30h6B1Ze_39yBZE_xM43skn3TZ5ClTR9PBtrzhdWNDALihURQEZyUFhp1Tqghw/exec";

    // Facoltativo: hash SHA-256 del PIN, usato solo se SHEETS_API_URL è vuoto.
    // Usa una frase lunga, non 4 cifre: questo file è pubblico.
    const ORGANIZER_PIN_SHA256 = "";
    let organizerPin = "";


    /* ----- ORA CONDIVISA (change quiz-annuale): scarto tra questo telefono e il server Firebase ----- */
    let scartoServerMs = 0;
    function adesso() {
      return Date.now() + scartoServerMs;
    }

    // Identificativo stanza su Firebase (/rooms/cena-tre-quinti-2026)
    const QUIZ_ROOM_ID = "cena-tre-quinti-2026";

    // Titolo predefinito serata e durata timer (secondi)
    const DEFAULT_EVENT_TITLE = "Quiz di Fine Anno - Tre Quinti Trekking Team";
    const DEFAULT_QUESTION_TIME = 25;

    // Le 10 domande definitive ispirate a trequintitrekking.it
    const DEFAULT_QUESTIONS = [
      {
        id: "q1",
        category: "Storia",
        text: "In che anno è nata la community di Tre Quinti Trekking?",
        options: ["2016", "2018", "2020", "2021"],
        correctIndex: 1,
        note: "Dal 2018 condividiamo sentieri, fatica e risate, creando legami che sono diventati vere amicizie!"
      },
      {
        id: "q2",
        category: "Escursioni 2026",
        text: "Qual è stata l'ultima escursione in calendario a novembre 2026 prima della cena?",
        options: ["Monte Sagro", "Monte Fiocca (21/11/2026)", "Monte Forato", "Monte Matanna"],
        correctIndex: 1,
        note: "Il 21 novembre 2026 il gruppo ha salutato l'autunno sulle pendici del Monte Fiocca nelle Alpi Apuane!"
      },
      {
        id: "q3",
        category: "Vita Associativa",
        text: "Quanto costa la tessera annuale di Socio Partecipante (comprensiva di assicurazione)?",
        options: ["10 €", "15 €", "20 €", "25 €"],
        correctIndex: 1,
        note: "Le escursioni sono sempre gratuite: l'unico costo annuale è la tessera partecipante da 15 €, mentre quella sostenitore costa 10 €."
      },
      {
        id: "q4",
        category: "Associazione",
        text: "Quale ente fornisce l'assicurazione RC e Infortuni ai soci tramite l'affiliazione di Tre Quinti?",
        options: ["CAI", "FIE", "AICS", "UISP"],
        correctIndex: 2,
        note: "Grazie all'affiliazione con AICS (Associazione Italiana Cultura Sport) ogni socio partecipante ha assicurazione RC, infortuni e sconti dedicati."
      },
      {
        id: "q5",
        category: "Filosofia",
        text: "Chi è l'autore della celebre citazione in home page tratta dal libro \"Tre lune nelle scarpe\"?",
        options: ["Paolo Cognetti", "Mauro Corona", "Marco Saverio Lo Perfido", "Reinhold Messner"],
        correctIndex: 2,
        note: "Un inno ai viaggi fatti insieme agli amici e al legame ancestrale con l'ambiente naturale che ci circonda."
      },
      {
        id: "q6",
        category: "Alpi Apuane 2026",
        text: "Quale grande vetta delle Alpi Apuane è stata conquistata dal gruppo il 31 maggio 2026?",
        options: ["Monte Tambura", "Pania della Croce", "Monte Altissimo", "Monte Procinto"],
        correctIndex: 1,
        note: "La 'Regina delle Apuane' ha regalato panorami spettacolari nell'uscita di fine maggio 2026!"
      },
      {
        id: "q7",
        category: "Regolamento",
        text: "In quanti livelli di difficoltà vengono classificate le escursioni sul sito di Tre Quinti?",
        options: ["2 livelli", "3 livelli (Facile, Media, Difficile)", "4 livelli", "5 livelli"],
        correctIndex: 1,
        note: "Facile, Media e Difficile: così chiunque può scegliere il percorso adatto al proprio passo e iniziare in sicurezza."
      },
      {
        id: "q8",
        category: "Organizzazione",
        text: "Come vengono organizzati i punti di ritrovo e i passaggi auto dopo la chiusura del form Google?",
        options: [
          "Solo via email",
          "Sulla chat Telegram o privatamente",
          "Con sorteggio alla partenza",
          "Tramite autobus privato"
        ],
        correctIndex: 1,
        note: "Condividiamo i posti auto dalle principali città per includere tutti, anche chi non è automunito!"
      },
      {
        id: "q9",
        category: "Appennino 2026",
        text: "Il 21 giugno 2026 l'escursione tra Foce di Campolino ha portato il gruppo fino a quale lago appenninico?",
        options: ["Lago Santo", "Lago Scaffaiolo", "Lago Nero", "Lago della Ninfa"],
        correctIndex: 2,
        note: "Un grande classico dell'Appennino pistoiese: Foce di Campolino e il suggestivo Lago Nero!"
      },
      {
        id: "q10",
        category: "Chi Siamo",
        text: "Qual è lo spirito dichiarato di Tre Quinti Trekking nella pagina Associazione?",
        options: [
          "Agenzia di guide alpine professioniste",
          "Accompagnatori che credono in un approccio sociale della montagna",
          "Club competitivo di skyrunning",
          "Associazione di soli alpinisti esperti"
        ],
        correctIndex: 1,
        note: "Non siamo guide ambientali o alpine, ma compagni di viaggio mossi dalla curiosità, dalla lentezza e dal piacere di camminare insieme."
      }
    ];

    /* =========================================================================
       2. STATO APPLICAZIONE & ENGINE SINCRONIZZAZIONE ATOMICA
       ========================================================================= */

    const AVATAR_GENDERS = [
      { id: "f", label: "Donna" },
      { id: "m", label: "Uomo" }
    ];

    const AVATAR_SKINS = ["#FCE2CE", "#F3C6A5", "#E0A37A", "#C68658", "#8D5524", "#5C381F"];

    const AVATAR_HAIR_STYLES = [
      { id: "short",  label: "Corti" },
      { id: "side",   label: "Ciuffo" },
      { id: "long",   label: "Lunghi" },
      { id: "bob",    label: "Caschetto" },
      { id: "curly",  label: "Ricci" },
      { id: "afro",   label: "Afro" },
      { id: "bun",    label: "Chignon" },
      { id: "braids", label: "Trecce" },
      { id: "hijab",  label: "Hijab" },
      { id: "bald",   label: "Rasati" }
    ];

    const AVATAR_HAIR_COLORS = ["#1F1B1A", "#4A2E1B", "#7C482B", "#B5472A", "#E5B85C", "#94A3B8", "#E2E8F0"];

    const AVATAR_HATS = [
      { id: "none",     label: "Nessuno" },
      { id: "cap",      label: "Cappellino" },
      { id: "beanie",   label: "Zuccotto" },
      { id: "bucket",   label: "Pescatore" },
      { id: "headband", label: "Fascia" }
    ];

    const AVATAR_GLASSES = [
      { id: "none",  label: "Nessuno" },
      { id: "round", label: "Vista" },
      { id: "sun",   label: "Sole" }
    ];

    const AVATAR_BEARDS = [
      { id: "none",  label: "Nessuna" },
      { id: "short", label: "Corta" },
      { id: "full",  label: "Folta" }
    ];

    const AVATAR_SHIRTS = ["#730B2D", "#2F6F4E", "#D97706", "#0369A1", "#7C3AED", "#334155"];
    const AVATAR_BGS = ["#FDE8ED", "#FEF3C7", "#E0F2FE", "#DCFCE7", "#F3E8FF", "#F1F5F9"];

    let customAvatarState = {
      gender: "f",
      skinIdx: 0,
      hair: "long",
      hairColorIdx: 1,
      hat: "none",
      glasses: "none",
      beard: "none",
      shirtIdx: 0,
      bgIdx: 0
    };

    function encodeCustomAvatar(st) {
      return [
        "custom",
        st.gender || "f",
        Number(st.skinIdx) || 0,
        st.hair || "long",
        Number(st.hairColorIdx) || 0,
        st.beard || "none",
        st.glasses || "none",
        st.hat || "none",
        Number(st.shirtIdx) || 0,
        Number(st.bgIdx) || 0
      ].join(":");
    }

    function decodeCustomAvatar(str) {
      if (!str || typeof str !== "string" || !str.startsWith("custom:")) return null;
      const parts = str.split(":");
      if (parts.length < 10) return null;
      const gender = ["f", "m"].includes(parts[1]) ? parts[1] : "f";
      const skinIdx = Math.min(AVATAR_SKINS.length - 1, Math.max(0, parseInt(parts[2], 10) || 0));
      const hair = AVATAR_HAIR_STYLES.some((h) => h.id === parts[3]) ? parts[3] : "short";
      const hairColorIdx = Math.min(AVATAR_HAIR_COLORS.length - 1, Math.max(0, parseInt(parts[4], 10) || 0));
      const beard = ["none", "short", "full"].includes(parts[5]) ? parts[5] : "none";
      const glasses = ["none", "round", "sun"].includes(parts[6]) ? parts[6] : "none";
      const hat = ["none", "cap", "beanie", "bucket", "headband"].includes(parts[7]) ? parts[7] : "none";
      const shirtIdx = Math.min(AVATAR_SHIRTS.length - 1, Math.max(0, parseInt(parts[8], 10) || 0));
      const bgIdx = Math.min(AVATAR_BGS.length - 1, Math.max(0, parseInt(parts[9], 10) || 0));
      return { gender, skinIdx, hair, hairColorIdx, beard, glasses, hat, shirtIdx, bgIdx };
    }

    const DEFAULT_AVATAR_ID = encodeCustomAvatar(customAvatarState);
    const OPTION_LETTERS = ["A", "B", "C", "D"];

    function getHumanAvatarSpec(avatarVal) {
      const decoded = decodeCustomAvatar(avatarVal);
      if (!decoded) return null;
      return {
        gender: decoded.gender,
        bg: AVATAR_BGS[decoded.bgIdx] || AVATAR_BGS[0],
        skin: AVATAR_SKINS[decoded.skinIdx] || AVATAR_SKINS[0],
        hair: decoded.hair,
        hairColor: AVATAR_HAIR_COLORS[decoded.hairColorIdx] || AVATAR_HAIR_COLORS[0],
        beard: decoded.beard,
        glasses: decoded.glasses,
        hat: decoded.hat,
        shirt: AVATAR_SHIRTS[decoded.shirtIdx] || AVATAR_SHIRTS[0]
      };
    }

    function buildHumanAvatarSVG(s) {
      const isFem = s.gender === "f";
      const isMasc = s.gender === "m";
      const faceRx = isFem ? 20 : 21.5;
      const faceRy = isFem ? 22.5 : 23;

      const hairBack =
        s.hair === "long"
          ? `<rect x="23" y="34" width="54" height="54" rx="22" fill="${s.hairColor}"/>`
          : s.hair === "bob"
          ? `<rect x="24" y="34" width="52" height="36" rx="18" fill="${s.hairColor}"/>`
          : s.hair === "afro"
          ? `<circle cx="50" cy="40" r="29" fill="${s.hairColor}"/><circle cx="30" cy="36" r="13" fill="${s.hairColor}"/><circle cx="70" cy="36" r="13" fill="${s.hairColor}"/>`
          : s.hair === "curly"
          ? `<circle cx="32" cy="34" r="11" fill="${s.hairColor}"/><circle cx="50" cy="25" r="12" fill="${s.hairColor}"/><circle cx="68" cy="34" r="11" fill="${s.hairColor}"/><circle cx="27" cy="47" r="9" fill="${s.hairColor}"/><circle cx="73" cy="47" r="9" fill="${s.hairColor}"/>`
          : s.hair === "bun"
          ? `<circle cx="50" cy="18" r="11" fill="${s.hairColor}"/><circle cx="50" cy="40" r="22" fill="${s.hairColor}"/>`
          : s.hair === "braids"
          ? `<rect x="25" y="42" width="9" height="34" rx="4.5" fill="${s.hairColor}"/><rect x="66" y="42" width="9" height="34" rx="4.5" fill="${s.hairColor}"/><circle cx="29.5" cy="76" r="3" fill="#F59E0B"/><circle cx="70.5" cy="76" r="3" fill="#F59E0B"/>`
          : s.hair === "hijab"
          ? `<path d="M22 46 C22 24 78 24 78 46 L82 94 L18 94 Z" fill="${s.hairColor}"/>`
          : "";

      const hairFront =
        s.hair === "bald"
          ? `<ellipse cx="44" cy="30" rx="7" ry="3" fill="#FFFFFF" opacity="0.28"/>`
          : s.hair === "hijab"
          ? `<path d="M26 44 C28 24 72 24 74 44 C66 34 34 34 26 44 Z" fill="${s.hairColor}"/><path d="M28 60 Q50 75 72 60 L76 86 L24 86 Z" fill="${s.hairColor}" opacity="0.92"/>`
          : s.hair === "side"
          ? `<path d="M27 42 C27 22 73 22 73 42 C66 30 42 35 27 42 Z" fill="${s.hairColor}"/>`
          : s.hair === "curly" || s.hair === "afro"
          ? `<circle cx="38" cy="30" r="7" fill="${s.hairColor}"/><circle cx="50" cy="27" r="8" fill="${s.hairColor}"/><circle cx="62" cy="30" r="7" fill="${s.hairColor}"/>`
          : `<path d="M28 42 C28 22 72 22 72 42 C64 31 36 31 28 42 Z" fill="${s.hairColor}"/>`;

      const eyebrowsSvg = isMasc
        ? `<path d="M36 42.5 Q41 40.5 45.5 42.5" fill="none" stroke="${s.hairColor}" stroke-width="2.3" stroke-linecap="round"/><path d="M54.5 42.5 Q59 40.5 64 42.5" fill="none" stroke="${s.hairColor}" stroke-width="2.3" stroke-linecap="round"/>`
        : `<path d="M36.5 43 Q41 41.2 45 43" fill="none" stroke="${s.hairColor}" stroke-width="1.6" stroke-linecap="round"/><path d="M55 43 Q59 41.2 63.5 43" fill="none" stroke="${s.hairColor}" stroke-width="1.6" stroke-linecap="round"/>`;

      const eyelashesSvg = isFem
        ? `<path d="M38.5 47 L36 45.5" stroke="#231117" stroke-width="1.5" stroke-linecap="round"/><path d="M61.5 47 L64 45.5" stroke="#231117" stroke-width="1.5" stroke-linecap="round"/>`
        : "";

      const beardSvg =
        s.beard === "full"
          ? `<path d="M31 53 C31 70 69 70 69 53 C69 62 60 66 50 66 C40 66 31 62 31 53 Z" fill="${s.hairColor}" opacity="0.92"/><path d="M33 56 Q50 75 67 56 Q62 72 50 73 Q38 72 33 56 Z" fill="${s.hairColor}"/>`
          : s.beard === "short"
          ? `<path d="M34 56 Q50 70 66 56 Q61 67 50 68 Q39 67 34 56 Z" fill="${s.hairColor}" opacity="0.82"/>`
          : "";

      const glassesSvg =
        s.glasses === "round"
          ? `<circle cx="41" cy="48" r="6.5" fill="none" stroke="#231117" stroke-width="2.2"/><circle cx="59" cy="48" r="6.5" fill="none" stroke="#231117" stroke-width="2.2"/><line x1="47.5" y1="48" x2="52.5" y2="48" stroke="#231117" stroke-width="2.2"/>`
          : s.glasses === "sun"
          ? `<rect x="33" y="43" width="15" height="10" rx="4" fill="#1E293B" stroke="#0F172A" stroke-width="1.6"/><rect x="52" y="43" width="15" height="10" rx="4" fill="#1E293B" stroke="#0F172A" stroke-width="1.6"/><line x1="48" y1="47" x2="52" y2="47" stroke="#0F172A" stroke-width="2.2"/>`
          : "";

      const hatSvg =
        s.hat === "beanie"
          ? `<path d="M26 36 C28 16 72 16 74 36 Z" fill="#D97706"/><rect x="24" y="31" width="52" height="8" rx="4" fill="#B45309"/><circle cx="50" cy="17" r="5" fill="#F59E0B"/>`
          : s.hat === "cap"
          ? `<path d="M27 36 C29 19 71 19 73 36 Z" fill="#730B2D"/><path d="M25 35 Q54 29 82 37 Q54 40 25 35 Z" fill="#54081E"/>`
          : s.hat === "bucket"
          ? `<path d="M31 32 L34 19 Q50 15 66 19 L69 32 Z" fill="#2F6F4E"/><ellipse cx="50" cy="33" rx="30" ry="6.5" fill="#1F5137"/>`
          : s.hat === "headband"
          ? `<path d="M27 36 Q50 30 73 36 L73 41 Q50 35 27 41 Z" fill="#D97706"/>`
          : "";

      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="w-full h-full block" aria-hidden="true">
        <circle cx="50" cy="50" r="50" fill="${s.bg}"/>
        ${hairBack}
        <path d="M20 100 C22 77 35 72 50 72 C65 72 78 77 80 100 Z" fill="${s.shirt}"/>
        <path d="M40 72 L50 83 L60 72" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.5"/>
        <rect x="44" y="63" width="12" height="13" rx="5" fill="${s.skin}"/>
        ${s.hair !== "hijab" ? `<circle cx="${50 - faceRx - 1}" cy="49" r="5" fill="${s.skin}"/><circle cx="${50 + faceRx + 1}" cy="49" r="5" fill="${s.skin}"/>` : ""}
        <ellipse cx="50" cy="48" rx="${faceRx}" ry="${faceRy}" fill="${s.skin}"/>
        ${hairFront}
        ${eyebrowsSvg}
        ${beardSvg}
        ${eyelashesSvg}
        <circle cx="41" cy="48" r="2.7" fill="#231117"/>
        <circle cx="59" cy="48" r="2.7" fill="#231117"/>
        <circle cx="35" cy="54" r="3" fill="#F43F5E" opacity="${isFem ? "0.26" : "0.15"}"/>
        <circle cx="65" cy="54" r="3" fill="#F43F5E" opacity="${isFem ? "0.26" : "0.15"}"/>
        <path d="M43 58 Q50 64 57 58" fill="none" stroke="#231117" stroke-width="${isFem ? "2.2" : "2.4"}" stroke-linecap="round"/>
        ${glassesSvg}
        ${hatSvg}
      </svg>`;
    }

    function renderAvatarHTML(avatarVal, sizeCls = "w-7 h-7") {
      const spec = getHumanAvatarSpec(avatarVal);
      if (spec) {
        return `<span class="inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 ${sizeCls}">${buildHumanAvatarSVG(spec)}</span>`;
      }
      return `<span class="inline-flex items-center justify-center shrink-0 leading-none">${escapeHtml(avatarVal || "🥾")}</span>`;
    }

    function loadAvatarImageForCanvas(avatarVal) {
      return new Promise((resolve) => {
        const spec = getHumanAvatarSpec(avatarVal);
        if (!spec) {
          resolve(null);
          return;
        }
        const img = new Image();
        const timer = setTimeout(() => resolve(null), 1000);
        img.onload = () => {
          clearTimeout(timer);
          resolve(img);
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(buildHumanAvatarSVG(spec));
      });
    }

    const FIREBASE_ROOM_PATH = `rooms/${QUIZ_ROOM_ID}`;
    const LOCAL_ROOM_KEY = `trequinti_prod_room_${QUIZ_ROOM_ID}`;
    const LOCAL_PLAYER_KEY = `trequinti_prod_player_${QUIZ_ROOM_ID}`;

    let isFirebaseActive = false;
    let isFirebaseConnected = false;
    let firebaseErrorMsg = "";
    let firebaseDb = null;
    let firebaseUid = null;
    let isOrganizerAuthed = false;
    let roomIsEmpty = false;
    let broadcastChannel = null;

    let roomState = {
      config: {
        sessionId: "s_initial",
        eventTitle: DEFAULT_EVENT_TITLE,
        questionTime: DEFAULT_QUESTION_TIME,
        playMode: "synced"
      },
      live: {
        phase: "lobby",
        questionIndex: 0,
        questionStartedAt: 0
      },
      questions: JSON.parse(JSON.stringify(DEFAULT_QUESTIONS)),
      players: {},
      answers: {},
      wishes2027: {}
    };

    let localPlayer = {
      id: null,
      name: "",
      avatar: DEFAULT_AVATAR_ID,
      sessionId: null,
      freeQuestionIndex: 0,
      freeQuestionStartedAt: 0
    };

    const STORY_CAPTION_PRESETS = [
      "Un altro anno di passi insieme",
      "Ci vediamo sui sentieri nel 2027",
      "Cena di fine anno • Tre Quinti Trekking",
      "Pronto per le prossime uscite"
    ];
    let selectedStoryCaption = STORY_CAPTION_PRESETS[0];
    let currentSocialModalMode = "player";

    let currentView = "player";
    let currentOrgTab = "live";
    let isSubmittingAnswer = false;
    let uiTimerInterval = null;
    let lastQRRenderedUrl = "";
    let lastConfettiKey = "";
    let lastAudioPhaseKey = "";
    let lastTickSec = null;

    /* =========================================================================
       2B. MODULO EFFETTI SONORI (WEB AUDIO API - ZERO DIPENDENZE ESTERNE)
       ========================================================================= */

    const SoundFX = (() => {
      const STORAGE_KEY = "trequinti_audio_muted";
      let ctx = null;
      let muted = false;

      try {
        muted = localStorage.getItem(STORAGE_KEY) === "1";
      } catch (e) {}

      function ensureContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!ctx) ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        return ctx;
      }

      function bindUnlock() {
        const unlock = () => {
          ensureContext();
          if (ctx && ctx.state === "running") {
            window.removeEventListener("pointerdown", unlock);
            window.removeEventListener("touchstart", unlock);
            window.removeEventListener("keydown", unlock);
          }
        };
        window.addEventListener("pointerdown", unlock, { passive: true });
        window.addEventListener("touchstart", unlock, { passive: true });
        window.addEventListener("keydown", unlock, { passive: true });
      }

      function updateButtons() {
        document.querySelectorAll(".audio-toggle-btn").forEach((btn) => {
          btn.textContent = muted ? "🔇" : "🔊";
          btn.setAttribute("aria-pressed", muted ? "true" : "false");
          btn.classList.toggle("opacity-60", muted);
        });
      }

      function toggle() {
        muted = !muted;
        try {
          localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
        } catch (e) {}
        updateButtons();
        if (!muted) {
          ensureContext();
          playPop();
          showToast("Effetti sonori attivati 🔊", "info");
        } else {
          showToast("Effetti sonori disattivati 🔇", "info");
        }
      }

      function playTone(freq, startOffset, duration, type = "sine", peakGain = 0.14, freqEnd = null) {
        if (muted) return;
        const c = ensureContext();
        if (!c) return;
        try {
          const now = c.currentTime + startOffset;
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          if (freqEnd !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
          }
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.018, duration * 0.25));
          gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now);
          osc.stop(now + duration + 0.02);
        } catch (e) {}
      }

      function playPop() {
        playTone(520, 0, 0.09, "sine", 0.11, 780);
      }

      function playQuestionStart() {
        playTone(440, 0.00, 0.12, "triangle", 0.13);
        playTone(554.37, 0.08, 0.12, "triangle", 0.13);
        playTone(659.25, 0.16, 0.16, "triangle", 0.15);
        playTone(880, 0.25, 0.22, "sine", 0.14);
      }

      function playTick(secLeft) {
        const pitch = 700 + (5 - Math.min(5, Math.max(1, secLeft))) * 95;
        playTone(pitch, 0, 0.065, "triangle", 0.12, pitch * 0.85);
      }

      function playAnswerSent() {
        playTone(480, 0.00, 0.08, "sine", 0.12, 640);
        playTone(680, 0.07, 0.12, "sine", 0.11, 820);
      }

      function playCorrect() {
        playTone(523.25, 0.00, 0.16, "triangle", 0.14);
        playTone(659.25, 0.08, 0.18, "triangle", 0.14);
        playTone(783.99, 0.16, 0.22, "triangle", 0.15);
        playTone(1046.5, 0.24, 0.36, "sine", 0.15);
      }

      function playWrong() {
        playTone(310, 0.00, 0.18, "triangle", 0.13, 275);
        playTone(235, 0.19, 0.32, "sine", 0.13, 190);
      }

      function playReveal() {
        playTone(392, 0.00, 0.07, "triangle", 0.10);
        playTone(440, 0.07, 0.07, "triangle", 0.11);
        playTone(523.25, 0.14, 0.07, "triangle", 0.12);
        playTone(659.25, 0.22, 0.24, "sine", 0.14);
      }

      function playLeaderboard() {
        playTone(392.00, 0.00, 0.11, "sine", 0.12);
        playTone(493.88, 0.09, 0.11, "sine", 0.12);
        playTone(587.33, 0.18, 0.14, "sine", 0.13);
        playTone(783.99, 0.28, 0.26, "triangle", 0.14);
      }

      function playFanfare() {
        playTone(523.25, 0.00, 0.13, "triangle", 0.15);
        playTone(523.25, 0.13, 0.10, "triangle", 0.14);
        playTone(659.25, 0.24, 0.14, "triangle", 0.15);
        playTone(783.99, 0.38, 0.18, "triangle", 0.16);
        playTone(659.25, 0.56, 0.12, "triangle", 0.14);
        playTone(1046.5, 0.68, 0.55, "triangle", 0.17);
        playTone(783.99, 0.68, 0.55, "sine", 0.10);
      }

      return {
        init() {
          bindUnlock();
          updateButtons();
        },
        toggle,
        playPop,
        playQuestionStart,
        playTick,
        playAnswerSent,
        playCorrect,
        playWrong,
        playReveal,
        playLeaderboard,
        playFanfare
      };
    })();

    /* ----- LOGO UFFICIALE CON FALLBACK SVG BORDEAUX TRE QUINTI ----- */

    const TQ_LOGO_FALLBACK_SVG = `
      <svg viewBox="0 0 220 140" class="h-full w-auto" xmlns="http://www.w3.org/2000/svg" aria-label="Tre Quinti Trekking Team">
        <path d="M12 88 L26 68 L42 64 L54 44 L66 42 L78 58 L84 36 L112 10 L144 54 L166 34 L178 40 L186 58 L208 86 L194 86 L168 62 L152 72 L168 86 L154 88 L126 70 L140 88 L122 90 L98 78 L86 84 L68 64 L68 88 L48 84 L32 88 L26 78 L18 88 Z" fill="#730B2D"/>
        <text x="110" y="109" text-anchor="middle" fill="#730B2D" font-family="'Barlow Semi Condensed', sans-serif" font-weight="800" font-size="18" letter-spacing="1.5">TRE QUINTI</text>
        <rect x="30" y="114" width="160" height="3.5" rx="1.75" fill="#730B2D"/>
        <text x="110" y="133" text-anchor="middle" fill="#730B2D" font-family="'Barlow Semi Condensed', sans-serif" font-weight="800" font-size="16" letter-spacing="1.2">TREKKING TEAM</text>
      </svg>
    `;

    function mountLogos() {
      document.querySelectorAll(".logo-slot, .logo-slot-hero").forEach((slot) => {
        const img = document.createElement("img");
        img.src = "/img/logo-completo.png";
        img.alt = "Tre Quinti Trekking Team";
        img.className = "h-full w-auto object-contain";
        img.onerror = () => {
          slot.innerHTML = TQ_LOGO_FALLBACK_SVG;
        };
        slot.innerHTML = "";
        slot.appendChild(img);
      });
    }

    /* ----- ENGINE DI SINCRONIZZAZIONE (FIREBASE + FALLBACK LOCALE) ----- */

    function normalizeRoomState(raw) {
      if (!raw || typeof raw !== "object") return;
      roomState.config = {
        sessionId: (raw.config && raw.config.sessionId) || "s_initial",
        eventTitle: (raw.config && raw.config.eventTitle) || DEFAULT_EVENT_TITLE,
        questionTime: Number(raw.config && raw.config.questionTime) || DEFAULT_QUESTION_TIME,
        playMode: (raw.config && raw.config.playMode) === "free" ? "free" : "synced"
      };
      roomState.live = {
        phase: (raw.live && raw.live.phase) || "lobby",
        questionIndex: Number(raw.live && raw.live.questionIndex) || 0,
        questionStartedAt: Number(raw.live && raw.live.questionStartedAt) || 0
      };
      if (Array.isArray(raw.questions) && raw.questions.length > 0) {
        roomState.questions = raw.questions;
      }
      roomState.players = (raw.players && typeof raw.players === "object") ? raw.players : {};
      roomState.answers = (raw.answers && typeof raw.answers === "object") ? raw.answers : {};
      roomState.wishes2027 = (raw.wishes2027 && typeof raw.wishes2027 === "object") ? raw.wishes2027 : {};
    }

    function persistLocalRoom() {
      try {
        localStorage.setItem(LOCAL_ROOM_KEY, JSON.stringify(roomState));
      } catch (e) {}
      if (broadcastChannel) {
        try {
          broadcastChannel.postMessage({ type: "sync", state: roomState });
        } catch (e) {}
      }
      onRoomStateUpdated();
    }

    function activateLocalFallback() {
      try {
        const saved = localStorage.getItem(LOCAL_ROOM_KEY);
        if (saved) {
          normalizeRoomState(JSON.parse(saved));
        } else {
          localStorage.setItem(LOCAL_ROOM_KEY, JSON.stringify(roomState));
        }
      } catch (e) {}

      if (typeof BroadcastChannel !== "undefined" && !broadcastChannel) {
        try {
          broadcastChannel = new BroadcastChannel(LOCAL_ROOM_KEY);
          broadcastChannel.onmessage = (ev) => {
            if (ev.data && ev.data.type === "sync" && ev.data.state) {
              normalizeRoomState(ev.data.state);
              onRoomStateUpdated();
            }
          };
        } catch (e) {}
      }
    }

    function initSyncEngine() {
      const hasFirebaseConfig = Boolean(
        FIREBASE_CONFIG &&
        typeof FIREBASE_CONFIG.databaseURL === "string" &&
        FIREBASE_CONFIG.databaseURL.trim() !== ""
      );

      if (hasFirebaseConfig && typeof firebase !== "undefined") {
        try {
          if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
          }
          firebaseDb = firebase.database();
          isFirebaseActive = true;
          firebaseErrorMsg = "";

          // Accesso anonimo: ogni telefono ha un ID Firebase usato dalle regole di sicurezza
          firebase.auth().signInAnonymously()
            .then((cred) => {
              firebaseUid = cred.user.uid;
              if (localPlayer.id && localPlayer.id !== firebaseUid) clearLocalPlayer();
              attachFirebaseListeners();
            })
            .catch((err) => {
              console.error("Accesso anonimo Firebase fallito:", err);
              firebaseErrorMsg = (err && err.code) || "AUTH_ERROR";
              isFirebaseActive = false;
              activateLocalFallback();
              updateSyncBadges();
            });
          updateSyncBadges();
          return;
        } catch (err) {
          console.error("Errore inizializzazione Firebase:", err);
          firebaseErrorMsg = (err && err.message) || "INIT_ERROR";
          isFirebaseActive = false;
          isFirebaseConnected = false;
        }
      }

      activateLocalFallback();

      window.addEventListener("storage", (e) => {
        if (e.key === LOCAL_ROOM_KEY && e.newValue) {
          try {
            normalizeRoomState(JSON.parse(e.newValue));
            onRoomStateUpdated();
          } catch (err) {}
        }
      });

      updateSyncBadges();
    }

    function attachFirebaseListeners() {
      {
        try {

          firebaseDb.ref(".info/serverTimeOffset").on("value", (snap) => {
            scartoServerMs = Number(snap.val()) || 0;
          });

          firebaseDb.ref(".info/connected").on("value", (snap) => {
            isFirebaseConnected = Boolean(snap.val());
            updateSyncBadges();
          });

          firebaseDb.ref(FIREBASE_ROOM_PATH).on(
            "value",
            (snap) => {
              firebaseErrorMsg = "";
              const val = snap.val();
              if (!val) {
                // Stanza vuota: la crea solo la regia, i soci restano in attesa
                roomIsEmpty = true;
                if (isOrganizerAuthed) initEmptyRoomAsOrganizer();
                onRoomStateUpdated();
              } else {
                roomIsEmpty = false;
                normalizeRoomState(val);
                onRoomStateUpdated();
              }
            },
            (err) => {
              console.error("Errore permessi/rete Firebase:", err);
              firebaseErrorMsg = (err && err.code) || "PERMISSION_DENIED";
              isFirebaseActive = false;
              isFirebaseConnected = false;
              activateLocalFallback();
              updateSyncBadges();
            }
          );

          updateSyncBadges();
        } catch (err) {
          console.error("Errore listener Firebase:", err);
          firebaseErrorMsg = (err && err.message) || "LISTEN_ERROR";
          isFirebaseActive = false;
          activateLocalFallback();
          updateSyncBadges();
        }
      }
    }

    function initEmptyRoomAsOrganizer() {
      if (!isFirebaseActive || !firebaseDb) return;
      firebaseDb.ref(FIREBASE_ROOM_PATH).set(roomState).catch((err) => {
        showToast("Impossibile creare la stanza: " + ((err && err.code) || "errore"), "error");
      });
    }

    function writeConfig(partial) {
      roomState.config = { ...roomState.config, ...partial };
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/config`).update(partial);
      } else {
        persistLocalRoom();
      }
    }

    function writeLive(partial) {
      roomState.live = { ...roomState.live, ...partial };
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/live`).update(partial);
      } else {
        persistLocalRoom();
      }
    }

    function writeQuestions(newQuestions) {
      roomState.questions = newQuestions;
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/questions`).set(newQuestions);
      } else {
        persistLocalRoom();
      }
    }

    function writePlayerAtomic(playerObj) {
      roomState.players[playerObj.id] = playerObj;
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/players/${playerObj.id}`).set(playerObj);
      } else {
        persistLocalRoom();
      }
    }

    function removePlayerAtomic(playerId) {
      delete roomState.players[playerId];
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/players/${playerId}`).remove();
      } else {
        persistLocalRoom();
      }
    }

    function writeAnswerAtomic(qIndex, playerId, answerObj) {
      if (!roomState.answers[qIndex]) roomState.answers[qIndex] = {};
      roomState.answers[qIndex][playerId] = answerObj;
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/answers/${qIndex}/${playerId}`).set(answerObj).catch(() => {
          // le regole rifiutano le risposte a domande chiuse o fuori tempo (change quiz-annuale)
          showToast("Risposta non accettata: tempo scaduto.", "error");
        });
      } else {
        persistLocalRoom();
      }
    }

    function writeWish2027Atomic(playerId, wishObj) {
      if (!roomState.wishes2027) roomState.wishes2027 = {};
      roomState.wishes2027[playerId] = wishObj;
      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(`${FIREBASE_ROOM_PATH}/wishes2027/${playerId}`).set(wishObj);
      } else {
        persistLocalRoom();
      }
    }

    function resetRoomMatchAtomic() {
      const newSessionId = "s_" + adesso();
      roomState.config.sessionId = newSessionId;
      roomState.live = { phase: "lobby", questionIndex: 0, questionStartedAt: 0 };
      roomState.players = {};
      roomState.answers = {};
      roomState.wishes2027 = {};

      if (isFirebaseActive && firebaseDb) {
        firebaseDb.ref(FIREBASE_ROOM_PATH).set(roomState);
      } else {
        persistLocalRoom();
      }
    }

    function updateSyncBadges() {
      const el = document.getElementById("sync-status-badge");
      if (!el) return;
      if (isFirebaseActive && isFirebaseConnected) {
        el.innerHTML = `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-extrabold">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            LIVE ONLINE (Firebase)
          </span>
        `;
      } else if (isFirebaseActive && !isFirebaseConnected) {
        el.innerHTML = `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-tq-amber text-[11px] font-extrabold">
            <span class="w-2 h-2 rounded-full bg-tq-amber animate-ping"></span>
            Connessione a Firebase...
          </span>
        `;
      } else {
        const reason = firebaseErrorMsg ? ` (${escapeHtml(firebaseErrorMsg)})` : "";
        el.innerHTML = `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-tq-amber text-[11px] font-extrabold">
            <span class="w-2 h-2 rounded-full bg-tq-amber"></span>
            MODALITÀ LOCALE${reason}
          </span>
          <button type="button" data-clic="openFirebaseHelp()" class="px-2 py-0.5 rounded-lg bg-tq-sage hover:bg-cardborder text-tq-forest text-[11px] font-bold transition">
            ? Guida
          </button>
        `;
      }
    }

    /* ----- CALCOLO CLASSIFICA, STATISTICHE & RICONOSCIMENTI SPECIALI ----- */

    function getPlayerAnswer(playerId, qIdx) {
      return roomState.answers && roomState.answers[qIdx] ? roomState.answers[qIdx][playerId] || null : null;
    }

    function computePlayerStats(playerId) {
      let score = 0;
      let correctCount = 0;
      let answeredCount = 0;
      let totalTimeMs = 0;
      let curStreak = 0;
      let maxStreak = 0;
      const totalQ = roomState.questions.length;

      for (let i = 0; i < totalQ; i++) {
        const ans = getPlayerAnswer(playerId, i);
        if (ans) {
          answeredCount += 1;
          score += Number(ans.points) || 0;
          totalTimeMs += Number(ans.timeMs) || 0;
          if (ans.isCorrect) {
            correctCount += 1;
            curStreak += 1;
            if (curStreak > maxStreak) maxStreak = curStreak;
          } else {
            curStreak = 0;
          }
        } else {
          curStreak = 0;
        }
      }
      const avgTimeMs = answeredCount > 0 ? totalTimeMs / answeredCount : Infinity;
      return { score, correctCount, answeredCount, totalTimeMs, avgTimeMs, maxStreak };
    }

    function getSortedLeaderboard() {
      return Object.values(roomState.players || {})
        .map((p) => {
          const st = computePlayerStats(p.id);
          return { ...p, ...st };
        })
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
          return a.totalTimeMs - b.totalTimeMs;
        });
    }

    function computeSpecialAwards() {
      const sorted = getSortedLeaderboard();
      const activePlayers = sorted.filter((p) => p.answeredCount > 0);
      const byPlayerId = {};
      const list = [];
      const used = new Set();

      if (activePlayers.length === 0) {
        return { byPlayerId, list };
      }

      const withCorrect = activePlayers.filter((p) => p.correctCount >= 1);
      if (withCorrect.length > 0) {
        const fastest = [...withCorrect].sort((a, b) => a.avgTimeMs - b.avgTimeMs)[0];
        if (fastest) {
          const secAvg = (fastest.avgTimeMs / 1000).toFixed(1).replace(".", ",");
          const award = {
            key: "fast",
            icon: "⚡",
            title: "Passo Svelto",
            desc: `Media risposta più rapida (${secAvg}s)`,
            player: fastest
          };
          byPlayerId[fastest.id] = award;
          list.push(award);
          used.add(fastest.id);
        }
      }

      const streakPool = activePlayers.filter((p) => p.maxStreak >= 2 && !used.has(p.id));
      const fallbackStreakPool = activePlayers.filter((p) => p.maxStreak >= 2);
      const streakCandidates = streakPool.length > 0 ? streakPool : fallbackStreakPool;
      if (streakCandidates.length > 0) {
        const bestStreakP = [...streakCandidates].sort((a, b) => b.maxStreak - a.maxStreak || b.score - a.score)[0];
        if (bestStreakP && !byPlayerId[bestStreakP.id]) {
          const award = {
            key: "streak",
            icon: "🧭",
            title: "Mai Fuori Sentiero",
            desc: `${bestStreakP.maxStreak} risposte esatte di fila`,
            player: bestStreakP
          };
          byPlayerId[bestStreakP.id] = award;
          list.push(award);
          used.add(bestStreakP.id);
        }
      }

      const steadyPool = activePlayers.filter((p) => p.correctCount >= 1 && !used.has(p.id));
      if (steadyPool.length > 0) {
        const steadyP = [...steadyPool].sort((a, b) => b.correctCount - a.correctCount || b.avgTimeMs - a.avgTimeMs)[0];
        if (steadyP) {
          const award = {
            key: "steady",
            icon: "⛰️",
            title: "Passo Regolare",
            desc: `${steadyP.correctCount}/${roomState.questions.length} esatte con calma e precisione`,
            player: steadyP
          };
          byPlayerId[steadyP.id] = award;
          list.push(award);
          used.add(steadyP.id);
        }
      }

      if (sorted.length >= 4) {
        const lastP = sorted[sorted.length - 1];
        if (lastP && !used.has(lastP.id)) {
          const award = {
            key: "terzoTempo",
            icon: "🍻",
            title: "Spirito Terzo Tempo",
            desc: "Ha onorato la serata fino all'ultima domanda",
            player: lastP
          };
          byPlayerId[lastP.id] = award;
          list.push(award);
          used.add(lastP.id);
        }
      }

      return { byPlayerId, list };
    }

    function computeQuestionDistribution(qIdx) {
      const counts = [0, 0, 0, 0];
      let total = 0;
      const qAnswers = (roomState.answers && roomState.answers[qIdx]) || {};
      Object.keys(qAnswers).forEach((pid) => {
        if (!roomState.players[pid]) return;
        const a = qAnswers[pid];
        if (a && a.chosen >= 0 && a.chosen <= 3) {
          counts[a.chosen] += 1;
          total += 1;
        }
      });
      const pcts = counts.map((c) => (total > 0 ? Math.round((c / total) * 100) : 0));
      return { counts, pcts, total };
    }

    /* =========================================================================
       3. ROUTING PULITO PER PRODUZIONE
       ========================================================================= */

    function initRouting() {
      restoreLocalPlayer();
      const params = new URLSearchParams(window.location.search);
      if (params.get("admin") === "1") {
        showView("player");
        openPinModal();
      } else {
        showView("player");
      }
    }

    function showView(name) {
      currentView = name;
      document.getElementById("view-player").classList.toggle("hidden", name !== "player");
      document.getElementById("view-organizer").classList.toggle("hidden", name !== "organizer");
      syncTitlesEverywhere();

      if (name === "organizer") {
        renderOrganizerAll();
        switchOrgTab(currentOrgTab);
      } else {
        renderAvatarPicker();
        renderPlayerUI();
      }
    }

    function exitOrganizerArea() {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has("admin")) {
          url.searchParams.delete("admin");
          window.history.replaceState({}, "", url.toString());
        }
      } catch (e) {}
      showView("player");
    }

    function syncTitlesEverywhere() {
      const t = roomState.config.eventTitle || DEFAULT_EVENT_TITLE;
      document.title = t;
      const el1 = document.getElementById("player-topbar-title");
      const el2 = document.getElementById("join-event-title");
      const el3 = document.getElementById("org-header-title");
      if (el1) el1.textContent = t;
      if (el2) el2.textContent = t;
      if (el3) el3.textContent = t;
    }

    function onRoomStateUpdated() {
      syncTitlesEverywhere();
      reconcileLocalPlayerSession();
      if (currentView === "organizer") {
        renderOrganizerAll();
      } else {
        renderPlayerUI();
      }
    }

    /* =========================================================================
       4. PERSISTENZA ROBUSTA PARTECIPANTE & INTERFACCIA SMARTPHONE
       ========================================================================= */

    function restoreLocalPlayer() {
      try {
        const raw = localStorage.getItem(LOCAL_PLAYER_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.id && parsed.name) {
            const decoded = decodeCustomAvatar(parsed.avatar);
            if (decoded) customAvatarState = decoded;
            localPlayer = {
              id: parsed.id,
              name: parsed.name,
              avatar: decoded ? parsed.avatar : encodeCustomAvatar(customAvatarState),
              sessionId: parsed.sessionId || null,
              freeQuestionIndex: Number(parsed.freeQuestionIndex) || 0,
              freeQuestionStartedAt: Number(parsed.freeQuestionStartedAt) || 0
            };
          }
        }
      } catch (e) {}
    }

    function persistLocalPlayer() {
      try {
        localStorage.setItem(LOCAL_PLAYER_KEY, JSON.stringify(localPlayer));
      } catch (e) {}
    }

    function clearLocalPlayer() {
      try {
        localStorage.removeItem(LOCAL_PLAYER_KEY);
      } catch (e) {}
      localPlayer = {
        id: null,
        name: "",
        avatar: encodeCustomAvatar(customAvatarState),
        sessionId: null,
        freeQuestionIndex: 0,
        freeQuestionStartedAt: 0
      };
    }

    function reconcileLocalPlayerSession() {
      if (!localPlayer.id) return;
      const currentRoomSession = roomState.config.sessionId;

      if (localPlayer.sessionId && currentRoomSession && localPlayer.sessionId !== currentRoomSession) {
        clearLocalPlayer();
        return;
      }

      if (!roomState.players[localPlayer.id] && localPlayer.name && localPlayer.sessionId === currentRoomSession) {
        writePlayerAtomic({
          id: localPlayer.id,
          name: localPlayer.name,
          avatar: localPlayer.avatar,
          joinedAt: adesso(),
          freeDone: false
        });
      }
    }

    function renderPillRow(part, items, currentVal) {
      return `<div class="flex flex-wrap gap-1.5">
        ${items.map((it) => {
          const active = currentVal === it.id;
          return `<button
            type="button"
            data-clic="setAvatarPart('${part}', '${it.id}')"
            class="px-2.5 py-1 rounded-xl text-[11px] font-bold transition active:scale-95 ${
              active
                ? "bg-tq-forest text-white shadow-sm"
                : "bg-white border border-cardborder text-tq-ink hover:border-tq-pine/50"
            }"
          >${it.label}</button>`;
        }).join("")}
      </div>`;
    }

    function renderColorRow(part, colors, currentIdx) {
      return `<div class="flex items-center gap-2 flex-wrap">
        ${colors.map((hex, idx) => {
          const active = Number(currentIdx) === idx;
          return `<button
            type="button"
            data-clic="setAvatarPart('${part}', ${idx})"
            aria-label="Colore ${idx + 1}"
            style="background-color: ${hex}"
            class="w-7 h-7 rounded-full transition active:scale-90 ${
              active
                ? "ring-2 ring-offset-2 ring-tq-forest scale-110"
                : "border border-black/15 hover:scale-105"
            }"
          ></button>`;
        }).join("")}
      </div>`;
    }

    function renderAvatarPicker() {
      const box = document.getElementById("avatar-picker");
      const preview = document.getElementById("avatar-selected-preview");
      const decoded = decodeCustomAvatar(localPlayer.avatar);
      if (decoded) {
        customAvatarState = decoded;
      } else {
        localPlayer.avatar = encodeCustomAvatar(customAvatarState);
      }

      if (preview) {
        preview.innerHTML = renderAvatarHTML(localPlayer.avatar, "w-full h-full");
      }
      if (!box) return;

      const s = customAvatarState;
      box.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Sesso / Tratti</p>
            ${renderPillRow("gender", AVATAR_GENDERS, s.gender)}
          </div>
          <div>
            <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Carnagione</p>
            ${renderColorRow("skinIdx", AVATAR_SKINS, s.skinIdx)}
          </div>
        </div>

        <div>
          <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Capelli</p>
          ${renderPillRow("hair", AVATAR_HAIR_STYLES, s.hair)}
        </div>

        <div>
          <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Colore Capelli / Hijab</p>
          ${renderColorRow("hairColorIdx", AVATAR_HAIR_COLORS, s.hairColorIdx)}
        </div>

        <div>
          <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Cappello</p>
          ${renderPillRow("hat", AVATAR_HATS, s.hat)}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Occhiali</p>
            ${renderPillRow("glasses", AVATAR_GLASSES, s.glasses)}
          </div>
          <div>
            <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Barba</p>
            ${renderPillRow("beard", AVATAR_BEARDS, s.beard)}
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
          <div>
            <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Maglietta</p>
            ${renderColorRow("shirtIdx", AVATAR_SHIRTS, s.shirtIdx)}
          </div>
          <div>
            <p class="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-500 mb-1">Sfondo</p>
            ${renderColorRow("bgIdx", AVATAR_BGS, s.bgIdx)}
          </div>
        </div>
      `;
    }

    function setAvatarPart(part, val) {
      customAvatarState[part] = val;
      if (part === "gender" && val === "f" && customAvatarState.beard !== "none") {
        customAvatarState.beard = "none";
      }
      localPlayer.avatar = encodeCustomAvatar(customAvatarState);
      SoundFX.playPop();
      renderAvatarPicker();
    }

    function selectPlayerAvatar(avId) {
      localPlayer.avatar = avId;
      SoundFX.playPop();
      renderAvatarPicker();
    }

    function randomizePlayerAvatar() {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const gender = pick(AVATAR_GENDERS).id;
      customAvatarState = {
        gender,
        skinIdx: Math.floor(Math.random() * AVATAR_SKINS.length),
        hair: pick(AVATAR_HAIR_STYLES).id,
        hairColorIdx: Math.floor(Math.random() * AVATAR_HAIR_COLORS.length),
        hat: Math.random() < 0.45 ? pick(AVATAR_HATS.filter((h) => h.id !== "none")).id : "none",
        glasses: Math.random() < 0.38 ? pick(AVATAR_GLASSES.filter((g) => g.id !== "none")).id : "none",
        beard: gender === "f" ? "none" : (Math.random() < 0.4 ? pick(AVATAR_BEARDS.filter((b) => b.id !== "none")).id : "none"),
        shirtIdx: Math.floor(Math.random() * AVATAR_SHIRTS.length),
        bgIdx: Math.floor(Math.random() * AVATAR_BGS.length)
      };
      localPlayer.avatar = encodeCustomAvatar(customAvatarState);
      SoundFX.playPop();
      renderAvatarPicker();
    }

    window.setAvatarPart = setAvatarPart;
    window.selectPlayerAvatar = selectPlayerAvatar;
    window.randomizePlayerAvatar = randomizePlayerAvatar;

    document.getElementById("join-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("player-name-input").value.trim();
      if (!name) {
        showToast("Inserisci il tuo nome o soprannome!", "error");
        return;
      }

      if (isFirebaseActive && !firebaseUid) {
        showToast("Connessione in corso, riprova tra un attimo.", "info");
        return;
      }
      const newId = (isFirebaseActive && firebaseUid) ? firebaseUid : "p_" + adesso().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      localPlayer = {
        id: newId,
        name: name,
        avatar: localPlayer.avatar || DEFAULT_AVATAR_ID,
        sessionId: roomState.config.sessionId || "s_initial",
        freeQuestionIndex: 0,
        freeQuestionStartedAt: adesso()
      };
      persistLocalPlayer();

      writePlayerAtomic({
        id: newId,
        name: name,
        avatar: localPlayer.avatar,
        joinedAt: adesso(),
        freeDone: false
      });

      SoundFX.playPop();
      renderPlayerUI();
    });

    document.getElementById("wish-2027-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const me = localPlayer.id ? roomState.players[localPlayer.id] : null;
      if (!me) return;
      const inp = document.getElementById("wish-2027-input");
      const text = inp.value.trim();
      if (!text) {
        showToast("Scrivi prima una meta o un sentiero!", "error");
        return;
      }
      writeWish2027Atomic(me.id, {
        name: me.name,
        avatar: me.avatar,
        text,
        updatedAt: adesso()
      });
      SoundFX.playPop();
      showToast("Proposta per il 2027 inviata!", "success");
      renderPlayerUI();
    });

    function leaveLobbyAndChangeName() {
      if (localPlayer.id) {
        removePlayerAtomic(localPlayer.id);
      }
      clearLocalPlayer();
      document.getElementById("player-name-input").value = "";
      renderAvatarPicker();
      renderPlayerUI();
    }

    function returnToStart() {
      clearLocalPlayer();
      document.getElementById("player-name-input").value = "";
      renderAvatarPicker();
      renderPlayerUI();
    }

    function showPlayerSubView(sub) {
      ["join", "lobby", "quiz", "leaderboard", "finish"].forEach((s) => {
        document.getElementById(`player-${s}`).classList.toggle("hidden", s !== sub);
      });
      const stats = document.getElementById("player-header-stats");
      if (sub === "join") {
        stats.classList.add("hidden");
        stats.classList.remove("flex");
      } else {
        stats.classList.remove("hidden");
        stats.classList.add("flex");
      }
    }

    function renderPlayerUI() {
      const me = localPlayer.id ? roomState.players[localPlayer.id] : null;
      if (!me) {
        showPlayerSubView("join");
        return;
      }

      const myStats = computePlayerStats(me.id);
      const headerNameEl = document.getElementById("player-header-name");
      headerNameEl.innerHTML = `<span class="inline-flex items-center gap-1.5 align-middle">${renderAvatarHTML(me.avatar, "w-5 h-5")}<span class="truncate">${escapeHtml(me.name)}</span></span>`;
      document.getElementById("player-header-score").textContent = myStats.score;

      if (roomState.config.playMode === "free") {
        const total = roomState.questions.length;
        if (me.freeDone || localPlayer.freeQuestionIndex >= total) {
          renderPlayerFinishScreen(me, myStats);
          return;
        }
        if (!localPlayer.freeQuestionStartedAt) {
          localPlayer.freeQuestionStartedAt = adesso();
          persistLocalPlayer();
        }
        const qIdx = localPlayer.freeQuestionIndex;
        const myAns = getPlayerAnswer(me.id, qIdx);
        showPlayerSubView("quiz");
        renderPlayerQuestionView(qIdx, myAns ? "reveal" : "question", me);
        return;
      }

      const phase = roomState.live.phase;
      const qIdx = roomState.live.questionIndex;
      const audioKey = `${roomState.config.sessionId}_${phase}_${qIdx}_${roomState.live.questionStartedAt}`;

      if (audioKey !== lastAudioPhaseKey) {
        lastAudioPhaseKey = audioKey;
        lastTickSec = null;
        if (phase === "question") {
          SoundFX.playQuestionStart();
        } else if (phase === "reveal") {
          const myAns = getPlayerAnswer(me.id, qIdx);
          if (myAns && myAns.isCorrect) SoundFX.playCorrect();
          else SoundFX.playWrong();
        } else if (phase === "leaderboard") {
          SoundFX.playLeaderboard();
        } else if (phase === "podium") {
          SoundFX.playFanfare();
        }
      }

      if (phase === "lobby") {
        showPlayerSubView("lobby");
        const allPlayers = Object.values(roomState.players || {});
        document.getElementById("player-lobby-avatar").innerHTML = renderAvatarHTML(me.avatar, "w-20 h-20 shadow-md border-2 border-tq-forest/20");
        document.getElementById("player-lobby-name").textContent = me.name;
        document.getElementById("player-lobby-count").textContent = allPlayers.length;
        document.getElementById("player-lobby-pills").innerHTML = allPlayers.map((p) => `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
            p.id === me.id ? "bg-tq-forest text-white" : "bg-white border border-cardborder text-tq-ink"
          }">
            ${renderAvatarHTML(p.avatar, "w-5 h-5")}
            <span>${escapeHtml(p.name)}</span>
          </span>
        `).join("");
      } else if (phase === "question" || phase === "reveal") {
        showPlayerSubView("quiz");
        renderPlayerQuestionView(qIdx, phase, me);
      } else if (phase === "leaderboard") {
        renderPlayerLeaderboardScreen(me, myStats);
      } else if (phase === "podium") {
        renderPlayerFinishScreen(me, myStats);
        const key = `podium_${roomState.config.sessionId}_${roomState.live.questionStartedAt}`;
        if (lastConfettiKey !== key) {
          lastConfettiKey = key;
          fireConfetti(140);
        }
      }
    }

    function renderPlayerQuestionView(qIdx, phase, me) {
      const q = roomState.questions[qIdx];
      if (!q) return;

      const totalQ = roomState.questions.length;
      document.getElementById("p-q-num").textContent = qIdx + 1;
      document.getElementById("p-q-total").textContent = totalQ;
      document.getElementById("p-q-cat").textContent = q.category || "Tre Quinti";
      document.getElementById("p-question-text").textContent = q.text;

      const myAns = getPlayerAnswer(me.id, qIdx);
      const isFree = roomState.config.playMode === "free";
      const timeLeft = getRemainingSecondsForPlayer();
      const locked = Boolean(myAns) || phase === "reveal" || (!isFree && timeLeft <= 0);
      const dist = phase === "reveal" ? computeQuestionDistribution(qIdx) : null;

      document.getElementById("p-options-list").innerHTML = q.options.map((optText, idx) => {
        let cls = "w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition flex flex-col gap-2 active:scale-[0.98] ";
        let badgeCls = "w-9 h-9 shrink-0 rounded-xl font-display font-black text-sm flex items-center justify-center ";

        if (phase === "reveal") {
          if (idx === q.correctIndex) {
            cls += "bg-emerald-50 border-emerald-500 text-tq-ink shadow-sm";
            badgeCls += "bg-emerald-600 text-white";
          } else if (myAns && myAns.chosen === idx && !myAns.isCorrect) {
            cls += "bg-red-50 border-tq-err text-red-950";
            badgeCls += "bg-tq-err text-white";
          } else {
            cls += "bg-stonebg/60 border-cardborder text-slate-500 opacity-80";
            badgeCls += "bg-cardborder text-slate-600";
          }
        } else if (myAns) {
          if (myAns.chosen === idx) {
            cls += "bg-tq-sage border-tq-forest text-tq-forest shadow-sm";
            badgeCls += "bg-tq-forest text-white";
          } else {
            cls += "bg-stonebg/60 border-cardborder text-slate-400 opacity-60";
            badgeCls += "bg-cardborder text-slate-500";
          }
        } else {
          cls += "bg-white hover:bg-tq-sage/50 border-cardborder hover:border-tq-pine text-tq-ink";
          badgeCls += "bg-tq-sage text-tq-forest";
        }

        const pctHtml = dist
          ? `<div class="w-full flex items-center gap-2 pl-11">
               <div class="flex-1 h-1.5 bg-white rounded-full overflow-hidden border border-cardborder/70">
                 <div class="h-full rounded-full ${idx === q.correctIndex ? "bg-emerald-500" : "bg-slate-400"}" style="width:${dist.pcts[idx]}%"></div>
               </div>
               <span class="text-[11px] font-bold ${idx === q.correctIndex ? "text-emerald-700" : "text-slate-500"} min-w-[34px] text-right">${dist.pcts[idx]}%</span>
             </div>`
          : "";

        return `
          <button
            type="button"
            ${locked ? "disabled" : ""}
            data-clic="submitPlayerAnswer(${qIdx}, ${idx})"
            class="${cls}"
          >
            <div class="flex items-center gap-3 w-full">
              <span class="${badgeCls}">${OPTION_LETTERS[idx]}</span>
              <span class="text-sm sm:text-base font-bold leading-snug flex-1">${escapeHtml(optText)}</span>
              ${phase === "reveal" && idx === q.correctIndex ? `<span class="text-lg shrink-0">✅</span>` : ""}
              ${phase === "reveal" && myAns && myAns.chosen === idx && !myAns.isCorrect ? `<span class="text-lg shrink-0">❌</span>` : ""}
            </div>
            ${pctHtml}
          </button>
        `;
      }).join("");

      const waitBox = document.getElementById("p-waiting-reveal");
      const fbBox = document.getElementById("p-feedback-box");
      const freeNextBtn = document.getElementById("p-free-next-btn");

      if (phase === "question" && myAns && !isFree) {
        waitBox.classList.remove("hidden");
        fbBox.classList.add("hidden");
      } else if (phase === "reveal") {
        waitBox.classList.add("hidden");
        fbBox.classList.remove("hidden");

        const banner = document.getElementById("p-fb-banner");
        const icon = document.getElementById("p-fb-icon");
        const title = document.getElementById("p-fb-title");
        const sub = document.getElementById("p-fb-sub");
        const pts = document.getElementById("p-fb-pts");

        if (myAns && myAns.isCorrect) {
          banner.className = "p-4 rounded-2xl border bg-emerald-50 border-emerald-300 text-emerald-950 flex items-center justify-between gap-3";
          icon.textContent = "🎉";
          title.textContent = "Risposta Corretta!";
          sub.textContent = myAns.points >= 1350 ? "Velocissimo! Super bonus rapidità." : "Ottimo passo, continua così!";
          pts.textContent = `+${myAns.points} pt`;
          pts.className = "font-display font-black text-base sm:text-lg text-emerald-700 whitespace-nowrap shrink-0";
        } else if (myAns && !myAns.isCorrect) {
          banner.className = "p-4 rounded-2xl border bg-red-50 border-red-200 text-red-950 flex items-center justify-between gap-3";
          icon.textContent = "😅";
          title.textContent = "Risposta Errata";
          sub.textContent = `Esatta: ${OPTION_LETTERS[q.correctIndex]} - ${q.options[q.correctIndex]}`;
          pts.textContent = "+0 pt";
          pts.className = "font-display font-black text-base sm:text-lg text-tq-err whitespace-nowrap shrink-0";
        } else {
          banner.className = "p-4 rounded-2xl border bg-stonebg border-cardborder text-tq-ink flex items-center justify-between gap-3";
          icon.textContent = "⏱️";
          title.textContent = "Tempo scaduto";
          sub.textContent = `Esatta: ${OPTION_LETTERS[q.correctIndex]} - ${q.options[q.correctIndex]}`;
          pts.textContent = "+0 pt";
          pts.className = "font-display font-black text-base sm:text-lg text-slate-500 whitespace-nowrap shrink-0";
        }

        const noteWrap = document.getElementById("p-fb-note-wrap");
        if (q.note && q.note.trim()) {
          noteWrap.classList.remove("hidden");
          document.getElementById("p-fb-note").textContent = q.note;
        } else {
          noteWrap.classList.add("hidden");
        }

        if (isFree) {
          freeNextBtn.classList.remove("hidden");
          freeNextBtn.textContent = qIdx >= totalQ - 1 ? "Vedi il Podio Finale 🏆" : "Prossima Domanda →";
        } else {
          freeNextBtn.classList.add("hidden");
        }
      } else {
        waitBox.classList.add("hidden");
        fbBox.classList.add("hidden");
      }
    }

    function submitPlayerAnswer(qIdx, chosenIdx) {
      if (isSubmittingAnswer) return;
      const me = localPlayer.id ? roomState.players[localPlayer.id] : null;
      if (!me) return;
      const q = roomState.questions[qIdx];
      if (!q) return;

      if (getPlayerAnswer(me.id, qIdx)) return;

      const isFree = roomState.config.playMode === "free";
      const startTs = isFree ? localPlayer.freeQuestionStartedAt : roomState.live.questionStartedAt;
      const limitSec = roomState.config.questionTime || DEFAULT_QUESTION_TIME;
      const elapsedMs = Math.max(200, adesso() - (startTs || adesso()));
      const remainingSec = Math.max(0, limitSec - elapsedMs / 1000);

      if (!isFree && (roomState.live.phase !== "question" || remainingSec <= 0)) {
        showToast("Tempo scaduto per questa domanda!", "error");
        return;
      }

      isSubmittingAnswer = true;
      const isCorrect = chosenIdx === q.correctIndex;
      const points = isCorrect ? 1000 + Math.round((remainingSec / limitSec) * 500) : 0;

      writeAnswerAtomic(qIdx, me.id, {
        chosen: chosenIdx,
        isCorrect,
        points,
        timeMs: Math.min(elapsedMs, limitSec * 1000),
        answeredAt: adesso()
      });

      if (isFree) {
        if (isCorrect) SoundFX.playCorrect();
        else SoundFX.playWrong();
      } else {
        SoundFX.playAnswerSent();
      }

      setTimeout(() => {
        isSubmittingAnswer = false;
      }, 250);

      renderPlayerUI();
    }

    function freeModeNextQuestion() {
      const me = localPlayer.id ? roomState.players[localPlayer.id] : null;
      if (!me) return;
      localPlayer.freeQuestionIndex += 1;
      localPlayer.freeQuestionStartedAt = adesso();
      lastTickSec = null;
      persistLocalPlayer();

      if (localPlayer.freeQuestionIndex >= roomState.questions.length) {
        writePlayerAtomic({ ...me, freeDone: true });
        SoundFX.playFanfare();
        fireConfetti(140);
      } else {
        SoundFX.playQuestionStart();
      }
      renderPlayerUI();
    }

    function renderPlayerLeaderboardScreen(me, myStats) {
      showPlayerSubView("leaderboard");
      const sorted = getSortedLeaderboard();
      const myRank = sorted.findIndex((p) => p.id === me.id) + 1;

      document.getElementById("p-lb-my-name").innerHTML = `<span class="inline-flex items-center gap-2">${renderAvatarHTML(me.avatar, "w-7 h-7")}<span class="truncate">${escapeHtml(me.name)}</span></span>`;
      document.getElementById("p-lb-my-rank").textContent = myRank > 0 ? `#${myRank}` : "-";
      document.getElementById("p-lb-my-score").textContent = myStats.score;

      const top5 = sorted.slice(0, 5);
      document.getElementById("p-lb-top5").innerHTML = top5.map((p, i) => {
        const isMe = p.id === me.id;
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
        return `
          <div class="flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
            isMe ? "bg-tq-sage border-tq-forest" : "bg-stonebg/80 border-cardborder"
          }">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="font-display font-black text-sm w-7 text-center">${medal}</span>
              ${renderAvatarHTML(p.avatar, "w-7 h-7")}
              <span class="font-bold text-sm text-tq-ink truncate">${escapeHtml(p.name)} ${isMe ? "(Tu)" : ""}</span>
            </div>
            <span class="font-display font-black text-sm text-tq-forest shrink-0">${p.score} pt</span>
          </div>
        `;
      }).join("");
    }

    function renderPlayerFinishScreen(me, myStats) {
      showPlayerSubView("finish");
      const sorted = getSortedLeaderboard();
      const myRank = sorted.findIndex((p) => p.id === me.id) + 1;
      const awards = computeSpecialAwards();
      const myAward = awards.byPlayerId[me.id] || null;

      document.getElementById("p-finish-rank").textContent = myRank > 0 ? `#${myRank}/${sorted.length}` : "-";
      document.getElementById("p-finish-correct").textContent = `${myStats.correctCount}/${roomState.questions.length}`;
      document.getElementById("p-finish-score").textContent = myStats.score;

      const awardWrap = document.getElementById("p-finish-award-wrap");
      if (myAward) {
        awardWrap.classList.remove("hidden");
        document.getElementById("p-finish-award-icon").textContent = myAward.icon;
        document.getElementById("p-finish-award-title").textContent = myAward.title;
        document.getElementById("p-finish-award-desc").textContent = myAward.desc;
      } else {
        awardWrap.classList.add("hidden");
      }

      const existingWish = roomState.wishes2027 && roomState.wishes2027[me.id];
      const wishInput = document.getElementById("wish-2027-input");
      const wishBtn = document.getElementById("wish-2027-btn");
      const wishMsg = document.getElementById("wish-2027-saved-msg");
      if (existingWish && existingWish.text) {
        if (document.activeElement !== wishInput) wishInput.value = existingWish.text;
        wishBtn.textContent = "Aggiorna";
        wishMsg.classList.remove("hidden");
      } else {
        wishBtn.textContent = "Invia";
        wishMsg.classList.add("hidden");
      }

      const slots = [
        { p: sorted[1], medal: "🥈", h: "pt-4 pb-3", bg: "bg-stonebg border-cardborder" },
        { p: sorted[0], medal: "🥇", h: "pt-6 pb-4", bg: "bg-amber-50 border-amber-300 shadow-sm" },
        { p: sorted[2], medal: "🥉", h: "pt-3 pb-2.5", bg: "bg-stonebg border-cardborder" }
      ];
      document.getElementById("p-finish-podium").innerHTML = slots.map((s) => {
        if (!s.p) {
          return `<div class="rounded-2xl border border-dashed border-cardborder p-3 text-slate-400 text-xs">${s.medal}<br/>-</div>`;
        }
        return `
          <div class="rounded-2xl border ${s.bg} ${s.h} px-2 flex flex-col items-center">
            <span class="text-xl">${s.medal}</span>
            <div class="my-1">${renderAvatarHTML(s.p.avatar, "w-11 h-11 shadow-sm")}</div>
            <span class="text-xs font-extrabold text-tq-ink truncate w-full">${escapeHtml(s.p.name)}</span>
            <span class="text-xs font-display font-black text-tq-forest mt-0.5">${s.p.score} pt</span>
          </div>
        `;
      }).join("");
    }

    function getRemainingSecondsForPlayer() {
      const limit = roomState.config.questionTime || DEFAULT_QUESTION_TIME;
      const start = roomState.config.playMode === "free" ? localPlayer.freeQuestionStartedAt : roomState.live.questionStartedAt;
      if (!start) return limit;
      return Math.max(0, limit - (adesso() - start) / 1000);
    }

    /* =========================================================================
       5. AREA ORGANIZZATORI (REGIA LIVE, CLASSIFICA, QR CODE, DOMANDE)
       ========================================================================= */

    function openPinModal() {
      const m = document.getElementById("pin-modal");
      document.getElementById("pin-error").classList.add("hidden");
      const inp = document.getElementById("pin-input");
      inp.value = "";
      m.classList.remove("hidden");
      m.classList.add("flex");
      setTimeout(() => inp.focus(), 60);
    }

    function closePinModal() {
      const m = document.getElementById("pin-modal");
      m.classList.add("hidden");
      m.classList.remove("flex");
    }

    async function sha256Hex(text) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }

    async function verifyOrganizerPin(pin) {
      if (!pin) return false;
      if (isFirebaseActive && firebaseDb && firebaseUid) {
        // Le regole accettano la scrittura solo se il PIN coincide con adminPin (impostato in console)
        // adminPin in console può essere salvato come testo o come numero: proviamo entrambi
        const attempts = [pin];
        if (/^\d+$/.test(pin) && String(Number(pin)) === pin) attempts.push(Number(pin));
        for (const val of attempts) {
          try {
            await firebaseDb.ref(`admins/${firebaseUid}`).set(val);
            isOrganizerAuthed = true;
            if (roomIsEmpty) initEmptyRoomAsOrganizer();
            return true;
          } catch (e) {
            console.warn("Verifica PIN Firebase:", e && e.code);
          }
        }
        await new Promise((r) => setTimeout(r, 700));
        return false;
      }
      if (SHEETS_API_URL) {
        try {
          const res = await sheetsCall({ action: "checkPin" }, pin);
          return Boolean(res && res.ok);
        } catch (e) {
          showToast("Foglio Google non raggiungibile, riprova.", "error");
          return false;
        }
      }
      if (ORGANIZER_PIN_SHA256) return (await sha256Hex(pin)) === ORGANIZER_PIN_SHA256.toLowerCase();
      showToast("Firebase non collegato" + (firebaseErrorMsg ? " (" + firebaseErrorMsg + ")" : "") + ": controlla accesso Anonimo e regole.", "error");
      return false;
    }

    async function sheetsCall(payload, pinOverride) {
      if (!SHEETS_API_URL) throw new Error("SHEETS_API_URL non configurato");
      const res = await fetch(SHEETS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...payload, pin: pinOverride || organizerPin })
      });
      return res.json();
    }

    async function loadQuestionsFromSheet() {
      try {
        const res = await sheetsCall({ action: "getQuestions" });
        if (!res.ok) throw new Error(res.error);
        if (!res.questions.length) throw new Error("Nessuna domanda nel foglio");
        openConfirmModal("Carica dal Google Sheet", `Sostituire le domande attuali con le ${res.questions.length} domande del foglio?`, () => {
          writeQuestions(res.questions.map((q, i) => ({ id: "sh_" + adesso() + "_" + i, ...q })));
          resetQuestionForm();
          showToast(`Caricate ${res.questions.length} domande dal foglio!`, "success");
        });
      } catch (e) {
        showToast("Errore foglio: " + e.message, "error");
      }
    }

    async function saveQuestionsToSheet() {
      try {
        const res = await sheetsCall({ action: "saveQuestions", questions: roomState.questions });
        if (!res.ok) throw new Error(res.error);
        showToast("Domande salvate nel Google Sheet!", "success");
      } catch (e) {
        showToast("Errore foglio: " + e.message, "error");
      }
    }

    async function saveResultsToSheet() {
      const list = getSortedLeaderboard();
      if (list.length === 0) {
        showToast("Nessun risultato da salvare.", "error");
        return;
      }
      const awards = computeSpecialAwards();
      const rows = list.map((p, idx) => {
        const aw = awards.byPlayerId[p.id];
        const wish = roomState.wishes2027 && roomState.wishes2027[p.id] ? roomState.wishes2027[p.id].text : "";
        return [idx + 1, p.name || "", p.score, p.correctCount, p.answeredCount, aw ? aw.title : "", wish || ""];
      });
      try {
        const res = await sheetsCall({ action: "saveResults", eventTitle: roomState.config.eventTitle, rows });
        if (!res.ok) throw new Error(res.error);
        showToast("Classifica e mete 2027 salvate nel Google Sheet!", "success");
      } catch (e) {
        showToast("Errore foglio: " + e.message, "error");
      }
    }

    window.loadQuestionsFromSheet = loadQuestionsFromSheet;
    window.saveQuestionsToSheet = saveQuestionsToSheet;
    window.saveResultsToSheet = saveResultsToSheet;

    document.getElementById("pin-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const typedPin = document.getElementById("pin-input").value.trim();
      if (await verifyOrganizerPin(typedPin)) {
        organizerPin = typedPin;
        closePinModal();
        showView("organizer");
        showToast("Benvenuto nella Regia Organizzatori!", "success");
      } else {
        document.getElementById("pin-error").classList.remove("hidden");
        document.getElementById("pin-input").select();
      }
    });

    function openFirebaseHelp() {
      const m = document.getElementById("firebase-help-modal");
      m.classList.remove("hidden");
      m.classList.add("flex");
    }

    function closeFirebaseHelp() {
      const m = document.getElementById("firebase-help-modal");
      m.classList.add("hidden");
      m.classList.remove("flex");
    }

    function switchOrgTab(tab) {
      currentOrgTab = tab;
      ["live", "share", "questions"].forEach((t) => {
        const panel = document.getElementById(`org-tab-${t}`);
        const btn = document.getElementById(`tab-btn-${t}`);
        const active = t === tab;
        if (panel) panel.classList.toggle("hidden", !active);
        if (btn) {
          btn.className = active
            ? "px-4 py-2.5 text-xs sm:text-sm font-display font-extrabold border-b-2 border-tq-forest text-tq-forest transition whitespace-nowrap"
            : "px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-slate-500 hover:text-tq-forest transition whitespace-nowrap";
        }
      });

      if (tab === "share") {
        renderQRCode();
        document.getElementById("share-link-input").value = getCleanParticipantUrl();
      }
      renderOrganizerAll();
    }

    function setPlayMode(mode) {
      writeConfig({ playMode: mode });
      showToast(
        mode === "synced"
          ? "Modalità Regia Live attiva: controlli tu ogni fase."
          : "Modalità Ritmo Libero attiva: ogni socio procede autonomamente.",
        "info"
      );
    }

    function renderOrganizerAll() {
      const isSynced = roomState.config.playMode === "synced";
      const btnS = document.getElementById("mode-btn-synced");
      const btnF = document.getElementById("mode-btn-free");
      if (btnS && btnF) {
        btnS.className = isSynced
          ? "px-3 py-1.5 rounded-lg bg-tq-forest text-white font-bold transition"
          : "px-3 py-1.5 rounded-lg text-slate-600 hover:text-tq-forest transition";
        btnF.className = !isSynced
          ? "px-3 py-1.5 rounded-lg bg-tq-forest text-white font-bold transition"
          : "px-3 py-1.5 rounded-lg text-slate-600 hover:text-tq-forest transition";
      }

      const cfgTitle = document.getElementById("cfg-event-title");
      const cfgTime = document.getElementById("cfg-question-time");
      if (cfgTitle && document.activeElement !== cfgTitle) cfgTitle.value = roomState.config.eventTitle;
      if (cfgTime && document.activeElement !== cfgTime) cfgTime.value = roomState.config.questionTime;

      renderOrgControlsAndMonitor();
      renderOrgAwardsAndWishes();
      renderOrgLeaderboardTable();
      renderManageQuestionsList();
    }

    function renderOrgAwardsAndWishes() {
      const awardsBox = document.getElementById("org-awards-list");
      const wishesBox = document.getElementById("org-wishes-list");
      const wishesCount = document.getElementById("org-wishes-count");
      if (!awardsBox || !wishesBox) return;

      const { list } = computeSpecialAwards();
      if (list.length === 0) {
        awardsBox.innerHTML = `<p class="text-xs text-slate-400 py-2">I riconoscimenti compariranno non appena i soci iniziano a rispondere alle domande.</p>`;
      } else {
        awardsBox.innerHTML = list.map((a) => `
          <div class="p-2.5 rounded-2xl bg-stonebg border border-cardborder flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="text-xl shrink-0">${a.icon}</span>
              <div class="min-w-0">
                <p class="font-display font-extrabold text-xs text-tq-forest">${escapeHtml(a.title)}</p>
                <p class="text-[11px] text-slate-500 truncate">${escapeHtml(a.desc)}</p>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0 bg-white px-2.5 py-1 rounded-full border border-cardborder">
              ${renderAvatarHTML(a.player.avatar, "w-5 h-5")}
              <span class="text-xs font-extrabold text-tq-ink">${escapeHtml(a.player.name)}</span>
            </div>
          </div>
        `).join("");
      }

      const wishes = Object.values(roomState.wishes2027 || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      if (wishesCount) wishesCount.textContent = wishes.length;
      if (wishes.length === 0) {
        wishesBox.innerHTML = `<p class="text-xs text-slate-400 py-2">Nessuna proposta inviata finora. I partecipanti vedono il box a fine quiz.</p>`;
      } else {
        wishesBox.innerHTML = wishes.map((w) => `
          <div class="p-2.5 rounded-2xl bg-tq-sage/55 border border-tq-pine/15 flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2 min-w-0">
              ${renderAvatarHTML(w.avatar, "w-6 h-6")}
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-tq-forest truncate">${escapeHtml(w.text)}</p>
                <p class="text-[11px] text-slate-500">proposta da <strong>${escapeHtml(w.name)}</strong></p>
              </div>
            </div>
          </div>
        `).join("");
      }
    }

    function regiaOpenLobby() {
      SoundFX.playPop();
      lastTickSec = null;
      writeLive({ phase: "lobby", questionIndex: 0, questionStartedAt: 0 });
    }

    function regiaLaunchQuestion(idx) {
      if (idx < 0 || idx >= roomState.questions.length) {
        regiaShowPodium();
        return;
      }
      lastTickSec = null;
      SoundFX.playQuestionStart();
      writeLive({ phase: "question", questionIndex: idx, questionStartedAt: adesso() });
    }

    function regiaRevealAnswer() {
      lastTickSec = null;
      SoundFX.playReveal();
      writeLive({ phase: "reveal" });
    }

    function regiaShowLeaderboard() {
      SoundFX.playLeaderboard();
      writeLive({ phase: "leaderboard" });
    }

    function regiaShowPodium() {
      SoundFX.playFanfare();
      writeLive({ phase: "podium" });
      fireConfetti(160);
    }

    function renderOrgControlsAndMonitor() {
      const badge = document.getElementById("org-phase-badge");
      const desc = document.getElementById("org-phase-desc");
      const controls = document.getElementById("org-controls-bar");
      const monitor = document.getElementById("org-live-monitor");
      if (!monitor) return;

      const sorted = getSortedLeaderboard();
      const totalP = sorted.length;
      const totalQ = roomState.questions.length;

      if (roomState.config.playMode === "free") {
        badge.textContent = "RITMO LIBERO";
        desc.textContent = `${totalP} soci collegati • Ognuno avanza in autonomia`;
        controls.innerHTML = `
          <button data-clic="setPlayMode('synced'); regiaShowPodium();" class="px-5 py-3 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">
            🏆 Invia Podio Finale a tutti
          </button>
        `;
        const completed = sorted.filter((p) => p.freeDone || p.answeredCount >= totalQ).length;
        const pct = totalP > 0 ? Math.round((completed / totalP) * 100) : 0;
        monitor.innerHTML = `
          <div class="p-4 rounded-2xl bg-tq-sage/60 border border-tq-pine/20 space-y-2">
            <div class="flex items-center justify-between text-xs sm:text-sm font-bold text-tq-forest">
              <span>Avanzamento soci (completato tutte le ${totalQ} domande)</span>
              <span>${completed} / ${totalP} (${pct}%)</span>
            </div>
            <div class="w-full h-2.5 bg-white rounded-full overflow-hidden border border-cardborder">
              <div class="h-full bg-tq-pine rounded-full transition-all duration-300" style="width:${pct}%"></div>
            </div>
          </div>
        `;
        return;
      }

      const { phase, questionIndex } = roomState.live;
      const q = roomState.questions[questionIndex];

      if (phase === "lobby") {
        badge.textContent = "1. LOBBY APERTA";
        desc.textContent = `${totalP} soci collegati e pronti`;
        controls.innerHTML = `
          <button data-clic="regiaLaunchQuestion(0)" class="px-5 py-3 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">
            2. Lancia Domanda 1 ▶️
          </button>
          <button data-clic="switchOrgTab('share')" class="px-4 py-3 rounded-xl bg-tq-sage hover:bg-cardborder text-tq-forest font-display font-bold text-xs sm:text-sm transition">
            📱 Condividi QR Code
          </button>
        `;
        monitor.innerHTML = totalP === 0
          ? `<p class="text-sm text-slate-500 py-1">Condividi il link o il QR Code con i soci nella scheda <strong>Condividi & QR Code</strong> per iniziare.</p>`
          : `<div class="space-y-2">
               <p class="text-xs font-display font-bold uppercase tracking-wider text-slate-500">Soci in Lobby (${totalP})</p>
               <div class="flex flex-wrap gap-2">
                 ${sorted.map((p) => `
                   <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stonebg border border-cardborder text-xs font-bold text-tq-ink">
                     ${renderAvatarHTML(p.avatar, "w-5 h-5")}<span>${escapeHtml(p.name)}</span>
                   </span>
                 `).join("")}
               </div>
             </div>`;
        return;
      }

      if ((phase === "question" || phase === "reveal") && q) {
        const dist = computeQuestionDistribution(questionIndex);
        const isReveal = phase === "reveal";
        const isLast = questionIndex >= totalQ - 1;
        const ansPct = totalP > 0 ? Math.min(100, Math.round((dist.total / totalP) * 100)) : 0;

        badge.textContent = isReveal ? `3. SOLUZIONE ${questionIndex + 1}/${totalQ}` : `2. DOMANDA ${questionIndex + 1}/${totalQ}`;
        desc.textContent = `Hanno risposto: ${dist.total} / ${totalP} soci`;

        if (!isReveal) {
          controls.innerHTML = `
            <button data-clic="regiaRevealAnswer()" class="px-5 py-3 rounded-xl bg-tq-forest hover:bg-tq-pine text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">
              3. Chiudi e Mostra Soluzione ✅
            </button>
            <button data-clic="regiaOpenLobby()" class="px-3.5 py-3 rounded-xl bg-stonebg hover:bg-cardborder text-slate-700 font-bold text-xs transition">
              1. Apri Lobby
            </button>
          `;
        } else {
          controls.innerHTML = `
            <button data-clic="regiaShowLeaderboard()" class="px-4 py-3 rounded-xl bg-tq-sage hover:bg-cardborder text-tq-forest font-display font-bold text-xs sm:text-sm transition">
              4. Mostra Classifica 📊
            </button>
            ${
              isLast
                ? `<button data-clic="regiaShowPodium()" class="px-5 py-3 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">🏆 Podio Finale</button>`
                : `<button data-clic="regiaLaunchQuestion(${questionIndex + 1})" class="px-5 py-3 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">▶️ Domanda ${questionIndex + 2}</button>`
            }
          `;
        }

        monitor.innerHTML = `
          <div class="space-y-4">
            <div class="p-3.5 rounded-2xl bg-stonebg border border-cardborder space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs sm:text-sm font-extrabold text-tq-forest">
                  🗳️ Hanno risposto: <span class="text-tq-amber">${dist.total} / ${totalP}</span> soci (${ansPct}%)
                </span>
                ${!isReveal ? `
                  <span class="px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-tq-amber font-display font-black text-sm">
                    ⏱️ <span id="org-timer-sec">${roomState.config.questionTime}</span>s
                  </span>
                ` : `<span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">Soluzione inviata ai cellulari</span>`}
              </div>
              <div class="w-full h-2.5 bg-white rounded-full overflow-hidden border border-cardborder">
                <div class="h-full bg-tq-amber rounded-full transition-all duration-300" style="width:${ansPct}%"></div>
              </div>
            </div>

            <div>
              <span class="inline-block px-2.5 py-0.5 rounded-lg bg-tq-sage text-tq-forest text-xs font-bold mb-1.5">${escapeHtml(q.category || "Tre Quinti")}</span>
              <p class="text-base sm:text-lg font-extrabold text-tq-ink leading-snug">${escapeHtml(q.text)}</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${q.options.map((opt, idx) => {
                const isRight = idx === q.correctIndex;
                return `
                  <div class="p-3 rounded-2xl border ${isRight && isReveal ? "bg-emerald-50 border-emerald-400" : "bg-stonebg/80 border-cardborder"}">
                    <div class="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold mb-1.5">
                      <span class="truncate ${isRight && isReveal ? "text-emerald-900" : "text-tq-ink"}">
                        <strong class="mr-1">${OPTION_LETTERS[idx]}.</strong>${escapeHtml(opt)} ${isRight && isReveal ? "✅" : ""}
                      </span>
                      <span class="shrink-0 font-display font-black ${isRight && isReveal ? "text-emerald-700" : "text-slate-600"}">
                        ${dist.counts[idx]} (${dist.pcts[idx]}%)
                      </span>
                    </div>
                    <div class="w-full h-2 bg-white rounded-full overflow-hidden border border-cardborder">
                      <div class="h-full rounded-full transition-all duration-300 ${isRight && isReveal ? "bg-emerald-500" : "bg-tq-pine"}" style="width:${dist.pcts[idx]}%"></div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            ${q.note ? `
              <div class="p-3.5 rounded-2xl bg-tq-sage/65 border border-tq-pine/20 text-xs text-slate-700">
                <strong class="text-tq-forest">🌿 Lo sapevi? (Nota Tre Quinti):</strong> ${escapeHtml(q.note)}
              </div>` : ""}
          </div>
        `;
        return;
      }

      if (phase === "leaderboard") {
        const isLast = questionIndex >= totalQ - 1;
        badge.textContent = "4. CLASSIFICA LIVE";
        desc.textContent = `Dopo la domanda ${questionIndex + 1} di ${totalQ}`;
        controls.innerHTML = isLast
          ? `<button data-clic="regiaShowPodium()" class="px-5 py-3 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">🏆 Podio Finale</button>`
          : `<button data-clic="regiaLaunchQuestion(${questionIndex + 1})" class="px-5 py-3 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-extrabold uppercase text-xs sm:text-sm shadow-md transition">▶️ Domanda ${questionIndex + 2}</button>`;
        monitor.innerHTML = `<p class="text-sm text-slate-600">I cellulari dei soci mostrano ora la <strong>Top 5</strong> e la propria posizione. Commenta la classifica qui sotto prima di lanciare la prossima domanda!</p>`;
        return;
      }

      if (phase === "podium") {
        badge.textContent = "🏆 PODIO FINALE";
        desc.textContent = "Quiz concluso! Podio e coriandoli sui cellulari";
        controls.innerHTML = `
          <button data-clic="openSocialCardModal('organizer')" class="px-4 py-2.5 rounded-xl bg-tq-forest hover:bg-tq-pine text-white font-display font-extrabold text-xs sm:text-sm shadow-sm transition">
            📸 Immagine Podio Social
          </button>
          <button data-clic="fireConfetti(160)" class="px-4 py-2.5 rounded-xl bg-tq-amber hover:bg-tq-amberHover text-white font-display font-bold text-xs sm:text-sm transition">
            🎉 Coriandoli
          </button>
          <button data-clic="regiaOpenLobby()" class="px-4 py-2.5 rounded-xl bg-stonebg hover:bg-cardborder text-tq-ink font-bold text-xs sm:text-sm transition">
            ↺ Torna in Lobby
          </button>
        `;
        const top3 = sorted.slice(0, 3);
        monitor.innerHTML = top3.length === 0
          ? `<p class="text-sm text-slate-500">Nessun partecipante in classifica.</p>`
          : `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              ${top3.map((p, i) => `
                <div class="p-4 rounded-2xl border ${i === 0 ? "bg-amber-50 border-amber-300" : "bg-stonebg border-cardborder"} flex items-center gap-3">
                  <span class="text-2xl">${i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"}</span>
                  ${renderAvatarHTML(p.avatar, "w-9 h-9")}
                  <div class="min-w-0">
                    <p class="font-extrabold text-sm text-tq-ink truncate">${escapeHtml(p.name)}</p>
                    <p class="text-xs font-bold text-tq-forest">${p.score} pt • ${p.correctCount}/${totalQ} esatte</p>
                  </div>
                </div>
              `).join("")}
            </div>`;
      }
    }

    function renderOrgLeaderboardTable() {
      const list = getSortedLeaderboard();
      const countEl = document.getElementById("org-kpi-count");
      const tbody = document.getElementById("org-leaderboard-tbody");
      if (countEl) countEl.textContent = list.length;
      if (!tbody) return;

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400 text-sm">Nessun partecipante connesso.</td></tr>`;
        return;
      }

      const isSynced = roomState.config.playMode === "synced";
      const curQ = roomState.live.questionIndex;
      const inQuestion = isSynced && (roomState.live.phase === "question" || roomState.live.phase === "reveal");

      tbody.innerHTML = list.map((p, idx) => {
        const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
        let statusHtml = "";
        if (inQuestion) {
          const hasAns = Boolean(getPlayerAnswer(p.id, curQ));
          statusHtml = hasAns
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">Ha risposto</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-amber-50 text-tq-amber border border-amber-200 text-[11px] font-bold">In attesa</span>`;
        } else if (!isSynced) {
          statusHtml = p.freeDone || p.answeredCount >= roomState.questions.length
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">Completato</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-stonebg text-slate-600 text-[11px] font-bold">${p.answeredCount}/${roomState.questions.length}</span>`;
        } else {
          statusHtml = `<span class="px-2 py-0.5 rounded-full bg-tq-sage text-tq-forest text-[11px] font-bold">Connesso</span>`;
        }

        return `
          <tr class="hover:bg-stonebg/60 transition">
            <td class="py-3 px-4 font-display font-black text-sm">${medal}</td>
            <td class="py-3 px-4">
              <div class="flex items-center gap-2">
                ${renderAvatarHTML(p.avatar, "w-7 h-7")}
                <span class="font-bold text-tq-ink">${escapeHtml(p.name)}</span>
              </div>
            </td>
            <td class="py-3 px-4 text-center">${statusHtml}</td>
            <td class="py-3 px-4 text-center font-bold text-emerald-700">${p.correctCount}/${roomState.questions.length}</td>
            <td class="py-3 px-4 text-right font-display font-black text-tq-forest">${p.score} pt</td>
          </tr>
        `;
      }).join("");
    }

    function exportResultsCSV() {
      const list = getSortedLeaderboard();
      if (list.length === 0) {
        showToast("Nessun risultato da esportare.", "error");
        return;
      }
      const awards = computeSpecialAwards();
      const rows = [["Posizione", "Partecipante", "Punteggio", "Risposte Corrette", "Risposte Date", "Riconoscimento", "Meta Desiderata 2027"]];
      list.forEach((p, idx) => {
        const aw = awards.byPlayerId[p.id];
        const wish = roomState.wishes2027 && roomState.wishes2027[p.id] ? roomState.wishes2027[p.id].text : "";
        rows.push([
          idx + 1,
          `"${String(p.name || "").replace(/"/g, '""')}"`,
          p.score,
          p.correctCount,
          p.answeredCount,
          `"${String(aw ? aw.title : "").replace(/"/g, '""')}"`,
          `"${String(wish).replace(/"/g, '""')}"`
        ]);
      });
      const csv = "\uFEFF" + rows.map((r) => r.join(";")).join("\n");
      downloadTextFile(csv, "classifica_tre_quinti_quiz_2026.csv", "text/csv;charset=utf-8;");
      showToast("Risultati esportati in CSV!", "success");
    }

    function confirmResetMatch() {
      openConfirmModal(
        "Nuova Partita / Reset",
        "Questa azione eliminerà tutti i soci connessi e i punteggi della partita attuale, riaprendo la Lobby da zero.",
        () => {
          resetRoomMatchAtomic();
          showToast("Partita azzerata! Nuova Lobby pronta.", "success");
        },
        true
      );
    }

    function saveEventSettings() {
      const title = document.getElementById("cfg-event-title").value.trim() || DEFAULT_EVENT_TITLE;
      const secs = Math.min(120, Math.max(10, parseInt(document.getElementById("cfg-question-time").value, 10) || DEFAULT_QUESTION_TIME));
      writeConfig({ eventTitle: title, questionTime: secs });
      showToast("Impostazioni salvate!", "success");
    }

    function renderManageQuestionsList() {
      const listEl = document.getElementById("manage-questions-list");
      const countEl = document.getElementById("manage-q-count");
      if (!listEl) return;
      countEl.textContent = `${roomState.questions.length} domande`;

      listEl.innerHTML = roomState.questions.map((q, idx) => `
        <div class="p-3.5 rounded-2xl bg-stonebg/80 border border-cardborder hover:border-tq-pine/40 transition">
          <div class="flex items-start justify-between gap-2.5">
            <div class="space-y-1.5 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2 py-0.5 rounded-md bg-tq-forest text-white text-[11px] font-bold">#${idx + 1}</span>
                <span class="px-2 py-0.5 rounded-md bg-tq-sage text-tq-forest text-[11px] font-bold">${escapeHtml(q.category || "Tre Quinti")}</span>
              </div>
              <p class="text-sm font-bold text-tq-ink leading-snug">${escapeHtml(q.text)}</p>
              <div class="flex flex-wrap gap-1.5">
                ${q.options.map((opt, oIdx) => `
                  <span class="text-[11px] px-2 py-0.5 rounded-lg ${
                    oIdx === q.correctIndex
                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold"
                      : "bg-white border border-cardborder text-slate-600"
                  }">
                    ${OPTION_LETTERS[oIdx]}: ${escapeHtml(opt)}
                  </span>
                `).join("")}
              </div>
              ${q.note ? `<p class="text-[11px] text-slate-600 italic">🌿 ${escapeHtml(q.note)}</p>` : ""}
            </div>
            <div class="flex flex-col sm:flex-row gap-1 shrink-0">
              <button data-clic="moveQuestion(${idx}, -1)" ${idx === 0 ? "disabled" : ""} class="p-1.5 rounded-lg bg-white border border-cardborder hover:bg-tq-sage disabled:opacity-30 text-xs" title="Sposta su">⬆️</button>
              <button data-clic="moveQuestion(${idx}, 1)" ${idx === roomState.questions.length - 1 ? "disabled" : ""} class="p-1.5 rounded-lg bg-white border border-cardborder hover:bg-tq-sage disabled:opacity-30 text-xs" title="Sposta giù">⬇️</button>
              <button data-clic="editQuestion(${idx})" class="p-1.5 rounded-lg bg-white border border-cardborder hover:bg-amber-50 text-xs" title="Modifica">✏️</button>
              <button data-clic="confirmDeleteQuestion(${idx})" class="p-1.5 rounded-lg bg-white border border-cardborder hover:bg-red-50 text-xs" title="Elimina">🗑️</button>
            </div>
          </div>
        </div>
      `).join("");
    }

    document.getElementById("question-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const editIdx = parseInt(document.getElementById("q-edit-index").value, 10);
      const category = document.getElementById("q-cat-input").value.trim() || "Tre Quinti";
      const text = document.getElementById("q-text-input").value.trim();
      const options = [0, 1, 2, 3].map((i) => document.getElementById(`q-opt-${i}`).value.trim());
      const correctIndex = parseInt(document.getElementById("q-correct-input").value, 10);
      const note = document.getElementById("q-note-input").value.trim();

      if (!text || options.some((o) => !o)) {
        showToast("Compila domanda e tutte e 4 le opzioni.", "error");
        return;
      }

      const updated = JSON.parse(JSON.stringify(roomState.questions));
      if (editIdx >= 0 && editIdx < updated.length) {
        updated[editIdx] = { ...updated[editIdx], category, text, options, correctIndex, note };
        showToast("Domanda aggiornata!", "success");
      } else {
        updated.push({ id: "q_" + adesso(), category, text, options, correctIndex, note });
        showToast("Domanda aggiunta!", "success");
      }
      writeQuestions(updated);
      resetQuestionForm();
    });

    function editQuestion(idx) {
      const q = roomState.questions[idx];
      if (!q) return;
      document.getElementById("q-edit-index").value = idx;
      document.getElementById("q-form-title").textContent = `✏️ Modifica Domanda #${idx + 1}`;
      document.getElementById("q-cat-input").value = q.category || "";
      document.getElementById("q-text-input").value = q.text;
      q.options.forEach((o, i) => (document.getElementById(`q-opt-${i}`).value = o));
      document.getElementById("q-correct-input").value = q.correctIndex;
      document.getElementById("q-note-input").value = q.note || "";
      document.getElementById("q-cancel-edit-btn").classList.remove("hidden");
      document.getElementById("q-text-input").focus();
    }

    function resetQuestionForm() {
      document.getElementById("q-edit-index").value = "-1";
      document.getElementById("q-form-title").textContent = "➕ Nuova Domanda";
      document.getElementById("question-form").reset();
      document.getElementById("q-cancel-edit-btn").classList.add("hidden");
    }

    function moveQuestion(idx, dir) {
      const target = idx + dir;
      if (target < 0 || target >= roomState.questions.length) return;
      const arr = JSON.parse(JSON.stringify(roomState.questions));
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      writeQuestions(arr);
    }

    function confirmDeleteQuestion(idx) {
      if (roomState.questions.length <= 1) {
        showToast("Deve rimanere almeno una domanda.", "error");
        return;
      }
      openConfirmModal("Elimina Domanda", `Vuoi eliminare la domanda #${idx + 1}?`, () => {
        writeQuestions(roomState.questions.filter((_, i) => i !== idx));
        resetQuestionForm();
        showToast("Domanda eliminata.", "success");
      });
    }

    function exportQuestionsJSON() {
      const payload = {
        eventTitle: roomState.config.eventTitle,
        questionTime: roomState.config.questionTime,
        questions: roomState.questions
      };
      downloadTextFile(JSON.stringify(payload, null, 2), "domande_tre_quinti_2026.json", "application/json");
      showToast("Domande esportate in JSON!", "success");
    }

    function importQuestionsJSON(ev) {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const list = Array.isArray(parsed) ? parsed : parsed.questions;
          if (!Array.isArray(list) || list.length === 0) throw new Error("Invalid");
          const sanitized = list.map((q, i) => ({
            id: q.id || `imp_${adesso()}_${i}`,
            category: String(q.category || "Tre Quinti"),
            text: String(q.text || "").trim(),
            options: Array.isArray(q.options) && q.options.length === 4 ? q.options.map(String) : ["A", "B", "C", "D"],
            correctIndex: Math.min(3, Math.max(0, parseInt(q.correctIndex, 10) || 0)),
            note: String(q.note || "")
          }));
          writeQuestions(sanitized);
          if (parsed.eventTitle) writeConfig({ eventTitle: String(parsed.eventTitle) });
          if (parsed.questionTime) writeConfig({ questionTime: Number(parsed.questionTime) || DEFAULT_QUESTION_TIME });
          showToast(`Importate ${sanitized.length} domande!`, "success");
        } catch (err) {
          showToast("File JSON non valido.", "error");
        }
        ev.target.value = "";
      };
      reader.readAsText(file);
    }

    function confirmResetDefaultQuestions() {
      openConfirmModal("Ripristina Domande Predefinite", "Vuoi ripristinare le 10 domande ufficiali di Tre Quinti Trekking?", () => {
        writeQuestions(JSON.parse(JSON.stringify(DEFAULT_QUESTIONS)));
        resetQuestionForm();
        showToast("10 domande Tre Quinti ripristinate!", "success");
      });
    }

    /* =========================================================================
       6. TIMER FLUIDO SINCRONIZZATO SU questionStartedAt
       ========================================================================= */

    function startGlobalTimerTicker() {
      if (uiTimerInterval) clearInterval(uiTimerInterval);
      uiTimerInterval = setInterval(() => {
        const limit = roomState.config.questionTime || DEFAULT_QUESTION_TIME;

        if (currentView === "organizer" && roomState.config.playMode === "synced" && roomState.live.phase === "question") {
          const rem = Math.max(0, limit - (adesso() - roomState.live.questionStartedAt) / 1000);
          const ceilRem = Math.ceil(rem);
          const secEl = document.getElementById("org-timer-sec");
          if (secEl) secEl.textContent = ceilRem;
          if (ceilRem <= 5 && ceilRem >= 1 && ceilRem !== lastTickSec) {
            lastTickSec = ceilRem;
            SoundFX.playTick(ceilRem);
          }
          if (rem <= 0) {
            regiaRevealAnswer();
          }
        }

        if (currentView === "player" && !document.getElementById("player-quiz").classList.contains("hidden")) {
          const isFree = roomState.config.playMode === "free";
          const me = localPlayer.id ? roomState.players[localPlayer.id] : null;
          const curIdx = isFree ? localPlayer.freeQuestionIndex : roomState.live.questionIndex;
          const alreadyAnswered = me ? Boolean(getPlayerAnswer(me.id, curIdx)) : false;

          if (isFree || roomState.live.phase === "question") {
            const rem = getRemainingSecondsForPlayer();
            const ceilRem = Math.ceil(rem);
            const secEl = document.getElementById("p-timer-sec");
            const barEl = document.getElementById("p-timer-bar");
            const pillEl = document.getElementById("p-timer-pill");
            if (secEl) secEl.textContent = ceilRem;
            if (!alreadyAnswered && ceilRem <= 5 && ceilRem >= 1 && ceilRem !== lastTickSec) {
              lastTickSec = ceilRem;
              SoundFX.playTick(ceilRem);
            }
            if (barEl) {
              barEl.style.width = `${(rem / limit) * 100}%`;
              barEl.className = rem <= 5
                ? "h-full bg-tq-err transition-all duration-200 rounded-full"
                : "h-full bg-tq-pine transition-all duration-200 rounded-full";
            }
            if (pillEl) {
              pillEl.className = rem <= 5
                ? "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-300 text-tq-err text-xs font-extrabold shrink-0"
                : "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-tq-amber text-xs font-extrabold shrink-0";
            }
          }
        }
      }, 200);
    }

    /* =========================================================================
       7. QR CODE, CONDIVISIONE TELEGRAM/WHATSAPP, MODALI & CORIANDOLI
       ========================================================================= */

    function getCleanParticipantUrl() {
      // Con la password della serata nel frammento (#accesso=...), chi inquadra il QR entra senza scriverla.
      // Il frammento non arriva al server. La password c'è se questo dispositivo è entrato scrivendola.
      let url;
      try {
        url = new URL(window.location.href);
        url.searchParams.delete("admin");
        url.searchParams.delete("mode");
        url.hash = "";
      } catch (e) {
        return window.location.origin + window.location.pathname;
      }
      let password = "";
      try {
        password = localStorage.getItem("tq_quiz_accesso") || "";
      } catch (e) {}
      return url.toString() + (password ? "#accesso=" + encodeURIComponent(password) : "");
    }

    function renderQRCode() {
      const box = document.getElementById("share-qr-box");
      if (!box) return;
      const url = getCleanParticipantUrl();
      if (lastQRRenderedUrl === url && box.childElementCount > 0) return;

      box.innerHTML = "";
      if (typeof QRCode !== "undefined") {
        try {
          new QRCode(box, {
            text: url,
            width: 200,
            height: 200,
            colorDark: "#730B2D",
            colorLight: "#FFFFFF",
            correctLevel: QRCode.CorrectLevel.M
          });
          lastQRRenderedUrl = url;
          return;
        } catch (e) {}
      }
      box.innerHTML = `<p class="text-xs font-bold text-tq-forest p-4">Usa il link qui sotto per condividere il quiz.</p>`;
    }

    function copyShareLink() {
      const inp = document.getElementById("share-link-input");
      const url = getCleanParticipantUrl();
      if (inp) {
        inp.value = url;
        inp.select();
        inp.setSelectionRange(0, 99999);
      }
      try {
        document.execCommand("copy");
        showToast("Link copiato negli appunti!", "success");
      } catch (e) {
        showToast("Seleziona e copia il link dal riquadro.", "info");
      }
    }

    function shareOnTelegram() {
      const url = encodeURIComponent(getCleanParticipantUrl());
      const text = encodeURIComponent(`🥾 Partecipa live al ${roomState.config.eventTitle || DEFAULT_EVENT_TITLE}! Clicca qui per entrare nel quiz:`);
      window.open(`https://t.me/share/url?url=${url}&text=${text}`, "_blank", "noopener,noreferrer");
    }

    function shareOnWhatsApp() {
      const text = encodeURIComponent(`🥾 Partecipa live al ${roomState.config.eventTitle || DEFAULT_EVENT_TITLE}! Entra qui: ${getCleanParticipantUrl()}`);
      window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
    }

    function downloadTextFile(content, filename, mimeType) {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    let generatedCardDataUrl = "";
    let generatedCardBlob = null;
    let cachedSocialLogoImg = null;
    let cachedSocialAvatarMap = new Map();

    function drawRoundedRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }

    function truncateCanvasText(ctx, text, maxWidth) {
      const str = String(text || "");
      if (ctx.measureText(str).width <= maxWidth) return str;
      let out = str;
      while (out.length > 1 && ctx.measureText(out + "…").width > maxWidth) {
        out = out.slice(0, -1);
      }
      return out + "…";
    }

    function wrapCanvasLines(ctx, text, maxWidth, maxLines = 2) {
      const words = String(text || "").trim().split(/\s+/);
      if (words.length === 0) return [""];
      const lines = [];
      let current = words[0];

      for (let i = 1; i < words.length; i++) {
        const test = current + " " + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          lines.push(current);
          if (lines.length === maxLines - 1) {
            current = words.slice(i).join(" ");
            break;
          }
          current = words[i];
        }
      }
      lines.push(current);
      return lines;
    }

    function loadSameOriginLogo() {
      return new Promise((resolve) => {
        const img = new Image();
        const timer = setTimeout(() => resolve(null), 1200);
        img.onload = () => {
          clearTimeout(timer);
          resolve(img);
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = "/img/logo-completo.png";
      });
    }

    function drawTreQuintiLogoInCard(ctx, centerX, topY, boxW, boxH, localLogoImg) {
      const bx = centerX - boxW / 2;
      drawRoundedRect(ctx, bx, topY, boxW, boxH, 34);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.stroke();

      if (localLogoImg && localLogoImg.naturalWidth > 0) {
        const padX = 28;
        const padY = 18;
        const availW = boxW - padX * 2;
        const availH = boxH - padY * 2;
        const ratio = Math.min(availW / localLogoImg.naturalWidth, availH / localLogoImg.naturalHeight);
        const dw = localLogoImg.naturalWidth * ratio;
        const dh = localLogoImg.naturalHeight * ratio;
        ctx.drawImage(localLogoImg, centerX - dw / 2, topY + (boxH - dh) / 2, dw, dh);
        return;
      }

      const brandRed = "#730B2D";
      ctx.save();
      const s = 1.65;
      const ox = centerX - 110 * s;
      const oy = topY + 14;
      ctx.translate(ox, oy);
      ctx.scale(s, s);

      ctx.fillStyle = brandRed;
      ctx.beginPath();
      ctx.moveTo(8, 78);
      ctx.lineTo(18, 63);
      ctx.lineTo(29, 59);
      ctx.lineTo(41, 55);
      ctx.lineTo(45, 45);
      ctx.lineTo(54, 33);
      ctx.lineTo(63, 31);
      ctx.lineTo(72, 43);
      ctx.lineTo(76, 58);
      ctx.lineTo(74, 79);
      ctx.lineTo(54, 74);
      ctx.lineTo(39, 79);
      ctx.lineTo(30, 77);
      ctx.lineTo(36, 68);
      ctx.lineTo(25, 69);
      ctx.lineTo(17, 78);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(71, 47);
      ctx.lineTo(86, 29);
      ctx.lineTo(111, 6);
      ctx.lineTo(118, 17);
      ctx.lineTo(149, 51);
      ctx.lineTo(166, 31);
      ctx.lineTo(176, 37);
      ctx.lineTo(180, 50);
      ctx.lineTo(190, 62);
      ctx.lineTo(204, 71);
      ctx.lineTo(212, 77);
      ctx.lineTo(205, 79);
      ctx.lineTo(187, 73);
      ctx.lineTo(171, 56);
      ctx.lineTo(167, 64);
      ctx.lineTo(186, 82);
      ctx.lineTo(182, 84);
      ctx.lineTo(156, 67);
      ctx.lineTo(153, 71);
      ctx.lineTo(168, 78);
      ctx.lineTo(164, 80);
      ctx.lineTo(132, 65);
      ctx.lineTo(128, 59);
      ctx.lineTo(140, 56);
      ctx.lineTo(112, 23);
      ctx.lineTo(103, 27);
      ctx.lineTo(108, 37);
      ctx.lineTo(115, 32);
      ctx.lineTo(114, 52);
      ctx.lineTo(123, 66);
      ctx.lineTo(145, 79);
      ctx.lineTo(138, 82);
      ctx.lineTo(119, 82);
      ctx.lineTo(105, 74);
      ctx.lineTo(90, 77);
      ctx.lineTo(82, 66);
      ctx.lineTo(67, 56);
      ctx.closePath();
      ctx.fill();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 17.5px 'Barlow Semi Condensed', system-ui, sans-serif";
      ctx.fillText("TRE QUINTI", 110, 96);

      ctx.fillRect(36, 104, 148, 3.2);

      ctx.font = "800 16.5px 'Barlow Semi Condensed', system-ui, sans-serif";
      ctx.fillText("TREKKING TEAM", 110, 118);
      ctx.restore();
    }

    function drawAvatarOnCanvas(ctx, avatarVal, cx, cy, radius, avatarImagesMap) {
      const img = avatarImagesMap && avatarImagesMap.get(avatarVal);
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();
      } else {
        ctx.font = `${Math.round(radius * 1.15)}px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(avatarVal || "🥾", cx, cy + 4);
      }
    }

    function renderSocialCardCanvas(mode, localLogoImg, avatarImagesMap) {
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      const sorted = getSortedLeaderboard();
      const totalQ = roomState.questions.length;
      const me = mode === "player" && localPlayer.id ? sorted.find((p) => p.id === localPlayer.id) : null;
      const myRank = me ? sorted.findIndex((p) => p.id === me.id) + 1 : 0;
      const awards = computeSpecialAwards();
      const myAward = me ? awards.byPlayerId[me.id] : null;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#730B2D");
      bgGrad.addColorStop(0.55, "#54081E");
      bgGrad.addColorStop(1, "#350412");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(150, 27, 62, 0.32)";
      ctx.beginPath();
      ctx.moveTo(0, 560);
      ctx.lineTo(220, 310);
      ctx.lineTo(440, 480);
      ctx.lineTo(690, 260);
      ctx.lineTo(920, 440);
      ctx.lineTo(1080, 330);
      ctx.lineTo(1080, 680);
      ctx.lineTo(0, 680);
      ctx.closePath();
      ctx.fill();

      const dots = [
        [105, 165, 6, "#F59E0B"], [215, 225, 4, "#F9EEF1"], [885, 175, 6, "#F59E0B"],
        [970, 255, 5, "#F9EEF1"], [140, 390, 4, "#F59E0B"], [930, 410, 4, "#F9EEF1"]
      ];
      dots.forEach(([x, y, r, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      drawTreQuintiLogoInCard(ctx, W / 2, 150, 450, 225, localLogoImg);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FCD34D";
      ctx.font = "800 25px 'Barlow Semi Condensed', system-ui, sans-serif";
      ctx.fillText("CENA SOCIALE DI FINE ANNO", W / 2, 426);

      ctx.fillStyle = "#FFFFFF";
      const rawTitle = (roomState.config.eventTitle || DEFAULT_EVENT_TITLE).trim().toUpperCase();
      let titleFontSize = 40;
      ctx.font = `900 ${titleFontSize}px 'Barlow Semi Condensed', system-ui, sans-serif`;

      let titleLines = [rawTitle];
      const brandSuffix = "TRE QUINTI TREKKING TEAM";
      if (rawTitle.endsWith(" - " + brandSuffix)) {
        const prefix = rawTitle.slice(0, rawTitle.length - (" - " + brandSuffix).length).trim();
        titleLines = prefix ? [prefix, brandSuffix] : [brandSuffix];
      } else if (rawTitle.includes(brandSuffix)) {
        const idx = rawTitle.indexOf(brandSuffix);
        const before = rawTitle.slice(0, idx).replace(/[-\s]+$/, "").trim();
        const after = rawTitle.slice(idx + brandSuffix.length).replace(/^[-\s]+/, "").trim();
        titleLines = [before, brandSuffix, after].filter(Boolean);
      } else if (ctx.measureText(rawTitle).width > 940) {
        if (rawTitle.includes(" - ")) {
          const splitIdx = rawTitle.indexOf(" - ");
          titleLines = [rawTitle.slice(0, splitIdx).trim(), rawTitle.slice(splitIdx + 3).trim()];
        } else {
          titleLines = wrapCanvasLines(ctx, rawTitle, 940, 2);
        }
      }
      while (titleFontSize > 24 && titleLines.some((line) => ctx.measureText(line).width > 940)) {
        titleFontSize -= 2;
        ctx.font = `900 ${titleFontSize}px 'Barlow Semi Condensed', system-ui, sans-serif`;
      }

      if (titleLines.length === 1) {
        ctx.fillText(titleLines[0], W / 2, 492);
      } else {
        const lineGap = Math.round(titleFontSize * 1.24);
        const startY = 492 - ((titleLines.length - 1) * lineGap) / 2;
        titleLines.forEach((line, i) => {
          ctx.fillText(line, W / 2, startY + i * lineGap);
        });
      }

      if (mode === "player") {
        const cardX = 84;
        const cardY = 605;
        const cardW = W - cardX * 2;
        const cardH = 980;

        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 44);
        ctx.fillStyle = "rgba(255, 255, 255, 0.97)";
        ctx.fill();

        const pAvatar = me ? (me.avatar || "🥾") : (localPlayer.avatar || "🥾");
        const pName = me ? me.name : (localPlayer.name || "Escursionista");
        const pScore = me ? me.score : computePlayerStats(localPlayer.id || "").score;
        const pCorrect = me ? me.correctCount : computePlayerStats(localPlayer.id || "").correctCount;
        const rankLabel = myRank > 0 ? `#${myRank} su ${sorted.length}` : "Completato";

        let badgeText = myAward
          ? `${myAward.icon} ${myAward.title.toUpperCase()}`
          : "TRE QUINTI TREKKING";
        let badgeBg = "#F9EEF1";
        let badgeColor = "#730B2D";
        let badgeBorder = "#E2CDD3";
        if (myRank === 1) {
          badgeText = "🥇 1° POSTO IN CLASSIFICA";
          badgeBg = "#FEF3C7";
          badgeColor = "#92400E";
          badgeBorder = "#F59E0B";
        } else if (myRank === 2) {
          badgeText = "🥈 2° POSTO IN CLASSIFICA";
          badgeBg = "#F1F5F9";
          badgeColor = "#334155";
          badgeBorder = "#94A3B8";
        } else if (myRank === 3) {
          badgeText = "🥉 3° POSTO IN CLASSIFICA";
          badgeBg = "#FFEDD5";
          badgeColor = "#9A3412";
          badgeBorder = "#FB923C";
        } else if (myAward) {
          badgeBg = "#FEF3C7";
          badgeColor = "#92400E";
          badgeBorder = "#F59E0B";
        }

        ctx.font = "800 22px 'Barlow Semi Condensed', system-ui, sans-serif";
        const pillW = Math.min(cardW - 80, Math.max(360, ctx.measureText(badgeText).width + 64));
        const pillH = 56;
        const pillX = W / 2 - pillW / 2;
        const pillY = cardY + 64;
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fillStyle = badgeBg;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = badgeBorder;
        ctx.stroke();

        ctx.fillStyle = badgeColor;
        ctx.fillText(badgeText, W / 2, pillY + pillH / 2 + 1);

        const avRadius = 112;
        const avCenterY = cardY + 265;
        ctx.beginPath();
        ctx.arc(W / 2, avCenterY, avRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#F9EEF1";
        ctx.fill();
        drawAvatarOnCanvas(ctx, pAvatar, W / 2, avCenterY, avRadius - 3, avatarImagesMap);
        ctx.beginPath();
        ctx.arc(W / 2, avCenterY, avRadius, 0, Math.PI * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#730B2D";
        ctx.stroke();

        ctx.fillStyle = "#231117";
        ctx.font = "900 54px 'Barlow Semi Condensed', system-ui, sans-serif";
        ctx.fillText(truncateCanvasText(ctx, pName, cardW - 72), W / 2, cardY + 455);

        ctx.fillStyle = "#730B2D";
        ctx.font = "700 24px Barlow, system-ui, sans-serif";
        const subHeaderText = myRank <= 3 && myAward
          ? `${myAward.icon} ${myAward.title.toUpperCase()}`
          : "IL MIO RISULTATO";
        ctx.fillText(subHeaderText, W / 2, cardY + 508);

        const statGap = 20;
        const statW = (cardW - 72 - statGap * 2) / 3;
        const statH = 215;
        const statY = cardY + 555;
        const stats = [
          { label: "POSIZIONE", value: rankLabel, color: "#730B2D", bg: "#FAF7F8", border: "#E9DCE0" },
          { label: "CORRETTE", value: `${pCorrect}/${totalQ}`, color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
          { label: "PUNTEGGIO", value: `${pScore}`, color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" }
        ];

        stats.forEach((st, i) => {
          const sx = cardX + 36 + i * (statW + statGap);
          drawRoundedRect(ctx, sx, statY, statW, statH, 26);
          ctx.fillStyle = st.bg;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = st.border;
          ctx.stroke();

          ctx.fillStyle = "#64748B";
          ctx.font = "800 18px 'Barlow Semi Condensed', system-ui, sans-serif";
          ctx.fillText(st.label, sx + statW / 2, statY + 54);

          ctx.fillStyle = st.color;
          ctx.font = "900 42px 'Barlow Semi Condensed', system-ui, sans-serif";
          ctx.fillText(truncateCanvasText(ctx, st.value, statW - 20), sx + statW / 2, statY + 132);
        });

        const customPhrase = (selectedStoryCaption || "").trim() || STORY_CAPTION_PRESETS[0];
        drawRoundedRect(ctx, cardX + 36, cardY + 812, cardW - 72, 118, 24);
        ctx.fillStyle = "#F9EEF1";
        ctx.fill();

        ctx.fillStyle = "#730B2D";
        ctx.font = "700 24px Barlow, system-ui, sans-serif";
        const msgLines = wrapCanvasLines(ctx, customPhrase, cardW - 120, 2);
        if (msgLines.length === 1) {
          ctx.fillText(msgLines[0], W / 2, cardY + 871);
        } else {
          ctx.fillText(msgLines[0], W / 2, cardY + 852);
          ctx.fillText(msgLines[1], W / 2, cardY + 888);
        }
      } else {
        const cardX = 84;
        const cardY = 605;
        const cardW = W - cardX * 2;
        const cardH = 980;

        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 44);
        ctx.fillStyle = "rgba(255, 255, 255, 0.97)";
        ctx.fill();

        ctx.fillStyle = "#730B2D";
        ctx.font = "900 32px 'Barlow Semi Condensed', system-ui, sans-serif";
        ctx.fillText("🏆 PODIO UFFICIALE DELLA SERATA", W / 2, cardY + 64);

        const top3 = sorted.slice(0, 3);
        const podiumRows = [
          { idx: 0, medal: "🥇", label: "1° POSTO", bg: "#FEF3C7", border: "#F59E0B", accent: "#92400E" },
          { idx: 1, medal: "🥈", label: "2° POSTO", bg: "#F8FAFC", border: "#CBD5E1", accent: "#334155" },
          { idx: 2, medal: "🥉", label: "3° POSTO", bg: "#FFF7ED", border: "#FDBA74", accent: "#9A3412" }
        ];

        podiumRows.forEach((row, rIdx) => {
          const p = top3[row.idx];
          const ry = cardY + 118 + rIdx * 156;
          const rx = cardX + 36;
          const rw = cardW - 72;
          const rh = 136;

          drawRoundedRect(ctx, rx, ry, rw, rh, 26);
          ctx.fillStyle = p ? row.bg : "#FAF7F8";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = p ? row.border : "#E9DCE0";
          ctx.stroke();

          ctx.textAlign = "left";
          ctx.font = "54px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
          ctx.fillText(row.medal, rx + 26, ry + rh / 2 + 3);

          if (p) {
            drawAvatarOnCanvas(ctx, p.avatar, rx + 116, ry + rh / 2, 28, avatarImagesMap);

            ctx.textAlign = "left";
            ctx.fillStyle = "#231117";
            ctx.font = "800 30px 'Barlow Semi Condensed', system-ui, sans-serif";
            ctx.fillText(truncateCanvasText(ctx, p.name, 410), rx + 158, ry + 50);

            ctx.fillStyle = row.accent;
            ctx.font = "700 20px Barlow, system-ui, sans-serif";
            ctx.fillText(`${row.label} • ${p.correctCount}/${totalQ} risposte esatte`, rx + 158, ry + 92);

            ctx.textAlign = "right";
            ctx.fillStyle = "#730B2D";
            ctx.font = "900 34px 'Barlow Semi Condensed', system-ui, sans-serif";
            ctx.fillText(`${p.score} pt`, rx + rw - 26, ry + rh / 2 + 2);
          } else {
            ctx.fillStyle = "#94A3B8";
            ctx.font = "700 24px Barlow, system-ui, sans-serif";
            ctx.fillText(`${row.label} — In attesa`, rx + 105, ry + rh / 2 + 2);
          }
          ctx.textAlign = "center";
        });

        const runners = sorted.slice(3, 6);
        if (runners.length > 0) {
          ctx.fillStyle = "#64748B";
          ctx.font = "800 18px 'Barlow Semi Condensed', system-ui, sans-serif";
          ctx.fillText("INSEGUITORI IN CLASSIFICA", W / 2, cardY + 614);

          runners.forEach((p, idx) => {
            const yPos = cardY + 654 + idx * 78;
            drawRoundedRect(ctx, cardX + 36, yPos - 28, cardW - 72, 62, 18);
            ctx.fillStyle = "#FAF7F8";
            ctx.fill();

            ctx.textAlign = "left";
            ctx.fillStyle = "#730B2D";
            ctx.font = "800 22px 'Barlow Semi Condensed', system-ui, sans-serif";
            ctx.fillText(`#${idx + 4}`, cardX + 58, yPos + 3);

            drawAvatarOnCanvas(ctx, p.avatar, cardX + 132, yPos + 3, 21, avatarImagesMap);

            ctx.textAlign = "left";
            ctx.fillStyle = "#231117";
            ctx.font = "700 24px Barlow, system-ui, sans-serif";
            ctx.fillText(truncateCanvasText(ctx, p.name, 480), cardX + 165, yPos + 3);

            ctx.textAlign = "right";
            ctx.fillStyle = "#730B2D";
            ctx.font = "800 24px 'Barlow Semi Condensed', system-ui, sans-serif";
            ctx.fillText(`${p.score} pt`, cardX + cardW - 58, yPos + 3);
            ctx.textAlign = "center";
          });
        }
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 32px 'Barlow Semi Condensed', system-ui, sans-serif";
      ctx.fillText("TRE QUINTI TREKKING TEAM", W / 2, 1665);

      ctx.fillStyle = "#FCD34D";
      ctx.font = "700 25px Barlow, system-ui, sans-serif";
      ctx.fillText("Ci vediamo presto sui nostri sentieri", W / 2, 1712);

      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.font = "600 21px Barlow, system-ui, sans-serif";
      ctx.fillText("www.trequintitrekking.it • Lucca", W / 2, 1756);

      generatedCardDataUrl = canvas.toDataURL("image/png");
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          generatedCardBlob = blob;
        }, "image/png");
      }
      return generatedCardDataUrl;
    }

    function renderStoryCaptionControls() {
      const box = document.getElementById("story-caption-presets");
      if (!box) return;
      box.innerHTML = STORY_CAPTION_PRESETS.map((phrase) => {
        const active = selectedStoryCaption === phrase;
        return `<button
          type="button"
          data-clic="selectStoryCaptionPreset(${JSON.stringify(phrase).replace(/"/g, "&quot;")})"
          class="px-2.5 py-1 rounded-xl text-[11px] font-bold transition active:scale-95 ${
            active
              ? "bg-tq-forest text-white shadow-sm"
              : "bg-white border border-cardborder text-tq-ink hover:border-tq-pine/50"
          }"
        >${escapeHtml(phrase)}</button>`;
      }).join("");
    }

    function selectStoryCaptionPreset(phrase) {
      selectedStoryCaption = phrase;
      const inp = document.getElementById("story-custom-caption-input");
      if (inp) inp.value = "";
      SoundFX.playPop();
      renderStoryCaptionControls();
      refreshSocialCardPreview();
    }

    function onCustomStoryCaptionInput(val) {
      const clean = String(val || "").trim();
      selectedStoryCaption = clean || STORY_CAPTION_PRESETS[0];
      renderStoryCaptionControls();
      refreshSocialCardPreview();
    }

    function refreshSocialCardPreview() {
      const imgEl = document.getElementById("social-card-preview");
      if (!imgEl) return;
      imgEl.src = renderSocialCardCanvas(currentSocialModalMode, cachedSocialLogoImg, cachedSocialAvatarMap);
    }

    window.selectStoryCaptionPreset = selectStoryCaptionPreset;
    window.onCustomStoryCaptionInput = onCustomStoryCaptionInput;

    async function openSocialCardModal(mode = "player") {
      try {
        await Promise.all([
          document.fonts.load('700 30px "Barlow Semi Condensed"'),
          document.fonts.load("600 24px Barlow"),
          document.fonts.load("500 24px Barlow"),
        ]);
      } catch (e) {}
      SoundFX.playPop();
      currentSocialModalMode = mode;
      const modal = document.getElementById("share-card-modal");
      const imgEl = document.getElementById("social-card-preview");
      const nativeBtn = document.getElementById("btn-native-share-card");
      const captionWrap = document.getElementById("story-caption-controls");

      if (captionWrap) {
        captionWrap.classList.toggle("hidden", mode !== "player");
        if (mode === "player") renderStoryCaptionControls();
      }

      const sorted = getSortedLeaderboard();
      const avatarsToLoad = new Set();
      if (localPlayer.avatar) avatarsToLoad.add(localPlayer.avatar);
      sorted.slice(0, 6).forEach((p) => {
        if (p && p.avatar) avatarsToLoad.add(p.avatar);
      });

      const avatarImagesMap = new Map();
      const [localLogoImg] = await Promise.all([
        loadSameOriginLogo(),
        ...Array.from(avatarsToLoad).map(async (av) => {
          const img = await loadAvatarImageForCanvas(av);
          if (img) avatarImagesMap.set(av, img);
        })
      ]);

      cachedSocialLogoImg = localLogoImg;
      cachedSocialAvatarMap = avatarImagesMap;

      const dataUrl = renderSocialCardCanvas(mode, localLogoImg, avatarImagesMap);
      imgEl.src = dataUrl;

      if (nativeBtn) {
        const canShareFiles = Boolean(navigator.share && navigator.canShare);
        nativeBtn.classList.toggle("hidden", !canShareFiles);
      }

      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }

    function closeSocialCardModal() {
      const modal = document.getElementById("share-card-modal");
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }

    async function shareSocialCardNative() {
      try {
        if (!generatedCardBlob && generatedCardDataUrl) {
          const res = await fetch(generatedCardDataUrl);
          generatedCardBlob = await res.blob();
        }
        if (!generatedCardBlob) {
          downloadSocialCardPNG();
          return;
        }
        const file = new File([generatedCardBlob], "story_tre_quinti_quiz.png", { type: "image/png" });
        const shareData = {
          files: [file],
          title: roomState.config.eventTitle || DEFAULT_EVENT_TITLE,
          text: "Ci vediamo presto sui nostri sentieri — Quiz Tre Quinti Trekking Team!"
        };
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share(shareData);
          showToast("Condivisione avviata!", "success");
        } else {
          downloadSocialCardPNG();
        }
      } catch (err) {
        if (err && err.name !== "AbortError") {
          downloadSocialCardPNG();
        }
      }
    }

    function downloadSocialCardPNG() {
      if (!generatedCardDataUrl) return;
      const a = document.createElement("a");
      a.href = generatedCardDataUrl;
      a.download = "story_tre_quinti_quiz.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("Story PNG scaricata! Pronta per Instagram o WhatsApp.", "success");
    }

    let pendingConfirmCallback = null;

    function openConfirmModal(title, message, onConfirm, requireDoubleConfirm = false) {
      pendingConfirmCallback = onConfirm;
      document.getElementById("confirm-title").textContent = title;
      document.getElementById("confirm-message").textContent = message;

      const wrap = document.getElementById("confirm-double-wrap");
      const chk = document.getElementById("confirm-double-check");
      const okBtn = document.getElementById("confirm-ok-btn");

      chk.checked = false;
      if (requireDoubleConfirm) {
        wrap.classList.remove("hidden");
        okBtn.disabled = true;
        chk.onchange = () => {
          okBtn.disabled = !chk.checked;
        };
      } else {
        wrap.classList.add("hidden");
        okBtn.disabled = false;
        chk.onchange = null;
      }

      const m = document.getElementById("confirm-modal");
      m.classList.remove("hidden");
      m.classList.add("flex");
    }

    function closeConfirmModal() {
      pendingConfirmCallback = null;
      const m = document.getElementById("confirm-modal");
      m.classList.add("hidden");
      m.classList.remove("flex");
    }

    document.getElementById("confirm-cancel-btn").addEventListener("click", closeConfirmModal);
    document.getElementById("confirm-ok-btn").addEventListener("click", () => {
      const fn = pendingConfirmCallback;
      closeConfirmModal();
      if (typeof fn === "function") fn();
    });

    function showToast(msg, type = "info") {
      const container = document.getElementById("toast-container");
      const toast = document.createElement("div");
      const styles = {
        success: "bg-emerald-700 text-white border-emerald-500",
        error: "bg-tq-err text-white border-red-400",
        info: "bg-tq-forest text-white border-tq-pine"
      };
      toast.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-lg text-xs sm:text-sm font-bold animate-pop ${styles[type] || styles.info}`;
      toast.textContent = msg;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(-6px)";
        toast.style.transition = "all 0.25s ease";
        setTimeout(() => toast.remove(), 260);
      }, 2800);
    }

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    let confettiPieces = [];
    let confettiRaf = null;

    function resizeConfetti() {
      const c = document.getElementById("confetti-canvas");
      if (!c) return;
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    }
    window.addEventListener("resize", resizeConfetti);

    function fireConfetti(count = 130) {
      resizeConfetti();
      const colors = ["#730B2D", "#8F1A3F", "#F59E0B", "#FCD34D", "#10B981", "#F9EEF1"];
      for (let i = 0; i < count; i++) {
        confettiPieces.push({
          x: Math.random() * window.innerWidth,
          y: -20 - Math.random() * window.innerHeight * 0.4,
          w: 7 + Math.random() * 8,
          h: 5 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 2.2 + Math.random() * 4.2,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
          color: colors[Math.floor(Math.random() * colors.length)],
          op: 1
        });
      }
      if (!confettiRaf) animateConfetti();
    }

    function animateConfetti() {
      const c = document.getElementById("confetti-canvas");
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      confettiPieces = confettiPieces.filter((p) => p.y < c.height + 30 && p.op > 0.02);
      confettiPieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.rot += p.vRot;
        if (p.y > c.height * 0.8) p.op -= 0.02;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.op);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (confettiPieces.length > 0) {
        confettiRaf = requestAnimationFrame(animateConfetti);
      } else {
        confettiRaf = null;
        ctx.clearRect(0, 0, c.width, c.height);
      }
    }

    let hasBootedApp = false;

    /* ----- CLIC SENZA SCRIPT IN PAGINA (change quiz-annuale) -----
       I pulsanti hanno data-clic="funzione(argomenti)" al posto di onclick, che la CSP bloccherebbe.
       Argomenti ammessi: numeri e stringhe tra apici o virgolette. */
    const AZIONI_CLIC = /\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\(((?:[^()"']|"(?:[^"\\]|\\.)*"|'[^']*')*)\)\s*;?/y;
    const ARGOMENTO_CLIC = /\s*(-?\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*"|'[^']*')\s*(?:,|$)/y;
    function argomentiClic(testo) {
      const out = [];
      ARGOMENTO_CLIC.lastIndex = 0;
      while (ARGOMENTO_CLIC.lastIndex < testo.length) {
        const m = ARGOMENTO_CLIC.exec(testo);
        if (!m) break;
        const t = m[1];
        if (t[0] === "'") out.push(t.slice(1, -1));
        else out.push(JSON.parse(t));
      }
      return out;
    }
    function eseguiClic(codice) {
      AZIONI_CLIC.lastIndex = 0;
      while (AZIONI_CLIC.lastIndex < codice.length) {
        const m = AZIONI_CLIC.exec(codice);
        if (!m) break;
        const nome = m[1];
        const fn = nome === "SoundFX.toggle" ? SoundFX.toggle : window[nome];
        if (typeof fn === "function") fn.apply(null, argomentiClic(m[2]));
        else console.warn("Azione sconosciuta:", nome);
      }
    }
    document.addEventListener("click", (ev) => {
      const el = ev.target && ev.target.closest ? ev.target.closest("[data-clic]") : null;
      if (!el || el.disabled) return;
      eseguiClic(el.getAttribute("data-clic") || "");
    });
    document.getElementById("story-custom-caption-input").addEventListener("input", (ev) => {
      onCustomStoryCaptionInput(ev.target.value);
    });
    document.getElementById("import-json-file").addEventListener("change", (ev) => {
      importQuestionsJSON(ev);
    });

    function bootApp() {
      if (hasBootedApp) return;
      hasBootedApp = true;
      // il link del QR porta la password nel frammento: già entrati, la si toglie dalla barra degli indirizzi
      if (/(^#|&)accesso=/.test(window.location.hash)) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      SoundFX.init();
      mountLogos();
      resizeConfetti();
      initSyncEngine();
      initRouting();
      startGlobalTimerTicker();
    }

    if (document.readyState === "loading") {
      window.addEventListener("DOMContentLoaded", bootApp);
    } else {
      bootApp();
    }
