import { useRef, useCallback, useEffect, useState } from 'react';
import { getLandmarker } from '../../upload/services/mediapipeService';
import {
  torsoVector,
  angleBetween,
  getPoseConnections
} from '../../../shared/utils/poseCalculations';
import { REFERENCE_VECTORS } from '../../../shared/constants/mediapipe';

export function usePoseDetection() {
  const rafRef = useRef(null);
  const lastValidPoseCenter = useRef(null); // Track position to filter background people
  const framesWithoutDetection = useRef(0); // Track consecutive frames without detection
  const [leanAngle, setLeanAngle] = useState(null);
  const [slopeAngle, setSlopeAngle] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);

  // Draw pose landmarks and connections on canvas
  const drawPose = useCallback((ctx, width, height, landmarks) => {
    ctx.clearRect(0, 0, width, height);

    if (!landmarks?.length) return;

    const connections = getPoseConnections();

    // Draw connections (skeleton lines)
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [a, b] of connections) {
      const pointA = landmarks[a];
      const pointB = landmarks[b];

      if (!pointA || !pointB) continue;
      if (pointA.visibility < 0.3 || pointB.visibility < 0.3) continue; // Skip low confidence points

      ctx.beginPath();

      // Different colors for different body parts
      if (a <= 10 && b <= 10) {
        // Face connections - light blue
        ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
      } else if ((a >= 11 && a <= 16) || (b >= 11 && b <= 16)) {
        // Arms - green
        ctx.strokeStyle = 'rgba(0, 255, 100, 0.8)';
      } else if ((a >= 23 && a <= 32) || (b >= 23 && b <= 32)) {
        // Legs - orange
        ctx.strokeStyle = 'rgba(255, 150, 0, 0.8)';
      } else {
        // Torso and others - red
        ctx.strokeStyle = 'rgba(255, 50, 50, 0.8)';
      }

      ctx.moveTo(pointA.x * width, pointA.y * height);
      ctx.lineTo(pointB.x * width, pointB.y * height);
      ctx.stroke();
    }

    // Draw landmarks (joints)
    for (let i = 0; i < landmarks.length; i++) {
      const point = landmarks[i];
      if (point.visibility < 0.3) continue; // Skip low confidence points

      ctx.beginPath();

      // Different colors for different landmarks
      if (i <= 10) {
        // Face landmarks - light blue
        ctx.fillStyle = 'rgba(100, 200, 255, 1)';
      } else if (i >= 11 && i <= 16) {
        // Upper body - green
        ctx.fillStyle = 'rgba(0, 255, 100, 1)';
      } else if (i >= 23 && i <= 32) {
        // Lower body - orange
        ctx.fillStyle = 'rgba(255, 150, 0, 1)';
      } else {
        // Others - red
        ctx.fillStyle = 'rgba(255, 50, 50, 1)';
      }

      // Draw white outline for better visibility
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.arc(point.x * width, point.y * height, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, []);

  // Main detection loop
  const runDetection = useCallback((landmarker, video, canvas) => {
    const ctx = canvas.getContext('2d');
    if (!ctx || !video) return;

    // Ensure canvas size matches DISPLAYED video dimensions (not native resolution)
    // This ensures the skeleton overlay aligns with what the user sees on screen
    const displayWidth = video.clientWidth;
    const displayHeight = video.clientHeight;

    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }

    // Calculate video content area (accounting for letterboxing from object-contain)
    const videoAspectRatio = video.videoWidth / video.videoHeight;
    const displayAspectRatio = displayWidth / displayHeight;

    let videoContentWidth, videoContentHeight, offsetX, offsetY;

    if (videoAspectRatio > displayAspectRatio) {
      // Video is wider - letterboxing on top/bottom
      videoContentWidth = displayWidth;
      videoContentHeight = displayWidth / videoAspectRatio;
      offsetX = 0;
      offsetY = (displayHeight - videoContentHeight) / 2;
    } else {
      // Video is taller - pillarboxing on left/right
      videoContentWidth = displayHeight * videoAspectRatio;
      videoContentHeight = displayHeight;
      offsetX = (displayWidth - videoContentWidth) / 2;
      offsetY = 0;
    }

    try {
      // Detect poses
      const result = landmarker.detectForVideo(video, performance.now());
      const landmarks = result?.landmarks?.[0];
      const worldLandmarks = result?.worldLandmarks?.[0]; // 3D coordinates!

      if (landmarks && landmarks.length > 0) {
        // Filter out background people by checking visibility and position consistency
        const avgVisibility = landmarks.reduce((sum, l) => sum + l.visibility, 0) / landmarks.length;

        // Calculate center point (average of shoulders and hips)
        const L_SHOULDER = 11, R_SHOULDER = 12, L_HIP = 23, R_HIP = 24;
        const poseCenter = {
          x: (landmarks[L_SHOULDER].x + landmarks[R_SHOULDER].x + landmarks[L_HIP].x + landmarks[R_HIP].x) / 4,
          y: (landmarks[L_SHOULDER].y + landmarks[R_SHOULDER].y + landmarks[L_HIP].y + landmarks[R_HIP].y) / 4,
        };

        // Check if this detection is valid
        let isValidDetection = avgVisibility >= 0.5; // Minimum confidence threshold

        // If we have a previous position, check if movement is reasonable (not jumping to background person)
        // BUT: if we haven't detected anyone for a while (scene change), accept the new position
        if (lastValidPoseCenter.current && isValidDetection && framesWithoutDetection.current < 15) {
          const dx = poseCenter.x - lastValidPoseCenter.current.x;
          const dy = poseCenter.y - lastValidPoseCenter.current.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          // If person "jumped" more than 30% of frame width, it's probably a different person
          if (distance > 0.3) {
            isValidDetection = false;
          }
        }

        if (!isValidDetection) {
          // Skip this detection - likely a background person
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          framesWithoutDetection.current += 1;
          rafRef.current = requestAnimationFrame(() => runDetection(landmarker, video, canvas));
          return;
        }

        // Reset the counter - we found a valid person
        framesWithoutDetection.current = 0;

        // Update last valid position
        lastValidPoseCenter.current = poseCenter;

        // Calculate torso vector and angles
        const torso = torsoVector(landmarks);
        if (torso) {
          const leanAngleValue = angleBetween(torso, REFERENCE_VECTORS.VERTICAL);
          const slopeAngleValue = angleBetween(torso, REFERENCE_VECTORS.SLOPE);

          if (leanAngleValue !== null) {
            setLeanAngle(Number(leanAngleValue.toFixed(1)));
          }
          if (slopeAngleValue !== null) {
            setSlopeAngle(Number(slopeAngleValue.toFixed(1)));
          }
        }

        // Draw pose on canvas - inline to avoid dependency issues
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const connections = getPoseConnections();

        // Calculate responsive sizes based on display width
        // Mobile (< 640px): smaller sizes
        // Tablet (640-1024px): medium sizes
        // Desktop (> 1024px): larger sizes
        const lineWidth = displayWidth < 640 ? 1.5 : displayWidth < 1024 ? 2 : 3;
        const dotRadius = displayWidth < 640 ? 1.5 : displayWidth < 1024 ? 2.5 : 4;
        const dotOutlineWidth = displayWidth < 640 ? 0.5 : displayWidth < 1024 ? 1 : 1.5;

        // Draw connections (skeleton lines)
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (const [a, b] of connections) {
          const pointA = landmarks[a];
          const pointB = landmarks[b];

          if (!pointA || !pointB) continue;
          if (pointA.visibility < 0.3 || pointB.visibility < 0.3) continue;

          ctx.beginPath();

          // Different colors for different body parts
          if (a <= 10 && b <= 10) {
            ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
          } else if ((a >= 11 && a <= 16) || (b >= 11 && b <= 16)) {
            ctx.strokeStyle = 'rgba(0, 255, 100, 0.8)';
          } else if ((a >= 23 && a <= 32) || (b >= 23 && b <= 32)) {
            ctx.strokeStyle = 'rgba(255, 150, 0, 0.8)';
          } else {
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.8)';
          }

          // Map normalized landmarks to video content area (accounting for letterboxing)
          const x1 = pointA.x * videoContentWidth + offsetX;
          const y1 = pointA.y * videoContentHeight + offsetY;
          const x2 = pointB.x * videoContentWidth + offsetX;
          const y2 = pointB.y * videoContentHeight + offsetY;

          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        // Draw landmarks (joints)
        for (let i = 0; i < landmarks.length; i++) {
          const point = landmarks[i];
          if (point.visibility < 0.3) continue;

          ctx.beginPath();

          if (i <= 10) {
            ctx.fillStyle = 'rgba(100, 200, 255, 1)';
          } else if (i >= 11 && i <= 16) {
            ctx.fillStyle = 'rgba(0, 255, 100, 1)';
          } else if (i >= 23 && i <= 32) {
            ctx.fillStyle = 'rgba(255, 150, 0, 1)';
          } else {
            ctx.fillStyle = 'rgba(255, 50, 50, 1)';
          }

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = dotOutlineWidth;

          // Map normalized landmarks to video content area (accounting for letterboxing)
          const x = point.x * videoContentWidth + offsetX;
          const y = point.y * videoContentHeight + offsetY;

          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // No landmarks detected (black screen, no person, etc.)
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        framesWithoutDetection.current += 1;

        // If we haven't detected anyone for 15+ frames (~250ms at 60fps), reset position tracking
        // This allows a new person to appear in a different location (scene change)
        if (framesWithoutDetection.current >= 15) {
          lastValidPoseCenter.current = null;
        }
      }
    } catch (error) {
      console.error('❌ Error during pose detection:', error);
    }

    // Schedule next frame
    rafRef.current = requestAnimationFrame(() =>
      runDetection(landmarker, video, canvas)
    );
  }, []);

  // Initialize MediaPipe (call this early, before video plays)
  const initializeMediaPipe = useCallback(async () => {
    if (isReady || isInitializing) return;

    try {
      setIsInitializing(true);
      console.log('🚀 Initializing MediaPipe landmarker...');

      await getLandmarker();

      setIsReady(true);
      setIsInitializing(false);
      console.log('✅ MediaPipe ready for pose detection');
    } catch (error) {
      console.error('❌ Failed to initialize MediaPipe:', error);
      setIsInitializing(false);
      throw error;
    }
  }, [isReady, isInitializing]);

  // Start detection (requires MediaPipe to be initialized first)
  const startDetection = useCallback(async (video, canvas) => {
    if (!isReady) {
      console.warn('⚠️ MediaPipe not ready yet, initializing...');
      await initializeMediaPipe();
    }

    try {
      console.log('🚀 Starting pose detection for video...');
      console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);

      // Reset position tracking when starting new detection
      lastValidPoseCenter.current = null;
      framesWithoutDetection.current = 0;

      const landmarker = await getLandmarker();
      console.log('✅ Landmarker obtained, starting detection loop...');

      rafRef.current = requestAnimationFrame(() =>
        runDetection(landmarker, video, canvas)
      );
    } catch (error) {
      console.error('❌ Failed to start pose detection:', error);
      console.error('Error details:', error.message, error.stack);
    }
  }, [runDetection, isReady, initializeMediaPipe]);

  // Stop detection (preserve angles when pausing)
  const stopDetection = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    // Don't reset angles - keep the last detected values visible
  }, []);

  // Clear angles (for cleanup/reset)
  const clearAngles = useCallback(() => {
    setLeanAngle(null);
    setSlopeAngle(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopDetection();
      clearAngles();
    };
  }, [stopDetection, clearAngles]);

  return {
    initializeMediaPipe,
    startDetection,
    stopDetection,
    clearAngles,
    leanAngle,
    slopeAngle,
    isReady,
    isInitializing,
  };
}