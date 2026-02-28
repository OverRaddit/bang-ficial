const express = require("express");
const { generateImage } = require("../lib/gemini");

const router = express.Router();

router.post("/", async (req, res) => {
  const { roomImage, furnitureItems, generalHint, model, mode } = req.body;

  if (!roomImage || !roomImage.data) {
    return res.status(400).json({
      error: "roomImage with base64 data is required",
    });
  }

  if (!Array.isArray(furnitureItems) || furnitureItems.length === 0) {
    return res.status(400).json({
      error: "furnitureItems array with at least one item is required",
    });
  }

  for (let i = 0; i < furnitureItems.length; i++) {
    const item = furnitureItems[i];
    if (!item.image || !item.image.data) {
      return res.status(400).json({
        error: `furnitureItems[${i}] is missing image data`,
      });
    }
  }

  try {
    const result = await generateImage({
      roomImage,
      furnitureItems,
      generalHint: generalHint || "",
      model: model || "",
      mode: mode || "interior",
    });

    return res.json({
      success: true,
      text: result.text,
      image: result.image,
    });
  } catch (err) {
    console.error("Gemini API error:", err);
    return res.status(500).json({
      error: "Failed to generate image",
      detail: err.message,
    });
  }
});

module.exports = router;
