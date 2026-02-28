const { GoogleGenAI } = require("@google/genai");

let ai;
function getClient() {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return ai;
}

function buildInteriorPrompt(item, generalHint) {
  const lines = [
    "You are a photorealistic interior design compositor.",
    "",
    "## TASK",
    "The first image is a ROOM PHOTO. The second image is a FURNITURE PRODUCT PHOTO.",
    "Place the furniture into the room and output the EDITED room photo.",
    "",
    "## CRITICAL RULES (MUST FOLLOW)",
    "1. THE ROOM PHOTO IS SACRED — keep every pixel of the room (walls, floor, ceiling, existing furniture, lighting, colors) EXACTLY as-is. Do NOT redraw, crop, reshape, recolor, or reimagine the room.",
    "2. Output image MUST have the EXACT same dimensions, angle, and perspective as the input room photo.",
    "3. Add ONLY the specified furniture — do NOT duplicate it, do NOT add other objects.",
    "4. Match the furniture's size to the room's real-world scale and perspective (vanishing points, foreshortening).",
    "5. Match the room's lighting direction to add realistic shadows and highlights on the furniture.",
    "6. The furniture should look like it physically belongs in the room — as if photographed in place.",
    "",
    `## FURNITURE TO PLACE: ${item.name}`,
  ];

  if (item.hint) {
    lines.push(`Placement hint: ${item.hint}`);
  }
  if (generalHint) {
    lines.push(`Overall mood: ${generalHint}`);
  }

  lines.push("");
  lines.push("배치 결과에 대해 한국어로 간단히 설명해주세요.");

  return lines.join("\n");
}

function buildFashionPrompt(item, generalHint) {
  const lines = [
    "You are a photorealistic fashion styling compositor.",
    "",
    "## TASK",
    "The first image is a PERSON PHOTO. The second image is a CLOTHING PRODUCT PHOTO.",
    "Dress the person in the clothing and output the EDITED person photo.",
    "",
    "## CRITICAL RULES (MUST FOLLOW)",
    "1. THE PERSON PHOTO IS SACRED — keep the person's face, body shape, pose, skin tone, hair, and background EXACTLY as-is. Do NOT redraw, crop, reshape, recolor, or reimagine the person or background.",
    "2. Output image MUST have the EXACT same dimensions, angle, and composition as the input person photo.",
    "3. Apply ONLY the specified clothing — do NOT add other clothing items or accessories.",
    "4. Match the clothing's size to the person's body proportions naturally.",
    "5. Match the photo's lighting direction to add realistic shadows and fabric folds on the clothing.",
    "6. The clothing should look like the person is actually wearing it — natural draping, fit, and wrinkles.",
    "",
    `## CLOTHING TO APPLY: ${item.name}`,
  ];

  if (item.hint) {
    lines.push(`Styling hint: ${item.hint}`);
  }
  if (generalHint) {
    lines.push(`Overall style: ${generalHint}`);
  }

  lines.push("");
  lines.push("피팅 결과에 대해 한국어로 간단히 설명해주세요.");

  return lines.join("\n");
}

function buildPrompt(item, generalHint, mode) {
  if (mode === "fashion") {
    return buildFashionPrompt(item, generalHint);
  }
  return buildInteriorPrompt(item, generalHint);
}

const DEFAULT_MODEL = "gemini-2.5-flash-image";

// 단일 가구 배치 API 호출
async function callGemini(roomImageData, furnitureItem, promptText, modelId) {
  const parts = [
    {
      inlineData: {
        mimeType: roomImageData.mimeType || "image/jpeg",
        data: roomImageData.data,
      },
    },
    {
      inlineData: {
        mimeType: furnitureItem.image.mimeType || "image/png",
        data: furnitureItem.image.data,
      },
    },
    { text: promptText },
  ];

  const response = await getClient().models.generateContent({
    model: modelId || DEFAULT_MODEL,
    contents: [{ role: "user", parts }],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });

  const result = { text: null, image: null };

  // DEBUG: 응답 구조 확인
  const candidate = response.candidates?.[0];
  console.log('[Gemini DEBUG] finishReason:', candidate?.finishReason);
  console.log('[Gemini DEBUG] parts count:', candidate?.content?.parts?.length);
  if (candidate?.content?.parts) {
    candidate.content.parts.forEach((p, i) => {
      console.log(`[Gemini DEBUG] part[${i}]:`, p.text ? `text(${p.text.length}chars)` : p.inlineData ? `image(${p.inlineData.mimeType})` : JSON.stringify(Object.keys(p)));
    });
  } else {
    console.log('[Gemini DEBUG] No parts. Full candidate:', JSON.stringify(candidate, null, 2).slice(0, 500));
  }

  if (candidate?.content?.parts) {
    for (const part of candidate.content.parts) {
      if (part.text) {
        result.text = part.text;
      }
      if (part.inlineData) {
        result.image = {
          mimeType: part.inlineData.mimeType,
          data: part.inlineData.data,
        };
      }
    }
  }

  return result;
}

// 다중 아이템: 순차 합성
async function generateImage({ roomImage, furnitureItems, generalHint, model, mode }) {
  const total = furnitureItems.length;
  let currentRoom = roomImage;
  let lastText = null;
  const allTexts = [];

  for (let i = 0; i < total; i++) {
    const item = furnitureItems[i];
    const prompt = buildPrompt(item, generalHint, mode);

    const modelId = model || DEFAULT_MODEL;
    console.log(`[Gemini] ${mode === 'fashion' ? 'Fitting' : 'Placing'} item ${i + 1}/${total}: ${item.name} (model: ${modelId})`);

    const result = await callGemini(currentRoom, item, prompt, modelId);

    if (result.text) {
      allTexts.push(`[${item.name}] ${result.text}`);
      lastText = result.text;
    }

    if (result.image) {
      currentRoom = result.image;
    } else {
      console.warn(`[Gemini] No image returned for item ${i + 1}: ${item.name}`);
    }
  }

  return {
    text: allTexts.join("\n\n"),
    image: currentRoom === roomImage ? null : currentRoom,
  };
}

module.exports = { generateImage };
