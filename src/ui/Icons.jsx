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

// One picture for each mode.
export function ModeIcon({ kind }) {
  switch (kind) {
    case 'race': return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.500v19" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" /><path d="M6.500 3.500h14l-3 4.750 3 4.750h-14z" fill="#fff" /><path d="M6.500 3.500h3.500v3.200H6.500zM13.500 3.500H17v3.200h-3.500zM10 6.700h3.500v3.200H10zM6.500 9.900h3.500V13H6.500zM13.500 9.900H17V13h-3.500z" fill="var(--ink)" /></svg>;
    case 'says': return <Solid><path d="M3 9.500h4L16.500 4v16L7 14.500H3z" /><path d="M7 15l1.500 5.500h3L10.300 16z" /><path d="M19 8.500a5 5 0 0 1 0 7" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" /></Solid>;
    case 'floor': return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.500" y="3" width="8.600" height="8.600" rx="2" fill="#fff" /><rect x="12.900" y="3" width="8.600" height="8.600" rx="2" fill="#fff" /><rect x="2.500" y="13.200" width="8.600" height="8.600" rx="2" fill="#fff" /><rect x="14" y="14.600" width="8" height="8" rx="2" fill="#fff" opacity=".75" transform="rotate(18 18 18.600)" /></svg>;
    case 'ball': return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" fill="#fff" /><path d="M12 7.200l4.500 3.300-1.700 5.300H9.200l-1.700-5.300z" fill="var(--ink)" /><path d="M12 7.200V3M16.500 10.500l4-1.500M14.800 15.800l2.600 3.500M9.200 15.800l-2.600 3.500M7.500 10.500l-4-1.500" stroke="var(--ink)" strokeWidth="1.800" /></svg>;
    case 'cup': return <Solid><path d="M6 3h12v6a6 6 0 0 1-12 0z" /><path d="M6 5H2.800c0 4 1.500 6 4.200 6M18 5h3.200c0 4-1.500 6-4.200 6" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" /><rect x="10.600" y="14" width="2.800" height="4" /><rect x="6.500" y="17.500" width="11" height="3.700" rx="1.500" /></Solid>;
    case 'shoot': return <Aim />;
    case 'duck': return <Solid><path d="M14 3.500a4.500 4.500 0 0 1 4.500 4.500l3.500 1.500-3.700 1.300c-.3.8-.8 1.400-1.500 1.900 2 .9 3.200 2.300 3.200 4.100 0 2.800-3.600 4.700-8.500 4.700S3 19.400 3 15.500V11c2 1.700 4 2.300 6.500 1.900A4.500 4.500 0 0 1 14 3.500z" /></Solid>;
    case 'hill': return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.500" fill="none" stroke="#fff" strokeWidth="6" /></svg>;
    default: return <Fist />;
  }
}
