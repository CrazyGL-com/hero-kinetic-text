import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from 'react';
import CrazyGLWrapper, { loadGoogleFont, useHeroAnimationFrame, useScrollProgress, useHeroReady } from '@crazygl/core';
import metadata from './metadata.json';
import './style.css';
const W = { '100': '100', '200': '200', '300': '300', '400': '400', '500': '500', '600': '600', '700': '700', '800': '800', '900': '900' };
function easeOutBack(t) { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function mapWindow(raw, startPct, endPct) {
    const s = Math.max(0, Math.min(1, startPct / 100));
    const e = Math.max(s + 1e-3, Math.min(1, endPct / 100));
    return Math.max(0, Math.min(1, (raw - s) / (e - s)));
}
function KineticTextHero(props) {
    const { rootRef, reducedMotion, lines = 'MOVE\nTHINGS\nFORWARD', trigger = 'reveal', perWordMs = 500, stagger = 220, loopAfter = 3, scrollStart = 15, scrollEnd = 70, textColor = '#ffffff', accentColor = '#ff5c8a', fontSize = 130, headingFontFamily = 'Inter', headingFontWeight = '900', transparentBackground = false, bgColor = '#0a0c14', } = props;
    const weight = W[String(headingFontWeight)] ?? '900';
    useHeroReady(props);
    const scrollP = useScrollProgress(rootRef);
    React.useEffect(() => { if (!headingFontFamily || headingFontFamily === 'Inherit')
        return; try {
        loadGoogleFont(headingFontFamily, { weights: ['400', '500', '600', '700', '800', '900'] });
    }
    catch { /* */ } }, [headingFontFamily]);
    const list = React.useMemo(() => String(lines || '').split('\n').map((l) => l.trim()).filter(Boolean), [lines]);
    const refs = React.useRef([]);
    const t = React.useRef(0);
    // Reset the one-shot timer when the trigger flips back to `load`
    // so toggling between modes replays the entrance.
    React.useEffect(() => { t.current = 0; }, [trigger, lines]);
    useHeroAnimationFrame(rootRef, ({ delta }) => {
        if (reducedMotion)
            return;
        const dur = Math.max(0.1, perWordMs / 1000);
        const stg = Math.max(0, stagger / 1000);
        const N = list.length;
        const totalIntro = dur + stg * Math.max(0, N - 1);
        // `globalT` is how far the choreography has advanced, in
        // seconds. Each trigger derives it differently; the per-line
        // math downstream is unchanged.
        let globalT = 0;
        if (trigger === 'loop') {
            t.current += delta;
            const cycle = totalIntro + loopAfter;
            globalT = t.current % cycle;
        }
        else if (trigger === 'load') {
            t.current += delta;
            globalT = Math.min(totalIntro, t.current);
        }
        else {
            globalT = mapWindow(scrollP, scrollStart, scrollEnd) * totalIntro;
        }
        for (let i = 0; i < N; i++) {
            const el = refs.current[i];
            if (!el)
                continue;
            const local = Math.max(0, Math.min(1, (globalT - i * stg) / dur));
            const e = easeOutBack(local);
            el.style.opacity = `${local}`;
            el.style.transform = `translateY(${(1 - e) * 100}px) rotate(${(1 - e) * (i % 2 === 0 ? -10 : 10)}deg) scale(${0.6 + e * 0.4})`;
        }
    });
    const ff = headingFontFamily && headingFontFamily !== 'Inherit' ? `"${headingFontFamily}", system-ui` : 'system-ui';
    return (_jsxs(_Fragment, { children: [_jsx("crazygl-stage", { style: { background: transparentBackground ? 'transparent' : bgColor } }), _jsx("crazygl-content", { children: _jsx("div", { className: "crazygl-kt-wrap", style: { fontFamily: ff, fontWeight: weight, fontSize: `${Math.max(28, fontSize)}px` }, children: list.map((line, i) => (_jsx("div", { ref: (el) => { refs.current[i] = el; }, className: "crazygl-kt-line", style: { color: i === 1 ? accentColor : textColor }, children: line }, i))) }) })] }));
}
export default function KineticText(props) { return _jsx(CrazyGLWrapper, { hero: KineticTextHero, metadata: metadata, ...props }); }
export { metadata };
