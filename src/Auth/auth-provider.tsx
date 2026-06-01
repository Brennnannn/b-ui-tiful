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
 * Provides authentication context to the application.
 * Manages user authentication state and loading status using Supabase auth.
 * Listens for authentication state changes and provides the current user and loading state
 * to child components through the AuthContext.
 *
 * @param {React.ReactNode} children - The child components that will have access to the auth context
 *
 * @example
 * ```tsx
 * <AuthProvider>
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

export function useAuth() {
    return useContext(AuthContext);
}