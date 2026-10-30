import { useId } from 'react';

export default function MalaysianCoastArt({ className = '' }) {
  const patternId = useId().replace(/:/g, '');
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 1000 620"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`coast-sky-${patternId}`} x1="500" y1="0" x2="500" y2="620" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F0B56D" />
          <stop offset=".55" stopColor="#D77951" />
          <stop offset="1" stopColor="#397878" />
        </linearGradient>
        <linearGradient id={`coast-water-${patternId}`} x1="500" y1="330" x2="500" y2="620" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2E7776" />
          <stop offset="1" stopColor="#153F48" />
        </linearGradient>
        <linearGradient id={`coast-sand-${patternId}`} x1="580" y1="395" x2="580" y2="620" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E6BE8A" />
          <stop offset="1" stopColor="#AE744B" />
        </linearGradient>
      </defs>

      <path fill={`url(#coast-sky-${patternId})`} d="M0 0h1000v385H0z" />
      <circle cx="696" cy="213" r="100" fill="#F6D59B" fillOpacity=".88" />
      <path d="M0 324c137-44 224-41 352 2 134 46 219 36 341-4 114-37 198-32 307 9v289H0V324Z" fill={`url(#coast-water-${patternId})`} />
      <path d="M0 438c117-29 221-26 333 4 113 30 216 31 330-2 126-36 222-36 337-4v184H0V438Z" fill="#286968" fillOpacity=".72" />
      <path d="M0 518c185-48 331-33 470 9 134 40 306 15 530-39v132H0v-102Z" fill={`url(#coast-sand-${patternId})`} />
      <path d="M0 525c193-46 327-29 471 13 140 41 313 14 529-39" stroke="#F1D7AB" strokeOpacity=".58" strokeWidth="4" />
      <path d="M78 379c92-19 169-19 244-2M142 414c72-12 127-9 194 7M624 389c99-25 187-27 300-9M705 431c79-13 145-13 220 1" stroke="#B8D5C7" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />

      {/* Stilt house on the shoreline */}
      <path d="M90 419 225 337l142 81-14 18-128-70-121 73-14-20Z" fill="#3A3028" />
      <path d="M112 420h225v96H112z" fill="#76523A" />
      <path d="M130 437h190v79H130z" fill="#B4784C" />
      <path d="M149 437v79m31-79v79m31-79v79m31-79v79m31-79v79m31-79v79" stroke="#5A402F" strokeOpacity=".58" strokeWidth="5" />
      <path d="M130 459h190M130 484h190" stroke="#E0AD72" strokeOpacity=".55" strokeWidth="3" />
      <path d="M125 516h12v55h-12zm77 0h12v55h-12zm77 0h12v55h-12z" fill="#49372B" />
      <path d="M145 571h170" stroke="#3F3329" strokeWidth="8" strokeLinecap="round" />

      {/* Coconut palm silhouette */}
      <path d="M829 509c-23-111-26-201-3-294" stroke="#45372D" strokeWidth="17" strokeLinecap="round" />
      <path d="M824 221c-61-91-119-99-170-72 59 4 91 36 111 91-69-54-122-48-154-12 59-7 102 12 143 52-76-27-126-3-143 40 55-26 103-19 161 7-70 4-103 39-102 82 38-37 82-47 150-38" fill="#214C42" />
      <path d="M824 221c37-102 95-128 151-110-57 15-81 55-91 111 58-68 113-71 153-44-58 7-96 37-126 84 68-45 123-36 149 1-59-12-104 6-153 41 69-17 111 8 120 50-47-29-93-31-156-12" fill="#315F4B" />
      <path d="M823 222c-7-72 13-126 57-163M824 222c34-67 78-104 142-110M824 222c-49-55-101-76-166-65M824 222c63-40 121-46 183-22M824 222c-69-27-126-23-182 14" stroke="#83A277" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" />
      <path d="M817 220c-10-21-9-38 2-50 15 11 19 28 11 51m4-5c12-22 27-31 44-28 0 19-12 33-35 41" fill="#74523C" />

      {/* Distant shoreline huts */}
      <path d="m424 456 43-30 48 31-4 8-44-25-38 25-5-9Z" fill="#33473E" />
      <path d="M434 459h74v40h-74z" fill="#79563B" />
      <path d="m527 473 34-23 35 23-3 7-33-18-29 18-4-7Z" fill="#33473E" />
      <path d="M535 476h55v30h-55z" fill="#92633F" />

      {/* Batik-inspired corner marks */}
      <g stroke="#F4D9A5" strokeOpacity=".46" strokeWidth="2">
        <path d="M28 36c19 0 28 9 28 28-19 0-28-9-28-28Zm0 0c0 19-9 28-28 28 0-19 9-28 28-28Zm0 0c13-13 25-13 38 0-13 13-25 13-38 0Z" />
        <path d="M972 36c-19 0-28 9-28 28 19 0 28-9 28-28Zm0 0c0 19 9 28 28 28 0-19-9-28-28-28Zm0 0c-13-13-25-13-38 0 13 13 25 13 38 0Z" />
      </g>
    </svg>
  );
}
