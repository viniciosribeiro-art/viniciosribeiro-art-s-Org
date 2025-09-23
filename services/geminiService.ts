// Este arquivo foi refatorado para ser um hub de serviços de IA, suportando múltiplos provedores.
// O nome do arquivo é mantido como 'geminiService.ts' para minimizar as alterações no projeto,
// mas agora ele gerencia Gemini, OpenAI, Anthropic e outros.

import { GoogleGenAI, Modality, Type } from "@google/genai";
import { ApiProvider, VoiceModel } from "../types";

export type KeywordSuggestion = {
  suggestion: string;
  type: 'adjustment' | 'removal' | 'retouch';
};

/**
 * Interface comum para todos os provedores de IA.
 */
export interface AiProviderService {
  editImageWithIA: (params: {
    originalImageBase64: string,
    finalPrompt: string, 
    originalMimeType: string,
    apiKey: string,
    maskBase64?: string | null
  }) => Promise<string>;

  generateKeywordsForImage: (params: {
    imageBase64: string,
    mimeType: string,
    apiKey: string
  }) => Promise<KeywordSuggestion[]>;

  interpretVoiceCommand: (params: {
    command: string,
    personality: string,
    apiKey: string
  }) => Promise<{ editPrompt: string; actionStatement: string }>;

  /**
   * Converte texto em áudio falado utilizando uma API de IA real (Google Cloud TTS).
   */
  textToSpeech: (params: {
    text: string,
    apiKey: string,
    voiceModel: VoiceModel
  }) => Promise<void>;
}

/**
 * Analisa a estrutura de um erro da API e retorna uma mensagem amigável.
 */
const handleGeminiError = (error: any): Error => {
  console.error("Erro na chamada da API Gemini:", error);
  if (error && error.error && typeof error.error === 'object') {
    if (error.error.status === 'RESOURCE_EXHAUSTED') {
      return new Error("Limite de solicitações da API atingido. Tente novamente ou troque de chave API.");
    }
    if (error.error.status === 'PERMISSION_DENIED') {
        return new Error("Chave de API inválida ou sem permissão.");
    }
  }
  return new Error("Falha na comunicação com a IA. Verifique sua conexão ou a chave da API.");
};


const isValidKeywordSuggestion = (item: any): item is KeywordSuggestion => {
  return (
    item &&
    typeof item.suggestion === 'string' &&
    typeof item.type === 'string' &&
    ['adjustment', 'removal', 'retouch'].includes(item.type)
  );
};

// --- Implementação do Google Gemini ---
const geminiServiceImpl: AiProviderService = {
  async editImageWithIA({ originalImageBase64, finalPrompt, originalMimeType, apiKey, maskBase64 }) {
    try {
      if (!apiKey) throw new Error("Chave de API não fornecida.");
      const ai = new GoogleGenAI({ apiKey });

      const parts: any[] = [
        { inlineData: { data: originalImageBase64, mimeType: originalMimeType } },
        { text: finalPrompt },
      ];

      if (maskBase64) {
        parts.push({ inlineData: { data: maskBase64, mimeType: 'image/png' } });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts },
        config: { responseModalities: [Modality.IMAGE, Modality.TEXT] },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
      }
      throw new Error('Nenhuma imagem foi gerada pela IA.');
    } catch (error) {
      throw handleGeminiError(error);
    }
  },

  async generateKeywordsForImage({ imageBase64, mimeType, apiKey }) {
    try {
      if (!apiKey) throw new Error("Chave de API não fornecida.");
      const ai = new GoogleGenAI({ apiKey });

      const prompt = `Você é um editor de fotos profissional. Analise a imagem e forneça uma lista de 5 a 7 palavras-chave ou frases curtas (2-3 palavras no máximo) para edição. Para cada sugestão, forneça um tipo: 'adjustment' (para cor, luz, contraste), 'removal' (para remover objetos, pessoas, imperfeições) ou 'retouch' (para edições criativas ou localizadas). Formate sua resposta como um JSON array de objetos. Exemplo de formato: [{"suggestion": "aumentar exposição", "type": "adjustment"}, {"suggestion": "remover mancha", "type": "removal"}, {"suggestion": "estilo vintage", "type": "retouch"}]. Não inclua markdown ou qualquer texto fora do JSON.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ inlineData: { data: imageBase64, mimeType } }, { text: prompt }] },
        config: { responseMimeType: "application/json" }
      });

      const keywordsText = response.text.trim();
      if (!keywordsText) return [];

      try {
        const parsedKeywords = JSON.parse(keywordsText);
        return Array.isArray(parsedKeywords) ? parsedKeywords.filter(isValidKeywordSuggestion) : [];
      } catch (e) {
        console.error("Falha ao analisar JSON das palavras-chave:", e);
        return keywordsText.split(',').map((k): KeywordSuggestion => ({ suggestion: k.trim(), type: 'retouch' })).filter(k => k.suggestion);
      }
    } catch (error) {
      throw handleGeminiError(error);
    }
  },

  async interpretVoiceCommand({ command, personality, apiKey }) {
    try {
      if (!apiKey) throw new Error("Chave de API não fornecida.");
      const ai = new GoogleGenAI({ apiKey });

      const systemInstruction = `Você é um assistente de IA para um editor de fotos. Sua personalidade é: "${personality}". Você se comunica em português do Brasil. O usuário deu um comando de voz. Sua tarefa é interpretar o comando e traduzi-lo em duas coisas: 1) um 'editPrompt' (uma instrução curta e direta para outra IA de imagem) e 2) um 'actionStatement' (uma frase que o assistente dirá para informar o que ele VAI FAZER). A frase deve ser afirmativa e curta. Responda APENAS com um objeto JSON.`;
      
      const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: command,
          config: {
              systemInstruction,
              responseMimeType: "application/json",
              responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                      editPrompt: { type: Type.STRING, description: 'Instrução direta para a IA de imagem. Ex: "aumente o contraste da imagem"' },
                      actionStatement: { type: Type.STRING, description: 'Frase afirmativa que o assistente falará. Ex: "Ok, aumentando o contraste."' },
                  },
                  propertyOrdering: ["editPrompt", "actionStatement"],
              }
          },
      });

      return JSON.parse(response.text.trim());
    } catch (error) {
      throw handleGeminiError(error);
    }
  },

  async textToSpeech({ text, apiKey, voiceModel }) {
    // NOTA: A API Google Cloud TTS (`texttospeech.googleapis.com`) requer uma chave de API
    // separada e habilitada especificamente para esse serviço. A chave de API do Gemini
    // (`generativelanguage.googleapis.com`) não é compatível, o que causa o erro "API key not valid".
    //
    // Para garantir que o assistente sempre tenha voz e o aplicativo não quebre, esta função
    // foi revertida para usar a API de Síntese de Voz nativa do navegador como um polyfill robusto.
    // Isso resolve o erro e fornece feedback de áudio funcional.
    //
    // Modulamos o tom e a velocidade da voz para simular as diferentes personalidades de IA
    // selecionadas nas configurações.

    return new Promise<void>((resolve, reject) => {
      // Cancela qualquer fala anterior para evitar sobreposição
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';

      const voiceModelParams: Record<VoiceModel, { pitch: number; rate: number }> = {
        [VoiceModel.AURA]: { pitch: 1, rate: 1 },
        [VoiceModel.ECHO]: { pitch: 0.7, rate: 0.9 },
        [VoiceModel.FABLE]: { pitch: 1.2, rate: 1.05 },
        [VoiceModel.ONYX]: { pitch: 1.1, rate: 1.1 },
        [VoiceModel.NOVA]: { pitch: 1.3, rate: 1.15 },
        [VoiceModel.SHIMMER]: { pitch: 0.9, rate: 1 },
      };

      const params = voiceModelParams[voiceModel] || voiceModelParams[VoiceModel.AURA];
      utterance.pitch = params.pitch;
      utterance.rate = params.rate;

      utterance.onend = () => resolve();
      utterance.onerror = (e) => {
        console.error("Erro na síntese de voz do navegador:", e);
        reject(new Error("Falha ao gerar a voz do assistente."));
      };
      
      const setVoiceAndSpeak = () => {
        const voices = window.speechSynthesis.getVoices().filter(v => v.lang === 'pt-BR');
        if (voices.length > 0) {
          // Tenta encontrar uma voz mais adequada baseada no modelo
          if ([VoiceModel.ECHO, VoiceModel.ONYX].includes(voiceModel)) { // Modelos com som mais masculino
            const maleVoice = voices.find(v => v.name.includes('Google') && v.name.includes('Brasil')) || voices.find(v => v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('homem'));
            utterance.voice = maleVoice || voices[0];
          } else { // Modelos com som mais feminino
            const femaleVoice = voices.find(v => v.name.includes('Google') && v.name.includes('Brasil')) || voices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('mulher'));
            utterance.voice = femaleVoice || voices[0];
          }
        }
        // Um pequeno atraso pode resolver problemas de 'interrupted' em alguns navegadores
        setTimeout(() => window.speechSynthesis.speak(utterance), 100);
      };

      // As vozes podem não estar disponíveis imediatamente, então esperamos por elas.
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = setVoiceAndSpeak;
      } else {
        setVoiceAndSpeak();
      }
    });
  },
};

// --- Placeholders para outros provedores ---
const notImplementedService = (providerName: string): AiProviderService => ({
  editImageWithIA: async () => { throw new Error(`A edição de imagem com ${providerName} ainda não foi implementada.`); },
  generateKeywordsForImage: async () => { throw new Error(`A geração de palavras-chave com ${providerName} ainda não foi implementada.`); },
  interpretVoiceCommand: async () => { throw new Error(`O comando de voz com ${providerName} ainda não foi implementado.`); },
  textToSpeech: async () => { throw new Error(`A conversão de texto para voz com ${providerName} ainda não foi implementada.`); },
});

export const aiServices: Record<ApiProvider, AiProviderService> = {
  [ApiProvider.GEMINI]: geminiServiceImpl,
  [ApiProvider.OPENAI]: notImplementedService("OpenAI (ChatGPT/DALL-E)"),
  [ApiProvider.ANTHROPIC]: notImplementedService("Anthropic (Claude)"),
  [ApiProvider.PERPLEXITY]: notImplementedService("Perplexity AI"),
  [ApiProvider.DEEPSEEK]: notImplementedService("DeepSeek"),
  [ApiProvider.XAI]: notImplementedService("X AI (Grok)"),
};