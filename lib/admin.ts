const ADMIN_EMAILS = ['habibnemer01@gmail.com']

export function isAdmin(email: string): boolean {
  return ADMIN_EMAILS.includes(email)
}
