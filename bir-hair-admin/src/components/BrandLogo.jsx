export default function BrandLogo({ className = '', alt = 'B.I.R Hair Factory India' }) {
  const logoUrl = `${import.meta.env.BASE_URL}logo.png`;

  return (
    <img
      className={className}
      src={logoUrl}
      alt={alt}
      width="1003"
      height="1078"
    />
  );
}
