// Updates are built from the locally selected clone and managed by sc assistant.
// Keep the original return shape for the optional client views.
export async function fetchUpdate(): Promise<false | { old: string; version: string; changelog: string }> {
  return false;
}
