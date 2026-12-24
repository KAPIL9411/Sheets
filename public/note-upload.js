/* Phone upload page for handwritten solution photos and chapter revision
   sheet pages. Opened by scanning a QR code in the main app (question QR or
   chapter revision sheet QR). Lets the user crop unwanted area, compresses
   the photo on the phone, then uploads the JPEG to D1. */
(function () {
  "use strict";

  const TARGET_BYTES = 100 * 1024;
  const MAX_DIMENSION = 1400;
  const MIN_QUALITY = 0.45;
  const MIN_CROP = 0.15;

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
  const cropStage = $("cropStage");
  const cropFrame = $("cropFrame");
  const cropImg = $("cropImg");
  const cropSelection = $("cropSelection");
  const cropUseBtn = $("cropUseBtn");
  const cropCancelBtn = $("cropCancelBtn");

  const params = new URLSearchParams(window.location.search);
  const token = params.get("t") || "";
  const isRevision = params.get("k") === "revision";
  const uploadEndpoint = isRevision ? "/api/revision-sheet" : "/api/note-image";
  let busy = false;
  let cropOpen = false;
  let previewUrl = "";
  let pending = null;
  let crop = { x: 0, y: 0, w: 1, h: 1 };
  let drag = null;

  function tokenValid() {
    return /^[a-f0-9]{64}$/.test(token);
  }

  function setStatus(text, kind) {
    statusEl.textContent = text || "";
    statusEl.className = `status${kind ? ` is-${kind}` : ""}`;
  }

  function setBusy(next) {
    busy = next;
    input.disabled = next || cropOpen || !tokenValid();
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

  function closeBitmap(bitmap) {
    if (bitmap && typeof bitmap.close === "function") {
      try {
        bitmap.close();
      } catch (error) {
        /* Already closed. */
      }
    }
  }

  function canvasToBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not compress the photo."));
      }, "image/jpeg", quality);
    });
  }

  async function compressPhoto(bitmap, cropRect) {
    const sourceWidth = bitmap.width || bitmap.naturalWidth;
    const sourceHeight = bitmap.height || bitmap.naturalHeight;
    if (!sourceWidth || !sourceHeight) throw new Error("This photo could not be read. Try taking it again.");

    const rect = cropRect || { x: 0, y: 0, w: 1, h: 1 };
    const sx = rect.x * sourceWidth;
    const sy = rect.y * sourceHeight;
    const sw = Math.max(1, rect.w * sourceWidth);
    const sh = Math.max(1, rect.h * sourceHeight);

    let scale = Math.min(1, MAX_DIMENSION / Math.max(sw, sh));
    let quality = 0.82;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Photo compression is not supported on this browser.");

    let blob = null;
    for (let attempt = 0; attempt < 14; attempt += 1) {
      const width = Math.max(1, Math.round(sw * scale));
      const height = Math.max(1, Math.round(sh * scale));
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height);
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
    const response = await fetch(`${uploadEndpoint}?token=${encodeURIComponent(token)}`, {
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

  // ── Crop editor ────────────────────────────────────────────────────────

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function renderCropSelection() {
    cropSelection.style.left = `${crop.x * 100}%`;
    cropSelection.style.top = `${crop.y * 100}%`;
    cropSelection.style.width = `${crop.w * 100}%`;
    cropSelection.style.height = `${crop.h * 100}%`;
  }

  function resetCropper() {
    cropOpen = false;
    drag = null;
    crop = { x: 0, y: 0, w: 1, h: 1 };
    cropStage.classList.add("hidden");
    cropImg.removeAttribute("src");
    renderCropSelection();
    if (pending) {
      if (pending.url) URL.revokeObjectURL(pending.url);
      closeBitmap(pending.bitmap);
      pending = null;
    }
  }

  async function openCropper(file, bitmap) {
    const url = URL.createObjectURL(file);
    try {
      await new Promise((resolve, reject) => {
        cropImg.onload = () => resolve();
        cropImg.onerror = () => reject(new Error("This photo could not be opened. Try taking it again."));
        cropImg.src = url;
      });
    } catch (error) {
      URL.revokeObjectURL(url);
      closeBitmap(bitmap);
      throw error;
    }
    pending = { bitmap, url };
    cropOpen = true;
    crop = { x: 0, y: 0, w: 1, h: 1 };
    renderCropSelection();
    cropStage.classList.remove("hidden");
    label.classList.add("hidden");
    hint.classList.add("hidden");
    savedBox.classList.remove("is-visible");
    previewBox.classList.add("hidden");
    meta.classList.add("hidden");
    retakeBtn.classList.add("hidden");
    setStatus("");
    setBusy(false);
  }

  function onCropPointerDown(event) {
    if (!cropOpen || busy) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const handle = event.target.closest("[data-handle]");
    const mode = handle ? handle.getAttribute("data-handle") : "move";
    const rect = cropFrame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    drag = {
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect,
      start: { x: crop.x, y: crop.y, w: crop.w, h: crop.h },
    };
    if (typeof cropSelection.setPointerCapture === "function") {
      try {
        cropSelection.setPointerCapture(event.pointerId);
      } catch (error) {
        /* Pointer capture is optional. */
      }
    }
    event.preventDefault();
  }

  function onCropPointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { rect, mode, start } = drag;
    const dx = (event.clientX - drag.startX) / rect.width;
    const dy = (event.clientY - drag.startY) / rect.height;
    if (mode === "move") {
      crop = {
        x: clamp(start.x + dx, 0, 1 - start.w),
        y: clamp(start.y + dy, 0, 1 - start.h),
        w: start.w,
        h: start.h,
      };
    } else {
      let left = start.x;
      let top = start.y;
      let right = start.x + start.w;
      let bottom = start.y + start.h;
      if (mode.includes("l")) left = clamp(start.x + dx, 0, right - MIN_CROP);
      if (mode.includes("r")) right = clamp(start.x + start.w + dx, left + MIN_CROP, 1);
      if (mode.includes("t")) top = clamp(start.y + dy, 0, bottom - MIN_CROP);
      if (mode.includes("b")) bottom = clamp(start.y + start.h + dy, top + MIN_CROP, 1);
      crop = { x: left, y: top, w: right - left, h: bottom - top };
    }
    renderCropSelection();
    event.preventDefault();
  }

  function onCropPointerEnd(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag = null;
  }

  // ── Photo flow ─────────────────────────────────────────────────────────

  async function handleFile(file) {
    if (busy || cropOpen || !file || !tokenValid()) return;
    savedBox.classList.remove("is-visible");
    setBusy(true);
    try {
      setStatus("Opening photo…", "busy");
      const bitmap = await loadBitmap(file);
      setStatus("");
      await openCropper(file, bitmap);
    } catch (error) {
      setBusy(false);
      hint.classList.remove("hidden");
      setStatus((error && error.message) || "This photo could not be opened. Try taking it again.", "error");
    } finally {
      input.value = "";
    }
  }

  async function useCroppedPhoto() {
    if (!pending || busy || !cropOpen) return;
    const bitmap = pending.bitmap;
    const rect = { ...crop };
    const url = pending.url;
    pending = null;
    cropOpen = false;
    drag = null;
    cropStage.classList.add("hidden");
    cropImg.removeAttribute("src");
    if (url) URL.revokeObjectURL(url);

    setBusy(true);
    savedBox.classList.remove("is-visible");
    try {
      setStatus("Compressing photo…", "busy");
      const result = await compressPhoto(bitmap, rect);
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
      setStatus(isRevision
        ? "Saved to the chapter revision sheet in your cloud account."
        : "Saved to the question in your cloud account.", "ok");
      hint.textContent = isRevision
        ? "Scan the QR code again to add another page later. Delete pages in the app if needed."
        : "Scan the QR code again to add or replace the photo later.";
      hint.classList.remove("hidden");
    } catch (error) {
      hint.classList.remove("hidden");
      setStatus((error && error.message) || "The photo could not be saved. Try again.", "error");
    } finally {
      closeBitmap(bitmap);
      label.classList.remove("hidden");
      setBusy(false);
      input.value = "";
    }
  }

  function cancelCrop() {
    if (busy) return;
    resetCropper();
    label.classList.remove("hidden");
    hint.classList.remove("hidden");
    setStatus("");
    setBusy(false);
    input.value = "";
    input.click();
  }

  cropSelection.addEventListener("pointerdown", onCropPointerDown);
  cropSelection.addEventListener("pointermove", onCropPointerMove);
  cropSelection.addEventListener("pointerup", onCropPointerEnd);
  cropSelection.addEventListener("pointercancel", onCropPointerEnd);
  cropUseBtn.addEventListener("click", useCroppedPhoto);
  cropCancelBtn.addEventListener("click", cancelCrop);

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (file) handleFile(file);
  });

  retakeBtn.addEventListener("click", () => {
    if (!busy && !cropOpen) input.click();
  });

  if (isRevision) {
    document.title = "Add revision sheet page — SheetsPractice";
    const titleEl = $("pageTitle");
    const leadEl = $("pageLead");
    if (titleEl) titleEl.textContent = "Add revision sheet page";
    if (leadEl) leadEl.textContent = "Take a clear photo of your handwritten revision sheet page. The photo is compressed on this phone and saved to the chapter revision sheet in your cloud account.";
    savedBox.textContent = "Revision sheet page saved to this chapter. You can close this page.";
    retakeBtn.textContent = "Take another page";
  }

  if (!tokenValid()) {
    label.classList.add("hidden");
    hint.classList.add("hidden");
    setStatus(
      isRevision
        ? "This QR code link is not valid. Scan the QR code again from the chapter revision sheet."
        : "This QR code link is not valid. Scan the QR code again from the question.",
      "error"
    );
    return;
  }

  hint.textContent = isRevision
    ? "Tap Open Camera and take a photo of your handwritten revision sheet page."
    : "Tap Open Camera and take a photo of your handwritten solution.";
  setBusy(false);
  setStatus("");
})();
