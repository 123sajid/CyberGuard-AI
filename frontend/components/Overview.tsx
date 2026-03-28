'use client';

import { useEffect, useState, useRef } from 'react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export default function DashboardOverview() {
  const [stats, setStats] = useState<any>(null);
  const [isExporting, setIsExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/dashboard/stats', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
    .then(res => res.json())
    .then(data => setStats(data));
  }, []);

  const exportToPDF = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(reportRef.current, { backgroundColor: '#0f172a', scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.setFontSize(18);
      pdf.text('Executive Security Compliance Report', 14, 15);
      pdf.setFontSize(10);
      pdf.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);
      
      pdf.addImage(imgData, 'PNG', 0, 30, pdfWidth, pdfHeight);
      pdf.save(`CyberGuard_Executive_Report_${new Date().getTime()}.pdf`);
    } catch (err) {
      console.error('Failed to export PDF', err);
      alert('Failed to generate PDF report.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!stats) return <div className="animate-pulse flex space-x-4">Loading dashboard...</div>;

  return (
    <div className="space-y-6" ref={reportRef}>
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">SOC Overview</h1>
          <p className="text-slate-400">Real-time threat intelligence and alert status across your infrastructure.</p>
        </div>
        <button 
          onClick={exportToPDF}
          disabled={isExporting}
          className="flex items-center px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-sm font-semibold transition shadow-lg shadow-indigo-500/20 disabled:animate-pulse"
        >
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          {isExporting ? 'Compiling PDF...' : 'Executive PDF Report'}
        </button>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Total Analyzed Alerts" value={stats.total_alerts} icon="total" color="slate" />
        <KPICard title="Critical Threats" value={stats.critical} icon="critical" color="red" />
        <KPICard title="High Severity" value={stats.high} icon="high" color="orange" />
        <KPICard title="Average Risk Score" value={stats.avg_risk_score} suffix="/100" icon="score" color="indigo" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        {/* Recent Critical Threats Table */}
        <div className="lg:col-span-2 glass-panel p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
            <span className="w-2 h-2 rounded-full bg-red-500 mr-2 animate-pulse"></span>
            Action Required: Recent High-Risk Threats
          </h2>
          {stats.recent_critical.length === 0 ? (
            <div className="text-sm text-slate-400 py-8 text-center border border-dashed border-slate-700/50 rounded-xl">
              No critical threats detected recently.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 bg-slate-800/50 uppercase rounded-lg">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Threat Type</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Summary</th>
                    <th className="px-4 py-3 rounded-tr-lg">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_critical.map((log: any) => (
                    <tr key={log.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition">
                      <td className="px-4 py-3 font-medium text-white">{log.threat_type}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded inline-flex text-xs font-semibold ${
                          log.severity === 'Critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 
                          'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                        }`}>
                          {log.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 truncate max-w-xs">{log.summary}</td>
                      <td className="px-4 py-3 text-slate-400">{new Date(log.created_at).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Threat Vectors Chart Alternative */}
        <div className="glass-panel p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Top Threat Vectors</h2>
          <div className="space-y-4">
            {stats.top_threat_types.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No data available yet.</p>
            ) : (
              stats.top_threat_types.map((type: any, index: number) => {
                const max = stats.top_threat_types[0].count;
                const percentage = Math.round((type.count / max) * 100);
                return (
                  <div key={index}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-300">{type.type}</span>
                      <span className="text-slate-400 font-mono">{type.count}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div className="bg-gradient-to-r from-indigo-500 to-sky-400 h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KPICard({ title, value, suffix = '', color }: any) {
  const colors: any = {
    slate: 'from-slate-600 to-slate-400 text-slate-400 bg-slate-500/10 border-slate-500/20',
    red: 'from-red-600 to-rose-400 text-red-500 bg-red-500/10 border-red-500/20',
    orange: 'from-orange-500 to-amber-400 text-orange-400 bg-orange-500/10 border-orange-500/20',
    indigo: 'from-indigo-500 to-sky-400 text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
  };

  const scheme = colors[color] || colors.slate;

  return (
    <div className={`glass-card p-6 border ${scheme.split(' border-')[1]}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-sm font-semibold uppercase tracking-wider mb-2 ${scheme.split(' text-')[1].split(' ')[0]}`}>{title}</p>
          <h3 className="text-4xl font-black text-white tracking-tight flex items-baseline">
            {value}
            {suffix && <span className="text-xl text-slate-500 ml-1 font-medium">{suffix}</span>}
          </h3>
        </div>
      </div>
    </div>
  );
}
