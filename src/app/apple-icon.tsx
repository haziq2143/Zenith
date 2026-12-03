import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#14213D',
          border: '4px solid #9E7B42',
          color: '#FAF8F4',
          fontSize: 96,
          fontFamily: 'Georgia, serif',
          fontWeight: 600,
          letterSpacing: '0.04em',
        }}
      >
        Z
      </div>
    ),
    { ...size }
  );
}
