import { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { AuthChangeEvent, SupabaseClient, User } from '@supabase/supabase-js';

interface AuthProviderProps {
    children: React.ReactNode;
    supabase: SupabaseClient;
    onCleanup?: (event: AuthChangeEvent) => void;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

/**
 * Provides authentication state (`user` and `loading`) to the component tree via context.
 * Subscribes to Supabase auth state changes and triggers `onCleanup` on sign-out or user deletion.
 * Re-renders children only when the user ID actually changes to minimize churn.
 *
 * @param {React.ReactNode} children - Components that consume auth context
 * @param {SupabaseClient} supabase - The Supabase client instance
 * @param {(event: AuthChangeEvent) => void} [onCleanup] - Optional callback fired on SIGNED_OUT or USER_DELETED
 *
 * @example
 * ```tsx
 * <AuthProvider supabase={supabase} onCleanup={clearLocalState}>
 *   <App />
 * </AuthProvider>
 * ```
 */
export function AuthProvider({ children, supabase, onCleanup }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        // Listen for auth changes
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            const newUser = session?.user ?? null;

            if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
                onCleanup?.(event);
            }

            setUser(prevUser => {
                // Only update if user ID actually changed
                if (prevUser?.id !== newUser?.id) {
                    return newUser;  // Triggers re-render
                }
                return prevUser;     // Prevents re-render
            });
        });

        return () => subscription.unsubscribe();
    }, [supabase, onCleanup]);

    // Memoize the context value to prevent unnecessary re-renders
    const contextValue = useMemo(() => ({
        user,
        loading
    }), [user, loading]);

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}

/**
 * Returns the current auth context: `{ user, loading }`.
 * Must be called inside an `AuthProvider`.
 *
 * @example
 * ```tsx
 * const { user, loading } = useAuth();
 * if (loading) return <Spinner />;
 * if (!user) return <SignIn />;
 * ```
 */
export function useAuth() {
    return useContext(AuthContext);
}