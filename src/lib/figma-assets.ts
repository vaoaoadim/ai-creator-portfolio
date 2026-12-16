const assets = import.meta.glob<string>('../assets/figma/*.{svg,png}', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function figmaAsset(name: string) {
  return (
    assets[`../assets/figma/${name}.svg`] ??
    assets[`../assets/figma/${name}.png`]
  );
}
