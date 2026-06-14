import React, { useState, useEffect, useRef } from 'react';
import { playWarningSiren, stopWarningSiren, playBeepSound } from '../utils/audio';
import { EmergencyContact, UserSettings } from '../types';
import { Shield, Volume2, VolumeX, Video, X, AlertTriangle, PhoneCall, RefreshCw, Layers } from 'lucide-react';

interface SOSScreenerProps {
  contacts: EmergencyContact[];
  settings: UserSettings;
  userCoords: { x: number; y: number } | null;
  onCancel: () => void;
}

export const SOSScreener: React.FC<SOSScreenerProps> = ({
  contacts,
  settings,
  userCoords,
  onCancel,
}) => {
  const [countdown, setCountdown] = useState<number>(5);
  const [isTriggered, setIsTriggered] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<boolean>(false);
  const [isSirenActive, setIsSirenActive] = useState<boolean>(settings.alarmSiren);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [alertLogs, setAlertLogs] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Sound effects on tick
  useEffect(() => {
    if (countdown > 0 && !isTriggered) {
      const timer = setTimeout(() => {
        setCountdown((prev) => prev - 1);
        playBeepSound(600, 0.08);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && !isTriggered) {
      triggerAlarm();
    }
  }, [countdown, isTriggered]);

  // Request camera stream if permission active
  useEffect(() => {
    if (isTriggered && settings.autoRecordVideo) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((mediaStream) => {
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        })
        .catch((err) => {
          console.warn('Camera stream couldn\'t start:', err);
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isTriggered]);

  // Handle siren playback based on active status
  useEffect(() => {
    if (isTriggered) {
      if (isSirenActive) {
        playWarningSiren();
      } else {
        stopWarningSiren();
      }
    }
    return () => {
      stopWarningSiren();
    };
  }, [isTriggered, isSirenActive]);

  const triggerAlarm = () => {
    setIsTriggered(true);
    setAlertLogs([
      `Kritik acil durum protokolü başlatıldı.`,
      `Konum koordinatları belirleniyor... [34.008, 41.012]`,
      ...contacts.map((c) => `Acil durum SMS'i ve konumu gönderildi: ${c.name} (${c.phone})`),
      `Güvenli Belediye merkezlerine alarm sinyali iletildi.`,
    ]);
  };

  const handlePinPress = (num: string) => {
    setPinError(false);
    if (pinInput.length < 4) {
      const nextInput = pinInput + num;
      setPinInput(nextInput);
      playBeepSound(900, 0.05);

      if (nextInput.length === 4) {
        if (nextInput === settings.emergencyPin) {
          // Success code!
          cancelEmergency();
        } else {
          setPinError(true);
          setPinInput('');
          playBeepSound(300, 0.3);
          setTimeout(() => setPinError(false), 1500);
        }
      }
    }
  };

  const clearPin = () => {
    setPinInput('');
    playBeepSound(400, 0.1);
  };

  const cancelEmergency = () => {
    stopWarningSiren();
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    onCancel();
  };

  const toggleSiren = () => {
    setIsSirenActive(!isSirenActive);
    playBeepSound(500, 0.1);
  };

  return (
    <div className="fixed inset-0 bg-[#070b13] text-white z-50 overflow-y-auto flex flex-col justify-between pt-safe pb-safe px-6">
      {/* HEADER STATUS */}
      <header className="py-6 flex justify-between items-center bg-[#070b13]">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
          <h2 className="text-lg font-headline font-bold text-red-500 uppercase tracking-widest">
            {isTriggered ? 'SOS - ACTİVE' : 'SOS - GERİ SAYIM'}
          </h2>
        </div>
        <button
          onClick={cancelEmergency}
          aria-label="Kapat"
          className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 transition"
        >
          <X className="w-5 h-5 text-slate-300" />
        </button>
      </header>

      {/* ACTIVE SCREEN AREA */}
      <div className="flex-grow flex flex-col items-center justify-center py-4">
        {!isTriggered ? (
          /* COUNTDOWN / PIN CANCELLATION STATE */
          <div className="w-full max-w-sm flex flex-col items-center text-center space-y-6">
            <div className="w-28 h-28 bg-red-600/15 border-4 border-red-600 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-5xl font-black text-red-500 font-mono select-none">{countdown}</span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-red-500">Acil Durum Başlatılıyor</h3>
              <p className="text-xs text-slate-400">
                Geri sayım bittiğinde yakınlarınıza ve güvenlik güçlerine anlık konumunuzla birlikte SOS uyarısı gönderilecektir.
              </p>
            </div>

            {/* Simulated instant activation trigger */}
            <button
              onClick={triggerAlarm}
              className="py-3 px-6 bg-red-600 text-white font-semibold rounded-xl text-sm flex items-center gap-2 hover:bg-red-700 active:scale-95 transition-all w-full justify-center"
            >
              <AlertTriangle className="w-4 h-4 animate-bounce" />
              Geri Sayımı Atla ve Hemen SOS Ver
            </button>

            {/* PIN PAD TO CANCEL INTRUSION */}
            <div className="w-full bg-slate-900/80 p-4 rounded-xl border border-slate-800 space-y-4">
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500">
                  Güvenlik İptal Şifresi
                </span>
                <div className="flex gap-2">
                  {[...Array(4)].map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
                        pinError
                          ? 'bg-red-500 border-red-500'
                          : idx < pinInput.length
                          ? 'bg-amber-400 border-amber-400'
                          : 'border-slate-700 bg-transparent'
                      }`}
                    />
                  ))}
                </div>
                {pinError && (
                  <span className="text-xs text-red-400 font-semibold animate-pulse mt-0.5">
                    Hatalı Şifre (Varsayılan: 1234)
                  </span>
                )}
              </div>

              {/* Pin Grid pad */}
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                  <button
                    key={num}
                    onClick={() => handlePinPress(num)}
                    className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-lg font-bold font-mono transition"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={clearPin}
                  className="py-3 bg-slate-800 text-xs tracking-wider uppercase font-bold text-red-400 font-sans hover:bg-slate-700 active:bg-slate-600 rounded-lg transition"
                >
                  Sil
                </button>
                <button
                  onClick={() => handlePinPress('0')}
                  className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-lg font-bold font-mono transition"
                >
                  0
                </button>
                <button className="py-3 bg-transparent text-slate-600 text-xs text-center font-bold font-mono transition cursor-default">
                  PIN
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVATED ALARM SECURE STREAMING STATE */
          <div className="w-full max-w-md flex flex-col space-y-4">
            {/* Visual warning flash box with simulated preview */}
            <div className="relative aspect-[4/3] bg-zinc-950 rounded-xl overflow-hidden border border-red-600/30 shadow-lg">
              {stream ? (
                /* LIVE REAL CAMERA STREAM */
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                /* SIMULATED CAMERA RECORDER GIVING CONFIDENCE FEEDBACK */
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 text-slate-500">
                  <Video className="w-12 h-12 text-slate-800 animate-pulse mb-2" />
                  <span className="text-xs text-slate-500 text-center px-4 leading-relaxed">
                    Kamera güvenliği aktifleşiyor. Video kaydınız güvenli sunucularımıza şifrelenerek otomatik yüklenmektedir.
                  </span>
                  {/* Subtle red simulation scanning line */}
                  <div className="absolute left-0 w-full h-[1.5px] bg-red-600/40 animate-bounce top-1/2" />
                </div>
              )}

              {/* REC OVERLAY FILTER */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 px-2.5 py-1 rounded-full border border-red-600 animate-pulse">
                <div className="w-2.5 h-2.5 rounded-full bg-red-600" />
                <span className="text-[10px] font-mono tracking-wider text-red-500 font-bold uppercase">Kaydediliyor</span>
              </div>

              {/* Location telemetry coordinates in real time */}
              <div className="absolute bottom-3 left-3 bg-black/60 text-[10px] font-mono text-slate-400 p-2 rounded-lg leading-relaxed max-w-[200px]">
                <p>GPS: 41°01'44"N 29°00'22"E</p>
                <p>Zil/Siren: {isSirenActive ? 'AKTİF (80dB)' : 'SESSİZ'}</p>
                <p>İletişim: GSM Devrede</p>
              </div>
            </div>

            {/* ALERT SYSTEM TELEMETRY LOGS */}
            <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-xl space-y-2 h-44 overflow-y-auto font-mono text-xs text-emerald-400 select-none">
              <div className="text-[10px] text-slate-500 flex justify-between border-b border-slate-900 pb-1.5">
                <span>AKTİF PROTOKOL: ACİL_ALTI</span>
                <span>KANALLAR: OK</span>
              </div>
              {alertLogs.map((log, index) => (
                <div key={index} className="flex gap-1.5 items-start">
                  <span className="text-slate-600">&gt;</span>
                  <p>{log}</p>
                </div>
              ))}
            </div>

            {/* CONTROLS */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={toggleSiren}
                className={`py-3.5 rounded-xl border flex items-center justify-center gap-2.5 transition active:scale-95 ${
                  isSirenActive
                    ? 'bg-amber-500/10 border-amber-600 text-amber-400'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {isSirenActive ? (
                  <>
                    <Volume2 className="w-5 h-5 animate-bounce" />
                    <span>Siren Kapat</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-5 h-5" />
                    <span>Siren Sessiz</span>
                  </>
                )}
              </button>

              <button
                className="py-3.5 bg-red-600 hover:bg-red-700 active:scale-95 transition text-white border border-red-500 rounded-xl flex items-center justify-center gap-2.5 font-bold"
                onClick={() => {
                  playBeepSound(1200, 0.4);
                  setAlertLogs((prev) => [
                    ...prev,
                    `[BAŞARILI] Beşiktaş Polis Merkezi telefon hattı bağlandı (SIMULATOR)`,
                  ]);
                }}
              >
                <PhoneCall className="w-5 h-5" />
                <span>Polisi Ara</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER ALERT POLICY GUIDE */}
      <footer className="py-6 text-center text-[10px] text-slate-500 pb-safe leading-relaxed">
        SafeRoute Kişisel Veri ve Güvenlik Protokolleri yürürlüktedir. Acil durumlarda yapay zeka analizli koordinatlar
        en güvenli şekilde yetkili acil yardım merkezleriyle eşzamanlı paylaşılır.
      </footer>
    </div>
  );
};
