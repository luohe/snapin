import React, { useRef } from 'react';
import Webcam from 'react-webcam';
import '../pages/photo/PhotoCapture.css';

function WebcamCapture({ onCapture }: { onCapture: (imageSrc: string) => void }) {
  const webcamRef = useRef<Webcam>(null);

  const capture = React.useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (onCapture && imageSrc) {
      onCapture(imageSrc);
    }
  }, [webcamRef, onCapture]);

  return (
    <div className="webcam-container">
      <div className="webcam-wrapper">
        <Webcam
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          videoConstraints={{ facingMode: 'user' }}
          className="webcam-video"
        />
        <button className="capture-button" onClick={capture}>
          拍照
        </button>
      </div>
    </div>
  );
}

export default WebcamCapture;