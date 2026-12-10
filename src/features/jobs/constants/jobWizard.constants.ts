export const JOB_CREATE_WIZARD_STEPS = [
  { key: 'department', label: 'Department' },
  { key: 'job_info', label: 'Job Info' },
  { key: 'consignment', label: 'Container / Consignment' },
  { key: 'costing', label: 'Costing' },
  { key: 'summary', label: 'Summary' },
] as const;

export type JobCreateWizardStepKey = (typeof JOB_CREATE_WIZARD_STEPS)[number]['key'];

/** Door-to-Door create — same wizard chrome as Create Job, different field steps. */
export const D2D_CREATE_WIZARD_STEPS = [
  { key: 'routing', label: 'Routing' },
  { key: 'pickup', label: 'First mile' },
  { key: 'delivery', label: 'Last mile' },
  { key: 'cargo', label: 'Cargo' },
  { key: 'compliance', label: 'Compliance' },
] as const;
