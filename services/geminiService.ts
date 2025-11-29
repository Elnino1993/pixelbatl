import { GoogleGenAI, Type } from "@google/genai";
import { GRID_SIZE, PALETTE } from "../constants";

export const generatePixelArt = async (prompt: string): Promise<{x: number, y: number, color: string}[]> => {
  try {
    if (!process.env.API_KEY) {
      console.error("API_KEY is missing");
      return [];
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const fullPrompt = `
      Create a pixel art representation of: "${prompt}".
      The grid size is ${GRID_SIZE}x${GRID_SIZE}.
      Only use colors from this palette: ${PALETTE.join(', ')}.
      Return an array of pixels coordinates and colors to draw this image.
      Keep it simple and abstract fitting in the grid.
      Do not fill the background, only the object.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pixels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.INTEGER },
                  y: { type: Type.INTEGER },
                  color: { type: Type.STRING },
                },
                required: ["x", "y", "color"],
              },
            },
          },
        },
      },
    });

    const text = response.text;
    if (!text) return [];

    const data = JSON.parse(text);
    return data.pixels || [];
    
  } catch (error) {
    console.error("Gemini generation failed:", error);
    return [];
  }
};
