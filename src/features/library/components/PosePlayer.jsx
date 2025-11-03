import { useRef, useEffect, useState, useCallback } from 'react';
import { usePoseDetection } from '../hooks/usePoseDetection';
import { ResponsiveVideoContainer } from '../../../components/VideoPlayer';
import { toggleFullscreen } from '../../../shared/utils/videoUtils';

const PosePlayer = ({ url, name }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const {
    initializeMediaPipe,
    startDetection,
    stopDetection,
    leanAngle,
    slopeAngle,
    isReady,
    isInitializing
  } = usePoseDetection();
  const [isPlaying, setIsPlaying] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const hideControlsTimeoutRef = useRef(null);
  const progressBarRef = useRef(null);

  // Initialize MediaPipe when component mounts
  useEffect(() => {
    initializeMediaPipe();
  }, [initializeMediaPipe]);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    const handlePlay = async () => {
      // Prevent playback if MediaPipe not ready
      if (!isReady) {
        console.warn('⚠️ MediaPipe not ready, pausing video...');
        video.pause();
        return;
      }
      startDetection(video, canvas);
      setIsPlaying(true);
    };

    const handlePause = () => {
      stopDetection();
      setIsPlaying(false);
    };

    const handleEnded = () => {
      stopDetection();
      setIsPlaying(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setCurrentTime(video.currentTime);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      stopDetection();
    };
  }, [startDetection, stopDetection, isReady, initializeMediaPipe]);

  // Auto-hide controls functionality
  const resetHideControlsTimeout = useCallback(() => {
    setShowControls(true);

    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }

    // Only auto-hide if playing and not scrubbing
    if (isPlaying && !isScrubbing) {
      hideControlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 1000); // Hide after 1 second of inactivity
    }
  }, [isPlaying, isScrubbing]);

  // Control handlers
  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;

    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
    resetHideControlsTimeout();
  };

  const handleSeek = (seconds) => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
    resetHideControlsTimeout();
  };

  const handleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      await toggleFullscreen(containerRef.current);
      resetHideControlsTimeout();
    } catch (error) {
      console.error('Fullscreen error:', error);
    }
  };

  const handleMuteToggle = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setIsMuted(!isMuted);
    resetHideControlsTimeout();
  };

  const handleScrubbingStart = () => {
    setIsScrubbing(true);
    setShowControls(true);
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
  };

  const handleScrubbingEnd = () => {
    setIsScrubbing(false);
    resetHideControlsTimeout();
  };

  const handleProgressClick = (e) => {
    if (!progressBarRef.current || !videoRef.current) return;

    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * duration;

    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    resetHideControlsTimeout();
  };

  const handleProgressTouch = (e) => {
    handleScrubbingStart();

    const touch = e.touches[0];
    if (!progressBarRef.current || !videoRef.current) return;

    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = (touch.clientX - rect.left) / rect.width;
    const newTime = Math.max(0, Math.min(duration, pos * duration));

    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleProgressTouchEnd = () => {
    handleScrubbingEnd();
  };

  // Reset timeout when playback state changes
  useEffect(() => {
    resetHideControlsTimeout();
  }, [isPlaying, resetHideControlsTimeout]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideControlsTimeout}
      onTouchStart={resetHideControlsTimeout}
      onTouchMove={resetHideControlsTimeout}
    >
      <ResponsiveVideoContainer
        className="bg-black"
      >
        {/* Video Element - removed native controls */}
        <video
          ref={videoRef}
          src={url}
          playsInline
          className="w-full h-full block object-contain"
          preload="metadata"
          onClick={handlePlayPause}
        />

        {/* Pose Overlay Canvas - positioned absolutely over the video */}
        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 pointer-events-none"
          style={{ zIndex: 10 }}
        />

        {/* Loading Indicator - Center overlay (Figma style) */}
        {isInitializing && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md"
            style={{ zIndex: 30 }}
          >
            <div className="animate-pulse text-accent-blue text-lg font-medium flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
              </svg>
              Analyzing your run...
            </div>
          </div>
        )}

        {/* Real-time Analysis - Top-left corner (Figma style) */}
        <div
          className="absolute top-2 left-2 bg-black/50 text-gray-200 text-xs px-2 py-1 rounded-md"
          style={{
            zIndex: 20
          }}
        >
          <div className="flex items-center gap-2">
            <span>Lean:</span>
            <span className="text-green-400 font-mono">
              {leanAngle !== null ? `${leanAngle}°` : '—'}
            </span>
            <span className="mx-1">|</span>
            <span>Slope:</span>
            <span className="text-orange-400 font-mono">
              {slopeAngle !== null ? `${slopeAngle}°` : '—'}
            </span>
          </div>
        </div>

        {/* Custom Video Controls with integrated progress bar */}
        <div
          className="absolute bottom-0 left-0 right-0 transition-opacity duration-300"
          style={{
            zIndex: 30,
            opacity: showControls ? 1 : 0,
            pointerEvents: showControls ? 'auto' : 'none'
          }}
        >
          {/* Dark gradient background overlay */}
          <div className="relative bg-gradient-to-t from-black/90 via-black/70 to-transparent pt-8 pb-3 px-4">
            {/* Video filename at the top */}
            <div className="text-white/80 text-xs mb-3 truncate">
              {name}
            </div>

            {/* Progress Bar */}
            <div className="mb-3">
              <div
                ref={progressBarRef}
                className="relative w-full h-8 flex items-center cursor-pointer"
                onClick={handleProgressClick}
                onTouchMove={handleProgressTouch}
                onTouchEnd={handleProgressTouchEnd}
              >
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden shadow-inner">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-100 shadow-lg shadow-green-500/40"
                      style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                    />
                  </div>
                  <div
                    className="absolute w-4 h-4 bg-white rounded-full shadow-lg transform -translate-x-1/2 transition-all duration-100"
                    style={{ left: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Control buttons and time display */}
            <div className="flex items-center gap-3">
              {/* Play/Pause Button */}
              <button
                onClick={handlePlayPause}
                disabled={!isReady}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                )}
              </button>

              {/* Rewind 10s */}
              <button
                onClick={() => handleSeek(-10)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors flex-shrink-0"
                aria-label="Rewind 10 seconds"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                  <path d="M11.99 5V1l-5 5 5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6h-2c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/>
                  <text x="8" y="15" fontSize="8" fill="white">10</text>
                </svg>
              </button>

              {/* Forward 10s */}
              <button
                onClick={() => handleSeek(10)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors flex-shrink-0"
                aria-label="Forward 10 seconds"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                  <path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/>
                  <text x="10" y="15" fontSize="8" fill="white">10</text>
                </svg>
              </button>

              {/* Time display */}
              <div className="text-white text-xs font-mono whitespace-nowrap flex-shrink-0">
                {Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')} / {Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, '0')}
              </div>

              {/* Spacer to push right controls to the end */}
              <div className="flex-grow"></div>

              {/* Right side - Volume and Fullscreen */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {/* Mute/Unmute Button */}
                <button
                  onClick={handleMuteToggle}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? (
                    // Muted icon
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                      <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
                    </svg>
                  ) : (
                    // Unmuted icon
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                    </svg>
                  )}
                </button>

                {/* Fullscreen Button */}
                <button
                  onClick={handleFullscreen}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                  aria-label="Toggle fullscreen"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </ResponsiveVideoContainer>
    </div>
  );
};

export default PosePlayer;