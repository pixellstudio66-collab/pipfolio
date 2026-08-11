import { useEffect, useState } from "react";
import { JellyBlobMascot, BlobSpeech, type JellyBlobMood } from "feral-blob";
import "feral-blob/blob.css";

interface CoachBlobProps {
  /** Blob mood; defaults to a friendly neutral. */
  mood?: JellyBlobMood;
  /** Pixel width of the blob. */
  size?: number;
  /** Rotating instruction lines shown in the speech cloud. */
  tips?: string[];
  /** ms between tip rotations. */
  interval?: number;
  /** Override the speech line entirely (no rotation). */
  message?: string;
  /** Hide the speech cloud. */
  silent?: boolean;
  gaze?: { x: number; y: number; intensity?: number };
  nod?: boolean;
  className?: string;
}

/**
 * Shared bubbly AI-coach mascot with a colour-shifting pink↔purple aura.
 * Used across auth and every AI coach surface so the assistant has one identity.
 */
export const CoachBlob = ({
  mood = "neutral",
  size = 120,
  tips,
  interval = 5200,
  message,
  silent = false,
  gaze,
  nod,
  className = "",
}: CoachBlobProps) => {
  const [poked, setPoked] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    if (!tips || tips.length < 2) return;
    const id = setInterval(() => setTipIndex(i => (i + 1) % tips.length), interval);
    return () => clearInterval(id);
  }, [tips, interval]);

  useEffect(() => {
    if (!poked) return;
    const id = setTimeout(() => setPoked(false), 3200);
    return () => clearTimeout(id);
  }, [poked]);

  const activeMood: JellyBlobMood = poked ? "angry" : mood;
  const line = poked
    ? "Hey! Eyes on the charts."
    : message ?? (tips?.length ? tips[tipIndex % tips.length] : undefined);

  return (
    <div className={`relative flex flex-col items-center gap-1 shrink-0 ${className}`}>
      {!silent && (
        <BlobSpeech
          mood={activeMood}
          messages={line ? ({ [activeMood]: line } as Partial<Record<JellyBlobMood, string>>) : undefined}
        />
      )}
      <div className="relative" style={{ width: size }}>
        <span className="coach-blob-aura" aria-hidden />
        <span className="relative block [&>svg]:w-full [&>svg]:h-auto">
          <JellyBlobMascot mood={activeMood} gaze={gaze} nod={nod} onOverpoke={() => setPoked(true)} />
        </span>
      </div>
    </div>
  );
};
