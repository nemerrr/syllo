export interface University {
  name: string
  domain: string
  shortName: string
}

const UNIVERSITIES: University[] = [
  { name: 'Lebanese American University', domain: 'lau.edu.lb', shortName: 'LAU' },
  { name: 'Lebanese International University', domain: 'liu.edu.lb', shortName: 'LIU' },
  { name: 'University of Balamand', domain: 'balamand.edu.lb', shortName: 'UOB' },
  { name: 'Balamand', domain: 'balamand.edu.lb', shortName: 'UOB' },
  { name: 'Notre Dame University', domain: 'ndu.edu.lb', shortName: 'NDU' },
  { name: 'Université Saint-Esprit de Kaslik', domain: 'usek.edu.lb', shortName: 'USEK' },
  { name: 'USEK', domain: 'usek.edu.lb', shortName: 'USEK' },
  { name: 'American University of Beirut', domain: 'aub.edu.lb', shortName: 'AUB' },
  { name: 'Université Saint-Joseph', domain: 'usj.edu.lb', shortName: 'USJ' },
  { name: 'Saint Joseph University', domain: 'usj.edu.lb', shortName: 'USJ' },
  { name: 'Beirut Arab University', domain: 'bau.edu.lb', shortName: 'BAU' },
  { name: 'Lebanese University', domain: 'ul.edu.lb', shortName: 'UL' },
  { name: 'Antonine University', domain: 'upa.edu.lb', shortName: 'UA' },
  { name: 'American University of Science and Technology', domain: 'aust.edu.lb', shortName: 'AUST' },
  { name: 'Haigazian University', domain: 'haigazian.edu.lb', shortName: 'HU' },
  { name: 'American University of the Leaders', domain: 'aul.edu.lb', shortName: 'AUL' },
  { name: 'Islamic University of Lebanon', domain: 'iul.edu.lb', shortName: 'IUL' },
  { name: 'Jinan University', domain: 'jinan.edu.lb', shortName: 'JU' },
  { name: 'Holy Spirit University of Kaslik', domain: 'usek.edu.lb', shortName: 'USEK' },
  { name: 'Middle East University', domain: 'meu.edu.lb', shortName: 'MEU' },
]

function findMatch(query: string): University | null {
  const lower = query.toLowerCase().trim()
  return UNIVERSITIES.find(u =>
    lower.includes(u.shortName.toLowerCase()) ||
    lower.includes(u.name.toLowerCase()) ||
    u.name.toLowerCase().includes(lower) ||
    u.shortName.toLowerCase() === lower ||
    lower.includes(u.domain.toLowerCase())
  ) || null
}

export function getUniversityFromEmail(email: string): University | null {
  if (!email) return null
  // e.g. 52030689@students.liu.edu.lb → liu.edu.lb
  const domain = email.split('@')[1] || ''
  return UNIVERSITIES.find(u => domain.endsWith(u.domain)) || null
}

export function getUniversityLogoUrl(universityName: string): string | null {
  if (!universityName) return null
  const match = findMatch(universityName)
  if (!match) return null
  return `https://logo.clearbit.com/${match.domain}`
}

export function getUniversityShortName(universityName: string): string | null {
  if (!universityName) return null
  return findMatch(universityName)?.shortName || null
}
