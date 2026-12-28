/* LinguaLive — YouTube Livestream & Real-Time Browser Translation App */

(() => {
  'use strict';

  // Supported languages
  const LANGUAGES = [
    { code: 'en', name: 'English', speech: 'en-US' },
    { code: 'es', name: 'Spanish', speech: 'es-ES' },
    { code: 'fr', name: 'French', speech: 'fr-FR' },
    { code: 'de', name: 'German', speech: 'de-DE' },
    { code: 'vi', name: 'Vietnamese', speech: 'vi-VN' },
    { code: 'ja', name: 'Japanese', speech: 'ja-JP' },
    { code: 'ko', name: 'Korean', speech: 'ko-KR' },
    { code: 'zh-CN', name: 'Chinese (Simplified)', speech: 'zh-CN' },
    { code: 'zh-TW', name: 'Chinese (Traditional)', speech: 'zh-TW' },
    { code: 'pt', name: 'Portuguese', speech: 'pt-BR' },
    { code: 'it', name: 'Italian', speech: 'it-IT' },
    { code: 'ru', name: 'Russian', speech: 'ru-RU' },
    { code: 'ar', name: 'Arabic', speech: 'ar-SA', rtl: true },
    { code: 'he', name: 'Hebrew', speech: 'he-IL', rtl: true },
    { code: 'hi', name: 'Hindi', speech: 'hi-IN' },
    { code: 'th', name: 'Thai', speech: 'th-TH' },
    { code: 'id', name: 'Indonesian', speech: 'id-ID' },
    { code: 'ms', name: 'Malay', speech: 'ms-MY' },
    { code: 'nl', name: 'Dutch', speech: 'nl-NL' },
    { code: 'pl', name: 'Polish', speech: 'pl-PL' },
    { code: 'tr', name: 'Turkish', speech: 'tr-TR' },
    { code: 'sv', name: 'Swedish', speech: 'sv-SE' },
    { code: 'da', name: 'Danish', speech: 'da-DK' },
    { code: 'fi', name: 'Finnish', speech: 'fi-FI' },
    { code: 'no', name: 'Norwegian', speech: 'nb-NO' },
    { code: 'uk', name: 'Ukrainian', speech: 'uk-UA' },
    { code: 'cs', name: 'Czech', speech: 'cs-CZ' },
    { code: 'el', name: 'Greek', speech: 'el-GR' },
    { code: 'ro', name: 'Romanian', speech: 'ro-RO' },
    { code: 'hu', name: 'Hungarian', speech: 'hu-HU' },
    { code: 'fa', name: 'Persian', speech: 'fa-IR', rtl: true },
    { code: 'ur', name: 'Urdu', speech: 'ur-PK', rtl: true }
  ];

  const LANG_MAP = new Map(LANGUAGES.map((l) => [l.code, l]));

  // Built-in offline fallback phrasebook (normalized lowercase English keys)
  const OFFLINE_PHRASES = {
    'hello, how are you?': {
      es: 'Hola, ¿cómo estás?',
      fr: 'Bonjour, comment allez-vous ?',
      de: 'Hallo, wie geht es dir?',
      vi: 'Xin chào, bạn khỏe không?',
      ja: 'こんにちは、お元気ですか？',
      ko: '안녕하세요, 어떻게 지내세요?',
      'zh-CN': '你好，你怎么样？',
      pt: 'Olá, como você está?',
      it: 'Ciao, come stai?',
      ru: 'Привет, как дела?',
      ar: 'مرحباً، كيف حالك؟',
      hi: 'नमस्ते, आप कैसे हैं?'
    },
    'thank you very much': {
      es: 'Muchas gracias',
      fr: 'Merci beaucoup',
      de: 'Vielen Dank',
      vi: 'Cảm ơn bạn rất nhiều',
      ja: 'どうもありがとうございます',
      ko: '정말 감사합니다',
      'zh-CN': '非常感谢',
      pt: 'Muito obrigado',
      it: 'Grazie mille',
      ru: 'Большое спасибо',
      ar: 'شكراً جزيلاً',
      hi: 'बहुत-बहुत धन्यवाद'
    },
    'where is the nearest train station?': {
      es: '¿Dónde está la estación de tren más cercana?',
      fr: 'Où est la gare la plus proche ?',
      de: 'Wo ist der nächste Bahnhof?',
      vi: 'Ga tàu gần nhất ở đâu?',
      ja: '一番近い駅はどこですか？',
      ko: '가장 가까운 기차역이 어디에 있나요?',
      'zh-CN': '最近的火车站在哪里？',
      pt: 'Onde fica a estação de trem mais próxima?',
      it: 'Dov’è la stazione ferroviaria più vicina?',
      ru: 'Где ближайшая железнодорожная станция?',
      ar: 'أين أقرب محطة قطار؟'
    },
    'good morning!': {
      es: '¡Buenos días!',
      fr: 'Bonjour !',
      de: 'Guten Morgen!',
      vi: 'Chào buổi sáng!',
      ja: 'おはようございます！',
      ko: '좋은 아침이에요!',
      'zh-CN': '早上好！',
      pt: 'Bom dia!',
      it: 'Buongiorno!',
      ru: 'Доброе утро!',
      ar: 'صباح الخير!'
    },
    'can you help me, please?': {
      es: '¿Puedes ayudarme, por favor?',
      fr: 'Pouvez-vous m’aider, s’il vous plaît ?',
      de: 'Können Sie mir bitte helfen?',
      vi: 'Bạn có thể giúp tôi được không?',
      ja: '手伝っていただけますか？',
      ko: '도와주실 수 있나요?',
      'zh-CN': '请问你能帮我吗？',
      pt: 'Você pode me ajudar, por favor?',
      it: 'Puoi aiutarmi, per favore?',
      ru: 'Не могли бы вы мне помочь?',
      ar: 'هل يمكنك مساعدتي من فضلك؟'
    },
    'welcome everyone to the live stream, thanks for tuning in!': {
      es: '¡Bienvenidos todos a la transmisión en vivo, gracias por sintonizar!',
      fr: 'Bienvenue à tous sur le direct, merci de nous regarder !',
      de: 'Willkommen alle zum Livestream, danke fürs Einschalten!',
      vi: 'Chào mừng mọi người đến với buổi phát trực tiếp, cảm ơn đã theo dõi!',
      ja: 'ライブ配信へようこそ、ご視聴ありがとうございます！',
      ko: '라이브 스트림에 오신 것을 환영합니다, 시청해 주셔서 감사합니다!',
      'zh-CN': '欢迎大家来到直播间，感谢收看！',
      pt: 'Bem-vindos à transmissão ao vivo, obrigado por assistir!',
      it: 'Benvenuti tutti alla diretta, grazie per esservi collegati!',
      ru: 'Добро пожаловать на прямой эфир, спасибо за просмотр!',
      ar: 'مرحباً بالجميع في البث المباشر، شكراً للمتابعة!'
    }
  };

  const QUICK_CHIPS = [
    'Hello, how are you?',
    'Thank you very much',
    'Where is the nearest train station?',
    'Good morning!',
    'Can you help me, please?'
  ];

  // Storage keys
  const STORAGE = {
    theme: 'lingualive_theme',
    settings: 'lingualive_settings',
    history: 'lingualive_history',
    langs: 'lingualive_langs',
    lastYtUrl: 'lingualive_last_yt'
  };

  const defaultSettings = {
    engine: 'mymemory',
    libreUrl: 'https://libretranslate.com/translate',
    libreKey: '',
    whisperUrl: 'https://api.openai.com/v1/audio/transcriptions',
    whisperKey: '',
    whisperModel: 'whisper-1',
    chunkSeconds: 4,
    autoSpeak: false,
    debounceMs: 450
  };

  const state = {
    mode: 'youtube',
    sourceLang: 'auto',
    targetLang: 'es',
    detectedLang: null,
    lastSourceText: '',
    lastTranslatedText: '',
    settings: { ...defaultSettings, ...loadJson(STORAGE.settings, {}) },
    history: loadJson(STORAGE.history, []),
    drawerTab: 'recent',
    cache: new Map(),
    debounceTimer: null,
    activeController: null,
    requestSeq: 0,
    recognition: null,
    recordingTarget: null, // 'main' | 'speakerA' | 'speakerB' | 'youtube' | null
    // YouTube Live state
    ytVideoId: null,
    ytStartTime: Date.now(),
    ytTranscript: [], // { id, sec, original, translated, isFinal }
    ytLineEls: new Map(), // id -> { card, tr, orig, ts }
    ytBilingual: true,
    ytOverlayEnabled: true,
    ytAutoSpeak: false,
    ytInterimTimer: null,
    ytOverlayHideTimer: null,
    ytLastInterimTranslated: '',
    ytAutoScroll: true,
    // Tab audio capture state
    tabStream: null,
    audioCtx: null,
    meterRaf: null,
    recorder: null,
    chunkIntervalId: null,
    pcmProcessor: null,
    localWhisperPipe: null,
    localWhisperLoading: false,
    localWhisperBusy: false,
    // Backend live stream state
    backendAvailable: false,
    backendRunning: false,
    sseSource: null
  };

  const savedLangs = loadJson(STORAGE.langs, null);
  if (savedLangs && savedLangs.targetLang && LANG_MAP.has(savedLangs.targetLang)) {
    state.sourceLang = savedLangs.sourceLang || 'auto';
    state.targetLang = savedLangs.targetLang;
  }

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const el = {
    html: document.documentElement,
    connectionBadge: $('connectionBadge'),
    statusText: $('statusText'),
    tabYoutube: $('tabYoutube'),
    tabTranslate: $('tabTranslate'),
    tabConversation: $('tabConversation'),
    youtubeView: $('youtubeView'),
    translateView: $('translateView'),
    conversationView: $('conversationView'),
    sourceLang: $('sourceLang'),
    targetLang: $('targetLang'),
    swapBtn: $('swapBtn'),
    // YouTube Live
    ytForm: $('ytForm'),
    ytUrlInput: $('ytUrlInput'),
    ytPlaceholder: $('ytPlaceholder'),
    ytIframe: $('ytIframe'),
    subtitleOverlay: $('subtitleOverlay'),
    subTranslated: $('subTranslated'),
    subOriginal: $('subOriginal'),
    ytAutoTranslateBtn: $('ytAutoTranslateBtn'),
    ytAutoTranslateLabel: $('ytAutoTranslateLabel'),
    ytMicCaptureBtn: $('ytMicCaptureBtn'),
    ytMicCaptureLabel: $('ytMicCaptureLabel'),
    ytTabCaptureBtn: $('ytTabCaptureBtn'),
    ytTabCaptureLabel: $('ytTabCaptureLabel'),
    audioMeter: $('audioMeter'),
    audioMeterFill: $('audioMeterFill'),
    toggleBilingualBtn: $('toggleBilingualBtn'),
    toggleAutoSpeakYtBtn: $('toggleAutoSpeakYtBtn'),
    subSizeSelect: $('subSizeSelect'),
    toggleOverlayBtn: $('toggleOverlayBtn'),
    ytLiveStatusText: $('ytLiveStatusText'),
    ytManualInput: $('ytManualInput'),
    ytManualSendBtn: $('ytManualSendBtn'),
    ytSubFileInput: $('ytSubFileInput'),
    ytTranscriptCount: $('ytTranscriptCount'),
    ytTranscriptFeed: $('ytTranscriptFeed'),
    ytTranscriptEmpty: $('ytTranscriptEmpty'),
    ytDemoLineBtn: $('ytDemoLineBtn'),
    ytExportSrtBtn: $('ytExportSrtBtn'),
    ytExportTxtBtn: $('ytExportTxtBtn'),
    ytClearTranscriptBtn: $('ytClearTranscriptBtn'),
    // Text & Voice
    sourceLabel: $('sourceLabel'),
    targetLabel: $('targetLabel'),
    detectedPill: $('detectedPill'),
    sourceText: $('sourceText'),
    interimTranscript: $('interimTranscript'),
    targetText: $('targetText'),
    paneNotice: $('paneNotice'),
    loadingIndicator: $('loadingIndicator'),
    engineTag: $('engineTag'),
    charCount: $('charCount'),
    clearBtn: $('clearBtn'),
    micBtn: $('micBtn'),
    micLabel: $('micLabel'),
    speakSourceBtn: $('speakSourceBtn'),
    speakTargetBtn: $('speakTargetBtn'),
    copyBtn: $('copyBtn'),
    saveFavBtn: $('saveFavBtn'),
    translateNowBtn: $('translateNowBtn'),
    quickChips: $('quickChips'),
    // Conversation
    convFeed: $('convFeed'),
    convEmpty: $('convEmpty'),
    clearConvBtn: $('clearConvBtn'),
    speakerALangLabel: $('speakerALangLabel'),
    speakerBLangLabel: $('speakerBLangLabel'),
    speakerAInput: $('speakerAInput'),
    speakerASend: $('speakerASend'),
    speakerAMic: $('speakerAMic'),
    speakerBInput: $('speakerBInput'),
    speakerBSend: $('speakerBSend'),
    speakerBMic: $('speakerBMic'),
    // History drawer
    historyBtn: $('historyBtn'),
    historyCount: $('historyCount'),
    drawerBackdrop: $('drawerBackdrop'),
    historyDrawer: $('historyDrawer'),
    closeHistoryBtn: $('closeHistoryBtn'),
    tabRecent: $('tabRecent'),
    tabFavorites: $('tabFavorites'),
    historySearch: $('historySearch'),
    historyList: $('historyList'),
    clearHistoryBtn: $('clearHistoryBtn'),
    // Settings modal
    settingsBtn: $('settingsBtn'),
    settingsModal: $('settingsModal'),
    closeSettingsBtn: $('closeSettingsBtn'),
    saveSettingsBtn: $('saveSettingsBtn'),
    engineSelect: $('engineSelect'),
    libreUrlGroup: $('libreUrlGroup'),
    libreUrl: $('libreUrl'),
    libreKey: $('libreKey'),
    whisperUrl: $('whisperUrl'),
    whisperKey: $('whisperKey'),
    whisperModel: $('whisperModel'),
    chunkSeconds: $('chunkSeconds'),
    autoSpeakToggle: $('autoSpeakToggle'),
    debounceSelect: $('debounceSelect'),
    speechSupportInfo: $('speechSupportInfo'),
    // Theme & toast
    themeBtn: $('themeBtn'),
    toast: $('toast')
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2600);
  }

  function getLangName(code) {
    if (code === 'auto') return 'Auto-detect';
    const found = LANG_MAP.get(code) || LANG_MAP.get(code.split('-')[0]);
    return found ? found.name : code.toUpperCase();
  }

  function getSpeechCode(code) {
    if (code === 'auto') return navigator.language || 'en-US';
    const found = LANG_MAP.get(code) || LANG_MAP.get(code.split('-')[0]);
    return found ? found.speech : code;
  }

  function isRtl(code) {
    const base = code ? code.split('-')[0] : '';
    return Boolean(LANG_MAP.get(code)?.rtl || LANG_MAP.get(base)?.rtl);
  }

  function formatTimestamp(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function formatClockTime(timeMs) {
    const d = new Date(typeof timeMs === 'number' ? timeMs : Date.now());
    return d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  }

  function formatLineTimeLabel(sec, timeMs) {
    return `${formatClockTime(timeMs)} · ${formatTimestamp(sec)}`;
  }

  function formatSrtTime(totalSec) {
    const s = Math.max(0, totalSec);
    const hrs = String(Math.floor(s / 3600)).padStart(2, '0');
    const mins = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const secs = String(Math.floor(s % 60)).padStart(2, '0');
    const ms = String(Math.floor((s % 1) * 1000)).padStart(3, '0');
    return `${hrs}:${mins}:${secs},${ms}`;
  }

  // Theme & Language Init
  function initTheme() {
    const saved = localStorage.getItem(STORAGE.theme);
    el.html.setAttribute('data-theme', saved || 'dark');
  }

  function toggleTheme() {
    const current = el.html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    el.html.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE.theme, next);
  }

  function populateLanguageSelects() {
    el.sourceLang.innerHTML = '';
    el.targetLang.innerHTML = '';

    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = 'Auto-detect language';
    el.sourceLang.appendChild(autoOpt);

    for (const lang of LANGUAGES) {
      const sOpt = document.createElement('option');
      sOpt.value = lang.code;
      sOpt.textContent = lang.name;
      el.sourceLang.appendChild(sOpt);

      const tOpt = document.createElement('option');
      tOpt.value = lang.code;
      tOpt.textContent = lang.name;
      el.targetLang.appendChild(tOpt);
    }

    el.sourceLang.value = state.sourceLang;
    el.targetLang.value = state.targetLang;
    syncLanguageLabels();
  }

  function syncLanguageLabels() {
    const src = state.sourceLang;
    const tgt = state.targetLang;
    el.sourceLabel.textContent = getLangName(src);
    el.targetLabel.textContent = getLangName(tgt);

    const convSrc = src === 'auto' ? 'en' : src;
    el.speakerALangLabel.textContent = getLangName(convSrc);
    el.speakerBLangLabel.textContent = getLangName(tgt);

    el.sourceText.dir = isRtl(src) ? 'rtl' : 'ltr';
    el.targetText.dir = isRtl(tgt) ? 'rtl' : 'ltr';
    el.subTranslated.dir = isRtl(tgt) ? 'rtl' : 'ltr';
    el.subOriginal.dir = isRtl(src) ? 'rtl' : 'ltr';
    el.speakerAInput.dir = isRtl(convSrc) ? 'rtl' : 'ltr';
    el.speakerBInput.dir = isRtl(tgt) ? 'rtl' : 'ltr';

    saveJson(STORAGE.langs, { sourceLang: src, targetLang: tgt });
    syncBackendLangs();
  }

  function renderQuickChips() {
    el.quickChips.innerHTML = '';
    for (const phrase of QUICK_CHIPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phrase-chip';
      btn.textContent = phrase;
      btn.addEventListener('click', () => {
        el.sourceText.value = phrase;
        updateCharCount();
        performTranslation({ saveToHistory: true });
      });
      el.quickChips.appendChild(btn);
    }
  }

  function updateConnectionStatus() {
    const offlineMode = state.settings.engine === 'offline';
    const isOnline = navigator.onLine && !offlineMode;
    el.connectionBadge.classList.toggle('offline', !isOnline);
    el.statusText.textContent = offlineMode
      ? 'Offline mode'
      : navigator.onLine
      ? 'Live'
      : 'Offline';
  }

  // Translation service
  function lookupOffline(text, targetLang) {
    const key = text.trim().toLowerCase();
    const entry = OFFLINE_PHRASES[key];
    if (!entry) return null;
    const base = targetLang.split('-')[0];
    return entry[targetLang] || entry[base] || null;
  }

  async function translateText(text, sourceLang, targetLang, signal) {
    const trimmed = text.trim();
    if (!trimmed) return { text: '', detected: null, engine: null, notice: null };

    if (sourceLang !== 'auto' && sourceLang === targetLang) {
      return { text: trimmed, detected: sourceLang, engine: 'Direct', notice: null };
    }

    const engine = state.settings.engine;
    const cacheKey = `${engine}|${sourceLang}|${targetLang}|${trimmed}`;
    if (state.cache.has(cacheKey)) {
      return state.cache.get(cacheKey);
    }

    if (engine === 'offline') {
      const offlineHit = lookupOffline(trimmed, targetLang);
      if (offlineHit) {
        return { text: offlineHit, detected: 'en', engine: 'Offline', notice: null };
      }
      return {
        text: trimmed,
        detected: sourceLang === 'auto' ? null : sourceLang,
        engine: 'Offline',
        notice: 'Not in built-in offline phrasebook. Switch to MyMemory or LibreTranslate in Settings.'
      };
    }

    try {
      let result;
      if (engine === 'libretranslate') {
        result = await translateWithLibre(trimmed, sourceLang, targetLang, signal);
      } else {
        try {
          result = await translateWithGtx(trimmed, sourceLang, targetLang, signal);
        } catch (gtxErr) {
          if (gtxErr.name === 'AbortError') throw gtxErr;
          result = await translateWithMyMemory(trimmed, sourceLang, targetLang, signal);
        }
      }
      state.cache.set(cacheKey, result);
      return result;
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      const offlineHit = lookupOffline(trimmed, targetLang);
      if (offlineHit) {
        return {
          text: offlineHit,
          detected: 'en',
          engine: 'Offline fallback',
          notice: 'Network unavailable — showing built-in phrasebook translation.'
        };
      }
      throw err;
    }
  }

  async function translateWithGtx(text, sourceLang, targetLang, signal) {
    const src = sourceLang === 'auto' ? 'auto' : sourceLang;
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.searchParams.set('client', 'gtx');
    url.searchParams.set('sl', src);
    url.searchParams.set('tl', targetLang);
    url.searchParams.set('dt', 't');
    url.searchParams.set('q', text);

    const res = await fetch(url.toString(), { signal });
    if (!res.ok) throw new Error(`Translation service returned ${res.status}`);
    const data = await res.json();
    const segments = Array.isArray(data?.[0]) ? data[0] : [];
    const translated = segments
      .map((seg) => (Array.isArray(seg) && seg[0] ? seg[0] : ''))
      .join('')
      .trim();
    if (!translated) {
      throw new Error('Empty translation response');
    }
    const detected = sourceLang === 'auto' && typeof data?.[2] === 'string' ? data[2] : null;
    return { text: translated, detected, engine: 'Google Translate (Free)', notice: null };
  }

  async function translateWithMyMemory(text, sourceLang, targetLang, signal) {
    const src = sourceLang === 'auto' ? 'autodetect' : sourceLang;
    const url = new URL('https://api.mymemory.translated.net/get');
    url.searchParams.set('q', text);
    url.searchParams.set('langpair', `${src}|${targetLang}`);

    const res = await fetch(url.toString(), { signal });
    if (!res.ok) throw new Error(`Translation service returned ${res.status}`);
    const data = await res.json();
    const rawText = data?.responseData?.translatedText || '';
    const statusCode = Number(data?.responseStatus || 200);
    if (!rawText || statusCode !== 200 || rawText.toUpperCase().includes('MYMEMORY WARNING')) {
      throw new Error(data?.responseDetails || 'MyMemory quota exceeded');
    }

    const translated = decodeHtmlEntities(rawText);
    let detected = null;
    if (sourceLang === 'auto' && data.responseData.detectedLanguage) {
      detected = data.responseData.detectedLanguage;
    } else if (sourceLang === 'auto' && data.matches && data.matches[0]?.source) {
      detected = data.matches[0].source;
    }

    return { text: translated, detected, engine: 'MyMemory', notice: null };
  }

  async function translateWithLibre(text, sourceLang, targetLang, signal) {
    const endpoint = (state.settings.libreUrl || 'https://libretranslate.com/translate').trim();
    const payload = {
      q: text,
      source: sourceLang === 'auto' ? 'auto' : sourceLang.split('-')[0],
      target: targetLang.split('-')[0],
      format: 'text'
    };
    if (state.settings.libreKey) {
      payload.api_key = state.settings.libreKey.trim();
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal
    });
    if (!res.ok) throw new Error(`LibreTranslate returned ${res.status}`);
    const data = await res.json();
    return {
      text: data.translatedText || '',
      detected: data.detectedLanguage?.language || null,
      engine: 'LibreTranslate',
      notice: null
    };
  }

  function decodeHtmlEntities(str) {
    const txt = document.createElement('textarea');
    txt.innerHTML = str;
    return txt.value;
  }

  // ==============================
  // YOUTUBE LIVE STREAM TRANSLATOR
  // ==============================
  function extractYouTubeId(raw) {
    const input = (raw || '').trim();
    if (!input) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

    try {
      const url = new URL(input.startsWith('http') ? input : `https://${input}`);
      const host = url.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') {
        const id = url.pathname.slice(1).split('/')[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
        const v = url.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const parts = url.pathname.split('/').filter(Boolean);
        const markers = ['live', 'embed', 'shorts', 'v'];
        for (const m of markers) {
          const idx = parts.indexOf(m);
          if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
            return parts[idx + 1];
          }
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  function loadYouTubeStream(rawUrl) {
    const id = extractYouTubeId(rawUrl);
    if (!id) {
      showToast('Please paste a valid YouTube video or livestream URL.');
      return;
    }

    state.ytVideoId = id;
    state.ytStartTime = Date.now();
    const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`;
    el.ytIframe.src = embedUrl;
    el.ytIframe.hidden = false;
    el.ytPlaceholder.hidden = true;
    localStorage.setItem(STORAGE.lastYtUrl, rawUrl.trim());
    showToast('YouTube stream loaded');

    // Automatically start free local backend live translation when available
    if (state.backendAvailable) {
      startBackendStream(rawUrl.trim());
    } else {
      setYtStatus(
        `Loaded stream (${id}). Click <strong>Tab Audio</strong> (free in-browser Whisper, share tab audio) or <strong>Mic Listen</strong> (instant voice) to see live translated captions.`
      );
    }
  }

  function updateBackendBtnState(running) {
    state.backendRunning = running;
    el.ytAutoTranslateBtn.classList.toggle('active-live', running);
    el.ytAutoTranslateLabel.textContent = running ? 'Stop Stream Translate' : 'Auto-Translate Stream';
  }

  function initBackendEvents() {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.ok) return;
        state.backendAvailable = true;
        updateBackendBtnState(Boolean(data.running));
        if (data.message && data.state !== 'idle') {
          setYtStatus(data.message);
        }

        if (state.sseSource) state.sseSource.close();
        const es = new EventSource('/api/events');
        state.sseSource = es;

        es.addEventListener('status', (e) => {
          try {
            const payload = JSON.parse(e.data);
            const active =
              payload.state === 'extracting' ||
              payload.state === 'loading_model' ||
              payload.state === 'listening';
            updateBackendBtnState(active);
            if (payload.message) {
              setYtStatus(payload.message);
            }
          } catch {
            // Ignore parse error
          }
        });

        es.addEventListener('caption', (e) => {
          try {
            const cap = JSON.parse(e.data);
            const isFinal = cap.isFinal !== false;
            const liveKey = cap.id !== undefined ? `sse_${cap.id}` : undefined;
            updateSubtitleOverlay(cap.translated, cap.original, { isFinal });
            appendTranscriptLine({
              id: liveKey,
              original: cap.original,
              translated: cap.translated,
              sec: cap.sec,
              timeMs: cap.timeMs,
              isFinal
            });
            if (isFinal && state.ytAutoSpeak && cap.translated && !cap.translating) {
              speakText(cap.translated, state.targetLang);
            }
          } catch {
            // Ignore parse error
          }
        });

        es.addEventListener('error', (e) => {
          if (e.data) {
            try {
              const payload = JSON.parse(e.data);
              showToast(`Stream error: ${payload.message}`);
            } catch {
              // Ignore
            }
          }
        });
      })
      .catch(() => {
        state.backendAvailable = false;
      });
  }

  async function startBackendStream(url) {
    if (!state.backendAvailable) {
      setYtStatus(
        'This static GitHub Pages link has no backend server for auto-extracting YouTube streams. Click <strong>Mic Listen</strong> for instant free live translation right in your browser, or open the hosted Render/Hugging Face backend URL for automatic YouTube stream capture.'
      );
      showToast('Use Mic Listen here, or open the hosted backend link');
      return;
    }

    const streamUrl = (url || el.ytUrlInput.value || '').trim();
    if (!streamUrl) {
      showToast('Paste a YouTube livestream URL first.');
      return;
    }

    stopRecording();
    updateBackendBtnState(true);
    setYtStatus('Starting free local Whisper live translation…');

    try {
      const res = await fetch('/api/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: streamUrl,
          sourceLang: state.sourceLang,
          targetLang: state.targetLang,
          model: 'tiny'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        updateBackendBtnState(false);
        setYtStatus(`Could not start live translation: ${data.error || res.status}`);
        showToast(data.error || 'Failed to start stream translation');
      }
    } catch (err) {
      updateBackendBtnState(false);
      setYtStatus(`Backend unreachable (${err.message}). Make sure server.py is running.`);
    }
  }

  async function stopBackendStream() {
    try {
      await fetch('/api/stop', { method: 'POST' });
    } catch {
      // Ignore network error
    }
    updateBackendBtnState(false);
  }

  function syncBackendLangs() {
    if (!state.backendAvailable) return;
    fetch('/api/lang', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourceLang: state.sourceLang,
        targetLang: state.targetLang
      })
    }).catch(() => {});
  }

  function updateSubtitleOverlay(translated, original, { isFinal = true } = {}) {
    if (!state.ytOverlayEnabled || (!translated && !original)) {
      el.subtitleOverlay.hidden = true;
      return;
    }
    el.subTranslated.textContent = translated || '';
    el.subOriginal.textContent = state.ytBilingual ? original || '' : '';
    el.subOriginal.hidden = !state.ytBilingual || !original;
    el.subtitleOverlay.classList.toggle('is-partial', !isFinal);
    el.subtitleOverlay.hidden = false;

    clearTimeout(state.ytOverlayHideTimer);
    state.ytOverlayHideTimer = setTimeout(() => {
      el.subtitleOverlay.hidden = true;
    }, 14000);
  }

  function isFeedNearBottom() {
    const feed = el.ytTranscriptFeed;
    return feed.scrollHeight - feed.scrollTop - feed.clientHeight < 90;
  }

  function scrollTranscriptSmooth() {
    if (!state.ytAutoScroll) return;
    el.ytTranscriptFeed.scrollTo({
      top: el.ytTranscriptFeed.scrollHeight,
      behavior: 'smooth'
    });
  }

  function setYtStatus(htmlText) {
    el.ytLiveStatusText.innerHTML = htmlText;
  }

  function appendTranscriptLine({ id, original, translated, sec, timeMs, isFinal = true }) {
    const timestampSec = typeof sec === 'number' ? sec : (Date.now() - state.ytStartTime) / 1000;
    const lineTimeMs = typeof timeMs === 'number' ? timeMs : Date.now();
    const lineId = id || `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // Smooth in-place update when an existing partial caption refines or finalizes
    if (id && state.ytLineEls.has(id)) {
      const refs = state.ytLineEls.get(id);
      const existing = state.ytTranscript.find((item) => item.id === id);
      if (existing) {
        existing.original = original;
        existing.translated = translated;
        existing.sec = timestampSec;
        existing.timeMs = lineTimeMs;
        existing.isFinal = isFinal;
      }
      if (refs.ts) refs.ts.textContent = formatLineTimeLabel(timestampSec, lineTimeMs);
      refs.tr.textContent = translated;
      refs.tr.dir = isRtl(state.targetLang) ? 'rtl' : 'ltr';
      refs.orig.textContent = original;
      refs.orig.dir = isRtl(state.sourceLang) ? 'rtl' : 'ltr';
      refs.card.classList.toggle('is-partial', !isFinal);
      refs.card.classList.toggle('is-final', isFinal);
      if (refs.listenBtn) refs.listenBtn.onclick = () => speakText(translated, state.targetLang);
      if (refs.copyBtn) refs.copyBtn.onclick = () => copyToClipboard(translated);
      scrollTranscriptSmooth();
      return;
    }

    const entry = {
      id: lineId,
      sec: timestampSec,
      timeMs: lineTimeMs,
      original,
      translated,
      isFinal
    };
    state.ytTranscript.push(entry);
    el.ytTranscriptEmpty.hidden = true;
    const finalizedCount = state.ytTranscript.length;
    el.ytTranscriptCount.textContent = `${finalizedCount} line${finalizedCount === 1 ? '' : 's'}`;

    const card = document.createElement('div');
    card.className = `yt-line-card ${isFinal ? 'is-final' : 'is-partial'}`;

    const meta = document.createElement('div');
    meta.className = 'yt-line-meta';
    const ts = document.createElement('span');
    ts.textContent = formatLineTimeLabel(timestampSec, lineTimeMs);

    const actions = document.createElement('div');
    actions.className = 'yt-line-actions';
    const listenBtn = document.createElement('button');
    listenBtn.type = 'button';
    listenBtn.textContent = 'Listen';
    listenBtn.onclick = () => speakText(translated, state.targetLang);
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copy';
    copyBtn.onclick = () => copyToClipboard(translated);
    actions.append(listenBtn, copyBtn);
    meta.append(ts, actions);

    const tr = document.createElement('div');
    tr.className = 'yt-line-translated';
    tr.textContent = translated;
    tr.dir = isRtl(state.targetLang) ? 'rtl' : 'ltr';

    const orig = document.createElement('div');
    orig.className = 'yt-line-original';
    orig.textContent = original;
    orig.dir = isRtl(state.sourceLang) ? 'rtl' : 'ltr';

    card.append(meta, tr, orig);
    el.ytTranscriptFeed.appendChild(card);

    if (id) {
      state.ytLineEls.set(id, { card, tr, orig, ts, listenBtn, copyBtn });
    }
    scrollTranscriptSmooth();
  }

  async function processLiveCaption(rawText, { isFinal = true, sec, liveId = 'mic_interim' } = {}) {
    const cleaned = (rawText || '').trim();
    if (!cleaned) return;

    if (!isFinal) {
      // Keep the previous translated text visible while translating interim speech so it never flickers
      const initialText = state.ytLastInterimTranslated || cleaned;
      updateSubtitleOverlay(initialText, cleaned, { isFinal: false });
      appendTranscriptLine({ id: liveId, original: cleaned, translated: initialText, sec, isFinal: false });
      clearTimeout(state.ytInterimTimer);
      state.ytInterimTimer = setTimeout(async () => {
        try {
          const res = await translateText(cleaned, state.sourceLang, state.targetLang);
          state.ytLastInterimTranslated = res.text;
          updateSubtitleOverlay(res.text, cleaned, { isFinal: false });
          appendTranscriptLine({ id: liveId, original: cleaned, translated: res.text, sec, isFinal: false });
        } catch {
          // Keep showing previous smooth interim text
        }
      }, 220);
      return;
    }

    clearTimeout(state.ytInterimTimer);
    try {
      const res = await translateText(cleaned, state.sourceLang, state.targetLang);
      state.ytLastInterimTranslated = '';
      updateSubtitleOverlay(res.text, cleaned, { isFinal: true });
      appendTranscriptLine({ id: liveId, original: cleaned, translated: res.text, sec, isFinal: true });
      // Release interim key so the next utterance gets its own line card
      if (liveId && state.ytLineEls.has(liveId)) {
        const oldRefs = state.ytLineEls.get(liveId);
        state.ytLineEls.delete(liveId);
        const finalizedId = `${liveId}_${Date.now()}`;
        const existing = state.ytTranscript.find((item) => item.id === liveId);
        if (existing) existing.id = finalizedId;
        if (oldRefs) state.ytLineEls.set(finalizedId, oldRefs);
      }
      if (state.ytAutoSpeak && res.text) {
        speakText(res.text, state.targetLang);
      }
      addHistoryItem({
        sourceLang: state.sourceLang === 'auto' ? res.detected || 'auto' : state.sourceLang,
        targetLang: state.targetLang,
        sourceText: cleaned,
        translatedText: res.text
      });
    } catch (err) {
      updateSubtitleOverlay(cleaned, `Translation error: ${err.message}`, { isFinal: true });
    }
  }

  // Tab Audio Capture + Whisper Transcription (API endpoint OR free in-browser Whisper)
  function stopTabCapture() {
    clearInterval(state.chunkIntervalId);
    state.chunkIntervalId = null;

    if (state.pcmProcessor) {
      try {
        state.pcmProcessor.disconnect();
      } catch {
        // Ignore disconnect error
      }
      state.pcmProcessor.onaudioprocess = null;
      state.pcmProcessor = null;
    }

    if (state.recorder && state.recorder.state !== 'inactive') {
      try {
        state.recorder.stop();
      } catch {
        // Ignore stop error
      }
    }
    state.recorder = null;

    if (state.meterRaf) {
      cancelAnimationFrame(state.meterRaf);
      state.meterRaf = null;
    }

    if (state.audioCtx) {
      state.audioCtx.close().catch(() => {});
      state.audioCtx = null;
    }

    if (state.tabStream) {
      state.tabStream.getTracks().forEach((t) => t.stop());
      state.tabStream = null;
    }

    state.localWhisperBusy = false;
    el.ytTabCaptureBtn.classList.remove('active-live');
    el.ytTabCaptureLabel.textContent = 'Tab Audio';
    el.audioMeter.hidden = true;
    el.audioMeterFill.style.width = '0%';
  }

  async function loadLocalBrowserWhisper() {
    if (state.localWhisperPipe) return state.localWhisperPipe;
    if (state.localWhisperLoading) return null;
    state.localWhisperLoading = true;
    setYtStatus('Loading free in-browser Whisper model (~40 MB, cached once in your browser)…');
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3');
      if (mod.env) {
        mod.env.allowLocalModels = false;
      }
      const pipe = await mod.pipeline(
        'automatic-speech-recognition',
        'Xenova/whisper-tiny',
        { dtype: 'q8' }
      );
      state.localWhisperPipe = pipe;
      return pipe;
    } catch (err) {
      setYtStatus(
        `Could not load in-browser Whisper (${err.message}). Try <strong>Mic Listen</strong> or add a Whisper API key in Settings.`
      );
      showToast('In-browser Whisper failed to load');
      return null;
    } finally {
      state.localWhisperLoading = false;
    }
  }

  function resampleTo16k(input, inputRate) {
    if (inputRate === 16000) return input;
    const ratio = inputRate / 16000;
    const outLen = Math.round(input.length / ratio);
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = i * ratio;
      const low = Math.floor(idx);
      const high = Math.min(input.length - 1, low + 1);
      const frac = idx - low;
      out[i] = input[low] * (1 - frac) + input[high] * frac;
    }
    return out;
  }

  async function startLocalWhisperTabLoop(audioCtx, sourceNode) {
    const pipe = await loadLocalBrowserWhisper();
    if (!pipe || !state.tabStream) return;

    setYtStatus('Tab audio live! Transcribing & translating directly in your browser (free, no server)…');

    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    // Route through a silent gain node so audio processing runs without echoing tab audio
    const mute = audioCtx.createGain();
    mute.gain.value = 0;
    sourceNode.connect(processor);
    processor.connect(mute);
    mute.connect(audioCtx.destination);
    state.pcmProcessor = processor;

    let chunks = [];
    let totalSamples = 0;
    let silenceSec = 0;
    let speechActive = false;
    let lastEmitAt = performance.now();
    let utteranceSeq = 0;
    let lastPartial = '';
    const sampleRate = 16000;
    const silenceThreshold = 0.005;

    const flushAndTranscribe = async (samples, isFinal) => {
      if (state.localWhisperBusy || !state.tabStream || samples.length < sampleRate * 0.6) return;
      state.localWhisperBusy = true;
      const liveId = `tab_${utteranceSeq}`;
      try {
        const opts = { chunk_length_s: 30, stride_length_s: 5, task: 'transcribe' };
        if (state.sourceLang && state.sourceLang !== 'auto') {
          opts.language = state.sourceLang.split('-')[0];
        }
        const out = await pipe(samples, opts);
        const text = (out?.text || '').replace(/\s+/g, ' ').trim();
        if (!text || text.length < 2 || text === '[BLANK_AUDIO]' || text === '(inaudible)') return;
        if (!isFinal && text.toLowerCase() === lastPartial.toLowerCase()) return;
        lastPartial = isFinal ? '' : text;
        await processLiveCaption(text, { isFinal, liveId });
        if (isFinal) utteranceSeq += 1;
      } catch (err) {
        setYtStatus(`In-browser transcription error: ${err.message}`);
      } finally {
        state.localWhisperBusy = false;
        lastEmitAt = performance.now();
      }
    };

    processor.onaudioprocess = (event) => {
      if (!state.tabStream) return;
      const input = event.inputBuffer.getChannelData(0);
      const pcm = resampleTo16k(input, audioCtx.sampleRate);

      let sumSq = 0;
      for (let i = 0; i < pcm.length; i++) sumSq += pcm[i] * pcm[i];
      const rms = Math.sqrt(sumSq / pcm.length);
      const durSec = pcm.length / sampleRate;

      if (!speechActive) {
        if (rms >= silenceThreshold) {
          speechActive = true;
          silenceSec = 0;
          chunks = [pcm];
          totalSamples = pcm.length;
          lastEmitAt = performance.now();
        }
        return;
      }

      chunks.push(pcm);
      totalSamples += pcm.length;
      silenceSec = rms >= silenceThreshold ? 0 : silenceSec + durSec;

      const utteranceSec = totalSamples / sampleRate;
      const sinceEmit = (performance.now() - lastEmitAt) / 1000;
      const shouldFinalize = (silenceSec >= 0.75 && utteranceSec >= 0.8) || utteranceSec >= 6.0;
      const shouldPartial = !shouldFinalize && utteranceSec >= 1.2 && sinceEmit >= 1.8;

      if ((shouldFinalize || shouldPartial) && !state.localWhisperBusy) {
        const merged = new Float32Array(totalSamples);
        let offset = 0;
        for (const c of chunks) {
          merged.set(c, offset);
          offset += c.length;
        }
        if (shouldFinalize) {
          chunks = [];
          totalSamples = 0;
          speechActive = false;
          silenceSec = 0;
        }
        flushAndTranscribe(merged, shouldFinalize);
      }
    };
  }

  async function startTabCapture() {
    if (state.tabStream) {
      stopTabCapture();
      setYtStatus('Tab audio capture stopped.');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      showToast('Tab audio capture is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach((t) => t.stop());
        showToast('No audio track captured — make sure to check "Share tab audio".');
        setYtStatus('Tip: When picking the browser tab, toggle <strong>Share tab audio</strong> ON.');
        return;
      }

      state.tabStream = stream;
      el.ytTabCaptureBtn.classList.add('active-live');
      el.ytTabCaptureLabel.textContent = 'Stop Tab Audio';
      el.audioMeter.hidden = false;

      // Handle user clicking browser's "Stop sharing" button
      stream.getTracks().forEach((track) => {
        track.addEventListener('ended', () => stopTabCapture());
      });

      // Live audio level meter
      const audioOnlyStream = new MediaStream(audioTracks);
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      state.audioCtx = audioCtx;
      const source = audioCtx.createMediaStreamSource(audioOnlyStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const renderMeter = () => {
        if (!state.audioCtx) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const pct = Math.min(100, Math.round((sum / data.length / 128) * 100));
        el.audioMeterFill.style.width = `${pct}%`;
        state.meterRaf = requestAnimationFrame(renderMeter);
      };
      renderMeter();

      // If Whisper endpoint & key are configured, transcribe chunks via API;
      // otherwise run free in-browser Whisper directly with zero server or API key!
      const hasWhisper =
        state.settings.whisperUrl &&
        (state.settings.whisperKey || state.settings.whisperUrl.includes('localhost') || state.settings.whisperUrl.includes('127.0.0.1'));

      if (hasWhisper) {
        setYtStatus('Tab audio captured! Transcribing chunks live via Whisper endpoint…');
        startWhisperChunkLoop(audioOnlyStream);
      } else {
        startLocalWhisperTabLoop(audioCtx, source);
      }
    } catch (err) {
      if (err.name !== 'NotAllowedError') {
        showToast(`Capture error: ${err.message}`);
      }
    }
  }

  function startWhisperChunkLoop(audioStream) {
    if (!window.MediaRecorder) {
      setYtStatus('This browser cannot record tab audio for transcription. Try Chrome or Edge.');
      return;
    }

    const chunkMs = Math.max(2000, (Number(state.settings.chunkSeconds) || 4) * 1000);
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
    let recorder;
    try {
      recorder = new MediaRecorder(audioStream, { mimeType });
    } catch {
      recorder = new MediaRecorder(audioStream);
    }
    state.recorder = recorder;

    // One recorder emits consecutive slices, avoiding gaps and overlapping
    // recorders. Serialize requests so slow responses cannot reorder captions.
    let transcriptionQueue = Promise.resolve();
    recorder.ondataavailable = (event) => {
      if (!event.data || event.data.size < 1000 || !state.tabStream) return;
      const blob = event.data;
      transcriptionQueue = transcriptionQueue
        .then(() => transcribeWithWhisper(blob))
        .catch((err) => setYtStatus(`Whisper request failed: ${err.message}`));
    };
    recorder.onerror = () => setYtStatus('Tab audio recording stopped unexpectedly.');
    recorder.start(chunkMs);
  }

  async function transcribeWithWhisper(audioBlob) {
    const endpoint = state.settings.whisperUrl.trim();
    const form = new FormData();
    form.append('file', audioBlob, 'chunk.webm');
    form.append('model', (state.settings.whisperModel || 'whisper-1').trim());
    if (state.sourceLang !== 'auto') {
      form.append('language', state.sourceLang.split('-')[0]);
    }

    const headers = {};
    if (state.settings.whisperKey) {
      headers.Authorization = `Bearer ${state.settings.whisperKey.trim()}`;
    }

    try {
      const res = await fetch(endpoint, { method: 'POST', headers, body: form });
      if (!res.ok) {
        setYtStatus(`Whisper endpoint returned HTTP ${res.status}. Check Settings.`);
        return;
      }
      const data = await res.json();
      const text = (data.text || '').trim();
      if (text) {
        await processLiveCaption(text, { isFinal: true });
      }
    } catch (err) {
      setYtStatus(`Whisper request failed: ${err.message}`);
    }
  }

  // SRT / VTT / TXT Subtitle Importer
  function parseTimestampToSec(ts) {
    const cleaned = ts.trim().replace(',', '.');
    const parts = cleaned.split(':').map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  }

  async function importSubtitleFile(file) {
    const content = await file.text();
    const lines = content.split(/\r?\n/);
    const entries = [];
    let currentSec = null;
    let buffer = [];

    const flush = () => {
      const text = buffer.join(' ').replace(/<[^>]+>/g, '').trim();
      if (text) entries.push({ sec: currentSec ?? entries.length * 4, text });
      buffer = [];
      currentSec = null;
    };

    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line === 'WEBVTT') {
        if (buffer.length) flush();
        continue;
      }
      if (/^\d+$/.test(line)) continue;
      if (line.includes('-->')) {
        if (buffer.length) flush();
        currentSec = parseTimestampToSec(line.split('-->')[0]);
        continue;
      }
      buffer.push(line);
    }
    if (buffer.length) flush();

    if (entries.length === 0) {
      showToast('No caption lines found in that file.');
      return;
    }

    const capped = entries.slice(0, 60);
    setYtStatus(`Translating ${capped.length} imported caption lines…`);
    for (const item of capped) {
      await processLiveCaption(item.text, { isFinal: true, sec: item.sec });
    }
    setYtStatus(`Imported and translated ${capped.length} caption lines from ${file.name}.`);
    showToast(`Imported ${capped.length} captions`);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportTranscriptSrt() {
    if (state.ytTranscript.length === 0) {
      showToast('Transcript is empty.');
      return;
    }
    const blocks = state.ytTranscript.map((item, idx) => {
      const start = item.sec;
      const next = state.ytTranscript[idx + 1]?.sec ?? start + 4;
      const end = Math.max(start + 1.5, Math.min(next, start + 7));
      return `${idx + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${item.translated}`;
    });
    downloadFile('lingualive-subtitles.srt', blocks.join('\n\n'), 'text/plain;charset=utf-8');
    showToast('Exported .srt subtitles');
  }

  function exportTranscriptTxt() {
    if (state.ytTranscript.length === 0) {
      showToast('Transcript is empty.');
      return;
    }
    const text = state.ytTranscript
      .map((item) => `[${formatTimestamp(item.sec)}] ${item.translated}\n    (${item.original})`)
      .join('\n\n');
    downloadFile('lingualive-transcript.txt', text, 'text/plain;charset=utf-8');
    showToast('Exported .txt transcript');
  }

  // ==============================
  // TEXT & VOICE TRANSLATOR
  // ==============================
  function updateCharCount() {
    const len = el.sourceText.value.length;
    el.charCount.textContent = `${len} / 2000`;
    el.clearBtn.hidden = len === 0;
  }

  function setTargetButtonsEnabled(enabled) {
    el.speakTargetBtn.disabled = !enabled;
    el.copyBtn.disabled = !enabled;
    el.saveFavBtn.disabled = !enabled;
  }

  function updateFavButtonState() {
    const match = state.history.find(
      (item) =>
        item.sourceText === state.lastSourceText &&
        item.translatedText === state.lastTranslatedText &&
        item.targetLang === state.targetLang
    );
    el.saveFavBtn.classList.toggle('active-star', Boolean(match?.favorite));
  }

  function scheduleTranslation() {
    clearTimeout(state.debounceTimer);
    if (!el.sourceText.value.trim()) {
      clearOutput();
      return;
    }
    state.debounceTimer = setTimeout(() => {
      performTranslation({ saveToHistory: false });
    }, Number(state.settings.debounceMs) || 450);
  }

  function clearOutput() {
    if (state.activeController) {
      state.activeController.abort();
      state.activeController = null;
    }
    el.targetText.textContent = '';
    el.detectedPill.hidden = true;
    el.engineTag.hidden = true;
    el.paneNotice.hidden = true;
    el.loadingIndicator.hidden = true;
    state.detectedLang = null;
    state.lastSourceText = '';
    state.lastTranslatedText = '';
    setTargetButtonsEnabled(false);
    updateFavButtonState();
  }

  async function performTranslation({ saveToHistory = false, autoSpeak = false } = {}) {
    const text = el.sourceText.value.trim();
    if (!text) {
      clearOutput();
      return;
    }

    if (state.activeController) state.activeController.abort();
    const controller = new AbortController();
    state.activeController = controller;
    const seq = ++state.requestSeq;

    el.loadingIndicator.hidden = false;
    el.paneNotice.hidden = true;

    try {
      const result = await translateText(text, state.sourceLang, state.targetLang, controller.signal);
      if (seq !== state.requestSeq) return;

      el.targetText.textContent = result.text;
      el.targetText.dir = isRtl(state.targetLang) ? 'rtl' : 'ltr';

      if (result.detected && state.sourceLang === 'auto') {
        state.detectedLang = result.detected;
        el.detectedPill.textContent = `Detected: ${getLangName(result.detected)}`;
        el.detectedPill.hidden = false;
      } else {
        el.detectedPill.hidden = true;
      }

      if (result.engine) {
        el.engineTag.textContent = result.engine;
        el.engineTag.hidden = false;
      }

      if (result.notice) {
        el.paneNotice.textContent = result.notice;
        el.paneNotice.hidden = false;
      }

      state.lastSourceText = text;
      state.lastTranslatedText = result.text;
      setTargetButtonsEnabled(Boolean(result.text));
      updateFavButtonState();

      if (saveToHistory && result.text) {
        addHistoryItem({
          sourceLang: state.sourceLang === 'auto' ? result.detected || 'auto' : state.sourceLang,
          targetLang: state.targetLang,
          sourceText: text,
          translatedText: result.text
        });
      }

      if (autoSpeak && state.settings.autoSpeak && result.text) {
        speakText(result.text, state.targetLang, el.speakTargetBtn);
      }
    } catch (err) {
      if (err.name === 'AbortError' || seq !== state.requestSeq) return;
      el.paneNotice.textContent = `Could not translate right now (${err.message}).`;
      el.paneNotice.hidden = false;
    } finally {
      if (seq === state.requestSeq) el.loadingIndicator.hidden = true;
    }
  }

  // History & Favorites
  function addHistoryItem({ sourceLang, targetLang, sourceText, translatedText, favorite = false }) {
    const existing = state.history.find(
      (i) =>
        i.sourceText === sourceText &&
        i.translatedText === translatedText &&
        i.targetLang === targetLang
    );
    if (existing) {
      existing.timestamp = Date.now();
      if (favorite) existing.favorite = true;
    } else {
      state.history.unshift({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        sourceLang,
        targetLang,
        sourceText,
        translatedText,
        favorite,
        timestamp: Date.now()
      });
    }
    state.history = state.history.slice(0, 80);
    saveJson(STORAGE.history, state.history);
    updateHistoryBadge();
    renderHistoryList();
    updateFavButtonState();
  }

  function updateHistoryBadge() {
    const count = state.history.length;
    el.historyCount.textContent = count > 99 ? '99+' : String(count);
    el.historyCount.hidden = count === 0;
  }

  function renderHistoryList() {
    const query = el.historySearch.value.trim().toLowerCase();
    const items = state.history.filter((item) => {
      if (state.drawerTab === 'favorites' && !item.favorite) return false;
      if (!query) return true;
      return (
        item.sourceText.toLowerCase().includes(query) ||
        item.translatedText.toLowerCase().includes(query)
      );
    });

    el.historyList.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'history-empty';
      empty.textContent =
        state.drawerTab === 'favorites'
          ? 'No favorites yet. Star a translation to keep it here.'
          : 'No translations in history yet.';
      el.historyList.appendChild(empty);
      return;
    }

    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'history-item';

      const meta = document.createElement('div');
      meta.className = 'history-meta';
      const langPair = document.createElement('span');
      langPair.textContent = `${getLangName(item.sourceLang)} → ${getLangName(item.targetLang)}`;

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.title = item.favorite ? 'Remove favorite' : 'Favorite';
      favBtn.className = item.favorite ? 'fav-on' : '';
      favBtn.textContent = item.favorite ? '★' : '☆';
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        item.favorite = !item.favorite;
        saveJson(STORAGE.history, state.history);
        renderHistoryList();
        updateFavButtonState();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.title = 'Delete';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.history = state.history.filter((h) => h.id !== item.id);
        saveJson(STORAGE.history, state.history);
        updateHistoryBadge();
        renderHistoryList();
        updateFavButtonState();
      });

      actions.append(favBtn, delBtn);
      meta.append(langPair, actions);

      const src = document.createElement('div');
      src.className = 'history-src';
      src.textContent = item.sourceText;

      const tgt = document.createElement('div');
      tgt.className = 'history-tgt';
      tgt.textContent = item.translatedText;

      card.append(meta, src, tgt);
      card.addEventListener('click', () => {
        state.sourceLang = item.sourceLang === 'auto' ? 'auto' : item.sourceLang;
        if (LANG_MAP.has(item.targetLang)) state.targetLang = item.targetLang;
        el.sourceLang.value = state.sourceLang;
        el.targetLang.value = state.targetLang;
        syncLanguageLabels();
        el.sourceText.value = item.sourceText;
        el.targetText.textContent = item.translatedText;
        state.lastSourceText = item.sourceText;
        state.lastTranslatedText = item.translatedText;
        updateCharCount();
        setTargetButtonsEnabled(true);
        updateFavButtonState();
        closeDrawer();
        switchMode('translate');
      });

      el.historyList.appendChild(card);
    }
  }

  // Speech Synthesis (TTS)
  function speakText(text, langCode, buttonEl) {
    if (!text) return;
    if (!('speechSynthesis' in window)) {
      showToast('Speech playback is not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const speechLang = getSpeechCode(langCode);
    utterance.lang = speechLang;

    const voices = window.speechSynthesis.getVoices();
    const base = speechLang.split('-')[0].toLowerCase();
    const match =
      voices.find((v) => v.lang.toLowerCase() === speechLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(base));
    if (match) utterance.voice = match;

    if (buttonEl) buttonEl.classList.add('speaking');
    utterance.onend = () => buttonEl && buttonEl.classList.remove('speaking');
    utterance.onerror = () => buttonEl && buttonEl.classList.remove('speaking');

    window.speechSynthesis.speak(utterance);
  }

  // Web Speech API (Live Voice Recognition)
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  function stopRecording() {
    if (state.recognition) {
      try {
        state.recognition.onend = null;
        state.recognition.stop();
      } catch {
        // Ignore stop errors
      }
      state.recognition = null;
    }
    state.recordingTarget = null;
    el.micBtn.classList.remove('recording');
    el.micLabel.textContent = 'Speak';
    el.speakerAMic.classList.remove('recording');
    el.speakerBMic.classList.remove('recording');
    el.ytMicCaptureBtn.classList.remove('active-live');
    el.ytMicCaptureLabel.textContent = 'Mic Listen';
    el.interimTranscript.hidden = true;
    el.interimTranscript.textContent = '';
  }

  function startRecording(target, langCode) {
    if (!SpeechRecognition) {
      showToast('Live voice recognition requires Chrome, Edge, or Safari.');
      return;
    }

    if (state.recordingTarget === target) {
      stopRecording();
      if (target === 'youtube') setYtStatus('Live listen stopped.');
      return;
    }

    stopRecording();
    const recognition = new SpeechRecognition();
    recognition.lang = getSpeechCode(langCode);
    recognition.interimResults = true;
    recognition.continuous = target === 'main' || target === 'youtube';

    state.recognition = recognition;
    state.recordingTarget = target;

    if (target === 'main') {
      el.micBtn.classList.add('recording');
      el.micLabel.textContent = 'Stop';
    } else if (target === 'youtube') {
      el.ytMicCaptureBtn.classList.add('active-live');
      el.ytMicCaptureLabel.textContent = 'Stop Live Listen';
      setYtStatus(`Listening live (${getLangName(langCode)}) → translating to <strong>${getLangName(state.targetLang)}</strong>…`);
    } else if (target === 'speakerA') {
      el.speakerAMic.classList.add('recording');
    } else if (target === 'speakerB') {
      el.speakerBMic.classList.add('recording');
    }

    let finalAccum = target === 'main' && el.sourceText.value ? `${el.sourceText.value.trim()} ` : '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          if (target === 'main') {
            finalAccum += `${transcript} `;
            el.sourceText.value = finalAccum.trim();
            updateCharCount();
            performTranslation({ saveToHistory: false, autoSpeak: true });
          } else if (target === 'youtube') {
            processLiveCaption(transcript, { isFinal: true });
          } else {
            const cleaned = transcript.trim();
            if (cleaned) sendConversationMessage(target === 'speakerA' ? 'a' : 'b', cleaned);
          }
        } else {
          interim += transcript;
        }
      }

      if (target === 'main') {
        el.interimTranscript.textContent = interim ? `Listening: "${interim}"` : '';
        el.interimTranscript.hidden = !interim;
      } else if (target === 'youtube' && interim) {
        processLiveCaption(interim, { isFinal: false });
      }
    };

    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        showToast(`Microphone error: ${event.error}`);
      }
      if (event.error === 'not-allowed' || event.error === 'audio-capture') {
        stopRecording();
      }
    };

    recognition.onend = () => {
      // Auto-restart in continuous YouTube Live mode until user stops
      if (state.recordingTarget === 'youtube') {
        try {
          recognition.start();
          return;
        } catch {
          // Fall through to stop
        }
      }
      stopRecording();
    };

    try {
      recognition.start();
    } catch {
      stopRecording();
    }
  }

  // Conversation Mode
  async function sendConversationMessage(speaker, text) {
    const cleaned = text.trim();
    if (!cleaned) return;

    const srcLang =
      speaker === 'a'
        ? state.sourceLang === 'auto' ? 'en' : state.sourceLang
        : state.targetLang;
    const tgtLang =
      speaker === 'a'
        ? state.targetLang
        : state.sourceLang === 'auto' ? 'en' : state.sourceLang;

    el.convEmpty.hidden = true;

    const bubble = document.createElement('div');
    bubble.className = `conv-bubble speaker-${speaker}`;

    const meta = document.createElement('div');
    meta.className = 'bubble-meta';
    meta.textContent = `${getLangName(srcLang)} → ${getLangName(tgtLang)}`;

    const originalEl = document.createElement('div');
    originalEl.className = 'bubble-original';
    originalEl.textContent = cleaned;
    originalEl.dir = isRtl(srcLang) ? 'rtl' : 'ltr';

    const translatedEl = document.createElement('div');
    translatedEl.className = 'bubble-translated';
    translatedEl.textContent = 'Translating…';
    translatedEl.dir = isRtl(tgtLang) ? 'rtl' : 'ltr';

    const actions = document.createElement('div');
    actions.className = 'bubble-actions';

    const listenBtn = document.createElement('button');
    listenBtn.type = 'button';
    listenBtn.textContent = 'Listen';
    listenBtn.disabled = true;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copy';
    copyBtn.disabled = true;

    actions.append(listenBtn, copyBtn);
    bubble.append(meta, originalEl, translatedEl, actions);
    el.convFeed.appendChild(bubble);
    el.convFeed.scrollTop = el.convFeed.scrollHeight;

    try {
      const result = await translateText(cleaned, srcLang, tgtLang);
      translatedEl.textContent = result.text;
      listenBtn.disabled = false;
      copyBtn.disabled = false;

      listenBtn.addEventListener('click', () => speakText(result.text, tgtLang));
      copyBtn.addEventListener('click', () => copyToClipboard(result.text));

      addHistoryItem({
        sourceLang: srcLang,
        targetLang: tgtLang,
        sourceText: cleaned,
        translatedText: result.text
      });

      if (state.settings.autoSpeak && result.text) {
        speakText(result.text, tgtLang);
      }
    } catch (err) {
      translatedEl.textContent = `Translation failed: ${err.message}`;
    }
  }

  // Utilities
  async function copyToClipboard(text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard');
    } catch {
      showToast('Unable to copy text');
    }
  }

  function swapLanguages() {
    el.swapBtn.classList.add('rotated');
    setTimeout(() => el.swapBtn.classList.remove('rotated'), 260);

    const prevSource = state.sourceLang === 'auto' ? state.detectedLang || 'en' : state.sourceLang;
    const prevTarget = state.targetLang;

    state.sourceLang = prevTarget;
    state.targetLang = prevSource;
    el.sourceLang.value = state.sourceLang;
    el.targetLang.value = state.targetLang;
    syncLanguageLabels();

    if (state.mode === 'translate' && state.lastTranslatedText) {
      el.sourceText.value = state.lastTranslatedText;
      updateCharCount();
      performTranslation({ saveToHistory: false });
    }
  }

  function switchMode(mode) {
    state.mode = mode;
    stopRecording();

    const modes = ['youtube', 'translate', 'conversation'];
    const tabs = { youtube: el.tabYoutube, translate: el.tabTranslate, conversation: el.tabConversation };
    const views = { youtube: el.youtubeView, translate: el.translateView, conversation: el.conversationView };

    for (const m of modes) {
      const active = m === mode;
      tabs[m].classList.toggle('active', active);
      tabs[m].setAttribute('aria-selected', String(active));
      views[m].hidden = !active;
    }
  }

  // Drawer & Modal
  function openDrawer() {
    el.drawerBackdrop.hidden = false;
    el.historyDrawer.classList.add('open');
    el.historyDrawer.setAttribute('aria-hidden', 'false');
    renderHistoryList();
  }

  function closeDrawer() {
    el.drawerBackdrop.hidden = true;
    el.historyDrawer.classList.remove('open');
    el.historyDrawer.setAttribute('aria-hidden', 'true');
  }

  function openSettings() {
    el.engineSelect.value = state.settings.engine;
    el.libreUrl.value = state.settings.libreUrl;
    el.libreKey.value = state.settings.libreKey;
    el.whisperUrl.value = state.settings.whisperUrl;
    el.whisperKey.value = state.settings.whisperKey;
    el.whisperModel.value = state.settings.whisperModel;
    el.chunkSeconds.value = String(state.settings.chunkSeconds || 4);
    el.autoSpeakToggle.checked = Boolean(state.settings.autoSpeak);
    el.debounceSelect.value = String(state.settings.debounceMs);
    el.libreUrlGroup.hidden = state.settings.engine !== 'libretranslate';
    el.speechSupportInfo.textContent = SpeechRecognition
      ? 'Live voice input is supported in this browser.'
      : 'Voice input is unavailable in this browser (try Chrome, Edge, or Safari).';
    el.settingsModal.hidden = false;
  }

  function closeSettings() {
    el.settingsModal.hidden = true;
  }

  // Bind events
  function bindEvents() {
    el.themeBtn.addEventListener('click', toggleTheme);
    el.tabYoutube.addEventListener('click', () => switchMode('youtube'));
    el.tabTranslate.addEventListener('click', () => switchMode('translate'));
    el.tabConversation.addEventListener('click', () => switchMode('conversation'));

    el.sourceLang.addEventListener('change', () => {
      state.sourceLang = el.sourceLang.value;
      syncLanguageLabels();
      if (state.mode === 'translate' && el.sourceText.value.trim()) {
        performTranslation({ saveToHistory: false });
      }
    });

    el.targetLang.addEventListener('change', () => {
      state.targetLang = el.targetLang.value;
      syncLanguageLabels();
      if (state.mode === 'translate' && el.sourceText.value.trim()) {
        performTranslation({ saveToHistory: false });
      }
    });

    el.swapBtn.addEventListener('click', swapLanguages);

    // YouTube Live events
    el.ytForm.addEventListener('submit', (e) => {
      e.preventDefault();
      loadYouTubeStream(el.ytUrlInput.value);
    });

    el.ytAutoTranslateBtn.addEventListener('click', () => {
      if (state.backendRunning) {
        stopBackendStream();
      } else {
        startBackendStream(el.ytUrlInput.value);
      }
    });

    el.ytMicCaptureBtn.addEventListener('click', () => {
      startRecording('youtube', state.sourceLang);
    });

    el.ytTabCaptureBtn.addEventListener('click', startTabCapture);

    el.toggleBilingualBtn.addEventListener('click', () => {
      state.ytBilingual = !state.ytBilingual;
      el.toggleBilingualBtn.classList.toggle('active', state.ytBilingual);
      el.subOriginal.hidden = !state.ytBilingual;
    });

    el.toggleAutoSpeakYtBtn.addEventListener('click', () => {
      state.ytAutoSpeak = !state.ytAutoSpeak;
      el.toggleAutoSpeakYtBtn.classList.toggle('active', state.ytAutoSpeak);
      showToast(state.ytAutoSpeak ? 'Auto-speak subtitles ON' : 'Auto-speak subtitles OFF');
    });

    el.toggleOverlayBtn.addEventListener('click', () => {
      state.ytOverlayEnabled = !state.ytOverlayEnabled;
      el.toggleOverlayBtn.classList.toggle('active', state.ytOverlayEnabled);
      if (!state.ytOverlayEnabled) el.subtitleOverlay.hidden = true;
    });

    el.subSizeSelect.addEventListener('change', () => {
      el.subtitleOverlay.classList.remove('size-sm', 'size-md', 'size-lg');
      el.subtitleOverlay.classList.add(el.subSizeSelect.value);
    });

    const submitManualLine = () => {
      const val = el.ytManualInput.value.trim();
      if (!val) return;
      processLiveCaption(val, { isFinal: true });
      el.ytManualInput.value = '';
    };
    el.ytManualSendBtn.addEventListener('click', submitManualLine);
    el.ytManualInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitManualLine();
    });

    el.ytSubFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importSubtitleFile(file);
      e.target.value = '';
    });

    el.ytDemoLineBtn.addEventListener('click', () => {
      processLiveCaption('Welcome everyone to the live stream, thanks for tuning in!', { isFinal: true });
    });

    el.ytExportSrtBtn.addEventListener('click', exportTranscriptSrt);
    el.ytExportTxtBtn.addEventListener('click', exportTranscriptTxt);
    el.ytTranscriptFeed.addEventListener('scroll', () => {
      state.ytAutoScroll = isFeedNearBottom();
    });
    el.ytClearTranscriptBtn.addEventListener('click', () => {
      state.ytTranscript = [];
      state.ytLineEls.clear();
      state.ytLastInterimTranslated = '';
      state.ytAutoScroll = true;
      el.ytTranscriptFeed.innerHTML = '';
      el.ytTranscriptEmpty.hidden = false;
      el.ytTranscriptFeed.appendChild(el.ytTranscriptEmpty);
      el.ytTranscriptCount.textContent = '0 lines';
      el.subtitleOverlay.hidden = true;
    });

    // Text & Voice events
    el.sourceText.addEventListener('input', () => {
      updateCharCount();
      scheduleTranslation();
    });

    el.clearBtn.addEventListener('click', () => {
      el.sourceText.value = '';
      updateCharCount();
      clearOutput();
      el.sourceText.focus();
    });

    el.translateNowBtn.addEventListener('click', () => {
      performTranslation({ saveToHistory: true });
    });

    el.micBtn.addEventListener('click', () => {
      startRecording('main', state.sourceLang);
    });

    el.speakSourceBtn.addEventListener('click', () => {
      const text = el.sourceText.value.trim();
      if (!text) return;
      const lang = state.sourceLang === 'auto' ? state.detectedLang || 'en' : state.sourceLang;
      speakText(text, lang, el.speakSourceBtn);
    });

    el.speakTargetBtn.addEventListener('click', () => {
      speakText(state.lastTranslatedText, state.targetLang, el.speakTargetBtn);
    });

    el.copyBtn.addEventListener('click', () => copyToClipboard(state.lastTranslatedText));

    el.saveFavBtn.addEventListener('click', () => {
      if (!state.lastSourceText || !state.lastTranslatedText) return;
      const existing = state.history.find(
        (i) =>
          i.sourceText === state.lastSourceText &&
          i.translatedText === state.lastTranslatedText &&
          i.targetLang === state.targetLang
      );
      if (existing) {
        existing.favorite = !existing.favorite;
        saveJson(STORAGE.history, state.history);
        showToast(existing.favorite ? 'Saved to favorites' : 'Removed from favorites');
        updateFavButtonState();
        renderHistoryList();
      } else {
        addHistoryItem({
          sourceLang: state.sourceLang === 'auto' ? state.detectedLang || 'auto' : state.sourceLang,
          targetLang: state.targetLang,
          sourceText: state.lastSourceText,
          translatedText: state.lastTranslatedText,
          favorite: true
        });
        showToast('Saved to favorites');
      }
    });

    // Conversation mode
    el.speakerASend.addEventListener('click', () => {
      sendConversationMessage('a', el.speakerAInput.value);
      el.speakerAInput.value = '';
    });
    el.speakerAInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        sendConversationMessage('a', el.speakerAInput.value);
        el.speakerAInput.value = '';
      }
    });
    el.speakerAMic.addEventListener('click', () => {
      startRecording('speakerA', state.sourceLang === 'auto' ? 'en' : state.sourceLang);
    });

    el.speakerBSend.addEventListener('click', () => {
      sendConversationMessage('b', el.speakerBInput.value);
      el.speakerBInput.value = '';
    });
    el.speakerBInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        sendConversationMessage('b', el.speakerBInput.value);
        el.speakerBInput.value = '';
      }
    });
    el.speakerBMic.addEventListener('click', () => {
      startRecording('speakerB', state.targetLang);
    });

    el.clearConvBtn.addEventListener('click', () => {
      el.convFeed.innerHTML = '';
      el.convEmpty.hidden = false;
      el.convFeed.appendChild(el.convEmpty);
    });

    // Drawer
    el.historyBtn.addEventListener('click', openDrawer);
    el.closeHistoryBtn.addEventListener('click', closeDrawer);
    el.drawerBackdrop.addEventListener('click', closeDrawer);

    el.tabRecent.addEventListener('click', () => {
      state.drawerTab = 'recent';
      el.tabRecent.classList.add('active');
      el.tabFavorites.classList.remove('active');
      renderHistoryList();
    });
    el.tabFavorites.addEventListener('click', () => {
      state.drawerTab = 'favorites';
      el.tabFavorites.classList.add('active');
      el.tabRecent.classList.remove('active');
      renderHistoryList();
    });
    el.historySearch.addEventListener('input', renderHistoryList);
    el.clearHistoryBtn.addEventListener('click', () => {
      state.history = state.history.filter((i) => i.favorite);
      saveJson(STORAGE.history, state.history);
      updateHistoryBadge();
      renderHistoryList();
      showToast('Cleared recent history');
    });

    // Settings
    el.settingsBtn.addEventListener('click', openSettings);
    el.closeSettingsBtn.addEventListener('click', closeSettings);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettings();
    });
    el.engineSelect.addEventListener('change', () => {
      el.libreUrlGroup.hidden = el.engineSelect.value !== 'libretranslate';
    });
    el.saveSettingsBtn.addEventListener('click', () => {
      state.settings = {
        engine: el.engineSelect.value,
        libreUrl: el.libreUrl.value.trim() || 'https://libretranslate.com/translate',
        libreKey: el.libreKey.value.trim(),
        whisperUrl: el.whisperUrl.value.trim() || 'https://api.openai.com/v1/audio/transcriptions',
        whisperKey: el.whisperKey.value.trim(),
        whisperModel: el.whisperModel.value.trim() || 'whisper-1',
        chunkSeconds: Number(el.chunkSeconds.value) || 4,
        autoSpeak: el.autoSpeakToggle.checked,
        debounceMs: Number(el.debounceSelect.value) || 450
      };
      saveJson(STORAGE.settings, state.settings);
      updateConnectionStatus();
      closeSettings();
      showToast('Settings saved');
      if (state.mode === 'translate' && el.sourceText.value.trim()) {
        performTranslation({ saveToHistory: false });
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape') {
        closeDrawer();
        closeSettings();
        return;
      }
      if (mod && e.key === 'Enter' && state.mode === 'translate') {
        e.preventDefault();
        performTranslation({ saveToHistory: true });
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        swapLanguages();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'c' && state.lastTranslatedText) {
        e.preventDefault();
        copyToClipboard(state.lastTranslatedText);
      }
    });

    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
  }

  // Boot
  initTheme();
  populateLanguageSelects();
  renderQuickChips();
  updateConnectionStatus();
  updateCharCount();
  updateHistoryBadge();

  const lastUrl = localStorage.getItem(STORAGE.lastYtUrl);
  if (lastUrl) el.ytUrlInput.value = lastUrl;

  bindEvents();
  initBackendEvents();
})();
