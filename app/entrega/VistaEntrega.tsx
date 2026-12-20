"use client";

import { useEffect, useRef, useState } from "react";
import "./entrega.css";

type Img = { llave: string; url: string | null };
type Imagenes = Record<"historyMezcla" | "historyMaster" | "tbcMezcla" | "tbcMaster" | "inteligibilidad" | "polaridad" | "loudness", Img>;

// Imagen del bucket; si el archivo falta o no carga, muestra su nombre en lugar de un hueco vacío.
function Foto({ img, alt = "" }: { img: Img; alt?: string }) {
  const [fallo, setFallo] = useState(false);
  if (!img.url || fallo) return <span className="falta">Falta en el bucket: {img.llave}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img.url} alt={alt} draggable={false} onError={() => setFallo(true)} />;
}

const ICONO = <svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" /></svg>;

function Comparador({ antes, despues, titulo, texto, alt }: { antes: Img; despues: Img; titulo: string; texto: string; alt: [string, string] }) {
  const [v, setV] = useState(50);
  return (
    <div className="cmp">
      <div className="stage">
        <Foto img={antes} alt={alt[0]} />
        <div className="after" style={{ clipPath: `inset(0 0 0 ${v}%)` }}>
          <Foto img={despues} alt={alt[1]} />
        </div>
        <div className="handle" style={{ left: `${v}%` }} />
        <span className="lbl l" style={{ opacity: v < 12 ? 0 : 1 }}>Mezcla</span>
        <span className="lbl r" style={{ opacity: v > 88 ? 0 : 1 }}>Máster</span>
        <input type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)} aria-label={`Comparar ${titulo}`} />
      </div>
      <div className="cap">
        <b>{titulo}</b>
        <p>{texto}</p>
      </div>
    </div>
  );
}

export function VistaEntrega({ imagenes, wav, mp3, cerrado, vence }: { imagenes: Imagenes; wav: boolean; mp3: boolean; cerrado: boolean; vence: string }) {
  const [abierto, setAbierto] = useState<number | null>(null);
  const items = [
    { k: "Mezcla", t: "Inteligibilidad de la voz", img: imagenes.inteligibilidad, p: "Mide el impacto de tu voz dentro de la mezcla: compara la pista de voz contra todo lo demás, como si la banda fuera ruido alrededor. Sirve para confirmar que la voz manda y se entiende cada palabra. El punto en verde dice que sí. Se mide en la mezcla porque ahí la voz todavía va en su propio canal." },
    { k: "Máster", t: "Polaridad", img: imagenes.polaridad, p: "Cada punto es sonido: a la izquierda lo que sale por la bocina izquierda, a la derecha lo de la derecha, al centro lo que comparten. La nube está al centro con aire hacia los lados, y la barra de la derecha marca cerca de +1: los dos lados van en fase. Eso quiere decir que en mono, en un celular o una bocina pequeña, no se cancela nada y suena completa." },
    { k: "Máster", t: "Lectura del medidor", img: imagenes.loudness, p: "La medición de la que salen las tres barras de arriba: volumen integrado, pico real y rango dinámico al terminar el máster." },
  ];
  const it = abierto === null ? null : items[abierto];

  // Barra fija de descargas (solo móvil, por CSS): aparece cuando el bloque de descargas ya salió por arriba.
  const panel = useRef<HTMLDivElement>(null);
  const [fija, setFija] = useState(false);
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setFija(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(null);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  const boton = (activo: boolean, href: string, alt: boolean, titulo: string, detalle: string) =>
    activo ? (
      <a className={`dl${alt ? " alt" : ""}`} href={href}>
        {ICONO}
        <span><b>{titulo}</b><small>{detalle}</small></span>
      </a>
    ) : (
      <div className={`dl${alt ? " alt" : ""} dis`} aria-disabled="true">
        {ICONO}
        <span><b>{titulo}</b><small>{detalle}</small></span>
      </div>
    );

  const mini = (activo: boolean, href: string, etiqueta: string, alt = false) =>
    activo ? (
      <a className={`mini${alt ? " alt" : ""}`} href={href}>{ICONO}{etiqueta}</a>
    ) : (
      <div className={`mini${alt ? " alt" : ""} dis`} aria-disabled="true">{ICONO}{etiqueta}</div>
    );

  return (
    <div className="ent" onContextMenu={(e) => (e.target as HTMLElement).tagName === "IMG" && e.preventDefault()}>
      <div className={`dlbar${fija ? " on" : ""}`} aria-hidden={!fija}>
        {mini(wav, "/entrega/descargar?f=wav", "WAV")}
        {mini(mp3, "/entrega/descargar?f=mp3", "MP3", true)}
        <span className="vence">hasta {vence}</span>
      </div>
      <div className="wrapper">
        <header>
          <span className="rec"><i />Min III · máster final</span>
          <h1>Un Humano <span>+</span></h1>
          <p className="lead">Entregado a <strong>−15 LUFS</strong>, con el pico en <strong>−1.5 dB</strong>. Dentro de lo que piden las plataformas, y con margen.</p>
          <div className="hbody">
          <button type="button" className="reading-img" onClick={() => setAbierto(2)} aria-label="Ampliar la lectura del medidor">
            <div className="ri"><Foto img={imagenes.loudness} alt="Lectura del medidor de volumen del máster" /></div>
            <span>Lectura del medidor<em>De aquí salen las tres barras. Toca para ampliar.</em></span>
          </button>
          <div className="dlpanel" ref={panel}>
            <h3>Descargas</h3>
          <div className="dls">
            {boton(wav, "/entrega/descargar?f=wav", false, "WAV · máster", "32 bits · 48 kHz · 4:20 · 99.8 MB")}
            {boton(mp3, "/entrega/descargar?f=mp3", true, "MP3 · para compartir", "320 kbps · 4:20 · 9.91 MB")}
          </div>
          <p className="exp">
            {cerrado ? (
              <>Las descargas cerraron el <strong>{vence}</strong>.</>
            ) : (
              <>Las descargas están disponibles hasta el <strong>{vence}</strong>.</>
            )}
          </p>

          </div>
          <div className="meters">
            <div className="meter">
              <div className="mtop"><h3>Volumen integrado</h3><b>−15.1<small>LUFS</small></b></div>
              <div className="scale"><div className="band" style={{ left: "40%", width: "20%" }} /><div className="dot" style={{ left: "49%" }} /></div>
              <div className="ticks"><span style={{ left: 0 }}>−20</span><span style={{ left: "40%" }}>−16</span><span style={{ left: "60%" }}>−14</span><span style={{ left: "100%" }}>−10</span></div>
              <div className="legend"><i />Lo que piden las plataformas</div>
              <p>Spotify y YouTube ajustan todo a −14 y Apple Music a −16. En <strong>−15</strong> queda al centro: ninguna la sube ni la baja de más.</p>
            </div>
            <div className="meter">
              <div className="mtop"><h3>Pico real (True Peak)</h3><b>−1.5<small>dBTP</small></b></div>
              <div className="scale"><div className="band" style={{ left: 0, width: "66.7%" }} /><div className="dot" style={{ left: "50%" }} /></div>
              <div className="ticks"><span style={{ left: 0 }}>−3</span><span style={{ left: "66.7%" }}>−1</span><span style={{ left: "100%" }}>0</span></div>
              <div className="legend"><i />Seguro para plataformas (−1 o menos)</div>
              <p>Las plataformas piden no pasar de −1 dB para que no se distorsione al convertirla. Aquí hay <strong>medio dB extra</strong> de margen.</p>
            </div>
            <div className="meter">
              <div className="mtop"><h3>Rango dinámico</h3><b>11.2<small>LU</small></b></div>
              <div className="scale"><div className="band" style={{ left: "30%", width: "30%" }} /><div className="dot" style={{ left: "56%" }} /></div>
              <div className="ticks"><span style={{ left: 0 }}>0</span><span style={{ left: "30%" }}>6</span><span style={{ left: "60%" }}>12</span><span style={{ left: "100%" }}>20</span></div>
              <div className="legend"><i />Lo usual en rock (6 a 12 LU)</div>
              <p>Cuánto cambia entre lo suave y lo fuerte. Con <strong>11.2</strong> queda del lado dinámico del rock: respira como en vivo sin perder fuerza.</p>
            </div>
          </div>
          </div>
        </header>

        <section>
          <div className="sh"><h2>Antes y después</h2><span>Desliza</span></div>
          <div className="compares">
            <Comparador
              antes={imagenes.historyMezcla}
              despues={imagenes.historyMaster}
              alt={["Historial de volumen de la mezcla", "Historial de volumen del máster"]}
              titulo="La canción, sección por sección"
              texto="La línea blanca es el volumen en cada momento. En el máster se distinguen claras las secciones: la intro suave, el verso, el coro arriba, el segundo verso, el coro, el solo, el último coro y la salida. Cada una tiene su lugar y ninguna brinca sobre las demás."
            />
            <Comparador
              antes={imagenes.tbcMezcla}
              despues={imagenes.tbcMaster}
              alt={["Balance tonal de la mezcla", "Balance tonal del máster"]}
              titulo="Que suene a ti"
              texto="La canción se divide en cuatro zonas: graves, medios graves, medios agudos y agudos. Las cajas verde azuladas son tu sonido: se armaron con varias canciones tuyas. La línea blanca de cada zona es esta canción. El objetivo es que la línea caiga dentro de su caja para que suene a Min III. En la mezcla aún se salía en medios graves y agudos; en el máster las cuatro quedan dentro de su caja o pegadas a la orilla."
            />
          </div>
        </section>

        <section>
          <div className="sh"><h2>Más del proceso</h2><span>Toca para ampliar</span></div>
          <div className="thumbs">
            <button type="button" className="thumb" onClick={() => setAbierto(0)}>
              <div className="ti"><Foto img={imagenes.inteligibilidad} /></div>
              <span>Inteligibilidad<em>Mezcla</em></span>
            </button>
            <button type="button" className="thumb" onClick={() => setAbierto(1)}>
              <div className="ti"><Foto img={imagenes.polaridad} /></div>
              <span>Polaridad<em>Máster</em></span>
            </button>
          </div>
        </section>
      </div>

      <div className={`lb${it ? " open" : ""}`} role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setAbierto(null)}>
        <button type="button" className="x" onClick={() => setAbierto(null)} aria-label="Cerrar">×</button>
        {it && (
          <>
            <Foto img={it.img} />
            <div className="txt"><small>{it.k}</small><b>{it.t}</b><p>{it.p}</p></div>
          </>
        )}
      </div>
    </div>
  );
}
