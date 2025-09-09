import { ref, onMounted } from 'vue';
import { supabase } from './supabase';
import type { Session, User } from '@supabase/supabase-js';

// Define a reactive object to hold user session and profile
export const userSession = ref<{
    session: Session | null;
    user: User | null;
    profile: any | null; 
}>({
    session: null,
    user: null,
    profile: null,
});

/**
 * A composable function to manage user authentication state.
 * It initializes and listens for auth changes.
 */
export function useAuth() {
    onMounted(() => {
        // Get the initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            userSession.value.session = session;
            userSession.value.user = session?.user ?? null;
            if (session?.user) {
                fetchUserProfile(session.user.id);
            }
        });

        // Listen for changes in authentication state
        const { data: authListener } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                userSession.value.session = session;
                userSession.value.user = session?.user ?? null;
                
                if (event === 'SIGNED_IN' && session?.user) {
                    await fetchUserProfile(session.user.id);
                } else if (event === 'SIGNED_OUT') {
                    userSession.value.profile = null;
                }
            }
        );

        // Return a function to unsubscribe from the listener
        return () => {
            authListener?.subscription.unsubscribe();
        };
    });
}

/**
 * Fetches the user's profile from the 'profiles' table.
 * @param userId - The ID of the user.
 */
async function fetchUserProfile(userId: string) {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) {
        console.error('Error fetching profile:', error.message);
    } else {
        userSession.value.profile = data;
    }
}