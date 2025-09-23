
import React, { useState, useEffect } from 'react';

const loadingMessages = [
  "Aprimorando pixels com magia digital...",
  "Consultando os oráculos da criatividade...",
  "Renderizando sua obra-prima...",
  "A IA está pensando em alta velocidade...",
  "Aguarde, a mágica está acontecendo...",
  "Processando sua imagem com a GPU do futuro...",
];

const LoadingOverlay: React.FC = () => {
  const [message, setMessage] = useState(loadingMessages[0]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setMessage(loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
    }, 3000);

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-50 backdrop-blur-sm">
      <div className="w-16 h-16 border-4 border-t-brand-primary border-r-brand-primary border-b-brand-primary/30 border-l-brand-primary/30 rounded-full animate-spinner-ease-spin"></div>
      <p className="text-white text-lg mt-6 font-medium text-center px-4">{message}</p>
    </div>
  );
};

export default LoadingOverlay;
