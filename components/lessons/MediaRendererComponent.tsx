/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useRef, useEffect } from "react";
import { PiSpeakerHighBold } from "react-icons/pi";
import { ImSpinner9 } from "react-icons/im";
import { CustomSpinner } from "../CustomSpinner";

interface FileItem {
  id: string;
  contentId: string;
  contentType: 'audio' | 'video' | 'image';
  filePath: string;
  description?: string;
}

interface MediaComponentsProps {
  files: FileItem[];
  overlayAudioOnImage?: boolean;
}

// Shared positioning for the lesson cover and Bite-specific image gallery.
export const MediaAudioOverlay = ({ children }: { children: React.ReactNode }) => (
  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/4 z-10">
    {children}
  </div>
);

// Audio Player Component
const AudioPlayer: React.FC<{ audioFiles: FileItem[] }> = ({ audioFiles }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [
    currentAudioIndex, 
    setCurrentAudioIndex
] = useState(0);

  const playRandomAudio = () => {
    if (audioFiles.length === 0) return;
    
    // Select a random audio file
    const randomIndex = Math.floor(Math.random() * audioFiles.length);
    setCurrentAudioIndex(randomIndex);
    
    if (audioRef.current) {
      audioRef.current.src = audioFiles[randomIndex].filePath;
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleAudioEnd = () => {
    setIsPlaying(false);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.addEventListener('ended', handleAudioEnd);
      return () => audio.removeEventListener('ended', handleAudioEnd);
    }
  }, []);

return (
  <div className="text-center hover:cursor-pointer bg-[url('/lessons/play-content.svg')] bg-contain bg-center bg-no-repeat p-4">
    <button 
      onClick={playRandomAudio}
      className="text-white hover:cursor-pointer px-5 py-3 sm:px-6 sm:py-3 md:px-8 md:py-4 rounded-full font-medium transition-colors duration-200"
      disabled={isPlaying}
    >
      {isPlaying ? 
        <CustomSpinner isShowTitle={false} spinnerHeight="30px" spinnerWidth="30px" /> 
        : <PiSpeakerHighBold size={24} className="sm:size-6 md:size-7" />
      }
    </button>
    <audio ref={audioRef} style={{ display: 'none' }} />
    
    {/* Uncomment this block if you want to display audio file count */}
    {/* {audioFiles.length > 1 && (
      <p className="text-xs sm:text-sm text-gray-500 mt-2">
        {audioFiles.length} audio files available
      </p>
    )} */}
  </div>
);

};

// Video Player Component
const VideoPlayer: React.FC<{ videoFiles: FileItem[] }> = ({ videoFiles }) => {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);

  const goToPrevious = () => {
    setCurrentVideoIndex(prev => prev - 1);
  };

  const goToNext = () => {
    setCurrentVideoIndex(prev => prev + 1);
  };

  const canGoPrevious = currentVideoIndex > 0;
  const canGoNext = currentVideoIndex < videoFiles.length - 1;

  if (videoFiles.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="relative max-w-md mx-auto">
        <video
          key={videoFiles[currentVideoIndex].id}
          controls
          className="w-full rounded-lg shadow-lg"
          src={videoFiles[currentVideoIndex].filePath}
        >
          Your browser does not support the video tag.
        </video>
        
        {videoFiles.length > 1 && (
          <>
            {canGoPrevious && (
              <button
                onClick={goToPrevious}
                className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
              >
                ←
              </button>
            )}
            
            {canGoNext && (
              <button
                onClick={goToNext}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
              >
                →
              </button>
            )}
          </>
        )}
      </div>
      
      {videoFiles.length > 1 && (
        <div className="text-center mt-2">
          <span className="text-sm text-gray-500">
            {currentVideoIndex + 1} of {videoFiles.length}
          </span>
        </div>
      )}
      
      {videoFiles[currentVideoIndex].description && (
        <p className="text-center text-sm text-gray-600 mt-2">
          {videoFiles[currentVideoIndex].description}
        </p>
      )}
    </div>
  );
};

// Start silent motion once on card entry. Respect reduced motion and preserve manual playback.
const BiteMotion: React.FC<{ file: FileItem }> = ({ file }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"ready" | "loading" | "playing" | "paused" | "ended" | "failed">("ready");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    video.muted = true;
    video.defaultMuted = true;
    // If the browser denies autoplay (e.g. low power mode), leave Play scene available.
    if (!preference.matches) {
      video.play().catch(() => {
        // The media element's error event handles an actual invalid/unavailable video.
      });
    }
    const handlePreferenceChange = (event: MediaQueryListEvent) => {
      if (event.matches) video.pause();
    };
    preference.addEventListener?.("change", handlePreferenceChange);
    return () => {
      preference.removeEventListener?.("change", handlePreferenceChange);
      video.pause();
    };
  }, [file.filePath]);

  const play = () => {
    const video = videoRef.current;
    if (!video) return;
    if (state === "playing") {
      video.pause();
      return;
    }
    if (state === "ended") video.currentTime = 0;
    video.muted = true;
    setState("loading");
    video.play().catch(() => setState(prev => prev === "failed" ? prev : "ready"));
  };
  if (state === "failed") return null;
  return (
    <>
      <video
        ref={videoRef}
        src={file.filePath}
        muted
        playsInline
        preload="none"
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full rounded-lg object-cover pointer-events-none ${state === "playing" || state === "paused" || state === "ended" ? "opacity-100" : "opacity-0"}`}
        onPlaying={() => setState("playing")}
        onPause={() => setState(prev => prev === "playing" ? "paused" : prev)}
        onEnded={() => setState("ended")}
        onError={() => setState("failed")}
      />
      <button
        type="button"
        onClick={play}
        disabled={state === "loading"}
        className="absolute top-2 right-2 z-20 min-h-11 px-3 rounded-lg bg-black/80 text-white text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      >
        {state === "playing" ? "Pause scene" : state === "loading" ? "Loading…" : state === "ended" ? "Replay scene" : state === "paused" ? "Resume scene" : "Play scene"}
      </button>
    </>
  );
};

// Image Gallery Component
const ImageGallery: React.FC<{
  imageFiles: FileItem[];
  audioOverlay?: React.ReactNode;
  motionFile?: FileItem;
}> = ({ imageFiles, audioOverlay, motionFile }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const goToPrevious = () => {
    setCurrentImageIndex(prev => prev - 1);
  };

  const goToNext = () => {
    setCurrentImageIndex(prev => prev + 1);
  };

  const canGoPrevious = currentImageIndex > 0;
  const canGoNext = currentImageIndex < imageFiles.length - 1;

  if (imageFiles.length === 0) return null;

  return (
    <div className="mb-8">
      <div className={`relative max-w-md mx-auto${audioOverlay ? " mb-6" : ""}`}>
        <img
          key={imageFiles[currentImageIndex].id}
          src={imageFiles[currentImageIndex].filePath}
          alt={imageFiles[currentImageIndex].description || `Image ${currentImageIndex + 1}`}
          className="w-full rounded-lg shadow-lg object-cover block"
        />
        {motionFile && <BiteMotion key={motionFile.id} file={motionFile} />}
        {audioOverlay && <MediaAudioOverlay>{audioOverlay}</MediaAudioOverlay>}
        
        {imageFiles.length > 1 && (
          <>
            {canGoPrevious && (
              <button
                onClick={goToPrevious}
                className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
              >
                ←
              </button>
            )}
            
            {canGoNext && (
              <button
                onClick={goToNext}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-opacity"
              >
                →
              </button>
            )}
          </>
        )}
      </div>
      
      {imageFiles.length > 1 && (
        <div className="text-center mt-2">
          <span className="text-sm text-gray-500">
            {currentImageIndex + 1} of {imageFiles.length}
          </span>
        </div>
      )}
      
      {imageFiles[currentImageIndex].description && (
        <p className="text-center text-sm text-gray-600 mt-2">
          {imageFiles[currentImageIndex].description}
        </p>
      )}
    </div>
  );
};

// Main Media Components Handler
const MediaComponents: React.FC<MediaComponentsProps> = ({ files, overlayAudioOnImage = false }) => {
  if (!files || files.length === 0) return null;

  // Group files by content type
  const audioFiles = files.filter(file => file.contentType === 'audio');
  const videoFiles = files.filter(file => file.contentType === 'video');
  const imageFiles = files.filter(file => file.contentType === 'image');

  // Only opt-in vocabulary motion assets use the photo slot; regular videos
  // elsewhere retain their original renderer and controls.
  const motionFile = overlayAudioOnImage && imageFiles.length === 1
    ? videoFiles.find(file => /\/ZABBOT-J01-S(?:0[1-9]|1[0-2])-B[0-9]{2,3}-MOTION-[a-f0-9]{12}\.mp4(?:\?|$)/i.test(file.filePath))
    : undefined;
  const standaloneVideos = videoFiles.filter(file => file.id !== motionFile?.id);
  const audioOnImage = overlayAudioOnImage && imageFiles.length > 0 && audioFiles.length > 0;

  return (
    <div>
      {/* Audio Player */}
      {audioFiles.length > 0 && !audioOnImage && <AudioPlayer audioFiles={audioFiles} />}
      
      {/* Video Player */}
      {standaloneVideos.length > 0 && <VideoPlayer videoFiles={standaloneVideos} />}
      
      {/* Image Gallery */}
      {imageFiles.length > 0 && (
        <ImageGallery
          imageFiles={imageFiles}
          motionFile={motionFile}
          audioOverlay={audioOnImage ? <AudioPlayer audioFiles={audioFiles} /> : undefined}
        />
      )}
    </div>
  );
};

export default MediaComponents;