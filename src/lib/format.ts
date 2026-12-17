/** Format tampilan bersama, mengikuti prototipe. Zona waktu dikunci ke WIB. */

const TIME_ZONE = 'Asia/Jakarta';
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const pad = (n: number) => String(n).padStart(2, '0');

function parts(time: number) {
  const map = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(time))
      .map((part) => [part.type, part.value]),
  );
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
  };
}

/** "20 Okt 2026" */
export function formatDate(time: number) {
  const p = parts(time);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

/** "20 Okt 2026, 09.00" */
export function formatDateTime(time: number) {
  const p = parts(time);
  return `${formatDate(time)}, ${pad(p.hour)}.${pad(p.minute)}`;
}

/** Awal hari (00.00 WIB) untuk waktu tertentu, dalam epoch ms. */
export function startOfDayWib(time: number) {
  const p = parts(time);
  return Date.UTC(p.year, p.month - 1, p.day) - 7 * 3600_000;
}

/** Awal bulan (tanggal 1, 00.00 WIB). */
export function startOfMonthWib(time: number) {
  const p = parts(time);
  return Date.UTC(p.year, p.month - 1, 1) - 7 * 3600_000;
}

/** "YYYY-MM-DD" (WIB), untuk input type=date. */
export function isoDateWib(time: number) {
  const p = parts(time);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "Rp 125.000.000" */
export function formatRupiah(value: number) {
  return `Rp ${Math.round(value || 0).toLocaleString('id-ID')}`;
}

/** 0.873 → "87,3%" */
export function formatPercent(ratio: number) {
  return `${(ratio * 100).toLocaleString('id-ID', {maximumFractionDigits: 1})}%`;
}

/** Durasi dari jam: "45 mnt", "5 j 08 m", "3 hari". */
export function formatDuration(hours: number) {
  const minutes = Math.max(1, Math.round(hours * 60));
  if (minutes < 60) {
    return `${minutes} mnt`;
  }
  if (minutes < 48 * 60) {
    return `${Math.floor(minutes / 60)} j ${pad(minutes % 60)} m`;
  }
  return `${Math.round(hours / 24)} hari`;
}

/** Batas SLA: "4 jam", "1 jam 30 menit". */
export function formatSlaLimit(hours: number) {
  const whole = Math.floor(hours + 1e-9);
  const minutes = Math.round((hours - whole) * 60);
  return (
    [whole ? `${whole} jam` : '', minutes ? `${minutes} menit` : '']
      .filter(Boolean)
      .join(' ') || '0 menit'
  );
}
