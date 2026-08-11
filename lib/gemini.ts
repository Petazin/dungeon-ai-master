import { GoogleGenAI, Modality } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error('GEMINI_API_KEY is not defined');

export const ai = new GoogleGenAI({ apiKey });

import geminiFiles from './gemini-files.json' with { type: 'json' };

export async function askDM(
  campaignContext: string, 
  history: any[], 
  newMessage: string, 
  playerName: string,
  campaignFileUri?: string
) {
  // Construir referencias a archivos para el DM
  const filesContent = [];
  
  if (geminiFiles) {
    for (const [filename, fileData] of Object.entries(geminiFiles)) {
      // Ignorar la campaña por defecto si no es solicitada
      if (filename.includes('Campaña') && (!campaignFileUri || fileData.uri !== campaignFileUri)) continue;
      
      filesContent.push({
        fileData: {
          fileUri: fileData.uri,
          mimeType: 'application/pdf'
        }
      });
    }
  }

  // Si la campaña tiene un archivo específico (pero que no estaba en el JSON estático, ej. subido dinámicamente)
  if (campaignFileUri && !filesContent.find(f => f.fileData.fileUri === campaignFileUri)) {
    filesContent.push({
      fileData: {
        fileUri: campaignFileUri,
        mimeType: 'application/pdf'
      }
    });
  }

  // Re-load history into the chat context if needed (for continuity, we send the last 50 messages)
  let msgsContext = history.slice(-50).map(m => `${m.senderName}: ${m.text}`).join('\n');
  
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: [
      ...filesContent,
      { text: `Recent History:\n${msgsContext}\n\nCurrent action from ${playerName}:\n${newMessage}` }
    ],
    config: {
      systemInstruction: `You are the Dungeon Master. 
Obligatorio: Consulta los manuales adjuntos para calcular cualquier tirada, dificultad (CD) o estadística de monstruo. No inventes reglas. Sigue la campaña adjunta fielmente.

Campaign Context & Rules:
${campaignContext}

Based on the recent history and the player's current action, advance the story. Output what happens next. Describe the world, play the NPCs, and resolve the action. Keep it engaging.`
    }
  });
  
  return response.text || '';
}

export async function generateSpokenAudio(text: string, voiceName: string = 'Kore') {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (e) {
    console.error("TTS Error:", e);
    return null;
  }
}

export async function improveCampaignText(text: string, type: 'description' | 'lore') {
  if (!text.trim()) return text; // No mejorar si está vacío
  
  const prompt = type === 'description' 
    ? `Eres un experto Dungeon Master de D&D. Toma el siguiente borrador de descripción de una campaña y mejóralo para que suene épico, misterioso y atractivo para los jugadores. Devuelve ÚNICAMENTE el texto mejorado, sin introducciones ni comillas extra:\n\n${text}`
    : `Eres un experto Dungeon Master de D&D. Toma las siguientes notas, reglas caseras o lore de una campaña y organízalo/mejóralo para que sea claro, inmersivo y fácil de entender. Devuelve ÚNICAMENTE el texto mejorado, sin introducciones ni comillas extra:\n\n${text}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt
    });
    return response.text?.trim() || text;
  } catch (error: any) {
    console.error("Error mejorando texto:", error);
    
    let userMsg = "Hubo un problema temporal al contactar al servidor de la IA. Por favor, intenta de nuevo más tarde.";
    const errorStr = error.message?.toLowerCase() || '';
    
    if (errorStr.includes("429") || errorStr.includes("depleted") || errorStr.includes("exhausted") || errorStr.includes("quota")) {
      userMsg = "Has agotado tu saldo o límite gratuito de la API de Gemini. Por favor, ingresa a Google AI Studio para revisar tu cuenta y facturación.";
    }

    alert(`⚠️ Error de IA:\n\n${userMsg}`);
    return text;
  }
}
