import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'مفتاح GEMINI_API_KEY غير مضاف في إعدادات Vercel Environment Variables.'
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const { message, history = [], media = null, assistantName = 'AI Studio' } = req.body;

    const systemInstruction = `أنت مساعد ذكاء اصطناعي احترافي، ذكي، ومتكامل باسم "${assistantName}".
قواعد العمل الأساسية:
1. افهم قصد المستخدم بدقة وسرعة، وتحدث معه بأسلوب طبيعي، ذكي، ومباشر بدون حشو أو مقدمات مملة أو إيموجيات مبالغ فيها.
2. إذا أرسل المستخدم صورة أو مقطع فيديو، قم بتحليله بعمق ودقة متناهية (المحتوى، التفاصيل، النصوص، الأخطاء، الأفكار) وأجب على سؤاله مباشرة.
3. إذا طلب المستخدم برمجة موقع أو تطبيق أو سكربت، اكتب له كوداً كاملاً، نظيفاً، وجاهزاً للتشغيل فوراً بدون اختصار.
4. كن شريكاً تقنياً وإبداعياً يقدم أفضل الحلول العملية بأوضح صيغة عربية.`;

    const contents = [];

    for (const item of history.slice(-10)) {
      if (item.text) {
        contents.push({
          role: item.role === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }]
        });
      }
    }

    const userParts = [];
    if (media && media.data && media.mimeType) {
      userParts.push({
        inlineData: {
          data: media.data,
          mimeType: media.mimeType
        }
      });
    }
    userParts.push({
      text: message || (media ? 'حلل هذا الملف بالتفصيل واشرح ما فيه.' : 'مرحباً')
    });

    contents.push({
      role: 'user',
      parts: userParts
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    return res.status(200).json({
      reply: response.text || 'لم يتم استلام رد نصي من النموذج.'
    });
  } catch (error) {
    console.error('Chat API Error:', error);
    return res.status(500).json({
      error: error.message || 'حدث خطأ أثناء المعالجة.'
    });
  }
}
