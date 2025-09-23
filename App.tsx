import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Tool, Theme, AppSettings, ShortcutSettings, ApiKey, ApiProvider, Layer, VoiceModel } from './types';
import { aiServices, KeywordSuggestion } from './services/geminiService';
import Icon from './components/Icon';
import LoadingOverlay from './components/LoadingOverlay';

const MIN_SCALE = 0.1;
const MAX_SCALE = 10;

type SettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSettingsChange: (category: keyof AppSettings, setting: string, value: any) => void;
  onApiSettingsChange: (newApiSettings: AppSettings['api']) => void;
};

const providerDetails: Record<ApiProvider, { name: string; icon: string; imageEdit: boolean; textGen: boolean; }> = {
    [ApiProvider.GEMINI]: { name: 'Google Gemini', icon: 'gemini', imageEdit: true, textGen: true },
    [ApiProvider.OPENAI]: { name: 'OpenAI (ChatGPT)', icon: 'openai', imageEdit: true, textGen: true },
    [ApiProvider.ANTHROPIC]: { name: 'Anthropic (Claude)', icon: 'anthropic', imageEdit: false, textGen: true },
    [ApiProvider.PERPLEXITY]: { name: 'Perplexity AI', icon: 'brain', imageEdit: false, textGen: true },
    [ApiProvider.DEEPSEEK]: { name: 'DeepSeek', icon: 'brain', imageEdit: false, textGen: true },
    [ApiProvider.XAI]: { name: 'X AI (Grok)', icon: 'xai', imageEdit: false, textGen: true },
};

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSettingsChange, onApiSettingsChange }) => {
  const [activeTab, setActiveTab] = useState('ia');
  const [listeningFor, setListeningFor] = useState<keyof ShortcutSettings | null>(null);
  const [errorKey, setErrorKey] = useState<keyof ShortcutSettings | null>(null);
  
  const [selectedApiProvider, setSelectedApiProvider] = useState<ApiProvider>(ApiProvider.GEMINI);
  const [newApiKeyName, setNewApiKeyName] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [, setTimer] = useState(Date.now()); 

  useEffect(() => {
    if (isOpen) {
      const interval = setInterval(() => setTimer(Date.now()), 1000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);
  
  const shortcutLabels: { [key in keyof ShortcutSettings]: string } = {
    selectBrush: 'Selecionar Pincel',
    selectEraser: 'Selecionar Borracha',
    selectMove: 'Selecionar Mover',
    selectPromptEdit: 'Edição por Comando',
    undo: 'Desfazer',
    redo: 'Refazer',
  };

  useEffect(() => {
    if (!listeningFor) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const key = e.key.toLowerCase();
      if (['control', 'meta', 'shift', 'alt'].includes(key)) return;

      let newShortcut = '';
      if (e.ctrlKey) newShortcut += 'ctrl+';
      if (e.metaKey) newShortcut += 'meta+';
      if (e.shiftKey) newShortcut += 'shift+';
      newShortcut += key;

      const isDuplicate = Object.entries(settings.shortcuts).some(
        ([actionKey, value]) => actionKey !== listeningFor && value === newShortcut
      );

      if (isDuplicate) {
        setErrorKey(listeningFor);
        setTimeout(() => setErrorKey(null), 2000);
      } else {
        onSettingsChange('shortcuts', listeningFor, newShortcut);
      }
      setListeningFor(null);
    };
    
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [listeningFor, onSettingsChange, settings.shortcuts]);

  const handleAddApiKey = () => {
    if (!newApiKeyName.trim() || !newApiKey.trim()) return;
    const newKey: ApiKey = {
      id: crypto.randomUUID(),
      name: newApiKeyName,
      key: newApiKey,
      provider: selectedApiProvider,
    };
    const updatedKeys = [...settings.api.keys, newKey];
    onApiSettingsChange({ ...settings.api, keys: updatedKeys });
    setNewApiKeyName('');
    setNewApiKey('');
  };

  const handleRemoveApiKey = (idToRemove: string) => {
    const updatedKeys = settings.api.keys.filter(k => k.id !== idToRemove);
    let newActiveKeyId = settings.api.activeKeyIds[selectedApiProvider];
    if (newActiveKeyId === idToRemove) {
      newActiveKeyId = updatedKeys.find(k => k.provider === selectedApiProvider)?.id || '';
    }
    onApiSettingsChange({ 
        ...settings.api, 
        keys: updatedKeys, 
        activeKeyIds: { ...settings.api.activeKeyIds, [selectedApiProvider]: newActiveKeyId } 
    });
  };

  if (!isOpen) return null;

  const TabButton: React.FC<{tabId: string; label: string}> = ({ tabId, label }) => (
    <button 
      onClick={() => setActiveTab(tabId)}
      className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${activeTab === tabId ? 'border-b-2 border-brand-primary text-brand-primary' : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'}`}
    >
      {label}
    </button>
  );
  
  const maskApiKey = (key: string) => {
    if (!key || key.length < 8) return 'Chave inválida';
    return `${key.substring(0, 4)}...${key.substring(key.length - 4)}`;
  }

  const renderApiTab = () => {
    const currentProviderKeys = settings.api.keys.filter(k => k.provider === selectedApiProvider);
    const isRotationEnabled = settings.api.rotations[selectedApiProvider] ?? false;
    const activeKeyId = settings.api.activeKeyIds[selectedApiProvider];

    return (
        <div className="flex gap-6">
            <aside className="w-1/3 border-r border-gray-200 dark:border-gray-700 pr-4">
                <h3 className="text-sm font-semibold mb-2">Provedores de IA</h3>
                <div className="space-y-1">
                    {Object.values(ApiProvider).map(provider => (
                        <button key={provider} onClick={() => setSelectedApiProvider(provider)}
                            className={`w-full flex items-center gap-2 p-2 rounded-md text-sm text-left transition-colors ${selectedApiProvider === provider ? 'bg-brand-primary/10 text-brand-primary' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                            <Icon name={providerDetails[provider].icon} className="w-5 h-5" />
                            <span>{providerDetails[provider].name}</span>
                        </button>
                    ))}
                </div>
            </aside>
            <main className="w-2/3 space-y-4">
                <div className="space-y-2">
                    <h3 className="font-semibold">Chaves de API para {providerDetails[selectedApiProvider].name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Adicione suas chaves de API para este provedor.</p>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    {currentProviderKeys.length === 0 && <p className="text-xs text-center text-gray-500 p-4 bg-gray-100 dark:bg-gray-800 rounded-md">Nenhuma chave adicionada para este provedor.</p>}
                    {currentProviderKeys.map(apiKey => {
                        const isLimited = apiKey.rateLimitedUntil && apiKey.rateLimitedUntil > Date.now();
                        return (
                            <div key={apiKey.id} className={`flex items-center gap-2 p-2 rounded-lg bg-gray-100 dark:bg-gray-800 transition-opacity ${isLimited ? 'opacity-50' : ''}`}>
                                <input type="radio" name={`activeApiKey_${selectedApiProvider}`} value={apiKey.id} checked={activeKeyId === apiKey.id}
                                    onChange={(e) => onApiSettingsChange({ ...settings.api, activeKeyIds: { ...settings.api.activeKeyIds, [selectedApiProvider]: e.target.value } })}
                                    className="accent-brand-primary" disabled={isRotationEnabled || isLimited} />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{apiKey.name}</p>
                                    <p className={`text-xs font-mono ${isLimited ? 'text-amber-500' : 'text-gray-500 dark:text-gray-400'}`}>
                                        {isLimited ? `Em cooldown por mais ${Math.round((apiKey.rateLimitedUntil! - Date.now()) / 1000)}s` : maskApiKey(apiKey.key)}
                                    </p>
                                </div>
                                {!apiKey.isDefault && (
                                    <button onClick={() => handleRemoveApiKey(apiKey.id)} className="p-2 rounded-full hover:bg-red-500/10 text-red-500 transition-colors">
                                        <Icon name="close" className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
                <div className="p-4 space-y-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <h4 className="font-semibold text-sm">Adicionar Nova Chave</h4>
                    <input type="text" placeholder="Nome da Chave (ex: Conta Pessoal)" value={newApiKeyName} onChange={(e) => setNewApiKeyName(e.target.value)}
                        className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none" />
                    <input type="password" placeholder="Cole sua chave de API aqui" value={newApiKey} onChange={(e) => setNewApiKey(e.target.value)}
                        className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none" />
                    <button onClick={handleAddApiKey} className="w-full p-2 text-sm font-bold text-white bg-brand-secondary rounded-md hover:bg-brand-secondary/90 transition-colors">Salvar Chave</button>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-100 dark:bg-gray-800">
                    <div>
                        <p className="font-semibold text-sm">Rotação Automática de Chaves</p>
                        <p className="text-xs text-gray-600 dark:text-gray-300">Usa uma chave diferente a cada requisição para distribuir o uso.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={isRotationEnabled}
                            onChange={(e) => onApiSettingsChange({ ...settings.api, rotations: { ...settings.api.rotations, [selectedApiProvider]: e.target.checked } })}
                            className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-primary"></div>
                    </label>
                </div>
            </main>
        </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-light-surface dark:bg-dark-surface rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold">Configurações</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            <Icon name="close" className="w-5 h-5" />
          </button>
        </header>
        <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
          <TabButton tabId="ia" label="IA Generativa" />
          <TabButton tabId="api" label="API" />
          <TabButton tabId="voiceAgent" label="Agente de Voz" />
          <TabButton tabId="performance" label="Desempenho" />
          <TabButton tabId="shortcuts" label="Atalhos" />
          <TabButton tabId="appearance" label="Aparência" />
        </div>
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {activeTab === 'ia' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="imageProvider" className="text-sm font-medium">Provedor de Edição de Imagem</label>
                <p className="text-xs text-gray-500 dark:text-gray-400">Escolha a IA para o Pincel e a Borracha.</p>
                <select name="imageProvider" id="imageProvider" value={settings.ia.imageEditProvider} onChange={(e) => onSettingsChange('ia', 'imageEditProvider', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                  {Object.values(ApiProvider).filter(p => providerDetails[p].imageEdit).map(p => <option key={p} value={p}>{providerDetails[p].name}</option>)}
                </select>
              </div>
               <div className="space-y-2">
                <label htmlFor="keywordGenProvider" className="text-sm font-medium">Provedor de Sugestões de Palavras-chave</label>
                <select name="keywordGenProvider" id="keywordGenProvider" value={settings.ia.keywordGenProvider} onChange={(e) => onSettingsChange('ia', 'keywordGenProvider', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                  {Object.values(ApiProvider).filter(p => providerDetails[p].textGen).map(p => <option key={p} value={p}>{providerDetails[p].name}</option>)}
                </select>
              </div>
              <div className="space-y-2 border-t pt-4 border-gray-200 dark:border-gray-700">
                <label htmlFor="quality" className="text-sm font-medium">Qualidade da Geração (Pincel)</label>
                <p className="text-xs text-gray-500 dark:text-gray-400">Define o estilo do resultado gerado pelo pincel.</p>
                <select name="quality" id="quality" value={settings.ia.quality} onChange={(e) => onSettingsChange('ia', 'quality', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                  <option value="standard">Padrão</option>
                  <option value="creative">Criativo</option>
                  <option value="realistic">Realista</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="eraser" className="text-sm font-medium">Precisão da Borracha</label>
                <p className="text-xs text-gray-500 dark:text-gray-400">Controla como a borracha preenche a área removida.</p>
                <select name="eraser" id="eraser" value={settings.ia.eraser} onChange={(e) => onSettingsChange('ia', 'eraser', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                  <option value="precise">Precisa</option>
                  <option value="contextual">Contextual</option>
                </select>
              </div>
              <div className="space-y-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <label htmlFor="maxKeywords" className="text-sm font-medium">Máximo de Sugestões Clicáveis: {settings.ia.maxKeywords}</label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Define o número máximo de palavras-chave sugeridas que podem ser adicionadas ao comando.</p>
                  <input id="maxKeywords" type="range" min="1" max="7" step="1" value={settings.ia.maxKeywords}
                      onChange={(e) => onSettingsChange('ia', 'maxKeywords', Number(e.target.value))}
                      className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-primary" />
              </div>
            </div>
          )}
          {activeTab === 'api' && renderApiTab()}
          {activeTab === 'voiceAgent' && (
            <div className="space-y-6">
               <div className="space-y-2">
                <label htmlFor="voiceCommandProvider" className="text-sm font-medium">Provedor para Comandos de Voz e TTS</label>
                <p className="text-xs text-gray-500 dark:text-gray-400">Escolha a IA para interpretar e responder aos seus comandos.</p>
                <select name="voiceCommandProvider" id="voiceCommandProvider" value={settings.ia.voiceCommandProvider} onChange={(e) => onSettingsChange('ia', 'voiceCommandProvider', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                    {Object.values(ApiProvider).filter(p => providerDetails[p].textGen).map(p => <option key={p} value={p}>{providerDetails[p].name}</option>)}
                </select>
              </div>
               <div className="space-y-2 border-t pt-4 border-gray-200 dark:border-gray-700">
                <label htmlFor="personality" className="text-sm font-medium">Personalidade do Assistente</label>
                <p className="text-xs text-gray-500 dark:text-gray-400">Descreva como o assistente de voz deve se comportar.</p>
                <textarea id="personality" rows={3} value={settings.voiceAgent.personality} onChange={(e) => onSettingsChange('voiceAgent', 'personality', e.target.value)}
                  className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none"
                  placeholder="Ex: Um editor de fotos profissional e conciso." />
              </div>
              <div className="space-y-2">
                <label htmlFor="voiceModel" className="text-sm font-medium">Voz do Assistente</label>
                <p className="text-xs text-gray-500 dark:text-gray-400">Escolha um modelo de voz de IA para as respostas.</p>
                <select name="voiceModel" id="voiceModel" value={settings.voiceAgent.voiceModel}
                  onChange={(e) => onSettingsChange('voiceAgent', 'voiceModel', e.target.value as VoiceModel)}
                  className="w-full p-2 text-sm rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                  {Object.keys(VoiceModel).map(key => (
                    <option key={key} value={key}>
                      {key.charAt(0) + key.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          {activeTab === 'performance' && (
            <div className="space-y-6">
               <div className="space-y-3">
                <h3 className="text-sm font-medium">Qualidade de Renderização do Canvas</h3>
                 <div className="space-y-2">
                    <label className="flex items-start p-3 rounded-lg bg-gray-100 dark:bg-gray-800 has-[:checked]:ring-2 has-[:checked]:ring-brand-primary transition-all">
                        <input type="radio" name="renderQuality" value="auto" checked={settings.performance.renderQuality === 'auto'} onChange={(e) => onSettingsChange('performance', 'renderQuality', e.target.value)} className="mt-1 accent-brand-primary" />
                        <div className="ml-3">
                            <p className="font-semibold text-sm">Automático (Recomendado)</p>
                            <p className="text-xs text-gray-600 dark:text-gray-300">O navegador otimiza a qualidade e o desempenho. Melhor para a maioria dos usuários.</p>
                        </div>
                    </label>
                    <label className="flex items-start p-3 rounded-lg bg-gray-100 dark:bg-gray-800 has-[:checked]:ring-2 has-[:checked]:ring-brand-primary transition-all">
                        <input type="radio" name="renderQuality" value="performance" checked={settings.performance.renderQuality === 'performance'} onChange={(e) => onSettingsChange('performance', 'renderQuality', e.target.value)} className="mt-1 accent-brand-primary" />
                        <div className="ml-3">
                             <p className="font-semibold text-sm">Desempenho (Interação Rápida)</p>
                            <p className="text-xs text-gray-600 dark:text-gray-300">Prioriza a fluidez ao mover/zoom, desativando a suavização de bordas. A imagem pode parecer serrilhada.</p>
                        </div>
                    </label>
                    <label className="flex items-start p-3 rounded-lg bg-gray-100 dark:bg-gray-800 has-[:checked]:ring-2 has-[:checked]:ring-brand-primary transition-all">
                        <input type="radio" name="renderQuality" value="quality" checked={settings.performance.renderQuality === 'quality'} onChange={(e) => onSettingsChange('performance', 'renderQuality', e.target.value)} className="mt-1 accent-brand-primary" />
                        <div className="ml-3">
                             <p className="font-semibold text-sm">Qualidade Alta (Detalhes Nítidos)</p>
                             <p className="text-xs text-gray-600 dark:text-gray-300">Força a melhor suavização de bordas (anti-aliasing). Pode impactar o desempenho em sistemas mais lentos.</p>
                        </div>
                    </label>
                 </div>
               </div>
               <div className="space-y-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <label htmlFor="historyLimit" className="text-sm font-medium">Limite de Camadas: {settings.performance.historyLimit}</label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Define o máximo de ações no histórico. Um limite menor economiza memória.</p>
                  <input
                      id="historyLimit" type="range" min="5" max="50" step="1"
                      value={settings.performance.historyLimit}
                      onChange={(e) => onSettingsChange('performance', 'historyLimit', Number(e.target.value))}
                      className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-primary" />
              </div>
            </div>
          )}
          {activeTab === 'shortcuts' && (
             <div className="space-y-3">
               <p className="text-xs text-gray-500 dark:text-gray-400">Clique em um atalho para redefinir. Atalhos de teclado não funcionam quando uma caixa de texto está em foco.</p>
              {Object.keys(shortcutLabels).map(key => (
                <div key={key} className="flex justify-between items-center p-2 rounded-md bg-gray-100 dark:bg-gray-800">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{shortcutLabels[key as keyof ShortcutSettings]}</span>
                  <div className="flex items-center gap-2">
                    {errorKey === key && <span className="text-red-500 text-xs">Atalho já em uso!</span>}
                    <button 
                      onClick={() => setListeningFor(key as keyof ShortcutSettings)} 
                      className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-200 dark:text-gray-200 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-md min-w-[120px] text-center">
                      {listeningFor === key ? (<span className="animate-pulse">Pressione uma tecla...</span>) : (
                        <kbd className="font-sans">{settings.shortcuts[key as keyof ShortcutSettings].replace(/\+/g, ' + ').toUpperCase()}</kbd>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
           {activeTab === 'appearance' && (
             <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-semibold">Tema da Interface</h3>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-100 dark:bg-gray-800">
                    <p className="text-sm">Mudar para tema {settings.appearance.theme === Theme.DARK ? 'Claro' : 'Escuro'}</p>
                    <button onClick={() => onSettingsChange('appearance', 'theme', settings.appearance.theme === Theme.DARK ? Theme.LIGHT : Theme.DARK)}
                      className="p-2 rounded-full bg-light-surface dark:bg-dark-surface hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                      <Icon name={settings.appearance.theme === 'DARK' ? 'sun' : 'moon'} />
                    </button>
                  </div>
                </div>
                <div className="space-y-4 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <label htmlFor="opacitySlider" className="text-sm font-medium">Opacidade do Painel: {Math.round(settings.appearance.panelOpacity * 100)}%</label>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Ajuste a transparência dos painéis flutuantes.</p>
                    <input id="opacitySlider" type="range" min="0.15" max="1" step="0.01"
                        value={settings.appearance.panelOpacity}
                        onChange={(e) => onSettingsChange('appearance', 'panelOpacity', Number(e.target.value))}
                        className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-primary" />
                </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

const blendModes: { value: GlobalCompositeOperation, label: string }[] = [
    { value: 'source-over', label: 'Normal' }, { value: 'multiply', label: 'Multiplicar' },
    { value: 'screen', label: 'Tela' }, { value: 'overlay', label: 'Sobrepor' },
    { value: 'darken', label: 'Escurecer' }, { value: 'lighten', label: 'Clarear' },
    { value: 'color-dodge', label: 'Subexposição de Cor' }, { value: 'color-burn', label: 'Superexposição de Cor' },
    { value: 'hard-light', label: 'Luz Dura' }, { value: 'soft-light', label: 'Luz Suave' },
    { value: 'difference', label: 'Diferença' }, { value: 'exclusion', label: 'Exclusão' },
];

type LayersPanelProps = {
  layers: Layer[];
  activeLayerIndex: number;
  onLayerUpdate: (index: number, newProps: Partial<Layer>) => void;
  onLayerSelect: (index: number) => void;
  onDelete: (index: number) => void;
  onDuplicate: (index: number) => void;
  position: { x: number; y: number };
  onDragStart: (e: React.MouseEvent<HTMLDivElement>) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isDragging: boolean;
  theme: Theme;
  opacity: number;
  isDesktop: boolean;
  isVisible: boolean;
  onClose: () => void;
};

const LayersPanel: React.FC<LayersPanelProps> = ({
  layers, activeLayerIndex, onLayerUpdate, onLayerSelect, onDelete, onDuplicate,
  position, onDragStart, isCollapsed, onToggleCollapse, isDragging,
  theme, opacity, isDesktop, isVisible, onClose,
}) => {
  const [renamingIndex, setRenamingIndex] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [filter, setFilter] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingIndex !== null && renameInputRef.current) {
      renameInputRef.current.focus();
    }
  }, [renamingIndex]);

  const handleStartRename = (index: number, currentLabel: string) => {
    if (layers[index].isLocked || index === 0) return;
    setRenamingIndex(index);
    setRenameValue(currentLabel);
  };

  const handleCommitRename = () => {
    if (renamingIndex !== null && renameValue.trim()) {
      onLayerUpdate(renamingIndex, { label: renameValue.trim() });
    }
    setRenamingIndex(null);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleCommitRename();
    if (e.key === 'Escape') setRenamingIndex(null);
  };
  
  const panelBgRgba = theme === Theme.DARK ? `rgba(31, 41, 55, ${opacity})` : `rgba(255, 255, 255, ${opacity})`;
  const panelHeaderBgRgba = theme === Theme.DARK ? `rgba(17, 24, 39, ${opacity * 0.9})` : `rgba(243, 244, 246, ${opacity})`;
  const filteredLayers = layers.map((l, i) => ({...l, originalIndex: i})).filter(l => l.label.toLowerCase().includes(filter.toLowerCase()));

  const renderLayer = (item: Layer & { originalIndex: number }) => {
    const index = item.originalIndex;
    return (
    <div key={item.id} onClick={() => renamingIndex === null && onLayerSelect(index)}
      className={`relative group w-full p-2 rounded-lg transition-all duration-150 text-left cursor-pointer ${activeLayerIndex === index ? 'bg-brand-primary/30 ring-2 ring-brand-primary' : 'hover:bg-gray-500/10'} ${item.isLocked ? 'opacity-80' : ''}`}
    >
        <div className="flex items-center gap-3">
            <button onClick={(e) => { e.stopPropagation(); onLayerUpdate(index, { isVisible: !item.isVisible }); }} className="p-1" title={item.isVisible ? 'Ocultar Camada' : 'Mostrar Camada'}>
                <Icon name={item.isVisible ? 'eye' : 'eye-off'} className="w-5 h-5" />
            </button>
            <img src={item.src} className="w-12 h-12 object-cover rounded-md bg-gray-500/20 shadow-md flex-shrink-0" alt={item.label} />
            <div className="flex-1 overflow-hidden" onDoubleClick={() => handleStartRename(index, item.label)}>
            {renamingIndex === index ? (
                <input ref={renameInputRef} type="text" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} onBlur={handleCommitRename} onKeyDown={handleRenameKeyDown} className="w-full text-sm font-semibold bg-transparent border border-brand-primary rounded p-1 -m-1 outline-none" onClick={(e) => e.stopPropagation()}/>
            ) : (
                <span className="font-semibold text-sm break-words">{item.label}</span>
            )}
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); onLayerUpdate(index, { isLocked: !item.isLocked }); }} className="p-1.5 rounded-full hover:bg-gray-500/20" title={item.isLocked ? 'Desbloquear' : 'Bloquear'}>
                    <Icon name={item.isLocked ? 'lock' : 'unlock'} className="w-4 h-4" />
                </button>
                 {index !== 0 && (
                    <button title="Excluir Camada" onClick={(e) => { e.stopPropagation(); onDelete(index); }} className="p-1.5 rounded-full hover:bg-red-500/20 text-red-500"><Icon name="trash" className="w-4 h-4" /></button>
                 )}
            </div>
        </div>
        {activeLayerIndex === index && (
            <div className="mt-2 space-y-2 pl-8 pr-2">
                <div className="flex items-center gap-2">
                    <label htmlFor={`opacity-${item.id}`} className="text-xs font-medium">Opacidade</label>
                    <input id={`opacity-${item.id}`} type="range" min="0" max="1" step="0.01" value={item.opacity} onChange={(e) => onLayerUpdate(index, { opacity: parseFloat(e.target.value) })} disabled={item.isLocked} className="w-full h-1 bg-gray-300 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer accent-brand-primary"/>
                    <span className="text-xs font-mono w-10 text-right">{Math.round(item.opacity * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                    <label htmlFor={`blend-${item.id}`} className="text-xs font-medium">Mesclagem</label>
                    <select id={`blend-${item.id}`} value={item.blendMode} onChange={(e) => onLayerUpdate(index, { blendMode: e.target.value as GlobalCompositeOperation })} disabled={item.isLocked} className="w-full p-1 text-xs rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-brand-primary focus:border-transparent outline-none">
                       {blendModes.map(mode => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
                    </select>
                </div>
            </div>
        )}
    </div>
    )
  };

  const mainContent = (
    <>
        <div className="p-2 flex flex-col-reverse space-y-2 space-y-reverse overflow-y-auto">{filteredLayers.map(renderLayer)}</div>
        <div className="p-2 border-t border-gray-200 dark:border-gray-700 space-y-2">
            <div className="relative">
                <input type="text" placeholder="Filtrar camadas..." value={filter} onChange={e => setFilter(e.target.value)} className="w-full text-sm p-2 pl-8 rounded-md bg-gray-100 dark:bg-gray-900 border border-transparent focus:bg-white dark:focus:bg-dark-surface focus:border-brand-primary outline-none" />
                <Icon name="filter" className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
            <div className="flex items-center justify-end gap-2">
                 <button onClick={() => onDuplicate(activeLayerIndex)} title="Duplicar Camada Ativa" className="p-2 rounded-lg hover:bg-gray-500/20"><Icon name="duplicate" className="w-5 h-5" /></button>
            </div>
        </div>
    </>
  );

  if (isDesktop) {
    if (!isVisible) return null;
    return (
      <div
        className="fixed z-30 w-80 backdrop-blur-lg border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl flex flex-col transition-transform duration-300"
        style={{ top: `${position.y}px`, left: `${position.x}px`, transform: isDragging ? 'scale(1.02)' : 'scale(1)', backgroundColor: panelBgRgba, maxHeight: '70vh' }} >
        <div className="flex-shrink-0 flex items-center justify-between p-2 rounded-t-xl cursor-grab active:cursor-grabbing" onMouseDown={onDragStart} style={{ backgroundColor: panelHeaderBgRgba }}>
          <div className="flex items-center gap-2"><Icon name="layers" className="w-5 h-5 text-gray-400" /><h2 className="text-sm font-bold">Camadas</h2></div>
          <button onClick={onToggleCollapse} className="p-1 rounded-full hover:bg-gray-300/50 dark:hover:bg-gray-600/50"><Icon name={isCollapsed ? 'chevronDown' : 'chevronUp'} className="w-5 h-5" /></button>
        </div>
        <div className={`transition-all duration-300 ease-in-out overflow-hidden flex-1 flex flex-col ${isCollapsed ? 'max-h-0' : 'max-h-full'}`}>
            {mainContent}
        </div>
      </div>
    );
  }
  
  return (
    <>
      <div className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose} />
      <div className={`fixed bottom-0 left-0 right-0 z-50 bg-light-surface dark:bg-dark-surface rounded-t-2xl shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${isVisible ? 'translate-y-0' : 'translate-y-full'}`} style={{ maxHeight: '70vh' }} role="dialog" aria-modal="true" >
        <div className="flex-shrink-0 p-4 pb-2 flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2"><Icon name="layers" className="w-5 h-5 text-gray-400" /><h2 className="text-sm font-bold">Camadas</h2></div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-300/50 dark:hover:bg-gray-600/50" aria-label="Fechar Painel de Camadas"><Icon name="close" className="w-5 h-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto flex flex-col">{mainContent}</div>
      </div>
    </>
  );
};


const defaultSettings: AppSettings = {
  ia: {
    quality: 'standard',
    eraser: 'precise',
    maxKeywords: 3,
    imageEditProvider: ApiProvider.GEMINI,
    keywordGenProvider: ApiProvider.GEMINI,
    voiceCommandProvider: ApiProvider.GEMINI,
  },
  performance: { renderQuality: 'auto', historyLimit: 20 },
  appearance: { theme: Theme.DARK, panelOpacity: 0.95 },
  voiceAgent: { personality: 'Um editor de fotos profissional e conciso.', voiceModel: VoiceModel.AURA },
  shortcuts: {
    selectBrush: 'b',
    selectEraser: 'e',
    selectMove: 'm',
    selectPromptEdit: 'p',
    undo: 'ctrl+z',
    redo: 'ctrl+y',
  },
  api: {
    keys: [{
      id: 'default',
      key: process.env.API_KEY || '',
      name: 'Padrão (Ambiente)',
      isDefault: true,
      provider: ApiProvider.GEMINI
    }],
    activeKeyIds: { [ApiProvider.GEMINI]: 'default' },
    rotations: { [ApiProvider.GEMINI]: false },
  },
};

const loadSettings = (): AppSettings => {
  try {
    const savedSettingsJSON = localStorage.getItem('editorSettings');
    if (savedSettingsJSON) {
      const savedSettings = JSON.parse(savedSettingsJSON);
      return {
        ...defaultSettings,
        ...savedSettings,
        ia: { ...defaultSettings.ia, ...savedSettings.ia },
        performance: { ...defaultSettings.performance, ...savedSettings.performance },
        appearance: { ...defaultSettings.appearance, ...savedSettings.appearance },
        voiceAgent: { ...defaultSettings.voiceAgent, ...savedSettings.voiceAgent },
        shortcuts: { ...defaultSettings.shortcuts, ...savedSettings.shortcuts },
        api: { ...defaultSettings.api, ...savedSettings.api },
      };
    }
  } catch (error) {
    console.error("Falha ao carregar configurações salvas:", error);
  }
  return defaultSettings;
};


const App: React.FC = () => {
  const [tool, setTool] = useState<Tool>(Tool.BRUSH);
  const [brushSize, setBrushSize] = useState(40);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [layers, setLayers] = useState<Layer[]>([]);
  const [activeLayerIndex, setActiveLayerIndex] = useState(-1);
  
  const [originalImageMimeType, setOriginalImageMimeType] = useState<string | null>(null);
  
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [pointerPosition, setPointerPosition] = useState<{ x: number, y: number } | null>(null);
  const [isInteracting, setIsInteracting] = useState(false);

  const [panelPosition, setPanelPosition] = useState({ x: 20, y: 80 });
  const [isDraggingPanel, setIsDraggingPanel] = useState(false);
  const panelDragStart = useRef({ x: 0, y: 0, panelX: 0, panelY: 0 });
  
  const [activeToolOptions, setActiveToolOptions] = useState<Tool | null>(Tool.BRUSH);
  const [isToolOptionsPanelCollapsed, setIsToolOptionsPanelCollapsed] = useState(false);
  const [toolOptionsPanelPosition, setToolOptionsPanelPosition] = useState({ x: 110, y: 80 });
  const [isDraggingToolOptionsPanel, setIsDraggingToolOptionsPanel] = useState(false);
  const toolOptionsPanelDragStart = useRef({ x: 0, y: 0, panelX: 0, panelY: 0 });

  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  useEffect(() => {
    try {
      localStorage.setItem('editorSettings', JSON.stringify(settings));
    } catch (error) {
      console.error("Falha ao salvar configurações:", error);
    }
  }, [settings]);

  const [isCompareModeActive, setCompareModeActive] = useState(false);
  const [compareSliderPosition, setCompareSliderPosition] = useState(50);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  
  const [suggestedKeywords, setSuggestedKeywords] = useState<KeywordSuggestion[]>([]);
  const [isGeneratingKeywords, setIsGeneratingKeywords] = useState(false);
  const [clickedKeywordsCount, setClickedKeywordsCount] = useState(0);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const [isLayersPanelVisible, setIsLayersPanelVisible] = useState(false);
  const [isLayersPanelCollapsed, setIsLayersPanelCollapsed] = useState(false);
  const [layersPanelPosition, setLayersPanelPosition] = useState({ x: window.innerWidth - 350, y: 80 });
  const [isDraggingLayersPanel, setIsDraggingLayersPanel] = useState(false);
  const layersPanelDragStart = useRef({ x: 0, y: 0, panelX: 0, panelY: 0 });
  
  const [voiceAgentStatus, setVoiceAgentStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  const recognitionRef = useRef<any>(null);
  
  const [isDesktop, setIsDesktop] = useState(window.matchMedia("(min-width: 768px)").matches);
  const [notification, setNotification] = useState<string | null>(null);
  
  const aiVersionCounter = useRef<Partial<Record<ApiProvider, number>>>({});
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const beforeCanvasRef = useRef<HTMLCanvasElement>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement>(null);
  
  const isDrawing = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  const lastPosition = useRef<{ x: number, y: number } | null>(null);
  const wheelTimeoutRef = useRef<number | null>(null);
  
  const [toolBeforePan, setToolBeforePan] = useState<Tool | null>(null);
  const [showBrushPreview, setShowBrushPreview] = useState(false);
  const brushPreviewTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const handleApiError = useCallback((err: any) => {
    const errorMessage = err.message || 'Ocorreu um erro desconhecido.';
    setError(errorMessage);
    if (errorMessage.includes("Limite de solicitações") || errorMessage.includes("Todas as chaves")) {
        setIsRateLimited(true);
        setTimeout(() => { setIsRateLimited(false); setError(null); }, 60000);
    } else {
        setTimeout(() => { setError(null); }, 5000);
    }
  }, []);
  
  const findNextAvailableApiKey = useCallback((provider: ApiProvider) => {
    const providerKeys = settings.api.keys.filter(k => k.provider === provider);
    if (providerKeys.length === 0) return null;

    const activeKeyId = settings.api.activeKeyIds[provider];
    const useRotation = settings.api.rotations[provider] ?? false;
    const now = Date.now();
    
    if (useRotation) {
      const availableKeys = providerKeys.filter(k => !k.rateLimitedUntil || k.rateLimitedUntil < now);
      if (availableKeys.length === 0) return null;
      const randomIndex = Math.floor(Math.random() * availableKeys.length);
      return availableKeys[randomIndex];
    } else {
      const activeKey = providerKeys.find(k => k.id === activeKeyId);
      if (activeKey && (!activeKey.rateLimitedUntil || activeKey.rateLimitedUntil < now)) return activeKey;
    }
    return null;
  }, [settings.api]);
  
  type AiOperation = 'editImage' | 'generateKeywords' | 'interpretVoice' | 'textToSpeech';
  
  const serviceFunctionMap: Record<AiOperation, keyof typeof aiServices[ApiProvider.GEMINI]> = {
      editImage: 'editImageWithIA',
      generateKeywords: 'generateKeywordsForImage',
      interpretVoice: 'interpretVoiceCommand',
      textToSpeech: 'textToSpeech',
  };

  const executeIaOperation = useCallback(async (operationType: AiOperation, params: any): Promise<any> => {
      let provider: ApiProvider;
      switch (operationType) {
          case 'editImage': provider = settings.ia.imageEditProvider; break;
          case 'generateKeywords': provider = settings.ia.keywordGenProvider; break;
          case 'interpretVoice': 
          case 'textToSpeech':
              provider = settings.ia.voiceCommandProvider; break;
          default:
              handleApiError(new Error('Operação de IA desconhecida.')); 
              throw new Error('Operação de IA desconhecida.');
      }
      
      const providerKeys = settings.api.keys.filter(k => k.provider === provider);
      const useRotation = settings.api.rotations[provider] ?? false;
      const maxRetries = useRotation ? providerKeys.length : 1;
      let attempt = 0;

      while (attempt < maxRetries) {
          const apiKey = findNextAvailableApiKey(provider);
          if (!apiKey) {
              const error = new Error(`Todas as chaves de API para ${providerDetails[provider].name} atingiram o limite.`);
              handleApiError(error);
              throw error;
          }

          try {
              const service = aiServices[provider];
              const functionName = serviceFunctionMap[operationType];
              const result = await service[functionName]({ ...params, apiKey: apiKey.key });
              
              if (operationType === 'textToSpeech') return { success: true, provider };
              
              return { result, provider };
          } catch (err: any) {
              console.error(`Erro com a chave ${apiKey.name} (${provider}):`, err);
              if (err.message.includes("Limite de solicitações") || err.message.includes("429")) {
                  setSettings(prev => ({ ...prev, api: { ...prev.api, keys: prev.api.keys.map(k => k.id === apiKey.id ? { ...k, rateLimitedUntil: Date.now() + 60000 } : k) } }));
                  attempt++;
                  if (useRotation) { continue; }
              }
              handleApiError(err);
              throw err;
          }
      }
      const finalError = new Error(`Todas as chaves de API para ${providerDetails[provider].name} falharam ou atingiram o limite.`);
      handleApiError(finalError);
      throw finalError;
  }, [settings, findNextAvailableApiKey, handleApiError]);


  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.appearance.theme === Theme.DARK);
  }, [settings.appearance.theme]);
  
  useEffect(() => {
    if (prompt.trim() === '') {
      setClickedKeywordsCount(0);
    }
  }, [prompt]);

  const handleSettingsChange = (category: keyof AppSettings, setting: string, value: any) => {
    if (category === 'api') return;
    setSettings(prev => {
      if (category === 'shortcuts') {
        return { ...prev, shortcuts: { ...prev.shortcuts, [setting]: value }};
      }
      const newSettings = { ...prev, [category]: { ...prev[category], [setting]: value }};
      return newSettings;
    });
  };
  
  const handleResetLayout = () => {
    setPanelPosition({ x: 20, y: 80 });
    setToolOptionsPanelPosition({ x: 110, y: 80 });
    setLayersPanelPosition({ x: window.innerWidth - 350, y: 80 });
    setIsToolOptionsPanelCollapsed(false);
    setIsLayersPanelCollapsed(false);
  };

  const handleApiSettingsChange = (newApiSettings: AppSettings['api']) => {
    setSettings(prev => ({ ...prev, api: newApiSettings }));
  };
  
  const handleToolSelect = (selectedTool: Tool) => {
    setTool(selectedTool);
    if (selectedTool === Tool.MOVE) {
      setActiveToolOptions(null);
    } else {
      setActiveToolOptions(current => (current === selectedTool ? null : selectedTool));
    }
  };

  const clearCanvas = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  
  const applyCanvasSettings = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!ctx) return;
    switch(settings.performance.renderQuality) {
      case 'performance': ctx.imageSmoothingEnabled = false; break;
      case 'quality': ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; break;
      case 'auto': default: ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'; break;
    }
  }, [settings.performance.renderQuality]);
  
  const renderLayersToCanvas = useCallback(async () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    applyCanvasSettings(ctx);
    clearCanvas(ctx, canvas);
    
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    for (const layer of layers) {
        if (!layer.isVisible) continue;
        
        await new Promise<void>(resolve => {
            const img = new Image();
            img.onload = () => {
                ctx.globalAlpha = layer.opacity;
                ctx.globalCompositeOperation = layer.blendMode;
                ctx.drawImage(img, 0, 0);
                resolve();
            };
            img.onerror = () => resolve(); // Skip if image fails
            img.src = layer.src;
        });
    }

    // Reset for future operations
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

  }, [layers, applyCanvasSettings]);

  useEffect(() => {
    renderLayersToCanvas();
  }, [layers, renderLayersToCanvas]);

  const fitToScreen = useCallback(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!canvas || !viewport || !canvas.width || !canvas.height) return;
    const { clientWidth, clientHeight } = viewport;
    const { width: imgWidth, height: imgHeight } = canvas;
    const padding = 0.9;
    const scaleX = clientWidth / imgWidth;
    const scaleY = clientHeight / imgHeight;
    const newScale = Math.min(scaleX, scaleY) * padding;
    const newOffsetX = (clientWidth - imgWidth * newScale) / 2;
    const newOffsetY = (clientHeight - imgHeight * newScale) / 2;
    setScale(newScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  }, []);

  const addNewLayer = useCallback((dataUrl: string, label: string) => {
      const newLayer: Layer = {
        id: crypto.randomUUID(),
        src: dataUrl,
        label: label,
        isVisible: true,
        opacity: 1,
        blendMode: 'source-over',
        isLocked: false,
      };

      setLayers(currentLayers => {
          const newLayers = [...currentLayers];
          newLayers.push(newLayer);
          const limitedLayers = newLayers.slice(-settings.performance.historyLimit);
          setActiveLayerIndex(limitedLayers.length - 1);
          if (limitedLayers.length === 2 && !isLayersPanelVisible) {
            setIsLayersPanelVisible(true);
          }
          return limitedLayers;
      });
  }, [settings.performance.historyLimit, isLayersPanelVisible]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = async () => {
          const canvas = canvasRef.current;
          const maskCanvas = maskCanvasRef.current;
          if (!canvas || !maskCanvas) return;
          canvas.width = img.width; canvas.height = img.height;
          maskCanvas.width = img.width; maskCanvas.height = img.height;
          
          const tempCtx = canvas.getContext('2d');
          if(tempCtx) {
            applyCanvasSettings(tempCtx);
            tempCtx.drawImage(img, 0, 0);
          }
          
          const dataUrl = canvas.toDataURL(file.type);
          
          aiVersionCounter.current = {};
          const initialLayer: Layer = {
            id: crypto.randomUUID(), src: dataUrl, label: 'Imagem Original', isVisible: true, opacity: 1, blendMode: 'source-over', isLocked: false
          };
          setLayers([initialLayer]);
          setActiveLayerIndex(0); 
          setIsLayersPanelVisible(false);

          setOriginalImageMimeType(file.type);
          const base64 = dataUrl.split(',')[1];
          
          setSuggestedKeywords([]); setClickedKeywordsCount(0); setIsGeneratingKeywords(true);
          try {
            const keywordsResult = await executeIaOperation('generateKeywords', { imageBase64: base64, mimeType: file.type });
            if (keywordsResult && keywordsResult.result) { setSuggestedKeywords(keywordsResult.result); }
          } finally {
            setIsGeneratingKeywords(false);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };
  
  useEffect(() => {
    if (layers.length > 0) {
      setTimeout(fitToScreen, 0);
    }
  }, [layers.length > 0, fitToScreen]);

  const getCanvasMousePos = useCallback((e: React.MouseEvent<HTMLElement>): { x: number, y: number } => {
    const viewportRect = viewportRef.current?.getBoundingClientRect();
    if (!viewportRect) return { x: 0, y: 0 };
    const mouseX = e.clientX - viewportRect.left;
    const mouseY = e.clientY - viewportRect.top;
    const canvasX = (mouseX - offset.x) / scale;
    const canvasY = (mouseY - offset.y) / scale;
    return { x: canvasX, y: canvasY };
  }, [offset, scale]);

  const drawOnMask = (x: number, y: number) => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    if (!maskCtx) return;
    maskCtx.beginPath();
    if (lastPosition.current) { maskCtx.moveTo(lastPosition.current.x, lastPosition.current.y); }
    maskCtx.lineTo(x, y);
    maskCtx.lineCap = 'round'; maskCtx.lineJoin = 'round';
    maskCtx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    maskCtx.lineWidth = brushSize;
    maskCtx.stroke();
    lastPosition.current = { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isLoading || layers.length === 0 || isCompareModeActive || (layers[activeLayerIndex] && layers[activeLayerIndex].isLocked)) return;
    if (tool === Tool.MOVE) { e.preventDefault(); panStart.current = { x: e.clientX, y: e.clientY }; setIsPanning(true); return; }
    if (tool === Tool.PROMPT_EDIT) return;
    isDrawing.current = true;
    const pos = getCanvasMousePos(e);
    lastPosition.current = pos;
    drawOnMask(pos.x, pos.y);
  };
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const viewportRect = viewportRef.current?.getBoundingClientRect();
    if (viewportRect) { setPointerPosition({ x: e.clientX - viewportRect.left, y: e.clientY - viewportRect.top }); }
    if (isPanning) return;
    if (!isDrawing.current || isLoading || layers.length === 0) return;
    const pos = getCanvasMousePos(e);
    drawOnMask(pos.x, pos.y);
  };

  const applyIAEdit = useCallback(async (editPrompt: string, maskBase64?: string | null) => {
     if (layers.length === 0 || !canvasRef.current || !originalImageMimeType) return;
     setIsLoading(true); setError(null);
     
     const compositeImageBase64 = canvasRef.current.toDataURL(originalImageMimeType).split(',')[1];

     try {
       const operationResult = await executeIaOperation('editImage', {
           originalImageBase64: compositeImageBase64,
           finalPrompt: editPrompt,
           originalMimeType: originalImageMimeType,
           maskBase64
       });
       
       if (operationResult && operationResult.result) {
          const { result: newImageSrc, provider: usedProvider } = operationResult;
          
          const currentVersion = (aiVersionCounter.current[usedProvider] || 0) + 1;
          aiVersionCounter.current[usedProvider] = currentVersion;
          const label = `${providerDetails[usedProvider].name} V${currentVersion}`;
          
          addNewLayer(newImageSrc, label);
          setNotification(`Nova camada criada por ${providerDetails[usedProvider].name}`);
          setTimeout(() => setNotification(null), 3000);
       }
     } finally {
        setIsLoading(false);
        const visualMaskCanvas = maskCanvasRef.current;
        if (visualMaskCanvas) {
            const maskCtx = visualMaskCanvas.getContext('2d');
            if (maskCtx) clearCanvas(maskCtx, visualMaskCanvas);
        }
     }
  }, [layers.length, originalImageMimeType, executeIaOperation, addNewLayer]);
  
  const handleMouseUp = async () => {
    if (isPanning) { setIsPanning(false); return; }
    if (!isDrawing.current || isLoading || layers.length === 0 || isRateLimited) {
      if (isRateLimited) { setError("Ações da IA pausadas devido ao limite de uso."); }
      isDrawing.current = false; lastPosition.current = null; return;
    }
    isDrawing.current = false; lastPosition.current = null;
    const visualMaskCanvas = maskCanvasRef.current;
    if (!visualMaskCanvas) return;
    const aiMaskCanvas = document.createElement('canvas');
    aiMaskCanvas.width = visualMaskCanvas.width; aiMaskCanvas.height = visualMaskCanvas.height;
    const aiMaskCtx = aiMaskCanvas.getContext('2d');
    if (!aiMaskCtx) { setError("Falha ao criar o contexto da máscara para a IA."); return; }
    aiMaskCtx.fillStyle = 'black'; aiMaskCtx.fillRect(0, 0, aiMaskCanvas.width, aiMaskCanvas.height);
    aiMaskCtx.drawImage(visualMaskCanvas, 0, 0);
    aiMaskCtx.globalCompositeOperation = 'source-in';
    aiMaskCtx.fillStyle = 'white'; aiMaskCtx.fillRect(0, 0, aiMaskCanvas.width, aiMaskCanvas.height);
    const maskBase64 = aiMaskCanvas.toDataURL('image/png').split(',')[1];
    const maskInstruction = " A máscara fornecida como uma imagem separada define a área de edição (pixels brancos) que deve ser preenchida generativamente.";
    let finalPrompt = '';
    if (tool === Tool.ERASER) {
      const basePrompt = 'Preencha generativamente a área mascarada de forma fotorrealista, removendo o conteúdo existente e combinando perfeitamente com o ambiente ao redor.';
      finalPrompt = settings.ia.eraser === 'contextual' ? basePrompt + ' Use o contexto geral da imagem para um preenchimento mais inteligente.' : basePrompt + ' Foque em replicar as texturas e padrões imediatamente adjacentes à área removida.';
    } else if (tool === Tool.BRUSH) {
      if (!prompt.trim()) {
        setError('Por favor, digite um comando para o pincel generativo.');
        const maskCtx = visualMaskCanvas.getContext('2d'); if(maskCtx) clearCanvas(maskCtx, visualMaskCanvas); return;
      }
      let qualityModifier = '';
      if (settings.ia.quality === 'creative') qualityModifier = ' com um toque criativo e artístico.';
      else if (settings.ia.quality === 'realistic') qualityModifier = ' garantindo que o resultado seja fotorrealista e se misture perfeitamente.';
      finalPrompt = `${prompt} na área mascarada${qualityModifier}`;
    }
    finalPrompt += maskInstruction;
    await applyIAEdit(finalPrompt, maskBase64);
  };
  
  const handlePromptEditSubmit = async () => {
    if (!prompt.trim() || layers.length === 0) { setError('Digite um comando e carregue uma imagem.'); return; }
    const instruction = " Modifique a imagem inteira com base neste comando, mantendo o fotorrealismo e a consistência com o estilo original.";
    const finalPrompt = prompt + instruction;
    await applyIAEdit(finalPrompt);
  };
  
  const speak = useCallback(async (text: string) => {
    setVoiceAgentStatus('speaking');
    try {
      await executeIaOperation('textToSpeech', {
        text,
        voiceModel: settings.voiceAgent.voiceModel,
      });
    } catch (error) {
      console.error("Erro na chamada de text-to-speech:", error);
    } finally {
      setVoiceAgentStatus('idle');
    }
  }, [settings.voiceAgent.voiceModel, executeIaOperation]);

  const processVoiceResult = useCallback(async (transcript: string) => {
    if (!transcript) { setVoiceAgentStatus('idle'); return; };
    setVoiceAgentStatus('processing');
    try {
      const resultObj = await executeIaOperation('interpretVoice', { command: transcript, personality: settings.voiceAgent.personality });
      if (resultObj && resultObj.result) {
        const { actionStatement, editPrompt } = resultObj.result;
        await speak(actionStatement);
        await applyIAEdit(editPrompt);
      } else {
        await speak("Desculpe, não consegui entender o comando.");
      }
    } catch(e) {
      // Error already handled by executeIaOperation
      setVoiceAgentStatus('idle');
    }
  }, [settings.voiceAgent.personality, applyIAEdit, executeIaOperation, speak]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { console.warn("API de Reconhecimento de Voz não suportada neste navegador."); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR'; recognition.interimResults = false; recognition.continuous = false;
    recognition.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript.trim();
        processVoiceResult(transcript);
    };
    recognition.onerror = (event: any) => {
        console.error("Erro no reconhecimento de voz:", event.error);
        if (event.error !== 'no-speech' && event.error !== 'aborted') { setError(`Erro de voz: ${event.error}`); }
        setVoiceAgentStatus('idle');
    };
    recognition.onend = () => { if (voiceAgentStatus === 'listening') { setVoiceAgentStatus('idle'); } };
    recognitionRef.current = recognition;
  }, [processVoiceResult, voiceAgentStatus]);


  const handleVoiceRecordStart = () => {
    if (voiceAgentStatus === 'idle' && recognitionRef.current) {
        try { recognitionRef.current.start(); setVoiceAgentStatus('listening'); } 
        catch(e) { console.error("Erro ao iniciar gravação:", e); setError("Não foi possível iniciar o microfone."); setVoiceAgentStatus('idle'); }
    }
  };

  const handleVoiceRecordStop = () => {
    if (voiceAgentStatus === 'listening' && recognitionRef.current) {
        recognitionRef.current.stop();
    }
  };


  useEffect(() => { setIsInteracting(isPanning); }, [isPanning]);

  useEffect(() => {
    const handlePanMove = (e: MouseEvent) => {
      e.preventDefault();
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setOffset(currentOffset => ({ x: currentOffset.x + dx, y: currentOffset.y + dy }));
      panStart.current = { x: e.clientX, y: e.clientY };
    };
    const handlePanEnd = (e: MouseEvent) => { e.preventDefault(); setIsPanning(false); };
    if (isPanning) {
      document.addEventListener('mousemove', handlePanMove);
      document.addEventListener('mouseup', handlePanEnd);
    }
    return () => {
      document.removeEventListener('mousemove', handlePanMove);
      document.removeEventListener('mouseup', handlePanEnd);
    };
  }, [isPanning]);


  const setZoom = useCallback((newScale: number, focalPoint?: { x: number, y: number }) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const { clientWidth, clientHeight } = viewport;
    const center = focalPoint || { x: clientWidth / 2, y: clientHeight / 2 };
    const clampedScale = Math.max(MIN_SCALE, Math.min(newScale, MAX_SCALE));
    const worldX = (center.x - offset.x) / scale;
    const worldY = (center.y - offset.y) / scale;
    const newOffsetX = center.x - worldX * clampedScale;
    const newOffsetY = center.y - worldY * clampedScale;
    setScale(clampedScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  }, [offset.x, offset.y, scale]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const viewport = viewportRef.current;
    if (!viewport) return;
    setIsInteracting(true);
    if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
    wheelTimeoutRef.current = window.setTimeout(() => setIsInteracting(false), 200);
    const rect = viewport.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const scaleAmount = -e.deltaY * 0.002;
    setZoom(scale + scaleAmount, { x: mouseX, y: mouseY });
  };
  
  const handleUndo = useCallback(() => { 
      if (layers.length > 1) {
          setLayers(currentLayers => {
              const newLayers = currentLayers.slice(0, -1);
              setActiveLayerIndex(newLayers.length - 1);
              return newLayers;
          });
      }
  }, [layers.length]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || layers.length === 0) return;
    const link = document.createElement('a');
    link.download = `editado-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) { return; }
      if (e.key === ' ' && !e.repeat && tool !== Tool.MOVE) { e.preventDefault(); setToolBeforePan(tool); setTool(Tool.MOVE); return; }
      const key = e.key.toLowerCase();
      let pressedShortcut: string;
      if (e.metaKey && !e.ctrlKey) { pressedShortcut = `meta+${key}`; } 
      else if (e.ctrlKey) { pressedShortcut = `ctrl+${key}`; } 
      else if (e.shiftKey) { pressedShortcut = `shift+${key}`; } 
      else { pressedShortcut = key; }
      if (e.metaKey && !e.ctrlKey) {
          if (settings.shortcuts.undo === `ctrl+${key}`) pressedShortcut = settings.shortcuts.undo;
          if (settings.shortcuts.redo === `ctrl+${key}`) pressedShortcut = settings.shortcuts.redo;
      }
      const action = Object.keys(settings.shortcuts).find((actionKey) => settings.shortcuts[actionKey as keyof ShortcutSettings] === pressedShortcut);
      if(action) {
        e.preventDefault();
        switch(action) {
            case 'selectBrush': handleToolSelect(Tool.BRUSH); break;
            case 'selectEraser': handleToolSelect(Tool.ERASER); break;
            case 'selectMove': handleToolSelect(Tool.MOVE); break;
            case 'selectPromptEdit': handleToolSelect(Tool.PROMPT_EDIT); break;
            case 'undo': handleUndo(); break;
            case 'redo': break; // Redo está desabilitado no novo sistema de camadas
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => { if (e.key === ' ' && toolBeforePan !== null) { setTool(toolBeforePan); setToolBeforePan(null); } };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [handleUndo, tool, toolBeforePan, settings.shortcuts]);

  const getCursor = () => {
    if (isCompareModeActive) return 'default';
    if (layers[activeLayerIndex] && layers[activeLayerIndex].isLocked) return 'not-allowed';
    if (tool === Tool.MOVE) { return isPanning ? 'grabbing' : 'grab'; }
    if (tool === Tool.PROMPT_EDIT) return 'default';
    return 'none';
  }
  
  const createDragHandler = (isDragging: boolean, setIsDragging: (is: boolean) => void, dragStartRef: React.MutableRefObject<any>, setPosition: (pos: {x: number, y: number}) => void, currentPosition: {x: number, y: number}) => {
    const onDragStart = (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault(); setIsDragging(true);
      dragStartRef.current = { x: e.clientX, y: e.clientY, panelX: currentPosition.x, panelY: currentPosition.y, };
    };
    useEffect(() => {
      const onDragMove = (e: MouseEvent) => {
        e.preventDefault();
        const dx = e.clientX - dragStartRef.current.x; const dy = e.clientY - dragStartRef.current.y;
        setPosition({ x: dragStartRef.current.panelX + dx, y: dragStartRef.current.panelY + dy });
      };
      const onDragEnd = (e: MouseEvent) => { e.preventDefault(); setIsDragging(false); };
      if (isDragging) {
        document.addEventListener('mousemove', onDragMove); document.addEventListener('mouseup', onDragEnd);
      }
      return () => { document.removeEventListener('mousemove', onDragMove); document.removeEventListener('mouseup', onDragEnd); };
    }, [isDragging, setPosition]);
    return onDragStart;
  };

  const handlePanelDragStart = createDragHandler(isDraggingPanel, setIsDraggingPanel, panelDragStart, setPanelPosition, panelPosition);
  const handleToolOptionsPanelDragStart = createDragHandler(isDraggingToolOptionsPanel, setIsDraggingToolOptionsPanel, toolOptionsPanelDragStart, setToolOptionsPanelPosition, toolOptionsPanelPosition);
  const handleLayersPanelDragStart = createDragHandler(isDraggingLayersPanel, setIsDraggingLayersPanel, layersPanelDragStart, setLayersPanelPosition, layersPanelPosition);
  
  const drawImageToCanvas = useCallback((img: HTMLImageElement, canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (ctx) {
        applyCanvasSettings(ctx);
        ctx.drawImage(img, 0, 0);
    }
  }, [applyCanvasSettings]);

  useEffect(() => {
    if (isCompareModeActive && layers.length > 1) {
      const beforeCanvas = beforeCanvasRef.current; const afterCanvas = afterCanvasRef.current; const mainCanvas = canvasRef.current;
      if (beforeCanvas && afterCanvas && mainCanvas) {
        beforeCanvas.width = mainCanvas.width; beforeCanvas.height = mainCanvas.height;
        afterCanvas.width = mainCanvas.width; afterCanvas.height = mainCanvas.height;
        const beforeImg = new Image(); beforeImg.onload = () => drawImageToCanvas(beforeImg, beforeCanvas); beforeImg.src = layers[0].src;
        const afterImg = new Image(); afterImg.onload = () => drawImageToCanvas(afterImg, afterCanvas); afterImg.src = layers[activeLayerIndex].src;
      }
    }
  }, [isCompareModeActive, layers, activeLayerIndex, drawImageToCanvas]);

  useEffect(() => {
    const handleSliderDragMove = (e: MouseEvent) => {
      const viewportRect = viewportRef.current?.getBoundingClientRect(); const mainCanvas = canvasRef.current;
      if (!viewportRect || !mainCanvas) return;
      const mouseX = e.clientX - viewportRect.left;
      const canvasX = (mouseX - offset.x) / scale;
      const newPosition = (canvasX / mainCanvas.width) * 100;
      setCompareSliderPosition(Math.max(0, Math.min(100, newPosition)));
    };
    const handleSliderDragEnd = () => setIsDraggingSlider(false);
    if (isDraggingSlider) {
      document.addEventListener('mousemove', handleSliderDragMove); document.addEventListener('mouseup', handleSliderDragEnd);
    }
    return () => { document.removeEventListener('mousemove', handleSliderDragMove); document.removeEventListener('mouseup', handleSliderDragEnd); };
  }, [isDraggingSlider, offset.x, scale]);
  
  const handleKeywordClick = (keyword: string) => {
    if (clickedKeywordsCount >= settings.ia.maxKeywords) return;
    setPrompt(currentPrompt => {
      if (currentPrompt.trim() === '') { return keyword; }
      return currentPrompt.endsWith(' ') ? `${currentPrompt}${keyword}` : `${currentPrompt} ${keyword}`;
    });
    setClickedKeywordsCount(prev => prev + 1);
  };
  
  const handleLayerUpdate = useCallback((index: number, newProps: Partial<Layer>) => {
    setLayers(currentLayers => 
        currentLayers.map((layer, i) => i === index ? { ...layer, ...newProps } : layer)
    );
  }, []);

  const handleDeleteLayer = useCallback((indexToDelete: number) => {
    if (layers.length <= 1 || indexToDelete === 0) {
        setNotification("Não é possível excluir a camada original.");
        setTimeout(() => setNotification(null), 3000);
        return;
    };
    setLayers(currentLayers => {
        const newLayers = currentLayers.filter((_, i) => i !== indexToDelete);
        if (activeLayerIndex >= indexToDelete) {
            setActiveLayerIndex(Math.max(0, activeLayerIndex - 1));
        }
        return newLayers;
    });
  }, [layers.length, activeLayerIndex]);
  
  const handleDuplicateLayer = useCallback((indexToDuplicate: number) => {
    const layerToDuplicate = layers[indexToDuplicate];
    if (!layerToDuplicate) return;

    const newLayer: Layer = {
        ...layerToDuplicate,
        id: crypto.randomUUID(),
        label: `${layerToDuplicate.label} Cópia`,
    };

    setLayers(currentLayers => {
        const newLayers = [...currentLayers];
        newLayers.splice(indexToDuplicate + 1, 0, newLayer);
        const limitedLayers = newLayers.slice(-settings.performance.historyLimit);
        setActiveLayerIndex(Math.min(limitedLayers.length - 1, indexToDuplicate + 1));
        return limitedLayers;
    });
  }, [layers, settings.performance.historyLimit]);

  const ToolButton: React.FC<{ myTool: Tool; label: string; icon: string; shortcut: string; isActive: boolean; onClick: () => void }> = ({ myTool, label, icon, shortcut, isActive, onClick }) => (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors duration-200 flex-1 md:w-full h-16 ${isActive ? 'bg-brand-primary text-white' : 'bg-light-surface dark:bg-dark-surface hover:bg-gray-200 dark:hover:bg-gray-700'}`}
      title={`${label} (Atalho: ${shortcut.toUpperCase()})`}
    >
      <Icon name={icon} className="w-5 h-5" />
      <span className="mt-1 text-xs">{label}</span>
    </button>
  );

  const keywordIconMap: { [key: string]: string } = { adjustment: 'sparkles', removal: 'scissors', retouch: 'brush' };
  
  const { theme, panelOpacity } = settings.appearance;
  const panelBgRgba = theme === Theme.DARK ? `rgba(31, 41, 55, ${panelOpacity})` : `rgba(255, 255, 255, ${panelOpacity})`;
  const panelHeaderBgRgba = theme === Theme.DARK ? `rgba(17, 24, 39, ${panelOpacity})` : `rgba(229, 231, 235, ${panelOpacity})`;

  const handleBrushSizeChange = (size: number) => {
    setBrushSize(size); setShowBrushPreview(true);
    if (brushPreviewTimeoutRef.current) { clearTimeout(brushPreviewTimeoutRef.current); }
    brushPreviewTimeoutRef.current = window.setTimeout(() => { setShowBrushPreview(false); }, 1500);
  };

  const KeywordSuggestions = () => {
    if (isRateLimited) {
      return ( <div className="text-xs text-amber-600 dark:text-amber-400 p-2 bg-amber-500/10 rounded-md">Geração de sugestões pausada devido a muitas solicitações. A função será reativada em 1 minuto.</div> );
    }
    if (isGeneratingKeywords) {
      return ( <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 py-1"><div className="w-3 h-3 border-2 border-t-brand-primary rounded-full animate-spin"></div><span>Analisando imagem...</span></div> );
    }
    if (suggestedKeywords.length > 0) {
      return (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
          {suggestedKeywords.map((keyword, index) => (
            <button key={`${keyword.suggestion}-${index}`} onClick={() => handleKeywordClick(keyword.suggestion)}
              disabled={clickedKeywordsCount >= settings.ia.maxKeywords}
              className="flex items-center gap-1.5 px-2 py-1 text-xs bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 dark:text-indigo-300 rounded-full hover:bg-brand-primary/20 dark:hover:bg-brand-primary/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-brand-primary/10 dark:disabled:hover:bg-brand-primary/20"
              title={`Adicionar "${keyword.suggestion}" ao comando`}
            >
              <Icon name={keywordIconMap[keyword.type] || 'brush'} className="w-3 h-3" />
              <span>{keyword.suggestion}</span>
            </button>
          ))}
        </div>
      );
    }
    return null;
  };
  
  const VoiceAgentButton = () => {
    let animationClass = '', bgColor = 'bg-gray-500 hover:bg-gray-600', title = 'Segure para falar';
    if(isRateLimited) { title = "Ações da IA pausadas devido ao limite de solicitações.";
    } else {
        switch(voiceAgentStatus) {
            case 'listening': bgColor = 'bg-red-500'; animationClass = 'animate-pulse ring-4 ring-offset-2 ring-red-400 dark:ring-offset-dark-bg'; title = 'Ouvindo... Solte para processar'; break;
            case 'processing': bgColor = 'bg-brand-secondary'; animationClass = 'animate-spin'; title = 'Processando...'; break;
            case 'speaking': bgColor = 'bg-brand-primary'; animationClass = 'ring-4 ring-offset-2 ring-brand-primary/50 dark:ring-offset-dark-bg'; title = 'Falando...'; break;
            case 'idle': default: break;
        }
    }
    return (
      <button onMouseDown={handleVoiceRecordStart} onMouseUp={handleVoiceRecordStop} onMouseLeave={handleVoiceRecordStop}
        disabled={layers.length === 0 || voiceAgentStatus !== 'idle' || isRateLimited} title={title}
        className={`fixed bottom-5 right-5 z-30 w-16 h-16 rounded-full text-white shadow-2xl flex items-center justify-center transition-all duration-300 ${bgColor} disabled:bg-gray-400 disabled:cursor-not-allowed ${animationClass}`}
      >
        <Icon name="microphone" className="w-8 h-8"/>
      </button>
    )
  }

  return (
    <div className="h-screen font-sans text-light-text dark:text-dark-text bg-light-bg dark:bg-dark-bg overflow-hidden">
        <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} settings={settings} onSettingsChange={handleSettingsChange} onApiSettingsChange={handleApiSettingsChange} />
        <div
            className="fixed z-20 w-[calc(100%-2rem)] max-w-md bottom-4 left-1/2 -translate-x-1/2 md:bottom-auto md:left-auto md:translate-x-0 md:w-20 backdrop-blur-lg border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl transition-all duration-300"
            style={isDesktop ? { top: `${panelPosition.y}px`, left: `${panelPosition.x}px`, transform: isDraggingPanel ? 'scale(1.02)' : 'scale(1)', backgroundColor: panelBgRgba, } : { backgroundColor: panelBgRgba }}
        >
            <div className="hidden md:flex items-center justify-center p-2 cursor-grab active:cursor-grabbing" onMouseDown={isDesktop ? handlePanelDragStart : undefined}>
              <Icon name="dragHandle" className="w-5 h-5 text-gray-400" />
            </div>
            <div className="p-2 flex md:flex-col gap-2">
                <ToolButton myTool={Tool.PROMPT_EDIT} label="Comando" icon="magic" shortcut={settings.shortcuts.selectPromptEdit} isActive={tool === Tool.PROMPT_EDIT} onClick={() => handleToolSelect(Tool.PROMPT_EDIT)} />
                <ToolButton myTool={Tool.BRUSH} label="Pincel" icon="brush" shortcut={settings.shortcuts.selectBrush} isActive={tool === Tool.BRUSH} onClick={() => handleToolSelect(Tool.BRUSH)} />
                <ToolButton myTool={Tool.ERASER} label="Borracha" icon="eraser" shortcut={settings.shortcuts.selectEraser} isActive={tool === Tool.ERASER} onClick={() => handleToolSelect(Tool.ERASER)} />
                <ToolButton myTool={Tool.MOVE} label="Mover" icon="move" shortcut={settings.shortcuts.selectMove} isActive={tool === Tool.MOVE} onClick={() => handleToolSelect(Tool.MOVE)} />
                <div className="border-t border-gray-200 dark:border-gray-600 my-1 md:w-full md:h-px"></div>
                <label htmlFor="image-upload" className="flex-1 md:w-full h-16 cursor-pointer flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-brand-secondary text-white hover:opacity-90 transition-opacity">
                    <Icon name="upload" className="w-5 h-5" />
                    <span className="text-xs">Carregar</span>
                </label>
                <input id="image-upload" type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                <button onClick={handleDownload} disabled={layers.length === 0} className="flex-1 md:w-full h-16 flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-green-600 text-white hover:bg-green-700 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed">
                    <Icon name="download" className="w-5 h-5" />
                    <span className="text-xs">Salvar</span>
                </button>
            </div>
        </div>

        {activeToolOptions && layers.length > 0 && (
          <div className={`fixed z-20 backdrop-blur-lg border-gray-200 dark:border-gray-700 shadow-2xl transition-all duration-300 ${isDesktop ? 'w-72 rounded-xl border' : 'w-full top-[56px] left-0 rounded-none border-b'}`}
            style={isDesktop ? { top: `${toolOptionsPanelPosition.y}px`, left: `${toolOptionsPanelPosition.x}px`, transform: isDraggingToolOptionsPanel ? 'scale(1.02)' : 'scale(1)', backgroundColor: panelBgRgba } : { backgroundColor: panelBgRgba }}
          >
            <div className={`flex items-center justify-between p-2 ${isDesktop ? 'cursor-grab active:cursor-grabbing' : ''}`} onMouseDown={isDesktop ? handleToolOptionsPanelDragStart : undefined} style={{ backgroundColor: panelHeaderBgRgba }}>
              <h2 className="text-sm font-bold pl-2">
                {activeToolOptions === Tool.BRUSH && 'Opções do Pincel'}
                {activeToolOptions === Tool.ERASER && 'Opções da Borracha'}
                {activeToolOptions === Tool.PROMPT_EDIT && 'Edição por Comando'}
              </h2>
              <button onClick={() => setIsToolOptionsPanelCollapsed(prev => !prev)} className="p-1 rounded-full hover:bg-gray-300/50 dark:hover:bg-gray-600/50">
                <Icon name={isToolOptionsPanelCollapsed ? 'chevronDown' : 'chevronUp'} className="w-5 h-5" />
              </button>
            </div>
            <div className={`transition-all duration-300 ease-in-out overflow-hidden ${isToolOptionsPanelCollapsed ? 'max-h-0' : 'max-h-[60vh]'}`}>
              <div className="p-4 space-y-4 overflow-y-auto">
                {activeToolOptions === Tool.PROMPT_EDIT && (
                   <div className="space-y-4">
                     <p className="text-xs text-gray-500 dark:text-gray-400">Descreva a alteração que você deseja fazer em toda a imagem.</p>
                     <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)}
                         onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handlePromptEditSubmit(); } }}
                         placeholder="Ex: faça a imagem parecer uma pintura a óleo"
                         className="w-full p-2 text-sm rounded-md bg-white dark:bg-dark-surface border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none"
                         rows={3} />
                     <KeywordSuggestions />
                     <button onClick={handlePromptEditSubmit} disabled={isLoading || !prompt.trim() || isRateLimited} className="w-full p-2 text-sm font-bold text-white bg-brand-primary rounded-md hover:bg-brand-primary/90 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed">Gerar Alteração</button>
                   </div>
                )}
                {activeToolOptions === Tool.BRUSH && (
                  <div className="space-y-4">
                    <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ex: adicione um chapéu de pirata"
                        className="w-full p-2 text-sm rounded-md bg-white dark:bg-dark-surface border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none"
                        rows={2} />
                    <div className="space-y-2">
                      <label htmlFor="ia-quality" className="text-xs font-medium">Qualidade da Geração</label>
                      <select id="ia-quality" value={settings.ia.quality} onChange={(e) => handleSettingsChange('ia', 'quality', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-dark-surface border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                          <option value="standard">Padrão</option> <option value="creative">Criativo</option> <option value="realistic">Realista</option>
                      </select>
                    </div>
                    <KeywordSuggestions />
                  </div>
                )}
                 {activeToolOptions === Tool.ERASER && (
                   <div className="space-y-2">
                      <label htmlFor="ia-eraser" className="text-xs font-medium">Precisão da Borracha</label>
                      <select id="ia-eraser" value={settings.ia.eraser} onChange={(e) => handleSettingsChange('ia', 'eraser', e.target.value)} className="w-full p-2 text-sm rounded-md bg-white dark:bg-dark-surface border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand-primary focus:border-transparent outline-none">
                          <option value="precise">Precisa</option> <option value="contextual">Contextual</option>
                      </select>
                   </div>
                )}
                {activeToolOptions !== Tool.PROMPT_EDIT && (
                  <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <label htmlFor="brushSize" className="text-sm font-medium">Tamanho: {brushSize}</label>
                    <input id="brushSize" type="range" min="1" max="200" value={brushSize} onChange={(e) => handleBrushSizeChange(Number(e.target.value))}
                        className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-primary" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      {layers.length > 0 && <LayersPanel
          layers={layers}
          activeLayerIndex={activeLayerIndex}
          onLayerSelect={setActiveLayerIndex}
          onLayerUpdate={handleLayerUpdate}
          onDelete={handleDeleteLayer}
          onDuplicate={handleDuplicateLayer}
          position={layersPanelPosition}
          onDragStart={handleLayersPanelDragStart}
          isCollapsed={isLayersPanelCollapsed}
          onToggleCollapse={() => setIsLayersPanelCollapsed(prev => !prev)}
          isDragging={isDraggingLayersPanel}
          theme={settings.appearance.theme}
          opacity={settings.appearance.panelOpacity}
          isDesktop={isDesktop}
          isVisible={isLayersPanelVisible}
          onClose={() => setIsLayersPanelVisible(false)}
        />
      }

      <main className="w-full h-full flex flex-col bg-gray-200 dark:bg-gray-800 overflow-hidden">
        <header className="relative z-10 p-2 md:p-4">
          <div className="flex justify-between items-center px-2">
              <div className="flex items-center gap-2">
                  <button onClick={handleUndo} disabled={layers.length <= 1} title={`Desfazer (${settings.shortcuts.undo.toUpperCase()})`} className="p-2 rounded-full bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-sm hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><Icon name="undo" /></button>
                  <button disabled={true} title={`Refazer (${settings.shortcuts.redo.toUpperCase()})`} className="p-2 rounded-full bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-sm hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><Icon name="redo" /></button>
              </div>
              <div className="hidden md:flex items-center gap-2 bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-sm p-1 rounded-full shadow">
                  <button onClick={() => setZoom(scale / 1.5)} disabled={layers.length === 0 || scale <= MIN_SCALE} title="Diminuir Zoom" className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"><Icon name="zoomOut" className="w-5 h-5"/></button>
                  <input type="range" min={MIN_SCALE} max={MAX_SCALE} step="0.01" value={scale} onChange={(e) => setZoom(parseFloat(e.target.value))} disabled={layers.length === 0} className="w-32 h-1 accent-brand-primary" title={`Zoom: ${Math.round(scale*100)}%`} />
                  <button onClick={() => setZoom(scale * 1.5)} disabled={layers.length === 0 || scale >= MAX_SCALE} title="Aumentar Zoom" className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"><Icon name="zoomIn" className="w-5 h-5"/></button>
                  <div className="text-xs font-mono w-12 text-center" title="Nível de Zoom">{Math.round(scale * 100)}%</div>
                  <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1"></div>
                  <button onClick={fitToScreen} disabled={layers.length === 0} title="Ajustar à Tela" className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"><Icon name="fitScreen" className="w-5 h-5"/></button>
                  <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1"></div>
                  <button onClick={() => setCompareModeActive(prev => !prev)} disabled={layers.length < 2} title="Comparar com Original" className={`p-2 rounded-full disabled:opacity-50 transition-colors ${isCompareModeActive ? 'bg-brand-primary/20 text-brand-primary' : 'hover:bg-gray-200 dark:hover:bg-gray-700'}`}><Icon name="compare" className="w-5 h-5"/></button>
                  <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1"></div>
                  <button onClick={handleResetLayout} title="Redefinir Posição dos Painéis" className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><Icon name="resetLayout" className="w-5 h-5"/></button>
              </div>
              <div className="flex items-center gap-2">
                  {(error || isRateLimited) && ( <div className="text-red-500 text-sm font-semibold p-2 rounded-lg bg-red-500/10 animate-pulse text-right">{isRateLimited ? "Limite de API atingido. Ações da IA pausadas." : error}</div> )}
                  <button onClick={() => setIsLayersPanelVisible(prev => !prev)} disabled={layers.length === 0} title="Painel de Camadas" className="p-2 rounded-full bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-sm hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><Icon name="layers" /></button>
                  <button onClick={() => setIsSettingsOpen(true)} className="p-2 rounded-full bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-sm hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"><Icon name="cog" /></button>
              </div>
          </div>
        </header>
        <div ref={viewportRef} className="relative flex-1 w-full h-full overflow-hidden rounded-lg bg-black/10 dark:bg-black/20 m-2 md:m-4 mt-0"
            onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}
            onMouseLeave={() => { isDrawing.current = false; lastPosition.current = null; setPointerPosition(null); }}
            onMouseEnter={(e) => { const rect = viewportRef.current?.getBoundingClientRect(); if (rect) { setPointerPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top }); } }}
            onWheel={handleWheel} style={{ cursor: getCursor() }} >
          {layers.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="text-center text-gray-500 dark:text-gray-400 p-4">
                <Icon name="upload" className="w-16 h-16 mx-auto mb-4" />
                <h2 className="text-xl font-semibold">Comece carregando uma imagem</h2>
                <p>Use o painel de ferramentas para iniciar.</p>
              </div>
            </div>
          )}
          <div className="relative" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0', opacity: layers.length > 0 ? 1 : 0, imageRendering: settings.performance.renderQuality === 'performance' && isInteracting ? 'pixelated' : 'auto' }}>
            <canvas ref={canvasRef} className="max-w-none max-h-none" />
            <canvas ref={maskCanvasRef} className="absolute top-0 left-0 pointer-events-none opacity-50"/>
          </div>
          {isCompareModeActive && layers.length > 1 && (
            <div className="absolute top-0 left-0 pointer-events-none" style={{ width: canvasRef.current?.width, height: canvasRef.current?.height, transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
              <canvas ref={beforeCanvasRef} className="absolute top-0 left-0" />
              <canvas ref={afterCanvasRef} className="absolute top-0 left-0" style={{ clipPath: `polygon(${compareSliderPosition}% 0, 100% 0, 100% 100%, ${compareSliderPosition}% 100%)`}} />
               <div className="absolute top-0 bottom-0 w-1 bg-white/50 backdrop-blur-sm cursor-ew-resize pointer-events-auto" style={{ left: `${compareSliderPosition}%`}} onMouseDown={(e) => { e.preventDefault(); setIsDraggingSlider(true); }}>
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-lg text-brand-primary">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M8 9l4-4 4 4m0 6l-4 4-4-4"></path></svg>
                 </div>
               </div>
            </div>
          )}
          {pointerPosition && layers.length > 0 && tool !== Tool.MOVE && tool !== Tool.PROMPT_EDIT && !isCompareModeActive && (
            <div className="absolute border-2 border-white rounded-full pointer-events-none -translate-x-1/2 -translate-y-1/2"
              style={{ left: pointerPosition.x, top: pointerPosition.y, width: brushSize * scale, height: brushSize * scale, mixBlendMode: 'difference' }}/>
          )}
          {isLoading && <LoadingOverlay />}
          {showBrushPreview && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none z-50 transition-opacity duration-300">
                <div className="bg-black/20 border-2 border-white/50 rounded-full" style={{ width: brushSize, height: brushSize, maxWidth: '80vw', maxHeight: '80vh' }} />
                <p className="mt-2 px-2 py-1 bg-black/60 text-white text-sm font-mono rounded-md shadow-lg">{brushSize}px</p>
            </div>
          )}
        </div>
      </main>
      
      <div className={`fixed left-1/2 -translate-x-1/2 z-50 transition-all duration-500 ease-in-out ${notification ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'} ${isDesktop ? 'bottom-5' : 'bottom-24'}`}>
        <div className="flex items-center gap-3 bg-light-surface dark:bg-dark-surface p-3 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700">
          <Icon name="sparkles" className="w-5 h-5 text-brand-primary" />
          <p className="text-sm font-medium">{notification}</p>
        </div>
      </div>
      
      <VoiceAgentButton />
    </div>
  );
};

export default App;
