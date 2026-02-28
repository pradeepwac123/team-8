import { RotateCcw } from 'lucide-react';

interface GameHUDProps {
  position: number;
  total: number;
  isGameOver: boolean;
  onRestart: () => void;
  speed: number;
}

export const GameHUD = ({ position, total, isGameOver, onRestart, speed }: GameHUDProps) => {
  const speedValue = Math.max(0, Math.floor(speed));
  const speedPercent = Math.min((speedValue / 150) * 100, 100);

  return (
    <>
      {/* Position HUD */}
      <div className="absolute top-4 left-4 z-10 bg-card/70 backdrop-blur-md rounded-lg px-4 py-3 border border-border">
        <p className="text-muted-foreground text-xs uppercase tracking-widest">Position</p>
        <p className="text-3xl font-black text-primary">
          {position}
          <span className="text-lg text-muted-foreground">/{total}</span>
        </p>
      </div>

      {/* Speedometer */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-card/70 backdrop-blur-md rounded-lg px-5 py-3 border border-border min-w-[150px]">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground text-center">Speed</p>
        <p className="text-3xl font-black text-foreground tabular-nums text-center leading-none">
          {speedValue}
          <span className="text-xs ml-1 font-semibold text-muted-foreground">KM/H</span>
        </p>
        <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-100"
            style={{ width: `${speedPercent}%` }}
          />
        </div>
      </div>

      {/* Controls info */}
      <div className="absolute top-4 right-4 z-10 bg-card/70 backdrop-blur-md rounded-lg px-4 py-3 border border-border hidden md:block">
        <p className="text-muted-foreground text-xs">{'<- | ->'}</p>
      </div>

      {/* Game Over overlay */}
      {isGameOver && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm">
          <h1 className="text-6xl font-black text-destructive mb-2">WRECKED!</h1>
          <button
            onClick={onRestart}
            className="flex items-center gap-2 px-8 py-4 rounded-lg bg-primary text-primary-foreground font-bold uppercase"
          >
            <RotateCcw className="w-5 h-5" /> Race Again
          </button>
        </div>
      )}
    </>
  );
};
