import { memo } from 'react';
import { useSvg } from '../state/svg';
import { SIGN_BY_ID } from '../data/catalog';

/** Оригинальное изображение знака (SVG из исходного каталога). */
export const SignImage = memo(function SignImage({
  id,
  className = '',
  label,
}: {
  id: string;
  className?: string;
  label?: string;
}) {
  const { catalog, status } = useSvg();
  const svg = catalog?.svgs[id];
  const sign = SIGN_BY_ID.get(id);
  if (svg) {
    return (
      <div
        role="img"
        aria-label={label ?? sign?.nameRu ?? id}
        className={`sign-svg flex items-center justify-center ${className}`}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }
  return (
    <div role="img" aria-label={label ?? id} className={`flex items-center justify-center ${className}`}>
      <div
        className={`h-full w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 ${
          status === 'loading' ? 'animate-pulse' : ''
        }`}
      />
    </div>
  );
});
