'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import react-force-graph-2d to prevent SSR canvas issues in Next.js
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

export default function AttackPathMap() {
  const [graphData, setGraphData] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  const fetchGraphData = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/dashboard/network-graph', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setGraphData(data);
    } catch (e) {
      console.error('Failed to fetch graph data', e);
    }
  };

  useEffect(() => {
    fetchGraphData();
    // Poll for live mapping updates
    const timer = setInterval(fetchGraphData, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight - 80 // Adjust for header
      });
    }
    
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight - 80
        });
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [graphData]);

  if (!graphData) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-indigo-400">Mapping Enterprise Architecture...</div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col" ref={containerRef}>
      <header className="mb-6 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2 flex items-center">
              <svg className="w-8 h-8 mr-3 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              Live Attack Path Graph
            </h1>
            <p className="text-slate-400">Watch lateral movement and visual threat vectors connecting to your internal DMZ resources.</p>
          </div>
          <div className="flex gap-4">
            <div className="flex items-center text-xs text-slate-400 font-mono">
              <span className="w-3 h-3 bg-red-500 rounded-full mr-2 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse"></span> Critical Node
            </div>
            <div className="flex items-center text-xs text-slate-400 font-mono">
              <span className="w-3 h-3 bg-emerald-500 rounded-full mr-2"></span> Secure Asset
            </div>
            <div className="flex items-center text-xs text-slate-400 font-mono">
              <span className="w-3 h-3 bg-sky-500 rounded-full mr-2"></span> Firewall
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 glass-panel overflow-hidden relative rounded-xl border border-slate-800/80 shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/50 to-slate-950/90 pointer-events-none z-0"></div>
        {typeof window !== 'undefined' && graphData.nodes.length > 0 && (
          <div className="z-10 relative">
            <ForceGraph2D
              width={dimensions.width}
              height={dimensions.height}
              graphData={graphData}
              nodeLabel="name"
              nodeColor={(node: any) => node.color}
              nodeRelSize={6}
              linkColor={(link: any) => link.color}
              linkWidth={(link: any) => link.isThreat ? 3 : 1}
              linkDirectionalParticles={4}
              linkDirectionalParticleWidth={(link: any) => link.isThreat ? 4 : 1.5}
              linkDirectionalParticleSpeed={(link: any) => link.isThreat ? 0.01 : 0.005}
              backgroundColor="rgba(0,0,0,0)"
              nodeCanvasObject={(node: any, ctx, globalScale) => {
                const label = node.name;
                const fontSize = 12 / globalScale;
                ctx.font = `${fontSize}px Sans-Serif`;
                const textWidth = ctx.measureText(label).width;
                const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2); 
                
                // Draw glow for compromised nodes
                if (node.isCompromised) {
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, node.size + 4, 0, 2 * Math.PI, false);
                  ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
                  ctx.fill();
                }

                ctx.beginPath();
                ctx.arc(node.x, node.y, node.size, 0, 2 * Math.PI, false);
                ctx.fillStyle = node.color;
                ctx.fill();

                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = node.isCompromised ? '#ef4444' : '#94a3b8';
                ctx.fillText(label, node.x, node.y + node.size + fontSize + 2);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
