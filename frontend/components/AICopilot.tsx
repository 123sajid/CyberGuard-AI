'use client';

import { useState, useRef, useEffect } from 'react';

export default function AICopilot() {
  const [messages, setMessages] = useState<any[]>([
    { role: 'assistant', content: 'Hello! I am CyberGuard Copilot. How can I assist you with your security investigations today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const newMsgs = [...messages, { role: 'user', content: input }];
    setMessages(newMsgs);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:8000/api/chat/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          message: input,
          history: messages.slice(-10) // Only send history (excluding the new message) to save tokens
        }),
      });

      const data = await res.json();
      setMessages([...newMsgs, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setMessages([...newMsgs, { role: 'assistant', content: 'Connection to agent failed. Please ensure Ollama is running (`ollama serve`).' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      <header className="mb-6 flex-shrink-0">
        <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2 flex items-center">
          <svg className="w-8 h-8 mr-3 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          AI Security Copilot
        </h1>
        <p className="text-slate-400">Ask questions about alerts, mitigation strategies, or threat hunting.</p>
      </header>

      <div className="flex-1 glass-panel flex flex-col overflow-hidden relative">
        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl p-4 ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-indigo-500 to-sky-500 text-white rounded-tr-sm shadow-lg shadow-indigo-500/20' 
                  : 'bg-slate-800/80 border border-slate-700 text-slate-200 rounded-tl-sm shadow-xl'
              }`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center mb-2">
                    <div className="w-5 h-5 rounded overflow-hidden mr-2 bg-indigo-500 flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">CyberGuard AI</span>
                  </div>
                )}
                {/* Cheap markdown render for bullet points */}
                <div className="whitespace-pre-wrap text-sm leading-relaxed" 
                     dangerouslySetInnerHTML={{__html: msg.content.replace(/\n\d\./g, '<br/>$&').replace(/\n\*/g, '<br/>*')}} />
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-800/80 border border-slate-700 text-slate-400 rounded-2xl rounded-tl-sm p-4 flex items-center space-x-2">
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-900 border-t border-slate-800/80">
          <form onSubmit={sendMessage} className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for remediation advice, or general threat intelligence..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-4 pr-12 py-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="absolute right-2 p-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:hover:bg-indigo-500"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
            </button>
          </form>
          <div className="text-center mt-2">
            <p className="text-[10px] text-slate-500">AI output generated by local Ollama LLM. Verify critical information before taking action.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
