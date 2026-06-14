export interface Route {
  id: string;
  name: string;
  lightRatio: number;
  duration: number; // in minutes
  distance: number; // in meters
  safetyScore: number; // 0-100
  cameraCount: number;
  isUnderCameraControl: boolean;
  path: [number, number][]; // relative grid coordinates [x, y] on our custom grid (0-100)
  description: string;
}

export interface SafetyReport {
  id: string;
  x: number; // relative map coordinate x (0-100)
  y: number; // relative map coordinate y (0-100)
  type: 'unlit' | 'suspicious' | 'construction' | 'safe-spot';
  description: string;
  timestamp: string;
  upvotes: number;
  ownerId?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  label: 'Aile' | 'Arkadaş' | 'Partner' | 'Diğer';
}

export interface SafeSpot {
  id: string;
  name: string;
  type: 'police' | 'pharmacy' | 'market' | 'shelter';
  x: number;
  y: number;
  distance: string;
  address: string;
  phone?: string;
  isOpen24h: boolean;
}

export interface UserSettings {
  userName: string;
  email: string;
  homeAddress: string;
  workAddress: string;
  alarmSiren: boolean;
  autoRecordVideo: boolean;
  autoShareLocation: boolean;
  emergencyPin: string;
  fakeCallerName: string; // Decoy caller name for security fake calls
  autoTimerMinutes: number; // Safe timer countdown interval
  selectedAvatar: string; // avatar tag prefix
  safetyScoreRating: number; // earned based on safe trips
  badgeLevel: 'Çaylak Haritacı' | 'Güvenli Yolcu' | 'Mahalle Koruyucusu' | 'SafeRoute Efendisi';
}

export interface TripLog {
  id: string;
  date: string;
  routeName: string;
  duration: number;
  lightRatio: number;
  status: 'completed' | 'canceled';
}

export interface RegisterUser {
  email: string;
  userName: string;
  password?: string;
  isLoggedIn: boolean;
}
