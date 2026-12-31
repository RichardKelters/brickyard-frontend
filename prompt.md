# brickyard-website

Website will be hosted on kelters.nl build in TypeScript. As the functionality is limited it should not have runtime dependencies with the exception of zod.

Landing page explains that a user should create an account with an account name and an email address. The email address will be used to verify the user exists and is not a robot.

## Account

The account name will be used in the url to load the users brickyard, https://kelters.nl/[account-name]

## Functionality

On the brickyard one can add stacks. A stack has a fixed width that is defined by the user and applies to all stacks for that user. A stack is box with a list of bricks. A brick is a box with a text. The first stack aligns to the top right of the screen. A new stack is appended below the last stack, creating a column. A column should not exceed the heigth of the screen, when that happens the last stack in the column should move to the top of the next column. When the columns exceed the width of the screen the user can scroll to the right using the scroll wheel of the mouse or on a tablet or mobile swipe the screen to the left.

Stacks and bricks have a border of 1 pixel. Stacks should be collapsable with a typical indicator. When clicked hiding its bricks and only showing the title.

### Sidebar

On the right side there is small vertical tab to open a swipeable sidebar. It contains two stacks of predefined items. The first stack with title 'brickyard' contains the following items;:

- documentation - opens kelters.nl/brickyard/help/index.htm in seperate browser tabpage
- configuration - opens brickyard config dialog (user specific)
- export/import - opens brickyard export-import dialog
-

The second stack contains predefined bricks from the repository. From this list the user can drag and drop bricks into one of their own stacks. The title for this stack contains a search editor where the repository can be searched for predefined bricks.

When the swipeable sidebar is shown the page will be editable. Only then stacks and bricks can be moved around, added or removed. A stack or brick can be moved when selected (mouse-down) and an empty placeholder will be shown where it will be dropped when the user release the stack or brick. Each stack will get a hamburger menu. In that menu:

- edit button to edit the stack - opens stack edit dialog
- add button to add a stack - opens stack edit dialog
- add button to add a brick - opens brick edit dialog

### brickyard config dialog

The user can edit the stack's width, site backgroud color or image, default stack titlebar color, border color, background color, etc. and default brick text color, border color, background color, etc.

### stack edit dialog

The user can edit the stack's title, titlebar color, border color, background color, etc.

### brick edit dialog

The user can edit the text, the hyperlink, text color, border color, background color, etc. Add a private check box that will prevent the brick to be made available for predefined bricks that other users can use.

### export-import dialog
