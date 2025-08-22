import React from 'react';
import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="not-found">
      <h1>404 - 页面未找到</h1>
      <p>抱歉，您访问的页面不存在。</p>
      <div className="actions">
        <Link to="/" className="btn-primary">返回首页</Link>
        <Link to="/compress" className="btn-secondary">视频压缩</Link>
      </div>
    </div>
  );
}

export default NotFound;
