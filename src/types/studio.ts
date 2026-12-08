export interface FunctionDateInput {
  ceremonyKey: string;
  ceremonyLabel: string;
  date: string;
}

export interface CustomSelection {
  ceremonies: string[];
  photographers: 1 | 2;
  cinematographer: boolean;
  cinematicShoot: boolean;
  traditionalShoot: boolean;
  candid: boolean;
  drone: boolean;
  reels: boolean;
}

export interface PackageFeeConfig {
  id: string;
  name: string;
  tagline: string;
  price: number;
  wasPrice: number;
  badge?: string;
  tier: string;
  supportsDroneFreeUpfront: boolean;
  droneIncluded: boolean;
  defaultFunctions: string[];
  items: string[];
  exclusions?: string[];
  note?: string;
}

export interface FeesConfig {
  version: number;
  updatedAt: string;
  dronePerDay: number;
  packages: Record<string, PackageFeeConfig>;
  customItems: {
    ceremonies: Record<string, { label: string; price: number }>;
    photographerOne: { label: string; price: number };
    photographerTwo: { label: string; price: number };
    cinematographer: { label: string; price: number };
    cinematicShoot: { label: string; price: number };
    traditionalShoot: { label: string; price: number };
    candid: { label: string; price: number };
    drone: { label: string; price: number };
    reels: { label: string; price: number };
  };
}

export interface BlockedDateEntry {
  date: string;
  status: 'booked' | 'confirmed' | 'manual_block' | string;
  reason?: string;
  ceremonies?: string[];
  bookingId?: string;
}

export interface BookingRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  venue?: string;
  notes?: string;
  packageId: string;
  packageName: string;
  paymentOption: 'upfront_100' | 'standard_booking';
  includeDrone: boolean;
  customSelection?: CustomSelection | null;
  functionDates: FunctionDateInput[];
  uniqueDates: string[];
  baseAmount: number;
  droneDays: number;
  droneFee: number;
  droneDiscount: number;
  totalAmount: number;
  pricingBreakdown: { label: string; amount: number }[];
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  type: 'photo' | 'video';
  platform?: 'youtube' | 'instagram';
  title: string;
  category: string;
  url: string;
  thumbUrl?: string;
  posterUrl?: string | null;
  sizeBytes?: number;
  isShort?: boolean;
  duration?: string;
  youtubeId?: string;
  instagramCode?: string;
  externalUrl?: string;
  hidden?: boolean;
  featured?: boolean;
  order?: number;
}

export interface VideoRecord {
  id: string;
  platform?: 'youtube' | 'instagram';
  title: string;
  thumbnail: string;
  duration: string;
  isShort: boolean;
  category: string;
  instagramCode?: string;
  externalUrl?: string;
  publishedAt?: string;
  hidden?: boolean;
  featured?: boolean;
  order?: number;
}

export interface MediaMetaOverride {
  id: string;
  hidden?: boolean;
  featured?: boolean;
  order?: number;
  category?: string;
}

export interface AssetsManifest {
  generatedAt: string;
  sourceFolder: string;
  photos: MediaItem[];
  videos: MediaItem[];
}
