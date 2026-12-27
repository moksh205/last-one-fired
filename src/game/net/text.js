// Cleaning names and room codes before anybody sees them.
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => CODE_LETTERS[n % CODE_LETTERS.length]).join('');
export function cleanCode(s) {
  const link = String(s || '').match(/room=([a-z0-9]{5})/i);
  return (link ? link[1] : String(s || '')).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}
export const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
