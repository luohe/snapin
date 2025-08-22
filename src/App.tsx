import { BrowserRouter as Router } from 'react-router-dom';
import AppRoutes from './routes';
import 'antd/dist/reset.css';
import '@arco-design/web-react/dist/css/arco.css';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <main className="main-content">
          <AppRoutes />
        </main>
      </div>
    </Router>
  );
}

export default App;
