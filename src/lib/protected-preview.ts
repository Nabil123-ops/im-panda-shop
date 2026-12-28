// Composite into the pixels before upload so the preview stays marked outside the shop.
export async function protectedPreview(file: File) {
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const w = img.naturalWidth,
      h = img.naturalHeight;
    if (!w || !h || w * h > 60000000) throw new Error("Use a smaller image, up to 60 megapixels.");
    const scale = Math.min(1, 1440 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Preview unavailable. Try another browser.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const unit = Math.max(9, Math.min(canvas.width, canvas.height) / 36);
    const radius = Math.hypot(canvas.width, canvas.height) / 2;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 8);
    ctx.font = "bold " + unit + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "rgba(0,0,0,.19)";
    ctx.lineWidth = unit / 13;
    ctx.fillStyle = "rgba(255,255,255,.35)";
    const rows = Math.ceil(radius / (unit * 9)),
      cols = Math.ceil(radius / (unit * 15));
    for (let i = -rows; i <= rows; i++) {
      for (let j = -cols; j <= cols; j++) {
        const x = (j + (i % 2) * 0.5) * unit * 15,
          y = i * unit * 9;
        ctx.strokeText("© Im Panda Shop", x, y);
        ctx.fillText("© Im Panda Shop", x, y);
      }
    }
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.86),
    );
    if (!blob) throw new Error("Could not create a protected preview.");
    return new File([blob], blob.type === "image/webp" ? "preview.webp" : "preview.png", {
      type: blob.type,
    });
  } finally {
    URL.revokeObjectURL(source);
  }
}
