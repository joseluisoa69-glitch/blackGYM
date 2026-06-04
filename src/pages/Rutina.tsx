import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { useNavigate } from "react-router";
import {
  Sparkles,
  Loader2,
  Save,
  RotateCcw,
  Clock,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const objetivos = [
  { id: "perder_peso", label: "Perder Peso", icon: "🔥" },
  { id: "ganar_musculo", label: "Ganar Musculo", icon: "💪" },
  { id: "mantener", label: "Mantener", icon: "⚖️" },
  { id: "fuerza", label: "Fuerza", icon: "🏋️" },
  { id: "resistencia", label: "Resistencia", icon: "🏃" },
];

const niveles = [
  { id: "principiante", label: "Principiante", desc: "0-6 meses" },
  { id: "intermedio", label: "Intermedio", desc: "6 meses - 2 anos" },
  { id: "avanzado", label: "Avanzado", desc: "2+ anos" },
];

export default function Rutina() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"form" | "loading" | "result">("form");
  const [formData, setFormData] = useState({
    nombre: "",
    edad: "",
    pesoKg: "",
    alturaCm: "",
    genero: "masculino" as "masculino" | "femenino",
    objetivo: "ganar_musculo" as string,
    nivel: "intermedio" as string,
    diasSemana: 3,
    tiempoSesion: 60,
    lesiones: "",
    notas: "",
  });
  const [generatedRoutine, setGeneratedRoutine] = useState<any>(null);
  const [activeDay, setActiveDay] = useState(0);

  const upsertProfile = trpc.profile.upsert.useMutation();
  const createRoutine = trpc.routine.create.useMutation({
    onSuccess: () => {
      navigate("/entrenar");
    },
  });

  const generateAIMutation = trpc.routine.generateAI.useMutation({
    onSuccess: (data) => {
      setGeneratedRoutine(data);
      setStep("result");
    },
    onError: (err) => {
      alert("Error al generar la rutina: " + err.message);
      setStep("form");
    },
  });

  const generateRoutine = () => {
    setStep("loading");
    generateAIMutation.mutate({
      nombre: formData.nombre || "Mi Rutina",
      edad: formData.edad,
      pesoKg: formData.pesoKg,
      alturaCm: formData.alturaCm,
      genero: formData.genero,
      objetivo: formData.objetivo,
      nivel: formData.nivel,
      diasSemana: formData.diasSemana,
      tiempoSesion: formData.tiempoSesion,
      lesiones: formData.lesiones,
      notas: formData.notas,
    });
  };

  const handleSave = async () => {
    if (!generatedRoutine) return;

    await upsertProfile.mutateAsync({
      nombre: formData.nombre || undefined,
      pesoKg: formData.pesoKg ? parseFloat(formData.pesoKg) : undefined,
      alturaCm: formData.alturaCm ? parseInt(formData.alturaCm) : undefined,
      genero: formData.genero,
      objetivo: formData.objetivo as any,
      nivel: formData.nivel as any,
      diasSemana: formData.diasSemana,
      tiempoSesion: formData.tiempoSesion,
      lesiones: formData.lesiones || undefined,
      notas: formData.notas || undefined,
    });

    await createRoutine.mutateAsync({
      nombre: generatedRoutine.nombre,
      descripcion: generatedRoutine.descripcion,
      diasPorSemana: generatedRoutine.diasPorSemana,
      source: "ai",
      days: generatedRoutine.days,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#FFD700]" />
          Generador de Rutinas AI
        </h1>
        <p className="text-white/50 text-sm mt-1">Personaliza tu entrenamiento</p>
      </div>

      <AnimatePresence mode="wait">
        {step === "form" && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-2xl space-y-6"
          >
            {/* Basic Info */}
            <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-semibold text-white">Informacion Basica</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-white/50 mb-1 block">Nombre</label>
                  <input
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="Tu nombre"
                    className="w-full h-12 px-4 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl text-white placeholder:text-white/30 focus:border-[#FFD700] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 mb-1 block">Edad</label>
                  <input
                    type="number"
                    value={formData.edad}
                    onChange={(e) => setFormData({ ...formData, edad: e.target.value })}
                    placeholder="25"
                    className="w-full h-12 px-4 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl text-white placeholder:text-white/30 focus:border-[#FFD700] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 mb-1 block">Peso (kg)</label>
                  <input
                    type="number"
                    value={formData.pesoKg}
                    onChange={(e) => setFormData({ ...formData, pesoKg: e.target.value })}
                    placeholder="75"
                    className="w-full h-12 px-4 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl text-white placeholder:text-white/30 focus:border-[#FFD700] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 mb-1 block">Altura (cm)</label>
                  <input
                    type="number"
                    value={formData.alturaCm}
                    onChange={(e) => setFormData({ ...formData, alturaCm: e.target.value })}
                    placeholder="175"
                    className="w-full h-12 px-4 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl text-white placeholder:text-white/30 focus:border-[#FFD700] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Training Preferences */}
            <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-semibold text-white">Preferencias de Entrenamiento</h3>

              {/* Objetivo */}
              <div>
                <label className="text-sm text-white/50 mb-2 block">Objetivo</label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {objetivos.map((obj) => (
                    <button
                      key={obj.id}
                      onClick={() => setFormData({ ...formData, objetivo: obj.id })}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        formData.objetivo === obj.id
                          ? "border-[#FFD700] bg-[#FFD700]/10 text-[#FFD700]"
                          : "border-[#2A2A2A] bg-[#1E1E1E] text-white/50 hover:text-white"
                      }`}
                    >
                      <div className="text-2xl mb-1">{obj.icon}</div>
                      <div className="text-xs font-medium">{obj.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Nivel */}
              <div>
                <label className="text-sm text-white/50 mb-2 block">Nivel</label>
                <div className="grid grid-cols-3 gap-2">
                  {niveles.map((niv) => (
                    <button
                      key={niv.id}
                      onClick={() => setFormData({ ...formData, nivel: niv.id })}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        formData.nivel === niv.id
                          ? "border-[#FFD700] bg-[#FFD700]/10 text-[#FFD700]"
                          : "border-[#2A2A2A] bg-[#1E1E1E] text-white/50 hover:text-white"
                      }`}
                    >
                      <div className="text-sm font-medium">{niv.label}</div>
                      <div className="text-xs text-white/30">{niv.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dias */}
              <div>
                <label className="text-sm text-white/50 mb-2 block">Dias por semana: {formData.diasSemana}</label>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={formData.diasSemana}
                  onChange={(e) => setFormData({ ...formData, diasSemana: parseInt(e.target.value) })}
                  className="w-full accent-[#FFD700]"
                />
                <div className="flex justify-between text-xs text-white/30 mt-1">
                  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span>
                </div>
              </div>

              {/* Tiempo */}
              <div>
                <label className="text-sm text-white/50 mb-2 block">Tiempo por sesion: {formData.tiempoSesion} min</label>
                <div className="flex gap-2">
                  {[30, 45, 60, 90].map((t) => (
                    <button
                      key={t}
                      onClick={() => setFormData({ ...formData, tiempoSesion: t })}
                      className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-all ${
                        formData.tiempoSesion === t
                          ? "border-[#FFD700] bg-[#FFD700]/10 text-[#FFD700]"
                          : "border-[#2A2A2A] bg-[#1E1E1E] text-white/50 hover:text-white"
                      }`}
                    >
                      {t}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Lesiones */}
            <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Adicional</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-white/50 mb-1 block">Lesiones o Limitaciones</label>
                  <textarea
                    value={formData.lesiones}
                    onChange={(e) => setFormData({ ...formData, lesiones: e.target.value })}
                    placeholder="Describe cualquier lesion o limitacion..."
                    rows={3}
                    className="w-full px-4 py-3 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl text-white placeholder:text-white/30 focus:border-[#FFD700] focus:outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 mb-1 block">Notas adicionales</label>
                  <textarea
                    value={formData.notas}
                    onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                    placeholder="Cualquier otra informacion relevante..."
                    rows={2}
                    className="w-full px-4 py-3 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl text-white placeholder:text-white/30 focus:border-[#FFD700] focus:outline-none resize-none"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={generateRoutine}
              className="w-full h-14 gradient-gold text-black font-bold rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2 text-lg"
            >
              <Sparkles className="w-5 h-5" />
              Generar Rutina con AI
            </button>
          </motion.div>
        )}

        {step === "loading" && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="relative mb-6">
              <div className="w-16 h-16 border-4 border-[#FFD700]/20 rounded-full" />
              <div className="absolute inset-0 w-16 h-16 border-4 border-[#FFD700] border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-white font-medium mb-2">Analizando tu perfil...</p>
            <p className="text-white/40 text-sm">Creando rutina personalizada</p>
          </motion.div>
        )}

        {step === "result" && generatedRoutine && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#FFD700]/10 to-transparent border border-[#FFD700]/20 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-[#FFD700] mb-1">{generatedRoutine.nombre}</h2>
              <p className="text-white/60 text-sm">{generatedRoutine.descripcion}</p>
              <div className="flex items-center gap-4 mt-3 text-sm text-white/40">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {generatedRoutine.diasPorSemana} dias/semana
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-4 h-4" />
                  {formData.tiempoSesion} min/sesion
                </span>
              </div>
            </div>

            {/* Day Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {generatedRoutine.days.map((day: any, i: number) => (
                <button
                  key={i}
                  onClick={() => setActiveDay(i)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    activeDay === i
                      ? "bg-[#FFD700]/10 text-[#FFD700] border border-[#FFD700]/20"
                      : "bg-[#141414] text-white/50 border border-[#2A2A2A] hover:text-white"
                  }`}
                >
                  {day.nombreDia}
                </button>
              ))}
            </div>

            {/* Exercise List */}
            <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl overflow-hidden">
              <div className="divide-y divide-[#2A2A2A]">
                {generatedRoutine.days[activeDay]?.ejercicios.map((ej: any, i: number) => (
                  <div key={i} className="flex items-center gap-4 p-4">
                    <span className="w-8 h-8 bg-[#FFD700]/10 rounded-full flex items-center justify-center text-xs font-bold text-[#FFD700]">
                      {i + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{ej.nombre}</p>
                      <p className="text-xs text-white/40">{ej.grupoMuscular}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-[#FFD700]">{ej.series}x{ej.repeticiones}</p>
                      <p className="text-xs text-white/30">{ej.descansoSegundos}s descanso</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                disabled={createRoutine.isPending}
                className="flex-1 h-14 gradient-gold text-black font-bold rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {createRoutine.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Save className="w-5 h-5" />
                )}
                Guardar Rutina
              </button>
              <button
                onClick={() => setStep("form")}
                className="h-14 px-6 bg-[#141414] border border-[#2A2A2A] text-white font-medium rounded-xl hover:bg-[#1E1E1E] transition-all flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Regenerar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
