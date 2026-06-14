import { Route, SafeSpot, SafetyReport, EmergencyContact } from './types';

export const INITIAL_ROUTES: Route[] = [
  {
    id: 'route-1',
    name: 'Beşiktaş Meydan Güzergahı',
    lightRatio: 98,
    duration: 12,
    distance: 1100,
    safetyScore: 97,
    cameraCount: 8,
    isUnderCameraControl: true,
    path: [[15, 80], [35, 75], [50, 60], [70, 45], [85, 35]],
    description: 'En yüksek aydınlatma oranına sahip, tamamen çift şeritli ana cadde üzerinden güvenli yol.'
  },
  {
    id: 'route-2',
    name: 'Sahil Güvenli Rota',
    lightRatio: 92,
    duration: 18,
    distance: 1600,
    safetyScore: 94,
    cameraCount: 12,
    isUnderCameraControl: true,
    path: [[15, 80], [10, 50], [30, 35], [55, 20], [85, 30]],
    description: 'Geniş kaldırımlı ve yüksek çözünürlüklü asayiş kameraları ile donatılmış deniz esintili sahil yolu.'
  },
  {
    id: 'route-3',
    name: 'Ihlamurdere İşlek Cadde',
    lightRatio: 84,
    duration: 15,
    distance: 1400,
    safetyScore: 88,
    cameraCount: 5,
    isUnderCameraControl: false,
    path: [[15, 80], [35, 85], [55, 75], [75, 55], [85, 35]],
    description: 'Hafif yokuşlu fakat dükkanların yoğun olduğu ve sürekli yaya trafiği olan işlek güzergah.'
  }
];

export const INITIAL_SAFE_SPOTS: SafeSpot[] = [
  {
    id: 'spot-1',
    name: 'Beşiktaş Merkez Polis Karakolu',
    type: 'police',
    x: 45,
    y: 35,
    distance: '350m',
    address: 'Sinanpaşa, Mumcu Bakkal Sokağı No:12, Beşiktaş/İstanbul',
    phone: '0212 261 03 35',
    isOpen24h: true
  },
  {
    id: 'spot-2',
    name: 'Ihlamur Nöbetçi Eczanesi',
    type: 'pharmacy',
    x: 35,
    y: 72,
    distance: '620m',
    address: 'Türkali, Ihlamurdere Cd. No:48, 34357 Beşiktaş/İstanbul',
    phone: '0212 258 14 20',
    isOpen24h: true
  },
  {
    id: 'spot-3',
    name: '7/24 Güvenli Şok Market',
    type: 'market',
    x: 75,
    y: 32,
    distance: '180m',
    address: 'Cihannüma, Bostanüstü Sk. No:5, 34353 Beşiktaş/İstanbul',
    isOpen24h: true
  },
  {
    id: 'spot-4',
    name: 'Beşiktaş Belediyesi Gençlik Kültür Sığınağı',
    type: 'shelter',
    x: 58,
    y: 50,
    distance: '480m',
    address: 'Cihannüma, Mehmet Ali Bey Sk. No:8, Beşiktaş/İstanbul',
    isOpen24h: true
  }
];

export const INITIAL_REPORTS: SafetyReport[] = [
  {
    id: 'rep-1',
    x: 52,
    y: 73,
    type: 'unlit',
    description: 'Ihlamurdere sokak lambası yanmıyor, oldukça karanlık.',
    timestamp: '2 saat önce',
    upvotes: 14
  },
  {
    id: 'rep-2',
    x: 30,
    y: 42,
    type: 'suspicious',
    description: 'Çarşı otopark girişinde şüpheli hareketler yapan gruplar var.',
    timestamp: '30 dakika önce',
    upvotes: 24
  },
  {
    id: 'rep-3',
    x: 65,
    y: 18,
    type: 'construction',
    description: 'Kaldırım kazı çalışması var, daralmış ve aydınlatma yetersiz.',
    timestamp: '1 gün önce',
    upvotes: 5
  },
  {
    id: 'rep-4',
    x: 48,
    y: 32,
    type: 'safe-spot',
    description: 'Polis ve zabıta ekipleri devriye geziyor, güvenli bölge.',
    timestamp: '5 dakika önce',
    upvotes: 42
  }
];

export const INITIAL_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-1',
    name: 'Zeynep Yılmaz (Anne)',
    phone: '+90 532 123 4567',
    label: 'Aile'
  },
  {
    id: 'contact-2',
    name: 'Can Kaplan (Arkadaş)',
    phone: '+90 541 987 6543',
    label: 'Arkadaş'
  }
];
