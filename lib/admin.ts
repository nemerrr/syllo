const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'habibnemer01@gmail.com,52030689@students.liu.edu.lb').split(',').map(e => e.trim())

export function isAdmin(email: string): boolean {
  return ADMIN_EMAILS.includes(email)
}
