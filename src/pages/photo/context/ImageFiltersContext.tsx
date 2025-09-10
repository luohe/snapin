import { createContext, useReducer, useContext, ReactNode, FC } from 'react';

// 定义滤镜参数类型接口
export interface FiltersType {
  brightness?: number;
  lightness?: number;
  contrast?: number;
  saturation?: number;
  hue?: number;
  exposure?: number;
  gamma?: number;
  sharpening?: number;
  blur?: number;
  noise?: number;
  pixelate?: number;
  temperature?: number;
  vibrance?: number;
  tint?: number;
  shadows?: number;
  highlights?: number;
  curves?: number[];
  colorBalance?: { red: number; green: number; blue: number };
  grayscale?: boolean;
  invert?: boolean;
  vividness?: number;
  clarity?: number;
  claritySceneType?: 'auto' | 'portrait' | 'landscape' | 'text';
  texture?: number;
}

// 定义action类型
type FilterAction = 
  | { type: 'SET_FILTER'; payload: Partial<FiltersType> }
  | { type: 'RESET_FILTERS' };

// 初始滤镜状态
const initialFilters: FiltersType = {
  brightness: 0,
  lightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  exposure: 0,
  gamma: 1,
  sharpening: 0,
  blur: 0,
  noise: 0,
  pixelate: 0,
  temperature: 0,
  vibrance: 0,
  tint: 0,
  shadows: 0,
  highlights: 0,
  curves: [0, 0, 255, 255],
  colorBalance: { red: 0, green: 0, blue: 0 },
  grayscale: false,
  invert: false,
  vividness: 0,
  clarity: 0,
  claritySceneType: 'auto',
  texture: 0,
};

// Reducer函数处理状态更新
const filterReducer = (state: FiltersType, action: FilterAction): FiltersType => {
  switch (action.type) {
    case 'SET_FILTER':
      return { ...state, ...action.payload };
    case 'RESET_FILTERS':
      return initialFilters;
    default:
      return state;
  }
};

// 定义Context类型
interface ImageFiltersContextType {
  imageFilters: FiltersType;
  setFilter: (payload: Partial<FiltersType>) => void;
  resetFilters: () => void;
}

// 创建Context
const ImageFiltersContext = createContext<ImageFiltersContextType | undefined>(undefined);

export const ImageFiltersProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [imageFilters, dispatch] = useReducer(filterReducer, initialFilters);

  // 封装状态更新方法
  const setFilter = (payload: Partial<FiltersType>) => {
    dispatch({ type: 'SET_FILTER', payload });
  };

  const resetFilters = () => {
    dispatch({ type: 'RESET_FILTERS' });
  };

  return (
    <ImageFiltersContext.Provider value={{ imageFilters, setFilter, resetFilters }}>
      {children}
    </ImageFiltersContext.Provider>
  );
};

export const useImageFilters = () => {
  const context = useContext(ImageFiltersContext);
  if (context === undefined) {
    throw new Error('useImageFilters must be used within an ImageFiltersProvider');
  }
  return context;
};