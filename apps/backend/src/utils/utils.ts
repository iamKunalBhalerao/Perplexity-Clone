export function sourcesBlock(result: { url: string }[]) {
  return `\n<SOURCES>\n${JSON.stringify(result.map((r) => ({ url: r.url })))}\n</SOURCES>\n`;
}
