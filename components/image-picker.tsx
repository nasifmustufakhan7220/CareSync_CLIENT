"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import DefaultAvatar from "@/components/default-avatar";
import { Button } from "@/components/ui/button";
import { getImageFileError, IMAGE_TYPES } from "@/lib/api/image-upload";

type ImagePickerProps = {
  id: string;
  file: File | null;
  disabled?: boolean;
  onChange: (file: File | null) => void;
};

// Chooses a profile photo and previews it. Nothing is uploaded here: the parent
// uploads the file when the form is submitted.
export default function ImagePicker({ id, file, disabled, onChange }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Free the browser memory of the old preview when it changes or the form closes.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    // Reset the input so the same file can be chosen again after removing it.
    event.target.value = "";
    if (!selected) return;

    const fileError = getImageFileError(selected);
    setError(fileError);
    if (fileError) return;

    setPreviewUrl(URL.createObjectURL(selected));
    onChange(selected);
  }

  function handleRemove() {
    setPreviewUrl(null);
    setError(null);
    onChange(null);
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        Profile photo <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <div className="flex items-center gap-4">
        {file && previewUrl ? (
          // A plain img: next/image cannot optimize a file that is only in the browser.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Selected profile photo"
            className="size-16 shrink-0 rounded-full border border-border object-cover"
          />
        ) : (
          <DefaultAvatar className="size-16 rounded-full border border-border" />
        )}
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            disabled={disabled}
            onChange={handleChange}
            aria-describedby={`${id}-help`}
            className="sr-only"
            tabIndex={-1}
          />
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {file ? "Change photo" : "Choose photo"}
          </Button>
          {file ? (
            <Button type="button" variant="ghost" size="lg" disabled={disabled} onClick={handleRemove}>
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      <p id={`${id}-help`} className="mt-1.5 text-xs text-muted-foreground">
        JPG, PNG or WebP, up to 5 MB. A default picture is used if you skip this.
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
