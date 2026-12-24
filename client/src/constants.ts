export const LABELS = {
      design: { name: 'Design', color: '#5b6b8c' },
      backend: { name: 'Backend', color: '#2f6f5e' },
      urgent: { name: 'Urgent', color: '#c1554a' },
      polish: { name: 'Polish', color: '#e2a33d' },
} as const;

export type LabelId= keyof typeof LABELS;