export interface OwnerAuthStatus {
  mode: 'locked' | 'setup';
  envConfigured: boolean;
}

export async function fetchOwnerAuthStatus(): Promise<OwnerAuthStatus> {
  const response = await fetch('/api/owner/auth-status');
  const payload = (await response.json().catch(() => ({}))) as Partial<OwnerAuthStatus> & {
    error?: string;
  };
  if (!response.ok || (payload.mode !== 'locked' && payload.mode !== 'setup')) {
    throw new Error(payload.error || 'Unable to verify Owner Console lock status.');
  }
  return {
    mode: payload.mode,
    envConfigured: Boolean(payload.envConfigured),
  };
}

export async function claimOwnerPasscode(passcode: string): Promise<string> {
  const response = await fetch('/api/owner/claim-passcode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    error?: string;
  };
  if (!response.ok || typeof payload.token !== 'string') {
    throw new Error(payload.error || 'Unable to set the Owner Console password.');
  }
  return payload.token;
}

export async function verifyOwnerPasscode(passcode: string): Promise<string> {
  const response = await fetch('/api/owner/verify-passcode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    error?: string;
  };
  if (!response.ok || typeof payload.token !== 'string') {
    throw new Error(payload.error || 'Incorrect Owner Console password.');
  }
  return payload.token;
}

export async function checkOwnerSession(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const response = await fetch('/api/owner/session', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return false;
    const payload = (await response.json().catch(() => ({}))) as { unlocked?: unknown };
    return payload.unlocked === true;
  } catch {
    return false;
  }
}
