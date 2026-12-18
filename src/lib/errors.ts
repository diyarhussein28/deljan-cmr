/** Turns Supabase / network errors into a German sentence that says what to do. */
export function errorMessage(e: unknown): string {
  const msg =
    e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  const m = msg.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-Mail oder Passwort ist falsch.'
  if (m.includes('email not confirmed')) return 'Bitte bestätige zuerst deine E-Mail-Adresse über den Link in der E-Mail.'
  if (m.includes('signups_disabled') || m.includes('database error saving new user') || m.includes('signups not allowed'))
    return 'Für diese App gibt es bereits ein Konto. Bitte melde dich an.'
  if (m.includes('user already registered')) return 'Diese E-Mail ist bereits registriert. Bitte melde dich an.'
  if (m.includes('failed to fetch') || m.includes('networkerror') || m.includes('load failed'))
    return 'Keine Verbindung zum Server. Prüfe deine Internetverbindung und versuche es erneut.'
  if (m.includes('invalid totp') || m.includes('invalid mfa') || m.includes('mfa_verification_failed') || m.includes('invalid code'))
    return 'Der Code ist falsch oder abgelaufen. Gib den aktuellen Code aus der Authenticator-App ein.'
  if (m.includes('password should be') || m.includes('weak password') || m.includes('weak_password'))
    return 'Das Passwort ist zu schwach. Nimm mindestens 10 Zeichen mit Buchstaben und Zahlen.'
  if (m.includes('same_password') || m.includes('should be different'))
    return 'Das neue Passwort muss sich vom alten unterscheiden.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Zu viele Versuche. Bitte warte ein paar Minuten.'
  if (m.includes('jwt expired') || m.includes('invalid jwt')) return 'Deine Sitzung ist abgelaufen. Bitte melde dich neu an.'
  if (m.includes('payload too large') || m.includes('exceeded the maximum allowed size'))
    return 'Die Datei ist zu groß (maximal 20 MB).'
  if (m.includes('mime type') && m.includes('not supported'))
    return 'Dieser Dateityp wird nicht unterstützt. Erlaubt sind PDF, JPG, PNG, WEBP und HEIC.'
  if (m.includes('row-level security') || m.includes('permission denied'))
    return 'Keine Berechtigung. Melde dich neu an (bei aktivierter 2FA mit Code).'
  return msg || 'Unbekannter Fehler.'
}
