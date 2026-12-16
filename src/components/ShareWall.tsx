import { useEffect, useState } from "react";
import { wallImage, wallPng } from "../lib/wallImage";
import type { Module } from "../types";
import { Dialog } from "./Dialog";

interface ShareWallProps {
  modules: Module[];
  target: number;
  today: string;
}

const FILE_NAME = "my-degree-wall.png";

/** "Share my wall": a picture of the progress wall, to share or keep (#63). */
export function ShareWall({ modules, target, today }: ShareWallProps) {
  const [open, setOpen] = useState(false);
  const [withGrade, setWithGrade] = useState(false);
  const [picture, setPicture] = useState<{
    key: string;
    blob: Blob | null;
    url: string | null;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const image = wallImage(modules, target, withGrade, today);
  const key = JSON.stringify(image);

  // Draw the picture when the dialog opens, and again when it changes
  useEffect(() => {
    if (!open) return;
    let active = true;
    let url: string | null = null;
    wallPng(JSON.parse(key)).then((blob) => {
      if (!active) return;
      url = blob ? URL.createObjectURL(blob) : null;
      setPicture({ key, blob, url });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, key]);

  const current = picture?.key === key ? picture : null;
  const file =
    current?.blob && new File([current.blob], FILE_NAME, { type: "image/png" });
  const canShare =
    file &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] });

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: image.title });
      setMessage(null);
    } catch (e) {
      // Closing the share sheet is not an error
      if (e instanceof Error && e.name !== "AbortError")
        setMessage(`Sharing did not work. ${e.message}`);
    }
  }

  const description = `Picture of your degree wall: ${image.headline}, ${image.percent}% built${image.grade ? `, ${image.grade.toLowerCase()}` : ""}.`;

  return (
    <>
      <button
        type="button"
        className="button button--ghost button--small"
        onClick={() => {
          setMessage(null);
          setOpen(true);
        }}
      >
        📸 Share my wall
      </button>
      <Dialog
        open={open}
        title="Share my wall"
        onClose={() => setOpen(false)}
        className="dialog--share"
      >
        <div className="share__preview">
          {current?.url ? (
            <img src={current.url} alt={description} />
          ) : current ? (
            <p className="dialog__message">
              This browser cannot draw the picture.
            </p>
          ) : (
            <p className="dialog__message" role="status">
              Drawing…
            </p>
          )}
        </div>
        <label className="share__option">
          <input
            type="checkbox"
            id="share-grade"
            name="share-grade"
            checked={withGrade}
            onChange={(e) => setWithGrade(e.target.checked)}
          />
          Include my grade average
        </label>
        <p className="panel__hint">
          Only the wall, your ECTS and the date are in the picture: no module
          names{withGrade ? "" : " and no grades"}.
        </p>
        {message && (
          <p className="form-alert" role="alert">
            {message}
          </p>
        )}
        <div className="form__actions">
          {current?.url && (
            <a
              className="button button--ghost"
              href={current.url}
              download={FILE_NAME}
            >
              Download
            </a>
          )}
          {canShare && (
            <button
              type="button"
              className="button button--primary"
              onClick={() => void share()}
              data-autofocus
            >
              Share…
            </button>
          )}
        </div>
      </Dialog>
    </>
  );
}
