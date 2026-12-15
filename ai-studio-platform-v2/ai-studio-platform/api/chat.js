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
    const { messages = [], media = null, mode = "chat" } = body;

    const ai = new GoogleGenAI({ apiKey });
    const contents = [];

    for (const msg of messages) {
      if (!msg || !msg.content) continue;
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: String(msg.content) }]
      });
    }

    if (media && media.data && media.mimeType) {
      const base64Clean = String(media.data).includes(",")
        ? String(media.data).split(",")[1]
        : String(media.data);

      const mediaPart = {
        inlineData: {
          mimeType: media.mimeType,
          data: base64Clean
        }
      };

      const lastIndex = contents.length - 1;
      if (lastIndex >= 0 && contents[lastIndex].role === "user") {
        contents[lastIndex].parts.push(mediaPart);
      } else {
        contents.push({
          role: "user",
          parts: [{ text: "قم بتحليل هذا الملف بدقة ووضوح." }, mediaPart]
        });
      }
    }

    if (contents.length === 0) {
      return res.status(400).json({ error: "لم يتم إرسال أي نص أو ملف للمعالجة." });
    }

    const systemInstruction =
      mode === "video_studio"
        ? "أنت مساعد متخصص في إخراج وتوليد المشاهد والسيناريوهات المرئية. قدم وصفاً بصرياً دقيقاً للمشهد، حركة الكاميرا، الإضاءة، والمدة، وأسئلة متابعة لتحسين المشهد."
        : mode === "image_studio"
        ? "أنت مساعد متخصص في تصميم وتوليد الصور. ساعد المستخدم في صياغة وصف بصري دقيق وتحسين تفاصيل الصورة."
        : "أنت مساعد ذكاء اصطناعي عملي وواضح. أجب بدقة ومنهجية، وساعد في كتابة الأكواد، تحليل الصور والفيديو، وصياغة طلبات توليد الصور والفيديو عند الحاجة.";

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
      config: { systemInstruction }
    });

    const text =
      response?.text ||
      response?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() ||
      "لم يتم إرجاع نص من النموذج.";

    return res.status(200).json({ text });
  } catch (err) {
    console.error("Chat API error:", err);
    return res.status(500).json({
      error: err?.message || "حدث خطأ أثناء الاتصال بخدمة Gemini."
    });
  }
}
