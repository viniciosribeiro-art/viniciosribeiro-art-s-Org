import React from 'react';

type IconProps = {
  name: string;
  className?: string;
};

const Icon: React.FC<IconProps> = ({ name, className = "w-6 h-6" }) => {
  const icons: { [key: string]: React.ReactNode } = {
    microphone: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></>,
    close: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />,
    sun: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />,
    moon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />,
    history: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
    chevronDown: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />,
    chevronUp: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />,
    dragHandle: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />,
    brush: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" />,
    eraser: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />,
    move: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2L12 22M2 12L22 12M5 9L2 12 5 15M19 9L22 12 19 15M9 5L12 2 15 5M9 19L12 22 15 19" />,
    upload: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />,
    download: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />,
    undo: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 010 16h-1" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 14l-4-4 4-4" />,
    redo: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 000 16h1" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l4-4-4-4" />,
    zoomOut: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />,
    zoomIn: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />,
    fitScreen: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4h4m12 4V4h-4M4 16v4h4m12-4v4h-4" />,
    compare: <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zM12 2v20" />,
    resetLayout: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z" />,
    cog: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></>,
    sparkles: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4m10-2v4m-2-2h4M16 17v4m-2-2h4m-11-5v4m-2-2h4" />,
    scissors: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4L8.12 15.88" /><path d="M14.47 14.48L20 20" /><path d="M8.12 8.12L12 12" /></>,
    magic: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v2m5.657 2.343l-1.414 1.414M19 12h-2m-2.343 5.657l-1.414-1.414M12 19v-2m-5.657-2.343l1.414-1.414M5 12h2m2.343-5.657l1.414 1.414" />,
    brain: <><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v0A2.5 2.5 0 0 1 9.5 7v0A2.5 2.5 0 0 1 7 4.5v0A2.5 2.5 0 0 1 9.5 2m0 13A2.5 2.5 0 0 1 12 17.5v0A2.5 2.5 0 0 1 9.5 20v0A2.5 2.5 0 0 1 7 17.5v0A2.5 2.5 0 0 1 9.5 15M4.5 9A2.5 2.5 0 0 1 7 11.5v0A2.5 2.5 0 0 1 4.5 14v0A2.5 2.5 0 0 1 2 11.5v0A2.5 2.5 0 0 1 4.5 9m15 0A2.5 2.5 0 0 1 22 11.5v0A2.5 2.5 0 0 1 19.5 14v0A2.5 2.5 0 0 1 17 11.5v0A2.5 2.5 0 0 1 19.5 9M14.5 9A2.5 2.5 0 0 1 17 11.5v0A2.5 2.5 0 0 1 14.5 14v0A2.5 2.5 0 0 1 12 11.5v0A2.5 2.5 0 0 1 14.5 9m0-5A2.5 2.5 0 0 1 17 6.5v0A2.5 2.5 0 0 1 14.5 9v0A2.5 2.5 0 0 1 12 6.5v0A2.5 2.5 0 0 1 14.5 4" /></>,
    gemini: <><path d="M4.015 13.52c.69.69 1.45.98 2.27.98 1.15 0 2.2-.68 2.8-1.73l4.33 4.33c-.02.06-.03.12-.03.19 0 .84.3 1.6.98 2.27.69.69 1.45.98 2.27.98.82 0 1.58-.29 2.27-.98.69-.68.98-1.44.98-2.26 0-.82-.29-1.58-.98-2.27-.69-.68-1.45-.98-2.27-.98-.59 0-1.15.2-1.63.53l-4.3-4.3c.33-.49.53-1.06.53-1.66s-.2-1.17-.53-1.66l4.3-4.3c.48.33 1.04.53 1.63.53.82 0 1.58-.29 2.27-.98.69-.68.98-1.44.98-2.26 0-.82-.29-1.58-.98-2.27C17.83.29 17.07 0 16.25 0c-.82 0-1.58.29-2.27.98-.68.68-.98 1.44-.98 2.26 0 .07.01.13.03.19l-4.33 4.33c-.6-.99-1.6-1.67-2.73-1.7C5.24 6.01 4.01 7.24 4 8.97l.01 4.55Z"/></>,
    openai: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M18.364 5.636a9 9 0 1 1-12.728 0M12 21V9m-4.243-4.243A2.25 2.25 0 0 1 9.515 3h4.97a2.25 2.25 0 0 1 1.757 1.757l-.001.001M12 9a2.25 2.25 0 0 0-2.25 2.25v0a2.25 2.25 0 0 0 2.25 2.25v0a2.25 2.25 0 0 0 2.25-2.25v0A2.25 2.25 0 0 0 12 9Z"/></>,
    anthropic: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.5 4.5a7.5 7.5 0 1 0 0 15"/></>,
    xai: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m6 6 4 4-4 4m8 0 4-4-4-4"/></>,
    layers: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />,
    trash: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />,
    duplicate: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />,
    eye: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />,
    'eye-off': <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7 .527-1.667 1.49-3.15 2.65-4.325m7.236-1.36a9.993 9.993 0 013.657 1.685C20.268 9.057 21.542 12 21.542 12a15.908 15.908 0 01-2.138 3.532M12 15a3 3 0 11-3-3" />,
    lock: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />,
    unlock: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />,
    blending: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.82-.13 2.67-.38" /><path d="M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2c-.926 0-1.82.13-2.67.38" /></>,
    filter: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L12 14.414V19a1 1 0 01-1.447.894L7 18.5v-4.086L3.293 6.707A1 1 0 013 6V4z" />,
    'plus-circle': <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />,
  };

  const icon = icons[name] || null;

  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      className={className} 
      fill="none" 
      viewBox="0 0 24 24" 
      stroke="currentColor"
    >
      {icon}
    </svg>
  );
};

export default Icon;
