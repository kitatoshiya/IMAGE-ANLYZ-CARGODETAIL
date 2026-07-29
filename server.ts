import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "25mb" }));

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      hasGeminiKey: !!process.env.GEMINI_API_KEY
    });
  });

  // Multimodal Gemini AI OCR Parsing Endpoint
  app.post("/api/parse-cargo", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.json({
          success: false,
          isGemini: false,
          message: "GEMINI_API_KEY is not configured"
        });
      }

      const { imageBase64 } = req.body;
      if (!imageBase64 || typeof imageBase64 !== "string") {
        return res.status(400).json({ success: false, message: "Missing imageBase64 payload" });
      }

      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const mimeType = imageBase64.match(/^data:(image\/\w+);base64,/)?.[1] || 'image/png';

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: `Analyze this cargo packing list or shipping document image with high precision.
ACCURACY & DECIMAL POINT CRITICAL RULES:
1. Pay EXTREME attention to decimal points! For example, "2.0" MUST be extracted as 2.0 (NOT 20), "1.0" MUST be 1.0 (NOT 10), "12.5" MUST be 12.5.
2. Distinguish faint dots, commas used as decimal marks, or small spaces between digits.
3. Extract all cargo line items / rows in the table.
4. Convert dimensions to CM (e.g. 1 mm = 0.1 cm, 1 m = 100 cm, 1 inch = 2.54 cm).
5. Convert weight to KG if given in lbs (1 lbs = 0.453592 kg).
6. Calculate totalWeightKg or unitWeightKg accurately based on quantity.`
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                itemNo: { type: Type.STRING, description: "Item or carton number/code" },
                description: { type: Type.STRING, description: "Cargo description or commodity" },
                qty: { type: Type.NUMBER, description: "Quantity / carton count" },
                unitWeightKg: { type: Type.NUMBER, description: "Unit gross weight in KG" },
                totalWeightKg: { type: Type.NUMBER, description: "Total gross weight in KG" },
                lengthCm: { type: Type.NUMBER, description: "Length in CM" },
                widthCm: { type: Type.NUMBER, description: "Width in CM" },
                heightCm: { type: Type.NUMBER, description: "Height in CM" },
                remarks: { type: Type.STRING, description: "Notes or packaging type" }
              },
              required: ["qty", "totalWeightKg", "lengthCm", "widthCm", "heightCm"]
            }
          }
        }
      });

      const rawText = response.text || "[]";
      let parsedItems = [];
      try {
        parsedItems = JSON.parse(rawText);
      } catch (e) {
        console.error("Failed to parse Gemini JSON response:", rawText);
      }

      return res.json({
        success: true,
        isGemini: true,
        items: parsedItems,
        rawResponse: rawText
      });

    } catch (error: any) {
      console.error("Gemini API Parse Error:", error);
      return res.json({
        success: false,
        isGemini: false,
        error: error.message || "Error processing image with Gemini AI"
      });
    }
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
