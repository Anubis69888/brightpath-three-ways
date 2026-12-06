const AUTH_REDIRECT_KEY = "cb_auth_redirect";

export function safeAuthPath(path: string | undefined): string {
  return path && path.startsWith("/") && !path.startsWith("//") ? path : "/home";
}

export function rememberAuthRedirect(path: string | undefined) {
  sessionStorage.setItem(AUTH_REDIRECT_KEY, safeAuthPath(path));
}

export function consumeAuthRedirect(): string {
  const target = safeAuthPath(sessionStorage.getItem(AUTH_REDIRECT_KEY) ?? undefined);
  sessionStorage.removeItem(AUTH_REDIRECT_KEY);
  return target;
}
