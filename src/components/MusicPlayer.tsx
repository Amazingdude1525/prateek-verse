import { useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setIsPlaying(false));
    else audio.pause();
  };

  return (
    <div className="portfolio-music">
      <button type="button" onClick={togglePlay} aria-label={isPlaying ? 'Pause soundtrack' : 'Play soundtrack'}>
        {isPlaying ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
        <span>Soundtrack</span>
      </button>
      <audio ref={audioRef} src={`${import.meta.env.BASE_URL}cornfield-chase.mp3`} preload="none" loop
        onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} />
    </div>
  );
}
