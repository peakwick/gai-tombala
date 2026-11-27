import { DrawNumberEntry, PrizeCardEntry, WinRecord } from '../types';

export type HistoryReportParams = {
  selectedYear: number;
  gameStartedAt: string | null;
  drawHistory: DrawNumberEntry[];
  prizeHistory: PrizeCardEntry[];
  winRecords: WinRecord[];
};

export const formatTimeTR = (iso: string): string => {
  try {
    return new Date(iso).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--:--';
  }
};

export const formatDateTimeTR = (iso: string | null): string => {
  if (!iso) return 'Henüz başlamadı';
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const buildTextReport = ({
  selectedYear,
  gameStartedAt,
  drawHistory,
  prizeHistory,
  winRecords,
}: HistoryReportParams): string => {
  const nowIso = new Date().toISOString();
  const lines: string[] = [];

  lines.push('============================================================');
  lines.push(`${selectedYear} YILBAŞI TOMBALASI - ÇEKİLİŞ KAYIT RAPORU`);
  lines.push('============================================================');
  lines.push(`Başlangıç Zamanı   : ${formatDateTimeTR(gameStartedAt)}`);
  lines.push(`Rapor Oluşturma    : ${formatDateTimeTR(nowIso)}`);
  lines.push(`Toplam Çekilen Sayı: ${drawHistory.length} / 90`);
  lines.push(`Sürpriz Ödül Sayısı: ${prizeHistory.length}`);
  lines.push('');

  lines.push('--- ANA ÖDÜLLER (ÇİNKO & TOMBALA) ---');
  if (winRecords.length === 0) {
    lines.push('Henüz Çinko veya Tombala kaydı bulunmuyor.');
  } else {
    winRecords.forEach((win) => {
      const winnerPart = win.winnerName ? `Kazanan: ${win.winnerName}` : 'Kazanan: Belirtilmedi';
      const cardPart = win.cardNumber ? ` | Kart No: ${win.cardNumber}` : '';
      const drawPart = ` | ${win.atDrawOrder}. numarada`;
      const timePart = ` (${formatTimeTR(win.timestamp)})`;
      lines.push(`• ${win.type}: ${winnerPart}${cardPart}${drawPart}${timePart}`);
      if (win.participants && win.participants.length > 1) {
        lines.push(`  Kura Adayları: ${win.participants.join(', ')}`);
      }
    });
  }
  lines.push('');

  lines.push('--- SÜRPRİZ ÖDÜL KAZANAN KARTLAR ---');
  if (prizeHistory.length === 0) {
    lines.push('Henüz sürpriz ödül çekilişi yapılmadı.');
  } else {
    prizeHistory.forEach((prize) => {
      const recipientPart = prize.recipientName ? ` | Kazanan/Not: ${prize.recipientName}` : '';
      lines.push(
        `• ${prize.order}. Ödül -> Kart #${prize.cardNumber}${recipientPart} (${prize.atDrawOrder}. numarada - ${formatTimeTR(prize.timestamp)})`
      );
    });
  }
  lines.push('');

  lines.push('--- KRONOLOJİK ÇEKİLEN NUMARALAR ---');
  if (drawHistory.length === 0) {
    lines.push('Henüz numara çekilmedi.');
  } else {
    lines.push(`Sıralı Dizi: ${drawHistory.map((d) => d.number).join(', ')}`);
    lines.push('');
    drawHistory.forEach((entry) => {
      const orderStr = String(entry.order).padStart(2, '0');
      const numStr = String(entry.number).padStart(2, ' ');
      lines.push(`#${orderStr}  ->  ${numStr}   (${formatTimeTR(entry.timestamp)})`);
    });
  }

  lines.push('============================================================');
  return lines.join('\n');
};

const escapeCsv = (val: string | number | undefined): string => {
  const str = val === undefined || val === null ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const buildCsvReport = ({
  drawHistory,
  prizeHistory,
  winRecords,
}: HistoryReportParams): string => {
  type CsvRow = {
    sortTime: string;
    seq: number;
    eventType: string;
    value: string;
    winnerOrNote: string;
    cardNo: string;
    atDraw: number;
    timestamp: string;
  };

  const rows: CsvRow[] = [];

  drawHistory.forEach((d, idx) => {
    rows.push({
      sortTime: d.timestamp,
      seq: idx,
      eventType: 'Numara Çekilişi',
      value: String(d.number),
      winnerOrNote: `${d.order}. çekilen numara`,
      cardNo: '',
      atDraw: d.order,
      timestamp: formatDateTimeTR(d.timestamp),
    });
  });

  winRecords.forEach((w, idx) => {
    rows.push({
      sortTime: w.timestamp,
      seq: 1000 + idx,
      eventType: w.type,
      value: w.winnerName || 'Kazanan',
      winnerOrNote:
        w.participants && w.participants.length > 1
          ? `Adaylar: ${w.participants.join(' / ')}`
          : 'Tek Kazanan',
      cardNo: w.cardNumber || '',
      atDraw: w.atDrawOrder,
      timestamp: formatDateTimeTR(w.timestamp),
    });
  });

  prizeHistory.forEach((p, idx) => {
    rows.push({
      sortTime: p.timestamp,
      seq: 2000 + idx,
      eventType: 'Sürpriz Ödül',
      value: `${p.order}. Ödül`,
      winnerOrNote: p.recipientName || '',
      cardNo: String(p.cardNumber),
      atDraw: p.atDrawOrder,
      timestamp: formatDateTimeTR(p.timestamp),
    });
  });

  rows.sort((a, b) => {
    const tA = new Date(a.sortTime).getTime();
    const tB = new Date(b.sortTime).getTime();
    if (tA !== tB) return tA - tB;
    return a.seq - b.seq;
  });

  const header = [
    'Sıra',
    'Olay Türü',
    'Değer / Başlık',
    'Kazanan / Detay',
    'Kart No',
    'Kaçıncı Numarada',
    'Tarih ve Saat',
  ];

  const csvLines = [
    header.map(escapeCsv).join(','),
    ...rows.map((r, index) =>
      [
        index + 1,
        r.eventType,
        r.value,
        r.winnerOrNote,
        r.cardNo,
        r.atDraw,
        r.timestamp,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  return '\uFEFF' + csvLines.join('\n');
};

export const downloadTextFile = (
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
): void => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
