import { useEffect, useRef } from 'react';
import bgPentagon from '../assets/images/bg-pentagon.svg';
import bgTriangle from '../assets/images/bg-triangle.svg';
import { CHOICES, type Choice, type Mode } from '../lib/rules';
import Chip from './Chip';
import { CHIP_SIZE } from './chipStyles';

interface BoardProps {
  mode: Mode;
  onPick: (choice: Choice) => void;
  /** Focus the first chip when the board mounts (after Play again, not on page load). */
  focusOnMount?: boolean;
}

// The list is the box between the chip centres (the shape's vertices); each chip is centred on its vertex.
// Positions are layout data, so they live here and not in the rules.
const POSITIONS: Record<Mode, Partial<Record<Choice, { left: string; top: string }>>> = {
  original: {
    paper: { left: '0%', top: '0%' },
    scissors: { left: '100%', top: '0%' },
    rock: { left: '50%', top: '100%' },
  },
  bonus: {
    scissors: { left: '50%', top: '0%' },
    paper: { left: '100%', top: '38.2%' },
    rock: { left: '81%', top: '100%' },
    lizard: { left: '19%', top: '100%' },
    spock: { left: '0%', top: '38.2%' },
  },
};

// The SVG's vertices sit inside its stroke margin, so the image is offset and scaled to put them on the <ul>'s corners.
// triangle.svg 313×278, vertices box x 13–300, y 8–262 · pentagon.svg 329×313, vertices box x 9.26–319.74, y 9.27–304.56
const SHAPE = {
  original: { src: bgTriangle, box: 'aspect-[287/254]', img: '-left-[4.53%] -top-[3.15%] w-[109.06%]' },
  bonus: { src: bgPentagon, box: 'aspect-[310.48/295.29]', img: '-left-[2.98%] -top-[3.14%] w-[105.96%]' },
} as const;

export default function Board({ mode, onPick, focusOnMount = false }: BoardProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const size = mode === 'original' ? 'board-3' : 'board-5';
  const shape = SHAPE[mode];

  // Mount only: a mode switch re-renders the board but must leave focus on the switch
  useEffect(() => {
    if (focusOnMount) listRef.current?.querySelector('button')?.focus();
    // eslint-disable-next-line react/exhaustive-deps -- intentionally on mount only
  }, []);

  return (
    // Padding of half a chip on each side keeps the chips inside the max width
    <div className={`mx-auto w-full max-w-[19.5rem] p-[calc(var(--chip)/2)] md:max-w-[29.75rem] ${CHIP_SIZE[size]}`}>
      <div className={`relative w-full ${shape.box}`}>
        <img src={shape.src} alt="" className={`absolute max-w-none ${shape.img}`} />
        <ul ref={listRef} className="absolute inset-0">
          {CHOICES[mode].map((choice) => (
            <li key={choice} className="absolute -translate-1/2" style={POSITIONS[mode][choice]}>
              <Chip choice={choice} size={size} onClick={() => onPick(choice)} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
