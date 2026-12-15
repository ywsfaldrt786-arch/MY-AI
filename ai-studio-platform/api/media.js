import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'مفتاح GEMINI_API_KEY غير مضاف في إعدادات Vercel.'
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const { type, prompt } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'يرجى كتابة وصف للصورة أو الفيديو المطلوب.' });
    }

    if (type === 'image') {
      const response = await ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '16:9'
        }
      });

      const base64Image = response.generatedImages?.[0]?.image?.imageBytes;
      if (!base64Image) {
        return res.status(500).json({ error: 'تعذر توليد الصورة، حاول بوصف مختلف.' });
      }

      return res.status(200).json({
        type: 'image',
        url: `data:image/jpeg;base64,${base64Image}`
      });
    }

    if (type === 'video') {
      let operation = await ai.models.generateVideos({
        model: 'veo-2.0-generate-001',
        prompt: prompt,
        config: {
          aspectRatio: '16:9',
          personGeneration: 'allow_adult'
        }
      });

      let attempts = 0;
      while (!operation.done && attempts < 10) {
        await new Promise((resolve) => setTimeout(resolve, 4500));
        operation = await ai.operations.getVideosOperation({ operation });
        attempts++;
      }

      if (!operation.done) {
        return res.status(202).json({
          pending: true,
          message: 'الفيديو قيد المعالجة ويستغرق وقتاً أطول من مهلة السيرفر المجاني، جرّب وصفاً أقصر أو استخدم مفتاح API مفعل عليه الفوترة.'
        });
      }

      const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!videoUri) {
        return res.status(500).json({ error: 'لم يتم إرجاع رابط الفيديو من النموذج.' });
      }

      const videoRes = await fetch(`${videoUri}&key=${apiKey}`);
      const buffer = Buffer.from(await videoRes.arrayBuffer());
      const base64Video = buffer.toString('base64');

      return res.status(200).json({
        type: 'video',
        url: `data:video/mp4;base64,${base64Video}`
      });
    }

    return res.status(400).json({ error: 'نوع الوسائط غير مدعوم.' });
  } catch (error) {
    console.error('Media API Error:', error);
    return res.status(500).json({
      error: error.message || 'تعذر إنشاء الوسائط. تأكد من تفعيل صلاحيات النموذج في مفتاح API.'
    });
  }
}
