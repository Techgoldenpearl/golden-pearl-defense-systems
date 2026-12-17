const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round", vectorEffect: "non-scaling-stroke" } as const;

/** The interceptor missile as a line drawing, nose to the right, in a 160 x 76 box. */
export default function MissileArt() {
  return (
    <g {...stroke}>
      <path d="M18 31h96c14 0 26 3 36 7-10 4-22 7-36 7H18z" />
      <path d="M18 32l-6 2v8l6 2" />
      <path d="M22 31l7-16h14l-3 16M22 45l7 16h14l-3-16" />
      <path d="M24 38h20" />
      <path d="M100 31l4-7h8l-2 7M100 45l4 7h8l-2-7" />
      <path d="M46 31v14M112 31v14" strokeOpacity="0.6" />
      <circle cx="147" cy="38" r="1.3" />
      <path d="M10 35H6M9 38H2M10 41H6" />
    </g>
  );
}
