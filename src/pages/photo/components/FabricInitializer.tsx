import { useEffect, FC } from 'react';
import { useFabric as useInitialization } from '../context/FabricContext';
import { Canvas, FabricImage } from 'fabric';

interface FabricInitializerProps {
  capturedImage: string;
  onInitialized?: (refs: {
    canvasRef: React.RefObject<HTMLCanvasElement>;
    fabricCanvasRef: React.RefObject<Canvas>;
    imageObjectRef: React.RefObject<FabricImage<any, any, any>>;
  }) => void;
}

const FabricInitializer: FC<FabricInitializerProps> = ({ capturedImage, onInitialized }) => {
  const { canvasRef, fabricCanvasRef, imageObjectRef } = useInitialization();
  
  // 初始化Fabric.js画布
  useEffect(() => {
    if (capturedImage && canvasRef.current) {
      // 创建Fabric画布
      const canvas = new Canvas(canvasRef.current, {
        width: 800,
        height: 600,
        backgroundColor: '#f0f0f0'
      });
      
      fabricCanvasRef.current = canvas;
      
      // 加载图片
      FabricImage.fromURL(capturedImage).then((img: FabricImage<any, any, any>) => {
        // 调整图片尺寸以适应画布
        img.scaleToWidth(canvas.width * 0.95);
        img.set({
          originX: 'center',
          originY: 'center',
          left: canvas.width / 2,
          top: canvas.height / 2
        });
        
        canvas.add(img);
        canvas.renderAll();
        imageObjectRef.current = img;
        
        // 通知初始化完成
        if (onInitialized) {
          onInitialized({
            canvasRef: canvasRef as React.RefObject<HTMLCanvasElement>,
            fabricCanvasRef: fabricCanvasRef as React.RefObject<Canvas>,
            imageObjectRef: imageObjectRef as React.RefObject<FabricImage<any, any, any>>
          });
        }
      });
    }
    
    // 清理函数
    return () => {
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
      }
    };
  }, [capturedImage, onInitialized, canvasRef, fabricCanvasRef, imageObjectRef]);
  
  return (
    <div>
      <canvas ref={canvasRef} />
    </div>
  );
};

export default FabricInitializer;