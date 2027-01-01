import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-800.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/hud.css';
import './styles/theme.css';
import './styles/city.css';
import './styles/squad.css';
import App from './App.jsx';
import { initInstall } from './game/core/install.js';

document.fonts?.load('40px "Lilita One"'); // the signs on the race course need it too
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
initInstall();
createRoot(document.getElementById('root')).render(<App />);
