import React, { useEffect, useState, useRef } from 'react';

/* ═══════════════════════════════════════════════════════════════════════════
   F1 Track Loader
   Full-screen overlay shown while audio is being analyzed.
   • Monaco-style SVG circuit
   • Car animated along the track with SVG <animateMotion>
   • Flickering telemetry, sector LEDs, radio chatter, lap timer
═══════════════════════════════════════════════════════════════════════════ */

// Monaco Grand Prix circuit — simplified but recognisable shape
// Coordinates fit in a 640×420 viewBox
const TRACK_D =
  'M 380,55 ' +
  'L 440,55 L 480,75 L 510,105 L 512,140 ' +
  'C 512,162 498,175 478,178 ' +
  'L 430,185 C 408,190 392,202 384,222 ' +
  'C 376,242 378,262 388,278 ' +
  'L 402,296 C 414,314 418,334 412,354 ' +
  'C 406,370 392,380 374,384 ' +
  'L 344,390 C 316,394 286,390 262,378 ' +
  'L 238,364 C 218,350 204,330 200,308 ' +
  'C 196,286 202,264 206,244 ' +
  'L 206,224 C 205,206 196,190 182,174 ' +
  'L 158,148 C 142,128 132,104 136,80 ' +
  'C 140,58 158,44 178,38 ' +
  'L 220,28 L 270,22 L 320,22 L 360,36 L 380,55 Z';

// Chatter lines that scroll while analyzing
const RADIO_CHATTER = [
  '"Box this lap, box this lap."',
  '"Copy, understood. Pushing now."',
  '"Tyres are in the optimal window."',
  '"Gap to P2 is 1.4, 1.4."',
  '"DRS enabled — attack, attack."',
  '"Sector two looks very clean."',
  '"Fuel delta nominal, you\'re good."',
  '"Safety car in — box, box, box!"',
  '"Engine mode eleven, eleven."',
  '"Brake bias: front minus two."',
  '"Undercut window is opening."',
  '"We are investigating the issue."',
];

/* ── Lap timer that counts up ── */
function LapTimer() {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - start), 100);
    return () => clearInterval(id);
  }, []);
  const m = Math.floor(elapsed / 60000);
  const s = Math.floor((elapsed % 60000) / 1000).toString().padStart(2, '0');
  const t = Math.floor((elapsed % 1000) / 100);
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 3 }}>Analysis Time</div>
      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 30, fontWeight: 700, color: '#E80020', letterSpacing: '.04em', lineHeight: 1 }}>
        {m}:{s}.<span style={{ fontSize: 20 }}>{t}</span>
      </div>
    </div>
  );
}

/* ── Flickering telemetry number ── */
function Gauge({ label, base, spread = 8, unit, color = '#00D2BE' }) {
  const [val, setVal] = useState(base);
  useEffect(() => {
    const id = setInterval(
      () => setVal(Math.round(base + (Math.random() - 0.5) * spread)),
      280 + Math.random() * 140
    );
    return () => clearInterval(id);
  }, [base, spread]);
  return (
    <div style={{ textAlign: 'center', minWidth: 58 }}>
      <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.35)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 20, fontWeight: 700, color, lineHeight: 1 }}>{val}</div>
      <div style={{ fontSize: 7, color: 'rgba(255,255,255,0.25)', marginTop: 1 }}>{unit}</div>
    </div>
  );
}

/* ── Sector split LEDs ── */
function SectorLEDs() {
  const [lit, setLit] = useState(-1);
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      setLit(i % 4 === 3 ? -1 : i % 4);
      i++;
    }, 900);
    return () => clearInterval(id);
  }, []);
  const COLORS = ['#22c55e', '#f59e0b', '#a855f7'];
  return (
    <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
      {COLORS.map((c, i) => (
        <div key={i} style={{
          width: 34, height: 9, borderRadius: 2,
          background: lit === i ? c : 'rgba(255,255,255,0.07)',
          boxShadow: lit === i ? `0 0 12px ${c}` : 'none',
          transition: 'background .18s, box-shadow .18s',
        }} />
      ))}
    </div>
  );
}

/* ── Radio chatter text ── */
function RadioChatter() {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const id = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx(i => (i + 1) % RADIO_CHATTER.length);
        setVisible(true);
      }, 280);
    }, 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <div style={{
      fontFamily: "'JetBrains Mono',monospace", fontSize: 11,
      color: '#00D2BE', opacity: visible ? 1 : 0,
      transition: 'opacity .28s',
      textAlign: 'center', maxWidth: 340,
      padding: '7px 14px',
      background: 'rgba(0,210,190,0.07)',
      border: '1px solid rgba(0,210,190,0.18)',
      borderRadius: 3,
    }}>
      <span style={{ color: 'rgba(255,255,255,0.3)', marginRight: 6 }}>RADIO ›</span>
      {RADIO_CHATTER[idx]}
    </div>
  );
}

/* ── Animated speedometer ── */
function Speedo() {
  const CORNERS = [310, 290, 130, 275, 320, 240, 170, 315, 295, 90, 255, 312];
  const targetRef = useRef(310);
  const [speed, setSpeed] = useState(310);
  useEffect(() => {
    let i = 0;
    const switchId = setInterval(() => {
      targetRef.current = CORNERS[i % CORNERS.length]; i++;
    }, 1300);
    const animId = setInterval(() => {
      setSpeed(s => Math.round(s + (targetRef.current - s) * 0.2));
    }, 45);
    return () => { clearInterval(switchId); clearInterval(animId); };
  }, []);
  const c = speed > 270 ? '#E80020' : speed > 200 ? '#f59e0b' : '#00D2BE';
  return (
    <div style={{ textAlign: 'center', minWidth: 65 }}>
      <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.35)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 2 }}>Speed</div>
      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 22, fontWeight: 700, color: c, lineHeight: 1, transition: 'color .3s' }}>{speed}</div>
      <div style={{ fontSize: 7, color: 'rgba(255,255,255,0.25)', marginTop: 1 }}>km/h</div>
    </div>
  );
}

/* ── Main component ── */
export default function F1TrackLoader({ visible, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setOpacity(1)));
    } else {
      setOpacity(0);
      const t = setTimeout(() => setMounted(false), 600);
      return () => clearTimeout(t);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const handleKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [visible, onClose]);

  if (!mounted) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 8500,
      background: 'rgba(3,3,10,0.97)',
      backdropFilter: 'blur(16px)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 24,
      opacity, transition: 'opacity .5s cubic-bezier(.16,1,.3,1)',
    }}>

      {/* CRT scanline texture */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
        backgroundImage: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.07) 3px,rgba(0,0,0,0.07) 4px)',
      }} />

      {/* Close button if previewing/demoing */}
      {onClose && (
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: 20, right: 24, zIndex: 10,
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: 'rgba(255,255,255,0.8)',
            padding: '6px 14px', borderRadius: 3,
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: 12, fontWeight: 700, letterSpacing: '0.1em',
            textTransform: 'uppercase', cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(232,0,32,0.4)'; e.currentTarget.style.borderColor = '#E80020'; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = 'rgba(255,255,255,0.8)'; }}
        >
          ESC / CLOSE PREVIEW ✕
        </button>
      )}

      {/* Red corner accents */}
      {[
        { top: 0, left: 0, borderRight: 'none', borderBottom: 'none' },
        { top: 0, right: 0, borderLeft: 'none', borderBottom: 'none' },
        { bottom: 0, left: 0, borderRight: 'none', borderTop: 'none' },
        { bottom: 0, right: 0, borderLeft: 'none', borderTop: 'none' },
      ].map((s, i) => (
        <div key={i} style={{
          position: 'absolute', width: 40, height: 40,
          border: '2px solid rgba(232,0,32,0.5)',
          ...s, zIndex: 1,
        }} />
      ))}

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>

        {/* Title block */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: "'Barlow Condensed',sans-serif", fontSize: 11, letterSpacing: '.3em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)', marginBottom: 4 }}>
            Pit-Wall Intelligence · Processing
          </div>
          <div style={{ fontFamily: "'Barlow Condensed',sans-serif", fontSize: 30, fontWeight: 900, letterSpacing: '.12em', textTransform: 'uppercase', color: '#fff' }}>
            <span style={{ color: '#E80020' }}>ANALYZING</span> RADIO CLIP
          </div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9, color: 'rgba(255,255,255,0.28)', marginTop: 5, letterSpacing: '.08em' }}>
            Whisper STT · Wav2Vec2 Dimensional Emotion · FastF1 Alignment
          </div>
        </div>

        {/* Monaco circuit SVG */}
        <div style={{ position: 'relative' }}>
          <svg
            viewBox="80 10 480 400"
            width={520}
            height={380}
            style={{ display: 'block', overflow: 'visible' }}
          >
            <defs>
              {/* Glow filters */}
              <filter id="ftl-glow-red" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
              <filter id="ftl-glow-soft" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
              <filter id="ftl-exhaust" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="6"/>
              </filter>

              {/* Car motion path */}
              <path id="ftl-car-path" d={TRACK_D} />
            </defs>

            {/* ── Track layers (outermost to innermost) ── */}

            {/* Outer glow halo */}
            <path d={TRACK_D} fill="none"
              stroke="rgba(232,0,32,0.08)" strokeWidth={26}
              strokeLinecap="round" strokeLinejoin="round"/>

            {/* Tarmac base */}
            <path d={TRACK_D} fill="none"
              stroke="#16162a" strokeWidth={20}
              strokeLinecap="round" strokeLinejoin="round"/>

            {/* Surface texture dashes */}
            <path d={TRACK_D} fill="none"
              stroke="#1e1e38" strokeWidth={16}
              strokeLinecap="round" strokeLinejoin="round"/>

            {/* White edge lines */}
            <path d={TRACK_D} fill="none"
              stroke="rgba(255,255,255,0.12)" strokeWidth={19}
              strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray="1 18" />

            {/* Centre line (dashed) */}
            <path d={TRACK_D} fill="none"
              stroke="rgba(255,255,255,0.04)" strokeWidth={1}
              strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray="8 12" />

            {/* ── Kerb markers at key corners ── */}
            {[
              [380, 55],   // La Rascasse approach
              [510, 140],  // Massenet
              [384, 222],  // Casino Square exit
              [206, 244],  // Loews
              [136, 80],   // St. Devote
            ].map(([cx, cy], i) => (
              <g key={i}>
                <circle cx={cx} cy={cy} r={7} fill="none"
                  stroke="rgba(232,0,32,0.45)" strokeWidth={2}/>
                <circle cx={cx} cy={cy} r={2.5} fill="rgba(232,0,32,0.3)"/>
              </g>
            ))}

            {/* ── Sector markers ── */}
            {[
              { x: 512, y: 140, label: 'S1', color: '#22c55e' },
              { x: 206, y: 244, label: 'S2', color: '#f59e0b' },
              { x: 136, y: 80,  label: 'S3', color: '#a855f7' },
            ].map(({ x, y, label, color }) => (
              <g key={label}>
                <circle cx={x} cy={y} r={10}
                  fill={`${color}22`} stroke={`${color}88`} strokeWidth={1.5}/>
                <text x={x} y={y + 3.5} fill={color} fontSize={7}
                  fontFamily="JetBrains Mono,monospace"
                  textAnchor="middle" fontWeight="700">{label}</text>
              </g>
            ))}

            {/* ── Pit lane & S/F line ── */}
            <line x1={374} y1={48} x2={380} y2={64}
              stroke="rgba(255,255,255,0.5)" strokeWidth={3}
              strokeDasharray="3 3"/>
            <text x={358} y={46} fill="rgba(255,255,255,0.35)"
              fontSize={7} fontFamily="JetBrains Mono,monospace"
              letterSpacing=".08em">S/F</text>
            <text x={340} y={60} fill="rgba(232,0,32,0.5)"
              fontSize={7} fontFamily="JetBrains Mono,monospace"
              letterSpacing=".06em">PIT ›</text>

            {/* Circuit name watermark */}
            <text x={320} y={210} fill="rgba(255,255,255,0.025)"
              fontSize={48} fontFamily="Barlow Condensed,sans-serif"
              fontWeight={900} textAnchor="middle"
              letterSpacing=".08em" transform="rotate(-15,320,210)">MONACO</text>

            {/* ── Animated F1 car using animateMotion ── */}

            {/* Exhaust flame (follows car, offset behind) */}
            <g filter="url(#ftl-exhaust)" opacity={0.6}>
              <ellipse rx={9} ry={3} fill="#FF6000">
                <animateMotion dur="3.6s" repeatCount="indefinite" rotate="auto">
                  <mpath href="#ftl-car-path"/>
                </animateMotion>
              </ellipse>
            </g>

            {/* Car body group */}
            <g filter="url(#ftl-glow-red)">
              {/* Tyre tracks (shadow) */}
              <g opacity={0.3}>
                <ellipse cx={-5} cy={3} rx={12} ry={5} fill="rgba(0,0,0,0.6)">
                  <animateMotion dur="3.6s" repeatCount="indefinite" rotate="auto">
                    <mpath href="#ftl-car-path"/>
                  </animateMotion>
                </ellipse>
              </g>

              {/* Main car */}
              <g>
                {/* Rear wing */}
                <rect x={-13} y={-4} width={6} height={8} rx={0.8} fill="#C80010" opacity={0.95}/>
                {/* Side pods */}
                <rect x={-10} y={-3} width={18} height={6} rx={1.5} fill="#E80020"/>
                {/* Main body */}
                <ellipse rx={9} ry={3.5} fill="#E80020"/>
                {/* Cockpit opening */}
                <ellipse cx={1} cy={-1} rx={4} ry={2.2} fill="#0a0818"/>
                {/* Helmet */}
                <circle cx={1} cy={-1.5} r={2.2} fill="#ff3555"/>
                <circle cx={1.5} cy={-2} r={0.8} fill="rgba(255,255,255,0.4)"/>
                {/* Front nose */}
                <path d="M 9,-1.5 L 14,0 L 9,1.5" fill="#C80010" opacity={0.9}/>
                {/* Front wing */}
                <rect x={10} y={-3} width={5} height={6} rx={0.6} fill="#C80010"/>
                {/* Number plate area */}
                <rect x={-2} y={-1} width={5} height={2} rx={0.5} fill="rgba(255,255,255,0.15)"/>
                {/* HP logo (tiny) */}
                <text x={0} y={0.8} fill="white" fontSize={1.8}
                  fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">hp</text>

                {/* ── Tyres ── */}
                {[[-7, -4], [-7, 4], [6, -4], [6, 4]].map(([tx, ty], i) => (
                  <g key={i}>
                    <circle cx={tx} cy={ty} r={2.8} fill="#0d0d0d" stroke="#222" strokeWidth={0.4}/>
                    <circle cx={tx} cy={ty} r={1.4} fill="#1a1a1a"/>
                    {/* Rim */}
                    <circle cx={tx} cy={ty} r={2.2} fill="none" stroke="#f59e0b" strokeWidth={0.5} opacity={0.7}/>
                  </g>
                ))}

                {/* Brake disc glow — rear */}
                <circle cx={-7} cy={-4} r={1.8} fill="rgba(255,100,0,0.75)"/>
                <circle cx={-7} cy={4}  r={1.8} fill="rgba(255,100,0,0.75)"/>

                {/* animateMotion drives the whole car */}
                <animateMotion dur="3.6s" repeatCount="indefinite" rotate="auto">
                  <mpath href="#ftl-car-path"/>
                </animateMotion>
              </g>
            </g>
          </svg>

          {/* Lap counter badge */}
          <div style={{
            position: 'absolute', top: 8, right: 8,
            fontFamily: "'JetBrains Mono',monospace",
            fontSize: 10, color: 'rgba(255,255,255,0.4)',
            background: 'rgba(0,0,0,0.6)',
            border: '1px solid rgba(255,255,255,0.08)',
            padding: '3px 8px', borderRadius: 3,
            letterSpacing: '.1em',
          }}>Circuit de Monaco · 3.337 km</div>
        </div>

        {/* ── Telemetry strip ── */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 20,
          padding: '12px 24px',
          background: 'rgba(8,8,18,0.85)',
          border: '1px solid rgba(255,255,255,0.07)',
          borderRadius: 4,
        }}>
          <LapTimer />
          <div style={{ width: 1, height: 44, background: 'rgba(255,255,255,0.08)' }}/>
          <Speedo />
          <Gauge label="Throttle" base={92} spread={6} unit="%" color="#22c55e"/>
          <Gauge label="Brake" base={14} spread={10} unit="%" color="#f59e0b"/>
          <Gauge label="Gear" base={7} spread={1} unit="G" color="#00D2BE"/>
          <Gauge label="RPM" base={11800} spread={400} unit="rpm" color="#a855f7"/>
          <div style={{ width: 1, height: 44, background: 'rgba(255,255,255,0.08)' }}/>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.35)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6 }}>Sectors</div>
            <SectorLEDs/>
          </div>
        </div>

        {/* ── Radio chatter ── */}
        <RadioChatter/>

        {/* ── Pulsing dots progress ── */}
        <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
          {[0,1,2,3,4].map(i => (
            <div key={i} style={{
              width: 7, height: 7, borderRadius: '50%',
              background: '#E80020',
              animation: `ftl-dot ${1.2}s ${i * 0.18}s ease-in-out infinite`,
            }}/>
          ))}
        </div>

      </div>

      {/* Injected keyframes */}
      <style>{`
        @keyframes ftl-dot {
          0%, 80%, 100% { opacity:.18; transform:scale(.75); }
          40%  { opacity:1; transform:scale(1.35); box-shadow:0 0 10px #E80020; }
        }
      `}</style>
    </div>
  );
}
