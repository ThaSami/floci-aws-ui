// app.jsx — wires shell + pages + dialogs + tweaks.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "light",
  "density": "tight",
  "palette": ["oklch(0.72 0.13 30)", "oklch(0.66 0.14 30)", "oklch(0.93 0.04 30)"],
  "fontScale": 100,
  "sidebarCollapsed": false,
  "emptyDemo": false
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // Apply theme to <html>
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', t.theme);
    document.documentElement.setAttribute('data-density', t.density);
    document.documentElement.style.setProperty('--accent', t.palette[0]);
    document.documentElement.style.setProperty('--accent-hover', t.palette[1]);
    document.documentElement.style.setProperty('--accent-soft', t.palette[2]);
    // Recompute accent-text/border in oklch from the chosen accent — kept simple.
    // (Defaults still apply where unset.)
    document.documentElement.style.setProperty('font-size', (t.fontScale / 100 * 13.5) + 'px');
  }, [t.theme, t.density, t.palette, t.fontScale]);

  // ── Routing
  const [route, setRoute] = React.useState({ page: 'dashboard' });
  const onNavigate = React.useCallback((r) => {
    if (r.create) { setRoute({ page: 'service', service: r.service }); setCreateOpen(true); return; }
    setRoute(r);
    // smooth scroll content to top
    requestAnimationFrame(() => {
      const el = document.querySelector('.fci-main');
      if (el) el.scrollTop = 0;
    });
  }, []);

  // ── Command palette
  const [palOpen, setPalOpen] = React.useState(false);
  React.useEffect(() => {
    const k = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setPalOpen((o) => !o);
      } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        // focus sidebar search
        const el = document.querySelector('.fci-sb-search-input');
        if (el) { e.preventDefault(); el.focus(); }
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  // ── SDK dialog
  const [sdkResource, setSdkResource] = React.useState(null);
  const openSdk = React.useCallback((res) => setSdkResource(res || { kind: 'endpoint' }), []);
  React.useEffect(() => {
    const h = (e) => openSdk(e.detail || { kind: 'endpoint' });
    window.addEventListener('fci-open-sdk', h);
    return () => window.removeEventListener('fci-open-sdk', h);
  }, [openSdk]);

  // ── Create bucket triggered from palette
  const [createOpen, setCreateOpen] = React.useState(false);

  // ── Endpoint
  const [endpoint, setEndpoint] = React.useState('http://localhost:4566');

  // Service page rendering — Round 1 + Round 2
  const renderPage = () => {
    if (route.page === 'dashboard') return <Dashboard onNavigate={onNavigate} openSdk={openSdk} />;
    if (route.page === 'service' && route.service === 's3') {
      if (route.bucket) {
        return <S3BucketDetail bucket={route.bucket} prefix={route.prefix || ''}
                               onNavigate={onNavigate} openSdk={openSdk} endpoint={endpoint} />;
      }
      return <S3BucketList onNavigate={onNavigate} openSdk={openSdk} isEmpty={t.emptyDemo} />;
    }
    if (route.page === 'service' && route.service === 'sqs') {
      if (route.queue) {
        return <SqsQueueDetail queue={route.queue} onNavigate={onNavigate} openSdk={openSdk} />;
      }
      return <SqsQueueList onNavigate={onNavigate} openSdk={openSdk} />;
    }
    if (route.page === 'service') {
      // For non-active services, route to the polished Coming Soon stub.
      return <ComingSoonService serviceId={route.service} onNavigate={onNavigate} />;
    }
    return null;
  };

  return (
    <>
      <ComponentStyles />
      <div style={{ position:'fixed', inset:0, display:'flex', overflow:'hidden' }}>
        <Sidebar
          collapsed={t.sidebarCollapsed}
          onToggleCollapsed={() => setTweak('sidebarCollapsed', !t.sidebarCollapsed)}
          route={route}
          onNavigate={onNavigate}
          theme={t.theme}
          setTheme={(th) => setTweak('theme', th)}
        />
        <main style={{ flex:1, display:'flex', flexDirection:'column', minWidth:0, background: 'var(--bg)' }}>
          <Topbar route={route} onNavigate={onNavigate} openPalette={() => setPalOpen(true)} endpoint={endpoint} setEndpoint={setEndpoint} />
          <div className="fci-main" style={{ flex:1, overflowY:'auto', overflowX:'hidden' }}>
            {renderPage()}
          </div>
        </main>
      </div>

      <CommandPalette open={palOpen} onClose={() => setPalOpen(false)} onNavigate={onNavigate} route={route} />
      <SdkDialog open={!!sdkResource} onClose={() => setSdkResource(null)} resource={sdkResource} endpoint={endpoint} region="us-east-1" />
      <ToastHost />

      <TweaksPanel title="Floci · Tweaks">
        <TweakSection label="Theme">
          <TweakRadio label="Mode" value={t.theme}
                      options={[{ value:'light', label:'Light' }, { value:'dark', label:'Dark' }]}
                      onChange={(v) => setTweak('theme', v)} />
          <TweakColor  label="Accent palette" value={t.palette}
                       options={[
                         ['oklch(0.72 0.13 30)', 'oklch(0.66 0.14 30)', 'oklch(0.93 0.04 30)'],
                         ['oklch(0.72 0.13 50)', 'oklch(0.66 0.14 50)', 'oklch(0.94 0.04 50)'],
                         ['oklch(0.72 0.13 20)', 'oklch(0.66 0.14 20)', 'oklch(0.93 0.04 20)'],
                         ['oklch(0.65 0.18 25)', 'oklch(0.58 0.2 25)', 'oklch(0.93 0.06 25)'],
                         ['oklch(0.68 0.16 35)', 'oklch(0.62 0.17 35)', 'oklch(0.93 0.05 35)'],
                       ]}
                       onChange={(v) => setTweak('palette', v)} />
        </TweakSection>
        <TweakSection label="Density">
          <TweakRadio label="Rows" value={t.density}
                      options={[{ value:'tighter', label:'36' }, { value:'tight', label:'44' }, { value:'comfy', label:'52' }]}
                      onChange={(v) => setTweak('density', v)} />
          <TweakSlider label="Font scale" value={t.fontScale} min={88} max={112} step={4} unit="%"
                       onChange={(v) => setTweak('fontScale', v)} />
        </TweakSection>
        <TweakSection label="Layout">
          <TweakToggle label="Collapse sidebar" value={t.sidebarCollapsed} onChange={(v) => setTweak('sidebarCollapsed', v)} />
          <TweakToggle label="S3 list: empty-state demo" value={t.emptyDemo} onChange={(v) => setTweak('emptyDemo', v)} />
        </TweakSection>
        <TweakSection label="Demos">
          <TweakButton label="Open command palette (⌘K)" onClick={() => setPalOpen(true)} />
          <div style={{height:6}} />
          <TweakButton label="Open SDK snippet dialog" secondary onClick={() => openSdk({ kind: 's3-bucket', bucket: 'floci-images-dev' })} />
        </TweakSection>
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
// Remove the pre-React splash once we've mounted — the sibling-selector hide
// loses a recompute race in some browsers.
requestAnimationFrame(() => document.getElementById('boot')?.remove());
