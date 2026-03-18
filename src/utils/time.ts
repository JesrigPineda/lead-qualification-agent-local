export function nowIso(): string {
  return new Date().toISOString();
}

export function isBlank(value: string | null | undefined): boolean {
  return !value || value.trim().length === 0;
}
