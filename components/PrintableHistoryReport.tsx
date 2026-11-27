import React from 'react';
import { DrawNumberEntry, PrizeCardEntry, WinRecord } from '../types';
import { formatDateTimeTR, formatTimeTR } from '../utils/historyExport';

type PrintableHistoryReportProps = {
  customLogo: string | null;
  selectedYear: number;
  gameStartedAt: string | null;
  drawHistory: DrawNumberEntry[];
  prizeHistory: PrizeCardEntry[];
  winRecords: WinRecord[];
};

const PrintableHistoryReport: React.FC<PrintableHistoryReportProps> = ({
  customLogo,
  selectedYear,
  gameStartedAt,
  drawHistory,
  prizeHistory,
  winRecords,
}) => {
  return (
    <div className="hidden print:block bg-white text-gray-900 p-8 font-sans">
      {/* Report Header */}
      <div className="flex items-center justify-between border-b-2 border-gray-800 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight">
            {selectedYear} Yılbaşı Tombalası — Çekiliş Kayıt Raporu
          </h1>
          <div className="text-sm text-gray-600 mt-1 space-y-0.5">
            <div>Başlangıç: {formatDateTimeTR(gameStartedAt)}</div>
            <div>Rapor Tarihi: {formatDateTimeTR(new Date().toISOString())}</div>
          </div>
        </div>
        {customLogo && (
          <img
            src={customLogo}
            alt="Etkinlik Logosu"
            className="h-14 max-w-[120px] object-contain"
          />
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6 text-center">
        <div className="border border-gray-300 rounded-lg p-3">
          <div className="text-xs uppercase text-gray-500 font-bold">Çekilen Numara</div>
          <div className="text-2xl font-black mt-1">{drawHistory.length} / 90</div>
        </div>
        <div className="border border-gray-300 rounded-lg p-3">
          <div className="text-xs uppercase text-gray-500 font-bold">Çinko & Tombala</div>
          <div className="text-2xl font-black mt-1">{winRecords.length}</div>
        </div>
        <div className="border border-gray-300 rounded-lg p-3">
          <div className="text-xs uppercase text-gray-500 font-bold">Sürpriz Ödül</div>
          <div className="text-2xl font-black mt-1">{prizeHistory.length}</div>
        </div>
      </div>

      {/* Winners Section */}
      <section className="mb-6">
        <h2 className="text-base font-bold uppercase border-b border-gray-300 pb-1 mb-3">
          Ana Ödüller (Çinko ve Tombala)
        </h2>
        {winRecords.length === 0 ? (
          <p className="text-sm text-gray-500">Kayıtlı kazanan bulunmuyor.</p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="border border-gray-300 px-3 py-2">Ödül</th>
                <th className="border border-gray-300 px-3 py-2">Kazanan</th>
                <th className="border border-gray-300 px-3 py-2">Kart No</th>
                <th className="border border-gray-300 px-3 py-2">Çekiliş Sırası</th>
                <th className="border border-gray-300 px-3 py-2">Saat</th>
              </tr>
            </thead>
            <tbody>
              {winRecords.map((win) => (
                <tr key={win.id}>
                  <td className="border border-gray-300 px-3 py-2 font-bold">{win.type}</td>
                  <td className="border border-gray-300 px-3 py-2">
                    {win.winnerName || 'Belirtilmedi'}
                    {win.participants && win.participants.length > 1 && (
                      <div className="text-xs text-gray-500">
                        Adaylar: {win.participants.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    {win.cardNumber ? `#${win.cardNumber}` : '-'}
                  </td>
                  <td className="border border-gray-300 px-3 py-2">{win.atDrawOrder}. Numara</td>
                  <td className="border border-gray-300 px-3 py-2 font-mono">
                    {formatTimeTR(win.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Prize Cards Section */}
      {prizeHistory.length > 0 && (
        <section className="mb-6">
          <h2 className="text-base font-bold uppercase border-b border-gray-300 pb-1 mb-3">
            Sürpriz Ödül Kazanan Kartlar
          </h2>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="border border-gray-300 px-3 py-2">Ödül Sırası</th>
                <th className="border border-gray-300 px-3 py-2">Kart No</th>
                <th className="border border-gray-300 px-3 py-2">Kazanan / Not</th>
                <th className="border border-gray-300 px-3 py-2">Çekiliş Sırası</th>
                <th className="border border-gray-300 px-3 py-2">Saat</th>
              </tr>
            </thead>
            <tbody>
              {prizeHistory.map((prize) => (
                <tr key={prize.order}>
                  <td className="border border-gray-300 px-3 py-2 font-bold">{prize.order}. Ödül</td>
                  <td className="border border-gray-300 px-3 py-2 font-mono font-bold">
                    #{prize.cardNumber}
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    {prize.recipientName || '-'}
                  </td>
                  <td className="border border-gray-300 px-3 py-2">{prize.atDrawOrder}. Numara</td>
                  <td className="border border-gray-300 px-3 py-2 font-mono">
                    {formatTimeTR(prize.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Chronological Numbers */}
      <section>
        <h2 className="text-base font-bold uppercase border-b border-gray-300 pb-1 mb-3">
          Kronolojik Çekilen Numaralar ({drawHistory.length} / 90)
        </h2>
        {drawHistory.length === 0 ? (
          <p className="text-sm text-gray-500">Henüz numara çekilmedi.</p>
        ) : (
          <div className="grid grid-cols-5 gap-2 text-xs">
            {drawHistory.map((entry) => (
              <div
                key={`${entry.order}-${entry.number}`}
                className="border border-gray-300 rounded px-2 py-1.5 flex items-center justify-between"
              >
                <span className="text-gray-500 font-mono">#{entry.order}</span>
                <span className="font-mono font-bold text-sm">{entry.number}</span>
                <span className="text-gray-500 font-mono text-[10px]">
                  {formatTimeTR(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default PrintableHistoryReport;
