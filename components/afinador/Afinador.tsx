"use client";

import { useEffect, useRef, useState } from "react";
import { INSTRUMENTOS_ESTUDIO, type NombreInstrumento } from "@/lib/estudioInstrumentos";
import { detectarTonoYIN } from "@/lib/pitchDetection";

// Afinador de Malgesto (Estudio y vista propia). El micrófono se activa solo con un click.
// Precisión: el audio entra sin filtros del navegador (sin cancelación de eco, sin supresión de ruido
// y sin control automático de volumen, que mueven el tono), la frecuencia sale de YIN con interpolación
// y se estabiliza con la mediana de las últimas lecturas. Los cents se miden contra la cuerda de la
// afinación elegida (no contra la nota más cercana del piano), así que sirve igual para Drop D o ukelele.
const INK = "oklch(0.24 0.044 262)";
const MUTED = "oklch(0.5 0.044 262)";
const LINE = "oklch(0.89 0.008 85)";
const CARD = "oklch(0.99 0.006 85)";
const CORAL = "oklch(0.64 0.170 28)";
const VERDE = "oklch(0.68 0.15 150)";
const MONO = "var(--font-space-mono), ui-monospace, monospace";

const TOLERANCIA_CENTS = 5;
const INTERVALO_MS = 70;
const VOLUMEN_MINIMO = 0.006; // RMS: por debajo es silencio o ruido de cuarto
const LECTURAS_MEDIANA = 5;
const RETENER_MS = 1600; // la lectura se queda en pantalla un momento cuando la cuerda se apaga
const NOMBRES_NOTA = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const midiAFrecuencia = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const centsContra = (f: number, midi: number) => 1200 * Math.log2(f / midiAFrecuencia(midi));
const octavaDe = (m: number) => Math.floor(m / 12) - 1;
const nombreDe = (m: number) => NOMBRES_NOTA[((m % 12) + 12) % 12];

type Lectura = { cuerda: number; cents: number; freq: number; ts: number };

function mediana(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function AfinadorInterno({
  instrumento,
  afinacionId,
  compacto = false,
}: {
  instrumento: NombreInstrumento;
  afinacionId: string;
  compacto?: boolean;
}) {
  const afinaciones = INSTRUMENTOS_ESTUDIO[instrumento].afinaciones;
  const afinacion = afinaciones.find((a) => a.id === afinacionId) ?? afinaciones[0];
  const cuerdas = afinacion.cuerdas;

  const [escuchando, setEscuchando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [fija, setFija] = useState<number | null>(null); // cuerda fijada a mano; null = la detecta sola
  const [ahora, setAhora] = useState(0); // reloj del intervalo: decide si la lectura sigue viva

  const ctxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recientes = useRef<{ freq: number; cuerda: number }[]>([]);
  const fijaRef = useRef<number | null>(null);
  const cuerdasRef = useRef<number[]>(cuerdas);
  useEffect(() => {
    fijaRef.current = fija;
    cuerdasRef.current = cuerdas;
  });

  const detener = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    recientes.current = [];
    setEscuchando(false);
    setLectura(null);
  };
  useEffect(() => () => detener(), []);
  const iniciar = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const ctx = new AudioContext();
      if (ctx.state === "suspended") await ctx.resume();
      const fuente = ctx.createMediaStreamSource(stream);
      const analizador = ctx.createAnalyser();
      // Las cuerdas graves (bajo) necesitan una ventana más larga para ver varios ciclos completos.
      analizador.fftSize = instrumento === "bajo" ? 8192 : 4096;
      analizador.smoothingTimeConstant = 0;
      fuente.connect(analizador);
      streamRef.current = stream;
      ctxRef.current = ctx;

      const buffer = new Float32Array(analizador.fftSize);
      timerRef.current = setInterval(() => {
        analizador.getFloatTimeDomainData(buffer);
        let suma = 0;
        for (let i = 0; i < buffer.length; i++) suma += buffer[i] * buffer[i];
        const rms = Math.sqrt(suma / buffer.length);
        const freq = rms >= VOLUMEN_MINIMO ? detectarTonoYIN(buffer, ctx.sampleRate) : -1;
        if (freq > 0) {
          const cs = cuerdasRef.current;
          let cuerda = fijaRef.current;
          if (cuerda === null) {
            cuerda = 0;
            for (let i = 1; i < cs.length; i++) if (Math.abs(centsContra(freq, cs[i])) < Math.abs(centsContra(freq, cs[cuerda]))) cuerda = i;
          }
          // Si cambió la cuerda que suena, las lecturas anteriores ya no sirven.
          const r = recientes.current;
          if (r.length && r[r.length - 1].cuerda !== cuerda) r.length = 0;
          r.push({ freq, cuerda });
          if (r.length > LECTURAS_MEDIANA) r.shift();
          const f = mediana(r.map((x) => x.freq));
          setLectura({ cuerda, cents: centsContra(f, cs[cuerda]), freq: f, ts: Date.now() });
        } else {
          recientes.current = [];
          setLectura((l) => (l && Date.now() - l.ts > RETENER_MS ? null : l));
        }
        setAhora(Date.now());
      }, INTERVALO_MS);
      setEscuchando(true);
    } catch {
      setError("No se pudo usar el micrófono. Revisa el permiso del navegador y que la página sea https.");
    }
  };

  const viva = lectura !== null && ahora - lectura.ts < 450;
  const cents = lectura?.cents ?? 0;
  const afinada = lectura !== null && viva && Math.abs(cents) <= TOLERANCIA_CENTS;
  const color = !lectura ? MUTED : afinada ? VERDE : CORAL;
  const posicion = Math.max(-50, Math.min(50, cents));
  const sugerencia = !lectura || !viva ? "" : afinada ? "Afinada" : cents < 0 ? "Sube la cuerda" : "Baja la cuerda";
  const cuerdaActiva = lectura?.cuerda ?? fija;

  return (
    <section style={{ border: `${afinada ? 3 : 1}px solid ${afinada ? VERDE : LINE}`, background: CARD, borderRadius: 16, padding: compacto ? "10px 12px" : "16px 18px", transition: "border-color 150ms" }}>
      <div className="flex items-center justify-between gap-2">
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: MUTED }}>
          Afinador · {INSTRUMENTOS_ESTUDIO[instrumento].etiqueta} · {afinacion.etiqueta}
        </span>
        <button
          type="button"
          onClick={escuchando ? detener : iniciar}
          style={{ border: `1px solid ${INK}`, background: escuchando ? INK : "white", color: escuchando ? "white" : INK, borderRadius: 999, padding: "4px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
        >
          {escuchando ? "Detener" : "Escuchar"}
        </button>
      </div>

      {error && <p style={{ marginTop: 8, fontSize: 12, color: CORAL }}>{error}</p>}

      <div className="flex flex-col items-center" style={{ marginTop: compacto ? 8 : 14, minHeight: compacto ? 92 : 120, opacity: lectura && !viva ? 0.45 : 1, transition: "opacity 200ms" }}>
        {lectura ? (
          <>
            <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: compacto ? 44 : 64, lineHeight: 1, color }}>
              {nombreDe(cuerdas[lectura.cuerda])}
              <span style={{ fontSize: compacto ? 18 : 24, color: MUTED }}>{octavaDe(cuerdas[lectura.cuerda])}</span>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 13, color: MUTED, marginTop: 4 }}>
              {cents > 0 ? "+" : ""}
              {cents.toFixed(1)} cents · {lectura.freq.toFixed(1)} Hz
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color, marginTop: 2, minHeight: 18 }}>{sugerencia}</div>
          </>
        ) : (
          <div style={{ alignSelf: "center", margin: "auto", fontSize: 13, color: MUTED }}>{escuchando ? "Toca una cuerda…" : "Pulsa Escuchar y toca una cuerda al aire"}</div>
        )}
      </div>

      {/* Aguja: −50 a +50 cents; la franja verde es la zona de afinada */}
      <div aria-hidden style={{ position: "relative", height: 26, marginTop: 6 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 11, height: 4, borderRadius: 2, background: LINE }} />
        <div style={{ position: "absolute", left: `${50 - TOLERANCIA_CENTS}%`, width: `${TOLERANCIA_CENTS * 2}%`, top: 7, height: 12, borderRadius: 3, background: "oklch(0.68 0.15 150 / 0.35)" }} />
        {[-50, -25, 0, 25, 50].map((c) => (
          <div key={c} style={{ position: "absolute", left: `${50 + c}%`, top: c === 0 ? 3 : 8, height: c === 0 ? 20 : 10, width: 1, background: MUTED, opacity: c === 0 ? 0.9 : 0.4 }} />
        ))}
        {lectura && (
          <div style={{ position: "absolute", top: 1, left: `${50 + posicion}%`, width: 5, height: 24, marginLeft: -2.5, borderRadius: 3, background: color, transition: "left 90ms linear, background 150ms", opacity: viva ? 1 : 0.4 }} />
        )}
      </div>
      <div className="flex justify-between" style={{ fontFamily: MONO, fontSize: 9, color: MUTED }}>
        <span>♭ −50</span>
        <span>0</span>
        <span>+50 ♯</span>
      </div>

      {/* Cuerdas de la afinación: se detecta sola; un toque la fija como objetivo */}
      <div className="flex justify-center gap-2" style={{ marginTop: 12 }}>
        {cuerdas.map((m, i) => {
          const activa = cuerdaActiva === i;
          const esFija = fija === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                recientes.current = [];
                setLectura(null);
                setFija(esFija ? null : i);
              }}
              title={esFija ? "Quitar la cuerda fija (detecta sola)" : "Fijar esta cuerda como objetivo"}
              style={{
                minWidth: 46,
                borderRadius: 12,
                padding: "6px 8px",
                cursor: "pointer",
                fontFamily: MONO,
                fontWeight: 800,
                fontSize: 14,
                border: `2px solid ${esFija ? INK : activa ? color : LINE}`,
                background: activa ? (afinada ? "oklch(0.68 0.15 150 / 0.18)" : "white") : "transparent",
                color: INK,
              }}
            >
              {nombreDe(m)}
              <span style={{ fontSize: 9, color: MUTED }}>{octavaDe(m)}</span>
            </button>
          );
        })}
      </div>
      <p style={{ marginTop: 8, textAlign: "center", fontSize: 10.5, color: MUTED }}>
        {fija === null ? "Detecta sola la cuerda. Toca una para fijarla." : "Cuerda fijada. Vuelve a tocarla para quitarla."} La = 440 Hz.
      </p>
    </section>
  );
}

// Al cambiar de instrumento o de afinación se monta de nuevo (se apaga el micrófono y se borran las lecturas).
export function Afinador(props: { instrumento: NombreInstrumento; afinacionId: string; compacto?: boolean }) {
  return <AfinadorInterno key={`${props.instrumento}|${props.afinacionId}`} {...props} />;
}
