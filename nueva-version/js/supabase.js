const SUPABASE_URL =
    'https://hnmyqltoitvbanhhqicl.supabase.co';

const SUPABASE_ANON_KEY =
    'sb_publishable_beVzx5QAv6QNUs4kY7uP2g_hyxugJtc';

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);