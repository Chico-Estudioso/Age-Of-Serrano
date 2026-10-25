/** Descarga un archivo hecho en el navegador (un JSON de partida, por ejemplo). */
function downloadText(text: string, fileName: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Da el archivo a quien juega: en pantallas táctiles con el menú de compartir
 * del sistema (en el iPad, "Guardar en Archivos" o AirDrop; descargar desde la
 * app instalada no siempre funciona) y, si no lo hay, descargándolo.
 */
export async function saveTextFile(
  text: string,
  fileName: string,
  type = 'application/json',
): Promise<void> {
  const file = new File([text], fileName, { type });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return;
    } catch (error) {
      // Cerrar el menú de compartir no es un error; si falla otra cosa, se descarga.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  downloadText(text, fileName, type);
}
