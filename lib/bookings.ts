// Browser-local booking store (localStorage). Demo only — no backend.
// Bookings made on the public page show up in /admin and /customer because
// they all read the same localStorage key in the same browser.

import { TIME_SLOTS } from "./data";

export type BookingStatus = "confirmed" | "no-show" | "cancelled";

export type Booking = {
  id: string;
  ref: string;
  serviceId: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  time: string; // "HH:MM" start
  durationMin: number;
  customerName: string;
  customerPhone: string;
  depositPaid: boolean;
  status: BookingStatus;
  sample: boolean; // true for the seeded demo bookings
  createdAt: string;
};

const STORAGE_KEY = "zuri_bookings_v1";

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function addDaysKey(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

function makeRef(): string {
  return "ZH-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function makeId(): string {
  return "b_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function seedBookings(): Booking[] {
  const now = new Date();
  const today = todayKey();
  const tomorrow = addDaysKey(now, 1);
  const dayAfter = addDaysKey(now, 2);
  const created = new Date().toISOString();
  return [
    { id: makeId(), ref: "ZH-SEED1", serviceId: "knotless-braids", staffId: "wanjiru", date: today, time: "09:00", durationMin: 180, customerName: "Grace Muthoni", customerPhone: "+254 711 111 223", depositPaid: true, status: "confirmed", sample: true, createdAt: created },
    { id: makeId(), ref: "ZH-SEED2", serviceId: "signature-facial", staffId: "njeri", date: today, time: "11:00", durationMin: 60, customerName: "Faith Wambui", customerPhone: "+254 722 444 556", depositPaid: true, status: "confirmed", sample: true, createdAt: created },
    { id: makeId(), ref: "ZH-SEED3", serviceId: "gentlemans-cut", staffId: "kamau", date: today, time: "13:00", durationMin: 45, customerName: "Mary Akinyi", customerPhone: "+254 733 777 889", depositPaid: false, status: "confirmed", sample: true, createdAt: created },
    { id: makeId(), ref: "ZH-SEED4", serviceId: "gel-nails", staffId: "achieng", date: tomorrow, time: "10:00", durationMin: 120, customerName: "Susan Wanjiku", customerPhone: "+254 744 333 445", depositPaid: true, status: "confirmed", sample: true, createdAt: created },
    { id: makeId(), ref: "ZH-SEED5", serviceId: "full-body-massage", staffId: "njeri", date: tomorrow, time: "14:00", durationMin: 60, customerName: "Ann Chebet", customerPhone: "+254 755 666 778", depositPaid: true, status: "confirmed", sample: true, createdAt: created },
    { id: makeId(), ref: "ZH-SEED6", serviceId: "silk-press", staffId: "wanjiru", date: dayAfter, time: "12:00", durationMin: 90, customerName: "Lucy Kamau", customerPhone: "+254 766 999 001", depositPaid: false, status: "confirmed", sample: true, createdAt: created },
  ];
}

export function loadBookings(): Booking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = seedBookings();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Booking[];
    return Array.isArray(parsed) ? parsed : seedBookings();
  } catch {
    return seedBookings();
  }
}

export function saveBookings(bookings: Booking[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

export function createBooking(input: {
  serviceId: string;
  staffId: string;
  date: string;
  time: string;
  durationMin: number;
  customerName: string;
  customerPhone: string;
  depositPaid: boolean;
}): Booking {
  const booking: Booking = {
    id: makeId(),
    ref: makeRef(),
    status: "confirmed",
    sample: false,
    createdAt: new Date().toISOString(),
    ...input,
  };
  const all = loadBookings();
  all.push(booking);
  saveBookings(all);
  return booking;
}

export function updateBooking(id: string, patch: Partial<Booking>): Booking[] {
  const all = loadBookings().map((b) => (b.id === id ? { ...b, ...patch } : b));
  saveBookings(all);
  return all;
}

export function cancelBooking(id: string): Booking[] {
  return updateBooking(id, { status: "cancelled" });
}

// --- Availability ---------------------------------------------------------
// A booking occupies consecutive hourly slots from its start time, rounded
// up to whole hours. A slot is taken for a staff member on a date if any
// active booking covers it. This is what stops double bookings.

function slotsCovered(startTime: string, durationMin: number): string[] {
  const startIdx = TIME_SLOTS.indexOf(startTime);
  if (startIdx < 0) return [];
  const blocks = Math.max(1, Math.ceil(durationMin / 60));
  return TIME_SLOTS.slice(startIdx, startIdx + blocks);
}

export function takenSlots(bookings: Booking[], staffId: string, date: string): Set<string> {
  const taken = new Set<string>();
  for (const b of bookings) {
    if (b.staffId !== staffId || b.date !== date || b.status === "cancelled") continue;
    for (const slot of slotsCovered(b.time, b.durationMin)) taken.add(slot);
  }
  return taken;
}

export function isSlotFree(bookings: Booking[], staffId: string, date: string, time: string, durationMin: number): boolean {
  const taken = takenSlots(bookings, staffId, date);
  return slotsCovered(time, durationMin).every((s) => !taken.has(s));
}

// --- Calendar helpers -----------------------------------------------------

export function monthDays(year: number, month: number): Date[] {
  const days: Date[] = [];
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  for (let d = 1; d <= last.getDate(); d++) days.push(new Date(year, month, d));
  return days;
}

export function isPastDay(d: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime() < today.getTime();
}

export function isToday(d: Date): boolean {
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function prettyDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "long" });
  const month = MONTH_NAMES[m - 1];
  return `${weekday}, ${d} ${month} ${y}`;
}
