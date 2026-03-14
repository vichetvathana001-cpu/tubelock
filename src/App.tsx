/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import ReactPlayer from 'react-player';
import { Lock, Unlock, Search, Play, Pause, SkipBack, SkipForward, Volume, Volume1, Volume2, VolumeX, Maximize, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getRecommendedVideos } from './services/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [url, setUrl] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [inputUrl, setInputUrl] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [prevVolume, setPrevVolume] = useState(0.8);
  const [played, setPlayed] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReady, setIsReady] = useState(false);
  
  const playerRef = useRef<any>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const formatTime = (seconds: number) => {
    const date = new Date(seconds * 1000);
    const hh = date.getUTCHours();
    const mm = date.getUTCMinutes();
    const ss = date.getUTCSeconds().toString().padStart(2, '0');
    if (hh) {
      return `${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
    }
    return `${mm}:${ss}`;
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputUrl) return;
    
    // Reset ready state when URL changes to avoid race conditions
    setIsReady(false);
    setPlayed(0);
    setLoaded(0);
    
    // Simple check if it's a URL or a search term
    if (inputUrl.includes('youtube.com') || inputUrl.includes('youtu.be')) {
      setUrl(inputUrl);
    } else {
      setUrl(`https://www.youtube.com/results?search_query=${encodeURIComponent(inputUrl)}`);
    }
    
    setIsSearching(true);
    const recs = await getRecommendedVideos(inputUrl);
    setRecommendations(recs);
    setIsSearching(false);
  };

  const togglePlay = () => {
    // Only allow toggling if the player is ready to avoid the interruption error
    if (isReady) {
      setPlaying(!playing);
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setVolume(prevVolume || 0.8);
      setIsMuted(false);
    } else {
      setPrevVolume(volume);
      setVolume(0);
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (newVolume > 0) {
      setIsMuted(false);
    } else {
      setIsMuted(true);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-5 h-5 text-emerald-500" />;
    if (volume < 0.3) return <Volume className="w-5 h-5 text-white/60" />;
    if (volume < 0.7) return <Volume1 className="w-5 h-5 text-white/60" />;
    return <Volume2 className="w-5 h-5 text-white/60" />;
  };

  const toggleLock = () => {
    setIsLocked(!isLocked);
    if (!isLocked) {
      setShowControls(false);
    }
  };

  const handleMouseMove = () => {
    if (isLocked) return;
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000);
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPlayed(parseFloat(e.target.value));
  };

  const handleSeekMouseDown = () => {
    setSeeking(true);
  };

  const handleSeekMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
    setSeeking(false);
    playerRef.current?.seekTo(parseFloat((e.target as HTMLInputElement).value));
  };

  const handleProgress = (state: { played: number; playedSeconds: number; loaded: number; loadedSeconds: number }) => {
    if (!seeking) {
      setPlayed(state.played);
      setLoaded(state.loaded);
    }
  };

  const handleDuration = (duration: number) => {
    setDuration(duration);
  };

  // Unlock requires a long press or specific interaction
  const [unlockProgress, setUnlockProgress] = useState(0);
  const unlockTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startUnlock = () => {
    if (!isLocked) return;
    let progress = 0;
    unlockTimerRef.current = setInterval(() => {
      progress += 5;
      setUnlockProgress(progress);
      if (progress >= 100) {
        setIsLocked(false);
        setUnlockProgress(0);
        if (unlockTimerRef.current) clearInterval(unlockTimerRef.current);
      }
    }, 50);
  };

  const cancelUnlock = () => {
    if (unlockTimerRef.current) clearInterval(unlockTimerRef.current);
    setUnlockProgress(0);
  };

  return (
    <div 
      className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-emerald-500/30 overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      {/* Header / Search Bar */}
      <AnimatePresence>
        {!isLocked && showControls && (
          <motion.header 
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="fixed top-0 left-0 right-0 z-50 p-6 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Play className="fill-white text-white w-5 h-5 ml-0.5" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">TubeLock</h1>
            </div>

            <form onSubmit={handleSearch} className="flex-1 max-w-2xl mx-12 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5" />
              <input 
                type="text" 
                placeholder="Paste YouTube link or search..."
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all placeholder:text-white/20"
              />
              {isSearching && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  >
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                  </motion.div>
                </div>
              )}
            </form>

            <button 
              onClick={toggleLock}
              className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-white/10"
            >
              <Lock className="w-5 h-5" />
            </button>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Main Player Area */}
      <main className="relative w-full h-screen flex items-center justify-center bg-black">
        <div className="w-full h-full relative group">
          <ReactPlayer
            {...({
              ref: playerRef,
              url: url,
              width: "100%",
              height: "100%",
              playing: playing,
              volume: volume,
              onProgress: handleProgress,
              onDuration: handleDuration,
              onReady: () => setIsReady(true),
              style: { pointerEvents: isLocked ? 'none' : 'auto' },
              config: {
                youtube: {
                  playerVars: { 
                    showinfo: 0, 
                    controls: 0, 
                    rel: 0, 
                    modestbranding: 1,
                    iv_load_policy: 3,
                    fs: 0
                  }
                }
              }
            } as any)}
          />

          {/* Lock Overlay - Blocks all interactions when active */}
          {isLocked && (
            <div 
              className="absolute inset-0 z-[100] cursor-none flex flex-col items-center justify-center bg-black/10 backdrop-blur-[1px]"
              onMouseDown={startUnlock}
              onMouseUp={cancelUnlock}
              onMouseLeave={cancelUnlock}
              onTouchStart={startUnlock}
              onTouchEnd={cancelUnlock}
            >
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center gap-4"
              >
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-4 border-white/10 flex items-center justify-center">
                    <Lock className="w-8 h-8 text-white/40" />
                  </div>
                  {unlockProgress > 0 && (
                    <svg className="absolute inset-0 -rotate-90 w-20 h-20">
                      <circle
                        cx="40"
                        cy="40"
                        r="38"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeDasharray={238}
                        strokeDashoffset={238 - (238 * unlockProgress) / 100}
                        className="text-emerald-500 transition-all duration-75"
                      />
                    </svg>
                  )}
                </div>
                <p className="text-white/40 text-sm font-medium tracking-widest uppercase">Hold to Unlock</p>
              </motion.div>
            </div>
          )}

          {/* Custom Controls */}
          <AnimatePresence>
            {!isLocked && showControls && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-40"
              >
                {/* Progress Bar */}
                <div className="group/progress relative h-1.5 mb-6 cursor-pointer flex items-center gap-4">
                  <span className="text-[10px] font-mono text-white/60 min-w-[40px]">
                    {formatTime(played * duration)}
                  </span>
                  <div className="relative flex-1 h-1.5">
                    <input
                      type="range"
                      min={0}
                      max={0.999999}
                      step="any"
                      value={played}
                      onMouseDown={handleSeekMouseDown}
                      onChange={handleSeekChange}
                      onMouseUp={handleSeekMouseUp}
                      className="absolute inset-0 w-full h-full opacity-0 z-20 cursor-pointer"
                    />
                    {/* Track Background */}
                    <div className="absolute inset-0 bg-white/10 rounded-full overflow-hidden">
                      {/* Buffer Bar */}
                      <div 
                        className="absolute inset-y-0 left-0 bg-white/20 transition-all duration-300" 
                        style={{ width: `${loaded * 100}%` }} 
                      />
                      {/* Play Progress */}
                      <div 
                        className="absolute inset-y-0 left-0 bg-emerald-500 transition-all duration-100" 
                        style={{ width: `${played * 100}%` }} 
                      />
                    </div>
                    {/* Thumb Indicator (Visual only) */}
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg shadow-black/50 pointer-events-none z-10"
                      style={{ left: `calc(${played * 100}% - 6px)` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-white/60 min-w-[40px]">
                    {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <button 
                      onClick={togglePlay} 
                      disabled={!isReady}
                      className={cn(
                        "hover:scale-110 transition-transform",
                        !isReady && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      {playing ? <Pause className="w-8 h-8 fill-white" /> : <Play className="w-8 h-8 fill-white" />}
                    </button>
                    <button className="text-white/60 hover:text-white transition-colors">
                      <SkipBack className="w-6 h-6 fill-current" />
                    </button>
                    <button className="text-white/60 hover:text-white transition-colors">
                      <SkipForward className="w-6 h-6 fill-current" />
                    </button>
                    <div className="flex items-center gap-3 group/volume relative">
                      <button 
                        onClick={toggleMute}
                        className="hover:text-white transition-colors"
                      >
                        {getVolumeIcon()}
                      </button>
                      <div className="relative w-24 h-1.5 flex items-center">
                        <input 
                          type="range" 
                          min={0} 
                          max={1} 
                          step="any" 
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
                        />
                        <div className="absolute inset-0 bg-white/10 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-white/40 transition-all duration-100" 
                            style={{ width: `${(isMuted ? 0 : volume) * 100}%` }} 
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <button onClick={toggleLock} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all">
                      <Lock className="w-4 h-4" />
                      <span className="text-sm font-medium">Lock Screen</span>
                    </button>
                    <button className="p-2 hover:bg-white/5 rounded-lg transition-colors">
                      <Maximize className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Recommendations Sidebar / Drawer */}
      <AnimatePresence>
        {!isLocked && showControls && recommendations.length > 0 && (
          <motion.div 
            initial={{ x: 400 }}
            animate={{ x: 0 }}
            exit={{ x: 400 }}
            className="fixed top-24 right-6 bottom-32 w-80 bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 z-50 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-emerald-400">
                <Sparkles className="w-4 h-4" />
                <h2 className="text-sm font-bold uppercase tracking-widest">AI Suggestions</h2>
              </div>
              <button onClick={() => setRecommendations([])} className="text-white/20 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {recommendations.map((rec, i) => (
                <button 
                  key={i}
                  onClick={() => {
                    setInputUrl(rec);
                    setUrl(`https://www.youtube.com/results?search_query=${encodeURIComponent(rec)}`);
                  }}
                  className="w-full text-left p-4 bg-white/5 hover:bg-emerald-500/10 border border-white/5 hover:border-emerald-500/30 rounded-2xl transition-all group"
                >
                  <p className="text-sm text-white/60 group-hover:text-white transition-colors line-clamp-2">{rec}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status Bar (Bottom) */}
      <AnimatePresence>
        {!isLocked && showControls && (
          <motion.footer 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-2 bg-white/5 backdrop-blur-md border border-white/10 rounded-full z-50"
          >
            <p className="text-[10px] font-mono text-white/40 tracking-widest uppercase">
              {isLocked ? 'TOUCH LOCK ACTIVE' : 'READY TO PLAY'} • 24.0 FPS • 1080P
            </p>
          </motion.footer>
        )}
      </AnimatePresence>
    </div>
  );
}
