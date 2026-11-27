import React, { useMemo, useState } from 'react';
import { DrawNumberEntry, PrizeCardEntry, WinRecord } from '../types';
import {
  ArrowUpDownIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  FileTextIcon,
  GiftIcon,
  HistoryIcon,
  PrinterIcon,
  TrophyIcon,
  XIcon,
} from './icons';
import {
  buildCsvReport,
  buildTextReport,
  downloadTextFile,
  formatDateTimeTR,
  formatTimeTR,
} from '../utils/historyExport';

type TabType = 'numbers' | 'winners' | 'timeline';

type DrawHistorySidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  selectedYear: number;
  gameStartedAt: string | null;
  currentNumber: number | null;
  drawHistory: DrawNumberEntry[];
  prizeHistory: PrizeCardEntry[];
  winRecords: WinRecord[];
  onUpdateWinRecord: (id: string, updates: { winnerName?: string; cardNumber?: string }) => void;
  onUpdatePrizeRecord: (order: number, recipientName: string) => void;
};

type TimelineEvent =
  | {
      kind: 'number';
      id: string;
      timestamp: string;
      sortWeight: number;
      entry: DrawNumberEntry;
    }
  | {
      kind: 'win';
      id: string;
      timestamp: string;
      sortWeight: number;
      record: WinRecord;
    }
  | {
      kind: 'prize';
      id: string;
      timestamp: string;
      sortWeight: number;
      prize: PrizeCardEntry;
    };

const DrawHistorySidebar: React.FC<DrawHistorySidebarProps> = ({
  isOpen,
  onClose,
  selectedYear,
  gameStartedAt,
  currentNumber,
  drawHistory,
  prizeHistory,
  winRecords,
  onUpdateWinRecord,
  onUpdatePrizeRecord,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('numbers');
  const [newestFirst, setNewestFirst] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Inline edit state for win records
  const [editingWinId, setEditingWinId] = useState<string | null>(null);
  const [editWinnerName, setEditWinnerName] = useState<string>('');
  const [editCardNumber, setEditCardNumber] = useState<string>('');

  // Inline edit state for prize cards
  const [editingPrizeOrder, setEditingPrizeOrder] = useState<number | null>(null);
  const [editRecipientName, setEditRecipientName] = useState<string>('');

  const filteredNumbers = useMemo(() => {
    const trimmed = searchQuery.trim();
    const list = trimmed
      ? drawHistory.filter((item) => String(item.number).includes(trimmed))
      : drawHistory;
    return newestFirst ? [...list].reverse() : list;
  }, [drawHistory, newestFirst, searchQuery]);

  const timelineEvents = useMemo<TimelineEvent[]>(() => {
    const events: TimelineEvent[] = [
      ...drawHistory.map((entry) => ({
        kind: 'number' as const,
        id: `num-${entry.order}`,
        timestamp: entry.timestamp,
        sortWeight: entry.order * 10,
        entry,
      })),
      ...winRecords.map((record, idx) => ({
        kind: 'win' as const,
        id: record.id,
        timestamp: record.timestamp,
        sortWeight: record.atDrawOrder * 10 + 1 + idx * 0.1,
        record,
      })),
      ...prizeHistory.map((prize, idx) => ({
        kind: 'prize' as const,
        id: `prize-${prize.order}`,
        timestamp: prize.timestamp,
        sortWeight: prize.atDrawOrder * 10 + 5 + idx * 0.1,
        prize,
      })),
    ];

    events.sort((a, b) => {
      const tA = new Date(a.timestamp).getTime();
      const tB = new Date(b.timestamp).getTime();
      if (tA !== tB) return newestFirst ? tB - tA : tA - tB;
      return newestFirst ? b.sortWeight - a.sortWeight : a.sortWeight - b.sortWeight;
    });

    return events;
  }, [drawHistory, winRecords, prizeHistory, newestFirst]);

  if (!isOpen) return null;

  const dateSlug = new Date().toISOString().slice(0, 10);

  const handleDownloadTxt = () => {
    const text = buildTextReport({
      selectedYear,
      gameStartedAt,
      drawHistory,
      prizeHistory,
      winRecords,
    });
    downloadTextFile(text, `tombala-kayit-${selectedYear}-${dateSlug}.txt`, 'text/plain;charset=utf-8');
  };

  const handleDownloadCsv = () => {
    const csv = buildCsvReport({
      selectedYear,
      gameStartedAt,
      drawHistory,
      prizeHistory,
      winRecords,
    });
    downloadTextFile(csv, `tombala-kayit-${selectedYear}-${dateSlug}.csv`, 'text/csv;charset=utf-8');
  };

  const handleCopyReport = async () => {
    const text = buildTextReport({
      selectedYear,
      gameStartedAt,
      drawHistory,
      prizeHistory,
      winRecords,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const startEditWin = (rec: WinRecord) => {
    setEditingWinId(rec.id);
    setEditWinnerName(rec.winnerName || '');
    setEditCardNumber(rec.cardNumber || '');
  };

  const saveEditWin = (id: string) => {
    onUpdateWinRecord(id, {
      winnerName: editWinnerName,
      cardNumber: editCardNumber,
    });
    setEditingWinId(null);
  };

  const startEditPrize = (prize: PrizeCardEntry) => {
    setEditingPrizeOrder(prize.order);
    setEditRecipientName(prize.recipientName || '');
  };

  const saveEditPrize = (order: number) => {
    onUpdatePrizeRecord(order, editRecipientName);
    setEditingPrizeOrder(null);
  };

  return (
    <>
      {/* Backdrop for drawer mode (< xl screens) */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 xl:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Çekiliş Geçmişi ve Kayıt Paneli"
        className="fixed inset-y-0 right-0 z-40 w-full max-w-md xl:static xl:z-auto xl:w-96 xl:max-w-none shrink-0 flex flex-col bg-gradient-to-b from-red-950/95 via-red-900/95 to-green-950/95 xl:bg-none xl:bg-white/10 backdrop-blur-xl xl:backdrop-blur-md xl:rounded-2xl border-l xl:border border-white/20 shadow-2xl overflow-hidden print:hidden"
      >
        {/* Header */}
        <div className="p-4 border-b border-white/15 flex items-center justify-between gap-2 bg-black/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-yellow-400/20 text-yellow-300 p-2 rounded-xl border border-yellow-400/30 shrink-0">
              <HistoryIcon size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-white font-bold text-base leading-tight truncate">
                Çekiliş Geçmişi
              </h2>
              <p className="text-white/65 text-xs truncate">
                {drawHistory.length}/90 Sayı • {winRecords.length} Ödül • {prizeHistory.length} Sürpriz
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-white/70 hover:text-white hover:bg-white/15 p-2 rounded-lg transition-colors shrink-0"
            title="Paneli Kapat"
            aria-label="Çekiliş Geçmişini Kapat"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="p-2 bg-black/15 border-b border-white/10 grid grid-cols-3 gap-1.5">
          <button
            onClick={() => setActiveTab('numbers')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'numbers'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-white/75 hover:text-white hover:bg-white/10'
            }`}
          >
            <span>Numaralar</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] ${
                activeTab === 'numbers' ? 'bg-black/15 text-black' : 'bg-white/15 text-white/90'
              }`}
            >
              {drawHistory.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('winners')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'winners'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-white/75 hover:text-white hover:bg-white/10'
            }`}
          >
            <span>Kazananlar</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] ${
                activeTab === 'winners' ? 'bg-black/15 text-black' : 'bg-white/15 text-white/90'
              }`}
            >
              {winRecords.length + prizeHistory.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('timeline')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'timeline'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-white/75 hover:text-white hover:bg-white/10'
            }`}
          >
            <span>Oyun Akışı</span>
          </button>
        </div>

        {/* Filter & Sort Bar (for Numbers and Timeline) */}
        {(activeTab === 'numbers' || activeTab === 'timeline') && (
          <div className="px-3 py-2.5 border-b border-white/10 flex items-center gap-2 bg-black/10">
            {activeTab === 'numbers' ? (
              <input
                type="text"
                inputMode="numeric"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="Numara ara (örn. 42)..."
                className="flex-1 min-w-0 bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/50 focus:outline-none focus:border-yellow-400"
              />
            ) : (
              <div className="flex-1 text-xs text-white/70 truncate">
                {gameStartedAt ? `Başlangıç: ${formatDateTimeTR(gameStartedAt)}` : 'Oyun henüz başlamadı'}
              </div>
            )}

            <button
              onClick={() => setNewestFirst((prev) => !prev)}
              className="bg-white/10 hover:bg-white/20 text-white/90 border border-white/15 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
              title="Sıralamayı Değiştir"
            >
              <ArrowUpDownIcon size={14} />
              <span>{newestFirst ? 'En Yeni' : '1 → Son'}</span>
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0 custom-history-scrollbar">
          {/* TAB 1: CHRONOLOGICAL NUMBERS */}
          {activeTab === 'numbers' && (
            <>
              {filteredNumbers.length === 0 ? (
                <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-white/60 px-4">
                  <HistoryIcon size={36} className="mb-2 opacity-40" />
                  <p className="text-sm font-medium">
                    {drawHistory.length === 0
                      ? 'Henüz numara çekilmedi.'
                      : 'Aranan numara henüz çekilmemiş.'}
                  </p>
                  {drawHistory.length === 0 && (
                    <p className="text-xs text-white/45 mt-1">
                      Çekilen her numara sırası ve saatiyle burada listelenecek.
                    </p>
                  )}
                </div>
              ) : (
                filteredNumbers.map((entry) => {
                  const isLatest =
                    entry.order === drawHistory.length && entry.number === currentNumber;
                  return (
                    <div
                      key={`${entry.order}-${entry.number}`}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all ${
                        isLatest
                          ? 'bg-yellow-400/20 border-yellow-300/60 shadow-md'
                          : 'bg-white/10 border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-bold text-white/60 w-8">
                          #{String(entry.order).padStart(2, '0')}
                        </span>
                        <div
                          className={`w-10 h-10 rounded-lg font-mono font-black text-lg flex items-center justify-center shadow ${
                            isLatest
                              ? 'bg-yellow-400 text-black ring-2 ring-yellow-200'
                              : 'bg-green-600/80 text-white'
                          }`}
                        >
                          {entry.number}
                        </div>
                        <div className="text-xs text-white/80 font-medium">
                          {isLatest ? (
                            <span className="text-yellow-300 font-bold">Son Çekilen</span>
                          ) : (
                            <span>{entry.order}. Çekiliş</span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-white/60">
                        {formatTimeTR(entry.timestamp)}
                      </span>
                    </div>
                  );
                })
              )}
            </>
          )}

          {/* TAB 2: WINNERS & PRIZES */}
          {activeTab === 'winners' && (
            <div className="space-y-4">
              {/* Main Game Milestones */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-yellow-300 mb-2">
                  <TrophyIcon size={14} />
                  <span>Çinko & Tombala Kazananları</span>
                </div>

                {winRecords.length === 0 ? (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center text-white/55 text-xs">
                    Henüz 1. Çinko, 2. Çinko veya Tombala kaydı yok.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {winRecords.map((rec) => {
                      const isEditing = editingWinId === rec.id;
                      return (
                        <div
                          key={rec.id}
                          className="bg-white/10 border border-white/15 rounded-xl p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="inline-block bg-yellow-400 text-black text-[11px] font-black px-2 py-0.5 rounded">
                                {rec.type}
                              </span>
                              <div className="text-white font-bold text-sm mt-1.5">
                                {rec.winnerName || 'Kazanan İsim Girilmedi'}
                              </div>
                              <div className="text-white/70 text-xs mt-0.5 flex flex-wrap gap-x-2">
                                {rec.cardNumber && (
                                  <span className="text-yellow-200 font-semibold">
                                    Kart No: #{rec.cardNumber}
                                  </span>
                                )}
                                <span>{rec.atDrawOrder}. numarada</span>
                                <span>• {formatTimeTR(rec.timestamp)}</span>
                              </div>
                              {rec.participants && rec.participants.length > 1 && (
                                <div className="text-[11px] text-white/55 mt-1">
                                  Kura adayları: {rec.participants.join(', ')}
                                </div>
                              )}
                            </div>

                            {!isEditing && (
                              <button
                                onClick={() => startEditWin(rec)}
                                className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors shrink-0"
                                title="Kazanan / Kart Notunu Düzenle"
                              >
                                <EditIcon size={15} />
                              </button>
                            )}
                          </div>

                          {isEditing && (
                            <div className="pt-2 border-t border-white/10 space-y-2">
                              <input
                                type="text"
                                value={editWinnerName}
                                onChange={(e) => setEditWinnerName(e.target.value)}
                                placeholder="Kazanan Adı / Soyadı"
                                className="w-full bg-black/30 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-white/45 focus:outline-none focus:border-yellow-400"
                              />
                              <input
                                type="text"
                                value={editCardNumber}
                                onChange={(e) => setEditCardNumber(e.target.value)}
                                placeholder="Kart No (örn. 14)"
                                className="w-full bg-black/30 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-white/45 focus:outline-none focus:border-yellow-400"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => setEditingWinId(null)}
                                  className="px-2.5 py-1 rounded-lg text-xs text-white/70 hover:bg-white/10"
                                >
                                  İptal
                                </button>
                                <button
                                  onClick={() => saveEditWin(rec.id)}
                                  className="px-3 py-1 rounded-lg text-xs font-bold bg-green-500 hover:bg-green-600 text-white"
                                >
                                  Kaydet
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Surprise Prize Cards */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-300 mb-2">
                  <GiftIcon size={14} />
                  <span>Sürpriz Ödül Kazanan Kartlar</span>
                </div>

                {prizeHistory.length === 0 ? (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center text-white/55 text-xs">
                    Henüz sürpriz ödül kartı çekilmedi.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {prizeHistory.map((prize) => {
                      const isEditing = editingPrizeOrder === prize.order;
                      return (
                        <div
                          key={prize.order}
                          className="bg-white/10 border border-white/15 rounded-xl p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="bg-gradient-to-br from-pink-500 to-purple-600 text-white font-mono font-black text-sm px-2.5 py-1.5 rounded-lg shadow shrink-0">
                                Kart #{prize.cardNumber}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {prize.order}. Sürpriz Ödül
                                  {prize.recipientName ? ` • ${prize.recipientName}` : ''}
                                </div>
                                <div className="text-[11px] text-white/60">
                                  {prize.atDrawOrder}. numarada • {formatTimeTR(prize.timestamp)}
                                </div>
                              </div>
                            </div>

                            {!isEditing && (
                              <button
                                onClick={() => startEditPrize(prize)}
                                className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors shrink-0"
                                title="Alıcı / Not Ekle"
                              >
                                <EditIcon size={15} />
                              </button>
                            )}
                          </div>

                          {isEditing && (
                            <div className="pt-2 border-t border-white/10 flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editRecipientName}
                                onChange={(e) => setEditRecipientName(e.target.value)}
                                placeholder="Kazanan Kişi / Ödül Notu"
                                className="flex-1 min-w-0 bg-black/30 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-white/45 focus:outline-none focus:border-yellow-400"
                              />
                              <button
                                onClick={() => saveEditPrize(prize.order)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-green-500 hover:bg-green-600 text-white shrink-0"
                              >
                                Kaydet
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FULL UNIFIED TIMELINE */}
          {activeTab === 'timeline' && (
            <>
              {timelineEvents.length === 0 ? (
                <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-white/60 px-4">
                  <HistoryIcon size={36} className="mb-2 opacity-40" />
                  <p className="text-sm font-medium">Henüz oyun olayı kaydedilmedi.</p>
                </div>
              ) : (
                timelineEvents.map((event) => {
                  if (event.kind === 'number') {
                    return (
                      <div
                        key={event.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-green-600/80 text-white font-mono font-bold flex items-center justify-center">
                            {event.entry.number}
                          </span>
                          <span className="text-white/90 font-medium">
                            {event.entry.order}. Numara Çekildi
                          </span>
                        </div>
                        <span className="font-mono text-white/55">
                          {formatTimeTR(event.timestamp)}
                        </span>
                      </div>
                    );
                  }

                  if (event.kind === 'win') {
                    return (
                      <div
                        key={event.id}
                        className="px-3 py-2.5 rounded-xl bg-yellow-400/20 border border-yellow-300/40 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black text-yellow-300 flex items-center gap-1.5">
                            <TrophyIcon size={14} />
                            {event.record.type}
                          </span>
                          <span className="font-mono text-white/70">
                            {formatTimeTR(event.timestamp)}
                          </span>
                        </div>
                        <div className="text-white/90 font-semibold">
                          {event.record.winnerName || 'Kazanan kaydedildi'}
                          {event.record.cardNumber ? ` (Kart #${event.record.cardNumber})` : ''}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={event.id}
                      className="px-3 py-2.5 rounded-xl bg-pink-500/20 border border-pink-400/40 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-pink-200 flex items-center gap-1.5">
                          <GiftIcon size={14} />
                          {event.prize.order}. Sürpriz Ödül
                        </span>
                        <span className="font-mono text-white/70">
                          {formatTimeTR(event.timestamp)}
                        </span>
                      </div>
                      <div className="text-white/90 font-semibold">
                        Kazanan Kart: #{event.prize.cardNumber}
                        {event.prize.recipientName ? ` — ${event.prize.recipientName}` : ''}
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>

        {/* Organizer Export Footer */}
        <div className="p-3 border-t border-white/15 bg-black/25 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/65 flex items-center justify-between">
            <span>Organizatör Kayıt / Dışa Aktar</span>
            {copied && (
              <span className="text-green-300 flex items-center gap-1 normal-case">
                <CheckIcon size={12} /> Panoya kopyalandı
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              onClick={handleDownloadTxt}
              disabled={drawHistory.length === 0 && winRecords.length === 0 && prizeHistory.length === 0}
              className="bg-white/15 hover:bg-white/25 disabled:opacity-40 disabled:cursor-not-allowed text-white py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors"
              title="Resmi Çekiliş Raporunu (.txt) İndir"
            >
              <DownloadIcon size={15} />
              <span>TXT</span>
            </button>

            <button
              onClick={handleDownloadCsv}
              disabled={drawHistory.length === 0 && winRecords.length === 0 && prizeHistory.length === 0}
              className="bg-white/15 hover:bg-white/25 disabled:opacity-40 disabled:cursor-not-allowed text-white py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors"
              title="Excel / Tablo Formatında (.csv) İndir"
            >
              <FileTextIcon size={15} />
              <span>CSV</span>
            </button>

            <button
              onClick={handleCopyReport}
              disabled={drawHistory.length === 0 && winRecords.length === 0 && prizeHistory.length === 0}
              className="bg-white/15 hover:bg-white/25 disabled:opacity-40 disabled:cursor-not-allowed text-white py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors"
              title="Tüm Özeti Panoya Kopyala"
            >
              {copied ? <CheckIcon size={15} className="text-green-300" /> : <CopyIcon size={15} />}
              <span>{copied ? 'Tamam' : 'Kopyala'}</span>
            </button>

            <button
              onClick={handlePrintReport}
              disabled={drawHistory.length === 0 && winRecords.length === 0 && prizeHistory.length === 0}
              className="bg-yellow-400 hover:bg-yellow-300 disabled:opacity-40 disabled:cursor-not-allowed text-black py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors"
              title="Çekiliş Raporunu Yazdır / PDF Kaydet"
            >
              <PrinterIcon size={15} />
              <span>Yazdır</span>
            </button>
          </div>
        </div>
      </aside>

      <style>{`
        .custom-history-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-history-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.04);
        }
        .custom-history-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.22);
          border-radius: 9999px;
        }
      `}</style>
    </>
  );
};

export default DrawHistorySidebar;
