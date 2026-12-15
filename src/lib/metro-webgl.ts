export const metroWebGLOptions: WebGLContextAttributes = {
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
};

export function getMetroWebGLContext(canvas: HTMLCanvasElement) {
  try {
    return canvas.getContext("webgl2", metroWebGLOptions);
  } catch {
    return null;
  }
}

export function supportsMetroWebGL() {
  const context = getMetroWebGLContext(document.createElement("canvas"));
  if (!context) return false;
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}
