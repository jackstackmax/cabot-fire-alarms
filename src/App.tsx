/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { MarketingSite } from './components/MarketingSite';
import { CustomerPortal } from './components/CustomerPortal';

export default function App() {
  const [activeView, setActiveView] = useState<'marketing' | 'portal'>('marketing');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  async function handleSignIn(): Promise<User | null> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      console.error('Google Sign-In failed:', error);
      return null;
    }
  }

  async function handleSignOut(): Promise<void> {
    await signOut(auth);
  }

  function handleJumpToSection(sectionId: string) {
    if (activeView !== 'marketing') {
      setActiveView('marketing');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
        <Navbar
          activeView={activeView}
          isAuthenticated={Boolean(user)}
          onNavigateView={(view) => {
            setActiveView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onJumpToSection={handleJumpToSection}
        />

        {activeView === 'marketing' ? (
          <MarketingSite
            user={user}
            onOpenPortal={() => {
              setActiveView('portal');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRequestGoogleSignIn={handleSignIn}
          />
        ) : (
          <CustomerPortal
            user={user}
            authReady={authReady}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onBackToWebsite={() => {
              setActiveView('marketing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
