import { createContext, createElement, useContext } from 'react'
import type { ReactNode } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

const clientContext = createContext<SupabaseClient | null>(null)

type SupabaseProviderProps = {
    supabase: SupabaseClient;
    children: ReactNode;
}

/**
 * Publishes a `SupabaseClient` instance to `useSupabase()` consumers throughout the tree.
 * Place this near the root of any app that uses Supabase-backed UI components.
 *
 * @param {SupabaseClient} supabase - The initialized Supabase client
 * @param {React.ReactNode} children - Components that call `useSupabase()`
 *
 * @example
 * ```tsx
 * <SupabaseProvider supabase={supabaseClient}>
 *   <App />
 * </SupabaseProvider>
 * ```
 */
export function SupabaseProvider({ supabase, children }: SupabaseProviderProps) {
    return createElement(clientContext.Provider, { value: supabase }, children)
}

/**
 * Returns the `SupabaseClient` from the nearest `SupabaseProvider`.
 * Throws if called outside a `SupabaseProvider`.
 *
 * @example
 * ```ts
 * const supabase = useSupabase();
 * const { data } = await supabase.from('clients').select('*');
 * ```
 */
export function useSupabase() {
    const supabase = useContext(clientContext)

    if (!supabase) {
        throw new Error('Component requires supabase context')
    }
    return supabase
}