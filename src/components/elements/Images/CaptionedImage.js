// src/components/captioned-image/CaptionedImage.js
import React from "react";
import ZoomableImage from "./ZoomableImage";
import styles from "./CaptionedImage.module.css";

const CaptionedImage = ({ src, srcDark, alt, title, width, inset = "0%" }) => {
  // The figcaption already names the figure. Giving the image the same text
  // as alt makes screen readers read the caption twice, so a captioned image
  // keeps an empty alt unless the page supplies a different description.
  const imageAlt = title && (!alt || alt === title) ? "" : alt;

  return (
    <figure
      className={styles.imageContainer}
      style={{
        width: width || "auto",
        paddingLeft: inset,
        paddingRight: inset,
        position: "relative",
        display: "inline-block",
      }}
    >
      <ZoomableImage
        src={src}
        srcDark={srcDark}
        alt={imageAlt}
        zoomLabel={title ? `Expand image: ${title}` : undefined}
        className={styles.image}
      />
      {title && <figcaption className={styles.title}>{title}</figcaption>}
    </figure>
  );
};

export default CaptionedImage;
