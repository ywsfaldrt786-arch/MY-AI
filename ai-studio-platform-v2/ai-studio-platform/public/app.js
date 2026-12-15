const STORAGE_KEY = "ai_studio_saved_conversations_v1";
const SETTINGS_KEY = "ai_studio_settings_v1";

const state = {
  conversations: [],
  activeId: null,
  attachment: null,
  brandName: "AI STUDIO",
  theme: "dark",
  isSending: false
};

const els = {
  sidebar: document.getElementById("sidebar"),
  toggleSidebarBtn: document.getElementById("toggleSidebarBtn"),
  brandTitle: document.getElementById("brandTitle"),
  brandNameInput: document.getElementById("brandNameInput"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  newChatBtn: document.getElementById("newChatBtn"),
  newImageSessionBtn: document.getElementById("newImageSessionBtn"),
  newVideoSessionBtn: document.getElementById("newVideoSessionBtn"),
  conversationsList: document.getElementById("conversationsList"),
  activeChatTitle: document.getElementById("activeChatTitle"),
  activeChatSubtitle: document.getElementById("activeChatSubtitle"),
  sessionModeSelect: document.getElementById("sessionModeSelect"),
  deleteChatBtn: document.getElementById("deleteChatBtn"),
  messagesContainer: document.getElementById("messagesContainer"),
  composerForm: document.getElementById("composerForm"),
  promptInput: document.getElementById("promptInput"),
  sendBtn: document.getElementById("sendBtn"),
  mediaInput: document.getElementById("mediaInput"),
  attachmentPreview: document.getElementById("attachmentPreview"),
  attachmentName: document.getElementById("attachmentName"),
  removeAttachmentBtn: document.getElementById("removeAttachmentBtn")
};

function createId() {
  return `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createConversation(mode = "chat", customTitle = null) {
  const modeTitles = {
    chat: "محادثة جديدة",
    image_studio: "جلسة توليد صور",
    video_studio: "جلسة توليد فيديو"
  };

  return {
    id: createId(),
    title: customTitle || modeTitles[mode] || "محادثة جديدة",
    mode,
    updatedAt: Date.now(),
    messages: [
      {
        role: "assistant",
        text:
          mode === "video_studio"
            ? "جلسة توليد الفيديو جاهزة. اكتب مشهد الفيديو المطلوب وسأعمل على توليده أو تجهيز تفاصيله."
            : mode === "image_studio"
            ? "جلسة توليد الصور جاهزة. اكتب وصف الصورة التي تريد إنشاءها."
            : "مرحباً. يمكنك الدردشة، إرفاق صورة أو فيديو لتحليله، أو كتابة طلب مباشر مثل: أنشئ لي صورة... أو أنشئ لي فيديو..."
      }
    ]
  };
}

function saveAll() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.conversations));
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        brandName: state.brandName,
        theme: state.theme,
        activeId: state.activeId
      })
    );
  } catch (e) {
    console.error("Storage error:", e);
  }
}

function loadAll() {
  try {
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    if (rawSettings) {
      const parsedSettings = JSON.parse(rawSettings);
      if (parsedSettings.brandName) state.brandName = parsedSettings.brandName;
      if (parsedSettings.theme) state.theme = parsedSettings.theme;
      state.activeId = parsedSettings.activeId || null;
    }

    const rawConvs = localStorage.getItem(STORAGE_KEY);
    if (rawConvs) {
      const parsedConvs = JSON.parse(rawConvs);
      if (Array.isArray(parsedConvs) && parsedConvs.length > 0) {
        state.conversations = parsedConvs;
      }
    }
  } catch (e) {
    console.error("Load error:", e);
  }

  if (state.conversations.length === 0) {
    const first = createConversation("chat", "محادثة رئيسية");
    state.conversations = [first];
    state.activeId = first.id;
  } else if (!state.conversations.some((c) => c.id === state.activeId)) {
    state.activeId = state.conversations[0].id;
  }
}

function getActiveConversation() {
  return (
    state.conversations.find((c) => c.id === state.activeId) ||
    state.conversations[0]
  );
}

function applyThemeAndBrand() {
  document.body.classList.toggle("theme-light", state.theme === "light");
  document.body.classList.toggle("theme-dark", state.theme !== "light");
  els.themeToggleBtn.textContent =
    state.theme === "light" ? "الوضع الداكن" : "الوضع الفاتح";
  els.brandTitle.textContent = state.brandName;
  els.brandNameInput.value = state.brandName;
  document.title = state.brandName;
}

function getModeLabel(mode) {
  if (mode === "video_studio") return "توليد فيديو";
  if (mode === "image_studio") return "توليد صور";
  return "محادثة ووسائط";
}

function renderSidebar() {
  els.conversationsList.innerHTML = "";
  const sorted = [...state.conversations].sort(
    (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
  );

  for (const conv of sorted) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `conv-item ${conv.id === state.activeId ? "active" : ""}`;

    const titleEl = document.createElement("span");
    titleEl.className = "conv-title";
    titleEl.textContent = conv.title;

    const metaEl = document.createElement("span");
    metaEl.className = "conv-meta";
    metaEl.textContent = getModeLabel(conv.mode);

    btn.appendChild(titleEl);
    btn.appendChild(metaEl);

    btn.addEventListener("click", () => {
      state.activeId = conv.id;
      saveAll();
      renderAll();
    });

    els.conversationsList.appendChild(btn);
  }
}

function renderMessages() {
  const conv = getActiveConversation();
  els.activeChatTitle.textContent = conv.title;
  els.sessionModeSelect.value = conv.mode || "chat";

  if (conv.mode === "video_studio") {
    els.activeChatSubtitle.textContent =
      "جلسة مستقلة لتوليد الفيديو — اكتب مشهد الفيديو المطلوب";
  } else if (conv.mode === "image_studio") {
    els.activeChatSubtitle.textContent =
      "جلسة مستقلة لتوليد الصور — اكتب وصف الصورة المطلوبة";
  } else {
    els.activeChatSubtitle.textContent =
      "محادثة وتحليل وسائط — اكتب (أنشئ لي صورة/فيديو) لتوليدها مباشرة";
  }

  els.messagesContainer.innerHTML = "";

  for (const msg of conv.messages) {
    const card = document.createElement("div");
    card.className = `message-card ${msg.role === "user" ? "user" : "assistant"}`;

    const roleLabel = document.createElement("div");
    roleLabel.className = "message-role";
    roleLabel.textContent = msg.role === "user" ? "أنت" : state.brandName;
    card.appendChild(roleLabel);

    if (msg.attachmentName) {
      const attNote = document.createElement("div");
      attNote.className = "conv-meta";
      attNote.textContent = `ملف مرفق: ${msg.attachmentName}`;
      card.appendChild(attNote);
    }

    if (msg.imageUrl) {
      const img = document.createElement("img");
      img.src = msg.imageUrl;
      img.alt = "صورة مولدة";
      img.className = "message-media-img";
      card.appendChild(img);
    }

    if (msg.videoUrl) {
      const vid = document.createElement("video");
      vid.src = msg.videoUrl;
      vid.controls = true;
      vid.className = "message-media-video";
      card.appendChild(vid);
    }

    if (msg.text) {
      const textEl = document.createElement("div");
      textEl.className = "message-text";
      textEl.textContent = msg.text;
      card.appendChild(textEl);
    }

    els.messagesContainer.appendChild(card);
  }

  els.messagesContainer.scrollTop = els.messagesContainer.scrollHeight;
}

function renderAll() {
  applyThemeAndBrand();
  renderSidebar();
  renderMessages();
}

function detectInlineMediaIntent(text, mode) {
  const normalized = String(text || "").trim();
  const lower = normalized.toLowerCase();

  const videoPatterns = [
    "انشئ لي فيديو",
    "أنشئ لي فيديو",
    "اعمل لي فيديو",
    "سوي لي فيديو",
    "ولد لي فيديو",
    "ولّد لي فيديو",
    "توليد فيديو",
    "create a video",
    "generate a video",
    "make a video"
  ];

  const imagePatterns = [
    "انشئ لي صورة",
    "أنشئ لي صورة",
    "اعمل لي صورة",
    "سوي لي صورة",
    "ولد لي صورة",
    "ولّد لي صورة",
    "ارسم لي",
    "توليد صورة",
    "create an image",
    "generate an image",
    "draw "
  ];

  if (mode === "video_studio" || videoPatterns.some((p) => normalized.includes(p) || lower.includes(p))) {
    return "video";
  }

  if (mode === "image_studio" || imagePatterns.some((p) => normalized.includes(p) || lower.includes(p))) {
    return "image";
  }

  return null;
}

function cleanMediaPrompt(text, mediaType) {
  let cleaned = String(text || "").trim();
  const prefixes =
    mediaType === "video"
      ? [
          "انشئ لي فيديو عن",
          "أنشئ لي فيديو عن",
          "انشئ لي فيديو",
          "أنشئ لي فيديو",
          "اعمل لي فيديو عن",
          "اعمل لي فيديو",
          "سوي لي فيديو",
          "ولد لي فيديو",
          "ولّد لي فيديو"
        ]
      : [
          "انشئ لي صورة عن",
          "أنشئ لي صورة عن",
          "انشئ لي صورة",
          "أنشئ لي صورة",
          "اعمل لي صورة عن",
          "اعمل لي صورة",
          "سوي لي صورة",
          "ولد لي صورة",
          "ولّد لي صورة",
          "ارسم لي"
        ];

  for (const prefix of prefixes) {
    if (cleaned.startsWith(prefix)) {
      cleaned = cleaned.slice(prefix.length).trim();
      break;
    }
  }

  return cleaned || text.trim();
}

async function handleSend(e) {
  e.preventDefault();
  if (state.isSending) return;

  const rawText = els.promptInput.value.trim();
  const currentAttachment = state.attachment;

  if (!rawText && !currentAttachment) return;

  const conv = getActiveConversation();
  if (rawText && (conv.title === "محادثة جديدة" || conv.title === "جلسة توليد صور" || conv.title === "جلسة توليد فيديو")) {
    conv.title = rawText.slice(0, 32);
  }

  const userMsg = {
    role: "user",
    text: rawText || "تحليل الملف المرفق",
    attachmentName: currentAttachment ? currentAttachment.name : null
  };

  conv.messages.push(userMsg);
  conv.updatedAt = Date.now();

  els.promptInput.value = "";
  state.attachment = null;
  els.mediaInput.value = "";
  els.attachmentPreview.classList.add("hidden");
  els.attachmentName.textContent = "";

  saveAll();
  renderAll();

  state.isSending = true;
  els.sendBtn.disabled = true;

  try {
    const mediaIntent = !currentAttachment
      ? detectInlineMediaIntent(rawText, conv.mode)
      : null;

    if (mediaIntent === "image" || mediaIntent === "video") {
      const mediaPrompt = cleanMediaPrompt(rawText, mediaIntent);
      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mediaIntent,
          prompt: mediaPrompt
        })
      });

      const rawBody = await res.text();
      let data;
      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error(rawBody || "رد غير صالح من السيرفر.");
      }

      if (!res.ok) {
        throw new Error(data.error || "تعذر الاتصال بسيرفر الوسائط.");
      }

      conv.messages.push({
        role: "assistant",
        text: data.text || "تم التنفيذ.",
        imageUrl: data.imageUrl || null,
        videoUrl: data.videoUrl || null
      });
    } else {
      const historyPayload = conv.messages
        .filter((m) => m.text)
        .slice(-14)
        .map((m) => ({
          role: m.role,
          content: m.text
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: conv.mode,
          messages: historyPayload,
          media: currentAttachment
            ? {
                name: currentAttachment.name,
                mimeType: currentAttachment.mimeType,
                data: currentAttachment.dataUrl
              }
            : null
        })
      });

      const rawBody = await res.text();
      let data;
      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error(rawBody || "رد غير صالح من السيرفر.");
      }

      if (!res.ok) {
        throw new Error(data.error || "تعذر الاتصال بالسيرفر.");
      }

      conv.messages.push({
        role: "assistant",
        text: data.text || "لم يصل رد."
      });
    }
  } catch (err) {
    conv.messages.push({
      role: "assistant",
      text: `تعذر الاتصال بالسيرفر أو إتمام الطلب: ${err.message || "خطأ غير معروف"}`
    });
  } finally {
    conv.updatedAt = Date.now();
    state.isSending = false;
    els.sendBtn.disabled = false;
    saveAll();
    renderAll();
  }
}

function bindEvents() {
  els.toggleSidebarBtn.addEventListener("click", () => {
    els.sidebar.classList.toggle("collapsed");
  });

  els.themeToggleBtn.addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    saveAll();
    applyThemeAndBrand();
  });

  els.brandNameInput.addEventListener("input", (e) => {
    state.brandName = e.target.value.trim() || "AI STUDIO";
    saveAll();
    applyThemeAndBrand();
    renderMessages();
  });

  els.newChatBtn.addEventListener("click", () => {
    const conv = createConversation("chat", "محادثة جديدة");
    state.conversations.unshift(conv);
    state.activeId = conv.id;
    saveAll();
    renderAll();
  });

  els.newImageSessionBtn.addEventListener("click", () => {
    const conv = createConversation("image_studio", "جلسة توليد صور");
    state.conversations.unshift(conv);
    state.activeId = conv.id;
    saveAll();
    renderAll();
  });

  els.newVideoSessionBtn.addEventListener("click", () => {
    const conv = createConversation("video_studio", "جلسة توليد فيديو");
    state.conversations.unshift(conv);
    state.activeId = conv.id;
    saveAll();
    renderAll();
  });

  els.sessionModeSelect.addEventListener("change", (e) => {
    const conv = getActiveConversation();
    conv.mode = e.target.value;
    conv.updatedAt = Date.now();
    saveAll();
    renderAll();
  });

  els.deleteChatBtn.addEventListener("click", () => {
    if (state.conversations.length <= 1) {
      const fresh = createConversation("chat", "محادثة جديدة");
      state.conversations = [fresh];
      state.activeId = fresh.id;
    } else {
      state.conversations = state.conversations.filter((c) => c.id !== state.activeId);
      state.activeId = state.conversations[0].id;
    }
    saveAll();
    renderAll();
  });

  els.mediaInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      state.attachment = {
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        dataUrl: reader.result
      };
      els.attachmentName.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
      els.attachmentPreview.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  els.removeAttachmentBtn.addEventListener("click", () => {
    state.attachment = null;
    els.mediaInput.value = "";
    els.attachmentPreview.classList.add("hidden");
    els.attachmentName.textContent = "";
  });

  els.promptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      els.composerForm.requestSubmit();
    }
  });

  els.composerForm.addEventListener("submit", handleSend);
}

loadAll();
bindEvents();
renderAll();
