export const LABELS = {
      design: { name: 'In Progress', color: '#185be2' },
      backend: { name: 'Done', color: '#1bc047' },
      urgent: { name: 'Urgent', color: '#c23525' },
      polish: { name: 'High Priority', color: '#e4a136' },
} as const;

export type LabelId= keyof typeof LABELS;