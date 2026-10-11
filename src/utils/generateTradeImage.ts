import html2canvas from "html2canvas";

export async function generateTradeImage(element: HTMLElement): Promise<string> {
  const sandbox = document.createElement("div");
  const clone = element.cloneNode(true) as HTMLElement;
  const width = Math.ceil(element.scrollWidth || element.offsetWidth);
  const height = Math.ceil(element.scrollHeight || element.offsetHeight);

  sandbox.style.position = "fixed";
  sandbox.style.left = "0";
  sandbox.style.top = "0";
  sandbox.style.width = `${width}px`;
  sandbox.style.height = `${height}px`;
  sandbox.style.pointerEvents = "none";
  sandbox.style.zIndex = "0";
  sandbox.style.overflow = "visible";

  clone.style.transform = "none";
  clone.style.transformOrigin = "top left";
  clone.style.width = `${width}px`;
  sandbox.appendChild(clone);
  document.body.appendChild(sandbox);

  await document.fonts?.ready;

  try {
  await Promise.all(Array.from(clone.querySelectorAll("img")).map(image => image.decode().catch(() => undefined)));
  const canvas = await html2canvas(clone, {
    scale: 2,
    backgroundColor: null,
    useCORS: true,
    logging: false,
    scrollX: 0,
    scrollY: 0,
    width,
    height,
    windowWidth: width,
    windowHeight: height,
    onclone: (documentClone) => {
      // Backdrop filters capture the page behind the header as black bands.
      // Artwork owns its complete palette and must not inherit hero shaders.
      if (clone.classList.contains("trade-result-art")) {
        documentClone.documentElement.classList.remove("hero-theme", "shader-active");
        documentClone.body.classList.remove("hero-theme", "shader-active");
      }
    },
  });
  return canvas.toDataURL("image/png");
  } finally { sandbox.remove(); }
}

export function downloadImage(dataUrl: string, filename = "trade.png") {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
