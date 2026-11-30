import { GoogleGenAI } from '@google/genai';

export interface GeminiAnalysisResult {
  isSyntheticOrScreen: boolean;
  confidence: number;
  hintExplanation: string;
}

/**
 * Analyzes a visit photo using Gemini 2.5 Flash for physical authenticity
 * Checks if it is a photo of a computer screen, a printed flyer, or an authentic doorstep premises.
 */
export async function analyzePhotoWithGemini(
  base64DataUrl: string
): Promise<GeminiAnalysisResult | null> {
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || (process as any).env?.GEMINI_API_KEY;

  if (!apiKey) {
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    // Strip data prefix
    const base64Data = base64DataUrl.replace(/^data:image\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Data,
              },
            },
            {
              text: `You are an enterprise quality and fraud detection inspector for PTCL door-to-door field operations in Pakistan.
Salesmen are required to take a real photo of the customer's doorstep, house exterior, or entrance meter to verify they actually visited.
Evaluate if this photo appears to be:
1. A genuine live doorstep/building/room photo, OR
2. A photograph of a digital screen (laptop/phone/monitor), a recycled paper document, or synthetic content.

Respond with valid JSON only in this exact format:
{
  "isSyntheticOrScreen": boolean,
  "confidence": number between 0 and 1,
  "hintExplanation": "One clear sentence explaining the physical visual cues observed."
}`,
            },
          ],
        },
      ],
    });

    const text = response.text || '';
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    return {
      isSyntheticOrScreen: Boolean(parsed.isSyntheticOrScreen),
      confidence: Number(parsed.confidence) || 0.7,
      hintExplanation: String(parsed.hintExplanation || 'Photo visual verification completed.'),
    };
  } catch (error) {
    console.warn('Gemini vision analysis check bypassed or unavailable:', error);
    return null;
  }
}
