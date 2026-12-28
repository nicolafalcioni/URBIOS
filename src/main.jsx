import React from 'react';
import ReactDOM from 'react-dom/client';
import './avvio';
import App from './App.jsx';
import { bloccaZoom } from './logic/pizzico.js';

bloccaZoom();

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
