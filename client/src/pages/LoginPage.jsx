import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import InstallAppButton from '../components/InstallAppButton';

const DEMO_ACCOUNTS = [
  { role: 'Admin', name: 'Gaurav Pandey', email: 'pandeygaurav9801@gmail.com', tag: 'Full access' },
  { role: 'Field Staff', name: 'Rohan Kapoor', email: 'field@meridian.demo', tag: 'GPS mandatory' },
  { role: 'Employee', name: 'Rohan Kapoor', email: 'employee@meridian.demo', tag: 'Field visits' },
  { role: 'Office Staff', name: 'Ananya Verma', email: 'office@meridian.demo', tag: 'Desk shift' },
];

const DEMO_PASSWORD = 'Password123!';

/* One irregular closed contour, centred on 0,0. Scaled copies build a "hill". */
const CONTOUR =
  'M0,-100 C55,-98 104,-52 100,4 C96,58 50,102 -6,98 C-62,94 -104,48 -98,-8 C-92,-62 -52,-102 0,-100Z';

function Contours({ cx, cy, scales, rotate = 0 }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {scales.map((s, i) => (
        <path
          key={s}
          d={CONTOUR}
          transform={`rotate(${rotate + i * 7}) scale(${s} ${s * 0.82})`}
          fill="none"
          stroke={i === scales.length - 1 ? 'rgba(159,197,168,0.55)' : 'rgba(246,241,231,0.13)'}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  );
}

function SurveyMap({ compact = false }) {
  return (
    <svg
      viewBox="0 0 600 800"
      preserveAspectRatio={compact ? "xMidYMin slice" : "xMidYMid slice"}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {/* lat / long grid */}
      {[100, 200, 300, 400, 500].map((x) => (
        <line key={`v${x}`} x1={x} y1="0" x2={x} y2="800" stroke="rgba(246,241,231,0.05)" />
      ))}
      {[100, 200, 300, 400, 500, 600, 700].map((y) => (
        <line key={`h${y}`} x1="0" y1={y} x2="600" y2={y} stroke="rgba(246,241,231,0.05)" />
      ))}

      <g className="td-drift">
        <Contours cx={430} cy={250} scales={[2.9, 2.45, 2.05, 1.7, 1.38, 1.08, 0.8, 0.54, 0.3]} />
        <Contours cx={140} cy={640} scales={[1.9, 1.55, 1.22, 0.92, 0.64, 0.38]} rotate={40} />
        <Contours cx={560} cy={720} scales={[1.3, 1.0, 0.7, 0.42]} rotate={-20} />
      </g>

      {/* route trail */}
      <path
        d="M 40 420 C 110 360, 110 310, 200 295 S 320 245, 310 195 S 380 125, 470 110"
        fill="none"
        stroke="#ff5a1f"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="2 9"
        opacity="0.35"
      />
      <path
        className="td-route"
        d="M 40 420 C 110 360, 110 310, 200 295 S 320 245, 310 195 S 380 125, 470 110"
        fill="none"
        stroke="#ff5a1f"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* waypoints */}
      {[
        [40, 420, '01'],
        [200, 295, '02'],
        [310, 195, '03'],
      ].map(([x, y, n]) => (
        <g key={n}>
          <circle cx={x} cy={y} r="6" fill="#0c1626" stroke="#f6f1e7" strokeWidth="1.6" />
          {!compact && (
            <text
              x={x + 14}
              y={y + 4}
              fill="rgba(246,241,231,0.55)"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              WP-{n}
            </text>
          )}
        </g>
      ))}

      {/* live beacon */}
      <circle className="td-ping" cx="470" cy="110" r="10" fill="#ff5a1f" />
      <circle className="td-ping" style={{ animationDelay: '1.1s' }} cx="470" cy="110" r="10" fill="#ff5a1f" />
      <circle cx="470" cy="110" r="7" fill="#ff5a1f" stroke="#f6f1e7" strokeWidth="2" />
    </svg>
  );
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function fmtCoord(v, pos, neg) {
  return `${Math.abs(v).toFixed(4)}°${v >= 0 ? pos : neg}`;
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const now = useClock();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [gpsState, setGpsState] = useState('standby'); // standby | acquiring | locked | unavailable
  const [gpsFix, setGpsFix] = useState(null);
  const [showHttpsWarning, setShowHttpsWarning] = useState(false);

  useEffect(() => {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isHttps = window.location.protocol === 'https:';
    if (!isHttps && !isLocal) setShowHttpsWarning(true);
  }, []);

  const doLogin = async (loginEmail, loginPassword) => {
    setError('');
    setSubmitting(true);
    setStatusMessage('Acquiring GPS fix…');

    let lat = gpsFix?.lat ?? null;
    let lng = gpsFix?.lng ?? null;
    if ((lat === null || lng === null) && navigator.geolocation) {
      setGpsState('acquiring');
      const pos = await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (p) => resolve({ lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) }),
          () => resolve({ lat: null, lng: null }),
          { enableHighAccuracy: true, timeout: 3000, maximumAge: 60000 }
        );
      });
      lat = pos.lat;
      lng = pos.lng;
      if (lat !== null && lng !== null) {
        setGpsFix({ lat, lng });
        setGpsState('locked');
      } else {
        setGpsState('unavailable');
      }
    }

    setStatusMessage('Verifying credentials…');
    try {
      await login(loginEmail, loginPassword, {
        latitude: lat,
        longitude: lng,
        deviceInfo: navigator.userAgent,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in');
      setErrorKey((k) => k + 1);
    } finally {
      setSubmitting(false);
      setStatusMessage('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    doLogin(email, password);
  };

  const gpsLabel = {
    standby: { text: 'Standby', dot: 'bg-[#f6f1e7]/50' },
    acquiring: { text: 'Acquiring', dot: 'bg-[#ff5a1f] td-blink' },
    locked: { text: 'Locked', dot: 'bg-[#9fc5a8]' },
    unavailable: { text: 'No signal', dot: 'bg-amber-400' },
  }[gpsState];

  const clock = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateLine = now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });

  return (
    <div className="td-login min-h-screen bg-[var(--paper)] text-[var(--ink)] lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* ───────── Left: survey map panel (desktop) ───────── */}
      <aside className="td-grain relative hidden overflow-hidden bg-[var(--ink)] text-[var(--paper)] lg:flex lg:flex-col lg:justify-between">
        <SurveyMap />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c1626] via-[#0c1626]/30 to-transparent" />

        <header className="td-rise relative z-10 flex items-center justify-between px-10 pt-9" style={{ animationDelay: '0.05s' }}>
          <div className="flex items-center gap-3">
            <BrandGlyph />
            <span className="text-[15px] font-extrabold tracking-tight">
              TrackDesk<span className="text-[var(--signal)]">.</span>
            </span>
          </div>
          <span className="td-mono text-[11px] uppercase tracking-[0.22em] text-[var(--paper)]/50">
            Field Ops Console
          </span>
        </header>

        <div className="relative z-10 px-10 pb-10">
          <p
            className="td-rise td-mono mb-5 text-[11px] uppercase tracking-[0.25em] text-[var(--moss)]"
            style={{ animationDelay: '0.2s' }}
          >
            ◆ Attendance · GPS · Route trails
          </p>
          <h1
            className="td-rise td-display max-w-[13ch] text-[clamp(2.8rem,4.6vw,4.4rem)] leading-[0.98] tracking-[-0.02em]"
            style={{ animationDelay: '0.3s' }}
          >
            Every shift,
            <br />
            <em className="font-normal text-[var(--signal)]">on the map.</em>
          </h1>
          <p
            className="td-rise mt-5 max-w-sm text-[15px] leading-relaxed text-[var(--paper)]/65"
            style={{ animationDelay: '0.42s' }}
          >
            Geofenced punch-ins, live field checkpoints and automatic KM &amp; travel allowance,
            all from your phone.
          </p>

          <div
            className="td-rise mt-10 grid grid-cols-3 border-t border-[var(--paper)]/15 pt-5"
            style={{ animationDelay: '0.55s' }}
          >
            <Readout label="Local time" value={clock} sub={dateLine} />
            <Readout
              label="GPS"
              value={
                <span className="inline-flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${gpsLabel.dot}`} />
                  {gpsLabel.text}
                </span>
              }
              sub="High accuracy"
            />
            <Readout
              label="Position"
              value={gpsFix ? fmtCoord(gpsFix.lat, 'N', 'S') : '—'}
              sub={gpsFix ? fmtCoord(gpsFix.lng, 'E', 'W') : 'Fix on sign-in'}
            />
          </div>
        </div>
      </aside>

      {/* ───────── Mobile hero band ───────── */}
      <div className="td-grain relative h-52 overflow-hidden bg-[var(--ink)] text-[var(--paper)] lg:hidden">
        <SurveyMap compact />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c1626] to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-between px-5 pb-5 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BrandGlyph />
              <span className="text-[15px] font-extrabold tracking-tight">
                TrackDesk<span className="text-[var(--signal)]">.</span>
              </span>
            </div>
            <span className="td-mono text-[11px] text-[var(--paper)]/60">{clock}</span>
          </div>
          <h1 className="td-display text-[2.1rem] leading-none tracking-tight">
            Every shift, <em className="text-[var(--signal)]">on the map.</em>
          </h1>
        </div>
      </div>

      {/* ───────── Right: sign-in sheet ───────── */}
      <main className="relative flex min-h-[calc(100vh-13rem)] flex-col px-5 py-8 sm:px-10 lg:min-h-screen lg:px-16 lg:py-10">
        <div className="td-rise flex items-center justify-between" style={{ animationDelay: '0.1s' }}>
          <span className="td-mono text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/45">
            Sheet 01 / Sign in
          </span>
          <InstallAppButton compact />
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8">
          {showHttpsWarning && (
            <div className="td-rise mb-6 flex gap-3 border-l-[3px] border-amber-500 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <span className="font-bold">Insecure connection.</span> Mobile browsers block GPS over
                plain HTTP. Open this site via HTTPS or localhost.
              </p>
            </div>
          )}

          <div className="td-rise" style={{ animationDelay: '0.18s' }}>
            <h2 className="td-display text-[2.35rem] leading-[1.05] tracking-[-0.015em]">
              Start your <em className="text-[var(--signal)]">shift.</em>
            </h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--ink)]/60">
              Sign in with your work email. Your role and dashboard load automatically.
            </p>
          </div>

          {error && (
            <div
              key={errorKey}
              role="alert"
              className="td-shake mt-6 flex gap-3 bg-[var(--ink)] px-4 py-3 text-[13px] text-[var(--paper)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--signal)]" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="td-rise mt-7 space-y-5" style={{ animationDelay: '0.28s' }}>
            <div>
            <FieldLabel htmlFor="email" index="A">Work email</FieldLabel>
            <div className="td-field mt-2 rounded-[3px]">
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full bg-transparent px-4 py-3.5 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink)]/30 focus:outline-none"
              />
            </div>
            </div>

            <div>
            <FieldLabel htmlFor="password" index="B">Password</FieldLabel>
            <div className="td-field mt-2 flex items-center rounded-[3px]">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="w-full bg-transparent px-4 py-3.5 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink)]/30 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="mr-2 rounded p-2 text-[var(--ink)]/45 transition hover:bg-[var(--paper-2)] hover:text-[var(--ink)]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group relative mt-2 flex w-full items-center justify-between overflow-hidden rounded-[3px] bg-[var(--ink)] py-4 pl-5 pr-2 text-left text-[15px] font-bold text-[var(--paper)] transition active:translate-y-px disabled:cursor-wait"
            >
              <span
                className="absolute inset-y-0 left-0 w-0 bg-[var(--signal)] transition-all duration-500 ease-out group-hover:w-full"
                aria-hidden="true"
              />
              <span className="relative">{submitting ? statusMessage || 'Signing in…' : 'Sign in & locate'}</span>
              <span className="relative flex h-10 w-10 items-center justify-center rounded-[2px] bg-[var(--signal)] text-[var(--ink)] transition group-hover:bg-[var(--ink)] group-hover:text-[var(--signal)]">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                )}
              </span>
            </button>

            <p className="td-mono text-center text-[11px] tracking-wide text-[var(--ink)]/45">
              Accounts are provisioned by your company admin
            </p>
          </form>

          {/* Demo accounts */}
          <section className="td-rise mt-10" style={{ animationDelay: '0.4s' }}>
            <div className="mb-3 flex items-baseline justify-between border-b border-dashed border-[var(--ink)]/20 pb-2">
              <span className="td-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink)]/60">
                Demo badges
              </span>
              <span className="td-mono text-[11px] text-[var(--ink)]/45">pw · {DEMO_PASSWORD}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(DEMO_PASSWORD);
                    doLogin(acc.email, DEMO_PASSWORD);
                  }}
                  className="group relative overflow-hidden rounded-[3px] border border-[#d8ccb4] bg-[#fffdf8] p-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--ink)] hover:shadow-[3px_3px_0_0_var(--ink)] disabled:opacity-50"
                >
                  <span className="absolute inset-y-0 left-0 w-[3px] bg-[var(--signal)] opacity-0 transition group-hover:opacity-100" />
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-[13px] font-extrabold leading-tight">{acc.role}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink)]/30 transition group-hover:text-[var(--signal)]" />
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-[var(--ink)]/60">{acc.name}</p>
                  <p className="td-mono mt-2 inline-block bg-[var(--paper-2)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--ink)]/70">
                    {acc.tag}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>

        <footer className="td-mono flex items-center justify-between text-[10.5px] uppercase tracking-[0.18em] text-[var(--ink)]/40">
          <span>OSM reverse geocoding</span>
          <span className="hidden sm:inline">Secure · HTTPS required for GPS</span>
        </footer>
      </main>
    </div>
  );
}

function BrandGlyph() {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
      <rect x="0.75" y="0.75" width="26.5" height="26.5" rx="3" stroke="#f6f1e7" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M14 6.5C10.96 6.5 8.5 8.96 8.5 12C8.5 16 14 21.5 14 21.5C14 21.5 19.5 16 19.5 12C19.5 8.96 17.04 6.5 14 6.5Z"
        fill="#ff5a1f"
      />
      <circle cx="14" cy="12" r="2.2" fill="#0c1626" />
    </svg>
  );
}

function Readout({ label, value, sub }) {
  return (
    <div className="pr-3">
      <p className="td-mono text-[10px] uppercase tracking-[0.22em] text-[var(--paper)]/40">{label}</p>
      <p className="td-mono mt-1.5 text-[15px] font-medium tabular-nums text-[var(--paper)]">{value}</p>
      <p className="td-mono mt-0.5 text-[11px] text-[var(--paper)]/45">{sub}</p>
    </div>
  );
}

function FieldLabel({ htmlFor, index, children }) {
  return (
    <label htmlFor={htmlFor} className="flex items-center gap-2 text-[12.5px] font-bold text-[var(--ink)]">
      <span className="td-mono flex h-[18px] w-[18px] items-center justify-center rounded-[2px] bg-[var(--ink)] text-[10px] text-[var(--paper)]">
        {index}
      </span>
      {children}
    </label>
  );
}
