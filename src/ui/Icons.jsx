// Small drawings used on buttons.
const Line = ({ children, w = 3.2, color = 'currentColor', ...rest }) => <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{children}</svg>;
const Solid = ({ children, color = 'currentColor', ...rest }) => <svg viewBox="0 0 24 24" fill={color} aria-hidden="true" {...rest}>{children}</svg>;

export const Left = () => <Line w={5} color="var(--ink)"><path d="M15 4l-8 8 8 8" /></Line>;
export const Right = () => <Line w={5} color="var(--ink)"><path d="M9 4l8 8-8 8" /></Line>;
export const Full = () => <Line w={3.4}><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></Line>;
export const Sound = ({ on }) => <Line w={3}><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="currentColor" />{on ? <path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.200a8.500 8.500 0 0 1 0 11.600" /> : <path d="M17 9.500l5 5M22 9.500l-5 5" />}</Line>;
export const Pencil = () => <Line w={3}><path d="M4 20l1-4.500L15.500 5a2.500 2.500 0 0 1 3.500 3.500L8.500 19z" /></Line>;
export const Gear = () => <Line w={3}><circle cx="12" cy="12" r="3.500" /><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100" /></Line>;
export const Fist = () => <Solid><rect x="3" y="8" width="4.600" height="9" rx="2.300" /><rect x="7.200" y="5" width="4.600" height="8" rx="2.300" /><rect x="11.400" y="4.500" width="4.600" height="8" rx="2.300" /><rect x="15.600" y="5.500" width="4.600" height="8" rx="2.300" /><path d="M4 11h16.200v4.500a5.500 5.500 0 0 1-5.500 5.500H9.500A5.500 5.500 0 0 1 4 15.500z" /></Solid>;
export const Dive = () => <Line w={3.6}><path d="M4 7c7-3 13 1 14 11M12.500 14l5.500 5 4-6" /></Line>;
export const Jump = () => <Line w={4}><path d="M12 20V5M5 11.500L12 4.500l7 7" /></Line>;
export const Boot = () => <Solid><path d="M5 3.500h7.500V11l6.300 2.300A4.500 4.500 0 0 1 21.500 17.500V19H5z" /><rect x="5" y="19.500" width="16.500" height="2.500" rx="1.200" /></Solid>;

export const Aim = () => <Line w={2.8}><circle cx="12" cy="12" r="7" /><path d="M12 2v5M12 17v5M2 12h5M17 12h5" /></Line>;

// For the adventures.
export const Hourglass = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12c0 4.500-3.600 6-4.800 8 1.200 2 4.800 3.500 4.800 8H6c0-4.500 3.600-6 4.800-8C9.600 10 6 8.500 6 4z" fill="#fff6dc" /><path d="M8.300 6.800h7.400c-.8 1.800-2.700 2.900-3.700 4.400-1-1.500-2.900-2.600-3.700-4.400zM12 14.500c1.700 1 3.300 2 4 4.300H8c.7-2.300 2.300-3.300 4-4.300z" fill="#e08a1c" /><path d="M5 3.200h14M5 20.800h14" stroke="#f2b632" strokeWidth="2.600" strokeLinecap="round" /></svg>;
export const Smoke = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="15" r="7" fill="#39407a" stroke="#c6ccf2" strokeWidth="1.600" /><path d="M15.500 9.500l2-2.500" stroke="#c6ccf2" strokeWidth="2.600" strokeLinecap="round" /><path d="M18 6.500c-.5-2 1-3.500 3-3.500" fill="none" stroke="#d9a441" strokeWidth="1.800" strokeLinecap="round" /><circle cx="21" cy="3" r="1.800" fill="#ff9d4a" /><circle cx="8.500" cy="12.500" r="1.700" fill="#aeb8ff" /></svg>;
export const Gem = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 4h11L22 9.500 12 21.500 2 9.500z" fill="#ff3d5a" /><path d="M6.500 4L9 9.500 12 4l3 5.500L17.500 4M2 9.500h20M9 9.500l3 12 3-12" fill="none" stroke="#ffd3da" strokeWidth="1.300" /></svg>;
export const Purse = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7h6c4 3 6 6.500 6 10 0 3-3 4.500-9 4.500S3 20 3 17C3 13.500 5 10 9 7z" fill="#d98a2b" /><path d="M8 3l1.300 4h5.400L16 3l-4 1.500z" fill="#b56a1c" /><circle cx="12" cy="14.500" r="3.400" fill="#ffd84d" /></svg>;
export const Eye = ({ safe }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M2 12c2.500-4.500 6-6.700 10-6.700S19.500 7.500 22 12c-2.500 4.500-6 6.700-10 6.700S4.500 16.500 2 12z" fill="#140f2ecc" />{safe ? <path d="M4 20L20 4" /> : <circle cx="12" cy="12" r="3.200" fill="currentColor" />}</svg>;
export const Star = () => <Solid><path d="M12 2l3 6.600 7 .800-5.200 4.900 1.400 7.200L12 17.900 5.800 21.500l1.400-7.200L2 9.400l7-.8z" /></Solid>;
export const Cord = () => <Line w={3}><path d="M19 3c-3 0-5 2-7 4M12 7c-2.600-1.500-4.500.8-3 2.500s4 .5 2.600 2.500-4.600-.5-5 2 3 1.500 2 4-3.600 2-5 3" /></Line>;
export const Turn = () => <Line w={2.6}><path d="M4 11c0-3 3.600-5 8-5s8 2 8 5-3.600 5-8 5h-2M13 12.500L9.500 16l3.500 3.500" /></Line>;
export const Folder = () => <Solid><path d="M3 5h7l2.3 2.5H21v11H3z" /><path d="M3 11h18" stroke="#29245b" strokeWidth="2" /></Solid>;

// Shift Wars.
export const Reload = () => <Line w={3.2}><path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L20 9.400M20 4v5.400h-5.400" /></Line>;
export const Cart = () => <Line w={2.8}><path d="M2.500 4h3l2.600 10.500h10L20.500 7H7" /><circle cx="9.500" cy="19" r="1.300" /><circle cx="17" cy="19" r="1.300" /></Line>;
export const Hand = () => <Solid><path d="M7 12V5.500a1.500 1.500 0 0 1 3 0V11V3.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V12V7a1.500 1.500 0 0 1 3 0v8c0 4-2.600 7-6.500 7-3.500 0-5-1.500-6.500-4.300L3.500 13.500A1.600 1.600 0 0 1 6 11.700z" /></Solid>;
export const Clock = () => <Line w={2.6}><circle cx="12" cy="13" r="7.500" /><path d="M12 9v4h3M4 6l3-3M20 6l-3-3" /></Line>;
export const Vest = () => <Solid><path d="M7.500 2.500C8 5.500 10 7 12 7s4-1.500 4.500-4.500L20 4v7c-1.300.8-2 2-2 3.500V21H6v-6.500C6 13 5.300 11.800 4 11V4z" /></Solid>;
export function PowerIcon({ kind }) {
  if (kind === 'smoke') return <Solid><circle cx="8" cy="14" r="5" /><circle cx="15.500" cy="13" r="5.500" /><circle cx="12" cy="8.500" r="4.500" /></Solid>;
  if (kind === 'flash') return <Solid><path d="M12 1l2.300 6.700L21 5.500 17 11.300 23 14.500l-6.800.8L17.500 22 12 17.700 6.500 22l1.300-6.700L1 14.500l6-3.200L3 5.500l6.700 2.200z" /></Solid>;
  if (kind === 'wall') return <Solid><rect x="2" y="4" width="9" height="16" rx="1" /><rect x="13" y="4" width="9" height="16" rx="1" /></Solid>;
  return <Solid><path d="M5 8h11v6a5.500 5.500 0 0 1-11 0z" /><path d="M16 9.500h1.500a2.500 2.500 0 0 1 0 5H16" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8 2.500c-1 1.500 1 2 0 3.500M12 2.500c-1 1.500 1 2 0 3.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></Solid>;
}

// One picture for each mode.
export function ModeIcon({ kind }) {
  switch (kind) {
    case 'inbox': return <Folder />;
    case 'race': return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.500v19" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" /><path d="M6.500 3.500h14l-3 4.750 3 4.750h-14z" fill="#fff" /><path d="M6.500 3.500h3.500v3.200H6.500zM13.500 3.500H17v3.200h-3.500zM10 6.700h3.500v3.200H10zM6.500 9.900h3.500V13H6.500zM13.500 9.900H17V13h-3.500z" fill="var(--ink)" /></svg>;
    case 'says': return <Solid><path d="M3 9.500h4L16.500 4v16L7 14.500H3z" /><path d="M7 15l1.500 5.500h3L10.300 16z" /><path d="M19 8.500a5 5 0 0 1 0 7" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" /></Solid>;
    case 'floor': return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.500" y="3" width="8.600" height="8.600" rx="2" fill="#fff" /><rect x="12.900" y="3" width="8.600" height="8.600" rx="2" fill="#fff" /><rect x="2.500" y="13.200" width="8.600" height="8.600" rx="2" fill="#fff" /><rect x="14" y="14.600" width="8" height="8" rx="2" fill="#fff" opacity=".75" transform="rotate(18 18 18.600)" /></svg>;
    case 'ball': return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" fill="#fff" /><path d="M12 7.200l4.500 3.300-1.700 5.300H9.200l-1.700-5.300z" fill="var(--ink)" /><path d="M12 7.200V3M16.500 10.500l4-1.500M14.800 15.800l2.600 3.500M9.200 15.800l-2.600 3.500M7.500 10.500l-4-1.500" stroke="var(--ink)" strokeWidth="1.800" /></svg>;
    case 'cup': return <Solid><path d="M6 3h12v6a6 6 0 0 1-12 0z" /><path d="M6 5H2.800c0 4 1.500 6 4.200 6M18 5h3.200c0 4-1.500 6-4.200 6" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" /><rect x="10.600" y="14" width="2.800" height="4" /><rect x="6.500" y="17.500" width="11" height="3.700" rx="1.500" /></Solid>;
    case 'squad': return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.500" r="7.500" fill="none" stroke="#fff" strokeWidth="2.600" /><path d="M12 9.500v4h3" fill="none" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" /><path d="M3 6.500L7 3M21 6.500L17 3M6.500 20L5 22M17.500 20l1.500 2" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" /></svg>;
    case 'hero': return <Solid><path d="M12 1.500l9 3v7c0 5.500-3.700 9-9 11-5.300-2-9-5.500-9-11v-7z" /><path d="M12 6l1.700 3.600 3.900.5-2.900 2.700.8 3.900L12 14.800l-3.500 1.900.8-3.900-2.900-2.700 3.900-.5z" fill="var(--ink)" /></Solid>;
    case 'gold': return <Solid><path d="M12 1c2.500 2 3.500 3.200 3.500 5h-7C8.500 4.200 9.500 3 12 1zM7 7h10v2.200h-1.500L17 22H7L8.500 9.200H7z" /><path d="M10.600 22v-4a1.400 1.400 0 0 1 2.800 0v4z" fill="var(--ink)" /></Solid>;
    case 'palace': return <Solid><path d="M12 1.500c.6 2 2 3 3.700 4.800 1.700 1.900 2.300 3.200 2.300 5.200H6c0-2 .6-3.300 2.300-5.200C10 4.500 11.400 3.500 12 1.500z" /><path d="M4 13h16v9h-5v-3.500a3 3 0 0 0-6 0V22H4z" /></Solid>;
    case 'night': return <Solid><path d="M14.500 2a9.500 9.500 0 1 0 7.300 13.200A8 8 0 0 1 14.500 2z" /><path d="M19 3l.8 2.200L22 6l-2.200.8L19 9l-.8-2.200L16 6l2.200-.8z" /></Solid>;
    case 'shoot': return <Aim />;
    case 'duck': return <Solid><path d="M14 3.500a4.500 4.500 0 0 1 4.500 4.500l3.500 1.500-3.700 1.300c-.3.8-.8 1.400-1.500 1.900 2 .9 3.200 2.300 3.200 4.100 0 2.800-3.600 4.700-8.500 4.700S3 19.400 3 15.500V11c2 1.700 4 2.300 6.500 1.900A4.500 4.500 0 0 1 14 3.500z" /></Solid>;
    case 'hill': return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.500" fill="none" stroke="#fff" strokeWidth="6" /></svg>;
    default: return <Fist />;
  }
}
