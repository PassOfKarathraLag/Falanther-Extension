// Resume un almacén C2PA. Que no haya credenciales no significa que sea real ni falso.
export function summarize(store: any): string[] {
  const m = store?.manifests?.[store.active_manifest];
  if (!m) return ['Sin credenciales. No se puede saber su origen.'];
  const all = JSON.stringify(store.manifests);
  const by = m.claim_generator_info?.[0]?.name ?? m.claim_generator ?? 'no indicado';
  const invalid = store.validation_state === 'Invalid';
  return [
    invalid ? '⚠️ Las credenciales no son válidas: el archivo pudo cambiar.' : 'Tiene credenciales de contenido.',
    /trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia/i.test(all) ? '🤖 Declara que se usó IA.' : 'No declara uso de IA. Eso no garantiza que no la haya.',
    `Creado o editado con: ${by}`,
    `Firmado por: ${m.signature_info?.issuer ?? 'no indicado'}`,
    ...(store.validation_state === 'Trusted' ? [] : ['La identidad del firmante no está verificada.']),
  ];
}
