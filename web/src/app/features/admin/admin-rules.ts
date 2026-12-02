import { MovementResponse } from '../../api/models/movement-response';
import { PriceHistoryResponse } from '../../api/models/price-history-response';

/** The API's limits for one restock. */
export const MIN_RESTOCK_GRAMS = 1;
export const MAX_RESTOCK_GRAMS = 1_000_000;

/** How a status is shown: always an icon plus text, never color alone. */
export interface StatusView {
  label: string;
  icon: string;
}

/** Price status from the API (computed on the server's clock, so the dev clock offset applies). */
export type PriceStatus = 'Current' | 'Scheduled' | 'Superseded';

const PRICE_STATUSES: Record<PriceStatus, StatusView> = {
  Current: { label: 'Current', icon: 'check_circle' },
  Scheduled: { label: 'Scheduled', icon: 'schedule' },
  Superseded: { label: 'Superseded', icon: 'history' },
};

export function priceStatusView(status: string): StatusView & { status: string } {
  return { status, ...(PRICE_STATUSES[status as PriceStatus] ?? unknownStatus(status)) };
}

/** A status this client does not know is shown as sent, never as one of the known ones. */
function unknownStatus(status: string): StatusView {
  return { label: status, icon: 'help' };
}

/** Stock status from the API, classified with the server's Inventory thresholds. */
export type StockStatus = 'Healthy' | 'Low' | 'Critical' | 'OutOfStock';

const STOCK_STATUSES: Record<StockStatus, StatusView> = {
  Healthy: { label: 'Healthy', icon: 'check_circle' },
  Low: { label: 'Low stock', icon: 'warning' },
  Critical: { label: 'Critical stock', icon: 'error' },
  OutOfStock: { label: 'Out of stock', icon: 'block' },
};

export function stockStatusView(status: string): StatusView & { status: string } {
  return { status, ...(STOCK_STATUSES[status as StockStatus] ?? unknownStatus(status)) };
}

/** "20 kg", "1.25 kg": kilograms with up to three decimals (exact to the gram), in the app's LOCALE_ID. */
export function formatKg(grams: number, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(grams / 1000)} kg`;
}

export function formatGrams(grams: number, locale: string): string {
  return `${new Intl.NumberFormat(locale).format(grams)} g`;
}

/** Newest first: the API sends the history in no guaranteed order. */
export function sortByEffectiveFromDesc(history: readonly PriceHistoryResponse[]): PriceHistoryResponse[] {
  return [...history].sort((a, b) => Date.parse(b.effectiveFrom) - Date.parse(a.effectiveFrom));
}

/** Today's date in UTC as yyyy-MM-dd: the API rejects prices effective before today (UTC). */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface MovementView {
  label: string;
  icon: string;
  /** Signed grams, e.g. "+5,000 g" or "−500 g". */
  delta: string;
}

const REASONS: Record<string, { label: string; icon: string }> = {
  Restock: { label: 'Restock', icon: 'add_box' },
  Reserve: { label: 'Reserved for order', icon: 'shopping_bag' },
  Release: { label: 'Released from order', icon: 'undo' },
};

export function movementView(movement: MovementResponse, locale: string): MovementView {
  const reason = REASONS[movement.reason] ?? { label: movement.reason, icon: 'swap_vert' };
  const grams = Number(movement.deltaG);
  const sign = grams > 0 ? '+' : grams < 0 ? '−' : '';
  return { ...reason, delta: `${sign}${formatGrams(Math.abs(grams), locale)}` };
}
