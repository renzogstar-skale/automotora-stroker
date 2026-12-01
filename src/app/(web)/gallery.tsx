"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  AlertCircle,
  ExternalLink,
  Film,
} from "lucide-react";

interface GalleryProps {
  photos: string[];
  videos?: string[] | null;
  poster?: string | null;
  instagramUrl?: string | null;
  alt: string;
}

interface MediaItem {
  id: string;
  type: "photo" | "video";
  url: string;
  poster?: string;
  title: string;
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)(?:[?#].*)?$/i;

function isVideoUrl(url: string): boolean {
  return VIDEO_EXT_RE.test(url.trim());
}

function normalizeMediaUrl(url: string): string {
  return url.trim().replace(/#.*$/, "");
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || !isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Reproductor de video automotriz de alta gama:
 * - Reproducción continua inmediata sin bloqueos.
 * - Sin recortes ni deformaciones (`object-contain`).
 * - Controles completos de reproducción, volumen, scrubber y pantalla completa.
 * - Tolerante a fallos con mensaje claro y alternativa oficial.
 */
function EmbeddedVideoPlayer({
  src,
  poster,
  title,
  instagramUrl,
  onPlaybackChange,
  playRequestId = 0,
  playerControlRef,
}: {
  src: string;
  poster?: string;
  title: string;
  instagramUrl?: string | null;
  onPlaybackChange?: (isPlaying: boolean) => void;
  playRequestId?: number;
  playerControlRef?: React.MutableRefObject<{ play: () => void } | null>;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastHandledPlayRequestRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, [isPlaying]);

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isPlaying, resetControlsTimeout]);

  // Manejo de eventos de pantalla completa
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const startPlayback = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.ended) {
      v.currentTime = 0;
    }
    if (v.paused) {
      const playPromise = v.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setHasError(false);
            onPlaybackChange?.(true);
          })
          .catch((err) => {
            console.warn("Autoplay / Play rejected:", err);
            setIsPlaying(false);
            onPlaybackChange?.(false);
          });
      }
    }
    resetControlsTimeout();
  }, [onPlaybackChange, resetControlsTimeout]);

  useEffect(() => {
    if (!playerControlRef) return;
    playerControlRef.current = { play: startPlayback };
    return () => {
      if (playerControlRef.current?.play === startPlayback) {
        playerControlRef.current = null;
      }
    };
  }, [playerControlRef, startPlayback]);

  useEffect(() => {
    if (playRequestId > 0 && playRequestId !== lastHandledPlayRequestRef.current) {
      lastHandledPlayRequestRef.current = playRequestId;
      startPlayback();
    }
  }, [playRequestId, startPlayback]);

  const handlePlayToggle = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      const v = videoRef.current;
      if (!v) return;

      if (v.paused || v.ended) {
        const playPromise = v.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsPlaying(true);
              setHasError(false);
              onPlaybackChange?.(true);
            })
            .catch((err) => {
              console.warn("Autoplay / Play rejected:", err);
              setIsPlaying(false);
              onPlaybackChange?.(false);
            });
        }
      } else {
        v.pause();
        setIsPlaying(false);
        onPlaybackChange?.(false);
      }
      resetControlsTimeout();
    },
    [onPlaybackChange, resetControlsTimeout]
  );

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = parseFloat(e.target.value);
    setCurrentTime(target);
    if (videoRef.current) {
      videoRef.current.currentTime = target;
    }
    resetControlsTimeout();
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    const muted = val === 0;
    setIsMuted(muted);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = muted;
    }
    resetControlsTimeout();
  };

  const toggleMute = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    v.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.8);
      v.volume = 0.8;
    }
    resetControlsTimeout();
  };

  const toggleFullscreen = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const container = containerRef.current;
    const v = videoRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      if (container.requestFullscreen) {
        container.requestFullscreen().catch(() => { });
      } else if ((v as any)?.webkitEnterFullscreen) {
        // Soporte específico para iOS Safari
        (v as any).webkitEnterFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      }
    }
    resetControlsTimeout();
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="relative size-full bg-zinc-950 flex items-center justify-center select-none overflow-hidden group/video"
      onMouseMove={resetControlsTimeout}
      onTouchStart={resetControlsTimeout}
      onClick={handlePlayToggle}
      data-testid="video-player-container"
    >
      {/* Elemento de video HTML5 en proporción original sin recortes */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        webkit-playsinline="true"
        preload="metadata"
        className="size-full object-contain mx-auto"
        onTimeUpdate={() => {
          if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (videoRef.current) {
            setDuration(videoRef.current.duration || 0);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setShowControls(true);
          onPlaybackChange?.(false);
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPlaying(true);
          onPlaybackChange?.(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          onPlaybackChange?.(false);
        }}
        onError={() => {
          setHasError(true);
          setIsPlaying(false);
          onPlaybackChange?.(false);
        }}
      />

      {/* Botón Central Grande de Reproducción (Visible al estar en pausa o iniciar) */}
      {!isPlaying && !hasError && (
        <button
          type="button"
          onClick={handlePlayToggle}
          aria-label="Reproducir video oficial"
          data-testid="video-play-center-btn"
          className="absolute inset-0 m-auto size-16 sm:size-20 grid place-items-center rounded-full bg-[#D60024] hover:bg-[#B5001E] text-white shadow-2xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer z-10"
        >
          <Play className="size-8 sm:size-10 fill-white text-white translate-x-0.5" />
        </button>
      )}

      {/* Spinner de Buffering */}
      {isBuffering && isPlaying && !hasError && (
        <div className="absolute inset-0 grid place-items-center bg-black/30 pointer-events-none z-10">
          <div className="size-10 border-4 border-white/20 border-t-[#D60024] rounded-full animate-spin" />
        </div>
      )}

      {/* Capa de error con alternativa oficial */}
      {hasError && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-zinc-950/95 text-white z-20 animate-in fade-in duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <AlertCircle className="size-10 text-amber-400 mb-2.5" />
          <h4 className="text-sm sm:text-base font-bold text-white mb-1">
            El video no pudo reproducirse directamente
          </h4>
          <p className="text-xs text-zinc-400 max-w-sm mb-4">
            Puedes reintentar la reproducción o visualizar el video original directamente en Instagram oficial.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setHasError(false);
                if (videoRef.current) {
                  videoRef.current.load();
                  videoRef.current.play().catch(() => { });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D60024] hover:bg-[#B5001E] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Reintentar</span>
            </button>
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <span>Ver en Instagram</span>
                <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Barra de Controles Inferior */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 sm:p-4 pt-8 transition-opacity duration-300 z-10 ${showControls || !isPlaying ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        onClick={(e) => e.stopPropagation()}
        data-testid="video-controls-bar"
      >
        {/* Scrubber / Barra de Progreso Interactiva */}
        <div className="relative mb-2.5 flex items-center group/scrubber">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Barra de progreso del video"
            className="w-full h-1.5 sm:h-2 bg-white/20 rounded-full appearance-none cursor-pointer accent-[#D60024] focus:outline-none"
            style={{
              background: `linear-gradient(to right, #D60024 ${progressPercent}%, rgba(255,255,255,0.25) ${progressPercent}%)`,
            }}
          />
        </div>

        {/* Fila de Controles: Play/Pause, Tiempo, Volumen y Pantalla Completa */}
        <div className="flex items-center justify-between text-xs text-white">
          <div className="flex items-center gap-3">
            {/* Play/Pause */}
            <button
              type="button"
              onClick={handlePlayToggle}
              aria-label={isPlaying ? "Pausar video" : "Reproducir video"}
              data-testid="video-play-btn"
              className="grid size-9 min-h-[36px] min-w-[36px] place-items-center rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="size-4 fill-white" />
              ) : (
                <Play className="size-4 fill-white translate-x-0.5" />
              )}
            </button>

            {/* Mute / Volumen */}
            <div className="flex items-center gap-1.5 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Activar audio" : "Silenciar audio"}
                data-testid="video-mute-btn"
                className="grid size-9 min-h-[36px] min-w-[36px] place-items-center rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="size-4 text-red-400" />
                ) : (
                  <Volume2 className="size-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Control de volumen"
                className="w-16 sm:w-20 h-1.5 bg-white/25 rounded-full appearance-none cursor-pointer accent-[#D60024] hidden sm:inline-block"
              />
            </div>

            {/* Tiempo transcurrido / total */}
            <span className="font-mono text-[11px] sm:text-xs text-zinc-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* Pantalla completa */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Salir de pantalla completa" : "Ver en pantalla completa"}
              data-testid="video-fullscreen-btn"
              className="grid size-9 min-h-[36px] min-w-[36px] place-items-center rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Gallery({ photos, videos, poster, instagramUrl, alt }: GalleryProps) {
  // Construir y deduplicar lista multimedia de fotos y videos únicos
  const mediaList = useMemo<MediaItem[]>(() => {
    const list: MediaItem[] = [];
    const seenPhotos = new Set<string>();
    const seenVideos = new Set<string>();

    const uniquePhotos: string[] = [];
    const uniqueVideos: string[] = [];

    // 1. Separar y deduplicar fotos limpias vs URLs de video que puedan venir mezcladas
    for (const raw of photos || []) {
      if (!raw || typeof raw !== "string") continue;
      const norm = normalizeMediaUrl(raw);
      if (!norm) continue;
      if (isVideoUrl(norm)) {
        if (!seenVideos.has(norm)) {
          seenVideos.add(norm);
          uniqueVideos.push(norm);
        }
      } else if (!seenPhotos.has(norm)) {
        seenPhotos.add(norm);
        uniquePhotos.push(norm);
      }
    }

    // 2. Deduplicar todos los videos oficiales únicos
    for (const raw of videos || []) {
      if (!raw || typeof raw !== "string") continue;
      const norm = normalizeMediaUrl(raw);
      if (!norm || seenVideos.has(norm)) continue;
      seenVideos.add(norm);
      uniqueVideos.push(norm);
    }

    const coverPhoto =
      (poster && normalizeMediaUrl(poster)) || uniquePhotos[0] || "/demo/placeholder.svg";

    // Si la publicación es un Reel (solo video) y su única foto es la portada del video,
    // no duplicar esa captura como fotografía separada en la tira de miniaturas.
    const isReelOnly =
      uniqueVideos.length > 0 &&
      (uniquePhotos.length === 0 ||
        (Boolean(instagramUrl?.includes("/reel/")) && uniquePhotos.length <= 1));

    if (isReelOnly) {
      uniqueVideos.forEach((videoUrl, idx) => {
        list.push({
          id: `video-${idx}-${videoUrl}`,
          type: "video",
          url: videoUrl,
          poster: coverPhoto,
          title: uniqueVideos.length > 1 ? `${alt} · Video ${idx + 1}` : `${alt} · Video Oficial`,
        });
      });
    } else {
      // Primera foto (portada) si existen fotos reales
      if (uniquePhotos.length > 0) {
        list.push({
          id: `photo-0-${uniquePhotos[0]}`,
          type: "photo",
          url: uniquePhotos[0],
          title: `${alt} · Foto Principal`,
        });
      }

      // Todos los videos únicos (una sola miniatura por cada video único)
      uniqueVideos.forEach((videoUrl, idx) => {
        list.push({
          id: `video-${idx}-${videoUrl}`,
          type: "video",
          url: videoUrl,
          poster: coverPhoto,
          title: uniqueVideos.length > 1 ? `${alt} · Video ${idx + 1}` : `${alt} · Video Oficial`,
        });
      });

      // Fotos restantes únicas
      for (let idx = 1; idx < uniquePhotos.length; idx++) {
        list.push({
          id: `photo-${idx}-${uniquePhotos[idx]}`,
          type: "photo",
          url: uniquePhotos[idx],
          title: `${alt} · Foto ${idx + 1}`,
        });
      }
    }

    return list.length > 0
      ? list
      : [{ id: "placeholder", type: "photo", url: "/demo/placeholder.svg", title: alt }];
  }, [photos, videos, poster, instagramUrl, alt]);

  const hasVideos = useMemo(() => mediaList.some((m) => m.type === "video"), [mediaList]);

  const [i, setI] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [playRequestId, setPlayRequestId] = useState(0);

  const playerControlRef = useRef<{ play: () => void } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Asegurar que el índice esté dentro del rango
  const currentIndex = Math.min(Math.max(i, 0), mediaList.length - 1);
  const currentMedia = mediaList[currentIndex] || mediaList[0];

  const handleSelectMedia = useCallback(
    (idx: number) => {
      const target = mediaList[idx];
      if (!target) return;
      if (target.type === "video") {
        if (idx === currentIndex) {
          playerControlRef.current?.play();
        } else {
          setIsVideoPlaying(false);
          setI(idx);
          setPlayRequestId((prev) => prev + 1);
        }
      } else {
        setIsVideoPlaying(false);
        setI(idx);
      }
    },
    [mediaList, currentIndex]
  );

  const prevMedia = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setIsVideoPlaying(false);
      setI((prev) => (prev - 1 + mediaList.length) % mediaList.length);
    },
    [mediaList.length]
  );

  const nextMedia = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setIsVideoPlaying(false);
      setI((prev) => (prev + 1) % mediaList.length);
    },
    [mediaList.length]
  );

  // Navegación por teclado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        nextMedia();
      } else if (e.key === "ArrowLeft") {
        prevMedia();
      } else if (e.key === "Escape" && isLightboxOpen) {
        setIsLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextMedia, prevMedia, isLightboxOpen]);

  // Gestos táctiles de deslizamiento (Swipe) para pantallas móviles
  const handleTouchStart = (e: React.TouchEvent) => {
    // Si estamos en un video reproduciéndose, no interceptar swipe
    if (currentMedia.type === "video" && isVideoPlaying) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - (touchStartY.current ?? 0);

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      if (deltaX < 0) {
        nextMedia();
      } else {
        prevMedia();
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <div className="space-y-3 select-none" data-testid="vehicle-gallery-wrapper">
      {/* Contenedor Principal de Medios */}
      <div
        className="relative group overflow-hidden rounded-2xl border border-line bg-zinc-950 shadow-sm aspect-[16/10] flex items-center justify-center touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {currentMedia.type === "video" ? (
          <EmbeddedVideoPlayer
            key={currentMedia.id}
            src={currentMedia.url}
            poster={currentMedia.poster}
            title={currentMedia.title}
            instagramUrl={instagramUrl}
            onPlaybackChange={setIsVideoPlaying}
            playRequestId={playRequestId}
            playerControlRef={playerControlRef}
          />
        ) : (
          /* Fotografía */
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentMedia.url}
              alt={currentMedia.title}
              className="size-full object-cover transition-transform duration-500 ease-out cursor-pointer"
              onClick={() => setIsLightboxOpen(true)}
              draggable={false}
            />

            {/* Botón Pantalla Completa en fotos */}
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label="Ver en pantalla completa"
              className="absolute top-3.5 right-3.5 grid size-11 min-h-[44px] min-w-[44px] place-items-center rounded-xl bg-black/60 hover:bg-black/85 text-white backdrop-blur-md transition-all duration-200 cursor-pointer opacity-90 hover:opacity-100 z-10"
            >
              <Maximize2 className="size-4" />
            </button>
          </>
        )}

        {/* Indicador de Tipo de Medio (Foto o Video) */}
        <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 rounded-lg bg-black/80 backdrop-blur-md px-2.5 py-1 text-xs font-semibold text-white shadow-sm pointer-events-none z-10">
          {currentMedia.type === "video" ? (
            <>
              <Film className="size-3.5 text-[#D60024]" />
              <span>Video Oficial</span>
            </>
          ) : (
            <span>
              {currentIndex + 1} / {mediaList.length}
            </span>
          )}
        </div>

        {/* Flechas de navegación Anterior / Siguiente */}
        {mediaList.length > 1 && (!isVideoPlaying || currentMedia.type === "photo") && (
          <>
            <button
              type="button"
              onClick={prevMedia}
              aria-label="Anterior elemento multimedia"
              data-testid="gallery-prev-btn"
              className="absolute left-3 top-1/2 -translate-y-1/2 grid size-11 min-h-[44px] min-w-[44px] place-items-center rounded-full border border-white/10 bg-black/70 hover:bg-[#D60024] text-white backdrop-blur-md shadow-md transition-all duration-200 cursor-pointer opacity-80 group-hover:opacity-100 hover:scale-105 z-10"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={nextMedia}
              aria-label="Siguiente elemento multimedia"
              data-testid="gallery-next-btn"
              className="absolute right-3 top-1/2 -translate-y-1/2 grid size-11 min-h-[44px] min-w-[44px] place-items-center rounded-full border border-white/10 bg-black/70 hover:bg-[#D60024] text-white backdrop-blur-md shadow-md transition-all duration-200 cursor-pointer opacity-80 group-hover:opacity-100 hover:scale-105 z-10"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>

      {/* Tira de Miniaturas diferenciando fotos y videos */}
      {(mediaList.length > 1 || hasVideos) && (
        <div
          className="flex gap-2.5 overflow-x-auto p-1 pb-2 scrollbar-thin"
          role="tablist"
          aria-label="Miniaturas multimedia de la ficha"
          data-testid="gallery-thumbnails"
        >
          {mediaList.map((m, k) => (
            <button
              key={m.id || m.url}
              type="button"
              role="tab"
              aria-selected={k === currentIndex}
              onClick={() => handleSelectMedia(k)}
              aria-label={`Ver ${m.type === "video" ? "video" : "foto"} ${k + 1}`}
              data-testid={`gallery-thumb-${k}`}
              data-media-type={m.type}
              className={`group/thumb relative shrink-0 overflow-hidden rounded-xl border transition-all duration-200 cursor-pointer min-h-[48px] min-w-[48px] ${
                k === currentIndex
                  ? "border-[#D60024] ring-2 ring-[#D60024] scale-[1.02] shadow-sm"
                  : "border-line hover:border-muted"
              }`}
            >
              {/* Miniatura visual */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.type === "video" ? m.poster || m.url : m.url}
                alt=""
                className={`h-16 w-24 sm:h-20 sm:w-28 object-cover bg-zinc-900 transition-opacity duration-200 ${
                  k === currentIndex ? "opacity-100" : "opacity-80 group-hover/thumb:opacity-100"
                }`}
                loading="lazy"
              />

              {/* Distintivo exclusivo para VIDEOS: botón Play circular rojo + texto blanco VIDEO siempre visible */}
              {m.type === "video" && (
                <div
                  data-testid="video-thumb-badge"
                  className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center gap-0.5 text-white pointer-events-none"
                >
                  <div className="grid size-6 place-items-center rounded-full bg-[#D60024] shadow-md">
                    <Play className="size-3 fill-white translate-x-0.5" />
                  </div>
                  <span className="text-[9px] font-black tracking-wider uppercase text-white drop-shadow">
                    VIDEO
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Modal Lightbox de Pantalla Completa para fotos */}
      {isLightboxOpen && currentMedia.type === "photo" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Cerrar vista completa"
            className="absolute top-5 right-5 grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer z-10"
          >
            <X className="size-5" />
          </button>

          <div
            className="relative max-h-[85vh] max-w-5xl overflow-hidden rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentMedia.url}
              alt={currentMedia.title}
              className="max-h-[85vh] w-auto max-w-full object-contain mx-auto rounded-xl"
            />

            {mediaList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevMedia}
                  aria-label="Anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 grid size-12 place-items-center rounded-full bg-black/75 hover:bg-black text-white shadow-xl transition-all cursor-pointer"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={nextMedia}
                  aria-label="Siguiente"
                  className="absolute right-3 top-1/2 -translate-y-1/2 grid size-12 place-items-center rounded-full bg-black/75 hover:bg-black text-white shadow-xl transition-all cursor-pointer"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-4 py-1.5 text-xs font-semibold text-white">
              {currentIndex + 1} de {mediaList.length} · {alt}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
