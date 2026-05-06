import html2canvas from "html2canvas";

export async function generateTradeImage(element: HTMLElement): Promise<string> {
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: null,
    useCORS: true,
    logging: false,
  });
  return canvas.toDataURL("image/png");
}

export function downloadImage(dataUrl: string, filename = "trade.png") {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}
