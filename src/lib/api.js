import { supabase, isDemoMode } from './supabase.js';

// Every function returns { data, error }. In Demo Mode writes return error 'DEMO'
// so the UI can never claim something was saved.
const DEMO_ERR = { message: 'DEMO' };
const demoWrite = () => ({ data: null, error: DEMO_ERR });

const DEMO_DONORS = [
  { id: 'demo-1', full_name: 'ডেমো দাতা ১', blood_group: 'O+', upazila: 'Dohar', union_name: 'ডেমো ইউনিয়ন', village_area: 'ডেমো', availability: 'available', is_verified: false },
  { id: 'demo-2', full_name: 'Demo Donor 2', blood_group: 'B+', upazila: 'Nawabganj', union_name: 'Demo Union', village_area: 'Demo', availability: 'unavailable', is_verified: false },
  { id: 'demo-3', full_name: 'Demo Donor 3', blood_group: 'A+', upazila: 'Dohar', union_name: 'Demo Union', village_area: 'Demo', availability: 'available', is_verified: false },
];
const DEMO_AREAS = [
  { id: 'd1', upazila: 'Dohar', name: 'Demo Union (Dohar)', kind: 'union' },
  { id: 'd2', upazila: 'Nawabganj', name: 'Demo Union (Nawabganj)', kind: 'union' },
];
const DEMO_STATS = { total: 3, approved: 3, by_group: { 'O+': 1, 'B+': 1, 'A+': 1 } };

// ---------- public reads ----------
export async function getPublicStats() {
  if (isDemoMode) return { data: DEMO_STATS, error: null, demo: true };
  const { data, error } = await supabase.rpc('public_stats');
  return { data, error };
}

export async function getAreas(upazila, kind = 'union') {
  if (isDemoMode) return { data: DEMO_AREAS.filter((a) => !upazila || a.upazila === upazila), error: null, demo: true };
  let q = supabase.from('areas').select('id,upazila,name,kind').eq('active', true).eq('kind', kind).order('name');
  if (upazila) q = q.eq('upazila', upazila);
  const { data, error } = await q;
  return { data, error };
}

export async function searchDonors(f) {
  if (isDemoMode) {
    const data = DEMO_DONORS.filter((d) =>
      (!f.blood_group || d.blood_group === f.blood_group) &&
      (!f.upazila || d.upazila === f.upazila) &&
      (!f.union || d.union_name.toLowerCase().includes(f.union.toLowerCase())) &&
      (!f.village || d.village_area.toLowerCase().includes(f.village.toLowerCase())) &&
      (!f.availableOnly || d.availability === 'available'));
    return { data, error: null, demo: true };
  }
  let q = supabase.from('public_donors')
    .select('id,full_name,blood_group,upazila,union_name,availability,is_verified')
    .order('is_verified', { ascending: false }).order('full_name').limit(100);
  if (f.blood_group) q = q.eq('blood_group', f.blood_group);
  if (f.upazila) q = q.eq('upazila', f.upazila);
  if (f.union) q = q.ilike('union_name', `%${escapeLike(f.union)}%`);
  if (f.village) q = q.ilike('village_area', `%${escapeLike(f.village)}%`);
  if (f.availableOnly) q = q.eq('availability', 'available');
  const { data, error } = await q;
  return { data, error };
}

export async function getLatestRequests() {
  if (isDemoMode) return { data: [], error: null, demo: true };
  const { data, error } = await supabase.from('public_blood_requests')
    .select('request_code,blood_group,upazila,hospital_name,required_date,units,created_at')
    .order('created_at', { ascending: false }).limit(6);
  return { data, error };
}

const escapeLike = (s) => String(s).replace(/[%_\\]/g, (c) => '\\' + c);

// ---------- public writes (all via validated SECURITY DEFINER RPCs) ----------
export async function submitBloodRequest(p) {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.rpc('submit_blood_request', {
    p_name: p.name, p_phone: p.phone, p_blood_group: p.blood_group, p_upazila: p.upazila,
    p_hospital: p.hospital, p_required_date: p.required_date, p_units: p.units, p_details: p.details || null,
  });
  return { data, error }; // data = request_code
}

export async function sendContactRequest(p) {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.rpc('send_contact_request', {
    p_donor_id: p.donor_id, p_name: p.name, p_phone: p.phone, p_message: p.message || null,
  });
  return { data, error };
}

export async function submitReport(p) {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.rpc('submit_report', {
    p_type: p.type, p_name: p.name || null, p_phone: p.phone || null, p_message: p.message,
  });
  return { data, error };
}

// ---------- donor registration (auth sign-up; a DB trigger creates the donor row) ----------
export async function registerDonor(p) {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.auth.signUp({
    email: p.email, password: p.password,
    options: {
      data: {
        donor: true, full_name: p.full_name, phone: p.phone, blood_group: p.blood_group,
        upazila: p.upazila, union_name: p.union_name, village_area: p.village_area,
        dob: p.dob, last_donation_date: p.last_donation_date || null, availability: p.availability,
        consent_requests: p.consent_requests, consent_privacy: p.consent_privacy,
      },
    },
  });
  if (error) return { data: null, error };
  // Supabase returns an obfuscated user with no identities when the email already exists.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { data: null, error: { message: 'EXISTS' } };
  }
  return { data, error: null };
}

// ---------- donor dashboard ----------
export async function getMyDonor(userId) {
  if (isDemoMode) return { data: null, error: DEMO_ERR };
  const { data, error } = await supabase.from('donors').select('*').eq('user_id', userId).maybeSingle();
  return { data, error };
}

export async function updateMyDonor(id, patch) {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.from('donors').update(patch).eq('id', id).select().single();
  return { data, error };
}

export async function myContactRequests() {
  if (isDemoMode) return { data: [], error: null };
  const { data, error } = await supabase.rpc('my_contact_requests');
  return { data, error };
}

export async function respondContactRequest(id, accept) {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.rpc('respond_contact_request', { p_id: id, p_accept: accept });
  return { data, error };
}

export async function requestMyDeletion() {
  if (isDemoMode) return demoWrite();
  const { data, error } = await supabase.rpc('donor_request_deletion');
  return { data, error };
}

// ---------- admin ----------
export async function adminStats() {
  const { data, error } = await supabase.rpc('admin_stats');
  return { data, error };
}
export async function adminDonors(limit = 200) {
  const { data, error } = await supabase.from('donors').select('*').order('created_at', { ascending: false }).limit(limit);
  return { data, error };
}
export async function adminUpdateDonor(id, { status = null, verified = null, availability = null } = {}) {
  const { data, error } = await supabase.rpc('admin_update_donor', { p_id: id, p_status: status, p_verified: verified, p_availability: availability });
  return { data, error };
}
export async function adminRequests() {
  const { data, error } = await supabase.from('blood_requests').select('*').order('created_at', { ascending: false }).limit(200);
  return { data, error };
}
export async function adminSetRequest(id, status, reason = null) {
  const { data, error } = await supabase.rpc('admin_set_request_status', { p_id: id, p_status: status, p_reason: reason });
  return { data, error };
}
export async function adminReports() {
  const { data, error } = await supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(200);
  return { data, error };
}
export async function adminResolveReport(id, resolved) {
  const { data, error } = await supabase.rpc('admin_resolve_report', { p_id: id, p_resolved: resolved });
  return { data, error };
}
export async function adminAreas() {
  const { data, error } = await supabase.from('areas').select('*').order('upazila').order('name');
  return { data, error };
}
export async function adminAddArea(a) {
  const { data, error } = await supabase.from('areas').insert(a).select().single();
  return { data, error };
}
export async function adminDeleteArea(id) {
  const { error } = await supabase.from('areas').delete().eq('id', id);
  return { error };
}
export async function adminLogs() {
  const { data, error } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100);
  return { data, error };
}
