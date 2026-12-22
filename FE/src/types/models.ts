export type MatchStatus = 'UPCOMING' | 'LIVE' | 'FINISHED' | 'POSTPONED' | 'CANCELLED';

export interface MatchEvent {
  id: string;
  minute: string;
  type: 'GOAL' | 'YELLOW_CARD' | 'RED_CARD' | 'SUB' | 'VAR';
  playerName: string;
  assistBy?: string;
  team?: 'HOME' | 'AWAY';
}

export interface MatchLineupSlot {
  number: number;
  name: string;
  role: string;
}

export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  competition: string;
  round: string;
  date: string;
  venue: string;
  referee?: string;
  status: MatchStatus;
  homeScore?: number;
  awayScore?: number;
  minute?: string;
  lastUpdatedAt?: string;
  isSimulation?: boolean;
  recentForm?: {
    home: ('W' | 'D' | 'L')[];
    away: ('W' | 'D' | 'L')[];
  };
  headToHead?: {
    homeWins: number;
    draws: number;
    awayWins: number;
  };
  events: MatchEvent[];
  lineup?: {
    formation: string;
    coach?: string;
    startingXI: MatchLineupSlot[];
    substitutes: MatchLineupSlot[];
  };
  statistics?: {
    possessionHome: number;
    possessionAway: number;
    shotsHome: number;
    shotsAway: number;
    shotsOnTargetHome: number;
    shotsOnTargetAway: number;
    cornersHome: number;
    cornersAway: number;
    yellowCardsHome: number;
    yellowCardsAway: number;
  };
  sourceRef: string;
}

export type PlayerPosition = 'GK' | 'DF' | 'MF' | 'FW';

export interface Player {
  id: string;
  name: string;
  shirtNumber: number;
  position: PlayerPosition;
  positionLabel: string;
  nationality: string;
  dateOfBirth: string;
  hometown?: string;
  height?: string;
  weight?: string;
  preferredFoot?: string;
  avatar: string;
  biography: string;
  isCaptain?: boolean;
  mvpVotes?: number;
  statistics?: {
    matches: number;
    goals: number;
    assists: number;
    minutes: number;
  };
  status: 'ACTIVE' | 'INJURED';
}

export type ProductCategory = 'JERSEY' | 'TRAINING' | 'ACCESSORY';

export interface ProductVariant {
  id: string;
  size: string;
  color?: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  category: ProductCategory;
  variants: ProductVariant[];
  stock: number;
  badge?: 'CHINH_HANG' | 'HOT';
  status: 'AVAILABLE' | 'OUT_OF_STOCK';
}

export interface CartItem {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  image: string;
  quantity: number;
  unitPrice: number;
  maxStock: number;
}

export interface ShippingInformation {
  recipientName: string;
  phone: string;
  address: string;
  note?: string;
}

export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Order {
  id: string;
  userId: string;
  items: CartItem[];
  shippingInformation: ShippingInformation;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: 'COD' | 'BANK_TRANSFER';
  paymentStatus: 'UNPAID' | 'PAID' | 'FAILED';
  orderStatus: OrderStatus;
  createdAt: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  membershipLevel: 'GOLD' | 'SILVER' | 'STANDARD';
  membershipCode: string;
  points: number;
  notificationSettings: {
    news: boolean;
    matches: boolean;
    clubActivities: boolean;
  };
}

export interface StoryItem {
  id: string;
  title: string;
  description: string;
  mediaUrl: string;
  publishedAt: string;
  mediaType?: 'IMAGE' | 'VIDEO';
}

export interface NewsItem {
  id: string;
  title: string;
  category: string;
  publishedAt: string;
  thumbnail: string;
  summary: string;
  content: string;
  sourceRef: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}
