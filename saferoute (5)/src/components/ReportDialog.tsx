import React, { useState } from 'react';
import { SafetyReport } from '../types';
import { AlertTriangle, Eye, Zap, CheckCircle, X, ShieldAlert } from 'lucide-react';

interface ReportDialogProps {
  x: number;
  y: number;
  onSave: (report: Omit<SafetyReport, 'id' | 'timestamp' | 'upvotes'>) => void;
  onClose: () => void;
}

export const ReportDialog: React.FC<ReportDialogProps> = ({ x, y, onSave, onClose }) => {
  const [type, setType] = useState<'unlit' | 'suspicious' | 'construction' | 'safe-spot'>('unlit');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    onSave({
      x,
      y,
      type,
      description,
    });
    setDescription('');
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden text-white shadow-2xl animate-in zoom-in-95 duration-200">
        <header className="p-4 bg-slate-950 flex justify-between items-center border-b border-slate-850">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <h3 className="font-semibold text-sm">Haritaya Risk Bildirimi Ekle</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 uppercase tracking-wider font-mono">Bildirim Türü</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType('unlit')}
                className={`py-3 px-2 text-xs font-semibold rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  type === 'unlit'
                    ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                    : 'bg-slate-950 border-slate-850 text-slate-400'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Bozuk Sokak Lambası</span>
              </button>

              <button
                type="button"
                onClick={() => setType('suspicious')}
                className={`py-3 px-2 text-xs font-semibold rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  type === 'suspicious'
                    ? 'bg-red-500/10 border-red-500 text-red-400'
                    : 'bg-slate-950 border-slate-850 text-slate-400'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>Şüpheli Şahıs/Aktivite</span>
              </button>

              <button
                type="button"
                onClick={() => setType('construction')}
                className={`py-3 px-2 text-xs font-semibold rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  type === 'construction'
                    ? 'bg-blue-500/10 border-blue-500 text-blue-450'
                    : 'bg-slate-950 border-slate-850 text-slate-400'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Yol Çalışması / Karanlık</span>
              </button>

              <button
                type="button"
                onClick={() => setType('safe-spot')}
                className={`py-3 px-2 text-xs font-semibold rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  type === 'safe-spot'
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-450'
                    : 'bg-slate-950 border-slate-850 text-slate-400'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>Devriye / Güvenli Yer</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-desc" className="text-xs text-slate-400 uppercase tracking-wider font-mono">Gözlem Detayı</label>
            <textarea
              id="report-desc"
              rows={3}
              className="w-full bg-slate-950 text-white border border-slate-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 placeholder-slate-600 resize-none leading-relaxed"
              placeholder="Örn: Sokak lambası patlamış, sokak tamamen zifiri karanlık."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Location details */}
          <div className="bg-slate-950/60 p-2.5 rounded-lg text-[10px] font-mono text-slate-500 flex justify-between">
            <span>KONUM KOORDİNATI:</span>
            <span>X: {x}%, Y: {y}% (Haritada Seçildi)</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="py-3 bg-slate-800 text-slate-300 font-semibold text-xs uppercase tracking-wider rounded-xl transition hover:bg-slate-750 active:scale-95"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={!description.trim()}
              className="py-3 bg-amber-500 text-slate-950 font-bold text-xs uppercase tracking-widest rounded-xl transition hover:bg-amber-400 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              Kaydet ve Yayınla
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
