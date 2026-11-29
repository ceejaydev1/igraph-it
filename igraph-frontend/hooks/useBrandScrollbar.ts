import { useEffect } from 'react';
import { Platform } from 'react-native';

// Shared custom scrollbar for the web build (Diagram Library, Learning
// References). Usage: call useBrandScrollbar() once in the screen and spread
// brandScrollProps onto the ScrollView / FlatList that should use it.

// Themed like the rest of the app's drafting-paper look: the track is a ruler
// (fine tick marks every 12px, a longer one every 60px) and the thumb is a
// brand-blue slider with a little grip of etched lines, like the handle on a
// drafting tool. The thumb brightens on hover and deepens while dragging. No
// arrow buttons. Native platforms keep their own overlay scrollbars.
// Chrome/Safari/Edge use the ::-webkit-scrollbar rules; Firefox can't draw a
// ruler or a grip, so it falls back to a thin brand-coloured scrollbar (kept
// inside @supports because Chrome would otherwise ignore the webkit rules
// when it sees the standard scrollbar-width / scrollbar-color pair).
const SCROLLBAR_ATTR = 'data-igraph-scroll';
const SCROLLBAR_STYLE_ID = 'igraph-scrollbar-style';
const SCROLLBAR_CSS = `
[${SCROLLBAR_ATTR}]::-webkit-scrollbar { width: 16px; height: 16px; }
[${SCROLLBAR_ATTR}]::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
[${SCROLLBAR_ATTR}]::-webkit-scrollbar-corner { background: transparent; }

/* Ruler track: minor ticks hug the right edge, a longer major tick every 60px. */
[${SCROLLBAR_ATTR}]::-webkit-scrollbar-track {
  background-color: transparent;
  background-image:
    linear-gradient(to bottom, rgba(76, 111, 255, 0.55) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(76, 111, 255, 0.22) 1px, transparent 1px);
  background-size: 7px 60px, 4px 12px;
  background-position: right top, right top;
  background-repeat: repeat-y;
}

/* Slider thumb: brand gradient + five etched grip lines in the middle. */
[${SCROLLBAR_ATTR}]::-webkit-scrollbar-thumb {
  min-height: 64px;
  border-radius: 999px;
  border-style: solid;
  border-color: transparent;
  border-width: 3px 5px 3px 3px;
  background-clip: content-box;
  background-repeat: no-repeat;
  background-position: center, center;
  background-size: 4px 13px, 100% 100%;
  background-image:
    repeating-linear-gradient(to bottom, rgba(255, 255, 255, 0.9) 0 1px, transparent 1px 3px),
    linear-gradient(180deg, #7b93ff 0%, #4c6fff 100%);
}
[${SCROLLBAR_ATTR}]::-webkit-scrollbar-thumb:hover {
  background-image:
    repeating-linear-gradient(to bottom, #ffffff 0 1px, transparent 1px 3px),
    linear-gradient(180deg, #6a85ff 0%, #3b5bdb 100%);
}
[${SCROLLBAR_ATTR}]::-webkit-scrollbar-thumb:active {
  background-image:
    repeating-linear-gradient(to bottom, rgba(255, 255, 255, 0.95) 0 1px, transparent 1px 3px),
    linear-gradient(180deg, #3b5bdb 0%, #2f49c7 100%);
}
@supports not selector(::-webkit-scrollbar) {
  [${SCROLLBAR_ATTR}] {
    scrollbar-width: thin;
    scrollbar-color: #4c6fff transparent;
  }
}
`;

export const useBrandScrollbar = () => {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let el = document.getElementById(SCROLLBAR_STYLE_ID) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement('style');
      el.id = SCROLLBAR_STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = SCROLLBAR_CSS;
  }, []);
};

// react-native-web turns dataSet into data-* attributes; the CSS above
// targets this one.
export const brandScrollProps = { dataSet: { igraphScroll: '' } } as any;