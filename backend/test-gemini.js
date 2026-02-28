/**
 * Gemini 이미지 생성 API 테스트
 * 사용법: node test-gemini.js [모델명]
 * 예시:   node test-gemini.js gemini-2.0-flash-exp-image-generation
 */
require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");
const fs = require("fs");
const path = require("path");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const DEFAULT_MODEL = "gemini-2.0-flash-exp-image-generation";

async function ensureTestImage() {
  const p = path.join(__dirname, "test-room.jpg");
  if (fs.existsSync(p)) return fs.readFileSync(p).toString("base64");

  console.log("테스트 이미지 다운로드 중...");
  const res = await fetch(
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=400&q=80"
  );
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(p, buf);
  console.log(`저장됨: ${p} (${buf.length} bytes)\n`);
  return buf.toString("base64");
}

async function testGenerate(modelName, imageBase64) {
  console.log(`\n모델: ${modelName}`);
  console.log(`이미지: ${(imageBase64.length / 1024).toFixed(0)}KB`);
  console.log("요청 중...\n");

  const startTime = Date.now();
  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: { mimeType: "image/jpeg", data: imageBase64 },
          },
          {
            text: "이 방 사진에 파란색 소파를 하나 자연스럽게 배치한 이미지를 생성해주세요.",
          },
        ],
      },
    ],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`✅ 성공! (${elapsed}s)\n`);

  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.text) console.log("텍스트:", part.text);
      if (part.inlineData) {
        const kb = (part.inlineData.data.length / 1024).toFixed(0);
        console.log(`이미지: ${part.inlineData.mimeType}, ${kb}KB`);
        const outPath = path.join(__dirname, "test-output.png");
        fs.writeFileSync(
          outPath,
          Buffer.from(part.inlineData.data, "base64")
        );
        console.log(`저장됨: ${outPath}`);
      }
    }
  } else {
    console.log("응답:", JSON.stringify(response, null, 2).slice(0, 500));
  }
}

async function main() {
  const modelName = process.argv[2] || DEFAULT_MODEL;
  const imageBase64 = await ensureTestImage();
  await testGenerate(modelName, imageBase64);
}

main().catch((err) => {
  console.error(`\n❌ 실패: ${err.message}`);
  process.exit(1);
});
