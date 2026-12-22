export function editorRunsLocally(): boolean {
  return process.env.NODE_ENV !== "production";
}
