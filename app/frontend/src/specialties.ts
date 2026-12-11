export interface VisitReason {
  label: string
  hint: string
}

export interface SpecialtyConfig {
  reasons: VisitReason[]
  symptoms: string[]
}

export const DEFAULT_SPECIALTY = 'General practice'

const r = (label: string, hint: string): VisitReason => ({ label, hint })

export const SPECIALTIES: Record<string, SpecialtyConfig> = {
  'General practice': {
    reasons: [r('New Symptom', 'Something started or changed'), r('Follow-Up', 'Back about a known issue'), r('Lab Results', 'Talking through test results'), r('Routine Checkup', 'A regular visit')],
    symptoms: ['Fatigue', 'Pain', 'Headache', 'Brain fog', 'Sleep issues', 'Stomach'],
  },
  Dermatology: {
    reasons: [r('New Skin Change', 'A rash, spot or irritation'), r('Mole Check', 'Something looks different'), r('Follow-Up', 'Back about a known condition'), r('Test Results', 'Biopsy or lab results')],
    symptoms: ['Rash', 'Itching', 'Mole change', 'Acne', 'Dry skin', 'Hair loss'],
  },
  Cardiology: {
    reasons: [r('New Symptom', 'Something started or changed'), r('Follow-Up', 'Back about a known condition'), r('Test Results', 'ECG, echo or lab results'), r('Routine Check', 'A regular heart check')],
    symptoms: ['Palpitations', 'Short of breath', 'Chest discomfort', 'Dizziness', 'Swollen legs', 'Fatigue'],
  },
  Orthopaedics: {
    reasons: [r('New Pain or Injury', 'Something started or happened'), r('Follow-Up', 'Back about a known issue'), r('Imaging Results', 'X-ray or MRI results'), r('Before or After Surgery', 'Preparation or recovery')],
    symptoms: ['Back pain', 'Knee', 'Shoulder', 'Stiffness', 'Numbness', 'Swelling'],
  },
}

SPECIALTIES.Gynaecology = {
  reasons: [],
  symptoms: ['Night sweats', 'Brain fog', 'Irregular periods', 'Fatigue', 'Irritability', 'Pain', 'Headache', 'Sleep issues'],
}

/** "What brings you today?" options, the same for every doctor. */
export const VISIT_TYPES = ['New Symptom', 'Follow-up', 'Routine Checkup']

const KEYWORDS: [string, string][] = [['gyn', 'Gynaecology'], ['derm', 'Dermatology'], ['skin', 'Dermatology'], ['cardio', 'Cardiology'], ['heart', 'Cardiology'], ['ortho', 'Orthopaedics']]

/** Picks the symptom set for a doctor type the patient typed; general practice if nothing matches. */
export function matchSpecialty(text: string): string {
  const t = text.toLowerCase()
  return KEYWORDS.find(([k]) => t.includes(k))?.[1] ?? DEFAULT_SPECIALTY
}

export const STARTER_PROMPTS = ['Help me explain my timeline', 'What tests might come up?', 'What should I not forget to say?']
