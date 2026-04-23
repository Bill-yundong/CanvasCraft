import type { Layer } from '@/types';

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  clear(width: number, height: number, backgroundColor: string): void {
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.fillStyle = backgroundColor;
    this.ctx.fillRect(0, 0, width, height);
  }

  drawLayer(layer: Layer): void {
    if (!layer.visible) return;

    this.ctx.save();
    this.ctx.globalAlpha = layer.opacity;

    const centerX = layer.x + layer.width / 2;
    const centerY = layer.y + layer.height / 2;

    if (layer.rotation !== 0) {
      this.ctx.translate(centerX, centerY);
      this.ctx.rotate((layer.rotation * Math.PI) / 180);
      this.ctx.translate(-centerX, -centerY);
    }

    this.ctx.fillStyle = layer.fill;
    this.ctx.strokeStyle = layer.stroke;
    this.ctx.lineWidth = layer.strokeWidth;

    switch (layer.type) {
      case 'rectangle':
        this.drawRectangle(layer);
        break;
      case 'ellipse':
        this.drawEllipse(layer);
        break;
      case 'text':
        this.drawText(layer);
        break;
      case 'line':
        this.drawLine(layer);
        break;
      case 'image':
        this.drawImage(layer);
        break;
    }

    this.ctx.restore();
  }

  private drawRectangle(layer: Layer): void {
    const { x, y, width, height, borderRadius, strokeWidth } = layer;

    if (borderRadius > 0) {
      this.ctx.beginPath();
      const r = Math.min(borderRadius, width / 2, height / 2);
      this.ctx.moveTo(x + r, y);
      this.ctx.lineTo(x + width - r, y);
      this.ctx.quadraticCurveTo(x + width, y, x + width, y + r);
      this.ctx.lineTo(x + width, y + height - r);
      this.ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      this.ctx.lineTo(x + r, y + height);
      this.ctx.quadraticCurveTo(x, y + height, x, y + height - r);
      this.ctx.lineTo(x, y + r);
      this.ctx.quadraticCurveTo(x, y, x + r, y);
      this.ctx.closePath();
    } else {
      this.ctx.beginPath();
      this.ctx.rect(x, y, width, height);
    }

    if (layer.fill && layer.fill !== 'transparent') {
        this.ctx.fill();
      }
      if (strokeWidth > 0) {
        this.ctx.stroke();
      }
  }

  private drawEllipse(layer: Layer): void {
    const { x, y, width, height, strokeWidth } = layer;

    this.ctx.beginPath();
    this.ctx.ellipse(
      x + width / 2,
      y + height / 2,
      width / 2,
      height / 2,
      0,
      0,
      Math.PI * 2
    );

    if (layer.fill && layer.fill !== 'transparent') {
      this.ctx.fill();
    }
    if (strokeWidth > 0) {
      this.ctx.stroke();
    }
  }

  private drawText(layer: Layer): void {
    const { x, y, width, height, textContent, fontSize, fontFamily, fontWeight, textAlign } = layer;

    this.ctx.font = `${fontWeight || 'normal'} ${fontSize || 24}px ${fontFamily || 'system-ui'}`;
    this.ctx.textBaseline = 'top';
    this.ctx.textAlign = (textAlign || 'left') as CanvasTextAlign;

    let textX = x;
    if (textAlign === 'center') {
      textX = x + width / 2;
    } else if (textAlign === 'right') {
      textX = x + width;
    }

    const textY = y + (height - (fontSize || 24)) / 2;

    this.ctx.fillText(textContent || '', textX, textY);
  }

  private drawLine(layer: Layer): void {
    const { x, y, width, height, strokeWidth } = layer;

    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(x + width, y + height);
    this.ctx.lineWidth = strokeWidth || 2;
    this.ctx.lineCap = 'round';
    this.ctx.stroke();
  }

  private drawImage(layer: Layer): void {
    if (!layer.imageUrl) {
      this.ctx.fillStyle = '#e5e7eb';
      this.ctx.fillRect(layer.x, layer.y, layer.width, layer.height);
      
      this.ctx.fillStyle = '#9ca3af';
      this.ctx.font = '14px system-ui';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('图片占位', layer.x + layer.width / 2, layer.y + layer.height / 2);
      return;
    }
  }

  drawSelection(layer: Layer, zoom: number): void {
    const { x, y, width, height } = layer;

    this.ctx.save();
    this.ctx.strokeStyle = '#3b82f6';
    this.ctx.lineWidth = 2 / zoom;
    this.ctx.setLineDash([6 / zoom, 4 / zoom]);

    this.ctx.strokeRect(x, y, width, height);

    this.ctx.setLineDash([]);
    this.ctx.fillStyle = '#3b82f6';
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2 / zoom;

    const handleSize = 8 / zoom;

    const corners = [
      { x: x, y: y },
      { x: x + width, y: y },
      { x: x, y: y + height },
      { x: x + width, y: y + height },
      { x: x + width / 2, y: y },
      { x: x + width / 2, y: y + height },
      { x: x, y: y + height / 2 },
      { x: x + width, y: y + height / 2 },
    ];

    corners.forEach((corner) => {
      this.ctx.beginPath();
      this.ctx.rect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
      this.ctx.fill();
      this.ctx.stroke();
    });

    this.ctx.restore();
  }

  drawGrid(width: number, height: number, gridSize: number): void {
    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
    this.ctx.lineWidth = 1;

    for (let x = 0; x <= width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    for (let y = 0; y <= height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  setTransform(zoom: number, panX: number, panY: number, centerX: number, centerY: number): void {
    this.ctx.setTransform(zoom, 0, 0, zoom, panX + centerX * (1 - zoom), panY + centerY * (1 - zoom));
  }

  drawLayers(layers: Layer[], selectedLayerId: string | null, zoom: number): void {
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);

    sortedLayers.forEach((layer) => {
      this.drawLayer(layer);
    });

    if (selectedLayerId) {
      const selectedLayer = layers.find((l) => l.id === selectedLayerId);
      if (selectedLayer && selectedLayer.visible) {
        this.drawSelection(selectedLayer, zoom);
      }
    }
  }
}
