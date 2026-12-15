import { GoogleGenAI } from "@google/genai";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "متغير البيئة GEMINI_API_KEY غير مضبوط في إعدادات Vercel."
    });
  }

  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { type = "image", prompt = "" } = body;
    const cleanPrompt = String(prompt || "").trim();

    if (!cleanPrompt) {
      return res.status(400).json({ error: "يرجى كتابة وصف واضح للمحتوى المطلوب." });
    }

    const ai = new GoogleGenAI({ apiKey });

    if (type === "image") {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: cleanPrompt,
        config: {
          responseModalities: ["IMAGE", "TEXT"]
        }
      });

      const parts = response?.candidates?.[0]?.content?.parts || [];
      let imageDataUrl = null;
      let replyText = "";

      for (const part of parts) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || "image/png";
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        }
        if (part.text) {
          replyText += part.text;
        }
      }

      if (imageDataUrl) {
        return res.status(200).json({
          kind: "image",
          imageUrl: imageDataUrl,
          text: replyText.trim() || "تم توليد الصورة بنجاح."
        });
      }

      return res.status(200).json({
        kind: "text",
        text:
          replyText.trim() ||
          "لم يُرجع النموذج صورة مباشرة لهذا الوصف. جرّب صياغة الوصف بشكل أدق."
      });
    }

    if (type === "video") {
      if (typeof ai.models?.generateVideos === "function") {
        try {
          let operation = await ai.models.generateVideos({
            model: "veo-2.0-generate-001",
            prompt: cleanPrompt
          });

          let attempts = 0;
          while (!operation.done && attempts < 8) {
            await new Promise((resolve) => setTimeout(resolve, 4000));
            operation = await ai.operations.getVideosOperation({
              operation
            });
            attempts += 1;
          }

          const generatedVideo =
            operation?.response?.generatedVideos?.[0]?.video;

          if (generatedVideo?.uri) {
            const separator = generatedVideo.uri.includes("?") ? "&" : "?";
            const authenticatedUrl = `${generatedVideo.uri}${separator}key=${encodeURIComponent(
              apiKey
            )}`;

            return res.status(200).json({
              kind: "video",
              videoUrl: authenticatedUrl,
              text: "تم توليد الفيديو بنجاح."
            });
          }
        } catch (videoErr) {
          const fallbackPlan = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `المستخدم طلب توليد فيديو بالموضوع التالي: "${cleanPrompt}".
تعذر إتمام توليد ملف الفيديو المباشر عبر API (قد يتطلب حساب فوترة مفعل أو صلاحية نموذج الفيديو أو تجاوز مهلة الانتظار).
اكتب للمستخدم خطة مشهدية كاملة جاهزة (وصف اللقطات، زاوية الكاميرا، الإضاءة، الحركة، وبرومبت إنجليزي جاهز لأدوات الفيديو).`
          });

          return res.status(200).json({
            kind: "text",
            warning: videoErr?.message || "تعذر توليد ملف الفيديو مباشرة.",
            text:
              fallbackPlan?.text ||
              "تعذر توليد ملف الفيديو مباشرة على هذه الخطة."
          });
        }
      }

      const scriptResp = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `اكتب سيناريو مشاهد تفصيلياً وبرومبت إنجليزي احترافي لتوليد فيديو حول: "${cleanPrompt}".`
      });

      return res.status(200).json({
        kind: "text",
        text:
          scriptResp?.text ||
          "تم تجهيز سيناريو المشهد؛ نموذج الفيديو المباشر غير مفعّل على هذا المفتاح."
      });
    }

    return res.status(400).json({ error: "نوع الطلب غير مدعوم." });
  } catch (err) {
    console.error("Media API error:", err);
    return res.status(500).json({
      error: err?.message || "حدث خطأ أثناء معالجة طلب الوسائط."
    });
  }
}
