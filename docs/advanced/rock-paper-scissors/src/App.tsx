import { useReducer, useState } from 'react';
import Board from './components/Board';
import { CHIP_STYLES } from './components/chipStyles';
import Controls from './components/Controls';
import Footer from './components/Footer';
import Header from './components/Header';
import Round from './components/Round';
import RulesDialog from './components/RulesDialog';
import { useRoundTimers } from './hooks/useRoundTimers';
import { gameReducer, initialState, pickHouseChoice, type GameState } from './lib/game';
import type { Choice, Mode } from './lib/rules';

const RESULT_SPOKEN = { win: 'You win', lose: 'You lose', draw: 'Draw' } as const;
const MODE_SPOKEN: Record<Mode, string> = {
  bonus: 'Bonus mode on: rock, paper, scissors, lizard, Spock.',
  original: 'Bonus mode off.',
};

/** What the live region says for the round: derived from the state, not stored. */
function roundMessage({ phase, player, house, outcome, mode, scores }: GameState): string {
  if (phase === 'waiting' && player) return `You picked ${CHIP_STYLES[player].label}. The house is picking…`;
  if (phase === 'revealed' && house) return `The house picked ${CHIP_STYLES[house].label}.`;
  if (phase === 'result' && outcome) return `${RESULT_SPOKEN[outcome]}. Score ${scores[mode]}.`;
  return '';
}

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  // Set by the Bonus switch; cleared on pick so it isn't announced again when the round ends
  const [modeMessage, setModeMessage] = useState('');
  // Once a round has been played, each new board takes focus (not on the first page load)
  const [focusBoard, setFocusBoard] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  useRoundTimers(state.phase, dispatch);

  // The impure part (Math.random) happens here, so the reducer stays pure and testable
  function handlePick(choice: Choice) {
    setModeMessage('');
    dispatch({ type: 'pick', player: choice, house: pickHouseChoice(state.mode, Math.random) });
  }

  function handlePlayAgain() {
    setFocusBoard(true);
    dispatch({ type: 'playAgain' });
  }

  function handleToggleMode() {
    const mode: Mode = state.mode === 'bonus' ? 'original' : 'bonus';
    setModeMessage(MODE_SPOKEN[mode]);
    dispatch({ type: 'setMode', mode });
  }

  const liveText = state.phase === 'pick' ? modeMessage : roundMessage(state);

  return (
    // max-w = the 1366px design canvas, so on desktop Bonus / Rules sit 32px from its edges as in the design
    <div className="mx-auto flex min-h-dvh max-w-[85.375rem] flex-col px-8 md:px-12 lg:px-8">
      <Header mode={state.mode} score={state.scores[state.mode]} />
      <main className="flex-1 py-12">
        <h2 className="sr-only">{state.phase === 'pick' ? 'Pick your move' : 'Round'}</h2>
        {state.phase === 'pick' || !state.player || !state.house ? (
          <Board mode={state.mode} onPick={handlePick} focusOnMount={focusBoard} />
        ) : (
          <Round
            phase={state.phase}
            player={state.player}
            house={state.house}
            outcome={state.outcome}
            onPlayAgain={handlePlayAgain}
          />
        )}
      </main>
      <Controls
        mode={state.mode}
        canSwitch={state.phase === 'pick'}
        onToggleMode={handleToggleMode}
        onOpenRules={() => setRulesOpen(true)}
      />
      <Footer />
      <RulesDialog open={rulesOpen} mode={state.mode} onClose={() => setRulesOpen(false)} />
      <p role="status" className="sr-only">
        {liveText}
      </p>
    </div>
  );
}
