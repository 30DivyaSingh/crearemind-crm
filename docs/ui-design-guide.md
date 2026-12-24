# UI Design Guide

## Colors
- Sidebar and buttons: slate-900 (dark blue), white text
- Hover and chart bars: slate-700
- Secondary text: reduced opacity

## Typography
- Page title: text-2xl, bold
- Section and card titles: semibold or small text
- Card value: text-2xl, bold

## Spacing and shapes
- Page padding: p-6
- Gap between cards: gap-4
- Cards: rounded-lg with border
- Buttons and inputs: rounded

## Responsive behaviour
- Sidebar: top on small screens, left from md
- Stat cards: 1 column, 2 from sm, 4 from lg
- Charts: 1 column, 2 from lg

## Components
Button, Card, SearchBar, StateMessage, BarChart, RecentActivities

## Accessibility
- Report dropdown and search input have aria-label
- Chart values are shown as text, not only as bars
- Not yet tested against WCAG 2.2