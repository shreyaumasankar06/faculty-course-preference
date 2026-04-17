import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase credentials missing. PDF upload/viewing may not work.');
}

export const supabase = createClient(
    supabaseUrl || '',
    supabaseAnonKey || ''
);

export const getPublicUrl = (path: string | null) => {
    if (!path) return "";
    const { data } = supabase.storage.from('course-pdfs').getPublicUrl(path);
    return data.publicUrl;
};
