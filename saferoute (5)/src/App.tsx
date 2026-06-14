import { useState, useEffect } from 'react';
import { 
  Shield, 
  MapPin, 
  AlertTriangle, 
  Heart, 
  Settings, 
  Share2, 
  Compass, 
  Eye, 
  Zap, 
  CheckCircle, 
  Plus, 
  Users, 
  Phone, 
  MapPinned, 
  HelpCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Search,
  Check,
  User,
  Home,
  Briefcase,
  Volume2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Route, SafeSpot, SafetyReport, EmergencyContact, UserSettings, RegisterUser, TripLog } from './types';
import { INITIAL_ROUTES, INITIAL_SAFE_SPOTS, INITIAL_REPORTS, INITIAL_CONTACTS } from './data';
import { db, auth as fbAuth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { 
  fetchUserSettings, 
  saveUserSettings, 
  fetchEmergencyContacts, 
  saveEmergencyContact, 
  removeEmergencyContact, 
  fetchTripLogs, 
  saveTripLog, 
  clearAllTripLogs, 
  streamSafetyReports, 
  saveSafetyReport, 
  updateReportUpvotes, 
  fetchSafeSpots, 
  seedInitialSafeSpotsIfNeeded 
} from './firebaseService';
import { InteractiveMap } from './components/InteractiveMap';
import { SOSScreener } from './components/SOSScreener';
import { ReportDialog } from './components/ReportDialog';
import { ShareLiveLocation } from './components/ShareLiveLocation';
import { ProfileDetails } from './components/ProfileDetails';
import { playBeepSound } from './utils/audio';

export default function App() {
  // Top-level Navigation states
  const [activeTab, setActiveTab] = useState<'home' | 'map' | 'explore' | 'profile'>('home');
  const [sosState, setSosState] = useState<'idle' | 'counting' | 'active'>('idle');

  // Dynamic state stores (initialized from localStorage or fallback defaults)
  const [routes] = useState<Route[]>(INITIAL_ROUTES);
  const [safeSpots] = useState<SafeSpot[]>(INITIAL_SAFE_SPOTS);
  const [reports, setReports] = useState<SafetyReport[]>(() => {
    const cached = localStorage.getItem('saferoute_reports');
    return cached ? JSON.parse(cached) : INITIAL_REPORTS;
  });
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => {
    const cached = localStorage.getItem('saferoute_contacts');
    return cached ? JSON.parse(cached) : INITIAL_CONTACTS;
  });
  const [settings, setSettings] = useState<UserSettings>(() => {
    const cached = localStorage.getItem('saferoute_settings');
    if (cached) {
      const parsed = JSON.parse(cached);
      return {
        userName: parsed.userName || 'Zeynep Kaplan',
        email: parsed.email || 'zeynep@saferoute.com',
        homeAddress: parsed.homeAddress || 'Sinanpaşa, Beşiktaş',
        workAddress: parsed.workAddress || 'Şişli Merkez',
        alarmSiren: parsed.alarmSiren !== undefined ? parsed.alarmSiren : true,
        autoRecordVideo: parsed.autoRecordVideo !== undefined ? parsed.autoRecordVideo : true,
        autoShareLocation: parsed.autoShareLocation !== undefined ? parsed.autoShareLocation : true,
        emergencyPin: parsed.emergencyPin || '1234',
        fakeCallerName: parsed.fakeCallerName || 'Polis Merkezi / Devriye',
        autoTimerMinutes: parsed.autoTimerMinutes || 10,
        selectedAvatar: parsed.selectedAvatar || 'owl',
        safetyScoreRating: parsed.safetyScoreRating || 180,
        badgeLevel: parsed.badgeLevel || 'Güvenli Yolcu'
      };
    }
    return {
      userName: 'Zeynep Kaplan',
      email: 'zeynep@saferoute.com',
      homeAddress: 'Sinanpaşa, Beşiktaş',
      workAddress: 'Şişli Merkez',
      alarmSiren: true,
      autoRecordVideo: true,
      autoShareLocation: true,
      emergencyPin: '1234',
      fakeCallerName: 'Polis Merkezi / Devriye',
      autoTimerMinutes: 10,
      selectedAvatar: 'owl',
      safetyScoreRating: 180,
      badgeLevel: 'Güvenli Yolcu'
    };
  });

  // Authentication & Trip logs list
  const [authUser, setAuthUser] = useState<RegisterUser>(() => {
    const cached = localStorage.getItem('saferoute_auth');
    if (cached) return JSON.parse(cached);
    return {
      email: 'zeynep@saferoute.com',
      userName: 'Zeynep Kaplan',
      isLoggedIn: false
    };
  });

  const [tripLogs, setTripLogs] = useState<TripLog[]>(() => {
    const cached = localStorage.getItem('saferoute_triplogs');
    if (cached) return JSON.parse(cached);
    return [
      { id: 'trip-1', date: 'Bugün, 20:14', routeName: 'Yıldız Parkı Kestirme Patikası', duration: 18, lightRatio: 24, status: 'canceled' },
      { id: 'trip-2', date: 'Dün, 22:30', routeName: 'Barbaros Bulvarı', duration: 12, lightRatio: 98, status: 'completed' },
      { id: 'trip-3', date: '3 gün önce, 23:15', routeName: 'Dolmabahçe Caddesi (Sahil Yolu)', duration: 25, lightRatio: 92, status: 'completed' }
    ];
  });

  // Listen to Firebase authentication sessions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(fbAuth, async (user) => {
      if (user) {
        const uid = user.uid;
        const email = user.email || 'user@saferoute.com';
        const userName = user.displayName || email.split('@')[0];

        setAuthUser({
          email,
          userName,
          isLoggedIn: true
        });

        // 1. Fetch user specific customizable profile configurations
        const dbSettings = await fetchUserSettings(uid);
        if (dbSettings) {
          setSettings(dbSettings);
        } else {
          const initialSettings: UserSettings = {
            userName,
            email,
            homeAddress: 'Sinanpaşa, Beşiktaş',
            workAddress: 'Şişli Merkez',
            alarmSiren: true,
            autoRecordVideo: true,
            autoShareLocation: true,
            emergencyPin: '1234',
            fakeCallerName: 'Polis Merkezi / Devriye',
            autoTimerMinutes: 10,
            selectedAvatar: 'owl',
            safetyScoreRating: 180,
            badgeLevel: 'Güvenli Yolcu'
          };
          await saveUserSettings(uid, initialSettings);
          setSettings(initialSettings);
        }

        // 2. Fetch user custom emergency contact circle
        const dbContacts = await fetchEmergencyContacts(uid);
        if (dbContacts.length > 0) {
          setContacts(dbContacts);
        } else {
          for (const c of contacts) {
            await saveEmergencyContact(uid, c);
          }
        }

        // 3. Fetch completed trip log metrics
        const dbLogs = await fetchTripLogs(uid);
        if (dbLogs.length > 0) {
          setTripLogs(dbLogs);
        } else {
          for (const log of tripLogs) {
            await saveTripLog(uid, log);
          }
        }
      } else {
        setAuthUser({
          email: '',
          userName: '',
          isLoggedIn: false
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // Live fetch community reports from Firestore Database
  useEffect(() => {
    const unsubscribe = streamSafetyReports((dbReports) => {
      if (dbReports.length > 0) {
        setReports(dbReports);
      } else {
        // Only seed initially if we have an authenticated user.
        // Otherwise, guest users read empty list and rely on local mock reports or empty maps.
        const currentUid = fbAuth.currentUser?.uid;
        if (currentUid) {
          INITIAL_REPORTS.forEach(async (rep) => {
            await saveSafetyReport({
              ...rep,
              ownerId: currentUid
            });
          });
        }
      }
    });

    seedInitialSafeSpotsIfNeeded(INITIAL_SAFE_SPOTS);

    return () => unsubscribe();
  }, []);

  const handleAddLog = async (newLog: TripLog) => {
    setTripLogs(prev => [newLog, ...prev]);
    const currentUser = fbAuth.currentUser;
    if (currentUser) {
      await saveTripLog(currentUser.uid, newLog);
    }
  };

  const handleClearLogs = async () => {
    setTripLogs([]);
    const currentUser = fbAuth.currentUser;
    if (currentUser) {
      await clearAllTripLogs(currentUser.uid);
    }
  };

  useEffect(() => {
    localStorage.setItem('saferoute_auth', JSON.stringify(authUser));
  }, [authUser]);

  useEffect(() => {
    localStorage.setItem('saferoute_triplogs', JSON.stringify(tripLogs));
  }, [tripLogs]);

  // Map Navigation states
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-1');
  const [userLocation, setUserLocation] = useState<{ x: number; y: number }>({ x: 15, y: 80 }); // Beşiktaş Meydan Hub
  const [illuminationMode, setIlluminationMode] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Interactive details overlays
  const [activeSpotDetail, setActiveSpotDetail] = useState<SafeSpot | null>(null);
  const [activeReportDetail, setActiveReportDetail] = useState<SafetyReport | null>(null);
  const [isAddingReport, setIsAddingReport] = useState<boolean>(false);
  const [clickedCoords, setClickedCoords] = useState<{ x: number; y: number } | null>(null);
  const [isSharingLocation, setIsSharingLocation] = useState<boolean>(false);

  // Walk navigation simulator
  const [isWalking, setIsWalking] = useState<boolean>(false);
  const [walkStep, setWalkStep] = useState<number>(0);
  const [hasNewNotifications, setHasNewNotifications] = useState<boolean>(true);
  const [statusBannerMessage, setStatusBannerMessage] = useState<string>('En aydınlık Beşiktaş caddeleri rota olarak seçildi.');

  // Notification lists
  const [systemNotifications, setSystemNotifications] = useState<string[]>([
    'Yeni aydınlık harita analizi yüklendi.',
    'Ihlamurdere bölgesinde sokak lambası arızası bildirildi.'
  ]);

  // Persist edits to localStorage
  useEffect(() => {
    localStorage.setItem('saferoute_reports', JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    localStorage.setItem('saferoute_contacts', JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    localStorage.setItem('saferoute_settings', JSON.stringify(settings));
    const currentUser = fbAuth.currentUser;
    if (currentUser) {
      saveUserSettings(currentUser.uid, settings);
    }
  }, [settings]);

  // Real-time walk simulator algorithm
  useEffect(() => {
    let interval: number;
    const currentRoute = routes.find(r => r.id === selectedRouteId);

    if (isWalking && currentRoute) {
      interval = window.setInterval(() => {
        if (walkStep < currentRoute.path.length) {
          const currentCoordinate = currentRoute.path[walkStep];
          setUserLocation({ x: currentCoordinate[0], y: currentCoordinate[1] });
          
          // Trigger voice assistance simulation sound and logs based on step landmarks
          if (walkStep === 0) {
            setStatusBannerMessage(`Navigasyon Başladı: ${currentRoute.name} rotasına doğru ilerliyorsunuz.`);
            playBeepSound(450, 0.15);
          } else if (walkStep === Math.floor(currentRoute.path.length / 2)) {
            setStatusBannerMessage(`%${currentRoute.lightRatio} aydınlık alanındasınız. Çevrenizde ${currentRoute.cameraCount} asayiş kamerası var.`);
            playBeepSound(550, 0.1);
          } else if (walkStep === currentRoute.path.length - 1) {
            setStatusBannerMessage('Raporlu risk bölgesinden güvenle uzaklaştınız.');
            playBeepSound(650, 0.12);
          }
          
          setWalkStep(prev => prev + 1);
        } else {
          setIsWalking(false);
          setWalkStep(0);
          setStatusBannerMessage('Tebrikler, güvenli bir şekilde hedefinize ulaştınız!');
          playBeepSound(800, 0.4);

          // Auto trigger logging positive safe journey completed!
          const autoTrip: TripLog = {
            id: `trip-${Date.now()}`,
            date: 'Az önce',
            routeName: currentRoute.name,
            duration: currentRoute.time,
            lightRatio: currentRoute.lightRatio,
            status: 'completed'
          };
          setTripLogs(prev => [autoTrip, ...prev]);

          // Automatically increment XP and awards!
          const newRating = settings.safetyScoreRating + 10;
          let newBadge = settings.badgeLevel;
          if (newRating >= 400) {
            newBadge = 'SafeRoute Efendisi';
          } else if (newRating >= 250) {
            newBadge = 'Mahalle Koruyucusu';
          } else if (newRating >= 100) {
            newBadge = 'Güvenli Yolcu';
          }
          setSettings(prev => ({
            ...prev,
            safetyScoreRating: newRating,
            badgeLevel: newBadge
          }));

          // Auto success feedback popup
          alert('SafeRoute Bildirimi:\nGüvenle hedefinize vardınız. Yakınlarınıza otomatik olarak "Ben ulaştım" bildirimi yapıldı, profilinize +10 XP eklendi!');
        }
      }, 2500);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isWalking, walkStep, selectedRouteId]);

  const handleTabChange = (tab: 'home' | 'map' | 'explore' | 'profile') => {
    setActiveTab(tab);
    playBeepSound(700, 0.05);
    // Dismiss details of map overlays when moving away
    setActiveSpotDetail(null);
    setActiveReportDetail(null);
  };

  const startSOS = () => {
    setSosState('counting');
    playBeepSound(350, 0.2);
  };

  const handleMapClickToAddReport = (x: number, y: number) => {
    setClickedCoords({ x, y });
    setIsAddingReport(true);
  };

  const saveReport = async (newReport: Omit<SafetyReport, 'id' | 'timestamp' | 'upvotes'>) => {
    const id = `rep-${Date.now()}`;
    const timestamp = 'Şimdi';
    const ownerId = fbAuth.currentUser ? fbAuth.currentUser.uid : 'guest';
    const reportObj: SafetyReport = { ...newReport, id, timestamp, upvotes: 0, ownerId };

    setReports(prev => [reportObj, ...prev]);
    setIsAddingReport(false);
    setClickedCoords(null);
    playBeepSound(950, 0.15);
    setStatusBannerMessage('Yeni bildiriminiz sisteme eklenerek haritada işaretlendi.');

    if (fbAuth.currentUser) {
      try {
        await saveSafetyReport(reportObj);
      } catch (err) {
        console.error("Failed to persist report to Firestore:", err);
      }
    }
  };

  const upvoteReport = async (id: string) => {
    const targetReport = reports.find(r => r.id === id);
    if (targetReport) {
      setReports(prev =>
        prev.map(r => (r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r))
      );
      playBeepSound(850, 0.06);

      try {
        await updateReportUpvotes(id, targetReport.upvotes);
      } catch (err) {
        console.error("Failed to commit report upvote to Firestore:", err);
      }
    }
  };

  const handleUpdateContact = async (id: string, updated: Omit<EmergencyContact, 'id'>) => {
    const updatedContact = { ...updated, id };
    setContacts(prev =>
      prev.map(c => (c.id === id ? updatedContact : c))
    );
    playBeepSound(750, 0.1);

    const currentUser = fbAuth.currentUser;
    if (currentUser) {
      await saveEmergencyContact(currentUser.uid, updatedContact);
    }
  };

  const handleAddContact = async () => {
    const id = `contact-${Date.now()}`;
    const newContact: EmergencyContact = { id, name: 'Yeni Yakın', phone: '+90 5', label: 'Diğer' };
    setContacts(prev => [...prev, newContact]);
    playBeepSound(900, 0.12);

    const currentUser = fbAuth.currentUser;
    if (currentUser) {
      await saveEmergencyContact(currentUser.uid, newContact);
    }
  };

  const handleDeleteContact = async (id: string) => {
    setContacts(prev => prev.filter(c => c.id !== id));
    playBeepSound(350, 0.15);

    const currentUser = fbAuth.currentUser;
    if (currentUser) {
      await removeEmergencyContact(currentUser.uid, id);
    }
  };

  // Searching bar matches places or categories in local metadata
  const filteredSpots = safeSpots.filter(spot =>
    spot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    spot.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative min-h-screen bg-[#070b13] flex flex-col no-scrollbar select-none md:max-w-md md:mx-auto md:border-x md:border-slate-850 md:shadow-2xl">
      
      {/* 1. TOP APP BAR */}
      <header className="fixed top-0 left-0 w-full md:max-w-md md:left-auto md:right-auto bg-[#070b13]/90 backdrop-blur-md z-40 flex justify-between items-center px-5 h-16 border-b border-slate-850">
        <div className="flex items-center gap-2">
          <div className="bg-amber-400 p-1.5 rounded-xl text-slate-950 flex items-center justify-center shadow-lg">
            <Shield className="w-5 h-5 fill-slate-930" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-display font-black tracking-wider text-white">SafeRoute</span>
            <span className="text-[9px] font-mono tracking-widest text-amber-400 uppercase">Güvenli Nokta</span>
          </div>
        </div>

        {/* Quick notification bubble and profile triggers */}
        <div className="flex items-center gap-3">
          {/* Notifications bell dropdown */}
          <button 
            onClick={() => {
              setHasNewNotifications(false);
              playBeepSound(800, 0.1);
              alert(`Son Duyurular:\n${systemNotifications.join('\n')}`);
            }}
            className="relative p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 transition"
          >
            <Compass className="w-5 h-5 text-slate-300" />
            {hasNewNotifications && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-600 rounded-full border border-slate-900 animate-pulse" />
            )}
          </button>

          {/* Quick Profile Tab link */}
          <button 
            onClick={() => handleTabChange('profile')}
            className="w-10 h-10 rounded-full border-2 border-amber-400 overflow-hidden hover:opacity-85 active:scale-90 transition-all cursor-pointer flex items-center justify-center bg-slate-800 text-[18px] shadow-lg"
            title="Profile Git"
          >
            {settings.selectedAvatar === 'owl' && '🦉'}
            {settings.selectedAvatar === 'panda' && '🐼'}
            {settings.selectedAvatar === 'tiger' && '🐯'}
            {settings.selectedAvatar === 'fox' && '🦊'}
            {!settings.selectedAvatar && (
              <span className="text-amber-400 text-xs font-bold uppercase font-display select-none">
                {settings.userName.substring(0, 2).toUpperCase()}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* 2. MAIN ACTIVE VIEW SECTION */}
      <main className="flex-grow pt-20 pb-28 px-5 space-y-6">
        
        {/* Real-time safety state alert status ribbon */}
        <div className="bg-slate-900/60 border border-slate-850 p-3.5 rounded-2xl flex items-center gap-3 shadow-md">
          <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white scale-90 animate-pulse">
            <Check className="w-2.5 h-2.5 stroke-[4]" />
          </div>
          <div className="flex-grow min-w-0">
            <p className="text-[10px] uppercase tracking-wider font-mono text-slate-500">Güvenlik Durumu</p>
            <p className="text-xs font-semibold text-slate-200 truncate leading-snug">{statusBannerMessage}</p>
          </div>
          {isWalking && (
            <button 
              onClick={() => {
                setIsWalking(false);
                setWalkStep(0);
                setStatusBannerMessage('Navigasyon durduruldu.');
              }}
              className="px-2 py-1 text-[10px] bg-red-500/20 text-red-300 rounded font-bold border border-red-500/30"
            >
              İptal
            </button>
          )}
        </div>

        {/* Dynamic rendering of pages based on tab state */}
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Dynamic welcome greetings */}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg text-slate-400">Merhaba,</span>
                  <span className="text-lg font-bold font-display text-white">{settings.userName}</span>
                </div>
                <h1 className="text-2xl font-black font-display tracking-tight text-white leading-tight">
                  Beşiktaş'asınız. Güvendesiniz.
                </h1>
                <p className="text-xs text-slate-400">
                  AI-Aydınlık tarama sistemi ile civardaki sokak lambaları anlık güncellenmektedir.
                </p>
              </div>

              {/* EMERGENCY TRIGGER WIDGET */}
              <div className="bg-gradient-to-r from-red-950/40 to-red-900/10 border border-red-500/20 rounded-2xl p-5 shadow-lg flex items-center gap-4">
                <button
                  onClick={startSOS}
                  className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 transition-all active:scale-95 flex items-center justify-center shadow-lg border-4 border-[#070b13] shrink-0"
                >
                  <AlertTriangle className="w-8 h-8 text-white animate-bounce" />
                </button>
                <div className="space-y-1">
                  <h3 className="font-semibold text-sm text-red-400">Hızlı SOS Başlat</h3>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Tehlike anında basılı tutun ya da tıklayın. Siren çalar, yakınlarınıza konum atar ve video kaydı açar.
                  </p>
                </div>
              </div>

              {/* ROUTE NAV COMPONENT PLANNER WIDGET */}
              <div className="bg-slate-900 border border-slate-850 rounded-2xl p-4 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-850 pb-3">
                  <div className="flex items-center gap-2">
                    <MapPinned className="w-4.5 h-4.5 text-amber-400 font-bold" />
                    <h3 className="font-bold text-sm text-white font-display">Güvenli Rota Planlama</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-amber-400/10 text-amber-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-400/20">
                    <Sparkles className="w-3 h-3" />
                    <span>Yapay Zeka Aktif</span>
                  </div>
                </div>

                <div className="space-y-3">
                  {routes.map((route) => (
                    <button
                      key={route.id}
                      onClick={() => {
                        setSelectedRouteId(route.id);
                        playBeepSound(500, 0.08);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-col gap-2 ${
                        selectedRouteId === route.id
                          ? 'bg-amber-400/10 border-amber-500/40 text-white'
                          : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:bg-slate-950/90'
                      }`}
                    >
                      <div className="flex items-start justify-between w-full">
                        <span className="font-semibold text-xs text-white truncate max-w-[210px]">{route.name}</span>
                        <span className="bg-amber-400/20 text-amber-400 text-[9px] font-bold py-0.5 px-2 rounded-full tracking-wider uppercase shrink-0">
                          %{route.lightRatio} Aydınlık
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {route.duration} dk
                        </span>
                        <span>•</span>
                        <span>{route.distance} m</span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-bold text-emerald-400">
                          {route.safetyScore}/100 Güven
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    setIsWalking(true);
                    setWalkStep(0);
                    handleTabChange('map');
                  }}
                  className="w-full py-3.5 bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-widest rounded-xl hover:bg-amber-300 transition active:scale-95 flex items-center justify-center gap-2 shadow-lg"
                >
                  <MapPin className="w-4.5 h-4.5" />
                  <span>Güvenli Rotayla Başla</span>
                </button>
              </div>

              {/* QUICK QUICK ACTIONS GRID MODULE */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-white font-display">Hızlı İşlemler</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setIsSharingLocation(true)}
                    className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex flex-col items-start gap-2 hover:bg-slate-850 transition text-left active:scale-95"
                  >
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/15 flex items-center justify-center text-indigo-400">
                      <Share2 className="w-4.5 h-4.5" />
                    </div>
                    <span className="font-semibold text-xs text-white">Konum Takip Linki</span>
                    <span className="text-[10px] text-slate-500">Sevdiklerinle canlı konum paylaş</span>
                  </button>

                  <button
                    onClick={() => handleTabChange('map')}
                    className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex flex-col items-start gap-2 hover:bg-slate-850 transition text-left active:scale-95"
                  >
                    <div className="w-8 h-8 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-400">
                      <MapPinned className="w-4.5 h-4.5" />
                    </div>
                    <span className="font-semibold text-xs text-white">Yakın Emniyet/Karakol</span>
                    <span className="text-[10px] text-slate-500">Güvenli sığınma noktalarını göster</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'map' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {/* HEADING SEARCH CONTROL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold font-display text-white">Sokak Tarayıcısı</h2>
                  <button
                    onClick={() => {
                      setIlluminationMode(!illuminationMode);
                      playBeepSound(900, 0.08);
                    }}
                    className={`px-3 py-1.5 text-[10px] font-semibold rounded-lg font-mono border transition flex items-center gap-1.5 ${
                      illuminationMode
                        ? 'bg-amber-400/10 border-amber-500/40 text-amber-400'
                        : 'bg-slate-900 border-slate-800 text-slate-500'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Aydınlık Modu: {illuminationMode ? 'AÇIK' : 'KAPALI'}</span>
                  </button>
                </div>

                {/* Simulated Geocoding lookup */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    className="w-full bg-slate-900 text-white border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-amber-400 placeholder-slate-500"
                    placeholder="Sokak, Karakol veya Acil Eczane ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-3 px-2 py-0.5 bg-slate-800 text-[10px] text-slate-400 rounded hover:text-white"
                    >
                      Temizle
                    </button>
                  )}
                </div>
              </div>

              {/* CORE INTERACTIVE MAP COMPONENT */}
              <InteractiveMap
                routes={routes}
                selectedRouteId={selectedRouteId}
                safeSpots={filteredSpots}
                reports={reports}
                userLocation={userLocation}
                illuminationMode={illuminationMode}
                onMapClick={handleMapClickToAddReport}
                onSelectSpot={(spot) => {
                  setActiveSpotDetail(spot);
                  setActiveReportDetail(null);
                  playBeepSound(800, 0.1);
                }}
                onSelectReport={(report) => {
                  setActiveReportDetail(report);
                  setActiveSpotDetail(null);
                  playBeepSound(800, 0.1);
                }}
              />

              {/* MAP DYNAMIC CONTEXT DRAWER/OVERLAY DISPLAY */}
              <AnimatePresence>
                {activeSpotDetail && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    className="bg-slate-900 border border-slate-800 p-4 rounded-2xl relative shadow-2xl space-y-3"
                  >
                    <button
                      onClick={() => setActiveSpotDetail(null)}
                      className="absolute right-2.5 top-2.5 p-1.5 rounded-full hover:bg-slate-850 transition"
                    >
                      <X className="w-4 h-4 text-slate-500" />
                    </button>

                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center text-teal-400">
                        <Shield className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">{activeSpotDetail.name}</h4>
                        <span className="text-[10px] text-amber-400 lowercase italic">Güvenli Yapı (24 Saat Açık)</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-400 font-mono space-y-1">
                      <p><span className="text-slate-500">Adres:</span> {activeSpotDetail.address}</p>
                      {activeSpotDetail.phone && (
                        <p><span className="text-slate-500">İletişim:</span> {activeSpotDetail.phone}</p>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setUserLocation({ x: activeSpotDetail.x, y: activeSpotDetail.y });
                          setStatusBannerMessage(`Hedef Seçildi: Güvenli ${activeSpotDetail.name} noktasına yönlendiriliyorsunuz.`);
                          setActiveSpotDetail(null);
                          playBeepSound(900, 0.1);
                        }}
                        className="flex-grow py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] rounded-xl transition"
                      >
                        Yol Tarifi Al ({activeSpotDetail.distance})
                      </button>
                    </div>
                  </motion.div>
                )}

                {activeReportDetail && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    className="bg-slate-900 border border-slate-800 p-4 rounded-2xl relative shadow-2xl space-y-2.5"
                  >
                    <button
                      onClick={() => setActiveReportDetail(null)}
                      className="absolute right-2.5 top-2.5 p-1.5 rounded-full hover:bg-slate-850 transition"
                    >
                      <X className="w-4 h-4 text-slate-500" />
                    </button>

                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                        <AlertTriangle className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">Yol/Lamba Durum Raporu</h4>
                        <span className="text-[9px] text-slate-500 uppercase font-mono">{activeReportDetail.timestamp}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 p-2.5 rounded-lg border border-slate-850/50">
                      {activeReportDetail.description}
                    </p>

                    <div className="flex justify-between items-center bg-slate-950/40 p-1.5 rounded-lg">
                      <span className="text-[10px] text-slate-500">{activeReportDetail.upvotes} kişi onayladı</span>
                      <button
                        onClick={() => upvoteReport(activeReportDetail.id)}
                        className="px-3 py-1 bg-amber-500 text-slate-950 font-bold text-[10px] uppercase rounded-md tracking-wider"
                      >
                        Katılıyorum+
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* QUICK PIN ACTION EXPLANATION */}
              <div className="bg-slate-900/40 border border-slate-850 p-3 rounded-xl text-center">
                <p className="text-slate-400 text-[10px] leading-relaxed">
                  <span className="text-amber-400 font-bold">* Haritada bir noktaya dokunarak</span> o bölgedeki bozuk sokak lambasını veya tehlikeli risk durumunu diğer sakinlere bildirebilirsiniz.
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === 'explore' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold font-display text-white">Güvenlik Raporları</h2>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Live Community Hub</span>
                </div>
                <button
                  onClick={() => {
                    setClickedCoords({ x: 50, y: 50 });
                    setIsAddingReport(true);
                  }}
                  className="px-3.5 py-2 bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Rapor Ekle</span>
                </button>
              </div>

              {/* LIST OF CURRENT LIVE INCIDENTS */}
              <div className="space-y-3.5">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-slate-900 border border-slate-850 p-4 rounded-2xl flex flex-col gap-3"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          report.type === 'unlit' ? 'bg-yellow-500 animate-pulse' :
                          report.type === 'suspicious' ? 'bg-red-500 animate-pulse' :
                          report.type === 'construction' ? 'bg-blue-500' : 'bg-emerald-400'
                        }`} />
                        <span className="text-xs font-semibold text-white">
                          {report.type === 'unlit' ? 'Bozuk Sokak Lambası / Karanlık Sokak' :
                           report.type === 'suspicious' ? 'Şüpheli Grup / Hareketlilik' :
                           report.type === 'construction' ? 'Dar Yol / İnşaat Alanı' : 'Güvenlik Birimi / Devriye'}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500 uppercase">{report.timestamp}</span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {report.description}
                    </p>

                    <div className="flex justify-between items-center border-t border-slate-850/50 pt-3">
                      <div className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{report.upvotes} komşu doğruladı</span>
                      </div>
                      <button
                        onClick={() => upvoteReport(report.id)}
                        className="py-1.5 px-3.5 bg-slate-800 text-[10px] text-amber-400 font-bold uppercase rounded-lg border border-slate-700 hover:bg-slate-700 transition"
                      >
                        Onayla ✓
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1.0, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <ProfileDetails
                settings={settings}
                onUpdateSettings={setSettings}
                contacts={contacts}
                onAddContact={handleAddContact}
                onUpdateContact={handleUpdateContact}
                onDeleteContact={handleDeleteContact}
                tripLogs={tripLogs}
                onAddLog={handleAddLog}
                onClearLogs={handleClearLogs}
                authUser={authUser}
                onAuthChange={setAuthUser}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. DOCK NAV FLOOR - NAVIGATION ITEMS */}
      <nav className="fixed bottom-0 left-0 w-full md:max-w-md md:left-auto md:right-auto z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-850 px-2 py-3 pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.5)] rounded-t-2xl">
        <div className="flex justify-around items-center">
          
          <button
            onClick={() => handleTabChange('home')}
            className={`flex flex-col items-center justify-center p-2.5 rounded-xl transition-all ${
              activeTab === 'home' ? 'text-amber-400 bg-amber-400/5' : 'text-slate-550 hover:text-white'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[9px] mt-1 font-medium select-none">Ana Sayfa</span>
          </button>

          <button
            onClick={() => handleTabChange('map')}
            className={`flex flex-col items-center justify-center p-2.5 rounded-xl transition-all ${
              activeTab === 'map' ? 'text-amber-400 bg-amber-400/5' : 'text-slate-550 hover:text-white'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="text-[9px] mt-1 font-medium select-none">Aydınlık Harita</span>
          </button>

          {/* SOS CENTRAL BUTTON EMERGENCY INTERACTION */}
          <button
            onClick={startSOS}
            aria-label="Acil Yardım Butonu"
            className="flex flex-col items-center justify-center relative -mt-9 group"
          >
            <div className="w-14 h-14 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center shadow-[0_4px_16px_rgba(239,68,68,0.4)] border-4 border-[#070b13] transition active:scale-90 group-hover:scale-105 duration-200">
              <AlertTriangle className="w-6 h-6 text-white animate-pulse" />
            </div>
            <span className="text-[10px] text-red-500 mt-1 font-bold tracking-widest select-none uppercase">SOS</span>
          </button>

          <button
            onClick={() => handleTabChange('explore')}
            className={`flex flex-col items-center justify-center p-2.5 rounded-xl transition-all ${
              activeTab === 'explore' ? 'text-amber-400 bg-amber-400/5' : 'text-slate-550 hover:text-white'
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="text-[9px] mt-1 font-medium select-none">Mahalle / Rapor</span>
          </button>

          <button
            onClick={() => handleTabChange('profile')}
            className={`flex flex-col items-center justify-center p-2.5 rounded-xl transition-all ${
              activeTab === 'profile' ? 'text-amber-400 bg-amber-400/5' : 'text-slate-550 hover:text-white'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[9px] mt-1 font-medium select-none">Ayarlar</span>
          </button>
        </div>
      </nav>

      {/* 4. MODAL OVERLAYS & OVERLAY DIALOGS SCREEN STATE */}
      <AnimatePresence>
        {/* ADD REPORT HAZARD DIALOG WINDOW */}
        {isAddingReport && clickedCoords && (
          <ReportDialog
            x={clickedCoords.x}
            y={clickedCoords.y}
            onSave={saveReport}
            onClose={() => {
              setIsAddingReport(false);
              setClickedCoords(null);
            }}
          />
        )}

        {/* SOS SECURE VIEWPORT ALARM SCREEN (OVERLAY COVERING ENTIRE DOCK NAV) */}
        {sosState === 'counting' && (
          <SOSScreener
            contacts={contacts}
            settings={settings}
            userCoords={userLocation}
            onCancel={() => setSosState('idle')}
          />
        )}

        {/* LIVE LOCATION LINK SHARE WINDOW */}
        {isSharingLocation && (
          <ShareLiveLocation onClose={() => setIsSharingLocation(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
