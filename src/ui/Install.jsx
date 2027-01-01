import { useUi } from '../game/core/store.js';
import { appleMobile, promptInstall } from '../game/core/install.js';
import { closeSheet } from '../game/index.js';
import Overlay from './Overlay.jsx';

export default function Install() {
  const ready = useUi(s => s.offlineStatus);
  const canPrompt = useUi(s => s.installPrompt);
  const installed = useUi(s => s.installed);
  return (
    <Overlay id="install" title="Install game" onClose={closeSheet} returnTo="#installButton">
      <h2 className="calm">Install game</h2>
      {installed ? <p>Open the game from its app icon.</p> : canPrompt
        ? <button className="b yel" onClick={promptInstall}>Install Last One Fired</button>
        : appleMobile ? <p>In Safari, tap <b>Share</b>, choose <b>Add to Home Screen</b>, then tap <b>Add</b>. Turn on <b>Open as Web App</b> if shown.</p>
        : <p>Open your browser menu and choose <b>Install app</b> or <b>Add to Home screen</b> if available.</p>}
      <p className={'offline-status ' + ready} role="status">{ready === 'ready' ? 'Ready for offline solo play' : ready === 'loading' ? 'Downloading files for offline play…' : 'Offline download is unavailable here'}</p>
      <small className="hint">Playing with friends needs internet.</small>
      <button className="b" onClick={closeSheet}>Done</button>
    </Overlay>
  );
}
