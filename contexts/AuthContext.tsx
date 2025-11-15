import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getAuth, onAuthStateChanged, User as FirebaseUser, signInAnonymously } from 'firebase/auth';
import { firebaseApp, isFirebaseConfigured } from '../services/firebase';
import type { UserRole } from '../types';

interface AuthContextType {
    user: FirebaseUser | null;
    loading: boolean;
    role: UserRole | null;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType>({ 
    user: null, 
    loading: true,
    role: null,
    login: async () => {},
    logout: () => {},
});

export const AuthProvider: React.FC<{children: ReactNode}> = ({ children }) => {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<UserRole | null>(null);

    useEffect(() => {
        // Only set up Firebase listener if a valid config is provided.
        if (!isFirebaseConfigured) {
            setLoading(false);
            return;
        }

        const auth = getAuth(firebaseApp);
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            setUser(firebaseUser);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const login = async (username: string, password: string): Promise<void> => {
        // Step 1: Validate local credentials
        let loggedInRole: UserRole | null = null;
        if (username.toLowerCase() === 'admin' && password === 'admin123') {
            loggedInRole = 'Admin';
        } else if (username.toLowerCase() === 'manager' && password === 'manager123') {
            loggedInRole = 'Manager';
        } else if (username.toLowerCase() === 'finance' && password === 'finance123') {
            loggedInRole = 'Finance Manager';
        } else if (username.toLowerCase() === 'exec' && password === 'exec123') {
            loggedInRole = 'Executive';
        }
        
        if (!loggedInRole) {
            throw new Error("Invalid username or password.");
        }

        // Step 2: Set role to log user in locally. This lets them into the app.
        setRole(loggedInRole);
        
        // Step 3: Attempt to sign in to Firebase only if configured.
        if (isFirebaseConfigured) {
            try {
                const auth = getAuth(firebaseApp);
                if (!auth.currentUser) {
                    await signInAnonymously(auth);
                }
            } catch (error: any) {
                // This will now only trigger for actual connection issues, not invalid keys.
                console.warn("Firebase authentication failed.", error.message);
            }
        }
    };

    const logout = () => {
        setRole(null);
        // Note: We don't sign out the anonymous user from Firebase
        // as we might want to re-use the session if they log back in.
        // If a full sign-out is needed, you would call `signOut(getAuth(firebaseApp))`
    };

    return (
        <AuthContext.Provider value={{ user, loading, role, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);