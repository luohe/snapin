import { createContext, useContext, useRef, ReactNode, FC } from 'react';
import { Canvas, FabricImage } from 'fabric';

interface FabricContextType {
 canvasRef: React.RefObject<HTMLCanvasElement | null>;
  fabricCanvasRef: React.RefObject<Canvas | null>;
  imageObjectRef: React.RefObject<FabricImage<any, any, any> | null>;
}

const FabricContext = createContext<FabricContextType | undefined>(undefined);

export const FabricProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<Canvas | null>(null);
  const imageObjectRef = useRef<FabricImage<any, any, any> | null>(null);

  return (
    <FabricContext.Provider value={{ canvasRef, fabricCanvasRef, imageObjectRef }}>
      {children}
    </FabricContext.Provider>
  );
};

export const useFabric = () => {
  const context = useContext(FabricContext);
  if (context === undefined) {
    throw new Error('useFabric must be used within a FabricProvider');
  }
  return context;
};