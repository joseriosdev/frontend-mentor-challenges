import { useReducer } from 'react';
import Board from './components/Board';
import Controls from './components/Controls';
import Footer from './components/Footer';
import Header from './components/Header';
import { gameReducer, initialState } from './lib/game';

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  return (
    // max-w = the 1366px design canvas, so on desktop Bonus / Rules sit 32px from its edges as in the design
    <div className="mx-auto flex min-h-dvh max-w-[85.375rem] flex-col px-8 md:px-12 lg:px-8">
      <Header mode={state.mode} score={state.scores[state.mode]} />
      <main className="flex-1 py-12">
        <h2 className="sr-only">{state.phase === 'pick' ? 'Pick your move' : 'Round'}</h2>
        {/* The round flow (pick → result) is wired in the next step */}
        <Board mode={state.mode} onPick={() => {}} />
      </main>
      <Controls
        mode={state.mode}
        canSwitch={state.phase === 'pick'}
        onToggleMode={() => dispatch({ type: 'setMode', mode: state.mode === 'bonus' ? 'original' : 'bonus' })}
        onOpenRules={() => {}}
      />
      <Footer />
    </div>
  );
}
