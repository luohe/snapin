# 路由模块说明

本项目使用 React Router v6 实现客户端路由功能。

## 目录结构

```
src/
├── components/
│   └── Navigation.jsx          # 导航组件
├── pages/
│   ├── Home.jsx               # 首页
│   ├── About.jsx              # 关于页面
│   ├── VideoCompress.jsx      # 视频压缩页面
│   └── NotFound.jsx           # 404页面
├── routes/
│   └── index.jsx              # 路由配置
└── App.jsx                    # 主应用组件
```

## 路由配置

### 当前路由

- `/` - 首页
- `/compress` - 视频压缩页面
- `/about` - 关于页面
- `*` - 404页面（处理未找到的路由）

### 添加新路由

1. 在 `src/pages/` 目录下创建新的页面组件
2. 在 `src/routes/index.jsx` 中添加新的路由配置

示例：
```jsx
// 在 routes/index.jsx 中添加
<Route path="/new-page" element={<NewPage />} />
```

## 导航组件

`Navigation.jsx` 组件提供了：
- 响应式导航栏
- 当前页面高亮显示
- 移动端适配

## 使用方法

### 基本导航
```jsx
import { Link } from 'react-router-dom';

<Link to="/compress">视频压缩</Link>
```

### 编程式导航
```jsx
import { useNavigate } from 'react-router-dom';

const navigate = useNavigate();
navigate('/compress');
```

### 获取当前路径
```jsx
import { useLocation } from 'react-router-dom';

const location = useLocation();
console.log(location.pathname);
```

## 样式

所有路由相关的样式都在 `src/App.css` 中定义，包括：
- 导航栏样式
- 页面组件样式
- 响应式设计
- 404页面样式

## 扩展建议

1. 添加路由守卫（权限控制）
2. 实现路由懒加载
3. 添加面包屑导航
4. 实现路由动画效果
