import React, { useState } from 'react';
import { Copy, Check, Send, X, Shield, Landmark } from 'lucide-react';
import { playBeepSound } from '../utils/audio';

interface ShareLiveLocationProps {
  onClose: () => void;
}

export const ShareLiveLocation: React.FC<ShareLiveLocationProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);
  
  const shareMessage = `Güvendeyim! SafeRoute uygulaması üzerinden anlık güvenli konumumu paylaşıyorum. Beni haritada anlık olarak takip edebilirsin: https://safe.route/live/tr-73891`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareMessage);
    setCopied(true);
    playBeepSound(1000, 0.08);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden text-white shadow-2xl animate-in slide-in-from-bottom duration-300">
        <header className="p-4 bg-slate-950 flex justify-between items-center border-b border-slate-850">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-sm">Canlı Konum Takibi Başlat</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-5 space-y-4">
          <div className="flex justify-center flex-col items-center py-4 bg-slate-950/60 rounded-xl space-y-2 border border-slate-850">
            <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <Shield className="w-6 h-6 animate-pulse" />
            </div>
            <p className="text-xs text-slate-300 text-center px-6 leading-relaxed">
              SafeRoute canlı konum takibi oluşturuldu. Aşağıdaki bağlantıyı sevdiklerinizle paylaşarak onların sizi haritada anlık izlemesini sağlayabilirsiniz.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Hazır Mesaj Taslağı</span>
            <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-300 leading-relaxed max-h-24 overflow-y-auto">
              {shareMessage}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={copyToClipboard}
              className={`py-3.5 rounded-xl font-semibold text-xs uppercase tracking-wider border flex items-center justify-center gap-2 transition active:scale-95 ${
                copied
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-755'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Panoya Kopyala</span>
                </>
              )}
            </button>

            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playBeepSound(900, 0.1)}
              className="py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-95 shadow-md"
            >
              <Send className="w-4 h-4" />
              <span>WhatsApp ile Gönder</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
