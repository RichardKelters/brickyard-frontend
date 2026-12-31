# Brickyard Frontend Application

## Goal

Build a complete, responsive frontend for a "brickyard" website hosted at
`https://kelters.nl`. Generate a TypeScript application that uses the existing
repository conventions and is suitable for a static deployment.

The repository is currently a minimal TypeScript project. Do not introduce a
framework or add runtime dependencies unless zod is required for validation.
Use zod for typed runtime validation and infer TypeScript types from zod schemas.
Use native DOM APIs, ES modules, CSS, and HTML.

## Repository conventions

- Generate strict TypeScript with no implicit `any`.
- Keep source in `src/`.
- Emit browser-compatible modules to `dist/`.
- Use zod for runtime validation, and infer exported types from zod schemas.
- Use barrel files such as `src/index.ts` for public module APIs.
- Use the `@/*` absolute path alias for TypeScript imports where supported.
- Do not use `var`; prefer `const`.
- Use ESLint with the repository's strict rules.
- Use vitest for focused unit tests.
- Do not use images or icon libraries as external runtime dependencies.
- Use inline SVG or CSS for icons.
- Preserve existing behavior and add tests for newly introduced validation,
  layout, and state-transition behavior.

## Product scope

This prompt defines the frontend implementation. Backend accounts, email
verification, database storage, and a shared predefined-brick service are not
available in this repository.

For a working frontend:

- Store the brickyard in `localStorage`.
- Provide a browser-only account name and local preview flow.
- Validate the account name and all persisted data with zod.
- Use an in-memory list of predefined bricks.
- Make clear, in the UI, that account and repository data are locally
  persisted demo data until a backend is integrated.
- Do not implement fake email delivery or claim that account verification is
  completed.

If a backend API later exists, keep integration boundaries in a service module
so it can be replaced without rewriting the UI.

## Application routes

Support these URL paths:

- `/` - landing and account-name entry page.
- `/[account-name]` - the account's brickyard.
- `/brickyard/help/index.htm` - documentation page or application section.

The account name in the URL must contain 3 to 32 characters:

- Lowercase letters
- Numbers
- Hyphen
- Underscore

Reserved names include `brickyard`, `help`, `documentation`, `config`, and
`api`. Reject reserved names with a visible validation error.

On `/`, show an account-name field and an email-address field. Explain that
the email will be used to verify that a real person owns the account. Submit
should be client-side only in this demo: validate both fields, normalize the
account name to lowercase, and navigate to `/[account-name]`. Do not claim
that verification or account creation has completed.

Unknown paths outside the documented routes should show a clear not-found view
with a link to the landing page.

## Data model

Create zod schemas for these entities:

```text
BrickyardConfig {
  accountName: string
  stackWidth: number
  siteBackgroundColor: string
  siteBackgroundImage: string | null
  defaultStackTitleColor: string
  defaultStackBorderColor: string
  defaultStackBackgroundColor: string
  defaultBrickTextColor: string
  defaultBrickBorderColor: string
  defaultBrickBackgroundColor: string
  padding: number
  columnGap: number
  stackGap: number
}

Brick {
  id: string
  copyId: string
  text: string
  hyperlink: string | null
  textColor: string | null
  borderColor: string | null
  backgroundColor: string | null
  private: boolean
}

Stack {
  id: string
  title: string
  titleColor: string | null
  borderColor: string | null
  backgroundColor: string | null
  collapsed: boolean
  bricks: Brick[]
}

Brickyard {
  version: 1
  config: BrickyardConfig
  stacks: Stack[]
}
```

Rules:

- `stackWidth` must be from 220 to 640 pixels.
- Titles and brick text must not be empty.
- Text and title limits must be enforced by validation and UI maxlength.
- A hyperlink is `null` or an absolute `http://` or `https://` URL.
- Persist only the account's data under a key containing the normalized account
  name.
- Generate stable unique ids using `crypto.randomUUID()` when available.
- Reject malformed localStorage data and reset the view to a valid default
  instead of crashing.

Stack and brick overrides take precedence over brickyard defaults. `null`
means "inherit from the brickyard defaults".

## Landing page

Create a modern, uncluttered landing page with:

- The Brickyard name and a short product description.
- Account-name and email-address fields.
- Inline validation and accessible error summaries.
- A primary "Open brickyard" action.
- A documentation link.

The account-name field may expose a live URL preview such as
`kelters.nl/acme`.

## Brickyard layout

The brickyard is a horizontally scrollable, resizable column layout.

- Place the layout inside a full-height canvas with 24 pixels of outer padding.
- The first column starts at the top left of the canvas.
- Add stacks vertically in that column.
- When adding a stack would make the column taller than the available canvas
  height, move the final stack to the top of the next column at the right.
- Recalculate columns when the viewport or canvas height changes.
- Keep all stack widths equal to the configured `stackWidth`.
- Put 24 pixels of horizontal gap between columns and 12 pixels of vertical gap
  between stacks.
- A collapsed stack shows only its title bar and hides all bricks.
- A stack and brick have a 1-pixel border.
- Use the vertical scrollbar only for normal page content; never for the
  brickyard canvas. Horizontal overflow is scrollable.
- Mouse wheel horizontal scrolling: map a vertical wheel delta to horizontal
  movement when the pointer is over the horizontally overflowing canvas.
- Support touch and trackpad horizontal scrolling.
- Prevent horizontal movement. //when the layout fits in the viewport.
- Reflow all columns after resize, adding/removing stacks, collapsing stacks,
  and changing the stack width.

todo: define what should happen when stack is taller than canvas
A single stack taller than the available column height should remain in its own
column. Do not create overlap or negative coordinates.

## Read-only and edit modes

When the sidebar is closed, the brickyard is read-only:

- Stack collapse controls remain available.
- Stack hamburger menus and edit controls are hidden.
- Brick dragging, moving, removing, and adding are disabled.
- Brick hyperlinks remain clickable.

Opening the right-edge sidebar switches the brickyard to edit mode.

- The sidebar is docked at the right edge on desktop.
- The sidebar must support open and close gestures on touch devices.
- Add a visible, keyboard-accessible right-edge tab while the sidebar is closed.
- Preserve a 16-pixel gap between the canvas content and the open sidebar.
- Add `Escape` support to close the sidebar and dialogs.
- Opening a dialog while the sidebar is open must not close edit mode.

## Sidebar

Create a fixed-width, responsive right sidebar containing:

1. A "Brickyard" stack of actions:
   - Documentation - open `/brickyard/help/index.htm` in a new browser tab.
   - Configuration - open the configuration dialog.
   - Export / Import - open the export/import dialog.
2. A predefined-bricks stack:
   - Use a search field instead of a title.
   - Filter predefined bricks by text or category.
   - Allow mouse and touch drag-and-drop from the repository list into a user
     stack.

The repository list may contain at least six realistic demo bricks. Dragging a
predefined brick into a stack copies a new independent brick with a generated
id; it should retain a link to the repository item for provenance reference (copyId).

## Drag and drop

In edit mode, support mouse and touch dragging of stacks and user bricks.

- Selecting a stack or brick shows a highlighted drop placeholder.
- Releasing it over a valid target moves the item.
- Stack dragging allows reordering stacks and can move a stack to another
  column only after the layout has been recalculated.
- Brick dragging allows reordering inside a stack and moving between stacks.
- Show an explicit "Drop here" placeholder for the current target.
- Cancel the drag on `Escape` or when the pointer leaves the browser window.
- Do not reorder or mutate data until the drop is confirmed.
- On touch devices where native HTML drag-and-drop is unavailable, use pointer
  events or a drag-handle interaction.

Adding and removing:

- Each stack has a hamburger menu in edit mode.
- Keep stack and brick menus visible when open, including at viewport edges.
- Edit - open the stack edit dialog.
- Add stack - open the stack edit dialog for a new stack.
- Add brick - open the brick edit dialog for a new brick.
- Remove actions must ask for confirmation before mutation.

## Configuration dialog

Let the user edit:

- Stack width.
- Site background color.
- Optional site background image URL.
- Default stack title text color.
- Default stack border color.
- Default stack background color.
- Default brick text color.
- Default brick border color.
- Default brick background color.
- Column gap.
- Stack gap.
- Canvas padding.

Validate numeric values and URL values before saving.
The close action must preserve unsaved values without mutation.

## Stack edit dialog

Let the user edit:

- Title.
- Title text color.
- Border color.
- Background color.

Include a "Use default" option for each color. Empty or default values inherit
the brickyard defaults.

## Brick edit dialog

Let the user edit:

- Text.
- Optional hyperlink.
- Text color.
- Border color.
- Background color.
- Private checkbox.

Include a "Use default" option for each color.
The private checkbox prevents a brick that exists in the user's brickyard from
being listed as predefined for other users. In the local demo, display this
state and exclude private bricks from the predefined-brick repository.

## Export / Import dialog

Support export and import of the complete `Brickyard` zod-compatible JSON object.

Export:

- Download a file named `[account-name].brickyard.json`.
- Include pretty-printed JSON.

Import:

- Accept a JSON file or pasted JSON.
- Validate the complete object with zod before replacing current data.
- Show a field-level or line-oriented error summary.
- Ask for confirmation before replacing the existing brickyard.
- Strip or reject unknown properties. Do not execute embedded content or scripts.

## Visual design

- Use a cohesive, modern, lightweight visual style.
- Use a neutral warm-white or light-gray canvas.
- Ensure clear contrast for text and controls.
- Use 1-pixel borders consistently.
- Make dialog and sidebar surfaces distinct from the canvas.
- Respect `prefers-reduced-motion`.
- Do not make the app depend on a CSS framework or icon package.
- Make controls usable with keyboard navigation.
- Use visible keyboard focus states.
- Provide ARIA labels and dialog roles where native elements are insufficient.

## Accessibility

- Use semantic HTML elements.
- Associate every field with a visible label.
- Provide inline errors and `aria-invalid` on invalid fields.
- Keep dialogs keyboard-accessible and return focus to the opener on close.
- Keep the sidebar open/close button reachable and named.
- Drag-and-drop must have keyboard-alternative actions in menus:
  move brick or stack up/down/left/right and remove.
- Validate color values as CSS hex colors.
- Keep touch targets at least 44 pixels on mobile.

## Responsive behavior

- Desktop: sidebar docked on the right when open.
- Tablet and mobile: sidebar displayed as an overlay covering at most 85 percent
  of the viewport width.
- On mobile, reduce canvas padding to 12 pixels and column gaps to 16 pixels.
- Stack width must remain within the configured 220 to 640 pixel range and fit
  inside the viewport with horizontal overflow for the layout.
- Dialogs become full-width sheets on small screens.

## Acceptance criteria

Implement the application only when all of these are true:

1. `npm run typecheck`, `npm run lint`, `npm run build`, and available unit tests pass.
2. `/` renders and validates account and email entry.
3. Valid account entry navigates to the account route and creates or loads the
   account's local brickyard.
4. The first stack is placed at the top-left of the brickyard canvas and new
   stacks stack vertically.
5. Reflow moves an overflowing stack to the top of a new column to the right.
6. Browser resize and sidebar changes update the layout.
7. The sidebar opens, closes, changes edit mode, and is keyboard accessible.
8. Configuration, stack, brick, and import/export dialogs validate and persist
   valid changes.
9. Drag and drop and keyboard alternative move controls work for stacks and
   bricks.
10. Read-only mode hides editing controls and edit mode reveals them.
11. Invalid localStorage or imported JSON is rejected safely.
12. The page is usable at desktop and mobile widths with no page-level horizontal
    overflow outside the brickyard canvas.
