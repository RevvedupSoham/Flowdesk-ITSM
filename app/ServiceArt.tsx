// The three planes echo the Flowdesk mark. All decoration stays outside the form.
export default function ServiceArt() {
  return (
    <svg className="serviceArt" viewBox="0 0 540 350" aria-hidden="true">
      <defs>
        <linearGradient id="glass" x2="1" y2=".8">
          <stop stopColor="#9cffe1" />
          <stop offset="1" stopColor="#29cfbf" />
        </linearGradient>
        <linearGradient id="mid" x2="1" y2=".4">
          <stop stopColor="#1e6c89" />
          <stop offset="1" stopColor="#18b7ae" />
        </linearGradient>
        <path
          id="slab"
          d="M254 35Q270 27 286 35L397 92Q416 102 397 112L286 169Q270 177 254 169L143 112Q124 102 143 92Z"
        />
        <pattern id="mesh" width="80" height="40" patternUnits="userSpaceOnUse">
          <path
            d="M0 0L80 40M0 40L80 0"
            stroke="#90eede"
            strokeOpacity=".12"
            fill="none"
          />
        </pattern>
        <radialGradient id="fade">
          <stop offset=".4" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="edge">
          <ellipse cx="270" cy="194" rx="270" ry="160" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="540" height="350" fill="url(#mesh)" mask="url(#edge)" />
      {[
        "M34 155L138 207L223 165",
        "M489 131L373 189L304 155",
        "M95 283L198 231L269 267L367 218L444 256",
      ].map((d, i) => (
        <g key={d} fill="none" stroke="#72efda" strokeWidth="1.5">
          <path d={d} opacity=".32" />
          <path
            d={d}
            className="signal"
            style={{ animationDelay: -i * 1.3 + "s" }}
          />
        </g>
      ))}
      {[
        [34, 155],
        [489, 131],
        [95, 283],
        [444, 256],
      ].map(([x, y]) => (
        <g key={x} fill="#8effdc">
          <circle cx={x} cy={y} r="9" opacity=".16" />
          <circle cx={x} cy={y} r="3" />
        </g>
      ))}
      {[2, 1, 0].map((i) => (
        <g key={i} transform={"translate(0 " + i * 54 + ")"}>
          <g className="plane" style={{ animationDelay: -i * 0.65 + "s" }}>
            <use
              href="#slab"
              y="11"
              fill={["#138d88", "#10526b", "#0f374d"][i]}
              stroke="#5de9d9"
            />
            <use
              href="#slab"
              fill={["url(#glass)", "url(#mid)", "#185470"][i]}
              stroke="#b4ffec"
              strokeWidth="1.5"
            />
            {i === 0 && (
              <path
                d="M227 103L260 120L318 88"
                fill="none"
                stroke="#09475a"
                strokeWidth="13"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}
