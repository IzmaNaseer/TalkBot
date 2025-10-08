// TalkBot — tone-aware multilingual front-end chatbot
// Save as script.js in same folder

/* --------- Configuration & DOM --------- */
const LANGS = [
  { code: 'en-US', name: 'English' },
  { code: 'fr-FR', name: 'French' },
  { code: 'es-ES', name: 'Spanish' },
  { code: 'de-DE', name: 'German' },
  { code: 'it-IT', name: 'Italian' },
  { code: 'zh-CN', name: 'Chinese (Simplified)' },
  { code: 'ja-JP', name: 'Japanese' },
  { code: 'hi-IN', name: 'Hindi' },
  { code: 'ur-PK', name: 'Urdu' },
  { code: 'ar-SA', name: 'Arabic' },
  { code: 'tr-TR', name: 'Turkish' }
];

const yrEl = document.getElementById('yr'); if (yrEl) yrEl.textContent = new Date().getFullYear();

const messagesEl = document.getElementById('messages');
const typingEl = document.getElementById('typing');
const form = document.getElementById('chatForm');
const input = document.getElementById('inputMsg');
const langSelect = document.getElementById('langSelect');
const voiceSelect = document.getElementById('voiceSelect');
const micBtn = document.getElementById('micBtn');
const voiceEnabledCheckbox = document.getElementById('voiceEnabled');
const themeBtn = document.getElementById('themeBtn');
const quickBtns = document.querySelectorAll('.quick');

let currentLang = localStorage.getItem('talkbot_lang') || 'en-US';
let voiceEnabled = JSON.parse(localStorage.getItem('talkbot_voice_enabled') || 'true');
let selectedVoiceURI = localStorage.getItem('talkbot_voice') || '';
let voices = [];
let recognition = null;
let micOn = false;

/* --------- Multi-language canned replies (professional & casual) --------- */
/* Only core phrases translated — free-form replies use templates */

const CANNED = {
  greeting: {
    pro: {
      'en-US': "Hello. I'm TalkBot. How may I assist you today?",
      'fr-FR': "Bonjour. Je suis TalkBot. Comment puis-je vous aider aujourd'hui ?",
      'es-ES': "Hola. Soy TalkBot. ¿En qué puedo ayudarle hoy?",
      'ur-PK': "ہیلو۔ میں TalkBot ہوں۔ میں آج آپ کی کیسے مدد کر سکتا ہوں؟",
      'ar-SA': "مرحبًا. أنا TalkBot. كيف يمكنني مساعدتك اليوم؟",
      'de-DE': "Hallo. Ich bin TalkBot. Wie kann ich Ihnen heute helfen?",
      'it-IT': "Ciao. Sono TalkBot. Come posso aiutarti oggi?",
      'ja-JP': "こんにちは。私はTalkBotです。今日はどのようにお手伝いできますか？",
      'hi-IN': "नमस्ते। मैं TalkBot हूँ। आज मैं आपकी कैसे मदद कर सकता हूँ?",
      'tr-TR': "Merhaba. Ben TalkBot. Bugün size nasıl yardımcı olabilirim?",
      'zh-CN': "你好。我是TalkBot。今天我能帮你做些什么？"
    },
    casual: {
      'en-US': "Hey! I'm TalkBot — what's up? 😄",
      'fr-FR': "Salut ! Je suis TalkBot — quoi de neuf ? 😄",
      'es-ES': "¡Hola! Soy TalkBot — ¿qué tal? 😄",
      'ur-PK': "ہیلو! میں TalkBot ہوں — کیا حال ہے؟ 😄",
      'ar-SA': "مرحبا! أنا TalkBot — ماذا من أخبار؟ 😄",
      'de-DE': "Hey! Ich bin TalkBot — was geht? 😄",
      'it-IT': "Ehi! Sono TalkBot — come va? 😄",
      'ja-JP': "やあ！私はTalkBotです — 元気ですか？😄",
      'hi-IN': "हाय! मैं TalkBot हूँ — कैसे हो? 😄",
      'tr-TR': "Selam! Ben TalkBot — n'aber? 😄",
      'zh-CN': "嘿！我是TalkBot — 最近怎么样？😄"
    }
  },
  about: {
    pro: {
      'en-US': "I am a frontend chatbot that adapts tone to the user's language and formality. I can assist with information and study tips.",
      'fr-FR': "Je suis un chatbot frontal qui adapte le ton selon la langue et la formalité de l'utilisateur.",
      'es-ES': "Soy un chatbot frontend que adapta el tono según el idioma y la formalidad del usuario.",
      'ur-PK': "میں ایک فرنٹ اینڈ چیٹ بوٹ ہوں جو صارف کی زبان اور انداز کے مطابق جواب دیتا ہے۔ میں معلومات اور مطالعے کے مشورے دے سکتا ہوں۔",
      'ar-SA': "أنا روبوت دردشة أمامي يتكيف مع لغة المستخدم والأسلوب. يمكنني المساعدة بالمعلومات ونصائح الدراسة.",
      'de-DE': "Ich bin ein Frontend-Chatbot, der den Ton an die Sprache und Formalität des Benutzers anpasst. Ich kann bei Informationen und Lerntipps helfen.",
      'it-IT': "Sono un chatbot frontend che adatta il tono alla lingua e alla formalità dell'utente. Posso fornire informazioni e consigli di studio.",
      'ja-JP': "私はフロントエンドチャットボットで、ユーザーの言語と形式に応じてトーンを調整します。情報や学習のヒントを提供できます。",
      'hi-IN': "मैं एक फ्रंटेंड चैटबोट हूँ जो उपयोगकर्ता की भाषा और शैली के अनुसार प्रतिक्रिया देता है। मैं जानकारी और अध्ययन सुझाव प्रदान कर सकता हूँ।",
      'tr-TR': "Ben, kullanıcının diline ve resmiyetine göre tonunu uyarlayan bir frontend sohbet botuyum. Bilgi ve çalışma ipuçları sağlayabilirim.",
      'zh-CN': "我是一个前端聊天机器人，会根据用户的语言和语气调整回复。我可以提供信息和学习建议。"
    },
    casual: {
      'en-US': "I'm a fun chat buddy that matches how you talk — formal or chill!",
      'fr-FR': "Je suis un pote de chat sympa qui s'adapte à ton ton — sérieux ou détendu !",
      'es-ES': "¡Soy un compañero de charla que se adapta a tu forma de hablar!",
      'ur-PK': "میں ایک دوستانہ چیٹ بوٹ ہوں جو آپ کے انداز کے مطابق بات کرتا ہے — سنجیدہ یا آرام دہ!",
      'ar-SA': "أنا صديق دردشة ممتع يتكيف مع طريقة حديثك — رسمي أو مرح!",
      'de-DE': "Ich bin ein lustiger Chat-Buddy, der sich deinem Stil anpasst — formell oder locker!",
      'it-IT': "Sono un compagno di chat divertente che si adatta al tuo modo di parlare — formale o informale!",
      'ja-JP': "私は楽しいチャット仲間で、あなたの話し方に合わせます — フォーマルでもカジュアルでも！",
      'hi-IN': "मैं एक मज़ेदार चैट साथी हूँ जो आपकी बात करने की शैली के अनुसार चलता है — औपचारिक या आरामदायक!",
      'tr-TR': "Ben, sohbet tarzınıza uyan eğlenceli bir sohbet arkadaşınızım — resmi veya rahat!",
      'zh-CN': "我是一个有趣的聊天伙伴，会根据你的说话方式调整 — 正式或随意！"
    }
  },
  study: {
    pro: {
      'en-US': "Study tip: use Pomodoro—25 minutes focused work, then 5 minutes break. Practice by building small projects and review your notes regularly.",
      'fr-FR': "Astuce d'étude : utilisez Pomodoro — 25 minutes de travail concentré, puis 5 minutes de pause.",
      'es-ES': "Consejo de estudio: prueba Pomodoro — 25 minutos de trabajo enfocado y 5 minutos de descanso.",
      'ur-PK': "مطالعے کا مشورہ: پومودورو تکنیک استعمال کریں — 25 منٹ توجہ کے ساتھ کام، پھر 5 منٹ کا وقفہ۔",
      'ar-SA': "نصيحة دراسة: استخدم تقنية بومودورو — 25 دقيقة عمل مركز، ثم 5 دقائق استراحة.",
      'de-DE': "Lerntipp: Verwende die Pomodoro-Technik — 25 Minuten konzentrierte Arbeit, dann 5 Minuten Pause.",
      'it-IT': "Consiglio di studio: usa la tecnica Pomodoro — 25 minuti di lavoro concentrato, poi 5 minuti di pausa.",
      'ja-JP': "勉強のコツ: ポモドーロを使おう — 25分集中作業、その後5分休憩。",
      'hi-IN': "अध्ययन सुझाव: पोमोडोरो तकनीक का उपयोग करें — 25 मिनट फोकस्ड काम, फिर 5 मिनट का ब्रेक।",
      'tr-TR': "Çalışma ipucu: Pomodoro tekniğini kullanın — 25 dakika odaklanmış çalışma, sonra 5 dakika mola.",
      'zh-CN': "学习小贴士：使用番茄工作法 — 25分钟专注工作，然后5分钟休息。"
    },
    casual: {
      'en-US': "Try Pomodoro! 25 mins grind, 5 mins break — build tiny projects, have fun 😎",
      'fr-FR': "Essaie Pomodoro ! 25 min de taf, 5 min pause — crée des petits projets !",
      'es-ES': "¡Prueba Pomodoro! 25 min de trabajo, 5 min de descanso — crea proyectos pequeños 😊",
      'ur-PK': "پومودورو آزماو! 25 منٹ کام، 5 منٹ وقفہ — چھوٹے پروجیکٹس بنائیں اور مزہ کریں 😎",
      'ar-SA': "جرب بومودورو! 25 دقيقة عمل، 5 دقائق استراحة — قم بمشاريع صغيرة واستمتع 😎",
      'de-DE': "Probier Pomodoro! 25 Minuten arbeiten, 5 Minuten Pause — baue kleine Projekte 😎",
      'it-IT': "Prova Pomodoro! 25 minuti di lavoro, 5 minuti di pausa — crea piccoli progetti 😎",
      'ja-JP': "ポモドーロを試してみて！25分作業、5分休憩 — 小さなプロジェクトを作って楽しもう😎",
      'hi-IN': "पॉमोडोरो ट्राय करो! 25 मिनट काम, 5 मिनट ब्रेक — छोटे प्रोजेक्ट बनाओ और मज़े करो 😎",
      'tr-TR': "Pomodoro'yu dene! 25 dakika çalış, 5 dakika mola — küçük projeler yap, eğlen 😎",
      'zh-CN': "试试番茄工作法！25分钟工作，5分钟休息 — 做小项目，玩得开心 😎"
    }
  },
  joke: {
    pro: {
      'en-US': "Here's one: Why did the programmer cross the road? To deploy to production. (Dry humor.)",
      'fr-FR': "Voici une blague : Pourquoi le programmeur a-t-il traversé la route ? Pour déployer en production.",
      'es-ES': "Aquí va un chiste: ¿Por qué cruzó la carretera el programador? Para desplegar en producción.",
      'ur-PK': "یہ رہا ایک مذاق: پروگرامر نے سڑک کیوں عبور کی؟ پروڈکشن میں تعینات کرنے کے لیے۔",
      'ar-SA': "إليك نكتة: لماذا عبر المبرمج الطريق؟ للنشر في الإنتاج.",
      'de-DE': "Hier ist einer: Warum hat der Programmierer die Straße überquert? Um in Produktion zu deployen.",
      'it-IT': "Ecco una: Perché il programmatore ha attraversato la strada? Per fare il deploy in produzione.",
      'ja-JP': "ジョークです: なぜプログラマーは道を渡ったのか？本番にデプロイするためです。",
      'hi-IN': "ये रहा एक जोक: प्रोग्रामर ने सड़क क्यों पार की? प्रोडक्शन में डिप्लॉय करने के लिए।",
      'tr-TR': "İşte bir şaka: Programcı neden karşıya geçti? Üretime deploy etmek için.",
      'zh-CN': "来一个笑话：程序员为什么要过马路？去部署到生产环境。"
    },
    casual: {
      'en-US':["Why do programmers love dark mode? Because light attracts bugs! 😂"],
      'fr-FR':[ "Pourquoi les programmeurs aiment le mode sombre ? Parce que la lumière attire les bugs ! 😂"],
      'es-ES': "¿Por qué a los programadores les gusta el modo oscuro? ¡Porque la luz atrae errores! 😂",
      'ur-PK': "پروگرامرز کو ڈارک موڈ کیوں پسند ہے؟ کیونکہ روشنی بگز کو کھینچتی ہے! 😂",
      'ar-SA': "لماذا يحب المبرمجون الوضع الداكن؟ لأن الضوء يجذب الأخطاء! 😂",
      'de-DE': "Warum lieben Programmierer den Dunkelmodus? Weil Licht Bugs anzieht! 😂",
      'it-IT': "Perché i programmatori amano la modalità scura? Perché la luce attira i bug! 😂",
      'ja-JP': "プログラマーはなぜダークモードが好きですか？光はバグを引き寄せるからです！😂",
      'hi-IN': "प्रोग्रामर डार्क मोड क्यों पसंद करते हैं? क्योंकि रोशनी बग्स को आकर्षित करती है! 😂",
      'tr-TR': "Programcılar neden karanlık modu sever? Çünkü ışık hataları çeker! 😂",
      'zh-CN': "程序员为什么喜欢深色模式？因为光会吸引 bug！😂"
    }
  },
 fallback: {
  pro: {
    'en-US': ["I do not have that information at the moment. Could you rephrase or ask something else?"],
    'fr-FR': ["Je n'ai pas cette information pour le moment. Pouvez-vous reformuler ?"],
    'es-ES': ["No tengo esa información en este momento. ¿Podrías reformular o preguntar otra cosa?"],
    'ur-PK': ["اس وقت میرے پاس وہ معلومات نہیں ہیں۔ کیا آپ دوبارہ پوچھ سکتے ہیں؟"],
    'ar-SA': ["ليس لدي هذه المعلومة في الوقت الحالي. هل يمكنك إعادة الصياغة أو السؤال عن شيء آخر؟"],
    'de-DE': ["Ich habe diese Information momentan nicht. Können Sie es anders formulieren oder etwas anderes fragen?"],
    'it-IT': ["Non ho questa informazione al momento. Puoi riformulare o chiedere qualcos'altro?"],
    'ja-JP': ["現在その情報は持っていません。言い換えるか、他の質問をしてください。"],
    'hi-IN': ["इस समय मेरे पास यह जानकारी नहीं है। क्या आप इसे दोबारा पूछ सकते हैं या कुछ और पूछ सकते हैं?"],
    'tr-TR': ["Bu bilgiye şu anda sahip değilim. Yeniden ifade edebilir misiniz veya başka bir şey sorabilir misiniz?"],
    'zh-CN': ["我目前没有该信息。您能换个说法或问其他问题吗？"]
  },
   casual: {
    'en-US': ["Hmm, I don't know about that 😅 Could you ask differently?"],
    'fr-FR': ["Hmm, je ne sais pas 😅 Peux-tu reformuler ?"],
    'es-ES': ["Hmm, no sé sobre eso 😅 ¿Podrías preguntar de otra manera?"],
    'ur-PK': ["ہاں، مجھے اس بارے میں معلوم نہیں 😅 کیا آپ کچھ اور پوچھ سکتے ہیں؟"],
    'ar-SA': ["همم، لا أعلم 😅 هل يمكنك السؤال بطريقة أخرى؟"],
    'de-DE': ["Hmm, das weiß ich nicht 😅 Kannst du anders fragen?"],
    'it-IT': ["Hmm, non lo so 😅 Puoi chiedere in un altro modo?"],
    'ja-JP': ["うーん、それについては分かりません😅 別の聞き方をしてもらえますか？"],
    'hi-IN': ["हम्म, मुझे इसके बारे में नहीं पता 😅 क्या आप इसे अलग तरीके से पूछ सकते हैं?"],
    'tr-TR': ["Hmm, bunu bilmiyorum 😅 Farklı sorabilir misin?"],
    'zh-CN': ["嗯，我不知道这个 😅 你能换个方式问吗？"]
  }
}}
/* --------- Helpers: UI rendering --------- */
function appendMessage(text, who = 'bot') {
  const el = document.createElement('div');
  el.className = 'msg ' + (who === 'user' ? 'user' : 'bot');
  // allow basic markdown-like newlines
  el.textContent = text;
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
function showTyping(show = true) {
  typingEl.hidden = !show;
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

/* --------- Populate language & voice selects --------- */
function populateLangSelect() {
  langSelect.innerHTML = '';
  LANGS.forEach(l => {
    const opt = document.createElement('option');
    opt.value = l.code;
    opt.textContent = `${l.name} (${l.code.split('-')[0]})`;
    langSelect.appendChild(opt);
  });
  langSelect.value = currentLang;
}
populateLangSelect();

function populateVoiceSelect() {
  voices = speechSynthesis.getVoices() || [];
  voiceSelect.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = 'Default voice';
  voiceSelect.appendChild(defaultOpt);

  const base = currentLang.split('-')[0];
  const sorted = voices.slice().sort((a, b) => {
    const aMatch = a.lang && a.lang.startsWith(base) ? -1 : 1;
    const bMatch = b.lang && b.lang.startsWith(base) ? -1 : 1;
    return aMatch - bMatch;
  });

  sorted.forEach(v => {
    const o = document.createElement('option');
    o.value = v.voiceURI;
    o.textContent = `${v.name} — ${v.lang || 'unknown'}`;
    voiceSelect.appendChild(o);
  });

  if (selectedVoiceURI) voiceSelect.value = selectedVoiceURI;
}
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.onvoiceschanged = populateVoiceSelect;
  populateVoiceSelect();
}

/* --------- Speech synthesis (voice selection, language match) --------- */
function speak(text) {
  if (!voiceEnabled) return;
  if (!('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = currentLang;

  // pick explicit selection or best match:
  if (selectedVoiceURI) {
    const v = voices.find(x => x.voiceURI === selectedVoiceURI);
    if (v) utter.voice = v;
  } else {
    const m = voices.find(v => v.lang && v.lang.startsWith(currentLang.split('-')[0]));
    if (m) utter.voice = m;
    else {
      const en = voices.find(v => v.lang && v.lang.startsWith('en'));
      if (en) utter.voice = en;
    }
  }

  utter.rate = 1;
  utter.volume = 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(utter);
}

/* --------- Tone detection --------- */
function detectTone(text) {
  // crude but effective heuristic
  const lowered = text.toLowerCase();
  const casualIndicators = ['lol', 'omg', 'bro', 'dude', 'sup', 'hey', 'hi!', 'hey!', 'ya', 'yup', '😄', '😀', '😂', '💀', '😅', 'thanks', 'thx', 'ttyl', 'kinda', 'wanna', "i'm", "i'm", "gonna", "idk"];
  const formalIndicators = ['please', 'would you', 'could you', 'sir', 'madam', 'regards', 'sincerely', 'kindly', 'dear', 'respectfully', 'may I', 'may i', 'could you please'];
  for (const w of casualIndicators) if (lowered.includes(w)) return 'casual';
  for (const w of formalIndicators) if (lowered.includes(w)) return 'professional';
  // punctuation heuristic: if many punctuation and capitalization, prefer professional
  const caps = (text.match(/[A-Z]/g) || []).length;
  const sentences = (text.split(/[.!?]/).filter(s => s.trim().length > 0)).length;
  if (sentences >= 2 || caps > 4) return 'professional';
  // default fallback: casual for short messages, professional for longer
  if (text.length < 30) return 'casual';
  return 'professional';
}

/* --------- Generate reply based on intent & tone --------- */
function chooseReply(userText, tone) {
  const low = userText.toLowerCase();

  // common intents
  if (/^(hello|hi|hey|سلام|hola|bonjour|namaste)\b/i.test(userText)) {
    return canned('greeting', tone);
  }
  if (/(who are you|your name|who r u|who are u|کون ہو|cómo te llamas|comment t('|’)appelle)/i.test(low)) {
    if (tone === 'professional') return "I am TalkBot, a tone-aware assistant designed to help with information and study guidance.";
    return "I'm TalkBot — your chat buddy! 😊";
  }
  if (/joke|مزاح|blague|chiste/i.test(low)) return canned('joke', tone);
  if (/study|learn|homework|pomodoro|practice|پڑھائی|درس/i.test(low)) return canned('study', tone);
  if (/thank/i.test(low)) return tone === 'professional' ? "You're welcome. If you need anything else, do let me know." : "No problem! Anytime 😄";
  if (/bye|goodbye|see you|later|خداحافظ/i.test(low)) return tone === 'professional' ? "Goodbye. Wishing you a productive day." : "See ya! 👋";

  // If user explicitly asks for formal/casual style
  if (/(talk (in|like) professional|speak (in|like) professional|be professional)/i.test(low)) {
    return tone === 'professional' ? "Understood — I will respond in a professional manner." : "Got it — switching to professional tone.";
  }
  if (/(talk (in|like) casual|speak (in|like) casual|be casual)/i.test(low)) {
    return tone === 'casual' ? "Cool — I'll be more casual from now on." : "Okay — switching to a casual tone.";
  }

  // default creative replies — vary based on tone
  if (tone === 'professional') {
    // longer, polite reply
    return "That's an interesting question. Let me give a concise and clear answer: I don't have live web access in this demo, but I can help explain concepts, provide study strategies, or walk you through steps. Could you be more specific about what you'd like to know?";
  } else {
    // casual
    const casualVariants = [
      "Nice question! I don't have live web access in this demo, but I can explain stuff, give tips, or help you practice. What do you want?",
      "Hmm — I don't have live browsing right now, but I can still help explain, give examples, or give study tips. Ask away!",
      "I got you — I can't fetch the web here, but I can explain things and give examples. What should we dive into?"
    ];
    return casualVariants[Math.floor(Math.random() * casualVariants.length)];
  }
}

function canned(key, tone) {
  const entry = CANNED[key];
  if (!entry) return "";
  // prefer exact language in CANNED; fallback to English
  const lang = currentLang in (entry[tone] || {}) ? currentLang : 'en-US';
  const txt = (entry[tone] && entry[tone][lang]) || (entry[tone] && entry[tone]['en-US']) || Object.values(entry[tone])[0];
  return txt || "";
}

/* --------- History (localStorage) --------- */
function saveToHistory(role, text) {
  const hist = JSON.parse(localStorage.getItem('talkbot_history') || '[]');
  hist.push({ role, text, timestamp: Date.now() });
  localStorage.setItem('talkbot_history', JSON.stringify(hist));
}
function loadHistory() {
  const hist = JSON.parse(localStorage.getItem('talkbot_history') || '[]');
  messagesEl.innerHTML = '';
  hist.forEach(m => appendMessage(m.text, m.role));
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
/* clear chat every refresh */
localStorage.removeItem('talkbot_history');
loadHistory();


/* --------- SpeechRecognition (mic) --------- */
function createRecognition() {
  if (!('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window)) return null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = new SR();
  r.lang = currentLang;
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    const text = e.results[0][0].transcript;
    input.value = text;
    handleSend(text);
  };
  r.onerror = (e) => { console.warn('Recognition error', e); stopMic(); };
  r.onend = () => { if (micOn) { try { r.start(); } catch (e) { console.warn(e); } } };
  return r;
}
recognition = createRecognition();

function startMic() {
  if (!recognition) { alert('Speech recognition not supported in this browser.'); return; }
  try { recognition.lang = currentLang; recognition.start(); micOn = true; micBtn.classList.add('on'); micBtn.textContent = '🎙️'; } catch (e) { console.warn(e); }
}
function stopMic() { if (recognition) recognition.stop(); micOn = false; micBtn.classList.remove('on'); micBtn.textContent = '🎤'; }

/* --------- Core: handle sending message --------- */


 async function handleSend(rawText) {
  const text = (rawText || input.value || '').trim();
  if (!text) return;

  // Hide welcome container on first message
  const welcome = document.getElementById('welcome-container');
  if (welcome && welcome.style.display !== 'none') {
    welcome.style.transition = "opacity 0.3s";
    welcome.style.opacity = 0;
    setTimeout(() => welcome.style.display = "none", 300);
  }

  // Append user message
  appendMessage(text, 'user'); 
  saveToHistory('user', text); 
  input.value = '';

  // Show typing indicator
  showTyping(true);

  // Choose reply based on canned logic and tone
 // Detect tone
const tone = detectTone(text);

// Choose reply based on canned logic
const reply = chooseReply(text, tone);

  // Small delay to simulate typing
  await new Promise(r => setTimeout(r, 600));
  showTyping(false);

  // Append bot reply
  appendMessage(reply, 'bot'); 
  saveToHistory('bot', reply);

  // Speak reply if voice enabled
  if (voiceEnabled) speak(reply);
}


/* --------- Events & UI wiring --------- */
form.addEventListener('submit', (e) => {
  e.preventDefault();
  handleSend();
});
quickBtns.forEach(b => b.addEventListener('click', () => {
  const q = b.dataset.q;
  input.value = q;
  handleSend(q);
}));

langSelect.addEventListener('change', () => {
  currentLang = langSelect.value; localStorage.setItem('talkbot_lang', currentLang);
  if (recognition) recognition.lang = currentLang;
  populateVoiceSelect();
});

voiceSelect.addEventListener('change', () => {
  selectedVoiceURI = voiceSelect.value; localStorage.setItem('talkbot_voice', selectedVoiceURI);
});

voiceEnabledCheckbox.addEventListener('change', () => {
  voiceEnabled = voiceEnabledCheckbox.checked; localStorage.setItem('talkbot_voice_enabled', JSON.stringify(voiceEnabled));
});

micBtn.addEventListener('click', () => {
  if (!recognition) { alert('Speech recognition not supported in this browser.'); return; }
  if (micOn) stopMic(); else startMic();
});

themeBtn.addEventListener('click', () => { document.body.classList.toggle('light'); });

// initialize controls from saved state
voiceEnabledCheckbox.checked = voiceEnabled;
langSelect.value = currentLang;
if (selectedVoiceURI) voiceSelect.value = selectedVoiceURI;

// ensure voice list loaded
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.onvoiceschanged = populateVoiceSelect;
  populateVoiceSelect();
} else {
  voiceSelect.innerHTML = '<option value="">(No voices)</option>';
}

// expose simple debug API
window._talkbot = { handleSend, loadHistory, saveToHistory, detectTone };

/* --------- Done --------- */
console.log('TalkBot loaded — tone-aware replies ready.');
document.addEventListener("DOMContentLoaded", () => {
  const welcomeContainer = document.getElementById("welcome-container");
  const userInput = document.getElementById("user-input");

  // Hide the welcome message when user clicks or types
  const hideWelcome = () => {
    welcomeContainer.style.transition = "opacity 0.5s";
    welcomeContainer.style.opacity = 0;
    setTimeout(() => welcomeContainer.style.display = "none", 500);
  };

  userInput.addEventListener("focus", hideWelcome);
});

