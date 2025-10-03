// Firebase Authentication utilities
import { auth as firebaseAuth } from './firebase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import type { User } from '@/types/auth';
import { AUTH_CONFIG } from '@/constants/config';

// Session management
const SESSION_KEY = AUTH_CONFIG.SESSION_KEY;

// Google Auth Provider with account selection
const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
  prompt: 'select_account',
  hd: AUTH_CONFIG.DOMAIN_RESTRICTION.slice(1) // Remove @ from domain
});

class AuthService {
  private currentUser: User | null = null;

  constructor() {
    // Listen to Firebase auth state changes
    onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      if (firebaseUser) {
        this.setUser(firebaseUser);
      } else {
        this.clearUser();
      }
    });
  }

  private async setUser(firebaseUser: FirebaseUser, accessLevel?: string) {
    const user: User = {
      id: firebaseUser.uid,
      email: firebaseUser.email || '',
      name: firebaseUser.displayName || '',
      picture: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(firebaseUser.displayName || 'User')}&background=8FBC8F&color=fff`,
      accessLevel: (accessLevel as 'student' | 'admin' | 'placement_team') || 'student' // Use provided access level or default to student
    };

    this.currentUser = user;
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  private clearUser() {
    this.currentUser = null;
    localStorage.removeItem(SESSION_KEY);
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!firebaseAuth.currentUser || !!localStorage.getItem(SESSION_KEY);
  }

  // Get current user
  getCurrentUser(): User | null {
    if (this.currentUser) {
      return this.currentUser;
    }

    const session = localStorage.getItem(SESSION_KEY);
    if (session) {
      try {
        this.currentUser = JSON.parse(session);
        return this.currentUser;
      } catch {
        return null;
      }
    }
    return null;
  }

  // Sign in with Google
  async signInWithGoogle(): Promise<User> {
    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const firebaseUser = result.user;

      // Strict domain validation - only scaler.com allowed
      if (!firebaseUser.email?.endsWith(AUTH_CONFIG.DOMAIN_RESTRICTION)) {
        await firebaseSignOut(firebaseAuth);
        throw new Error(`Access restricted to ${AUTH_CONFIG.DOMAIN_RESTRICTION} accounts only. Please use your Scaler email to sign in.`);
      }

      // For now, assign default access level (will implement backend check later)
      const accessLevel = 'admin';

      await this.setUser(firebaseUser, accessLevel);
      return this.currentUser!;
    } catch (error: unknown) {
      console.error('Google sign-in error:', error);
      throw new Error((error as Error).message || 'Failed to sign in with Google');
    }
  }

  // Sign out
  async signOut(): Promise<void> {
    try {
      await firebaseSignOut(firebaseAuth);
      this.clearUser();
      window.location.href = '/';
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }

  // Sign out with confirmation
  async signOutWithConfirmation(): Promise<boolean> {
    return new Promise((resolve) => {
      const confirmed = window.confirm('Are you sure you want to sign out?');
      if (confirmed) {
        this.signOut().then(() => resolve(true)).catch(() => resolve(false));
      } else {
        resolve(false);
      }
    });
  }

  // Check if user has admin access
  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.accessLevel === 'admin';
  }

  // Check if user is placement team
  isPlacementTeam(): boolean {
    const user = this.getCurrentUser();
    return user?.accessLevel === 'placement_team' || user?.accessLevel === 'admin';
  }
}

export const auth = new AuthService();