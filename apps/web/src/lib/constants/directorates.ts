export const NAFDAC_DIRECTORATES = [
  'CER',
  'DER',
  'F&A',
  'PMS',
  'FSAN',
  'I&ED',
  'DGO',
  'NCS',
  'PID',
  'LED',
  'R & D',
  'PRS',
  'LS-AGULU',
  'LS-KADUNA',
  'PV DIRECTORATE',
  'VBM-VSD',
  'VBM-R&R',
  'ICT',
  'LS-FOOD',
  'LS-DRUG',
  'A-HRM',
  'VMAP',
  'D-FCT',
  'QMS',
  'State Offices',
  'others',
] as const

export type NafdacDirectorate = (typeof NAFDAC_DIRECTORATES)[number]

export const DIRECTORATE_LABELS: Record<string, string> = {
  CER: 'CER - Chemical Evaluation and Research',
  DER: 'DER - Drug Evaluation and Research',
  'F&A': 'F&A - Finance and Accounts',
  PMS: 'PMS - Post-Marketing Surveillance',
  FSAN: 'FSAN - Food Safety and Applied Nutrition',
  'I&ED': 'I&ED - Inspectorate & Enforcement Directorate',
  DGO: "DGO - Director General's Office",
  NCS: 'NCS - Narcotics and Controlled Substances',
  PID: 'PID - Port Inspection Directorate',
  LED: 'LED - Legal Services Directorate',
  'R & D': 'R & D - Research & Development / Registration',
  PRS: 'PRS - Planning, Research and Statistics',
  'LS-AGULU': 'LS-AGULU - Laboratory Services (Agulu)',
  'LS-KADUNA': 'LS-KADUNA - Laboratory Services (Kaduna)',
  'PV DIRECTORATE': 'PV DIRECTORATE - Pharmacovigilance',
  'VBM-VSD': 'VBM-VSD - Veterinary Biologics & Vaccines (VSD)',
  'VBM-R&R': 'VBM-R&R - Veterinary Biologics (R&R)',
  ICT: 'ICT - Information & Communication Technology',
  'LS-FOOD': 'LS-FOOD - Laboratory Services (Food)',
  'LS-DRUG': 'LS-DRUG - Laboratory Services (Drug)',
  'A-HRM': 'A-HRM - Administration & Human Resource Management',
  VMAP: 'VMAP - Veterinary Medicine & Allied Products',
  'D-FCT': 'D-FCT - Directorate FCT',
  QMS: 'QMS - Quality Management System',
  'State Offices': 'State Offices',
  others: 'Others / Specific Unit',
  'DR&R': 'Drug Registration & Regulatory Affairs',
  'FR&RA': 'Food Registration & Regulatory Affairs',
}

const normalizeDirectorateText = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')

const ALIASES: Record<string, string> = {}

function addAliases(canonical: string, aliases: string[]) {
  for (const alias of aliases) ALIASES[normalizeDirectorateText(alias)] = canonical
}

addAliases('DR&R', [
  'DR&R', 'DRR/DRT', 'Drug R&R', 'Drug R & RA', 'Drug Registration and Regulatory Affairs Directorate',
  'Drug Registration and Regulatory Affairs / Regulations', 'Drug Registration and Regulation / LOD',
  'Drug Registration and and Regulatory Affairs / Herbal and Nutraceutical',
  "Drug R&R Isolo / Director's Office", 'DR&R - Drug Registration and Regulatory Affairs',
])
addAliases('FR&RA', [
  'FR&RA', 'FR&RA / MNF', 'Food (R&RA)', 'Food R&RA',
  'Food Registration and Regulatory Affairs / MNF',
  'FR&RA - Food Registration & Regulatory Affairs Directorate',
])
addAliases('F&A', ['Finance and Accounts', 'F&A - Finance and Accounts'])
addAliases('I&ED', ['Inspectorate and Enforcement Directorate', 'I&ED - Inspectorate & Enforcement Directorate'])
addAliases('DGO', ["Director General's Office", 'Director General Office', "DGO - Director General's Office"])
addAliases('ICT', ['Information and Communication Technology', 'ICT - Information & Communication Technology'])
addAliases('LS-FOOD', ['Laboratory Services Food', 'LS FOOD - Laboratory Services Food'])
addAliases('LS-DRUG', ['Laboratory Services Drug', 'LS DRUG - Laboratory Services Drug'])
addAliases('DER', ['Drug Evaluation and Research', 'DER - Drug Evaluation and Research'])
addAliases('CER', ['Chemical Evaluation and Research', 'CER - Chemical Evaluation and Research'])
addAliases('FSAN', ['Food Safety and Applied Nutrition', 'FSAN - Food Safety and Applied Nutrition'])

/** Stable key for grouping and filtering legacy department labels without changing stored staff data. */
export function getDirectorateKey(codeOrName: string | null | undefined): string {
  if (!codeOrName?.trim()) return 'Unassigned'
  const raw = codeOrName.trim()
  const normalized = normalizeDirectorateText(raw)
  if (ALIASES[normalized]) return ALIASES[normalized]

  const compact = normalized.replace(/\s/g, '')
  const canonicalCode = NAFDAC_DIRECTORATES.find((code) => normalizeDirectorateText(code).replace(/\s/g, '') === compact)
  if (canonicalCode) return canonicalCode

  for (const [code, label] of Object.entries(DIRECTORATE_LABELS)) {
    if (normalizeDirectorateText(label) === normalized) return code
  }

  // Legacy rows often contain the official code followed by its expanded name.
  const codePrefix = NAFDAC_DIRECTORATES.find((code) => {
    const codeText = normalizeDirectorateText(code)
    return normalized.startsWith(`${codeText} `)
  })
  return codePrefix || raw.replace(/\s+/g, ' ')
}

export function formatDirectorateName(codeOrName: string | null | undefined): string {
  if (!codeOrName) return 'Unassigned'
  const key = getDirectorateKey(codeOrName)
  return DIRECTORATE_LABELS[key] || key
}
