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
}

export function formatDirectorateName(codeOrName: string | null | undefined): string {
  if (!codeOrName) return 'Unassigned'
  return DIRECTORATE_LABELS[codeOrName] || codeOrName
}
