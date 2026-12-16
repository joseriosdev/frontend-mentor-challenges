import { useReducer } from 'react';
import Footer from './components/Footer';
import Header from './components/Header';
import { gameReducer, initialState } from './lib/game';

export default function App() {
  const [state] = useReducer(gameReducer, initialState);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[75rem] flex-col px-8 md:px-12">
      <Header mode={state.mode} score={state.scores[state.mode]} />
      <main className="flex-1 py-12">
        <h2 className="sr-only">{state.phase === 'pick' ? 'Pick your move' : 'Round'}</h2>
      </main>
      <Footer />
    </div>
  );
}
