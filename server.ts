import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// AI Food Analysis endpoint
app.post('/api/analyze-food', async (req, res) => {
  try {
    const { image, mimeType } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image data is required' });
    }

    const prompt = `
      Analyze this food image for a diabetic patient. 
      Pay special attention to Indian food types, cooking methods (steamed vs fried), and combinations (e.g., rice with dal and ghee).
      Estimate portions in standard terms (like "medium katori").
      
      Provide the following metrics for the entire meal shown:
      1. Glycemic Index (GI): speed of blood sugar spike (Low <55, Medium 55-70, High >70).
      2. Glycemic Load (GL): GI * actual carb quantity.
      3. Net Carbohydrates: Total carbs - fiber (g).
      4. Fiber content (g).
      5. Protein (g).
      6. Saturated fat (g).
      7. Sodium (mg).
      
      Provide 3 actionable insights for the user:
      - A spike prediction (e.g., "This meal will likely cause a moderate spike in 30-45 mins").
      - A food synergy insight (e.g., "The dal in this thali will slow down the rice absorption").
      - A portion advice (e.g., "Consider reducing rice portion by half").
      
      Include an "indianContext" field to explain specific Indian food nuances detected.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: image,
                mimeType: mimeType || 'image/jpeg'
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            itemName: { type: Type.STRING, description: "Name of the meal detected" },
            gi: { type: Type.NUMBER, description: "Estimated Glycemic Index" },
            gl: { type: Type.NUMBER, description: "Estimated Glycemic Load" },
            netCarbs: { type: Type.NUMBER, description: "Net carbohydrates in grams" },
            fiber: { type: Type.NUMBER, description: "Fiber in grams" },
            protein: { type: Type.NUMBER, description: "Protein in grams" },
            saturatedFat: { type: Type.NUMBER, description: "Saturated fat in grams" },
            sodium: { type: Type.NUMBER, description: "Sodium in milligrams" },
            insights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Actionable insights for a diabetic user"
            },
            indianContext: {
              type: Type.STRING,
              description: "Specific details about Indian food nuances detected"
            }
          },
          required: ["itemName", "gi", "gl", "netCarbs", "fiber", "protein", "saturatedFat", "sodium", "insights", "indianContext"]
        }
      }
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('AI Food Analysis Error:', error);
    res.status(500).json({ error: 'Failed to analyze meal' });
  }
});

// AI analysis endpoint (Trends)
app.post('/api/analyze-trends', async (req, res) => {
  try {
    const { readings } = req.body;

    if (!readings || !Array.isArray(readings)) {
      return res.status(400).json({ error: 'Readings array is required' });
    }

    const prompt = `
      Analyze the following blood sugar and insulin data for a diabetic patient.
      Provide insights in two categories:
      1. Pattern Detection (e.g., correlations with time, meals, or doses).
      2. Trend Alerts (e.g., rising averages, dangerous patterns).

      Data:
      ${JSON.stringify(readings)}

      Be concise, medically responsible (always suggest consulting a doctor for major changes), and encouraging.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            patterns: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Detected patterns in the user's data."
            },
            alerts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Trend alerts and warnings."
            },
            summary: {
              type: Type.STRING,
              description: "A brief overall summary of the patient's health status based on the data."
            }
          },
          required: ["patterns", "alerts", "summary"]
        }
      }
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('AI Analysis Error:', error);
    res.status(500).json({ error: 'Failed to analyze trends' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
