import { createContext, createElement, useContext } from 'react'
import type { ReactNode } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

const clientContext = createContext<SupabaseClient | null>(null)

type SupabaseProviderProps = {
    supabase: SupabaseClient;
    children: ReactNode;
}

export function SupabaseProvider({ supabase, children }: SupabaseProviderProps) {
    return createElement(clientContext.Provider, { value: supabase }, children)
}

export function supabaseCtx() {
    const supabase = useContext(clientContext)

    if (!supabase) {
        throw new Error('Component requires supabase context')
    }
    return supabase
}