'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Overview from '../../components/Overview';
import ThreatMonitor from '../../components/ThreatMonitor';
import AICopilot from '../../components/AICopilot';
import AttackPathMap from '../../components/AttackPathMap';
import MalwareScanner from '../../components/MalwareScanner';
import Settings from '../../components/Settings';
import AccessControl from '../../components/AccessControl';

export default function DashboardApp() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  
  // Use state to keep components alive in background
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
      return;
    }
    
    // Fetch profile
    fetch('http://localhost:8000/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (!res.ok) throw new Error();
      return res.json();
    })
    .then(data => setUser(data))
    .catch(() => {
      localStorage.removeItem('token');
      router.push('/');
    });
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  // Check URL hash for initial tab if desired
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (['overview', 'map', 'logs', 'scanner', 'copilot', 'settings', 'access'].includes(hash)) {
        setActiveTab(hash);
      }
    };
    
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (!user) return <div className="min-h-screen flex items-center justify-center text-white">Loading Dashboard...</div>;

  return (
    <div className="flex min-h-screen overflow-hidden bg-slate-950 text-slate-50">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800/60 bg-slate-900/50 backdrop-blur-xl flex flex-col z-20">
        <div className="p-6 border-b border-slate-800/60 flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-400 p-1.5 shadow-lg shadow-indigo-500/20">
            <svg className="w-full h-full text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <span className="font-bold text-lg tracking-tight">CyberGuard</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-3">Intelligence</div>
            <ul className="space-y-1">
              <NavItem id="overview" current={activeTab} setTab={setActiveTab} icon="chart">Overview</NavItem>
              <NavItem id="map" current={activeTab} setTab={setActiveTab} icon="map">Attack Map</NavItem>
              <NavItem id="logs" current={activeTab} setTab={setActiveTab} icon="doc">Threat Monitor</NavItem>
              <NavItem id="scanner" current={activeTab} setTab={setActiveTab} icon="shield">Malware Sandbox</NavItem>
              <NavItem id="copilot" current={activeTab} setTab={setActiveTab} icon="bot">AI Copilot</NavItem>
            </ul>
          </div>
          
          <li className="pt-4">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-3">Configuration</div>
            <ul className="space-y-1">
              <NavItem id="settings" current={activeTab} setTab={setActiveTab} icon="settings">Settings</NavItem>
              <NavItem id="access" current={activeTab} setTab={setActiveTab} icon="shield">Access Control</NavItem>
            </ul>
          </li>
        </nav>

        <div className="p-4 border-t border-slate-800/60">
          <div className="flex items-center p-3 rounded-xl bg-slate-800/30">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
              <p className="text-xs text-slate-400 truncate uppercase">{user.role}</p>
            </div>
            <button onClick={logout} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto z-10 relative">
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] opacity-5 pointer-events-none" />
        
        <div className="flex-1 p-8">
          <div className={activeTab === 'overview' ? 'block' : 'hidden'}>
            <Overview />
          </div>
          <div className={activeTab === 'map' ? 'block' : 'hidden'}>
            <AttackPathMap />
          </div>
          <div className={activeTab === 'logs' ? 'block' : 'hidden'}>
            <ThreatMonitor />
          </div>
          <div className={activeTab === 'scanner' ? 'block' : 'hidden'}>
            <MalwareScanner />
          </div>
          <div className={activeTab === 'copilot' ? 'block' : 'hidden'}>
            <AICopilot />
          </div>
          <div className={activeTab === 'settings' ? 'block' : 'hidden'}>
            <Settings />
          </div>
          <div className={activeTab === 'access' ? 'block' : 'hidden'}>
            <AccessControl />
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ id, current, setTab, icon, children, disabled = false }: any) {
  const active = id === current;
  return (
    <li>
      <button 
        onClick={() => {
          if (!disabled) {
            setTab(id);
            window.location.hash = id;
          }
        }}
        className={`w-full flex items-center px-3 py-2.5 text-sm rounded-lg transition-all duration-200 group ${
          disabled ? 'opacity-50 cursor-not-allowed text-slate-500' :
          active 
            ? 'bg-indigo-500/10 text-indigo-400 font-medium border border-indigo-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' 
            : 'text-slate-400 hover:text-slate-50 hover:bg-slate-800/50'
        }`}
      >
        <span className={`mr-3 transition-colors ${active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
          {getIcon(icon)}
        </span>
        {children}
      </button>
    </li>
  );
}

function getIcon(name: string) {
  if (name === 'chart') return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
  if (name === 'map') return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>;
  if (name === 'doc') return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
  if (name === 'bot') return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
  if (name === 'settings') return <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
  if (name === 'shield') return <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>;
  return null;
}
