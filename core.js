export const CHANNELS = ["Airbnb", "Agoda", "Booking.com"];

export function nightsBetween(checkIn, checkOut) {
  return Math.max(0, Math.round((new Date(`${checkOut}T00:00:00Z`) - new Date(`${checkIn}T00:00:00Z`)) / 86400000));
}

export function overlaps(a, b) {
  return a.propertyId === b.propertyId && a.status !== "Cancelled" && b.status !== "Cancelled" && a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}

export function findConflicts(candidate, bookings) {
  return bookings.filter((booking) => booking.id !== candidate.id && overlaps(candidate, booking));
}

export function platformRate(master, adjustment = {}) {
  const amount = Number(master) * (1 + Number(adjustment.percent || 0) / 100) + Number(adjustment.fixed || 0);
  const step = Number(adjustment.roundTo || 1);
  return Math.round(amount / step) * step;
}

export function bookingNet(booking) {
  return Number(booking.gross || 0) - Number(booking.commission || 0) - Number(booking.taxes || 0) + Number(booking.cleaningFee || 0);
}

export function occupancy(bookings, propertyId, start, end) {
  const total = nightsBetween(start, end);
  if (!total) return 0;
  let occupied = 0;
  for (const booking of bookings.filter((b) => b.propertyId === propertyId && b.status !== "Cancelled")) {
    const from = booking.checkIn < start ? start : booking.checkIn;
    const to = booking.checkOut > end ? end : booking.checkOut;
    occupied += nightsBetween(from, to);
  }
  return Math.min(100, Math.round((occupied / total) * 100));
}

export function isoDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return isoDate(value);
}
