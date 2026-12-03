import {
  AUTH_EVENTS,
  acceptInvite,
  getSettings,
  getUser,
  handleAuthCallback,
  login,
  logout,
  oauthLogin,
  onAuthChange,
  refreshSession,
  requestPasswordRecovery,
  signup,
  updateUser
} from '@netlify/identity';

const CACHED_USER_KEY = 'locked_in_cached_user_v1';

function readCachedUser() {
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    if (!user) {
      localStorage.removeItem(CACHED_USER_KEY);
      return;
    }
    localStorage.setItem(
      CACHED_USER_KEY,
      JSON.stringify({
        id: user.id,
        email: user.email || '',
        name: user.name || ''
      })
    );
  } catch {
    // ignore storage errors
  }
}

function friendlyErrorMessage(err) {
  const msg = String(err?.message || err || '');
  const lower = msg.toLowerCase();
  if (lower.includes('invalid_grant') || lower.includes('invalid login') || err?.status === 400) {
    return 'Correo o contraseña incorrectos.';
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'Ese correo ya está registrado. Inicia sesión en su lugar.';
  }
  if (lower.includes('not confirmed') || lower.includes('email not confirmed')) {
    return 'Revisa tu correo y confirma tu cuenta antes de iniciar sesión.';
  }
  if (lower.includes('password') && lower.includes('6')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (err?.status === 404 || lower.includes('not found') || lower.includes('missing identity')) {
    return 'Netlify Identity aún no está activado en tu sitio de Netlify.';
  }
  return msg || 'Ocurrió un error de autenticación. Intenta de nuevo.';
}

const LockedInAuth = {
  AUTH_EVENTS,
  friendlyErrorMessage,

  getCachedUser() {
    return readCachedUser();
  },

  async init() {
    let callbackResult = null;
    let settings = null;
    let identityAvailable = true;
    let user = null;
    let initError = null;

    // 1. Always process URL hash callbacks first (OAuth, confirmation, recovery, invite)
    try {
      callbackResult = await handleAuthCallback();
    } catch (err) {
      initError = friendlyErrorMessage(err);
    }

    // 2. Discover enabled Identity settings & providers dynamically
    if (navigator.onLine) {
      try {
        settings = await getSettings();
      } catch {
        identityAvailable = false;
      }
    }

    // 3. Check active session
    try {
      user = await getUser();
      if (user) {
        writeCachedUser(user);
      } else if (!navigator.onLine) {
        // Allow offline PWA entry if user was already logged in on this device
        user = readCachedUser();
      }
    } catch {
      if (!navigator.onLine) {
        user = readCachedUser();
      }
    }

    return {
      user,
      settings,
      callbackResult,
      identityAvailable,
      error: initError
    };
  },

  async login(email, password) {
    const user = await login(email, password);
    writeCachedUser(user);
    return user;
  },

  async signup(email, password, fullName) {
    const data = fullName ? { full_name: fullName } : undefined;
    const user = await signup(email, password, data);
    const active = await getUser();
    if (active) {
      writeCachedUser(active);
      return { user: active, needsConfirmation: false };
    }
    return { user, needsConfirmation: true };
  },

  async logout() {
    writeCachedUser(null);
    try {
      await logout();
    } catch {
      // Clear local session even if offline
    }
  },

  oauthLogin(provider) {
    return oauthLogin(provider);
  },

  async requestPasswordRecovery(email) {
    return requestPasswordRecovery(email);
  },

  async completePasswordReset(newPassword) {
    const user = await updateUser({ password: newPassword });
    writeCachedUser(user);
    return user;
  },

  async completeInvite(token, password) {
    const user = await acceptInvite(token, password);
    writeCachedUser(user);
    return user;
  },

  onAuthChange(cb) {
    return onAuthChange((event, user) => {
      if (event === AUTH_EVENTS.LOGOUT) writeCachedUser(null);
      else if (user) writeCachedUser(user);
      cb(event, user);
    });
  },

  async pullCloudState() {
    try {
      await refreshSession();
    } catch {
      // continue with existing session
    }
    const res = await fetch('/api/sync', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) {
      const err = new Error(`Sync GET failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  },

  async pushCloudState(state) {
    try {
      await refreshSession();
    } catch {
      // continue with existing session
    }
    const res = await fetch('/api/sync', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ state })
    });
    if (!res.ok) {
      const err = new Error(`Sync PUT failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }
};

window.LockedInAuth = LockedInAuth;
