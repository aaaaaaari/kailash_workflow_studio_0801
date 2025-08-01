# HeaderButton Component

A custom button component designed to match Material UI 3 dark theme with purple colors, inspired by the chatbot suggestion chips styling.

## Features

- **Material UI 3 Design**: Follows Material Design principles with smooth animations and transitions
- **Purple Theme**: Uses purple color palette (#9c27b0, #bb86fc, #8e24aa) for a cohesive dark theme
- **Primary Variant**: Beautiful gradient button with purple styling
- **Size Options**: Small, Medium, and Large button sizes
- **Icon Support**: Optional Lucide React icons
- **Interactive States**: Hover, active, disabled, and focus states
- **Ripple Effect**: Material Design ripple animation on click
- **Accessibility**: Proper focus indicators and ARIA support
- **Responsive**: Adapts to different screen sizes

## Design System

### Border Radius Standards

The app follows a consistent border radius design system:

- **Primary Border Radius**: `8px` - Used for most UI elements (buttons, inputs, cards, panels)
- **Chatbot Messages**: `12px` with special right-angle corners (`4px`) for speech bubble effect
- **Suggestion Chips**: `16px` for pill-like appearance
- **Circular Elements**: `50%` for avatars, indicators, and loading spinners

This standardization ensures visual consistency across the entire application while maintaining the unique character of chat interfaces.

## Usage

```tsx
import { HeaderButton } from './components/ui/HeaderButton';
import { Plus, Play, Settings } from 'lucide-react';

// Basic usage
<HeaderButton icon={Plus}>Create New</HeaderButton>

// Different sizes
<HeaderButton icon={Plus} size="sm">Small</HeaderButton>
<HeaderButton icon={Plus} size="md">Medium</HeaderButton>
<HeaderButton icon={Plus} size="lg">Large</HeaderButton>

// Disabled state
<HeaderButton icon={Plus} disabled>Disabled</HeaderButton>

// Icon only
<HeaderButton icon={Plus} />
```

## Props

| Prop        | Type                                                 | Default | Description                |
| ----------- | ---------------------------------------------------- | ------- | -------------------------- |
| `icon`      | `React.ComponentType<React.SVGProps<SVGSVGElement>>` | -       | Optional Lucide React icon |
| `children`  | `React.ReactNode`                                    | -       | Button text content        |
| `onClick`   | `() => void`                                         | -       | Click handler function     |
| `disabled`  | `boolean`                                            | `false` | Disabled state             |
| `size`      | `'sm' \| 'md' \| 'lg'`                               | `'md'`  | Button size                |
| `className` | `string`                                             | `''`    | Additional CSS classes     |
| `title`     | `string`                                             | -       | Tooltip text               |

## Variants

### Primary (Default)

- Background: Purple gradient (`#bb86fc` to `#9c27b0`)
- Border: `#bb86fc`
- Text: `#1a1a1a` (dark text for contrast)
- Hover: Brighter gradient with enhanced shadow

### Disabled

- Background: `rgba(156, 39, 176, 0.05)`
- Border: `rgba(156, 39, 176, 0.1)`
- Text: `rgba(224, 224, 224, 0.5)`
- Cursor: `not-allowed`

## Button Groups

Use the `header-btn-group` class to create connected button groups:

```tsx
<div className="header-btn-group">
  <HeaderButton icon={Eye}>View</HeaderButton>
  <HeaderButton icon={Edit}>Edit</HeaderButton>
  <HeaderButton icon={Trash2}>Delete</HeaderButton>
</div>
```

## Color Palette

- **Primary Purple**: `#9c27b0`
- **Light Purple**: `#bb86fc`
- **Dark Purple**: `#8e24aa`
- **Background**: `#1a1a1a`
- **Surface**: `#242424`

## Styling Inspiration

The component styling is inspired by the chatbot suggestion chips, featuring:

- Subtle purple borders and backgrounds
- Smooth hover transitions with lift effects
- Material Design elevation shadows
- Consistent spacing and typography
- Ripple effects for tactile feedback

## Browser Support

- Modern browsers with CSS Grid and Flexbox support
- CSS custom properties for theming
- Backdrop filter for enhanced visual effects (with fallbacks)
