export interface Pixel {
  x: number;
  y: number;
  color: string;
  owner?: string; // Wallet address of the owner
  timestamp?: number;
}

export interface Coordinates {
  x: number;
  y: number;
}

export enum NetworkState {
  DISCONNECTED,
  CONNECTING,
  CONNECTED,
  WRONG_NETWORK
}

export interface GeneratedPixelData {
  coordinates: { x: number; y: number; color: string }[];
}
