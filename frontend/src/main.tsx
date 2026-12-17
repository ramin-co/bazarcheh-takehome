import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import QueryProvider from './providers/QueryProvider';
import './styles/main.scss';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryProvider>
      <App />
    </QueryProvider>
  </React.StrictMode>,
);
