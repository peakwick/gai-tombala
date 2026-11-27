
import React from 'react';
import { useTombalaGame } from './hooks/useTombalaGame';
import CardGenerator from './components/CardGenerator';
import Header from './components/Header';
import CurrentNumberDisplay from './components/CurrentNumberDisplay';
import Board from './components/Board';
import DrawHistorySidebar from './components/DrawHistorySidebar';
import PrintableHistoryReport from './components/PrintableHistoryReport';
import FirstDrawModal from './components/modals/FirstDrawModal';
import PrizeModal from './components/modals/PrizeModal';
import ResetModal from './components/modals/ResetModal';
import SettingsModal from './components/modals/SettingsModal';
import WinnerSelectionModal from './components/modals/WinnerSelectionModal';
import Confetti from './components/Confetti';

export default function App() {
  const {
    state,
    actions,
  } = useTombalaGame();

  if (state.showCardGenerator) {
    return (
      <CardGenerator
        onBackToGame={() => actions.setShowCardGenerator(false)}
        customLogo={state.customLogo}
        selectedYear={state.selectedYear}
      />
    );
  }

  return (
    <>
      <div className="h-screen w-screen bg-gradient-to-br from-red-900 via-red-800 to-green-900 p-4 flex flex-col overflow-hidden font-sans print:hidden">
        {state.confettiTrigger > 0 && <Confetti key={state.confettiTrigger} />}
        <Header
          customLogo={state.customLogo}
          selectedYear={state.selectedYear}
          drawnNumbersCount={state.drawnNumbers.length}
          showHistoryPanel={state.showHistoryPanel}
          onToggleHistory={actions.toggleHistoryPanel}
          onReset={actions.resetGame}
          onShowSettings={() => actions.setShowSettingsModal(true)}
        />

        <main className="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
          <CurrentNumberDisplay
            currentNumber={state.currentNumber}
            isDrawing={state.isDrawing}
            isAnimating={state.isAnimating}
            drawnNumbers={state.drawnNumbers}
            isAutoDrawEnabled={state.isAutoDrawEnabled}
            soundEnabled={state.soundEnabled}
            numberDrawSound={state.numberDrawSound}
            onDraw={actions.drawNumber}
            onToggleAutoDraw={actions.toggleAutoDraw}
            onToggleSound={actions.toggleSound}
            onNumberDrawSoundChange={actions.setNumberDrawSound}
            firstCinkoClaimed={state.firstCinkoClaimed}
            secondCinkoClaimed={state.secondCinkoClaimed}
            tombalaClaimed={state.tombalaClaimed}
            onClaimFirstCinko={actions.claimFirstCinko}
            onClaimSecondCinko={actions.claimSecondCinko}
            onClaimTombala={actions.claimTombala}
            onOpenManualPrizeModal={actions.openManualPrizeModal}
            onOpenHistory={() => actions.setShowHistoryPanel(true)}
            totalCardsForPrize={state.totalCardsForPrize}
          />
          <Board
            drawnNumbers={state.drawnNumbers}
            currentNumber={state.currentNumber}
          />
          <DrawHistorySidebar
            isOpen={state.showHistoryPanel}
            onClose={() => actions.setShowHistoryPanel(false)}
            selectedYear={state.selectedYear}
            gameStartedAt={state.gameStartedAt}
            currentNumber={state.currentNumber}
            drawHistory={state.drawHistory}
            prizeHistory={state.prizeHistory}
            winRecords={state.winRecords}
            onUpdateWinRecord={actions.updateWinRecord}
            onUpdatePrizeRecord={actions.updatePrizeRecord}
          />
        </main>

        <FirstDrawModal
          isOpen={state.showFirstDrawModal}
          totalCards={state.totalCardsForPrize}
          maxPrizes={state.maxPrizeCount}
          onTotalCardsChange={actions.setTotalCardsForPrize}
          onMaxPrizesChange={actions.setMaxPrizeCount}
          onConfirm={actions.confirmPrizeSettings}
        />

        <ResetModal
          isOpen={state.showResetModal}
          onConfirm={actions.confirmReset}
          onCancel={() => actions.setShowResetModal(false)}
        />

        <WinnerSelectionModal 
          isOpen={!!state.activeWinType}
          type={state.activeWinType}
          onClose={actions.closeWinModal}
          onComplete={actions.completeWinProcess}
          playSound={actions.playSound}
          playSpinSound={actions.playSpinSound}
          winSound={state.winSound}
          onOpenManualPrizeModal={actions.openManualPrizeModal}
          totalCardsForPrize={state.totalCardsForPrize}
        />
        
        {/* 
          Moved PrizeModal below WinnerSelectionModal so it renders on top (due to stacking context) 
          if opened from within WinnerSelectionModal.
        */}
        <PrizeModal
          isOpen={state.showPrizeModal}
          isDrawing={state.isDrawingPrize}
          currentPrizeCard={state.currentPrizeCard}
          drawnPrizeCards={state.drawnPrizeCards}
          drawnPrizeCardsCount={state.drawnPrizeCards.length}
          maxPrizeCount={state.maxPrizeCount}
          onDraw={actions.drawPrizeCard}
          onResetCurrentPrize={actions.resetCurrentPrize}
          onClose={actions.closePrizeModal}
          allowConsecutiveDraws={state.tombalaClaimed || state.activeWinType === 'TOMBALA'}
        />

        <SettingsModal
          isOpen={state.showSettingsModal}
          onClose={() => actions.setShowSettingsModal(false)}
          onShowCardGenerator={() => actions.setShowCardGenerator(true)}
          customLogo={state.customLogo}
          selectedYear={state.selectedYear}
          autoDrawSpeed={state.autoDrawSpeed}
          drawAnimationSpeed={state.drawAnimationSpeed}
          onLogoUpload={actions.handleLogoUpload}
          onRemoveLogo={actions.removeLogo}
          onYearChange={actions.setSelectedYear}
          onAutoDrawSpeedChange={actions.setAutoDrawSpeed}
          onDrawAnimationSpeedChange={actions.setDrawAnimationSpeed}
          prizeDrawSound={state.prizeDrawSound}
          onPrizeDrawSoundChange={actions.setPrizeDrawSound}
          winSound={state.winSound}
          onWinSoundChange={actions.setWinSound}
        />
      </div>

      <PrintableHistoryReport
        customLogo={state.customLogo}
        selectedYear={state.selectedYear}
        gameStartedAt={state.gameStartedAt}
        drawHistory={state.drawHistory}
        prizeHistory={state.prizeHistory}
        winRecords={state.winRecords}
      />
    </>
  );
}
