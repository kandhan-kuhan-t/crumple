import React, { useLayoutEffect, useRef, useState } from 'react';
import { toCanvas } from 'html-to-image';
import { PaperTexture } from '@paper-design/shaders-react';
import { archivedCrumpleParams } from './archivedCrumpleParams';

const imageCache = new Map();
const MAX_CACHED_IMAGES = 50;

function cacheImage(key, image) {
  imageCache.set(key, image);
  if (imageCache.size > MAX_CACHED_IMAGES) imageCache.delete(imageCache.keys().next().value);
}

function cacheKeyFor(captureKey, node) {
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  return `${captureKey}:${node.clientWidth}x${node.clientHeight}@${pixelRatio}`;
}

export function ArchivedNoteCrumple({
  seed,
  surfaceColor,
  captureKey,
  shaderParams = {},
  as: Container = 'div',
  className = '',
  style,
  controls,
  children,
}) {
  const contentRef = useRef(null);
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);
  const params = archivedCrumpleParams(seed, surfaceColor, shaderParams);

  useLayoutEffect(() => {
    let cancelled = false;
    const node = contentRef.current;
    if (!node) return undefined;
    const key = cacheKeyFor(captureKey, node);
    const cachedImage = imageCache.get(key);
    if (cachedImage) {
      setImage(cachedImage);
      setFailed(false);
      return undefined;
    }

    const capture = async () => {
      try {
        const canvas = await toCanvas(node, {
          pixelRatio: Math.min(2, window.devicePixelRatio || 1),
          backgroundColor: params.colorBack,
          cacheBust: true,
        });
        const dataUrl = canvas.toDataURL('image/png');
        const capturedImage = new Image();
        capturedImage.decoding = 'async';
        capturedImage.src = dataUrl;
        await capturedImage.decode();
        if (!cancelled) {
          cacheImage(key, capturedImage);
          setImage(capturedImage);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    capture();
    return () => {
      cancelled = true;
    };
  }, [captureKey, params.colorBack]);

  const showShader = Boolean(image) && !failed;
  const showContent = showShader || failed;

  return (
    <Container
      className={`archived-note-crumple${showShader ? ' archived-note-crumple--ready' : failed ? ' archived-note-crumple--failed' : ' archived-note-crumple--pending'}${className ? ` ${className}` : ''}`}
      style={style}
      aria-busy={showContent ? undefined : true}
    >
      <div
        ref={contentRef}
        className={`archived-note-crumple__content${showShader ? ' archived-note-crumple__content--hidden' : ''}`}
      >
        {children}
      </div>
      {showShader ? (
        <div className="archived-note-crumple__shader" aria-hidden="true">
          <PaperTexture image={image} width="100%" height="100%" {...params} />
        </div>
      ) : null}
      {showContent && controls ? <div className="archived-note-crumple__controls">{controls}</div> : null}
    </Container>
  );
}
