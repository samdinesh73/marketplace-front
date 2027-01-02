'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { User } from '@/types';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              width?: number;
            }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

// Module-level guard so Google GSI is only initialized once across StrictMode remounts & route switches
let initializedClientId: string | null = null;
let activeCredentialHandler: ((credential?: string) => void) | null = null;

interface GoogleSignInButtonProps {
  onSuccess: (user: User) => void;
  label?: 'signin_with' | 'signup_with' | 'continue_with';
}

export function GoogleSignInButton({
  onSuccess,
  label = 'continue_with',
}: GoogleSignInButtonProps) {
  const { loginWithGoogle, notify } = useStore();
  const btnContainerRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  const loginWithGoogleRef = useRef(loginWithGoogle);
  const notifyRef = useRef(notify);
  const [busy, setBusy] = useState(false);

  onSuccessRef.current = onSuccess;
  loginWithGoogleRef.current = loginWithGoogle;
  notifyRef.current = notify;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const handleCredential = async (credential?: string) => {
      if (!credential) {
        notifyRef.current('Google sign-in did not return a credential', 'error');
        return;
      }
      setBusy(true);
      try {
        const user = await loginWithGoogleRef.current(credential);
        onSuccessRef.current(user);
      } catch (err) {
        notifyRef.current(err instanceof Error ? err.message : 'Google sign-in failed', 'error');
      } finally {
        setBusy(false);
      }
    };

    activeCredentialHandler = handleCredential;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !btnContainerRef.current) return;

      if (initializedClientId !== GOOGLE_CLIENT_ID) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            void activeCredentialHandler?.(response.credential);
          },
        });
        initializedClientId = GOOGLE_CLIENT_ID;
      }

      btnContainerRef.current.innerHTML = '';
      const width = Math.min(360, btnContainerRef.current.offsetWidth || 320);
      window.google.accounts.id.renderButton(btnContainerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: label,
        width,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return () => {
        if (activeCredentialHandler === handleCredential) {
          activeCredentialHandler = null;
        }
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initGoogle);
      return () => {
        existingScript.removeEventListener('load', initGoogle);
        if (activeCredentialHandler === handleCredential) {
          activeCredentialHandler = null;
        }
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.body.appendChild(script);

    return () => {
      if (activeCredentialHandler === handleCredential) {
        activeCredentialHandler = null;
      }
    };
  }, [label]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <button
        type="button"
        onClick={() =>
          notify(
            'Add NEXT_PUBLIC_GOOGLE_CLIENT_ID in frontend/.env.local and GOOGLE_CLIENT_ID in backend/.env to enable Google Sign-In',
            'error'
          )
        }
        className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
      >
        <GoogleLogo />
        {label === 'signup_with' ? 'Sign up with Google' : 'Continue with Google'}
      </button>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      <div
        ref={btnContainerRef}
        className={`w-full flex justify-center min-h-[42px] ${busy ? 'opacity-60 pointer-events-none' : ''}`}
      />
      {busy && <p className="text-[11px] text-ink-500 mt-1.5">Signing in with Google...</p>}
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
