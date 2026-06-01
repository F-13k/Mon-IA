const STORAGE_KEY = "f13-ia-conversations";
const PROFILE_KEY = "f13-ia-profile";
const REVIEWS_KEY = "f13-ia-reviews";

const state = {
  conversations: load(STORAGE_KEY, []),
  profile: load(PROFILE_KEY, { username: "Agent_F13" }),
  reviews: load(REVIEWS_KEY, [
    { username: "Stark_Core", rating: "5", comment: "Excellent traitement du code asynchrone sur Mistral-Nemo !" }
  ]),
  activeId: null,
  mode: "chat",
  tone: "balanced",
  currentBase64Image: null // Stocke l'image chargée temporairement
};

const els = {
  sidebar: document.querySelector("#sidebar"),
  navItems: document.querySelectorAll(".nav-item"),
  sections: document.querySelectorAll(".content-section"),
  newChat: document.querySelector("#btnSearcher"),
  clearAll: document.querySelector("#clearAll"),
  messages: document.querySelector("#messages"),
  composer: document.querySelector("#composer"),
  prompt: document.querySelector("#prompt"),
  chatTitle: document.querySelector("#chatTitle"),
  chatSubtitle: document.querySelector("#chatSubtitle"),
  modeSelector: document.querySelector("#modeSelector"),
  toneSelector: document.querySelector("#toneSelector"),
  toggleSidebar: document.querySelector("#toggleSidebar"),
  modelIndicator: document.querySelector("#modelIndicator"),
  
  // Vision Éléments
  imageInput: document.querySelector("#imageInput"),
  imagePreviewContainer: document.querySelector("#imagePreviewContainer"),
  imagePreview: document.querySelector("#imagePreview"),
  btnRemoveImage: document.querySelector("#btnRemoveImage"),

  // Profil & Avis
  profileForm: document.querySelector("#profileForm"),
  usernameInput: document.querySelector("#usernameInput"),
  profileStatus: document.querySelector("#profileStatus"),
  reviewForm: document.querySelector("#reviewForm"),
  reviewRating: document.querySelector("#reviewRating"),
  reviewComment: document.querySelector("#reviewComment"),
  reviewsList: document.querySelector("#reviewsList")
};

init();

function init() {
  if (!state.conversations.length) {
    createConversation("F.13 Session Initiale");
  } else {
    state.activeId = state.conversations[0].id;
  }

  if (els.usernameInput) els.usernameInput.value = state.profile.username;
  updateProfileStatus();

  if (els.modeSelector) els.modeSelector.value = state.mode;
  if (els.toneSelector) els.toneSelector.value = state.tone;

  bindEvents();
  render();
  renderReviews();
}

function bindEvents() {
  els.navItems.forEach(item => {
    item.addEventListener("click", () => {
      els.navItems.forEach(nav => nav.classList.remove("active"));
      item.classList.add("active");
      
      const targetSectionId = `section-${item.dataset.target}`;
      els.sections.forEach(sec => {
        sec.classList.toggle("active", sec.id === targetSectionId);
      });

      if (item.dataset.target === "searcher" && !state.conversations.length) {
        createConversation("Nouvelle recherche F.13");
      }
    });
  });

  els.clearAll.addEventListener("click", () => {
    state.conversations = [];
    createConversation("Nouvelle recherche F.13");
    saveConversations();
    render();
  });

  if (els.modeSelector) {
    els.modeSelector.addEventListener("change", (e) => {
      state.mode = e.target.value;
      updateModelIndicator();
      updatePlaceholder();
    });
  }

  if (els.toneSelector) {
    els.toneSelector.addEventListener("change", (e) => {
      state.tone = e.target.value;
    });
  }
  // Ajoute ceci dans la fonction bindEvents de app.js
const upgradeBtn = document.querySelector('[data-price-id="price_1TcrGAHRoUBvgI1eegDZ27C4"]');
if (upgradeBtn) {
  upgradeBtn.addEventListener("click", () => {
    // Ici, tu appelles l'URL de paiement Stripe
    window.location.href = "https://buy.stripe.com/test_dRm00j5cT3V75Vfe2udAk00";
  });
}

  // Intercepter l'ajout d'une image
  if (els.imageInput) {
    els.imageInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function(event) {
        state.currentBase64Image = event.target.result;
        if (els.imagePreview) els.imagePreview.src = event.target.result;
        if (els.imagePreviewContainer) els.imagePreviewContainer.style.display = "block";
        
        // Force le mode Vision automatiquement à l'ajout de l'image
        state.mode = "vision";
        if (els.modeSelector) els.modeSelector.value = "vision";
        updateModelIndicator();
      };
      reader.readAsDataURL(file);
    });
  }

  // Retirer l'image
  if (els.btnRemoveImage) {
    els.btnRemoveImage.addEventListener("click", () => {
      resetImageUpload();
    });
  }

  els.composer.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage();
  });

  els.prompt.addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      sendMessage();
    }
  });

  if (els.toggleSidebar) {
    els.toggleSidebar.addEventListener("click", () => {
      els.sidebar.classList.toggle("open");
    });
  }

  if (els.profileForm) {
    els.profileForm.addEventListener("submit", event => {
      event.preventDefault();
      state.profile.username = els.usernameInput.value.trim() || "Anonyme";
      localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
      updateProfileStatus();
      render(); 
    });
  }

  if (els.reviewForm) {
    els.reviewForm.addEventListener("submit", event => {
      event.preventDefault();
      const rating = els.reviewRating.value;
      const comment = els.reviewComment.value.trim();
      if (!comment) return;

      state.reviews.unshift({ username: state.profile.username, rating, comment });
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(state.reviews));
      els.reviewComment.value = "";
      renderReviews();
    });
  }
}

function resetImageUpload() {
  state.currentBase64Image = null;
  if (els.imageInput) els.imageInput.value = "";
  if (els.imagePreviewContainer) els.imagePreviewContainer.style.display = "none";
  if (els.imagePreview) els.imagePreview.src = "";
}

function updateModelIndicator() {
  if (!els.modelIndicator) return;
  if (state.mode === "vision" || state.currentBase64Image) {
    els.modelIndicator.textContent = "llava:local (Vision)";
  } else {
    els.modelIndicator.textContent = "mistral-nemo:local";
  }
}

function createConversation(title) {
  const conversation = {
    id: crypto.randomUUID(),
    title,
    createdAt: Date.now(),
    messages: []
  };
  state.conversations.unshift(conversation);
  state.activeId = conversation.id;
  saveConversations();
  return conversation;
}

function activeConversation() {
  return state.conversations.find(chat => chat.id === state.activeId);
}

async function sendMessage() {
  const text = els.prompt.value.trim();
  if (!text && !state.currentBase64Image) return;

  const chat = activeConversation();
  const attachedImage = state.currentBase64Image;

  chat.messages.push({ 
    role: "user", 
    content: text || "Analyse de cette image / exercice joint.", 
    attachedImage: attachedImage,
    createdAt: Date.now() 
  });

  if (chat.title === "F.13 Session Initiale" || chat.title === "Nouvelle recherche F.13") {
    chat.title = text ? text.slice(0, 30) : "Analyse d'image";
  }

  els.prompt.value = "";
  resetImageUpload();
  updateModelIndicator();
  render();

  const loadingMessage = {
    role: "assistant",
    content: "⚡ F.13 IA réfléchit...",
    createdAt: Date.now(),
    isLoading: true
  };
  chat.messages.push(loadingMessage);
  render();

  try {
    const systemPrompt = buildSystemPrompt();
    const chosenModel = (state.mode === "vision" || attachedImage) ? "llava" : "mistral-nemo";
    
    const requestBody = {
      model: chosenModel,
      prompt: text || "Qu'y a-t-il sur cette image ? Résous l'exercice si présent.",
      system: systemPrompt,
      stream: false
    };

    if (attachedImage) {
      const cleanBase64 = attachedImage.split(",")[1];
      requestBody.images = [cleanBase64];
    }

    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status}`);
    }

    const data = await response.json();
    chat.messages = chat.messages.filter(msg => !msg.isLoading);
    chat.messages.push({
      role: "assistant",
      content: data.response,
      createdAt: Date.now()
    });
  } catch (error) {
    console.error(error);
    chat.messages = chat.messages.filter(msg => !msg.isLoading);
    chat.messages.push({
      role: "assistant",
      content: `❌ Erreur critique F.13 (${error.message}). Vérifie qu'Ollama tourne et que le modèle requis (llava ou mistral-nemo) est bien installé.`,
      createdAt: Date.now()
    });
  }

  saveConversations();                        
  render();
}
// Liste de tes clés valides (tu peux les mettre ici)
const KEYS_DB = ["F13-AAAA-1111", "F13-BBBB-2222", "F13-CCCC-3333"];

function validerCle(cleSaisie) {
    if (KEYS_DB.includes(cleSaisie)) {
        // La clé est valide !
        state.profile.isPremium = true; // On met à jour l'état
        state.profile.token = cleSaisie;
        saveProfile(); // Fonction que tu dois avoir pour sauvegarder le profil
        alert("Clé activée avec succès !");
        return true;
    } else {
        alert("Clé invalide.");
        return false;
    }
}

function buildSystemPrompt() {
  let modeInstruction = "";
  if (state.mode === "code") {
    modeInstruction = "Tu agis en tant que module F.13 Code, un développeur expert JS Senior. Écris du code hautement modulaire, robuste et enveloppé dans des blocs Markdown.";
  } else if (state.mode === "vision") {
    modeInstruction = "Tu es le module F.13 Vision. Tu es conçu pour lire les captures d'écran, extraire les textes des images et résoudre les exercices mathématiques ou techniques de manière pas-à-pas et très détaillée.";
  } else if (state.mode === "brainstorm") {
    modeInstruction = "Tu es le module F.13 Stratégie. Énumère des structures d'idées percutantes.";
  } else {
    modeInstruction = "Tu es F.13 IA, un agent conversationnel généraliste brillant, précis et rigoureux.";
  }

  let toneInstruction = "";
  if (state.tone === "creative") {
    toneInstruction = "Adopte une approche étendue et conceptuelle.";
  } else if (state.tone === "precise") {
    toneInstruction = "Sois extrêmement direct, concis, utilise des listes et résous l'exercice sans bavardage.";
  } else {
    toneInstruction = "Adopte une tonalité claire et professionnelle.";
  }

  return `${modeInstruction} ${toneInstruction} Utilisateur actuel : ${state.profile.username}. Tu dois impérativement répondre en Français.`;
}

function updateProfileStatus() {
  if (els.profileStatus) {
    els.profileStatus.textContent = `✓ Compte actif : Échelon local assigné à "${state.profile.username}"`;
  }
}

function renderReviews() {
  if (!els.reviewsList) return;
  els.reviewsList.innerHTML = state.reviews.map(rev => `
    <div class="review-item">
      <strong>@${escapeHtml(rev.username)}</strong>
      <span>Note : ${"⚡".repeat(parseInt(rev.rating))}</span>
      <p>${escapeHtml(rev.comment)}</p>
    </div>
  `).join("");
}

function render() {
  renderMessages();
}

function renderMessages() {
  const chat = activeConversation();
  if (!chat || !chat.messages.length) {
    els.messages.innerHTML = `
      <div class="welcome">
        <h3>Système F.13 IA Multimodal</h3>
        <p>Opérateur actif : <strong>${escapeHtml(state.profile.username)}</strong>. Vous pouvez taper une instruction ou glisser/uploader une image (exercice, code, capture) pour l'analyser.</p>
      </div>
    `;
    return;
  }

  // Récupération dynamique du nom configuré
  const userPseudo = state.profile.username || "Anonyme";

  els.messages.innerHTML = chat.messages.map(message => {
    const isUser = message.role === "user";
    const displayName = isUser ? userPseudo : "🤖 F.13 IA";
    
    return `
      <article class="message ${message.role} ${message.isLoading ? "loading" : ""}">
        <div class="avatar">${isUser ? "👤" : "🤖"}</div>
        <div class="bubble">
          <div class="message-sender" style="font-weight: 700; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; color: ${isUser ? 'var(--accent)' : '#94b8ff'};">
            ${escapeHtml(displayName)}
          </div>
          ${message.attachedImage ? `<img src="${message.attachedImage}" class="bubble-attached-img" alt="Image soumise">` : ""}
          ${formatMessage(message.content)}
        </div>
      </article>
    `;
  }).join("");
  els.messages.scrollTop = els.messages.scrollHeight;
}

function updatePlaceholder() {
  const placeholders = {
    chat: "Saisissez votre question pour l'IA F.13...",
    code: "Décrivez le script JavaScript ou la fonction à générer...",
    brainstorm: "Sujet ou thématique d'idées...",
    vision: "Posez votre question sur l'image ou l'exercice chargé..."
  };
  if(els.prompt) els.prompt.placeholder = placeholders[state.mode];
}

function formatMessage(content) {
  const parts = content.split(/(```[\s\S]*?```)/g);
  return parts.map(part => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const codeLines = part.slice(3, -3).trim().split("\n");
      if (codeLines.length > 0 && /^[a-zA-Z0-9_-]+$/.test(codeLines[0])) {
        codeLines.shift();
      }
      return `<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`;
    } else {
      return part
        .split("\n\n")
        .map(block => block.trim() ? `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>` : "")
        .join("");
    }
  }).join("");
}

function saveConversations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.conversations));
}

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}
