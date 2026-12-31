/** The address of this site as a QR code, with the white margin scanners need. */
export const QrCode = ({ label }: { label: string }) => (
  <svg className="qr" role="img" aria-label={label} viewBox={`-4 -4 ${__QR__.size + 8} ${__QR__.size + 8}`} shapeRendering="crispEdges">
    <rect x="-4" y="-4" width="100%" height="100%" fill="#fff" />
    <path d={__QR__.path} fill="#05080f" />
  </svg>
);
