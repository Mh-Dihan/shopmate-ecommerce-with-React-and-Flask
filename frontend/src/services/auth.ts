export type SocialProvider = 'google' | 'facebook' | 'apple';

/**
 * Initiates the social login flow by redirecting the user to the backend.
 * This ensures the provider (Google/Apple/FB) shows the real account chooser.
 */
export function initiateSocialLogin(provider: SocialProvider, redirectTo: string = '/'): void {
    // Use environment variable for flexibility
    const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

    // This redirection triggers the Passport.js or custom OAuth flow on your server.
    // The backend will then redirect the user to the provider's login page.
    window.location.href = `${API_BASE_URL}/auth/oauth/${provider}/start?redirect=${encodeURIComponent(redirectTo)}`;
}

/**
 * Utility to handle the redirect back from the backend once authentication is successful.
 */
export function handleAuthRedirect(): { token: string | null; error: string | null } {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const error = params.get('error');

    if (token) {
        // Clean up the URL to prevent the token from persisting in history/bookmarks
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    return { token, error };
}