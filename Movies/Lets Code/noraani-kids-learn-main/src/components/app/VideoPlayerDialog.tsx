import { useEffect, useState } from "react";
import { AlertCircle, Clock3, Film, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export type PlayerVideo = {
  url: string;
  title: string;
  subtitle?: string;
  description?: string | null;
  durationMinutes?: number;
};

type VideoPlayerDialogProps = {
  video: PlayerVideo | null;
  onOpenChange: (open: boolean) => void;
};

function getEmbeddedVideoUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed/${parsed.pathname.slice(1)}`;
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v") || parsed.pathname.split("/").filter(Boolean).pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function VideoPlayerDialog({ video, onOpenChange }: VideoPlayerDialogProps) {
  const [failed, setFailed] = useState(false);
  const embedUrl = video ? getEmbeddedVideoUrl(video.url) : null;

  useEffect(() => setFailed(false), [video?.url]);

  return <Dialog open={!!video} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[94vh] w-[calc(100vw-1rem)] max-w-6xl gap-0 overflow-hidden border-0 bg-slate-950 p-0 text-white shadow-2xl sm:rounded-3xl">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4 pr-14">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary"><Film className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[.18em] text-amber-300">Alafaque Classroom</p>
          <DialogTitle className="mt-1 truncate text-lg font-black text-white">{video?.title || "Video lesson"}</DialogTitle>
          <DialogDescription className="sr-only">Watch this lesson inside the Alafaque video player.</DialogDescription>
        </div>
      </div>

      <div className="relative flex aspect-video max-h-[70vh] w-full items-center justify-center bg-black">
        {video && !failed && (embedUrl
          ? <iframe key={embedUrl} src={embedUrl} title={video.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full border-0" />
          : <video
              key={video.url}
              src={video.url}
              title={video.title}
              controls
              autoPlay
              playsInline
              preload="metadata"
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              disableRemotePlayback
              onContextMenu={(event) => event.preventDefault()}
              onError={() => setFailed(true)}
              className="h-full w-full bg-black object-contain"
            />)}
        {failed && <div className="max-w-md p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-500/15 text-rose-300"><AlertCircle className="h-7 w-7" /></span>
          <h3 className="mt-4 text-xl font-black">This video could not be played</h3>
          <p className="mt-2 text-sm leading-6 text-slate-400">The recording link may have expired, or its storage server may not allow embedded playback. Ask an administrator to update the recording URL.</p>
        </div>}
      </div>

      {video && <div className="grid gap-4 border-t border-white/10 bg-slate-950 px-5 py-5 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          {video.subtitle && <p className="text-sm font-bold text-teal-300">{video.subtitle}</p>}
          {video.description && <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{video.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-300">
          {!!video.durationMinutes && <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2"><Clock3 className="h-3.5 w-3.5" />{video.durationMinutes} min</span>}
          <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />In-app playback</span>
        </div>
      </div>}
    </DialogContent>
  </Dialog>;
}
