// types.ts

export enum Tool {
  BRUSH = 'BRUSH',
  ERASER = 'ERASER',
  MOVE = 'MOVE',
  PROMPT_EDIT = 'PROMPT_EDIT',
}

export enum Theme {
  LIGHT = 'LIGHT',
  DARK = 'DARK',
}

export enum ApiProvider {
  GEMINI = 'GEMINI',
  OPENAI = 'OPENAI',
  ANTHROPIC = 'ANTHROPIC',
  PERPLEXITY = 'PERPLEXITY',
  DEEPSEEK = 'DEEPSEEK',
  XAI = 'XAI',
}

// Novo enum para modelos de voz de IA
export enum VoiceModel {
  AURA = 'AURA',       // Voz feminina, clara e profissional
  ECHO = 'ECHO',       // Voz masculina, profunda e calma
  FABLE = 'FABLE',     // Voz feminina, expressiva, para narração
  ONYX = 'ONYX',       // Voz masculina, energética e direta
  NOVA = 'NOVA',       // Voz feminina, energética e jovem
  SHIMMER = 'SHIMMER', // Voz feminina, suave e calmante
}

// Renomeado de HistoryState para Layer e expandido
export type Layer = {
  id: string;
  src: string;
  label: string;
  isVisible: boolean;
  opacity: number; // 0 a 1
  blendMode: GlobalCompositeOperation;
  isLocked: boolean;
};

export type ApiKey = {
  id: string;
  key: string;
  name: string;
  provider: ApiProvider;
  isDefault?: boolean;
  rateLimitedUntil?: number;
};

export type VoiceAgentSettings = {
  personality: string;
  voiceModel: VoiceModel; // Usa o enum de modelos de voz de IA
};

export type ShortcutSettings = {
  selectBrush: string;
  selectEraser: string;
  selectMove: string;
  selectPromptEdit: string;
  undo: string;
  redo: string;
};

export type AppSettings = {
  ia: {
    quality: 'standard' | 'creative' | 'realistic';
    eraser: 'precise' | 'contextual';
    maxKeywords: number;
    imageEditProvider: ApiProvider;
    keywordGenProvider: ApiProvider;
    voiceCommandProvider: ApiProvider;
  };
  performance: {
    renderQuality: 'auto' | 'performance' | 'quality';
    historyLimit: number;
  };
  appearance: {
    theme: Theme;
    panelOpacity: number;
  };
  voiceAgent: VoiceAgentSettings;
  shortcuts: ShortcutSettings;
  api: {
    keys: ApiKey[];
    activeKeyIds: Partial<Record<ApiProvider, string>>;
    rotations: Partial<Record<ApiProvider, boolean>>;
  };
};
