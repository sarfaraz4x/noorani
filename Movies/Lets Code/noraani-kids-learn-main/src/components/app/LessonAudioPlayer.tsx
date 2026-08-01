import { useEffect, useRef, useState } from "react";
import { FastForward, Headphones, Pause, Play, Rewind } from "lucide-react";
import { Button } from "@/components/ui/button";

type LessonAudioPlayerProps = {
  url: string;
  title?: string;
  fileName?: string | null;
  onProgress?: (positionSeconds: number, durationSeconds: number) => void;
};

const formatTime = (seconds: number) => {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
};

export function LessonAudioPlayer({ url, title = "Lesson audio", fileName, onProgress }: LessonAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    setPlaying(false); setPosition(0); setDuration(0); setRate(1); setError("");
    const audio = audioRef.current;
    return () => audio?.pause();
  }, [url]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setError("");
    try {
      if (audio.paused) await audio.play();
      else audio.pause();
    } catch {
      setError("Audio playback was blocked. Tap play again.");
    }
  };

  const jump = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.min(Math.max(audio.currentTime + seconds, 0), duration || Number.MAX_SAFE_INTEGER);
  };

  const changeRate = () => {
    const rates = [1, 1.25, 1.5, 0.75];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  return <div className="rounded-3xl border bg-[#fff8ef] p-5 shadow-sm">
    <audio
      ref={audioRef}
      src={url}
      preload="metadata"
      onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
      onTimeUpdate={(event) => { const nextPosition = event.currentTarget.currentTime || 0; const nextDuration = event.currentTarget.duration || 0; setPosition(nextPosition); setDuration(nextDuration); onProgress?.(nextPosition, nextDuration); }}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)}
      onError={() => setError("Audio could not be loaded.")}
      className="hidden"
    />
    <div className="flex items-center gap-4">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><Headphones className="h-7 w-7" /></span>
      <div className="min-w-0 flex-1"><p className="text-[10px] font-black uppercase tracking-[.18em] text-primary">Audio lesson</p><p className="truncate text-lg font-black">{title}</p>{fileName && <p className="truncate text-xs text-muted-foreground">{fileName}</p>}</div>
      <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={changeRate} aria-label="Change playback speed">{rate}×</Button>
    </div>
    <input className="mt-5 h-2 w-full cursor-pointer accent-primary" type="range" min="0" max={duration || 0} step="0.1" value={Math.min(position, duration || 0)} onChange={(event) => { const next = Number(event.target.value); setPosition(next); if (audioRef.current) audioRef.current.currentTime = next; }} aria-label="Audio position" />
    <div className="mt-1 flex justify-between text-[10px] tabular-nums text-muted-foreground"><span>{formatTime(position)}</span><span>{formatTime(duration)}</span></div>
    <div className="mt-2 flex items-center justify-center gap-4">
      <Button type="button" variant="ghost" size="icon" className="rounded-full" onClick={() => jump(-15)} aria-label="Go back 15 seconds"><Rewind /></Button>
      <Button type="button" size="icon" className="h-14 w-14 rounded-full" onClick={toggle} aria-label={playing ? "Pause audio" : "Play audio"}>{playing ? <Pause className="fill-current" /> : <Play className="ml-1 fill-current" />}</Button>
      <Button type="button" variant="ghost" size="icon" className="rounded-full" onClick={() => jump(15)} aria-label="Go forward 15 seconds"><FastForward /></Button>
    </div>
    {error && <p className="mt-2 text-center text-xs font-semibold text-destructive">{error}</p>}
  </div>;
}
