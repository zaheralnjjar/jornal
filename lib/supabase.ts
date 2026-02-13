import { createClient } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// هام: قم باستبدال القيم أدناه بمفاتيح مشروعك من Supabase
// IMPORTANT: Replace the values below with your actual Supabase keys
// ------------------------------------------------------------------

const SUPABASE_URL: string = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_KEY: string = 'YOUR_ANON_KEY';

// ------------------------------------------------------------------

let supabaseClient: any = null;

// التحقق من أن القيم ليست افتراضية قبل إنشاء العميل
// Check if values are replaced before creating the client
if (SUPABASE_URL !== 'https://YOUR_PROJECT_ID.supabase.co' && !SUPABASE_URL.includes('your-project-url')) {
  try {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);
  } catch (error) {
    console.warn("Supabase client failed to initialize", error);
  }
}

export const supabase = supabaseClient;

// دالة مساعدة للتحقق مما إذا كان الاتصال بقاعدة البيانات جاهزاً
export const isSupabaseConfigured = () => {
    return supabaseClient !== null;
};