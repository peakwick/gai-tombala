
export type TombalaCard = {
  id: number;
  numbers: (number | null)[][]; // 3 rows x 9 columns
};

export type WinType = '1. ÇİNKO' | '2. ÇİNKO' | 'TOMBALA';

export type DrawAnimationSpeed = 'slow' | 'normal' | 'fast';

export type DrawNumberEntry = {
  order: number;
  number: number;
  timestamp: string;
};

export type PrizeCardEntry = {
  order: number;
  cardNumber: number;
  atDrawOrder: number;
  timestamp: string;
  recipientName?: string;
};

export type WinRecord = {
  id: string;
  type: WinType;
  winnerName?: string;
  cardNumber?: string;
  participants?: string[];
  atDrawOrder: number;
  timestamp: string;
};

export type WinCompletionPayload = {
  winnerName?: string;
  cardNumber?: string;
  participants?: string[];
};
