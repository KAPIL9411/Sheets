/* Phone upload page for handwritten solution photos.
   Opened by scanning the per-question QR code in the main app.
   Compresses the photo on the phone, then uploads the JPEG to D1. */
(function () {
  "use strict";

  const TARGET_BYTES = 100 * 1024;
  const MAX_DIMENSION = 1400;
  const MIN_QUALITY = 0.45;

  const $ = (id) => document.getElementById(id);
  const input = $("photoInput");
  const label = $("cameraLabel");
  const labelText = $("cameraLabelText");
  const hint = $("hintText");
  const statusEl = $("status");
  const savedBox = $("savedBox");
  const previewBox = $("previewBox");
  const previewImg = $("previewImg");
  const meta = $("meta");
  const retakeBtn = $("retakeBtn");

  const token = new URLSearchParams(window.location.search).get("t") || "";
  let busy = false;
  let previewUrl = "";

  function setStatus(text, kind) {
    statusEl.textContent = text || "";
    statusEl.className = `status${kind ? ` is-${kind}` : ""}`;
  }

  function setBusy(next) {
    busy = next;
    input.disabled = next || !/^[a-f0-9]{64}$/.test(token);
    label.setAttribute("aria-disabled", String(input.disabled));
    labelText.textContent = next ? "Saving photo…" : "Open Camera";
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function loadImageElement(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("This photo could not be opened. Try taking it again."));
      };
      image.src = url;
    });
  }

  async function loadBitmap(file) {
    if (typeof createImageBitmap === "function") {
      try {
        return await createImageBitmap(file, { imageOrientation: "from-image" });
      } catch (error) {
        try {
          return await createImageBitmap(file);
        } catch (fallbackError) {
          /* Fall through to the Image element loader. */
        }
      }
    }
    return loadImageElement(file);
  }

  function canvasToBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not compress the photo."));
      }, "image/jpeg", quality);
    });
  }

  async function compressPhoto(file) {
    const bitmap = await loadBitmap(file);
    const sourceWidth = bitmap.width || bitmap.naturalWidth;
    const sourceHeight = bitmap.height || bitmap.naturalHeight;
    if (!sourceWidth || !sourceHeight) throw new Error("This photo could not be read. Try taking it again.");

    let scale = Math.min(1, MAX_DIMENSION / Math.max(sourceWidth, sourceHeight));
    let quality = 0.82;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Photo compression is not supported on this browser.");

    let blob = null;
    for (let attempt = 0; attempt < 14; attempt += 1) {
      const width = Math.max(1, Math.round(sourceWidth * scale));
      const height = Math.max(1, Math.round(sourceHeight * scale));
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      blob = await canvasToBlob(canvas, quality);
      if (blob.size <= TARGET_BYTES) break;
      if (quality > MIN_QUALITY) quality = Math.max(MIN_QUALITY, quality - 0.09);
      else scale *= 0.82;
    }
    if (typeof bitmap.close === "function") bitmap.close();
    if (!blob) throw new Error("Could not compress the photo.");
    return { blob, width: canvas.width, height: canvas.height };
  }

  async function uploadPhoto(blob) {
    const response = await fetch(`/api/note-image?token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "image/jpeg", Accept: "application/json" },
      body: blob,
    });
    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      /* Non-JSON error body from the server. */
    }
    if (!response.ok || !data || !data.ok) {
      throw new Error((data && data.message) || "The photo could not be saved. Try again.");
    }
    return data;
  }

  async function handleFile(file) {
    if (busy || !file) return;
    setBusy(true);
    savedBox.classList.remove("is-visible");
    try {
      setStatus("Compressing photo…", "busy");
      const result = await compressPhoto(file);
      setStatus("Uploading photo…", "busy");
      const data = await uploadPhoto(result.blob);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(result.blob);
      previewImg.src = previewUrl;
      previewBox.classList.remove("hidden");
      retakeBtn.classList.remove("hidden");
      meta.textContent = `${result.width} × ${result.height} px · ${formatBytes(data.byteSize || result.blob.size)} saved`;
      meta.classList.remove("hidden");
      savedBox.classList.add("is-visible");
      setStatus("Saved to the question in your cloud account.", "ok");
      hint.textContent = "Scan the QR code again to add or replace the photo later.";
    } catch (error) {
      setStatus((error && error.message) || "The photo could not be saved. Try again.", "error");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (file) handleFile(file);
  });

  retakeBtn.addEventListener("click", () => {
    if (!busy) input.click();
  });

  if (!/^[a-f0-9]{64}$/.test(token)) {
    label.classList.add("hidden");
    hint.classList.add("hidden");
    setStatus("This QR code link is not valid. Scan the QR code again from the question.", "error");
    return;
  }

  hint.textContent = "Tap Open Camera and take a photo of your handwritten solution.";
  setBusy(false);
  setStatus("");
})();
