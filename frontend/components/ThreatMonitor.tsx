'use client';

import { useEffect, useState, useRef, Fragment } from 'react';

export default function ThreatMonitor() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [expandedLog, setExpandedLog] = useState<number | null>(null);
  const [mitigatingId, setMitigatingId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/logs/?limit=50', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    // Auto-refresh every 15s to see background analysis results
    const timer = setInterval(fetchLogs, 15000);
    return () => clearInterval(timer);
  }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await fetch('http://localhost:8000/api/logs/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData,
      });
      // Clear input & fetch logs
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchLogs();
      alert('File uploaded successfully. AI is analyzing logs in the background.');
    } catch (e) {
      console.error('Upload failed', e);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleMitigate = async (logId: number) => {
    if (!confirm('Are you sure you want to automatically execute the mitigation script?')) return;
    setMitigatingId(logId);
    try {
      const res = await fetch(`http://localhost:8000/api/logs/${logId}/mitigate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setLogs(logs.map(l => l.id === logId ? { ...l, is_mitigated: true } : l));
        alert('Threat mitigation triggered successfully. Firewall rules updated.');
      }
    } catch (e) {
      alert('Failed to trigger mitigation.');
    } finally {
      setMitigatingId(null);
    }
  };

  const getSeverityBadge = (sev: string) => {
    const colors: any = {
      Critical: 'bg-red-500/20 text-red-400 border-red-500/30',
      High: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      Medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      Low: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
    };
    const c = colors[sev] || 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    return <span className={`px-2 py-1 rounded inline-flex text-xs font-semibold border ${c}`}>{sev || 'Pending'}</span>;
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">Threat Monitor</h1>
          <p className="text-slate-400">Review raw logs and AI-generated threat explanations.</p>
        </div>
        <div className="flex gap-3">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv,.json,.txt" className="hidden" />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm font-medium transition disabled:animate-pulse"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            {uploading ? 'Processing...' : 'Upload Logs (CSV/JSON)'}
          </button>
          <button onClick={fetchLogs} className="p-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          </button>
        </div>
      </header>

      <div className="glass-panel overflow-hidden">
        {loading && logs.length === 0 ? (
          <div className="p-10 text-center text-slate-400 animate-pulse">Loading logs...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-xs text-slate-400 bg-slate-800/80 uppercase">
                <tr>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Threat Type</th>
                  <th className="px-4 py-3 w-1/3">AI Summary</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {logs.map((log) => (
                  <Fragment key={log.id}>
                    <tr className="hover:bg-slate-800/30 transition group">
                      <td className="px-4 py-4 font-mono font-bold">
                        <span className={log.risk_score >= 80 ? 'text-red-400' : log.risk_score >= 50 ? 'text-orange-400' : 'text-slate-400'}>
                          {log.risk_score ? Math.round(log.risk_score) : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-4">{getSeverityBadge(log.severity)}</td>
                      <td className="px-4 py-4 font-medium text-white">{log.threat_type || (log.analyzed ? 'Normal' : 'Analyzing...')}</td>
                      <td className="px-4 py-4 text-slate-300">
                        {log.analyzed ? <div className="line-clamp-2">{log.threat_summary}</div> : <span className="animate-pulse text-indigo-400">AI is analyzing...</span>}
                      </td>
                      <td className="px-4 py-4 text-slate-400 text-xs">{new Date(log.created_at).toLocaleTimeString()}</td>
                      <td className="px-4 py-4 text-right">
                        <button 
                          onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                          className="text-xs font-semibold px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded transition"
                        >
                          {expandedLog === log.id ? 'Hide Details' : 'View Details'}
                        </button>
                      </td>
                    </tr>
                    {expandedLog === log.id && (
                      <tr className="bg-slate-900/80">
                        <td colSpan={6} className="p-6 border-l-2 border-l-indigo-500">
                          <div className="grid grid-cols-2 gap-6">
                            <div>
                              <div className="flex justify-between items-center mb-2">
                                <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">Recommended Action</h4>
                                {log.is_mitigated ? (
                                  <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-xs font-bold flex items-center">
                                    <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                    Mitigated
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleMitigate(log.id)}
                                    disabled={mitigatingId === log.id || !log.analyzed}
                                    className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 flex items-center"
                                  >
                                    {mitigatingId === log.id ? 'Fixing...' : (
                                      <>
                                        <svg className="w-3 h-3 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                        1-Click Mitigate
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                              <div className={`p-4 rounded-lg font-mono text-sm whitespace-pre-wrap ${log.is_mitigated ? 'bg-emerald-950/50 text-emerald-200 border border-emerald-900/50' : 'bg-slate-950/50 text-slate-300'}`}>
                                {log.recommended_action || 'No action required or analysis pending.'}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2 tracking-wider">Raw Log Ingestion Data</h4>
                              <div className="p-4 bg-black/60 rounded-lg text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre">
                                {log.raw_log}
                              </div>
                              {log.mitre_technique && (
                                <div className="mt-3 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-lg inline-flex items-center text-xs text-indigo-300">
                                  <span className="font-bold mr-2">MITRE ATT&CK:</span> {log.mitre_technique}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
