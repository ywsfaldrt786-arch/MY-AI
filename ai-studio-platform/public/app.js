const chatFeed = document.getElementById('chatFeed');
const welcomeBox = document.getElementById('welcomeBox');
const composerForm = document.getElementById('composerForm');
const promptInput = document.getElementById('promptInput');
const sendBtn = document.getElementById('sendBtn');
const attachBtn = document.getElementById('attachBtn');
const mediaInput = document.getElementById('mediaInput');
const attachmentPreview = document.getElementById('attachmentPreview');
const attachmentName = document.getElementById('attachmentName');
const attachmentBadge = document.getElementById('attachmentBadge');
const removeAttachmentBtn = document.getElementById('removeAttachmentBtn');
const themeToggle = document.getElementById('themeToggle');
const themeLabel = document.getElementById('themeLabel');
const brandInput = document.getElementById('brandInput');
const brandNameDisplay = document.getElementById('brandNameDisplay');
const welcomeHeading = document.getElementById('welcomeHeading');
const modeButtons = document.querySelectorAll('.mode-btn');
const currentModeTitle = document.getElementById('currentModeTitle');
const hintText = document.getElementById('hintText');
const clearChatBtn = document.getElementById('clearChatBtn');
const newChatBtn = document.getElementById('newChatBtn');
const sidebar = document.getElementById('sidebar');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');

let currentMode = 'chat';
let attachedMedia = null;
let conversationHistory = [];

// استرجاع الاسم والمظهر المحفوظ
const savedBrand = localStorage.getItem('ai_brand_name') || 'AI STUDIO';
brandNameDisplay.textContent = savedBrand;
brandInput.value = savedBrand;
welcomeHeading.textContent = `مرحباً بك في ${savedBrand}`;

const savedTheme = localStorage.getItem('ai_theme') || 'dark';
if (savedTheme === 'light') {
  document.documentElement.classList.add('light');
  themeLabel.textContent = 'الوضع الداكن';
}

brandInput.addEventListener('input', (e) => {
  const val = e.target.value.trim() || 'AI STUDIO';
  brandNameDisplay.textContent = val;
  welcomeHeading.textContent = `مرحباً بك في ${val}`;
  localStorage.setItem('ai_brand_name', val);
});

themeToggle.addEventListener('click', () => {
  const isLight = document.documentElement.classList.toggle('light');
  localStorage.setItem('ai_theme', isLight ? 'light' : 'dark');
  themeLabel.textContent = isLight ? 'الوضع الداكن' : 'الوضع الفاتح';
});

mobileMenuBtn.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

function switchMode(mode) {
  currentMode = mode;
  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  sidebar.classList.remove('open');

  if (mode === 'chat') {
    currentModeTitle.textContent = 'المحادثة الذكية وتحليل الصور والفيديو';
    promptInput.placeholder = 'اكتب رسالتك هنا، أو ارفع صورة / فيديو لتحليله...';
    attachBtn.style.display = 'grid';
    hintText.textContent = 'يدعم تحليل الصور والفيديو (حتى 12 ميجابايت للملف الواحد)';
  } else if (mode === 'image') {
    currentModeTitle.textContent = 'استوديو توليد الصور بالذكاء الاصطناعي';
    promptInput.placeholder = 'صف الصورة التي تريد إنشاءها بالتفصيل...';
    attachBtn.style.display = 'none';
    clearAttachment();
    hintText.textContent = 'اكتب وصفاً واضحاً باللغة العربية أو الإنجليزية للحصول على أفضل نتيجة';
  } else if (mode === 'video') {
    currentModeTitle.textContent = 'استوديو توليد الفيديو بالذكاء الاصطناعي';
    promptInput.placeholder = 'صف مشهد الفيديو الذي تريد إنتاجه...';
    attachBtn.style.display = 'none';
    clearAttachment();
    hintText.textContent = 'يستغرق توليد الفيديو بضع ثوانٍ للمعالجة';
  }
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    if (chip.dataset.modeSwitch) {
      switchMode(chip.dataset.modeSwitch);
      promptInput.focus();
    } else if (chip.dataset.prompt) {
      promptInput.value = chip.dataset.prompt;
      composerForm.dispatchEvent(new Event('submit'));
    }
  });
});

// رفع الصور والفيديو للتحليل
attachBtn.addEventListener('click', () => mediaInput.click());

mediaInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const maxBytes = 12 * 1024 * 1024;
  if (file.size > maxBytes) {
    alert('حجم الملف كبير جداً. الحد الأقصى المسموح به هو 12 ميجابايت.');
    mediaInput.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const base64Data = reader.result.split(',')[1];
    attachedMedia = {
      data: base64Data,
      mimeType: file.type,
      name: file.name,
      previewUrl: reader.result
    };
    attachmentBadge.textContent = file.type.startsWith('video/') ? 'فيديو' : 'صورة';
    attachmentName.textContent = file.name;
    attachmentPreview.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
});

function clearAttachment() {
  attachedMedia = null;
  mediaInput.value = '';
  attachmentPreview.classList.add('hidden');
}

removeAttachmentBtn.addEventListener('click', clearAttachment);

function appendMessage(role, text, mediaObj = null) {
  if (welcomeBox) welcomeBox.style.display = 'none';

  const div = document.createElement('div');
  div.className = `msg ${role}`;

  const meta = document.createElement('div');
  meta.className = 'msg-meta';
  meta.textContent = role === 'user' ? 'أنت' : brandNameDisplay.textContent;
  div.appendChild(meta);

  if (text) {
    const p = document.createElement('div');
    p.textContent = text;
    div.appendChild(p);
  }

  if (mediaObj) {
    if (mediaObj.type === 'image' || (mediaObj.mimeType && mediaObj.mimeType.startsWith('image/'))) {
      const img = document.createElement('img');
      img.src = mediaObj.url || mediaObj.previewUrl;
      div.appendChild(img);

      if (mediaObj.url) {
        const a = document.createElement('a');
        a.href = mediaObj.url;
        a.download = 'generated-image.jpg';
        a.className = 'download-link';
        a.textContent = 'تحميل الصورة';
        div.appendChild(a);
      }
    } else if (mediaObj.type === 'video' || (mediaObj.mimeType && mediaObj.mimeType.startsWith('video/'))) {
      const vid = document.createElement('video');
      vid.src = mediaObj.url || mediaObj.previewUrl;
      vid.controls = true;
      div.appendChild(vid);

      if (mediaObj.url) {
        const a = document.createElement('a');
        a.href = mediaObj.url;
        a.download = 'generated-video.mp4';
        a.className = 'download-link';
        a.textContent = 'تحميل الفيديو';
        div.appendChild(a);
      }
    }
  }

  chatFeed.appendChild(div);
  chatFeed.scrollTop = chatFeed.scrollHeight;
  return div;
}

promptInput.addEventListener('input', () => {
  promptInput.style.height = 'auto';
  promptInput.style.height = Math.min(promptInput.scrollHeight, 150) + 'px';
});

promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    composerForm.dispatchEvent(new Event('submit'));
  }
});

composerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = promptInput.value.trim();
  if (!text && !attachedMedia) return;

  const currentMedia = attachedMedia;
  appendMessage('user', text, currentMedia);

  promptInput.value = '';
  promptInput.style.height = 'auto';
  clearAttachment();
  sendBtn.disabled = true;

  const loadingMsg = appendMessage(
    'ai',
    currentMode === 'video'
      ? 'جاري إنتاج الفيديو بالذكاء الاصطناعي، يرجى الانتظار...'
      : currentMode === 'image'
      ? 'جاري رسم وتوليد الصورة...'
      : 'جاري التفكير والتحليل...'
  );

  try {
    if (currentMode === 'chat') {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: conversationHistory,
          media: currentMedia ? { data: currentMedia.data, mimeType: currentMedia.mimeType } : null,
          assistantName: brandNameDisplay.textContent
        })
      });
      const data = await res.json();
      loadingMsg.remove();

      if (!res.ok) {
        appendMessage('ai', `تنبيه: ${data.error || 'حدث خطأ غير متوقع.'}`);
      } else {
        appendMessage('ai', data.reply);
        conversationHistory.push({ role: 'user', text });
        conversationHistory.push({ role: 'model', text: data.reply });
      }
    } else {
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: currentMode,
          prompt: text
        })
      });
      const data = await res.json();
      loadingMsg.remove();

      if (!res.ok) {
        appendMessage('ai', `تنبيه: ${data.error || 'تعذر إنشاء الوسائط.'}`);
      } else if (data.pending) {
        appendMessage('ai', data.message);
      } else {
        appendMessage('ai', 'تم إنشاء الملف بنجاح:', data);
      }
    }
  } catch (err) {
    loadingMsg.remove();
    appendMessage('ai', 'تعذر الاتصال بالسيرفر. تأكد من اتصالك بالإنترنت أو إعدادات الاستضافة.');
  } finally {
    sendBtn.disabled = false;
    promptInput.focus();
  }
});

function resetChat() {
  conversationHistory = [];
  clearAttachment();
  chatFeed.innerHTML = '';
  chatFeed.appendChild(welcomeBox);
  welcomeBox.style.display = 'block';
}

clearChatBtn.addEventListener('click', resetChat);
newChatBtn.addEventListener('click', resetChat);
