import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useStore } from "@/store/useStore";
import {
  Play,
  Pause,
  Square,
  Check,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Flame,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Entrenar() {
  const navigate = useNavigate();
  const { activeWorkout, setActiveWorkout } = useStore();
  const [isActive, setIsActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentExerciseIdx, setCurrentExerciseIdx] = useState(0);
  const [setsData, setSetsData] = useState<Record<string, any>>({});
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restSeconds, setRestSeconds] = useState(60);
  const [restTarget, setRestTarget] = useState(60);
  const [showComplete, setShowComplete] = useState(false);
  const [workoutResult, setWorkoutResult] = useState<any>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const restIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { data: routine } = trpc.routine.getActive.useQuery();
  const startWorkout = trpc.workout.start.useMutation();
  const logSet = trpc.workout.logSet.useMutation();
  const completeWorkout = trpc.workout.complete.useMutation();

  const exercises = routine?.days?.[0]?.exercises || [];
  const currentExercise = exercises[currentExerciseIdx];

  // Timer
  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive]);

  // Rest timer
  useEffect(() => {
    if (showRestTimer && restSeconds > 0) {
      restIntervalRef.current = setInterval(() => {
        setRestSeconds((s) => {
          if (s <= 1) {
            setShowRestTimer(false);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else if (restIntervalRef.current) {
      clearInterval(restIntervalRef.current);
    }
    return () => {
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
    };
  }, [showRestTimer, restSeconds]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStart = async () => {
    if (!routine) return;
    const workout = await startWorkout.mutateAsync({
      routineId: routine.id,
      diaNombre: routine.days?.[0]?.nombreDia || "Entrenamiento",
    });
    setActiveWorkout({
      id: workout.id,
      startTime: new Date(),
      routineName: routine.nombre,
      diaNombre: routine.days?.[0]?.nombreDia,
    });
    setIsActive(true);
  };

  const handleLogSet = async (setNum: number, peso: number, reps: number) => {
    if (!activeWorkout || !currentExercise) return;
    await logSet.mutateAsync({
      workoutId: activeWorkout.id,
      exerciseName: currentExercise.nombre,
      setNumber: setNum,
      pesoKg: peso,
      reps,
    });

    const key = `${currentExerciseIdx}-${setNum}`;
    setSetsData((prev) => ({
      ...prev,
      [key]: { peso, reps, done: true },
    }));

    setShowRestTimer(true);
    setRestSeconds(restTarget);
  };

  const handleFinish = async () => {
    if (!activeWorkout) return;
    setIsActive(false);

    const duracion = Math.round(elapsedSeconds / 60);
    const volumen = Object.values(setsData).reduce(
      (sum: number, s: any) => sum + ((s?.peso || 0) * (s?.reps || 0)),
      0
    );

    const result = await completeWorkout.mutateAsync({
      workoutId: activeWorkout.id,
      duracionMinutos: duracion || 1,
      volumenTotal: volumen,
    });

    setWorkoutResult(result);
    setShowComplete(true);
    setActiveWorkout(null);
  };

  const progress = exercises.length > 0 ? ((currentExerciseIdx + 1) / exercises.length) * 100 : 0;

  if (!routine) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Trophy className="w-16 h-16 text-white/10 mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Sin rutina activa</h2>
        <p className="text-white/50 text-sm mb-6">Genera una rutina primero</p>
        <button
          onClick={() => navigate("/rutina")}
          className="px-6 py-3 gradient-gold text-black font-bold rounded-xl"
        >
          Crear Rutina
        </button>
      </div>
    );
  }

  if (!activeWorkout) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white">Entrenar</h1>
        <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-2">{routine.nombre}</h2>
          <p className="text-white/50 text-sm mb-4">{routine.days?.[0]?.nombreDia}</p>
          <div className="space-y-2 mb-6">
            {exercises.slice(0, 4).map((ex: any, i: number) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <span className="w-6 h-6 bg-[#1E1E1E] rounded-full flex items-center justify-center text-xs text-white/50">
                  {i + 1}
                </span>
                <span className="text-sm text-white/70">{ex.nombre}</span>
                <span className="text-xs text-[#FFD700] ml-auto">{ex.series}x{ex.repeticiones}</span>
              </div>
            ))}
            {exercises.length > 4 && (
              <p className="text-xs text-white/30 pl-9">+{exercises.length - 4} ejercicios mas</p>
            )}
          </div>
          <button
            onClick={handleStart}
            disabled={startWorkout.isPending}
            className="w-full h-14 gradient-gold text-black font-bold rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5" />
            {startWorkout.isPending ? "Iniciando..." : "Comenzar Entrenamiento"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between bg-[#141414] border border-[#2A2A2A] rounded-2xl p-4">
        <div>
          <p className="text-xs text-white/40">{routine.nombre}</p>
          <p className="text-sm font-medium text-white">{activeWorkout.diaNombre}</p>
        </div>
        <div className="font-display text-2xl text-[#FFD700]">{formatTime(elapsedSeconds)}</div>
        <button
          onClick={() => setIsActive(!isActive)}
          className="w-10 h-10 bg-[#1E1E1E] rounded-xl flex items-center justify-center text-white hover:bg-[#FFD700]/10 hover:text-[#FFD700] transition-all"
        >
          {isActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-[#1E1E1E] rounded-full overflow-hidden">
        <div className="h-full bg-[#FFD700] rounded-full transition-all" style={{ width: `${progress}%` }} />
      </div>

      {/* Current Exercise */}
      {currentExercise && (
        <motion.div
          key={currentExerciseIdx}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#FFD700] bg-[#FFD700]/10 px-2 py-0.5 rounded-full inline-block mb-1">
                Ejercicio {currentExerciseIdx + 1} de {exercises.length}
              </p>
              <h2 className="text-xl font-bold text-white">{currentExercise.nombre}</h2>
              <p className="text-xs text-white/40">{currentExercise.grupoMuscular} | {currentExercise.series} series x {currentExercise.repeticiones}</p>
            </div>
          </div>

          {/* Sets */}
          <div className="space-y-2">
            {Array.from({ length: currentExercise.series || 3 }).map((_, setIdx) => {
              const key = `${currentExerciseIdx}-${setIdx + 1}`;
              const setData = setsData[key];
              return (
                <SetRow
                  key={key}
                  setNumber={setIdx + 1}
                  isDone={!!setData?.done}
                  onLog={(peso, reps) => handleLogSet(setIdx + 1, peso, reps)}
                />
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentExerciseIdx((i) => Math.max(0, i - 1))}
          disabled={currentExerciseIdx === 0}
          className="flex items-center gap-2 px-4 py-3 bg-[#141414] border border-[#2A2A2A] rounded-xl text-white/50 hover:text-white disabled:opacity-30 transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
          Anterior
        </button>

        {currentExerciseIdx < exercises.length - 1 ? (
          <button
            onClick={() => setCurrentExerciseIdx((i) => i + 1)}
            className="flex items-center gap-2 px-6 py-3 bg-[#FFD700]/10 border border-[#FFD700]/20 rounded-xl text-[#FFD700] font-medium hover:bg-[#FFD700]/20 transition-all"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleFinish}
            disabled={completeWorkout.isPending}
            className="flex items-center gap-2 px-6 py-3 gradient-gold text-black font-bold rounded-xl hover:brightness-110 transition-all"
          >
            <Square className="w-4 h-4" />
            Finalizar
          </button>
        )}
      </div>

      {/* Rest Timer Modal */}
      <AnimatePresence>
        {showRestTimer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setShowRestTimer(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-[#141414] border border-[#2A2A2A] rounded-3xl p-8 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-white/50 text-sm mb-2">Descanso</p>
              <div className="font-display text-6xl text-[#FFD700] mb-4">{formatTime(restSeconds)}</div>
              <div className="w-48 h-2 bg-[#1E1E1E] rounded-full overflow-hidden mx-auto mb-6">
                <div
                  className="h-full bg-[#FFD700] rounded-full transition-all"
                  style={{ width: `${((restTarget - restSeconds) / restTarget) * 100}%` }}
                />
              </div>
              <div className="flex gap-2 justify-center mb-4">
                {[30, 60, 90, 120, 180].map((s) => (
                  <button
                    key={s}
                    onClick={() => { setRestSeconds(s); setRestTarget(s); }}
                    className="px-3 py-1.5 bg-[#1E1E1E] rounded-lg text-xs text-white/50 hover:text-[#FFD700] transition-all"
                  >
                    {s}s
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowRestTimer(false)}
                className="px-6 py-2 text-sm text-white/50 hover:text-white transition-colors"
              >
                Saltar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Completion Modal */}
      <AnimatePresence>
        {showComplete && workoutResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", damping: 20 }}
              className="bg-[#141414] border border-[#FFD700]/20 rounded-3xl p-8 text-center max-w-sm w-full"
            >
              <div className="w-20 h-20 gradient-gold rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-10 h-10 text-black" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-1">Entrenamiento Completado!</h2>
              <div className="flex items-center justify-center gap-2 mb-4">
                <Flame className="w-5 h-5 text-[#FF5722]" />
                <span className="text-[#FFD700] font-display text-xl">+1 Racha</span>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="bg-[#1E1E1E] rounded-xl p-3">
                  <p className="font-display text-xl text-[#FFD700]">{formatTime(elapsedSeconds)}</p>
                  <p className="text-xs text-white/40">Duracion</p>
                </div>
                <div className="bg-[#1E1E1E] rounded-xl p-3">
                  <p className="font-display text-xl text-[#FFD700]">{Object.keys(setsData).length}</p>
                  <p className="text-xs text-white/40">Series</p>
                </div>
                <div className="bg-[#1E1E1E] rounded-xl p-3">
                  <p className="font-display text-xl text-[#FFD700]">{workoutResult.streak || 0}</p>
                  <p className="text-xs text-white/40">Racha</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowComplete(false);
                  navigate("/");
                }}
                className="w-full h-12 gradient-gold text-black font-bold rounded-xl hover:brightness-110 transition-all"
              >
                Guardar y Salir
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SetRow({
  setNumber,
  isDone,
  onLog,
}: {
  setNumber: number;
  isDone: boolean;
  onLog: (peso: number, reps: number) => void;
}) {
  const [peso, setPeso] = useState(0);
  const [reps, setReps] = useState(0);

  if (isDone) {
    return (
      <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/20 rounded-xl">
        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
          <Check className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-medium text-green-400">Serie {setNumber} completada</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 p-3 bg-[#1E1E1E] rounded-xl">
      <span className="w-8 h-8 bg-[#2A2A2A] rounded-full flex items-center justify-center text-xs text-white/50 font-medium">
        {setNumber}
      </span>
      <div className="flex items-center gap-2 flex-1">
        <div className="flex items-center gap-1">
          <button onClick={() => setPeso(Math.max(0, peso - 2.5))} className="w-7 h-7 bg-[#2A2A2A] rounded-lg flex items-center justify-center text-white/50 hover:text-white">
            <Minus className="w-3 h-3" />
          </button>
          <input
            type="number"
            value={peso || ""}
            onChange={(e) => setPeso(parseFloat(e.target.value) || 0)}
            placeholder="0"
            className="w-14 h-9 bg-[#0A0A0A] border border-[#2A2A2A] rounded-lg text-center text-sm text-white focus:border-[#FFD700] focus:outline-none"
          />
          <button onClick={() => setPeso(peso + 2.5)} className="w-7 h-7 bg-[#2A2A2A] rounded-lg flex items-center justify-center text-white/50 hover:text-white">
            <Plus className="w-3 h-3" />
          </button>
          <span className="text-xs text-white/30 ml-1">kg</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setReps(Math.max(0, reps - 1))} className="w-7 h-7 bg-[#2A2A2A] rounded-lg flex items-center justify-center text-white/50 hover:text-white">
            <Minus className="w-3 h-3" />
          </button>
          <input
            type="number"
            value={reps || ""}
            onChange={(e) => setReps(parseInt(e.target.value) || 0)}
            placeholder="0"
            className="w-12 h-9 bg-[#0A0A0A] border border-[#2A2A2A] rounded-lg text-center text-sm text-white focus:border-[#FFD700] focus:outline-none"
          />
          <button onClick={() => setReps(reps + 1)} className="w-7 h-7 bg-[#2A2A2A] rounded-lg flex items-center justify-center text-white/50 hover:text-white">
            <Plus className="w-3 h-3" />
          </button>
          <span className="text-xs text-white/30 ml-1">reps</span>
        </div>
      </div>
      <button
        onClick={() => peso > 0 && reps > 0 && onLog(peso, reps)}
        disabled={peso <= 0 || reps <= 0}
        className="w-10 h-10 bg-[#FFD700]/10 border border-[#FFD700]/20 rounded-xl flex items-center justify-center text-[#FFD700] hover:bg-[#FFD700]/20 disabled:opacity-30 transition-all"
      >
        <Check className="w-5 h-5" />
      </button>
    </div>
  );
}
