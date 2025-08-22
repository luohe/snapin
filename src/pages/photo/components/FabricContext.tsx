import React, { createContext, useContext, useRef } from 'react';
import { Canvas, FabricImage } from 'fabric';

// 定义Context的类型
interface FabricContextType {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  fabricCanvasRef: React.RefObject<Canvas | null>;
  imageObjectRef: React.RefObject<FabricImage<any, any, any> | null>;
}

// 创建Fabric Context
const FabricContext = createContext<FabricContextType | null>(null);

// Fabric Context Provider组件
export const FabricProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Fabric.js相关引用
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<Canvas>(null);
  const imageObjectRef = useRef<FabricImage<any, any, any>>(null);
  
  return (
    <FabricContext.Provider value={{ canvasRef, fabricCanvasRef, imageObjectRef }}>
      {children}
    </FabricContext.Provider>
  );
};

// 自定义hook用于访问Fabric Context
export const useFabric = (): FabricContextType => {
  const context = useContext(FabricContext);
  if (!context) {
    throw new Error('useFabric must be used within a FabricProvider');
  }
  return context as FabricContextType;
};