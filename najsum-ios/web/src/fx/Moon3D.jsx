// 태양: 낮숨의 상징. 숨에 맞춰 살짝 커졌다 작아진다.
import { useEffect, useRef } from 'preact/hooks';
import { Moon } from '../ui/art.jsx';
export function Moon3D({ size = 96, breathFn = null, cls = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = (now) => {
      const b = breathFn ? breathFn() : 0.5 - 0.5 * Math.cos(((now - t0) / 9000) * 2 * Math.PI);
      if (ref.current) ref.current.style.transform = 'scale(' + (0.97 + b * 0.06).toFixed(3) + ')';
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [breathFn]);
  return <div class={'m3d' + (cls ? ' ' + cls : '')} ref={ref} style={{ width: size + 'px', height: size + 'px' }}><Moon size={size} /></div>;
}
