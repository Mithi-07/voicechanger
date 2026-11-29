import { useEffect, useRef } from "react";

export default function Waveform({ buffer }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !buffer) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const g = canvas.getContext("2d");
    g.scale(dpr, dpr);
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#e8e8e8";

    const data = buffer.getChannelData(0);
    const bars = Math.floor(w / 3);
    const step = Math.max(1, Math.floor(data.length / bars));
    for (let i = 0; i < bars; i++) {
      let min = 1, max = -1;
      for (let j = 0; j < step; j++) {
        const v = data[i * step + j];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const y1 = ((1 + min) / 2) * h;
      const y2 = ((1 + max) / 2) * h;
      g.fillRect(i * 3, y1, 2, Math.max(1, y2 - y1));
    }
  }, [buffer]);

  return <canvas ref={ref} className="waveform" />;
}