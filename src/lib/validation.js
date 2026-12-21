export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const UPAZILAS = ['Dohar', 'Nawabganj'];

// Strip control chars and angle brackets, collapse whitespace, trim, cap length.
export function clean(value, max = 200) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

// Accepts 01XXXXXXXXX, +8801XXXXXXXXX, 8801XXXXXXXXX; returns normalized 01XXXXXXXXX or null.
export function normalizeBdPhone(input) {
  const digits = String(input ?? '').replace(/[^\d+]/g, '');
  const m = digits.match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  return m ? m[1] : null;
}

export function ageFromDob(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

// Simple client-side throttle to slow accidental/abusive repeat submits.
export function throttle(key, ms = 30000) {
  try {
    const last = Number(localStorage.getItem('thr_' + key) || 0);
    if (Date.now() - last < ms) return false;
    localStorage.setItem('thr_' + key, String(Date.now()));
  } catch { /* storage unavailable: allow */ }
  return true;
}
