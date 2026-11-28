const ADMIN_EMAILS = ['habibnemer01@gmail.com', '52030689@students.liu.edu.lb']

export function isAdmin(email: string): boolean {
  return ADMIN_EMAILS.includes(email)
}
