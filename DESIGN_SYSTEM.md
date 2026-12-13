# Skyline design system

Skyline is the accepted direction for [the next clean.dev release](https://github.com/mtrenker/clean.dev/issues/152).
This is a design reference, not a description of what is deployed. The current public styles live in
[globals.css](apps/web/src/app/globals.css). The older component guide below is historical.

**Give people the pleasure of figuring something out.** The entrance invites a little exploration.
A reader who came for a specific answer can ignore the artwork, follow a link or just scroll.
The same curiosity should come through in Martin's writing and the decisions he describes making
with colleagues.

[Run the offline artwork and motion reference](docs/skyline/README.md) ·
[Desktop crop](docs/skyline/views/desktop.webp) · [Touch crop](docs/skyline/views/touch.webp)

## From skyline to article

1. **Entrance.** Keep the midnight sky in both themes. A luminous, finely textured motif floats
   above crisp pixel buildings and a railway. The difference in texture gives depth. Leave quiet
   space behind the wordmark, short description, story links and a one-line question or hint.
   The sky belongs to Martin. It can hold a jellyfish, something seasonal or a new experiment.
   Changing the art never requires publishing an article.
2. **Crossing the railway.** Use normal document flow, not a splash screen, scroll lock or
   simulated desktop. The train can move with scroll; idle motion never moves the city or text.
   Bring the compact sticky masthead into view below the horizon. Keep real links alongside
   the optional Ctrl/Cmd+K jump menu. Small path-like details are enough; no shell to operate.
3. **Reading.** Give the question, explanation and controls the most room. Use an illustration
   to show what changes when the reader acts. A simulation must explain its assumptions and
   outcome in text too. Keep decorative motion out of the reading column. Carry the city into
   the page through pixel section markers, diagrams and the illustrated waterfront footer.
4. **Person and work.** Use Martin's photograph rather than a pixel portrait. Describe a real
   decision and what changed for the people doing the work before dates, titles or tools.
   Keep the consulting and contact paths short. Preserve the separate print CV and Markdown
   dossier. The homepage is neither a screening matrix nor a catalogue of services.

Skip glass panels, frosted 3D objects and app windows. The night sky carries the glow. Below it,
use flat surfaces, spacing and fine rules to separate ideas. Never trade legibility for atmosphere.

## Colour and type

Values from the reviewed composition, grouped by role. Keep the entrance independent of the
reading theme. Use the existing public theme mechanism when integrating these values.

| Role | Night | Light |
| --- | --- | --- |
| Page / raised surface | `#080f1c` / `#11192d` | `#f7f6ff` / `#ffffff` |
| Heading / body | `#f6f4ff` / `#d7deee` | `#211b3c` / `#41395d` |
| Secondary text / divider | `#b3bcd9` / `#333959` | `#5e5678` / `#cbc9e1` |
| Link or active value | `#78eaff` | `#5034a5` |
| Focus or secondary emphasis | `#ff85c2` | `#a70f65` |

On the sky use off-white text over a local dark scrim. Pair the selected story's cyan
(`#7bffff`) with a pixel pointer. Keep a separate visible focus outline. Never rely on colour
or glow alone. Check contrast against the brightest frame of each motif, not just its poster.

- Jersey 10: wordmark, featured links and short section signs. No pixel body type.
- Space Grotesk: article titles, headings and project names. Keep titles readable without glow.
- DM Sans: paragraphs, explanations and labels. Aim for 20px/1.73 in long-form text,
  18px/1.69 on narrow screens, using rem sizes that respect browser preferences.
- IBM Plex Mono: navigation, metadata, shortcuts and compact values, typically 14–16px.
  Keep code selectable and long lines contained.

## Composition and motion

- Start at one small viewport height, not a fixed canvas height. Allow the entrance to grow
  for zoom and translated titles. On desktop keep text on the left and the main silhouette on
  the right. At 680px or narrower, or near portrait (width/height ≤ 1.07), frame the artwork
  above the links. Leave room for touch arrows and a 44px pause target.
- Below the fold use a centred 89% container capped at 1160px. Allow roughly 54–90px above
  and below the opening experiment on desktop, 28–42px on small screens. Bring its controls
  next to the phenomenon they change. Stack the view at 860px rather than squeeze both columns.
- Keep prose within 690px. A sticky contents rail belongs beside it only when space permits.
  Allow about 98px of scroll clearance for masthead and focus. Recheck at 320px, tablet and
  wide desktop, in English and German, at increased text size.
- Pointer or focus changes the preview; activation follows the link. On touch, offer arrows
  and optional horizontal swipe without claiming vertical scroll. Crossfade over 320ms.
  No automatic carousel. A reader must never chase moving targets.
- The jellyfish contracts, then its tentacles follow. A sweep stirs the loose ends slightly.
  A stationary cursor does nothing: no magnification, glow or particle trail. Click, tap or
  keyboard activation sends a pulse through the bell and the smaller jellyfish scatter.
  Branches sway and shed petals; the planets counter-rotate and exchange light.
- Keep pause available. Stop drawing offscreen and in hidden tabs. Reduced motion starts
  with static artwork, immediate preview changes and no parallax. Missing WebGL must never
  prevent navigation. The [reference checks](docs/skyline/README.md#checks) separate demonstrated
  behaviour from production requirements.

## Earlier component guide

<details>
<summary>Historical Tailwind examples and layout conventions, not Skyline specifications</summary>

## Philosophy

The design system is built on CSS variables (custom properties) and Tailwind
utilities, allowing for:

- **Easy theming**: Switch between light/dark or create new themes by changing
  CSS variables
- **Consistency**: All components use the same tokens
- **Maintainability**: Update colors/spacing in one place, reflected everywhere
- **Type-safety**: Tailwind's IntelliSense works with all tokens

## Color System

### Semantic Colors

All colors are defined as HSL values in CSS variables:

```css
--background: 39 10% 98%; /* Main page background */
--foreground: 24 10% 10%; /* Primary text color */
--muted: 24 6% 90%; /* Subtle backgrounds */
--muted-foreground: 24 5% 40%; /* Secondary text */
--accent: 32 95% 44%; /* Brand accent (amber-700) */
--accent-foreground: 24 10% 10%; /* Text on accent */
--border: 24 10% 10%; /* Border color */
--card: 0 0% 100%; /* Card backgrounds */
--card-foreground: 24 10% 10%; /* Card text */
```

### Usage in Tailwind

```tsx
<div className="bg-background text-foreground">
  <button className="bg-accent text-accent-foreground">Click me</button>
  <p className="text-muted-foreground">Secondary text</p>
</div>;
```

### Dark Theme

The `.dark` class switches to dark mode. To enable:

1. Add `class="dark"` to `<html>` element
2. Or uncomment the `@media (prefers-color-scheme: dark)` section in globals.css

## Typography

### Font Families

```css
--font-serif: "Playfair Display", Georgia, serif;
--font-sans: "IBM Plex Sans", system-ui, sans-serif;
--font-mono: "IBM Plex Mono", Menlo, monospace;
```

Usage:

```tsx
<h1 className="font-serif">Heading</h1>
<p className="font-sans">Body text</p>
<code className="font-mono">Code</code>
```

### Typography Components

Pre-built component classes for common patterns:

```tsx
<h1 className="heading-display">Large display heading</h1>
<h2 className="heading-section">Section heading</h2>
<span className="text-label">Uppercase label</span>
```

## Layout Components

### Section

Standard section with consistent padding:

```tsx
<section className="section">
  {/* Content with consistent padding */}
</section>

<section className="section section-border">
  {/* Section with top border */}
</section>
```

### Container

Centered container with max-width:

```tsx
<div className="container-custom">
  {/* Max-width 80rem, centered */}
</div>;
```

## Button Components

### Button Variants

```tsx
{/* Primary button */}
<Link href="/about" className="btn-primary">
  Learn More
</Link>;

{/* Secondary button */}
<Link href="/contact" className="btn-secondary">
  Get in Touch
</Link>;

{/* Custom button */}
<button className="btn bg-accent text-accent-foreground">
  Custom Style
</button>;
```

## Animation System

### Intersection Observer Animations

The `.observe` class enables fade-in animations on scroll:

```tsx
<div className="observe">
  {/* Fades in when scrolled into view */}
</div>

<div className="observe delay-300">
  {/* Fades in with 300ms delay */}
</div>
```

The animation is controlled by the `.animate-in` class added by JavaScript.

## Design Tokens

### Spacing

```css
--section-padding-x: 1.5rem; /* 24px - Horizontal section padding */
--section-padding-y: 6rem; /* 96px - Vertical section padding */
--container-max-width: 80rem; /* 1280px - Max content width */
```

### Borders

```css
--border-width: 2px; /* Standard border width */
```

### Transitions

```css
--transition-base: 150ms ease-in-out; /* Standard transitions */
--transition-long: 300ms ease-in-out; /* Longer transitions */
--animation-fade-in: 1000ms ease-out; /* Scroll animations */
```

## Creating New Themes

To create a new theme, override the color variables:

```css
/* In globals.css */
.theme-custom {
  --background: 220 30% 15%;
  --foreground: 210 20% 95%;
  --accent: 150 80% 45%;
  /* ... other colors */
}
```

Apply to HTML element:

```tsx
<html className="theme-custom">
```

## Best Practices

1. **Always use semantic tokens**: Use `bg-background` instead of `bg-zinc-50`
2. **Use component classes**: Prefer `.btn-primary` over custom button styles
3. **Maintain consistency**: New components should use existing tokens
4. **Theme-aware**: Test all changes in both light and dark themes
5. **Responsive by default**: Use the responsive variants (md:, lg:, etc.)

## File Structure

```
apps/web/src/
├── app/
│   ├── globals.css          # Design system CSS variables & components
│   ├── layout.tsx           # Root layout using design tokens
│   ├── page.tsx             # Landing page using design tokens
│   ├── me/page.tsx          # Portfolio (with print optimization)
│   ├── imprint/page.tsx     # Imprint page
│   ├── admin/page.tsx       # Admin dashboard
│   ├── clients/page.tsx     # Client management
│   ├── invoices/
│   │   ├── page.tsx         # Invoice list
│   │   └── [id]/page.tsx    # Invoice detail
│   ├── settings/page.tsx    # Settings page
│   └── time/page.tsx        # Time tracking
├── components/
│   └── ui/
│       ├── section.tsx      # Section wrapper component
│       ├── container.tsx    # Container component
│       ├── heading.tsx      # Heading component
│       ├── button.tsx      # Button component
│       ├── card.tsx        # Card component
│       └── index.ts        # Barrel export
└── tailwind.config.ts       # Tailwind theme configuration
```

## Reusable UI Components

The design system includes reusable React components in `@/components/ui/`:

### Section

Wrapper for page sections with consistent padding and borders.

```tsx
import { Section } from '@/components/ui';

<Section variant="default">
  {/* Content */}
</Section>

<Section variant="inverted">
  {/* Dark section */}
</Section>

<Section variant="accent" noBorder>
  {/* Accent colored section without top border */}
</Section>
```

**Props:**

- `children: React.ReactNode` - Section content
- `className?: string` - Additional CSS classes
- `variant?: 'default' | 'inverted' | 'accent'` - Color scheme
- `noBorder?: boolean` - Remove top border
- `noPadding?: boolean` - Remove section padding

### Container

Centered container with max-width constraints.

```tsx
import { Container } from '@/components/ui';

<Container>
  {/* Default max-width (7xl) */}
</Container>

<Container size="narrow">
  {/* Narrow container (4xl) */}
</Container>

<Container size="wide" className="px-6">
  {/* Wide container with custom padding */}
</Container>
```

**Props:**

- `children: React.ReactNode` - Container content
- `className?: string` - Additional CSS classes
- `size?: 'default' | 'narrow' | 'wide'` - Width constraint

### Heading

Semantic heading component with variants.

```tsx
import { Heading } from '@/components/ui';

<Heading as="h1" variant="display">
  Large Display Heading
</Heading>

<Heading as="h2" variant="section" animate>
  Section Heading (with animation)
</Heading>

<Heading as="h3" variant="label">
  UPPERCASE LABEL
</Heading>
```

**Props:**

- `children: React.ReactNode` - Heading text
- `as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'` - HTML element
- `variant?: 'display' | 'section' | 'label'` - Visual style
- `className?: string` - Additional CSS classes
- `animate?: boolean` - Enable scroll animation

### Button

Button/Link component with variants.

```tsx
import { Button } from '@/components/ui';

<Button href="/contact" variant="primary">
  Get Started
</Button>

<Button variant="secondary" onClick={handleClick}>
  Learn More
</Button>

<Button type="submit" disabled>
  Submit Form
</Button>
```

**Props:**

- `children: React.ReactNode` - Button text
- `href?: string` - Next.js Link href (renders as Link)
- `variant?: 'primary' | 'secondary'` - Visual style
- `className?: string` - Additional CSS classes
- `onClick?: () => void` - Click handler
- `type?: 'button' | 'submit' | 'reset'` - Button type
- `disabled?: boolean` - Disabled state

### Card

Card container with border and padding.

```tsx
import { Card } from '@/components/ui';

<Card>
  <h3>Card Title</h3>
  <p>Card content...</p>
</Card>

<Card animate delay={200}>
  {/* Animated card with delay */}
</Card>
```

**Props:**

- `children: React.ReactNode` - Card content
- `className?: string` - Additional CSS classes
- `animate?: boolean` - Enable scroll animation
- `delay?: number` - Animation delay in milliseconds

## Component Usage Examples

### Page Layout Pattern

```tsx
import { Card, Container, Heading } from "@/components/ui";

const MyPage = () => (
  <main className="bg-background py-10">
    <Container className="px-6">
      <Heading as="h1" variant="display" className="mb-6 text-4xl">
        Page Title
      </Heading>

      <Card>
        {/* Page content */}
      </Card>
    </Container>
  </main>
);
```

### Landing Page Section Pattern

```tsx
import { Container, Heading, Section } from "@/components/ui";

<Section variant="inverted">
  <Container>
    <Heading as="h2" variant="section" animate className="mb-12">
      Section Title
    </Heading>

    {/* Section content */}
  </Container>
</Section>;
```

### Animated Grid Pattern

```tsx
import { Card } from "@/components/ui";

<div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
  {items.map((item, index) => (
    <Card key={item.id} animate delay={index * 100}>
      <h3 className="font-serif text-2xl font-bold">{item.title}</h3>
      <p className="text-muted-foreground">{item.description}</p>
    </Card>
  ))}
</div>;
```

</details>

## Print styles (portfolio page)

The portfolio page (`/work`) ships a dedicated print-only CV composition
instead of restyling the screen DOM:

- `apps/web/src/app/work/print-cv.tsx` renders the print document
  (`hidden print:block`), marked with `data-print-document`.
- `apps/web/src/app/work/print-cv-data.ts` prepares a render-ready model from
  the shared `projects.ts` data and the localized messages.
- `globals.css` contains a generic `@media print` block: when a page provides
  `[data-print-document]`, every other body-level region (navigation, skip
  link, screen layout, footer) is suppressed via `:has()`, and the document
  uses fixed `--print-*` ink colors that are independent of the site theme.
- Project entries use `break-inside-avoid`; the history section starts on a
  fresh sheet via `break-before-page`. No meaning is carried by backgrounds,
  so grayscale and backgrounds-disabled printing stay legible.

**To print the CV:**

1. Navigate to `/work`
2. Use browser print (Ctrl/Cmd + P) or "Save as PDF"
3. The dedicated CV document replaces the screen layout in the print output

`apps/web/e2e/work-print-cv.spec.ts` verifies the print DOM for both locales
and generates A4 PDF artifacts with `page.pdf()` (desktop Chromium project).
