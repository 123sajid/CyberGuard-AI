'use client';

export default function Settings() {
  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">Platform Settings</h1>
        <p className="text-slate-400">Manage your tenant preferences and SIEM integrations.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-6">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
            LLM Configuration
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Active Model</label>
              <select className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-indigo-500">
                <option>Qwen 2.5 (0.5B - Blazing Fast)</option>
                <option>Llama 3 (8B - Balanced)</option>
                <option>Mistral (7B - High Reasoning)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Ollama Host URL</label>
              <input type="text" defaultValue="http://localhost:11434" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
            </div>
            <button className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium rounded-lg transition text-sm">Update AI Engine</button>
          </div>
        </div>

        <div className="glass-panel p-6 opacity-60">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            SOAR Connectors (Coming Soon)
          </h3>
          <div className="space-y-4 text-sm text-slate-300">
            <p>Connect physical APIs to execute real-world mitigation scripts directly from the Threat Monitor.</p>
            <div className="flex items-center justify-between p-3 bg-slate-900 rounded-lg border border-slate-700">
              <span className="font-semibold text-white">AWS WAF (Web App Firewall)</span>
              <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-xs">Unconfigured</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900 rounded-lg border border-slate-700">
              <span className="font-semibold text-white">Cloudflare API</span>
              <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-xs">Unconfigured</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900 rounded-lg border border-slate-700">
              <span className="font-semibold text-white">CrowdStrike Falcon</span>
              <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-xs">Unconfigured</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
