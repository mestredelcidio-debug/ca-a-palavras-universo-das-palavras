import React from 'react';
import { UniversoGameApp } from './games/universo-das-palavras/UniversoGameApp';

export default function App() {
  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      <main className="flex-1 min-h-0 flex flex-col">
        <UniversoGameApp />
      </main>
    </div>
  );
}
