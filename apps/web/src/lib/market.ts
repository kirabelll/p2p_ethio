"use client";

import { useStore } from "@tanstack/react-store";
import { Store } from "@tanstack/store";

export type TradeSide = "buy" | "sell";
export type CryptoAsset = "USDT" | "BTC" | "ETH" | "USDC";
export type PaymentMethod =
  | "Telebirr"
  | "CBE Birr"
  | "CBE Bank"
  | "Dashen Bank"
  | "Awash Bank"
  | "Amole";

export interface P2POffer {
  id: string;
  merchantName: string;
  verifiedMerchant: boolean;
  isOnline: boolean;
  tradesCount: number;
  completionRate: number;
  avgReleaseMinutes: number;
  side: TradeSide;
  asset: CryptoAsset;
  priceEtb: number;
  availableAmount: number;
  minEtb: number;
  maxEtb: number;
  paymentMethods: PaymentMethod[];
  terms: string;
}

export type OrderStatus =
  | "Awaiting Payment"
  | "Payment Sent"
  | "Released"
  | "Cancelled";

export interface P2POrder {
  id: string;
  offerId: string;
  merchantName: string;
  side: TradeSide;
  asset: CryptoAsset;
  amountAsset: number;
  amountEtb: number;
  priceEtb: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
}

export interface WalletBalance {
  asset: CryptoAsset | "ETB";
  name: string;
  available: number;
  inEscrow: number;
  usdValue: number;
}

interface MarketState {
  offers: P2POffer[];
  orders: P2POrder[];
  balances: WalletBalance[];
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  "Telebirr",
  "CBE Birr",
  "CBE Bank",
  "Dashen Bank",
  "Awash Bank",
  "Amole",
];

export const CRYPTO_ASSETS: Array<{
  symbol: CryptoAsset;
  name: string;
  referenceEtb: number;
}> = [
  { symbol: "USDT", name: "Tether USD", referenceEtb: 128.5 },
  { symbol: "USDC", name: "USD Coin", referenceEtb: 128.4 },
  { symbol: "BTC", name: "Bitcoin", referenceEtb: 12_450_000 },
  { symbol: "ETH", name: "Ethereum", referenceEtb: 418_000 },
];

const INITIAL_OFFERS: P2POffer[] = [
  {
    id: "off-1",
    merchantName: "AddisFastPay",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 1420,
    completionRate: 99.6,
    avgReleaseMinutes: 2,
    side: "buy",
    asset: "USDT",
    priceEtb: 128.2,
    availableAmount: 8450,
    minEtb: 1000,
    maxEtb: 250000,
    paymentMethods: ["Telebirr", "CBE Birr"],
    terms: "Instant release once Telebirr or CBE Birr SMS receipt is confirmed. No third-party payments.",
  },
  {
    id: "off-2",
    merchantName: "AbyssiniaLiquidity",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 980,
    completionRate: 99.1,
    avgReleaseMinutes: 3,
    side: "buy",
    asset: "USDT",
    priceEtb: 128.45,
    availableAmount: 15200,
    minEtb: 5000,
    maxEtb: 500000,
    paymentMethods: ["CBE Bank", "Dashen Bank", "Telebirr"],
    terms: "Bank transfers only from your KYC-verified account name. Fast 24/7 desk.",
  },
  {
    id: "off-3",
    merchantName: "MerkatoDesk",
    verifiedMerchant: true,
    isOnline: false,
    tradesCount: 615,
    completionRate: 98.4,
    avgReleaseMinutes: 5,
    side: "buy",
    asset: "USDT",
    priceEtb: 128.9,
    availableAmount: 4300,
    minEtb: 2000,
    maxEtb: 150000,
    paymentMethods: ["Awash Bank", "Amole", "Telebirr"],
    terms: "Leave order ID in transfer reference only. Do not mention crypto in bank remarks.",
  },
  {
    id: "off-4",
    merchantName: "ShebaExchange",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 2110,
    completionRate: 99.8,
    avgReleaseMinutes: 2,
    side: "sell",
    asset: "USDT",
    priceEtb: 127.8,
    availableAmount: 22000,
    minEtb: 2000,
    maxEtb: 400000,
    paymentMethods: ["Telebirr", "CBE Birr", "CBE Bank"],
    terms: "Instant ETB payout to your Telebirr or CBE account upon escrow lock.",
  },
  {
    id: "off-5",
    merchantName: "NileCryptoET",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 430,
    completionRate: 98.9,
    avgReleaseMinutes: 4,
    side: "sell",
    asset: "USDT",
    priceEtb: 127.5,
    availableAmount: 9800,
    minEtb: 5000,
    maxEtb: 300000,
    paymentMethods: ["Dashen Bank", "Awash Bank"],
    terms: "Same-bank instant settlement. Please ensure recipient account name matches KYC.",
  },
  {
    id: "off-6",
    merchantName: "EthioPrimeBTC",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 512,
    completionRate: 99.2,
    avgReleaseMinutes: 4,
    side: "buy",
    asset: "BTC",
    priceEtb: 12420000,
    availableAmount: 0.85,
    minEtb: 10000,
    maxEtb: 1500000,
    paymentMethods: ["CBE Bank", "Dashen Bank", "Telebirr"],
    terms: "Large BTC desk. Verified KYC accounts only.",
  },
  {
    id: "off-7",
    merchantName: "BoleOTC",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 340,
    completionRate: 98.7,
    avgReleaseMinutes: 3,
    side: "sell",
    asset: "BTC",
    priceEtb: 12350000,
    availableAmount: 1.2,
    minEtb: 15000,
    maxEtb: 2000000,
    paymentMethods: ["CBE Bank", "Awash Bank"],
    terms: "Direct bank settlement within 5 minutes.",
  },
  {
    id: "off-8",
    merchantName: "ZemenDigital",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 289,
    completionRate: 99.0,
    avgReleaseMinutes: 3,
    side: "buy",
    asset: "ETH",
    priceEtb: 416500,
    availableAmount: 14.5,
    minEtb: 5000,
    maxEtb: 600000,
    paymentMethods: ["Telebirr", "CBE Birr", "CBE Bank"],
    terms: "Fast ETH escrow release.",
  },
  {
    id: "off-9",
    merchantName: "AddisFastPay",
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 1420,
    completionRate: 99.6,
    avgReleaseMinutes: 2,
    side: "buy",
    asset: "USDC",
    priceEtb: 128.3,
    availableAmount: 6200,
    minEtb: 1000,
    maxEtb: 200000,
    paymentMethods: ["Telebirr", "CBE Birr"],
    terms: "Instant USDC release on Telebirr confirmation.",
  },
];

const INITIAL_ORDERS: P2POrder[] = [
  {
    id: "ORD-89412",
    offerId: "off-1",
    merchantName: "AddisFastPay",
    side: "buy",
    asset: "USDT",
    amountAsset: 150,
    amountEtb: 19230,
    priceEtb: 128.2,
    paymentMethod: "Telebirr",
    status: "Released",
    createdAt: "Today, 14:12",
  },
];

const INITIAL_BALANCES: WalletBalance[] = [
  { asset: "USDT", name: "Tether USD", available: 1240.5, inEscrow: 150, usdValue: 1390.5 },
  { asset: "USDC", name: "USD Coin", available: 420.0, inEscrow: 0, usdValue: 420.0 },
  { asset: "BTC", name: "Bitcoin", available: 0.042, inEscrow: 0, usdValue: 4074.0 },
  { asset: "ETH", name: "Ethereum", available: 0.65, inEscrow: 0, usdValue: 2112.5 },
];

export const marketStore = new Store<MarketState>({
  offers: INITIAL_OFFERS,
  orders: INITIAL_ORDERS,
  balances: INITIAL_BALANCES,
});

export function createP2POrder(params: {
  offer: P2POffer;
  amountEtb: number;
  paymentMethod: PaymentMethod;
}): P2POrder {
  const amountAsset = Number((params.amountEtb / params.offer.priceEtb).toFixed(6));
  const order: P2POrder = {
    id: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
    offerId: params.offer.id,
    merchantName: params.offer.merchantName,
    side: params.offer.side,
    asset: params.offer.asset,
    amountAsset,
    amountEtb: params.amountEtb,
    priceEtb: params.offer.priceEtb,
    paymentMethod: params.paymentMethod,
    status: "Awaiting Payment",
    createdAt: "Just now",
  };

  marketStore.setState((prev) => ({
    ...prev,
    orders: [order, ...prev.orders],
  }));

  return order;
}

export function updateOrderStatus(orderId: string, status: OrderStatus): void {
  marketStore.setState((prev) => ({
    ...prev,
    orders: prev.orders.map((order) =>
      order.id === orderId ? { ...order, status } : order,
    ),
  }));
}

export function publishOffer(
  offer: Omit<
    P2POffer,
    "id" | "verifiedMerchant" | "isOnline" | "tradesCount" | "completionRate" | "avgReleaseMinutes"
  >,
): P2POffer {
  const created: P2POffer = {
    ...offer,
    id: `off-${Date.now()}`,
    verifiedMerchant: true,
    isOnline: true,
    tradesCount: 1,
    completionRate: 100,
    avgReleaseMinutes: 3,
  };

  marketStore.setState((prev) => ({
    ...prev,
    offers: [created, ...prev.offers],
  }));

  return created;
}

export function useMarket() {
  return useStore(marketStore, (state) => state);
}
