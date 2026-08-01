import React, { useEffect, useRef, useState } from 'react';
import { toCanvas } from 'html-to-image';
import { PaperTexture } from '@paper-design/shaders-react';
import { archivedCrumpleParams } from './archivedCrumpleParams';

export function ArchivedNoteCrumple({
  seed,
  surfaceColor,
  captureKey,
  shaderParams = {},
  children,
}) {
  const contentRef = useRef(null);
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);
  const params = archivedCrumpleParams(seed, surfaceColor, shaderParams);

  useEffect(() => {
    let cancelled = false;
    const node = contentRef.current;
    if (!node) return undefined;

    const capture = async () => {
      try {
        const canvas = await toCanvas(node, {
          pixelRatio: Math.min(2, window.devicePixelRatio || 1),
          backgroundColor: params.colorBack,
          cacheBust: true,
        });
        if (cancelled) return;
        const dataUrl = canvas.toDataURL('image/png');
        const img = new Image();
        img.decoding = 'async';
        img.src = dataUrl;
        await img.decode();
        if (!cancelled) {
          setImage(img);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setImage(null);
          setFailed(true);
        }
      }
    };

    capture();
    return () => {
      cancelled = true;
    };
  }, [captureKey, params.colorBack]);

  const showShader = Boolean(image) && !failed;

  return (
    <div className="archived-note-crumple">
      <div
        ref={contentRef}
        className={`archived-note-crumple__content${showShader ? ' archived-note-crumple__content--hidden' : ''}`}
      >
        {children}
      </div>
      {showShader ? (
        <div className="archived-note-crumple__shader" aria-hidden="true">
          <PaperTexture
            image={image}
            width="100%"
            height="100%"
            {...params}
          />
        </div>
      ) : null}
    </div>
  );
}
