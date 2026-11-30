import mascotLogo from "@/assets/brand/mascot-logo.webp";

interface BrandMarkProps {
  className?: string;
}

/** Mascota de la marca recortada del set visual; decorativa porque el nombre ya está al lado. */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <img
      src={mascotLogo}
      alt=""
      aria-hidden="true"
      className={`rounded-full object-cover ${className ?? ""}`}
      draggable={false}
    />
  );
}
