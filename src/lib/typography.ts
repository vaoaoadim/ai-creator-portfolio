export function russianText(text: string) {
  return text
    .replace(
      /(?<![\p{L}\p{N}])(а|в|во|и|из|к|ко|на|не|ни|но|о|об|от|по|под|при|про|с|со|у|за|до|без|для|над|или|через|между) +(?=[\p{L}\p{N}])/giu,
      '$1\u00a0',
    )
    .replace(/(\p{L}) +(?=\p{Lu}\.(?:\s|$))/gu, '$1\u00a0')
    .replace(/(?<=\p{L})-(?=\p{L})/gu, '\u2011');
}
