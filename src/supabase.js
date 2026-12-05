import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = "https://kajsbaujzujcgvruvomw.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_lf3S4lzwq9zzod3mvnqkQA_c2oeYf4e";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Helper to normalize user ID (strictly requires an explicit, non-local identifier)
export const normalizeUserId = (userId) => {
  if (!userId || typeof userId !== 'string') return '';
  const clean = userId.toLowerCase().trim();
  if (!clean || clean === 'user@example.com' || clean === 'local@device.app') {
    return '';
  }
  return clean;
};

// Helper to fetch user data strictly isolated to the given userId
export const fetchUserDataFromSupabase = async (userId) => {
  const targetId = normalizeUserId(userId);
  if (!targetId) return null;

  try {
    const { data, error } = await supabase
      .from('user_data')
      .select('*')
      .eq('id', targetId)
      .maybeSingle();

    if (error) {
      console.warn('Supabase fetch error for id:', targetId, error);
      return null;
    }

    if (data && normalizeUserId(data.id) === targetId) {
      return {
        id: data.id,
        email: data.email,
        updatedAt: data.updated_at || null,
        incomes: Array.isArray(data.incomes) ? data.incomes : [],
        students: Array.isArray(data.students) ? data.students : [],
        withdrawals: Array.isArray(data.withdrawals) ? data.withdrawals : [],
        jobs: Array.isArray(data.jobs) && data.jobs.length > 0 ? data.jobs : null,
        monthlyGoal: data.monthly_goal ? Number(data.monthly_goal) : 0,
        currency: data.currency || 'EGP'
      };
    }
    return null;
  } catch (err) {
    console.error('Supabase fetch exception:', err);
    return null;
  }
};

// Helper to upsert user data strictly to the given userId
export const syncUserDataToSupabase = async (userId, dataPayload, email = '') => {
  const targetId = normalizeUserId(userId);
  if (!targetId) return false;

  try {
    const cleanEmail = normalizeUserId(email) || targetId;
    const updateObj = {
      id: targetId,
      email: cleanEmail,
      updated_at: new Date().toISOString()
    };
    if (dataPayload.incomes !== undefined) updateObj.incomes = dataPayload.incomes;
    if (dataPayload.students !== undefined) updateObj.students = dataPayload.students;
    if (dataPayload.withdrawals !== undefined) updateObj.withdrawals = dataPayload.withdrawals;
    if (dataPayload.jobs !== undefined) updateObj.jobs = dataPayload.jobs;
    if (dataPayload.monthlyGoal !== undefined) updateObj.monthly_goal = dataPayload.monthlyGoal;
    if (dataPayload.currency !== undefined) updateObj.currency = dataPayload.currency;

    const { error } = await supabase
      .from('user_data')
      .upsert(updateObj, { onConflict: 'id' });

    if (error) {
      console.error('Supabase upsert error:', error);
      throw error;
    }
    return true;
  } catch (err) {
    console.error('Failed to sync to Supabase:', err);
    throw err;
  }
};

// Real-time subscription strictly filtered to the active user's row
export const subscribeToSupabaseUserData = (userId, onDataUpdate) => {
  const targetId = normalizeUserId(userId);
  if (!targetId) return () => {};

  const channel = supabase
    .channel(`realtime_user_data_${targetId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'user_data',
        filter: `id=eq.${targetId}`
      },
      (payload) => {
        const row = payload?.new;
        if (!row || normalizeUserId(row.id) !== targetId) return;

        onDataUpdate({
          id: row.id,
          email: row.email,
          updatedAt: row.updated_at || null,
          incomes: Array.isArray(row.incomes) ? row.incomes : [],
          students: Array.isArray(row.students) ? row.students : [],
          withdrawals: Array.isArray(row.withdrawals) ? row.withdrawals : [],
          jobs: Array.isArray(row.jobs) && row.jobs.length > 0 ? row.jobs : null,
          monthlyGoal: row.monthly_goal ? Number(row.monthly_goal) : 0,
          currency: row.currency || 'EGP'
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};
