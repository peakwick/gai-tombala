
import { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import { useSoundManager, DrawSoundName, WinSoundName } from './useSoundManager';
import {
    WinType,
    DrawAnimationSpeed,
    DrawNumberEntry,
    PrizeCardEntry,
    WinRecord,
    WinCompletionPayload,
} from '../types';

const GAME_STATE_KEY = 'tombalaGameState';
const SETTINGS_KEY = 'tombalaSettings';

// Helper to safely load from localStorage
const loadFromStorage = <T>(key: string, defaultValue: T): T => {
    try {
        const item = window.localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
        console.warn(`Error reading localStorage key "${key}":`, error);
        return defaultValue;
    }
};

// Default values for state
const defaultGameState = {
    drawnNumbers: [] as number[],
    drawnPrizeCards: [] as number[],
    drawHistory: [] as DrawNumberEntry[],
    prizeHistory: [] as PrizeCardEntry[],
    winRecords: [] as WinRecord[],
    gameStartedAt: null as string | null,
    prizeSettingsConfirmed: false,
    totalCardsForPrize: 0,
    maxPrizeCount: 5,
    firstCinkoClaimed: false,
    secondCinkoClaimed: false,
    tombalaClaimed: false,
};

const defaultSettings = {
    soundEnabled: true,
    customLogo: null,
    selectedYear: new Date().getFullYear() + 1,
    autoDrawSpeed: 5000,
    drawAnimationSpeed: 'normal' as DrawAnimationSpeed,
    numberDrawSound: 'draw_retro',
    prizeDrawSound: 'draw_retro',
    winSound: 'win_musical',
};

const normalizeAutoDrawSpeed = (speed: number): number => {
    if (speed === 10000) return 8000;
    if (speed === 7000) return 5000;
    if (speed === 4000) return 2000;
    if (speed === 8000 || speed === 5000 || speed === 2000) return speed;
    return 5000;
};


// --- Main Hook ---
export const useTombalaGame = () => {
    // Load initial states from storage or use defaults
    const rawInitialGameState = loadFromStorage(GAME_STATE_KEY, defaultGameState);
    const initialGameState = { ...defaultGameState, ...rawInitialGameState };
    const rawInitialSettings = loadFromStorage(SETTINGS_KEY, defaultSettings);
    const initialSettings = {
        ...defaultSettings,
        ...rawInitialSettings,
        autoDrawSpeed: normalizeAutoDrawSpeed(rawInitialSettings.autoDrawSpeed),
    };

    // Backfill history arrays if loaded from older saved state
    const hydratedDrawHistory: DrawNumberEntry[] =
        Array.isArray(initialGameState.drawHistory) && initialGameState.drawHistory.length === initialGameState.drawnNumbers.length
            ? initialGameState.drawHistory
            : initialGameState.drawnNumbers.map((num: number, idx: number) => ({
                order: idx + 1,
                number: num,
                timestamp: initialGameState.gameStartedAt || new Date().toISOString(),
            }));

    const hydratedPrizeHistory: PrizeCardEntry[] =
        Array.isArray(initialGameState.prizeHistory) && initialGameState.prizeHistory.length === initialGameState.drawnPrizeCards.length
            ? initialGameState.prizeHistory
            : initialGameState.drawnPrizeCards.map((cardNumber: number, idx: number) => ({
                order: idx + 1,
                cardNumber,
                atDrawOrder: initialGameState.drawnNumbers.length,
                timestamp: initialGameState.gameStartedAt || new Date().toISOString(),
            }));

    // --- Game State (Persisted) ---
    const [drawnNumbers, setDrawnNumbers] = useState<number[]>(initialGameState.drawnNumbers);
    const [drawnPrizeCards, setDrawnPrizeCards] = useState<number[]>(initialGameState.drawnPrizeCards);
    const [drawHistory, setDrawHistory] = useState<DrawNumberEntry[]>(hydratedDrawHistory);
    const [prizeHistory, setPrizeHistory] = useState<PrizeCardEntry[]>(hydratedPrizeHistory);
    const [winRecords, setWinRecords] = useState<WinRecord[]>(Array.isArray(initialGameState.winRecords) ? initialGameState.winRecords : []);
    const [gameStartedAt, setGameStartedAt] = useState<string | null>(initialGameState.gameStartedAt ?? null);
    const [prizeSettingsConfirmed, setPrizeSettingsConfirmed] = useState<boolean>(initialGameState.prizeSettingsConfirmed);
    const [totalCardsForPrize, setTotalCardsForPrize] = useState<number>(initialGameState.totalCardsForPrize);
    const [maxPrizeCount, setMaxPrizeCount] = useState<number>(initialGameState.maxPrizeCount);
    const [firstCinkoClaimed, setFirstCinkoClaimed] = useState<boolean>(initialGameState.firstCinkoClaimed);
    const [secondCinkoClaimed, setSecondCinkoClaimed] = useState<boolean>(initialGameState.secondCinkoClaimed);
    const [tombalaClaimed, setTombalaClaimed] = useState<boolean>(initialGameState.tombalaClaimed);
    
    // --- Settings State (Persisted) ---
    const [soundEnabled, setSoundEnabled] = useState<boolean>(initialSettings.soundEnabled);
    const [customLogo, setCustomLogo] = useState<string | null>(initialSettings.customLogo);
    const [selectedYear, setSelectedYear] = useState<number>(initialSettings.selectedYear);
    const [autoDrawSpeed, setAutoDrawSpeed] = useState<number>(initialSettings.autoDrawSpeed);
    const [drawAnimationSpeed, setDrawAnimationSpeed] = useState<DrawAnimationSpeed>(
        (initialSettings.drawAnimationSpeed as DrawAnimationSpeed) || 'normal'
    );
    const [numberDrawSound, setNumberDrawSound] = useState<DrawSoundName>(initialSettings.numberDrawSound as DrawSoundName);
    const [prizeDrawSound, setPrizeDrawSound] = useState<DrawSoundName>(initialSettings.prizeDrawSound as DrawSoundName);
    const [winSound, setWinSound] = useState<WinSoundName>(initialSettings.winSound as WinSoundName);

    // --- Transient (Non-persisted) State ---
    const [currentNumber, setCurrentNumber] = useState<number | null>(
        initialGameState.drawnNumbers.length > 0
            ? initialGameState.drawnNumbers[initialGameState.drawnNumbers.length - 1]
            : null
    );
    const [isDrawing, setIsDrawing] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);
    const [currentPrizeCard, setCurrentPrizeCard] = useState<number | null>(null);
    const [isDrawingPrize, setIsDrawingPrize] = useState(false);
    const [prizeFlowActive, setPrizeFlowActive] = useState(false);
    const [isAutoDrawEnabled, setIsAutoDrawEnabled] = useState(false);
    const [showCardGenerator, setShowCardGenerator] = useState(false);
    const [showPrizeModal, setShowPrizeModal] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);
    const [showFirstDrawModal, setShowFirstDrawModal] = useState(false);
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [showHistoryPanel, setShowHistoryPanel] = useState(false);
    const [confettiTrigger, setConfettiTrigger] = useState(0);
    const [activeWinType, setActiveWinType] = useState<WinType | null>(null);

    const { playSound, playSpinSound } = useSoundManager(soundEnabled);
    const allNumbers = Array.from({ length: 90 }, (_, i) => i + 1);
    const autoDrawTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hasDrawnInAutoSessionRef = useRef<boolean>(false);

    // --- State Persistence Effects ---
    useEffect(() => {
        const gameState = {
            drawnNumbers,
            drawnPrizeCards,
            drawHistory,
            prizeHistory,
            winRecords,
            gameStartedAt,
            prizeSettingsConfirmed,
            totalCardsForPrize,
            maxPrizeCount,
            firstCinkoClaimed,
            secondCinkoClaimed,
            tombalaClaimed,
        };
        window.localStorage.setItem(GAME_STATE_KEY, JSON.stringify(gameState));
    }, [
        drawnNumbers,
        drawnPrizeCards,
        drawHistory,
        prizeHistory,
        winRecords,
        gameStartedAt,
        prizeSettingsConfirmed,
        totalCardsForPrize,
        maxPrizeCount,
        firstCinkoClaimed,
        secondCinkoClaimed,
        tombalaClaimed,
    ]);

    useEffect(() => {
        const settings = {
            soundEnabled,
            customLogo,
            selectedYear,
            autoDrawSpeed,
            drawAnimationSpeed,
            numberDrawSound,
            prizeDrawSound,
            winSound,
        };
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }, [
        soundEnabled,
        customLogo,
        selectedYear,
        autoDrawSpeed,
        drawAnimationSpeed,
        numberDrawSound,
        prizeDrawSound,
        winSound,
    ]);


    const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setCustomLogo(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const removeLogo = () => setCustomLogo(null);
    
    const toggleSound = () => setSoundEnabled(prev => !prev);
    
    const resetGame = () => setShowResetModal(true);

    const confirmReset = () => {
        window.localStorage.removeItem(GAME_STATE_KEY);

        // Reset game state to defaults
        setDrawnNumbers(defaultGameState.drawnNumbers);
        setDrawnPrizeCards(defaultGameState.drawnPrizeCards);
        setDrawHistory(defaultGameState.drawHistory);
        setPrizeHistory(defaultGameState.prizeHistory);
        setWinRecords(defaultGameState.winRecords);
        setGameStartedAt(defaultGameState.gameStartedAt);
        setPrizeSettingsConfirmed(defaultGameState.prizeSettingsConfirmed);
        setTotalCardsForPrize(defaultGameState.totalCardsForPrize);
        setMaxPrizeCount(defaultGameState.maxPrizeCount);
        setFirstCinkoClaimed(defaultGameState.firstCinkoClaimed);
        setSecondCinkoClaimed(defaultGameState.secondCinkoClaimed);
        setTombalaClaimed(defaultGameState.tombalaClaimed);
        
        // Reset transient UI/flow state
        setCurrentNumber(null);
        setIsDrawing(false);
        setIsAnimating(false);
        setCurrentPrizeCard(null);
        setIsDrawingPrize(false);
        setShowResetModal(false);
        setPrizeFlowActive(false);
        setIsAutoDrawEnabled(false);
        setActiveWinType(null);
        hasDrawnInAutoSessionRef.current = false;
    };

    const performDraw = useCallback(() => {
        setIsDrawing(true);
        setIsAnimating(true);

        const speedConfig: Record<DrawAnimationSpeed, { steps: number; intervalMs: number; cooldownMs: number }> = {
            fast: { steps: 16, intervalMs: 50, cooldownMs: 400 },
            normal: { steps: 40, intervalMs: 50, cooldownMs: 700 },
            slow: { steps: 70, intervalMs: 50, cooldownMs: 900 },
        };
        const { steps: animationSteps, intervalMs: animationIntervalMs, cooldownMs } =
            speedConfig[drawAnimationSpeed] || speedConfig.normal;
        const animationDurationSec = (animationSteps * animationIntervalMs) / 1000;

        playSpinSound(numberDrawSound, animationDurationSec);
        
        let counter = 0;
        const animationInterval = setInterval(() => {
            const remainingNumbers = allNumbers.filter((n) => !drawnNumbers.includes(n));
            const randomNum = remainingNumbers[Math.floor(Math.random() * remainingNumbers.length)];
            setCurrentNumber(randomNum);
            counter++;

            if (counter >= animationSteps) {
                clearInterval(animationInterval);

                const finalNumber = remainingNumbers[Math.floor(Math.random() * remainingNumbers.length)];
                const nowIso = new Date().toISOString();
                setCurrentNumber(finalNumber);
                
                setGameStartedAt(prev => prev ?? nowIso);
                setDrawnNumbers(prev => [...prev, finalNumber]);
                setDrawHistory(prev => [
                    ...prev,
                    {
                        order: prev.length + 1,
                        number: finalNumber,
                        timestamp: nowIso,
                    },
                ]);
                
                playSound(numberDrawSound);

                setTimeout(() => {
                    setIsDrawing(false);
                    setIsAnimating(false);
                }, cooldownMs);
            }
        }, animationIntervalMs);
    }, [allNumbers, drawnNumbers, playSound, playSpinSound, numberDrawSound, drawAnimationSpeed]);

    const closePrizeModal = () => {
        setShowPrizeModal(false);
        setCurrentPrizeCard(null);
    };

    const drawNumber = useCallback(() => {
        if (isDrawing || drawnNumbers.length >= 90) return;

        if (prizeFlowActive) {
            setPrizeFlowActive(false);
            performDraw();
            return;
        }

        if (drawnNumbers.length === 0 && !prizeSettingsConfirmed) {
            setShowFirstDrawModal(true);
            return;
        }
        
        // --- SURPRISE PRIZE ALGORITHM ---
        const prizesRemaining = maxPrizeCount - drawnPrizeCards.length;
        const currentDrawnCount = drawnNumbers.length;
        const TARGET_END_COUNT = 60; // Finish prizes before this number count
        const START_CHECK_COUNT = 5; // Don't give prizes in the very beginning

        if (
            totalCardsForPrize > 0 && 
            prizesRemaining > 0 && 
            currentDrawnCount > START_CHECK_COUNT && 
            currentDrawnCount < TARGET_END_COUNT
        ) {
            const numbersRemainingUntilTarget = TARGET_END_COUNT - currentDrawnCount;
            
            // Probability P = Remaining Prizes / Remaining Slots
            // This ensures that if prizesRemaining == numbersRemainingUntilTarget, probability is 1.
            const prizeProbability = prizesRemaining / numbersRemainingUntilTarget;
            
            if (Math.random() < prizeProbability) {
                setPrizeFlowActive(true);
                setShowPrizeModal(true);
                return;
            }
        }
        
        performDraw();
    }, [isDrawing, drawnNumbers, prizeFlowActive, prizeSettingsConfirmed, maxPrizeCount, totalCardsForPrize, performDraw, drawnPrizeCards.length]);
    
    const drawNumberRef = useRef(drawNumber);
    useEffect(() => {
        drawNumberRef.current = drawNumber;
    }, [drawNumber]);
    
    useEffect(() => {
        if (autoDrawTimeoutRef.current) {
            clearTimeout(autoDrawTimeoutRef.current);
            autoDrawTimeoutRef.current = null;
        }

        if (!isAutoDrawEnabled) {
            hasDrawnInAutoSessionRef.current = false;
            return;
        }

        const canAutoDraw = isAutoDrawEnabled && !isDrawing && drawnNumbers.length < 90 && !showPrizeModal && !showFirstDrawModal && !showResetModal && !showSettingsModal && !activeWinType;

        if (canAutoDraw) {
            const delay = hasDrawnInAutoSessionRef.current ? autoDrawSpeed : 350;

            autoDrawTimeoutRef.current = setTimeout(() => {
                hasDrawnInAutoSessionRef.current = true;
                drawNumberRef.current();
            }, delay);
        }

        return () => {
            if (autoDrawTimeoutRef.current) {
                clearTimeout(autoDrawTimeoutRef.current);
                autoDrawTimeoutRef.current = null;
            }
        };
    }, [isAutoDrawEnabled, isDrawing, drawnNumbers.length, showPrizeModal, showFirstDrawModal, showResetModal, showSettingsModal, activeWinType, autoDrawSpeed]);

    // Spacebar shortcut to draw a number when no modal/overlay is blocking
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code !== 'Space' || e.repeat) return;
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            const target = e.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.tagName === 'SELECT' ||
                    target.tagName === 'BUTTON' ||
                    target.tagName === 'A' ||
                    target.isContentEditable)
            ) {
                return;
            }

            const isBlocked =
                showCardGenerator ||
                showPrizeModal ||
                showFirstDrawModal ||
                showResetModal ||
                showSettingsModal ||
                !!activeWinType ||
                isDrawing ||
                isAutoDrawEnabled ||
                drawnNumbers.length >= 90;

            if (isBlocked) return;

            e.preventDefault();
            drawNumberRef.current();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        showCardGenerator,
        showPrizeModal,
        showFirstDrawModal,
        showResetModal,
        showSettingsModal,
        activeWinType,
        isDrawing,
        isAutoDrawEnabled,
        drawnNumbers.length,
    ]);


    const confirmPrizeSettings = (enablePrizes: boolean) => {
        setPrizeSettingsConfirmed(true);
        setShowFirstDrawModal(false);
        if (!enablePrizes) {
            setTotalCardsForPrize(0);
            setMaxPrizeCount(0);
        }
        setTimeout(() => {
            if (drawnNumbers.length === 0) {
                performDraw();
            }
        }, 100);
    };

    const drawPrizeCard = () => {
        setIsDrawingPrize(true);
        
        playSpinSound(prizeDrawSound, 1.5);

        let counter = 0;
        const animationInterval = setInterval(() => {
            const availableCards = Array.from({ length: totalCardsForPrize }, (_, i) => i + 1).filter(n => !drawnPrizeCards.includes(n));
            if (availableCards.length === 0) {
                clearInterval(animationInterval);
                setIsDrawingPrize(false);
                // Optionally handle no cards left
                return;
            }
            const randomCard = availableCards[Math.floor(Math.random() * availableCards.length)];
            setCurrentPrizeCard(randomCard);
            counter++;

            if (counter >= 30) {
                clearInterval(animationInterval);
                const finalCard = availableCards[Math.floor(Math.random() * availableCards.length)];
                const nowIso = new Date().toISOString();
                setCurrentPrizeCard(finalCard);
                setDrawnPrizeCards(prev => [...prev, finalCard]);
                setPrizeHistory(prev => [
                    ...prev,
                    {
                        order: prev.length + 1,
                        cardNumber: finalCard,
                        atDrawOrder: drawnNumbers.length,
                        timestamp: nowIso,
                    },
                ]);
                playSound(prizeDrawSound);
                setTimeout(() => setIsDrawingPrize(false), 1000);
            }
        }, 50);
    };

    const resetCurrentPrize = () => {
        setCurrentPrizeCard(null);
    };

    const openManualPrizeModal = () => {
        setShowPrizeModal(true);
    };

    const toggleAutoDraw = () => setIsAutoDrawEnabled(prev => !prev);
    const toggleHistoryPanel = () => setShowHistoryPanel(prev => !prev);
    
    const claimFirstCinko = () => {
        if (!firstCinkoClaimed) {
            setActiveWinType('1. ÇİNKO');
        }
    };

    const claimSecondCinko = () => {
        if (!secondCinkoClaimed) {
            setActiveWinType('2. ÇİNKO');
        }
    };

    const claimTombala = () => {
        if (!tombalaClaimed) {
             setActiveWinType('TOMBALA');
        }
    };

    const closeWinModal = () => {
        setActiveWinType(null);
    }
    
    const completeWinProcess = (details?: WinCompletionPayload) => {
        if (!activeWinType) return;
        const nowIso = new Date().toISOString();

        setWinRecords(prev => [
            ...prev,
            {
                id: `${activeWinType}-${Date.now()}`,
                type: activeWinType,
                winnerName: details?.winnerName?.trim() || undefined,
                cardNumber: details?.cardNumber?.trim() || undefined,
                participants: details?.participants,
                atDrawOrder: drawnNumbers.length,
                timestamp: nowIso,
            },
        ]);

        if (activeWinType === '1. ÇİNKO') {
            setFirstCinkoClaimed(true);
            setConfettiTrigger(c => c + 1);
        } else if (activeWinType === '2. ÇİNKO') {
            setSecondCinkoClaimed(true);
            setConfettiTrigger(c => c + 1);
        } else if (activeWinType === 'TOMBALA') {
            setTombalaClaimed(true);
            setConfettiTrigger(c => c + 1);
        }
        setActiveWinType(null);
    };

    const updateWinRecord = (id: string, updates: { winnerName?: string; cardNumber?: string }) => {
        setWinRecords(prev =>
            prev.map(rec =>
                rec.id === id
                    ? {
                        ...rec,
                        winnerName: updates.winnerName !== undefined ? updates.winnerName.trim() || undefined : rec.winnerName,
                        cardNumber: updates.cardNumber !== undefined ? updates.cardNumber.trim() || undefined : rec.cardNumber,
                    }
                    : rec
            )
        );
    };

    const updatePrizeRecord = (order: number, recipientName: string) => {
        setPrizeHistory(prev =>
            prev.map(entry =>
                entry.order === order
                    ? { ...entry, recipientName: recipientName.trim() || undefined }
                    : entry
            )
        );
    };


    return {
        state: {
            drawnNumbers,
            drawHistory,
            prizeHistory,
            winRecords,
            gameStartedAt,
            currentNumber,
            isDrawing,
            isAnimating,
            soundEnabled,
            showCardGenerator,
            totalCardsForPrize,
            maxPrizeCount,
            drawnPrizeCards,
            currentPrizeCard,
            showPrizeModal,
            isDrawingPrize,
            showResetModal,
            showFirstDrawModal,
            prizeSettingsConfirmed,
            customLogo,
            selectedYear,
            isAutoDrawEnabled,
            autoDrawSpeed,
            drawAnimationSpeed,
            firstCinkoClaimed,
            secondCinkoClaimed,
            tombalaClaimed,
            confettiTrigger,
            numberDrawSound,
            prizeDrawSound,
            winSound,
            showSettingsModal,
            showHistoryPanel,
            activeWinType,
        },
        actions: {
            drawNumber,
            resetGame,
            confirmReset,
            toggleSound,
            setShowCardGenerator,
            handleLogoUpload,
            removeLogo,
            setSelectedYear,
            confirmPrizeSettings,
            setTotalCardsForPrize,
            setMaxPrizeCount,
            drawPrizeCard,
            resetCurrentPrize,
            openManualPrizeModal,
            setShowPrizeModal,
            setCurrentPrizeCard,
            setShowResetModal,
            closePrizeModal,
            toggleAutoDraw,
            setAutoDrawSpeed,
            setDrawAnimationSpeed,
            claimFirstCinko,
            claimSecondCinko,
            claimTombala,
            closeWinModal,
            completeWinProcess,
            updateWinRecord,
            updatePrizeRecord,
            setNumberDrawSound: (sound) => setNumberDrawSound(sound as DrawSoundName),
            setPrizeDrawSound: (sound) => setPrizeDrawSound(sound as DrawSoundName),
            setWinSound: (sound) => setWinSound(sound as WinSoundName),
            setShowSettingsModal,
            setShowHistoryPanel,
            toggleHistoryPanel,
            playSound,
            playSpinSound
        },
    };
};
