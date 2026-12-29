import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './ZoomableImage.module.css';

type ZoomModalProps = {
  isOpen: boolean;
  onClose: () => void;
  label?: string;
} & (
  | { src: string; alt?: string; html?: undefined }
  | { html: string; src?: undefined; alt?: undefined }
);

/**
 * Shared full-width "expanded view" modal used by both raster/vector images
 * (`ZoomableImage`) and Mermaid diagrams (`MermaidZoomWrapper`). Renders
 * either an `<img src>` or a raw HTML string (e.g. a serialized, id-rewritten
 * clone of a live Mermaid `<svg>`) inside a native modal `<dialog>`.
 *
 * `showModal()` makes the page inert, keeps focus inside, focuses the close
 * button, closes on Escape, and returns focus to the control that opened it.
 * Clicking anywhere (the backdrop, the content, or the close button) closes it.
 */
export default function ZoomModal(props: ZoomModalProps): JSX.Element | null {
  const { isOpen, onClose, label } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Callers pass an inline onClose; keep the latest without reopening the dialog.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) {
      return;
    }
    dialog.showModal();
    // Fires for every way the dialog closes, including Escape.
    const handleClose = () => onCloseRef.current();
    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  // Images size themselves in CSS (.modalImage): auto width keeps them at or
  // below their natural pixel width, since scaling a screenshot past its
  // native resolution would just blur it. Mermaid's cloned <svg> (the `html`
  // case) has no such ceiling: a viewBox is a coordinate system, not a pixel
  // raster, so it stays crisp at any size and should fill the available
  // space instead of being capped to its "natural" (as-authored) size.
  const svgMaxWidthStyle = { maxWidth: '95vw' };

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.overlay}
      aria-label={label || 'Expanded view'}
      // Light dismiss where supported; the click handler covers other browsers.
      {...({ closedby: 'any' } as Record<string, string>)}
      onClick={() => dialogRef.current?.close()}
    >
      <button type="button" className={styles.close} aria-label="Close expanded view">
        &times;
      </button>
      {props.html !== undefined ? (
        // Diagram colors in custom.css select the svg's own `pele` classes,
        // so they still apply after the SVG is portaled into the modal.
        <div
          className={styles.modalSvgWrapper}
          style={svgMaxWidthStyle}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: props.html }}
        />
      ) : (
        <img src={props.src} alt={props.alt} className={styles.modalImage} />
      )}
    </dialog>,
    document.body
  );
}
