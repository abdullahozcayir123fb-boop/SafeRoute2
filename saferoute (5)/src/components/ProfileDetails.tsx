import React, { useState } from 'react';
import { UserSettings, EmergencyContact, TripLog, RegisterUser } from '../types';
import { 
  User, Shield, ShieldCheck, Mail, Lock, LogOut, Trash2, Award, 
  Sparkles, Clock, MapPin, Eye, Phone, Plus, History, CheckCircle2, ChevronRight, AlertCircle
} from 'lucide-react';
import { playBeepSound } from '../utils/audio';
import { loginWithGoogle, logoutUser, loginAnonymously } from '../firebaseService';

interface ProfileDetailsProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  contacts: EmergencyContact[];
  onAddContact: () => void;
  onUpdateContact: (id: string, updated: Omit<EmergencyContact, 'id'>) => void;
  onDeleteContact: (id: string) => void;
  tripLogs: TripLog[];
  onAddLog: (log: TripLog) => void;
  onClearLogs: () => void;
  authUser: RegisterUser;
  onAuthChange: (auth: RegisterUser) => void;
}

const AVAILABLE_AVATARS = [
  { id: 'owl', name: '🦉 Gece Baykuşu', color: 'border-cyan-500 text-cyan-400 bg-cyan-950/30' },
  { id: 'panda', name: '🐼 Sakin Panda', color: 'border-emerald-500 text-emerald-400 bg-emerald-950/30' },
  { id: 'tiger', name: '🐯 Cesur Kaplan', color: 'border-amber-500 text-amber-400 bg-amber-950/30' },
  { id: 'fox', name: '🦊 Akıllı Tilki', color: 'border-rose-500 text-rose-400 bg-rose-950/30' },
];

export const ProfileDetails: React.FC<ProfileDetailsProps> = ({
  settings,
  onUpdateSettings,
  contacts,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
  tripLogs,
  onAddLog,
  onClearLogs,
  authUser,
  onAuthChange,
}) => {
  // Local active auth toggle if current user logs out
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [userNameInput, setUserNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Authentication flows
  const handleGoogleLogin = async () => {
    setMessage(null);
    try {
      const user = await loginWithGoogle();
      setMessage({ text: `Google ile başarıyla giriş yapıldı! Hoş geldiniz, ${user.displayName || user.email}`, type: 'success' });
      playBeepSound(880, 0.25);
    } catch (err: any) {
      setMessage({ text: `Google girişi başarısız: ${err?.message || err}`, type: 'error' });
      playBeepSound(300, 0.2);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !passwordInput) {
      setMessage({ text: 'Lütfen tüm alanları doldurun!', type: 'error' });
      playBeepSound(300, 0.2);
      return;
    }
    
    // Fallback simulation if they don't want Google
    const registeredUser: RegisterUser = {
      email: emailInput,
      userName: emailInput.split('@')[0],
      isLoggedIn: true,
    };
    onAuthChange(registeredUser);
    onUpdateSettings({
      ...settings,
      userName: emailInput.split('@')[0],
      email: emailInput
    });
    setMessage({ text: 'Başarıyla giriş yapıldı (Simüle Edilmiştir). Gerçek Google girişi için aşağıdaki butonu kullanabilirsiniz!', type: 'success' });
    playBeepSound(880, 0.25);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !userNameInput || !passwordInput) {
      setMessage({ text: 'Tüm bilgileri eksiksiz doldurmalısınız!', type: 'error' });
      playBeepSound(300, 0.2);
      return;
    }
    if (passwordInput.length < 4) {
      setMessage({ text: 'Güvenlik şifreniz en az 4 karakter olmalıdır.', type: 'error' });
      playBeepSound(300, 0.2);
      return;
    }

    const newUser: RegisterUser = {
      email: emailInput,
      userName: userNameInput,
      isLoggedIn: true,
    };
    onAuthChange(newUser);
    onUpdateSettings({
      ...settings,
      userName: userNameInput,
      email: emailInput,
      safetyScoreRating: 150 // Free sign-up XP bonus
    });
    setMessage({ text: 'Hesabınız kuruldu (Simüle Edilmiştir). Gerçek Google girişi için aşağıdaki butonu kullanabilirsiniz!', type: 'success' });
    playBeepSound(1000, 0.3);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setMessage({ text: 'Oturum kapatıldı. Çevrimdışı modu etkin.', type: 'success' });
      playBeepSound(400, 0.15);
    } catch (err: any) {
      onAuthChange({
        email: '',
        userName: '',
        isLoggedIn: false,
      });
      setMessage({ text: 'Simüle oturum kapatıldı.', type: 'success' });
      playBeepSound(400, 0.15);
    }
  };

  const selectAvatar = (id: string) => {
    onUpdateSettings({
      ...settings,
      selectedAvatar: id,
    });
    playBeepSound(700, 0.08);
  };

  // Simulate registering a new custom trip log manually for demonstration
  const handleSimulateTrip = () => {
    const freshLog: TripLog = {
      id: `trip-${Date.now()}`,
      date: 'Şimdi',
      routeName: settings.workAddress ? `${settings.workAddress} -> Ev` : 'Barbaros Bulvarı',
      duration: Math.floor(Math.random() * 15) + 5,
      lightRatio: 90 + Math.floor(Math.random() * 10),
      status: 'completed',
    };
    const newRating = settings.safetyScoreRating + 50;
    
    // Auto rank progression logic based on score XP
    let newBadge = settings.badgeLevel;
    if (newRating >= 400) {
      newBadge = 'SafeRoute Efendisi';
    } else if (newRating >= 250) {
      newBadge = 'Mahalle Koruyucusu';
    } else if (newRating >= 100) {
      newBadge = 'Güvenli Yolcu';
    }

    onUpdateSettings({
      ...settings,
      safetyScoreRating: newRating,
      badgeLevel: newBadge,
    });

    onAddLog(freshLog);
    playBeepSound(950, 0.2);
  };

  // Render Login forms if user is logged out
  if (!authUser.isLoggedIn) {
    return (
      <div id="unauthorized-container" className="space-y-6 pt-2">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-amber-400/10 border border-amber-400/30 rounded-2xl mx-auto flex items-center justify-center text-amber-400">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-display font-bold text-white">SafeRoute Hesabı</h2>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Ayarlarınızı, can yoldaşlarınızı ve seyahat raporlarınızı bulutta saklamak için giriş yapın veya kayıt olun.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="grid grid-cols-2 bg-slate-950 p-1 rounded-xl border border-slate-850">
          <button
            onClick={() => { setAuthTab('login'); setMessage(null); }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              authTab === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Giriş Yap
          </button>
          <button
            onClick={() => { setAuthTab('register'); setMessage(null); }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              authTab === 'register' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        {/* Google Authentication Trigger */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-3 bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-lg transition-all uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer border-2 border-amber-400/80 active:scale-95"
          >
            <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded-md font-black text-[11px]">G</span>
            <span>Google ile Güvenli Giriş Yap</span>
          </button>
          
          <div className="flex items-center pt-2">
            <div className="flex-grow border-t border-slate-850"></div>
            <span className="px-3 text-[9px] text-slate-500 uppercase font-mono">veya yerel simülatör</span>
            <div className="flex-grow border-t border-slate-850"></div>
          </div>
        </div>

        {message && (
          <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            message.type === 'success' 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}>
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{message.text}</span>
          </div>
        )}

        {/* Forms Render */}
        <form onSubmit={authTab === 'login' ? handleLogin : handleRegister} className="space-y-4">
          {authTab === 'register' && (
            <div>
              <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Ad Soyad</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Zeynep Kaplan"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-440"
                  value={userNameInput}
                  onChange={(e) => setUserNameInput(e.target.value)}
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">E-Posta Adresi</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="email"
                placeholder="ornek@saferoute.com"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-440"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Şifre</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="password"
                placeholder="••••••"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-440"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg hover:bg-amber-300 transition-all uppercase tracking-wider"
          >
            {authTab === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
          </button>
        </form>

        <div className="border-t border-slate-850 pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              const demoUser: RegisterUser = { email: 'misafir@saferoute.com', userName: 'Misafir Komşu', isLoggedIn: true };
              onAuthChange(demoUser);
              playBeepSound(600, 0.1);
            }}
            className="text-amber-400 text-xs font-semibold underline hover:text-amber-300"
          >
            Giriş Yapmadan Devam Et (Misafir Modu)
          </button>
        </div>
      </div>
    );
  }

  // Active user's level color mapping
  const badgeColorMapping = {
    'Çaylak Haritacı': 'from-blue-600 to-indigo-600 border-indigo-400 text-indigo-300',
    'Güvenli Yolcu': 'from-emerald-600 to-teal-600 border-teal-400 text-teal-300',
    'Mahalle Koruyucusu': 'from-pink-600 to-rose-600 border-rose-400 text-rose-300',
    'SafeRoute Efendisi': 'from-purple-600 to-amber-600 border-amber-400 text-amber-300',
  };

  // Find active avatar style settings
  const pickedAvatar = AVAILABLE_AVATARS.find(a => a.id === (settings.selectedAvatar || 'owl')) || AVAILABLE_AVATARS[0];

  return (
    <div id="authorized-profile-pane" className="space-y-6">
      
      {/* 1. VISUAL AVATAR & ACHIEVEMENTS LEVEL PROGRESS CARD */}
      <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800/80 p-5 rounded-2xl relative overflow-hidden shadow-xl space-y-4">
        {/* Subtle decorative background lights */}
        <div className="absolute -top-10 -right-10 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-4">
          {/* Avatar frame */}
          <div className={`w-14 h-14 rounded-full border-2 ${pickedAvatar.color} flex items-center justify-center text-xl shadow-inner font-display relative`}>
            {pickedAvatar.id === 'owl' && '🦉'}
            {pickedAvatar.id === 'panda' && '🐼'}
            {pickedAvatar.id === 'tiger' && '🐯'}
            {pickedAvatar.id === 'fox' && '🦊'}
            
            {/* Crown decoration for Level 4 */}
            {settings.badgeLevel === 'SafeRoute Efendisi' && (
              <span className="absolute -top-2.5 -right-1 text-xs">👑</span>
            )}
          </div>

          <div className="space-y-1 flex-grow">
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm text-white">{settings.userName}</h3>
              <span className="text-[9px] bg-amber-400/10 text-amber-300 px-1.5 py-0.5 rounded font-mono font-bold border border-amber-400/25">
                {settings.safetyScoreRating} XP
              </span>
            </div>
            
            {/* Rank badge */}
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>{settings.badgeLevel}</span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Çıkış Yap"
            className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-red-400 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* ProgressBar for Badge Level Up */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>Seviye İlerlemesi</span>
            <span>{settings.safetyScoreRating} / 500 XP</span>
          </div>
          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800/60 p-[1px]">
            <div 
              className="bg-amber-400 h-full rounded-full transition-all duration-500 shadow-[0_0_8px_#fbbf24]" 
              style={{ width: `${Math.min(100, (settings.safetyScoreRating / 500) * 100)}%` }}
            />
          </div>
        </div>

        {/* Quick Simulated Trip Completer for review */}
        <div className="pt-1">
          <button
            onClick={handleSimulateTrip}
            className="w-full py-2 bg-slate-900 border border-slate-800 rounded-xl text-[11px] text-slate-300 hover:text-white flex items-center justify-center gap-1.5 hover:bg-slate-850 active:scale-95 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Sanal Rota Yolculuğu Tamamla (+50 XP)</span>
          </button>
        </div>
      </div>

      {/* 2. INTERACTIVE AVATAR SELECTOR LIST */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-3">
        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest font-mono">Avatar Karakteri Seç</h3>
        <p className="text-[10px] text-slate-500">Profil resminizi canlandırmak için bir hayvan maskotu seçin:</p>
        
        <div className="grid grid-cols-4 gap-2">
          {AVAILABLE_AVATARS.map((avatar) => (
            <button
              key={avatar.id}
              onClick={() => selectAvatar(avatar.id)}
              className={`p-2 rounded-xl text-center border-2 transition-all cursor-pointer ${
                settings.selectedAvatar === avatar.id 
                  ? 'border-amber-400 bg-slate-950/80 scale-105' 
                  : 'border-slate-850 hover:border-slate-700 bg-slate-950/20'
              }`}
            >
              <div className="text-lg mb-1">
                {avatar.id === 'owl' && '🦉'}
                {avatar.id === 'panda' && '🐼'}
                {avatar.id === 'tiger' && '🐯'}
                {avatar.id === 'fox' && '🦊'}
              </div>
              <span className="text-[9px] font-semibold text-slate-400 block truncate">{avatar.name.split(' ')[1]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. PROFILE SETTINGS ADDRESS FORMS */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-3.5">
        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest font-mono">Kişisel Bilgiler & PIN</h3>
        
        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-slate-450 uppercase font-mono block mb-1">Tam Adınız</label>
            <input
              type="text"
              name="userName"
              className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-400 text-slate-200"
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ ...settings, userName: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-450 uppercase font-mono block mb-1">Güvenli Ev Adresi</label>
            <input
              type="text"
              className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-400 text-slate-200"
              value={settings.homeAddress}
              onChange={(e) => onUpdateSettings({ ...settings, homeAddress: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-450 uppercase font-mono block mb-1">Güvenli İşyeri Adresi</label>
            <input
              type="text"
              className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-400 text-slate-200"
              value={settings.workAddress}
              onChange={(e) => onUpdateSettings({ ...settings, workAddress: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-450 uppercase font-mono block mb-1">SOS Güvenlik İptal Şifresi (PIN)</label>
            <input
              type="text"
              maxLength={4}
              className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs font-mono font-bold tracking-widest text-amber-400 focus:outline-none focus:border-amber-400"
              value={settings.emergencyPin}
              onChange={(e) => onUpdateSettings({ ...settings, emergencyPin: e.target.value.replace(/\D/g, '') })}
            />
            <span className="text-[9px] text-slate-500 mt-1 block">SOS alarmı yanlış tetiklendiğinde girilecek 4 haneli kurtarma şifresi.</span>
          </div>
        </div>
      </div>

      {/* 4. DECOY CALLS & DECOY TIMER CONFIGS */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-3.5">
        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest font-mono">Tehlike Anı & Sahte Arama</h3>
        
        <div className="space-y-4 text-xs text-slate-300">
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Yanıltıcı Arayan Kişi Adı</label>
            <input
              type="text"
              className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
              placeholder="Polis Merkezi / Devriye"
              value={settings.fakeCallerName || ''}
              onChange={(e) => onUpdateSettings({ ...settings, fakeCallerName: e.target.value })}
            />
            <span className="text-[9px] text-slate-500 mt-1 block">Risk anında decoy sahte arama ekranında gözükecek kişi başlığı.</span>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1.5">Maksimum Seyahat Süresi (Dakika)</label>
            <select
              className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-amber-400"
              value={settings.autoTimerMinutes || 10}
              onChange={(e) => onUpdateSettings({ ...settings, autoTimerMinutes: Number(e.target.value) })}
            >
              <option value={5}>5 Dakika (Kısa Mesafe)</option>
              <option value={10}>10 Dakika (Standart Yürüyüş)</option>
              <option value={15}>15 Dakika (Güvenlik Kalkanı)</option>
              <option value={30}>30 Dakika (Uzun Yolculuk)</option>
            </select>
            <span className="text-[9px] text-slate-500 mt-1 block">Seçilen seyahat bittiğinde komşulara otomatik uyarı iletilir.</span>
          </div>
        </div>
      </div>

      {/* 5. GÖSTERİŞLİ GEÇMİŞ YOLCULUKLARIM (TRIP LOG) */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-3.5">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest font-mono flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>Geçmiş Yolculuklarım</span>
          </h3>
          {tripLogs.length > 0 && (
            <button
              onClick={onClearLogs}
              className="p-1 px-2 text-red-400 hover:text-red-300 text-[10px] uppercase font-bold tracking-wider"
            >
              Temizle
            </button>
          )}
        </div>

        {tripLogs.length === 0 ? (
          <div className="text-center py-6 bg-slate-950/40 rounded-xl text-slate-500 text-xs">
            Henüz tamamlanmış seyahat kaydı bulunmuyor.
          </div>
        ) : (
          <div className="space-y-2.5">
            {tripLogs.map((log) => (
              <div 
                key={log.id} 
                className="bg-slate-950 border border-slate-850/50 p-3 rounded-lg text-xs space-y-1.5 flex justify-between items-center"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-200">{log.routeName}</p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                    <span>{log.date}</span>
                    <span>•</span>
                    <span>{log.duration} Dakika</span>
                  </div>
                </div>

                <div className="text-right flex flex-col items-end gap-1 shrink-0">
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                    log.status === 'completed' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                      : 'bg-slate-800 text-slate-400 border border-slate-800'
                  }`}>
                    {log.status === 'completed' ? 'TAMAMLANDI' : 'İPTAL EDİLDİ'}
                  </span>
                  
                  {log.status === 'completed' && (
                    <span className="text-[9px] font-semibold text-amber-400 flex items-center gap-0.5">
                      +10 XP
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. SOS EMERGENCY CONTACT MANAGER CARD */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-850 pb-2">
          <h3 className="font-bold text-xs text-slate-350 uppercase tracking-widest font-mono">Acil Yakınlarım (SOS)</h3>
          <button
            onClick={onAddContact}
            className="p-1 px-2.5 bg-indigo-500/10 text-indigo-400 font-bold text-[10px] rounded-lg border border-indigo-500/20 uppercase cursor-pointer"
          >
            Yakın Ekle+
          </button>
        </div>

        <div className="space-y-3">
          {contacts.map((contact) => (
            <div key={contact.id} className="bg-slate-950 p-3 rounded-xl space-y-2.5 border border-slate-850/50">
              <div className="flex justify-between items-center">
                <input
                  type="text"
                  className="bg-transparent font-semibold text-xs border-b border-transparent focus:border-slate-850 text-white focus:outline-none"
                  value={contact.name}
                  onChange={(e) => onUpdateContact(contact.id, { ...contact, name: e.target.value })}
                />
                <button
                  onClick={() => onDeleteContact(contact.id)}
                  className="text-[10px] text-red-400 hover:underline font-semibold cursor-pointer"
                >
                  Sil
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  className="bg-transparent text-[11px] text-slate-450 border-b border-transparent focus:border-slate-850 focus:outline-none font-mono flex-grow max-w-[170px]"
                  value={contact.phone}
                  onChange={(e) => onUpdateContact(contact.id, { ...contact, phone: e.target.value })}
                />
                <select
                  className="bg-slate-900 text-[10px] text-slate-400 px-1 py-0.5 rounded border border-slate-800 focus:outline-none shrink-0"
                  value={contact.label}
                  onChange={(e) => onUpdateContact(contact.id, { ...contact, label: e.target.value as any })}
                >
                  <option value="Aile">Aile</option>
                  <option value="Arkadaş">Arkadaş</option>
                  <option value="Partner">Partner</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7. SECURE PREFERENCES AUTOMATIONS */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-3.5 text-xs text-slate-350">
        <h3 className="font-bold text-xs text-slate-350 uppercase tracking-widest font-mono">Otomasyon & Tercihler</h3>
        
        <div className="flex items-center justify-between py-1 border-b border-slate-850/40">
          <span>Loud Siren Sesli Alarm</span>
          <input
            type="checkbox"
            className="w-4 h-4 rounded text-amber-400 bg-slate-950 border-slate-850"
            checked={settings.alarmSiren}
            onChange={(e) => onUpdateSettings({ ...settings, alarmSiren: e.target.checked })}
          />
        </div>

        <div className="flex items-center justify-between py-1 border-b border-slate-850/40">
          <span>Otomatik Güvenlik Video Kaydı</span>
          <input
            type="checkbox"
            className="w-4 h-4 rounded text-amber-400 bg-slate-950 border-slate-850"
            checked={settings.autoRecordVideo}
            onChange={(e) => onUpdateSettings({ ...settings, autoRecordVideo: e.target.checked })}
          />
        </div>

        <div className="flex items-center justify-between py-1">
          <span>Anlık Konumu Yakınlarla Paylaş</span>
          <input
            type="checkbox"
            className="w-4 h-4 rounded text-amber-400 bg-slate-950 border-slate-850"
            checked={settings.autoShareLocation}
            onChange={(e) => onUpdateSettings({ ...settings, autoShareLocation: e.target.checked })}
          />
        </div>
      </div>

    </div>
  );
};
