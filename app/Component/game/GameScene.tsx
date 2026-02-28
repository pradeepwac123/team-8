
"use client"
import { useRef, useCallback, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Bike } from '@/app/Component/game/Bike';
import { Mountains } from '@/app/Component/game/Mountains';
import { Road, ROAD_WIDTH } from './Road';
import { GameHUD } from './GameHUD';
import { Buildings } from '@/app/Component/game/Building';

const DRIVE_SPEED = 0.8;
const PLAYER_MOVE_SPEED = 0.15;
const BOOST_ACCEL_PER_SECOND = 0.7;
const BOOST_DECAY_PER_SECOND = 0.45;
const MAX_SPEED_MULTIPLIER = 1.9;
const OPPONENT_COUNT = 10;
const OPPONENT_COLORS = ['#ff4444', '#4488ff', '#44ff88', '#ffcc00', '#ff66ff', '#00eeee', '#ffaa00', '#aa66ff', '#eeeeee', '#778899'];

// --- Helpers ---
function CameraRig({ playerX }: { playerX: number }) {
  const { camera } = useThree();
  useFrame(() => {
    camera.position.x += (playerX * 0.15 - camera.position.x) * 0.05;
    camera.position.y = 3.5;
    camera.position.z = -7;
    camera.lookAt(0, 1.5, 20);
  });
  return null;
}

function Sun() {
  return (
    <group position={[-100, 60, 300]}>
      <mesh>
        <sphereGeometry args={[15, 32, 32]} />
        <meshBasicMaterial color="#fffceb" />
      </mesh>
      <pointLight color="#fff0b3" intensity={5} distance={1000} />
    </group>
  );
}


function AlienSky() {
  return (
    <group>
      {/* The large purple moon (Top Left) */}
      <mesh position={[-60, 40, 200]}>
        <sphereGeometry args={[25, 32, 32]} />
        <meshStandardMaterial color="#4b3069" emissive="#2a1a3d" />
      </mesh>

      {/* The bright central star/flare (Center) */}
      <group position={[0, 10, 300]}>
        <mesh>
          <sphereGeometry args={[10, 32, 32]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <pointLight intensity={10} distance={1000} color="#80ffff" />
        {/* Horizontal Flare Line */}
        <mesh scale={[100, 0.2, 1]}>
          <planeGeometry />
          <meshBasicMaterial color="#aaffff" transparent opacity={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function FloatingRocks({ speed }: { speed: number }) {
  const rocks = useRef<THREE.Group>(null);
  
  // Move rocks toward the player to simulate travel
  useFrame((state, delta) => {
    if (rocks.current) {
      rocks.current.position.z -= speed * 0.5; // Rocks move slower for parallax
      if (rocks.current.position.z < -50) rocks.current.position.z = 150;
    }
  });

  return (
    <group ref={rocks}>
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh 
          key={i} 
          position={[(Math.random() - 0.5) * 40, 15 + Math.random() * 10, Math.random() * 100]}
          rotation={[Math.random(), Math.random(), 0]}
        >
          <dodecahedronGeometry args={[1 + Math.random() * 2, 0]} />
          <meshStandardMaterial color="#2d134d" flatShading />
        </mesh>
      ))}
    </group>
  );
}

// --- Main World ---
function GameWorld({
  onGameState,
  isStarted,
}: {
  onGameState: (state: { position: number; isGameOver: boolean; restart: () => void; speed: number }) => void;
  isStarted: boolean;
}) {
  const playerX = useRef(0);
  const playerTilt = useRef(0);
  const moveLeft = useRef(false);
  const moveRight = useRef(false);
  const spacePressed = useRef(false);
  const isGameOver = useRef(false);
  const spinOut = useRef(0);
  const speedMultiplier = useRef(1);

  // Audio Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const engineOscRef = useRef<OscillatorNode | null>(null);
  const engineGainRef = useRef<GainNode | null>(null);
  const musicNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const isEnginePlayingRef = useRef(false);
  const isMusicLoading = useRef(false);

  const [px, setPx] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [, setGameOver] = useState(false);

  const opponents = useRef<OpponentData[]>(
    Array.from({ length: OPPONENT_COUNT }, (_, i) => ({
      id: i,
      x: ((i % 3) - 1) * (ROAD_WIDTH / 3.5),
      z: 20 + Math.random() * 100,
      targetX: ((i % 3) - 1) * (ROAD_WIDTH / 3.5),
      speed: DRIVE_SPEED * (0.92 + Math.random() * 0.12),
      color: OPPONENT_COLORS[i],
      cooldown: Math.random() * 300,
    }))
  );

  const [opps, setOpps] = useState(opponents.current.map(o => ({ ...o })));

  // Setup and play looping music from /public/glb/song.mp3
  const setupMusic = async (ctx: AudioContext) => {
    if (musicNodeRef.current || isMusicLoading.current) return;
    isMusicLoading.current = true;

    try {
      const response = await fetch('/glb/song.mp3');
      if (!response.ok) throw new Error("Music file not found at /public/glb/song.mp3");

      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

      const musicSource = ctx.createBufferSource();
      const musicGain = ctx.createGain();

      musicSource.buffer = audioBuffer;
      musicSource.loop = true;
      musicGain.gain.value = 0.2; // Adjusted volume

      musicSource.connect(musicGain);
      musicGain.connect(ctx.destination);
      musicSource.start();

      musicNodeRef.current = musicSource;
      musicGainRef.current = musicGain;
    } catch (e) {
      console.error("Audio Error:", e);
    } finally {
      isMusicLoading.current = false;
    }
  };

  const ensureAudio = useCallback(async () => {
    if (!audioCtxRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();

      // Engine Sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 95;
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      audioCtxRef.current = ctx;
      engineOscRef.current = osc;
      engineGainRef.current = gain;

      await setupMusic(ctx);
    }
    return audioCtxRef.current;
  }, []);

  const restart = useCallback(() => {
    isGameOver.current = false;
    setGameOver(false);
    spinOut.current = 0;
    speedMultiplier.current = 1;
    playerX.current = 0;

    if (musicGainRef.current && audioCtxRef.current) {
      musicGainRef.current.gain.setTargetAtTime(0.2, audioCtxRef.current.currentTime, 0.2);
    }

    opponents.current = Array.from({ length: OPPONENT_COUNT }, (_, i) => ({
      id: i,
      x: ((i % 3) - 1) * (ROAD_WIDTH / 3.5),
      z: 20 + Math.random() * 100,
      targetX: ((i % 3) - 1) * (ROAD_WIDTH / 3.5),
      speed: DRIVE_SPEED * (0.92 + Math.random() * 0.12),
      color: OPPONENT_COLORS[i],
      cooldown: Math.random() * 300,
    }));
  }, []);

  const setEnginePlaying = useCallback((playing: boolean) => {
    if (!audioCtxRef.current || !engineGainRef.current || !engineOscRef.current) return;
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') void ctx.resume();

    const t = ctx.currentTime;
    engineGainRef.current.gain.cancelScheduledValues(t);
    engineGainRef.current.gain.setTargetAtTime(playing ? 0.05 : 0, t, 0.04);
    engineOscRef.current.frequency.setTargetAtTime(playing ? 125 : 95, t, 0.06);
    isEnginePlayingRef.current = playing;
  }, []);

  // Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' ) moveLeft.current = true;
      if (e.key === 'ArrowLeft' ) moveRight.current = true;
      if (e.key === ' ') { e.preventDefault(); spacePressed.current = true; }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') moveLeft.current = false;
      if (e.key === 'ArrowLeft') moveRight.current = false;
      if (e.key === ' ') { e.preventDefault(); spacePressed.current = false; }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    (window as any).__bikeGameControls = {
      setLeft: (v: boolean) => { moveLeft.current = v; },
      setRight: (v: boolean) => { moveRight.current = v; },
      setBoost: (v: boolean) => { spacePressed.current = v; },
    };

    const unlockAudio = () => {
      ensureAudio().then(ctx => {
        if (ctx && ctx.state === 'suspended') void ctx.resume();
      });
    };

    window.addEventListener('pointerdown', unlockAudio, { passive: true });

    return () => {
      delete (window as any).__bikeGameControls;
      window.removeEventListener('pointerdown', unlockAudio);
      if (engineOscRef.current) engineOscRef.current.stop();
      if (musicNodeRef.current) musicNodeRef.current.stop();
      if (audioCtxRef.current) void audioCtxRef.current.close();
    };
  }, [ensureAudio]);

  useFrame((_, delta) => {
    const shouldPlayEngine = isStarted && !isGameOver.current && spinOut.current <= 0 && (moveLeft.current || moveRight.current);
    if (shouldPlayEngine !== isEnginePlayingRef.current) {
      setEnginePlaying(shouldPlayEngine);
    }

    if (!isStarted) return;
    if (isGameOver.current) return;

    if (spacePressed.current) {
      speedMultiplier.current = Math.min(
        MAX_SPEED_MULTIPLIER,
        speedMultiplier.current + BOOST_ACCEL_PER_SECOND * delta
      );
    } else {
      speedMultiplier.current = Math.max(
        1,
        speedMultiplier.current - BOOST_DECAY_PER_SECOND * delta
      );
    }

    const maxBounds = ROAD_WIDTH / 2 - 1;
    const baseSpeed = DRIVE_SPEED * speedMultiplier.current;
    const currentSpeed = spinOut.current > 0 ? baseSpeed * 0.2 : baseSpeed;

    // Movement logic
    if (spinOut.current > 0) {
      spinOut.current -= 0.15;
      if (spinOut.current < 0) spinOut.current = 0;
    } else {
      let t = 0;
      if (moveLeft.current && playerX.current > -maxBounds) {
        playerX.current -= PLAYER_MOVE_SPEED;
        t = 0.25;
      }
      if (moveRight.current && playerX.current < maxBounds) {
        playerX.current += PLAYER_MOVE_SPEED;
        t = -0.25;
      }
      playerX.current = Math.max(-maxBounds, Math.min(maxBounds, playerX.current));
      playerTilt.current = t;
    }

    // Collision & Logic
    let inFront = 0;
    const playerBB = new THREE.Box3(
      new THREE.Vector3(playerX.current - 0.4, 0, -1),
      new THREE.Vector3(playerX.current + 0.4, 1.5, 1)
    );

    opponents.current.forEach(opp => {
      opp.z -= (currentSpeed - opp.speed);
      opp.cooldown--;
      if (opp.cooldown <= 0) {
        opp.targetX = (Math.floor(Math.random() * 3) - 1) * (ROAD_WIDTH / 3.5);
        opp.cooldown = 200 + Math.random() * 300;
      }
      opp.x += (opp.targetX - opp.x) * 0.03;

      if (opp.z < -30) {
        opp.z += 200;
        opp.x = ((opp.id % 3) - 1) * (ROAD_WIDTH / 3.5);
      }
      if (opp.z > 0) inFront++;

      const oppBB = new THREE.Box3(
        new THREE.Vector3(opp.x - 0.4, 0, opp.z - 1),
        new THREE.Vector3(opp.x + 0.4, 1.5, opp.z + 1)
      );

      if (playerBB.intersectsBox(oppBB) && spinOut.current <= 0) {
        isGameOver.current = true;
        setGameOver(true);
        setEnginePlaying(false);
        if (musicGainRef.current && audioCtxRef.current) {
          musicGainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.5);
        }
      }
    });

    setPx(playerX.current);
    setTilt(playerTilt.current);
    setOpps(opponents.current.map(o => ({ ...o })));
    onGameState({ position: inFront + 1, isGameOver: isGameOver.current, restart, speed: currentSpeed * 100 });
  });

  return (
    <>
      <CameraRig playerX={px} />
      <color attach="background" args={['#a2d9ff']} />
      <ambientLight intensity={0.7} color="#ffffff" />
      <directionalLight position={[50, 100, 50]} intensity={2.2} castShadow />
      <hemisphereLight args={['#ffffff', '#4d2926', 0.6]} />
      <fog attach="fog" args={['#d0e7ff', 40, 220]} />
      <Sun />
      <AlienSky />
      {/* <Mountains /> */}
      <Buildings/>
      <Road speed={DRIVE_SPEED} />
      <Bike position={[px, 0, 0]} color="#ff3311" isPlayer tilt={tilt} />
      {opps.map(opp => (
        <Bike key={opp.id} position={[opp.x, 0, opp.z]} color={opp.color} />
      ))}
    </>
  );
}

// --- Scene Wrapper ---
export const GameScene = () => {
  const [isStarted, setIsStarted] = useState(false);
  const [gameState, setGameState] = useState({ position: 11, isGameOver: false, restart: () => { }, speed: 0 });

  const handleStart = () => {
    setGameState({ position: 11, isGameOver: false, restart: () => { }, speed: 0 });
    setIsStarted(true);
  };

  return (
    <div className="w-screen h-screen relative" style={{ background: '#a2d9ff' }}>
      <Canvas shadows camera={{ fov: 75, near: 0.1, far: 500 }}>
        <GameWorld onGameState={setGameState} isStarted={isStarted} />
      </Canvas>

      {!isStarted && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black">
          <div className="rounded-xl border border-white/20 bg-white  px-8 py-7 text-center">
            <h2 className="text-3xl font-black tracking-wide text-black mb-4">Hue Riders</h2>
            <button
              onClick={handleStart}
              className="rounded-md bg-primary px-8 py-3 text-sm font-bold uppercase tracking-wider text-primary-foreground"
            >
              Start Race
            </button>
          </div>
        </div>
      )}

      {isStarted && (
        <GameHUD
          position={gameState.position}
          total={OPPONENT_COUNT + 1}
          isGameOver={gameState.isGameOver}
          onRestart={gameState.restart}
          speed={gameState.speed}
        />
      )}
    </div>
  );
};

interface OpponentData {
  id: number;
  x: number;
  z: number;
  targetX: number;
  speed: number;
  color: string;
  cooldown: number;
}
