import { SupabaseClient } from "@supabase/supabase-js";

export interface authPageProps {
    supabase: SupabaseClient;
    signUp?: boolean;
    signIn?: boolean;
    forgotPassword?: boolean;
}