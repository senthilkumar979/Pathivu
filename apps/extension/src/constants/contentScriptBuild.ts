export function getContentScriptBuildId(): string {
  const manifest = chrome.runtime.getManifest() as chrome.runtime.ManifestV3;
  const files = manifest.content_scripts?.[0]?.js ?? [];
  return files.join('|');
}
