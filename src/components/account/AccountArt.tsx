export function AccountArt({ signup }: { signup: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="w-full max-w-[480px]"
      viewBox="0 0 480 350"
      fill="none"
      stroke="#17221f"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse
        cx="235"
        cy="181"
        rx="219"
        ry="96"
        transform="rotate(-23 235 181)"
        strokeDasharray="4 10"
        strokeWidth="2"
      />
      <circle cx="241" cy="173" r="151" fill="#fff9e6" stroke="none" opacity=".52" />
      {signup ? (
        <g transform="rotate(-9 235 170)">
          <rect x="101" y="82" width="284" height="196" rx="23" fill="#17221f" />
          <rect x="94" y="74" width="284" height="196" rx="23" fill="#fff9e6" />
          <path d="M94 116V97Q94 74 117 74H355Q378 74 378 97V116Z" fill="#64e3be" />
          <rect x="199" y="89" width="74" height="12" rx="6" fill="#17221f" />
          <path d="M217 94L188 12H220L249 94Z" fill="#ff976c" />
          <path d="M222 94L251 12H283L254 94Z" fill="#ffc960" />
          <rect x="116" y="137" width="104" height="111" rx="14" fill="#cbbfff" />
          <path d="M129 246Q129 210 168 210Q206 210 207 246Z" fill="#61e2c0" />
          <path d="M146 173Q137 212 166 214Q192 216 192 171Z" fill="#bb714d" />
          <path
            d="M144 188Q123 170 141 160Q140 144 156 149Q169 134 180 149Q208 146 195 174Q181 180 165 168Q164 185 144 188Z"
            fill="#17221f"
          />
          <path d="M161 187v2M181 185v2M165 199q6 5 12-1" />
          <path d="M244 151h99M244 173h62M244 225h26" strokeWidth="7" />
          <circle cx="341" cy="232" r="46" fill="#61e2c0" />
          <path d="M320 231l14 15 28-31" strokeWidth="9" />
        </g>
      ) : (
        <g transform="rotate(-5 234 165)">
          <rect x="76" y="54" width="326" height="229" rx="24" fill="#17221f" />
          <rect x="70" y="46" width="326" height="229" rx="24" fill="#bdaaff" />
          <path d="M70 85V70Q70 46 94 46H372Q396 46 396 70V85Z" fill="#fff9e6" />
          <path d="M94 66h1m15 0h1m15 0h1" strokeWidth="8" />
          <path
            d="M158 262Q126 256 146 209Q155 181 158 154Q165 95 230 97Q306 93 307 182Q310 204 326 233Q337 260 306 262Z"
            fill="#17221f"
          />
          <path d="M119 275Q129 222 210 216H259Q325 223 343 275Z" fill="#ff9567" />
          <path d="M211 195v27q22 33 46 0v-35" fill="#cb7750" />
          <path
            d="M183 156Q207 156 230 120Q244 153 281 156V176Q269 216 234 216Q190 216 183 156Z"
            fill="#ffbd90"
          />
          <path d="M205 166v5M251 166v5M222 188q10 10 23-1M228 165l-3 12h5" />
          <path d="M168 168Q168 104 233 104Q294 104 297 168" stroke="#fff9e6" strokeWidth="9" />
          <rect x="158" y="155" width="26" height="46" rx="12" fill="#61e2c0" />
          <rect x="280" y="155" width="26" height="46" rx="12" fill="#61e2c0" />
          <path d="M293 202Q291 220 258 211" />
          <rect x="247" y="204" width="17" height="11" rx="5" fill="#17221f" />
          <path d="M107 156v15m10-27v39m10-32v25" strokeWidth="6" />
        </g>
      )}
      <g transform={signup ? "translate(32 180) rotate(8)" : "translate(307 41) rotate(8)"}>
        <path
          d="M0 14Q0 0 14 0H97Q111 0 111 14V55Q111 69 97 69H51L27 89V69H14Q0 69 0 55Z"
          fill={signup ? "#ff996e" : "#ffcf70"}
        />
        {signup ? (
          <path d="M55 17v35M38 35h34" strokeWidth="7" />
        ) : (
          <path d="M31 35h1m23 0h1m23 0h1" strokeWidth="10" />
        )}
      </g>
      <path d="M69 31l7 24 24 7-24 7-7 24-7-24-24-7 24-7Z" fill="#ffcf70" />
      <path d="M402 224l6 21 21 6-21 6-6 21-6-21-21-6 21-6Z" fill="#fff9e6" />
      <path d="M175 314q63 18 127-2m-100 15q41 9 78-1" strokeWidth="3" />
    </svg>
  );
}
