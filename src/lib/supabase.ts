import { createClient } from '@supabase/supabase-js';

// نستخدم المفاتيح التي قدمتها لربط التطبيق بقاعدة بياناتك الحقيقية
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://sxddcrqqqrzzecchcaiz.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_xXPIqTaQnyiiU6ymrV1tIA_hJCNnBs2';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
