import { Routes, Route } from 'react-router-dom';
import VideoCompress from '../pages/VideoCompress';
import PhotoCapture from '../pages/photo/PhotoCapture';
import NotFound from '../pages/NotFound';function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<PhotoCapture />} />
      <Route path="/compress" element={<VideoCompress />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}export default AppRoutes;
