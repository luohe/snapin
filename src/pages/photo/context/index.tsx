import { ReactNode, FC } from 'react';
import { FabricProvider as InitializationProvider, useFabric as useInitialization } from './FabricContext';
import { ImageFiltersProvider, useImageFilters, FiltersType } from './ImageFiltersContext';

// 组合Provider组件
export const PhotoContextProvider: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <InitializationProvider>
      <ImageFiltersProvider>
        {children}
      </ImageFiltersProvider>
    </InitializationProvider>
  );
};

// 导出所有hooks和类型
export { useInitialization, useImageFilters };
export type { FiltersType };
