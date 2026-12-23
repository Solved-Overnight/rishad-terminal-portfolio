import * as THREE from 'three';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, extend, useThree, useFrame } from '@react-three/fiber';
import { useGLTF, useTexture, Environment, Lightformer } from '@react-three/drei';
import { BallCollider, CuboidCollider, Physics, RigidBody, useRopeJoint, useSphericalJoint, useRapier, RigidBodyProps } from '@react-three/rapier';
import { MeshLineGeometry, MeshLineMaterial } from 'meshline';
import { useControls, Leva, folder } from 'leva';
import QRCode from 'qrcode';
import { useTheme } from '../contexts/ThemeContext';
import { Theme } from '../utils/themes';

extend({ MeshLineGeometry, MeshLineMaterial });

declare global {
  namespace JSX {
    interface IntrinsicElements {
      meshLineGeometry: any;
      meshLineMaterial: any;
    }
  }
}

declare module '@react-three/fiber' {
  interface ThreeElements {
    meshLineGeometry: any;
    meshLineMaterial: any;
  }
}

useGLTF.preload('https://assets.vercel.com/image/upload/contentful/image/e5382hct74si/5huRVDzcoDwnbgrKUo1Lzs/53b6dd7d6b4ffcdbd338fa60265949e1/tag.glb');
useTexture.preload('https://assets.vercel.com/image/upload/contentful/image/e5382hct74si/SOT1hmCesOHxEYxL7vkoZ/c57b29c85912047c414311723320c16b/band.jpg');

function useDynamicCardTexture(baseMap: THREE.Texture | null, theme: Theme) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const W = 4096;
    const H = 4096;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    (ctx as any).textRendering = 'geometricPrecision';
    (ctx as any).fontKerning = 'normal';

    const drawCard = (avatarImg?: HTMLImageElement, qrCanvas?: HTMLCanvasElement) => {
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      ctx.scale(2, 2); // Render at 2x crisp 4K resolution
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      (ctx as any).textRendering = 'geometricPrecision';

      // Fill entire atlas with obsidian so beveled card edges never show blurry plastic
      if (baseMap && baseMap.image) {
        ctx.drawImage(baseMap.image as CanvasImageSource, 0, 0, 2048, 2048);
      }
      ctx.fillStyle = '#141518';
      ctx.fillRect(0, 0, 2048, 2048);

      const OBSIDIAN = '#141518';
      const GOLD = '#9A7D44';
      const GOLD_LIGHT = '#B19256';
      const GOLD_DEEP = '#7E6431';
      const GOLD_ACCENT = '#D9BC82';
      const WHITE = '#FFFFFF';

      function roundRect(
        x: number,
        y: number,
        w: number,
        h: number,
        radius: number,
        fill: string | CanvasGradient | CanvasPattern | null,
        stroke: string | null = null,
        strokeWidth = 1
      ) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, w, h, radius);
        } else {
          ctx.moveTo(x + radius, y);
          ctx.lineTo(x + w - radius, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
          ctx.lineTo(x + w, y + h - radius);
          ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
          ctx.lineTo(x + radius, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
          ctx.lineTo(x, y + radius);
          ctx.quadraticCurveTo(x, y, x + radius, y);
          ctx.closePath();
        }
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = strokeWidth;
          ctx.stroke();
        }
      }

      function drawCheckerboard(startX: number, startY: number, width: number, height: number, cell = 136) {
        const cols = Math.ceil(width / cell) + 1;
        const rows = Math.ceil(height / cell) + 1;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const isAlt = (r + c) % 2 === 0;
            ctx.fillStyle = isAlt ? 'rgba(255, 244, 214, 0.045)' : 'rgba(35, 24, 6, 0.075)';
            ctx.fillRect(startX + c * cell, startY + r * cell, cell, cell);
          }
        }
      }

      function setTextShadow(enabled: boolean) {
        if (enabled) {
          ctx.shadowColor = 'rgba(18, 14, 8, 0.34)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 2;
        } else {
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        }
      }

      function drawWrappedText(text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
        const words = text.split(' ');
        let line = '';
        let currY = y;
        for (let n = 0; n < words.length; n++) {
          const testLine = line + (line ? ' ' : '') + words[n];
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, currY);
            line = words[n];
            currY += lineHeight;
          } else {
            line = testLine;
          }
        }
        if (line) {
          ctx.fillText(line, x, currY);
        }
      }

      function drawCoverImage(
        img: HTMLImageElement,
        x: number,
        y: number,
        w: number,
        h: number,
        zoom = 1.22,
        offsetX = 0.01,
        offsetY = 0.0
      ) {
        const imgAspect = img.width / img.height;
        const boxAspect = w / h;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgAspect > boxAspect) {
          sw = img.height * boxAspect;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / boxAspect;
          sy = (img.height - sh) / 2;
        }
        const zoomSw = sw / zoom;
        const zoomSh = sh / zoom;
        const zoomSx = Math.max(0, Math.min(img.width - zoomSw, sx + (sw - zoomSw) / 2 + offsetX * img.width));
        const zoomSy = Math.max(0, Math.min(img.height - zoomSh, sy + (sh - zoomSh) / 2 + offsetY * img.height));

        // Upscale, brighten, lift shadows, and sharpen on an offscreen buffer before alpha-masking
        const offW = Math.round(w * 2);
        const offH = Math.round(h * 2);
        const off = document.createElement('canvas');
        off.width = offW;
        off.height = offH;
        const octx = off.getContext('2d');
        if (octx) {
          octx.imageSmoothingEnabled = true;
          octx.imageSmoothingQuality = 'high';
          octx.drawImage(img, zoomSx, zoomSy, zoomSw, zoomSh, 0, 0, offW, offH);

          try {
            const imgData = octx.getImageData(0, 0, offW, offH);
            const src = new Uint8ClampedArray(imgData.data);
            const dst = imgData.data;
            const sharpenAmt = 0.28;
            const satBoost = 1.12;

            // Deterministic exposure + shadow-lift curve so the portrait reads bright under ACES tone mapping
            const exposureLut = new Uint8ClampedArray(256);
            for (let v = 0; v < 256; v++) {
              const lifted = Math.min(1, (v * 1.18) / 255);
              exposureLut[v] = Math.min(255, Math.round(Math.pow(lifted, 0.72) * 255));
            }

            for (let py = 1; py < offH - 1; py++) {
              const row = py * offW * 4;
              const rowUp = (py - 1) * offW * 4;
              const rowDn = (py + 1) * offW * 4;
              for (let px = 1; px < offW - 1; px++) {
                const i = row + px * 4;
                const r0 = exposureLut[Math.max(0, Math.min(255, Math.round(src[i] + (src[i] - (src[i - 4] + src[i + 4] + src[rowUp + px * 4] + src[rowDn + px * 4]) * 0.25) * sharpenAmt)))];
                const g0 = exposureLut[Math.max(0, Math.min(255, Math.round(src[i + 1] + (src[i + 1] - (src[i - 3] + src[i + 5] + src[rowUp + px * 4 + 1] + src[rowDn + px * 4 + 1]) * 0.25) * sharpenAmt)))];
                const b0 = exposureLut[Math.max(0, Math.min(255, Math.round(src[i + 2] + (src[i + 2] - (src[i - 2] + src[i + 6] + src[rowUp + px * 4 + 2] + src[rowDn + px * 4 + 2]) * 0.25) * sharpenAmt)))];
                const luma = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
                dst[i] = Math.max(0, Math.min(255, Math.round(luma + (r0 - luma) * satBoost)));
                dst[i + 1] = Math.max(0, Math.min(255, Math.round(luma + (g0 - luma) * satBoost)));
                dst[i + 2] = Math.max(0, Math.min(255, Math.round(luma + (b0 - luma) * satBoost)));
              }
            }
            octx.putImageData(imgData, 0, 0);
          } catch {
            // Keep smooth high-quality scaled image if pixel manipulation is unavailable
          }

          // Seamless smoothstep alpha masks: zero color mismatch against upperGrad at any edge
          octx.save();
          octx.globalCompositeOperation = 'destination-in';

          // Left edge alpha feather (blends seamlessly into obsidian left column)
          const leftMaskW = offW * 0.25;
          const leftMask = octx.createLinearGradient(0, 0, leftMaskW, 0);
          leftMask.addColorStop(0, 'rgba(0,0,0,0)');
          leftMask.addColorStop(0.25, 'rgba(0,0,0,0.16)');
          leftMask.addColorStop(0.5, 'rgba(0,0,0,0.50)');
          leftMask.addColorStop(0.75, 'rgba(0,0,0,0.84)');
          leftMask.addColorStop(1, 'rgba(0,0,0,1)');
          octx.fillStyle = leftMask;
          octx.fillRect(0, 0, offW, offH);

          // Top edge alpha feather (blends seamlessly into exact top backdrop color with no hard seam)
          const topMaskH = offH * 0.11;
          const topMask = octx.createLinearGradient(0, 0, 0, topMaskH);
          topMask.addColorStop(0, 'rgba(0,0,0,0)');
          topMask.addColorStop(0.22, 'rgba(0,0,0,0.12)');
          topMask.addColorStop(0.48, 'rgba(0,0,0,0.46)');
          topMask.addColorStop(0.74, 'rgba(0,0,0,0.82)');
          topMask.addColorStop(1, 'rgba(0,0,0,1)');
          octx.fillStyle = topMask;
          octx.fillRect(0, 0, offW, offH);

          octx.restore();

          ctx.drawImage(off, x, y, w, h);
          return;
        }
        ctx.drawImage(img, zoomSx, zoomSy, zoomSw, zoomSh, x, y, w, h);
      }

      // ==========================================
      // FRONT FACE (UV Rect: x:0, y:0, w:1024, h:1546)
      // ==========================================
      const ox = 0;
      const cardW = 1024;
      const cardH = 1546;

      // 1. Upper obsidian backdrop
      const upperGrad = ctx.createLinearGradient(ox, 0, ox, 920);
      upperGrad.addColorStop(0, '#181A1E');
      upperGrad.addColorStop(1, '#111215');
      ctx.fillStyle = upperGrad;
      ctx.fillRect(ox, 0, cardW, cardH);

      // 2. Top-Right Portrait seamlessly alpha-blended flush from y=0 into obsidian backdrop
      if (avatarImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox + 455, 0, 569, 880);
        ctx.clip();

        drawCoverImage(avatarImg, ox + 455, 0, 569, 875, 1.22, 0.01, -0.02);
        ctx.restore();
      }

      // 3. Sweeping upward-right gold wave lower half
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ox, 845);
      ctx.lineTo(ox + 530, 845);
      ctx.bezierCurveTo(ox + 755, 845, ox + 905, 785, ox + cardW, 668);
      ctx.lineTo(ox + cardW, cardH);
      ctx.lineTo(ox, cardH);
      ctx.closePath();

      const lowerGoldGrad = ctx.createLinearGradient(ox, 668, ox, cardH);
      lowerGoldGrad.addColorStop(0, GOLD_LIGHT);
      lowerGoldGrad.addColorStop(0.5, GOLD);
      lowerGoldGrad.addColorStop(1, GOLD_DEEP);
      ctx.fillStyle = lowerGoldGrad;
      ctx.fill();

      ctx.clip();
      drawCheckerboard(ox, 660, cardW, cardH - 660, 128);
      ctx.restore();

      // Top Clip Cutout Slot (restored rounded notch from previous design)
      roundRect(ox + 442, -26, 140, 68, 22, '#050608', '#FF8C00', 6);

      // 4. Top-left brand label & right-pointing triangle
      ctx.fillStyle = WHITE;
      ctx.font = '700 32px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Solved Overnight', ox + 88, 134);

      const triX = ox + 372;
      const triY = 134;
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.moveTo(triX, triY - 12);
      ctx.lineTo(triX + 20, triY);
      ctx.lineTo(triX, triY + 12);
      ctx.closePath();
      ctx.fill();

      // 5. Gold corner triangle behind stacked name
      ctx.fillStyle = GOLD_ACCENT;
      ctx.beginPath();
      ctx.moveTo(ox + 88, 286);
      ctx.lineTo(ox + 224, 286);
      ctx.lineTo(ox + 88, 422);
      ctx.closePath();
      ctx.fill();

      // Stacked Name in Google Font Squada One
      setTextShadow(true);
      ctx.fillStyle = WHITE;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '400 128px "Squada One", "Inter", system-ui, sans-serif';
      ctx.fillText('Rishad', ox + 104, 412);

      ctx.font = '400 144px "Squada One", "Inter", system-ui, sans-serif';
      ctx.fillText('Habib', ox + 102, 526);
      setTextShadow(false);

      // 6. Rounded Gold Role Pill
      const roleText = 'AI & ML Engineer';
      ctx.font = '800 32px "Inter", system-ui, sans-serif';
      const roleMetrics = ctx.measureText(roleText);
      const pillW = roleMetrics.width + 86;
      const pillH = 74;
      const pillX = ox + 108;
      const pillY = 568;
      roundRect(pillX, pillY, pillW, pillH, 37, GOLD_ACCENT, null);

      ctx.fillStyle = OBSIDIAN;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(roleText, pillX + pillW / 2, pillY + pillH / 2 + 1);

      // 7. Lower Gold Half Left: Dark circle + vertical rotated bold display word
      const badgeCx = ox + 216;
      const badgeCy = 1286;
      const badgeR = 144;
      ctx.fillStyle = OBSIDIAN;
      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(ox + 224, 1390);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = WHITE;
      ctx.font = '900 124px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('RISHAD', 0, 0);
      ctx.restore();

      // 8. Lower Gold Half Right: #ID, Bio, Divider & Location
      const infoX = ox + 422;
      const infoMaxW = 520;

      setTextShadow(true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = WHITE;
      ctx.font = '900 50px "Inter", system-ui, sans-serif';
      ctx.fillText('#ID 948382', infoX, 962);

      ctx.fillStyle = WHITE;
      ctx.font = '600 28px "Inter", system-ui, sans-serif';
      drawWrappedText(
        'AI & ML Engineer building neural networks, computer vision systems, data pipelines, and LLM agents.',
        infoX,
        1026,
        infoMaxW,
        39
      );
      setTextShadow(false);

      // Crisp horizontal divider
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(infoX, 1234);
      ctx.lineTo(ox + 938, 1234);
      ctx.stroke();

      // Social handles replacing Location, aligned neatly beside the QR code
      const socialRows = [
        { type: 'github' as const, handle: '@Solved-Overnight', cy: 1286 },
        { type: 'linkedin' as const, handle: '@mzrishad', cy: 1342 },
        { type: 'instagram' as const, handle: '@mzrishad', cy: 1398 },
      ];

      const githubPath = new Path2D(
        'M12 0.297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
      );
      const linkedinPath = new Path2D(
        'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
      );

      socialRows.forEach((row) => {
        const iconCx = infoX + 20;
        const iconR = 20;

        // Dark obsidian circle badge matching card motif
        ctx.fillStyle = OBSIDIAN;
        ctx.beginPath();
        ctx.arc(iconCx, row.cy, iconR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp white vector brand icon centered inside circle
        const iconSize = 22;
        ctx.save();
        ctx.translate(iconCx - iconSize / 2, row.cy - iconSize / 2);
        if (row.type === 'github') {
          ctx.scale(iconSize / 24, iconSize / 24);
          ctx.fillStyle = WHITE;
          ctx.fill(githubPath);
        } else if (row.type === 'linkedin') {
          ctx.scale(iconSize / 24, iconSize / 24);
          ctx.fillStyle = WHITE;
          ctx.fill(linkedinPath);
        } else {
          // Instagram outline camera mark
          ctx.strokeStyle = WHITE;
          ctx.lineWidth = 2.1;
          roundRect(1, 1, iconSize - 2, iconSize - 2, 5.5, null, WHITE, 2.1);
          ctx.beginPath();
          ctx.arc(iconSize / 2, iconSize / 2, 4.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = WHITE;
          ctx.beginPath();
          ctx.arc(iconSize - 5.2, 5.2, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Handle text
        setTextShadow(true);
        ctx.fillStyle = WHITE;
        ctx.font = '600 24px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.handle, infoX + 52, row.cy + 1);
        setTextShadow(false);
      });

      // Right-bottom QR code filling the free space aligned with Location & badge circle
      const qrBoxSize = 172;
      const qrX = ox + 938 - qrBoxSize;
      const qrY = 1256;
      roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 22, WHITE, OBSIDIAN, 5);
      if (qrCanvas) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(qrCanvas, qrX + 12, qrY + 12, qrBoxSize - 24, qrBoxSize - 24);
        ctx.restore();
      }

      // ==========================================
      // BACK FACE (UV Rect: x:1024, y:0, w:1024, h:1546)
      // ==========================================
      const bxOffset = 1024;

      // 1. Rich warm gold full surface + checkerboard
      const backGoldGrad = ctx.createLinearGradient(bxOffset, 0, bxOffset, cardH);
      backGoldGrad.addColorStop(0, GOLD_LIGHT);
      backGoldGrad.addColorStop(0.5, GOLD);
      backGoldGrad.addColorStop(1, GOLD_DEEP);
      ctx.fillStyle = backGoldGrad;
      ctx.fillRect(bxOffset, 0, cardW, cardH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(bxOffset, 0, cardW, cardH);
      ctx.clip();
      drawCheckerboard(bxOffset, 0, cardW, cardH, 132);

      // 2. Giant subtle dynamic current-year watermark on upper right
      const currentYear = String(new Date().getFullYear()).padStart(4, '0');
      const yearTop = currentYear.slice(0, 2);
      const yearBottom = currentYear.slice(2, 4);
      ctx.fillStyle = 'rgba(72, 54, 18, 0.24)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '900 315px "Inter", system-ui, sans-serif';
      ctx.fillText(yearTop, bxOffset + 995, 380);
      ctx.fillText(yearBottom, bxOffset + 995, 625);
      ctx.restore();

      // Top Clip Cutout Slot (restored rounded notch from previous design)
      roundRect(bxOffset + 442, -26, 140, 68, 22, '#050608', '#FF8C00', 6);

      // 3. Top row: brand label left + crisp hairline right (clear of center lanyard hole)
      setTextShadow(true);
      ctx.fillStyle = WHITE;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '700 30px "Inter", system-ui, sans-serif';
      ctx.fillText('Solved Overnight', bxOffset + 104, 128);
      setTextShadow(false);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(bxOffset + 616, 128);
      ctx.lineTo(bxOffset + 936, 128);
      ctx.stroke();

      // 4. Stacked Display Title 'Terms & Condition'
      setTextShadow(true);
      ctx.fillStyle = WHITE;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '900 112px "Inter", system-ui, sans-serif';
      ctx.fillText('Terms &', bxOffset + 104, 304);
      ctx.fillText('Condition', bxOffset + 104, 408);
      setTextShadow(false);

      // 5. Dark Rounded Slogan Pill
      const backPillText = 'Solved Overnight';
      ctx.font = '800 32px "Inter", system-ui, sans-serif';
      const backPillW = ctx.measureText(backPillText).width + 90;
      const backPillH = 76;
      const backPillX = bxOffset + 104;
      const backPillY = 450;
      roundRect(backPillX, backPillY, backPillW, backPillH, 38, OBSIDIAN, null);

      ctx.fillStyle = GOLD_ACCENT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(backPillText, backPillX + backPillW / 2, backPillY + backPillH / 2 + 1);

      // 6. Numbered Items 01 & 02
      const termsItems = [
        {
          num: '01',
          y: 656,
          copy: 'Official digital pass of Rishad Habib for verified AI, Computer Vision, and ML engineering systems.'
        },
        {
          num: '02',
          y: 874,
          copy: 'Launch the interactive terminal or visit mzrishad.is-a.dev for live demos, articles, and direct contact.'
        }
      ];

      termsItems.forEach((item) => {
        const cx = bxOffset + 150;
        const cy = item.y;
        ctx.fillStyle = OBSIDIAN;
        ctx.beginPath();
        ctx.arc(cx, cy, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = WHITE;
        ctx.font = '900 34px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.num, cx, cy + 2);

        setTextShadow(true);
        ctx.fillStyle = WHITE;
        ctx.font = '600 27px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        drawWrappedText(item.copy, bxOffset + 224, cy - 26, 706, 38);
        setTextShadow(false);
      });

      // 7. Curved Obsidian Bottom Wave + Gold Triangle Notch
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bxOffset, 1348);
      ctx.bezierCurveTo(
        bxOffset + 200,
        1120,
        bxOffset + 590,
        1165,
        bxOffset + cardW,
        1178
      );
      ctx.lineTo(bxOffset + cardW, cardH);
      ctx.lineTo(bxOffset, cardH);
      ctx.closePath();

      const backBottomGrad = ctx.createLinearGradient(bxOffset, 1130, bxOffset, cardH);
      backBottomGrad.addColorStop(0, '#181A1E');
      backBottomGrad.addColorStop(1, '#101114');
      ctx.fillStyle = backBottomGrad;
      ctx.fill();
      ctx.restore();

      // Signature gold corner triangle notch tucked at right wave edge
      ctx.fillStyle = GOLD_DEEP;
      ctx.beginPath();
      ctx.moveTo(bxOffset + 936, 1054);
      ctx.lineTo(bxOffset + 936, 1142);
      ctx.lineTo(bxOffset + 848, 1142);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = GOLD_ACCENT;
      ctx.beginPath();
      ctx.moveTo(bxOffset + 936, 1152);
      ctx.lineTo(bxOffset + 936, 1248);
      ctx.lineTo(bxOffset + 840, 1248);
      ctx.closePath();
      ctx.fill();

      // 8. Dark Footer Columns (Portfolio & Contact)
      const footerY = 1316;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // Left Column: Portfolio
      ctx.fillStyle = WHITE;
      ctx.font = '800 28px "Inter", system-ui, sans-serif';
      ctx.fillText('Portfolio', bxOffset + 128, footerY);
      const portfolioHeadingW = ctx.measureText('Portfolio').width;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bxOffset + 128, footerY + 10);
      ctx.lineTo(bxOffset + 128 + portfolioHeadingW, footerY + 10);
      ctx.stroke();

      ctx.fillStyle = WHITE;
      ctx.font = '600 25px "Inter", system-ui, sans-serif';
      ctx.fillText('mzrishad.is-a.dev', bxOffset + 128, footerY + 44);
      ctx.fillText('github.com/Solved-Overnight', bxOffset + 128, footerY + 80);

      // Right Column: Contact
      ctx.fillStyle = WHITE;
      ctx.font = '800 28px "Inter", system-ui, sans-serif';
      ctx.fillText('Contact', bxOffset + 572, footerY);
      const contactHeadingW = ctx.measureText('Contact').width;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bxOffset + 572, footerY + 10);
      ctx.lineTo(bxOffset + 572 + contactHeadingW, footerY + 10);
      ctx.stroke();

      ctx.fillStyle = WHITE;
      ctx.font = '600 25px "Inter", system-ui, sans-serif';
      ctx.fillText('linkedin.com/in/mzrishad', bxOffset + 572, footerY + 44);
      ctx.fillText('mzrishad.info@gmail.com', bxOffset + 572, footerY + 80);

      ctx.restore();
    };

    // Draw initial layout
    drawCard();

    // Create THREE CanvasTexture with mipmap nearest filtering so text remains tack-sharp without trilinear blurring
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapNearestFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 16;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    setTexture(tex);

    let activeImg: HTMLImageElement | undefined;
    let activeQr: HTMLCanvasElement | undefined;

    const qrCanvas = document.createElement('canvas');
    qrCanvas.width = 600;
    qrCanvas.height = 600;

    const qrUrl =
      typeof window !== 'undefined' && window.location.origin && window.location.origin.startsWith('http')
        ? window.location.origin
        : 'https://mzrishad.is-a.dev/';

    QRCode.toCanvas(qrCanvas, qrUrl, {
      width: 600,
      margin: 1,
      color: { dark: '#141518', light: '#FFFFFF' },
      errorCorrectionLevel: 'H'
    })
      .then(() => {
        activeQr = qrCanvas;
        updateTexture();
      })
      .catch(console.error);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/id_photo.png';
    img.onload = () => {
      activeImg = img;
      updateTexture();
    };
    img.onerror = () => {
      const fallbackImg = new Image();
      fallbackImg.crossOrigin = 'anonymous';
      fallbackImg.src = '/id_card_user_reference.png';
      fallbackImg.onload = () => {
        activeImg = fallbackImg;
        updateTexture();
      };
    };

    function updateTexture() {
      drawCard(activeImg, activeQr);
      tex.needsUpdate = true;
    }

    // Explicitly load canvas fonts (including Squada One) so the 3D texture redraws with crisp custom typography
    if (typeof document !== 'undefined' && (document as any).fonts) {
      const fonts = (document as any).fonts;
      Promise.allSettled([
        fonts.load('400 128px "Squada One"'),
        fonts.load('400 144px "Squada One"'),
        fonts.load('900 112px "Inter"'),
        fonts.ready,
      ]).then(() => {
        updateTexture();
      });
    }

    return () => {
      tex.dispose();
    };
  }, [baseMap, theme]);

  return texture;
}

function useBandTexture(theme: Theme) {
  const [bandTex, setBandTex] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    // 4K Ultra-crisp lanyard texture
    const W = 4096;
    const H = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const isDark = theme.isDark !== false;
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      (ctx as any).textRendering = 'geometricPrecision';

      // Lanyard strap background
      ctx.fillStyle = isDark ? '#111827' : '#e5e7eb';
      ctx.fillRect(0, 0, W, H);

      // Top & bottom accent edges on strap
      ctx.fillStyle = theme.colors.primary;
      ctx.fillRect(0, 0, W, 8);
      ctx.fillRect(0, H - 8, W, 8);

      // Repeating text
      ctx.fillStyle = isDark ? '#FFFFFF' : theme.colors.text;
      ctx.font = '700 96px "Fira Code", monospace, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const text = 'SOLVED OVERNIGHT';
      const numRepeats = 3;
      const step = W / numRepeats;

      for (let i = 0; i < numRepeats; i++) {
        const cx = step * i + step / 2;
        ctx.fillText(text, cx, H / 2 + 4);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 16;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    setBandTex(tex);

    return () => {
      tex.dispose();
    };
  }, [theme]);

  return bandTex;
}

export default function IdCard({ isMobile = false }: { isMobile?: boolean }) {
  const { currentTheme } = useTheme();
  const [isMobileDevice, setIsMobileDevice] = useState(isMobile);
  const [sensorPermission, setSensorPermission] = useState<'granted' | 'prompt' | 'unsupported'>('prompt');

  useEffect(() => {
    const checkMobile = () => {
      setIsMobileDevice(isMobile || (typeof window !== 'undefined' && window.innerWidth < 768));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [isMobile]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isMobileDevice) return;
    
    // Check if DeviceOrientation permission API exists (iOS 13+)
    if (typeof (DeviceOrientationEvent as any)?.requestPermission === 'function') {
      setSensorPermission('prompt');
    } else if (typeof window.DeviceOrientationEvent !== 'undefined' || typeof window.DeviceMotionEvent !== 'undefined') {
      // Android and standard browsers without explicit permission prompt
      setSensorPermission('granted');
    } else {
      setSensorPermission('unsupported');
    }
  }, [isMobileDevice]);

  const requestSensorAccess = async () => {
    if (typeof (DeviceOrientationEvent as any)?.requestPermission === 'function') {
      try {
        const res = await (DeviceOrientationEvent as any).requestPermission();
        if (res === 'granted') {
          setSensorPermission('granted');
        } else {
          setSensorPermission('unsupported');
        }
      } catch {
        setSensorPermission('unsupported');
      }
    } else {
      setSensorPermission('granted');
    }
  };

  const { debugColliders, gravityY, minSpeed, maxSpeed, clearcoat, clearcoatRoughness, roughness, metalness, ambientIntensity, lightformerIntensity } = useControls({
    'Physics & Colliders': folder({
      debugColliders: { value: false, label: 'Debug Colliders' },
      gravityY: { value: -40, min: -100, max: 0, step: 1, label: 'Gravity Y' },
      minSpeed: { value: 10, min: 1, max: 50, step: 1, label: 'Min Lerp Speed' },
      maxSpeed: { value: 50, min: 10, max: 150, step: 5, label: 'Max Lerp Speed' },
    }),
    'Card Material': folder({
      clearcoat: { value: 0.22, min: 0, max: 1, step: 0.05, label: 'Clearcoat' },
      clearcoatRoughness: { value: 0.34, min: 0, max: 1, step: 0.02, label: 'Clearcoat Roughness' },
      roughness: { value: 0.48, min: 0, max: 1, step: 0.05, label: 'Roughness' },
      metalness: { value: 0.04, min: 0, max: 1, step: 0.05, label: 'Metalness' },
    }),
    'Lighting': folder({
      ambientIntensity: { value: 0.95, min: 0, max: 5, step: 0.05, label: 'Ambient Intensity' },
      lightformerIntensity: { value: 1.5, min: 0, max: 10, step: 0.25, label: 'Lightformer Intensity' },
    })
  });

  return (
    <div 
      className="w-full h-full relative flex items-center justify-center bg-transparent"
      onTouchStart={() => {
        if (isMobileDevice && sensorPermission === 'prompt') {
          requestSensorAccess();
        }
      }}
    >
      <Leva hidden />

      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.95,
        }}
        dpr={[2, 3]}
        camera={{ position: [0, 0, 12], fov: 25 }}
      >
        <ResponsiveCamera isMobile={isMobileDevice} />
        <ambientLight intensity={ambientIntensity} />
        <directionalLight position={[2, 4, 8]} intensity={0.72} />
        <Suspense fallback={null}>
          <Physics debug={debugColliders} interpolate gravity={[0, gravityY, 0]} timeStep={1 / 60}>
            <Band
              theme={currentTheme}
              isMobile={isMobileDevice}
              minSpeed={minSpeed}
              maxSpeed={maxSpeed}
              clearcoat={clearcoat}
              clearcoatRoughness={clearcoatRoughness}
              roughness={roughness}
              metalness={metalness}
            />
          </Physics>
        </Suspense>
        <Environment blur={0.45}>
          <Lightformer intensity={lightformerIntensity * 0.9} color="white" position={[0, 4, 4]} rotation={[Math.PI / 4, 0, 0]} scale={[24, 2, 1]} />
          <Lightformer intensity={lightformerIntensity * 1.1} color="white" position={[-6, 1, 3]} rotation={[0, Math.PI / 3, 0]} scale={[16, 4, 1]} />
          <Lightformer intensity={lightformerIntensity * 1.1} color="white" position={[6, 1, 3]} rotation={[0, -Math.PI / 3, 0]} scale={[16, 4, 1]} />
          {isMobileDevice && (
            <Lightformer
              intensity={lightformerIntensity * 1.3}
              color={currentTheme.colors.primary}
              position={[6, 2, -6]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[14, 14, 1]}
            />
          )}
        </Environment>
      </Canvas>
    </div>
  );
}

function ResponsiveCamera({ isMobile = false }: { isMobile?: boolean }) {
  const { camera, size } = useThree();

  useEffect(() => {
    if (!size.width || !size.height) return;
    const aspect = size.width / size.height;
    // Frame the hanging 3D card with subtle left offset on mobile so the right-side panel has breathing room
    const targetZ = isMobile
      ? aspect < 0.55
        ? Math.min(9.2, Math.max(7.6, 1.38 / Math.max(0.24, aspect * 0.44)))
        : Math.max(7.0, Math.min(8.4, 8.2 - (aspect - 0.55) * 1.1))
      : aspect < 0.55
      ? Math.min(13.2, Math.max(10.6, 1.85 / Math.max(0.24, aspect * 0.44)))
      : Math.max(9.8, Math.min(11.8, 11.4 - (aspect - 0.55) * 1.2));
    camera.position.set(isMobile ? 0.14 : 0, isMobile ? -0.1 : -0.22, targetZ);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, isMobile]);

  return null;
}

const _vec = new THREE.Vector3();
const _ang = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _hookLocal0 = new THREE.Vector3(0, 1.36, -0.05);
const _hookLocal1 = new THREE.Vector3(0, 1.56, -0.05);

const strapWidthCallback = (p: number) => Math.min(1, 0.22 + p * 3.8);

function Band({
  theme,
  isMobile = false,
  maxSpeed = 50,
  minSpeed = 10,
  clearcoat = 1,
  clearcoatRoughness = 0.15,
  roughness = 0.3,
  metalness = 0.2
}: {
  theme: Theme;
  isMobile?: boolean;
  maxSpeed?: number;
  minSpeed?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  roughness?: number;
  metalness?: number;
}) {
  const { world } = useRapier();
  const band = useRef<any>(null);
  const fixed = useRef<any>(null);
  const j1 = useRef<any>(null);
  const j2 = useRef<any>(null);
  const j3 = useRef<any>(null);
  const card = useRef<any>(null);

  // Mobile gravity vectors
  const currentGravity = useRef(new THREE.Vector3(0, -40, 0));
  const targetGravity = useRef(new THREE.Vector3(0, -40, 0));

  const segmentProps: RigidBodyProps = { type: 'dynamic', canSleep: false, colliders: false, angularDamping: 3, linearDamping: 3 };
  const { nodes, materials } = useGLTF('https://assets.vercel.com/image/upload/contentful/image/e5382hct74si/5huRVDzcoDwnbgrKUo1Lzs/53b6dd7d6b4ffcdbd338fa60265949e1/tag.glb') as any;
  const texture = useTexture('https://assets.vercel.com/image/upload/contentful/image/e5382hct74si/SOT1hmCesOHxEYxL7vkoZ/c57b29c85912047c414311723320c16b/band.jpg');
  
  // Use ultra-crisp dynamic code-rendered canvas texture responsive to theme
  const cardTexture = useDynamicCardTexture(materials?.base?.map || null, theme);
  const customBandTexture = useBandTexture(theme);

  const { width, height } = useThree((state) => state.size);
  const [curve] = useState(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3()
    ]);
    c.curveType = 'centripetal';
    return c;
  });
  const [dragged, drag] = useState<THREE.Vector3 | false>(false);
  const [hovered, hover] = useState(false);
  const hasTriggeredEntrance = useRef(false);
  const isFlippedRef = useRef(false);
  const pointerDownMetaRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const dragVelocityRef = useRef<{ vx: number; vy: number; lastX: number; lastY: number; lastTime: number }>({
    vx: 0,
    vy: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
  });

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 1]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 1]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 1]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, 1.45, -0.05]]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = dragged ? 'grabbing' : 'grab';
      return () => void (document.body.style.cursor = 'auto');
    }
  }, [hovered, dragged]);

  // Mobile external triggers (Flip button on right-side panel)
  useEffect(() => {
    if (!isMobile) return;

    const handleFlipEvent = () => {
      if (!card.current) return;
      isFlippedRef.current = !isFlippedRef.current;
      [card, j1, j2, j3].forEach((ref) => ref.current?.wakeUp());
      card.current.applyTorqueImpulse({ x: 0.04, y: isFlippedRef.current ? 0.24 : -0.24, z: -0.05 }, true);
      card.current.applyImpulse({ x: isFlippedRef.current ? 0.04 : -0.04, y: 0.06, z: 0.03 }, true);
      window.dispatchEvent(new CustomEvent('mobile-idcard-interacted', { detail: { flipped: isFlippedRef.current } }));
    };

    window.addEventListener('mobile-idcard-flip', handleFlipEvent);
    return () => {
      window.removeEventListener('mobile-idcard-flip', handleFlipEvent);
    };
  }, [isMobile]);

  // Mobile Gravity & Movement Sensor (DeviceOrientation & DeviceMotion)
  useEffect(() => {
    if (!isMobile) return;

    let active = true;

    // Filter states for orientation
    let smoothGamma = 0;
    let smoothBeta = 0;

    // High-pass & moving average filter states for linear acceleration
    let lastRawX = 0;
    let lastRawY = 0;
    let lastRawZ = 0;
    let lastAx = 0;
    let lastAy = 0;
    let lastAz = 0;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (!active) return;
      if (e.gamma === null && e.beta === null) return;

      // gamma: left-to-right tilt in degrees (-90 to +90)
      // beta: front-to-back tilt in degrees (-180 to +180)
      const targetGamma = Math.max(-80, Math.min(80, e.gamma ?? 0));
      const rawBeta = Math.max(-30, Math.min(130, e.beta ?? 50));

      // Handheld viewing resting baseline angle: ~50 degrees
      const targetDeltaBeta = Math.max(-65, Math.min(65, rawBeta - 50));

      // Exponential moving average filter (EMA) to eliminate sensor twitch/jitter
      smoothGamma += (targetGamma - smoothGamma) * 0.15;
      smoothBeta += (targetDeltaBeta - smoothBeta) * 0.15;

      const radGamma = (smoothGamma * Math.PI) / 180;
      const radBeta = (smoothBeta * Math.PI) / 180;

      // Screen rotation orientation angle (portrait vs landscape)
      const orientationAngle = (window.screen?.orientation?.angle || (window as any).orientation || 0);

      // Stable gravitational scale for physics world
      const gMagnitude = 38;
      let gx = gMagnitude * Math.sin(radGamma) * 0.85;
      let gy = -Math.max(16, gMagnitude * Math.cos(radGamma));

      if (orientationAngle === 90) {
        const temp = gx;
        gx = -gy;
        gy = -temp;
      } else if (orientationAngle === -90 || orientationAngle === 270) {
        const temp = gx;
        gx = gy;
        gy = temp;
      }

      const gz = gMagnitude * Math.sin(radBeta) * 0.5;
      targetGravity.current.set(gx, gy, gz);
    };

    const handleMotion = (e: DeviceMotionEvent) => {
      if (!active || !card.current) return;

      let ax = 0;
      let ay = 0;
      let az = 0;

      if (e.acceleration && e.acceleration.x !== null) {
        ax = e.acceleration.x ?? 0;
        ay = e.acceleration.y ?? 0;
        az = e.acceleration.z ?? 0;
      } else if (e.accelerationIncludingGravity && e.accelerationIncludingGravity.x !== null) {
        const rawX = e.accelerationIncludingGravity.x ?? 0;
        const rawY = e.accelerationIncludingGravity.y ?? 0;
        const rawZ = e.accelerationIncludingGravity.z ?? 0;
        // High-pass filter to extract dynamic movement acceleration
        ax = rawX - lastRawX;
        ay = rawY - lastRawY;
        az = rawZ - lastRawZ;
        lastRawX = rawX * 0.82;
        lastRawY = rawY * 0.82;
        lastRawZ = rawZ * 0.82;
      }

      // Smooth sensor spikes
      ax = lastAx * 0.3 + ax * 0.7;
      ay = lastAy * 0.3 + ay * 0.7;
      az = lastAz * 0.3 + az * 0.7;
      lastAx = ax;
      lastAy = ay;
      lastAz = az;

      const mag = Math.sqrt(ax * ax + ay * ay + az * az);

      // Deadzone: ignore micro-tremors and breathing (< 0.6 m/s²)
      if (mag < 0.6) return;

      // 1. Move phone a little: badge moves a little (subtle sway & inertia)
      if (mag < 3.8) {
        card.current.wakeUp();
        j3.current?.wakeUp();
        j2.current?.wakeUp();
        j1.current?.wakeUp();

        const smallMoveScale = 0.005;
        card.current.applyImpulse({
          x: -ax * smallMoveScale,
          y: -ay * smallMoveScale * 0.3,
          z: -az * smallMoveScale * 0.8
        }, true);

        card.current.applyTorqueImpulse({
          x: -az * smallMoveScale * 0.3,
          y: ax * smallMoveScale * 0.4,
          z: -ax * smallMoveScale * 0.2
        }, true);
      }
      // 2. Shake phone: vigorously shakes and throws the card
      else {
        card.current.wakeUp();
        j3.current?.wakeUp();
        j2.current?.wakeUp();
        j1.current?.wakeUp();

        const shakePower = Math.min(22, mag - 3.2);
        // Non-linear scaling throws the card dynamically when shaken hard
        const shakeImpulse = 0.014 + Math.pow(shakePower, 1.25) * 0.006;

        card.current.applyImpulse({
          x: -ax * shakeImpulse,
          y: -ay * shakeImpulse * 0.6,
          z: -az * shakeImpulse * 1.2
        }, true);

        // Strong dynamic torque throwing/flipping the badge on its strap
        card.current.applyTorqueImpulse({
          x: -az * shakeImpulse * 0.9,
          y: (Math.sign(ax) || 1) * shakePower * 0.02,
          z: -ax * shakeImpulse * 0.7
        }, true);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
    window.addEventListener('devicemotion', handleMotion, { passive: true });

    return () => {
      active = false;
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [isMobile]);

  useFrame((state, delta) => {
    // Initial 3D drop-in twist & gentle swing upon badge appearing
    if (!hasTriggeredEntrance.current && card.current) {
      hasTriggeredEntrance.current = true;
      [card, j1, j2, j3].forEach((ref) => ref.current?.wakeUp());
      card.current.setLinvel({ x: 0.45, y: -2.8, z: 0.25 }, true);
      card.current.setAngvel({ x: 0.45, y: 3.1, z: -0.45 }, true);
    }

    // Mobile Gravity Sensor Dynamic World Gravity Update
    if (isMobile && world) {
      // Silky smooth interpolation towards target gravity (eliminates abrupt jumps)
      const smoothFactor = 1 - Math.exp(-7 * Math.min(delta, 0.05));
      currentGravity.current.lerp(targetGravity.current, smoothFactor);

      world.gravity.x = currentGravity.current.x;
      world.gravity.y = currentGravity.current.y;
      world.gravity.z = currentGravity.current.z;

      [card, j1, j2, j3].forEach((ref) => ref.current?.wakeUp());
    }

    if (dragged) {
      _vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      _dir.copy(_vec).sub(state.camera.position).normalize();
      _vec.add(_dir.multiplyScalar(state.camera.position.length()));
      [card, j1, j2, j3, fixed].forEach((ref) => ref.current?.wakeUp());
      if (isMobile) {
        const now = performance.now();
        const dtMs = Math.max(8, now - dragVelocityRef.current.lastTime);
        const instVx = (_vec.x - dragVelocityRef.current.lastX) / (dtMs / 1000);
        const instVy = (_vec.y - dragVelocityRef.current.lastY) / (dtMs / 1000);
        dragVelocityRef.current.vx = dragVelocityRef.current.vx * 0.55 + instVx * 0.45;
        dragVelocityRef.current.vy = dragVelocityRef.current.vy * 0.55 + instVy * 0.45;
        dragVelocityRef.current.lastX = _vec.x;
        dragVelocityRef.current.lastY = _vec.y;
        dragVelocityRef.current.lastTime = now;
      }
      card.current?.setNextKinematicTranslation({
        x: _vec.x - dragged.x,
        y: _vec.y - dragged.y,
        z: _vec.z - dragged.z
      });
    }

    if (fixed.current && card.current && j1.current && j2.current) {
      // Smoothly interpolate physics joints j1, j2 with frame-rate independent exponential damping
      [j1, j2].forEach((ref) => {
        const trans = ref.current.translation();
        if (!ref.current.lerped) {
          ref.current.lerped = new THREE.Vector3().copy(trans);
        }
        const dist = ref.current.lerped.distanceTo(trans);
        const speed = Math.max(minSpeed, Math.min(maxSpeed, minSpeed + dist * 35));
        const alpha = 1 - Math.exp(-speed * Math.min(delta, 0.05));
        ref.current.lerped.lerp(trans, alpha);
      });

      // Rigid anchor points inside and at the top exit of the metal hook
      const cardPos = card.current.translation();
      const cardRot = card.current.rotation();

      // Canonicalize quaternion (ensures w >= 0 to avoid antipodal sign flips)
      let qx = cardRot.x;
      let qy = cardRot.y;
      let qz = cardRot.z;
      let qw = cardRot.w;
      if (qw < 0) {
        qx = -qx;
        qy = -qy;
        qz = -qz;
        qw = -qw;
      }
      _q.set(qx, qy, qz, qw);

      _p0.copy(_hookLocal0).applyQuaternion(_q).add(cardPos);
      _p1.copy(_hookLocal1).applyQuaternion(_q).add(cardPos);

      // Smoothly update catmull curve points: from hook, through joints, to fixed top
      curve.points[0].copy(_p0);
      curve.points[1].copy(_p1);
      curve.points[2].copy(j2.current.lerped || j2.current.translation());
      curve.points[3].copy(j1.current.lerped || j1.current.translation());
      curve.points[4].copy(fixed.current.translation());

      if (band.current?.geometry) {
        band.current.geometry.setPoints(curve.getPoints(32), strapWidthCallback);
      }

      // Smoothly restore card orientation when released (plus gentle ambient air-breeze life on mobile)
      if (!dragged) {
        _ang.copy(card.current.angvel());
        if (isMobile) {
          const t = state.clock.elapsedTime;
          const dtScale = Math.min(delta, 0.05) * 60;
          const breezeTorqueY = Math.sin(t * 1.15) * 0.075 + Math.cos(t * 0.62) * 0.045;
          const breezeTorqueX = Math.cos(t * 0.9) * 0.035;
          const breezeForceX = Math.sin(t * 0.85) * 0.0016 * dtScale;
          card.current.applyImpulse({ x: breezeForceX, y: 0, z: Math.cos(t * 0.7) * 0.0009 * dtScale }, true);

          const currentYaw = Math.atan2(2 * (qw * qy + qx * qz), 1 - 2 * (qy * qy + qz * qz));
          const targetYaw = isFlippedRef.current ? Math.PI : 0;
          let yawErr = currentYaw - targetYaw;
          while (yawErr > Math.PI) yawErr -= Math.PI * 2;
          while (yawErr < -Math.PI) yawErr += Math.PI * 2;

          const yawRestore = Math.max(-3.6, Math.min(3.6, -yawErr * 1.65));
          card.current.setAngvel({
            x: _ang.x * 0.97 + breezeTorqueX * 0.04 * dtScale,
            y: _ang.y * 0.975 + yawRestore + breezeTorqueY * 0.055 * dtScale,
            z: _ang.z * 0.97 - qz * 0.65,
          });
        } else {
          card.current.setAngvel({ 
            x: _ang.x * 0.98, 
            y: _ang.y * 0.98 - qy * 1.6, 
            z: _ang.z * 0.98 - qz * 0.6 
          });
        }
      }
    }
  });

  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  if (materials?.base?.map) {
    materials.base.map.anisotropy = 16;
  }
  if (materials?.metal) {
    materials.metal.polygonOffset = true;
    materials.metal.polygonOffsetFactor = -1;
    materials.metal.polygonOffsetUnits = -1;
  }

  return (
    <>
      <group position={[0, 4, 0]}>
        <RigidBody ref={fixed} {...segmentProps} type="fixed" />
        <RigidBody position={[0.06, 0.55, 0.1]} ref={j1} {...segmentProps}>
          <BallCollider args={[0.1]} sensor />
        </RigidBody>
        <RigidBody position={[-0.06, 0.95, 0.2]} ref={j2} {...segmentProps}>
          <BallCollider args={[0.1]} sensor />
        </RigidBody>
        <RigidBody position={[0.05, 1.35, 0.32]} ref={j3} {...segmentProps}>
          <BallCollider args={[0.1]} sensor />
        </RigidBody>
        <RigidBody position={[0.14, 1.35, 0.46]} rotation={[0.16, -0.52, 0.12]} ref={card} {...segmentProps} type={dragged ? 'kinematicPosition' : 'dynamic'}>
          <CuboidCollider args={[0.8, 1.125, 0.01]} />
          <group
            scale={2.25}
            position={[0, -1.2, -0.05]}
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
            onPointerUp={(e: any) => {
              e.target.releasePointerCapture(e.pointerId);
              drag(false);
              if (isMobile && card.current) {
                const downMeta = pointerDownMetaRef.current;
                const elapsed = downMeta ? performance.now() - downMeta.time : 999;
                const moveDist = downMeta
                  ? Math.hypot(e.clientX - downMeta.x, e.clientY - downMeta.y)
                  : 999;

                [card, j1, j2, j3].forEach((ref) => ref.current?.wakeUp());

                if (moveDist < 12 && elapsed < 280) {
                  isFlippedRef.current = !isFlippedRef.current;
                  card.current.applyTorqueImpulse(
                    { x: 0.04, y: isFlippedRef.current ? 0.24 : -0.24, z: -0.05 },
                    true
                  );
                  card.current.applyImpulse({ x: 0, y: 0.055, z: 0.025 }, true);
                } else {
                  const vx = Math.max(-7, Math.min(7, dragVelocityRef.current.vx * 0.65));
                  const vy = Math.max(-5, Math.min(5, dragVelocityRef.current.vy * 0.55));
                  card.current.setLinvel({ x: vx, y: vy, z: 0 }, true);
                  card.current.applyTorqueImpulse({ x: -vy * 0.015, y: vx * 0.03, z: -vx * 0.015 }, true);
                }

                window.dispatchEvent(
                  new CustomEvent('mobile-idcard-interacted', {
                    detail: { flipped: isFlippedRef.current },
                  })
                );
                pointerDownMetaRef.current = null;
              }
              window.dispatchEvent(new CustomEvent('refocus-terminal'));
            }}
            onPointerDown={(e: any) => {
              e.target.setPointerCapture(e.pointerId);
              _vec.copy(card.current.translation());
              if (isMobile) {
                pointerDownMetaRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
                dragVelocityRef.current = {
                  vx: 0,
                  vy: 0,
                  lastX: _vec.x,
                  lastY: _vec.y,
                  lastTime: performance.now(),
                };
              }
              drag(new THREE.Vector3().copy(e.point).sub(_vec));
            }}>
            <mesh geometry={nodes.card.geometry}>
              {cardTexture && (
                <meshPhysicalMaterial
                  map={cardTexture}
                  map-anisotropy={16}
                  envMapIntensity={0.36}
                  clearcoat={clearcoat}
                  clearcoatRoughness={clearcoatRoughness}
                  roughness={roughness}
                  metalness={metalness}
                  ior={1.45}
                  reflectivity={0.45}
                />
              )}
            </mesh>
            <mesh geometry={nodes.clip.geometry} material={materials.metal} material-roughness={0.3} />
            <mesh geometry={nodes.clamp.geometry} material={materials.metal} />
          </group>
        </RigidBody>
      </group>
      <mesh ref={band}>
        <meshLineGeometry />
        <meshLineMaterial
          color="white"
          depthTest={true}
          depthWrite={false}
          transparent={true}
          resolution={[width, height]}
          useMap
          map={customBandTexture || texture}
          repeat={[-1.2, 1]}
          lineWidth={0.85}
        />
      </mesh>
    </>
  );
}

